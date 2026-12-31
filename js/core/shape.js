// shape.js (E) — text, emoji and photos become evenly spaced points of light.
// Text with few dots is a single line of lights along the middle of each stroke; with many dots it is a bold letter
// with a clean outline and an even filling. Emoji and photos are weighted Voronoi stipples that keep their colours.
// Result: { pts: Float32Array[x,y…], col: Uint8Array[r,g,b…], z: Float32Array, aspect } — x in -.5…+.5, y up, aspect = width / height.
// The number of points may be SMALLER than n: dots closer than opts.gap would melt together.
import { rng } from '../contract.js';

export const MAX_CHARS = 60;
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';
const EMOJI = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", "Twemoji Mozilla", sans-serif';
const PICTO = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;
const LH = 1.16, EMO = 1.16;
const PAPER = [[255, 240, 214], [255, 212, 120]];

/* ───────── text hygiene ───────── */
let segmenter = null;
export function graphemes(s) {
  try { segmenter = segmenter || new Intl.Segmenter(undefined, { granularity: 'grapheme' }); return Array.from(segmenter.segment(s), x => x.segment); } catch { return Array.from(s); }
}
export const isEmoji = g => PICTO.test(g) && !/^[©®™]\uFE0F?$/u.test(g);
// Hostile input -> plain, short, drawable text. No control, bidi, private, tag or stacked combining characters.
export function cleanText(input, max = MAX_CHARS) {
  let s = typeof input === 'string' ? input.slice(0, 1000) : '';
  try { s = s.normalize('NFC'); } catch { return ''; }
  s = s.replace(/[\s\u2028\u2029]+/gu, ' ').replace(/[^\P{C}\u200D]/gu, '').replace(/[\u115F\u1160\u2800\u3164\uFFA0\uFFFC\uFFFD]/gu, '');
  let out = '', used = 0;
  for (let g of graphemes(s)) {
    if (!isEmoji(g)) { g = g.replace(/[\u200D\uFE00-\uFE0F]/gu, ''); let m = 0; g = g.replace(/\p{M}/gu, c => ++m <= 2 ? c : ''); if (/^\p{M}+$/u.test(g)) continue; }
    const k = Array.from(g).length; if (!k) continue;
    if (k > 12) continue;
    if (used + k > max) break;
    out += g; used += k;
  }
  return out.trim();
}

/* ───────── raster helpers ───────── */
function canvas(w, h) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  let c; if (typeof document !== 'undefined') { c = document.createElement('canvas'); c.width = w; c.height = h; } else c = new OffscreenCanvas(w, h);
  return c;
}
const ctx2d = c => c.getContext('2d', { willReadFrequently: true });
let measureCtx = null;
const mctx = () => measureCtx || (measureCtx = ctx2d(canvas(8, 8)));

// squared-free euclidean distance to the nearest zero pixel
function edt(mask, w, h) {
  const INF = 1e9, f = new Float32Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), a = new Float32Array(n);
  for (let i = 0; i < f.length; i++) f[i] = mask[i] ? INF : 0;
  const line = (o, st, len) => {
    let k = 0; for (let i = 0; i < len; i++) a[i] = f[o + i * st];
    v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s; for (;;) { const r = v[k]; s = (a[q] + q * q - a[r] - r * r) / (2 * q - 2 * r); if (s <= z[k] && k > 0) k--; else break; }
      if (s <= z[k]) { v[k] = q; z[k + 1] = INF; } else { k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const d = q - v[k]; f[o + q * st] = d * d + a[v[k]]; }
  };
  for (let x = 0; x < w; x++) line(x, w, h);
  for (let y = 0; y < h; y++) line(y * w, 1, w);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]);
  return f;
}

// Zhang–Suen thinning on a list of foreground pixels
function thin(mask, w, h) {
  const m = Uint8Array.from(mask); let list = []; for (let i = 0; i < m.length; i++) if (m[i]) list.push(i);
  const N = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1], p = new Uint8Array(8);
  for (let it = 0; it < 200; it++) {
    let ch = false;
    for (let st = 0; st < 2; st++) {
      const del = [];
      for (const i of list) {
        let b = 0, a = 0; for (let k = 0; k < 8; k++) { p[k] = m[i + N[k]]; b += p[k]; }
        if (b < 2 || b > 6) continue;
        for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) & 7]) a++;
        if (a !== 1) continue;
        if (st === 0 ? (p[0] && p[2] && p[4]) || (p[2] && p[4] && p[6]) : (p[0] && p[2] && p[6]) || (p[0] && p[4] && p[6])) continue;
        del.push(i);
      }
      if (del.length) { ch = true; for (const i of del) m[i] = 0; list = list.filter(i => m[i]); }
    }
    if (!ch) break;
  }
  // remove staircase corners so every line is one pixel wide in the 8-neighbour sense
  for (const i of list) {
    if (!m[i]) continue; const n = m[i - w], e = m[i + 1], s = m[i + w], q = m[i - 1];
    if ((n && e && !m[i + w - 1] && !s && !q) || (e && s && !m[i - w - 1] && !n && !q) || (s && q && !m[i - w + 1] && !n && !e) || (q && n && !m[i + w + 1] && !s && !e)) m[i] = 0;
  }
  return { m, list: list.filter(i => m[i]) };
}

// skeleton pixels -> smooth polylines [[x,y]…] with {closed}
function strokes(mask, w, h, dist) {
  const { m, list } = thin(mask, w, h), N = [-w, 1, w, -1, -w + 1, w + 1, w - 1, -w - 1];
  const nb = i => { const r = []; for (const d of N) if (m[i + d]) { let ok = true; if (r.length) for (const q of r) if (Math.abs((q % w) - ((i + d) % w)) + Math.abs((q / w | 0) - ((i + d) / w | 0)) === 1) ok = false; if (ok) r.push(i + d); } return r; };
  const deg = new Map(); for (const i of list) deg.set(i, nb(i).length);
  const used = new Set(), done = new Set(), paths = [];
  const walk = (a, b) => {
    const p = [a, b]; let prev = a, cur = b;
    while (deg.get(cur) === 2 && cur !== a) { done.add(cur); const nx = nb(cur).filter(q => q !== prev && !(p.length > 2 && q === p[p.length - 3])); if (!nx.length) break; prev = cur; cur = nx[0]; p.push(cur); if (p.length > 20000) break; }
    return p;
  };
  for (const i of list) { const d = deg.get(i); if (d === 2) continue; if (d === 0) { paths.push([i]); continue; }
    for (const b of nb(i)) { const key = i + ',' + b; if (used.has(key)) continue; const p = walk(i, b); used.add(key); used.add(p[p.length - 1] + ',' + p[p.length - 2]); paths.push(p); } }
  for (const i of list) if (deg.get(i) === 2 && !done.has(i)) { const n = nb(i); if (!n.length) continue; done.add(i); const p = walk(i, n[0]); p.closed = p[p.length - 1] === i || true; paths.push(p); }
  const out = [];
  for (const p of paths) {
    const a = p[0], b = p[p.length - 1], ea = deg.get(a) === 1, eb = deg.get(b) === 1;
    if (!p.closed && p.length > 1 && ea !== eb) { const j = ea ? b : a; if (p.length < dist[j] * 1.5) continue; }  // spur of the thinning
    if (!p.closed && !ea && !eb && p.length < 3) continue;
    let q = p.map(i => [i % w + .5, (i / w | 0) + .5]);
    for (let it = 0; it < 6; it++) q = q.map((c, i) => { if (!p.closed && (i === 0 || i === q.length - 1)) return c; const u = q[(i - 1 + q.length) % q.length], v = q[(i + 1) % q.length]; return [(u[0] + 2 * c[0] + v[0]) / 4, (u[1] + 2 * c[1] + v[1]) / 4]; });
    q.closed = !!p.closed; out.push(q);
  }
  return out;
}

// marching squares at `level` of a field -> closed polylines
function contours(f, w, h, level) {
  const next = new Map(), pt = new Map();
  const add = (a, b) => { if (!next.has(a)) next.set(a, []); next.get(a).push(b); if (!next.has(b)) next.set(b, []); next.get(b).push(a); };
  const H = (x, y) => { const i = y * w + x, k = 2 * i; if (!pt.has(k)) { const t = (level - f[i]) / (f[i + 1] - f[i]); pt.set(k, [x + t + .5, y + .5]); } return k; };
  const V = (x, y) => { const i = y * w + x, k = 2 * i + 1; if (!pt.has(k)) { const t = (level - f[i]) / (f[i + w] - f[i]); pt.set(k, [x + .5, y + t + .5]); } return k; };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = y * w + x, c = (f[i] > level) | (f[i + 1] > level) << 1 | (f[i + w + 1] > level) << 2 | (f[i + w] > level) << 3;
    if (!c || c === 15) continue;
    const e = []; if ((c & 1) !== (c >> 1 & 1)) e.push(H(x, y)); if ((c >> 1 & 1) !== (c >> 2 & 1)) e.push(V(x + 1, y)); if ((c >> 2 & 1) !== (c >> 3 & 1)) e.push(H(x, y + 1)); if ((c >> 3 & 1) !== (c & 1)) e.push(V(x, y));
    if (e.length === 2) add(e[0], e[1]); else if (e.length === 4) { if (c === 5) { add(e[0], e[1]); add(e[2], e[3]); } else { add(e[0], e[3]); add(e[1], e[2]); } }
  }
  const seen = new Set(), out = [];
  for (const s of next.keys()) { if (seen.has(s)) continue; const p = []; let c = s, prev = -1; while (c !== undefined && !seen.has(c)) { seen.add(c); p.push(pt.get(c)); const n = next.get(c).find(q => q !== prev && !seen.has(q)); prev = c; c = n; } if (p.length > 5) { p.closed = true; out.push(p); } }
  return out;
}

/* ───────── polylines -> dots ───────── */
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// split at sharp corners so a dot always sits in the tip of V, 2, 7, M …
function pieces(p, r) {
  const n = p.length; if (n < 2 * r + 3) return [p];
  const turn = new Float32Array(n);
  for (let i = 0; i < n; i++) { if (!p.closed && (i < r || i >= n - r)) continue; const a = p[(i - r + n) % n], b = p[(i + r) % n], c = p[i]; const u = [c[0] - a[0], c[1] - a[1]], v = [b[0] - c[0], b[1] - c[1]]; turn[i] = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])); }
  const cut = []; for (let i = 0; i < n; i++) { if (turn[i] < .95) continue; let best = true; for (let k = -r; k <= r; k++) { const j = p.closed ? (i + k + n) % n : i + k; if (j >= 0 && j < n && (turn[j] > turn[i] || (turn[j] === turn[i] && j < i))) best = false; } if (best) cut.push(i); }
  if (!cut.length) return [p];
  const out = [];
  if (p.closed) { for (let k = 0; k < cut.length; k++) { const a = cut[k], b = cut[(k + 1) % cut.length] + (k + 1 >= cut.length ? n : 0), q = []; for (let i = a; i <= b; i++) q.push(p[i % n]); out.push(q); } }
  else { let a = 0; for (const c of [...cut, n - 1]) { out.push(p.slice(a, c + 1)); a = c; } }
  return out;
}
const plen = p => { let l = 0; for (let i = 1; i < p.length; i++) l += D(p[i - 1], p[i]); if (p.closed) l += D(p[p.length - 1], p[0]); return l; };
function along(p, L, s, out) {
  if (p.length === 1 || L < s * .45) { out.push(p[p.length >> 1]); return; }
  const q = p.closed ? [...p, p[0]] : p, k = Math.max(p.closed ? 3 : 1, Math.round(L / s)), st = L / k; let d = 0, next = 0, made = 0; const want = p.closed ? k : k + 1;
  for (let i = 1; i < q.length && made < want; i++) { const l = D(q[i - 1], q[i]); while (made < want && next <= d + l + 1e-6) { const t = l ? (next - d) / l : 0; out.push([q[i - 1][0] + (q[i][0] - q[i - 1][0]) * t, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * t]); made++; next += st; } d += l; }
  if (made < want) out.push(q[q.length - 1]);
}
function dedupe(pts, r) {
  const g = new Map(), out = [], c = Math.max(r, 1e-6);
  for (const p of pts) { const x = Math.floor(p[0] / c), y = Math.floor(p[1] / c); let ok = true; for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) { const l = g.get((x + i) * 65536 + y + j); if (l) for (const q of l) if (D(p, q) < r) { ok = false; break; } } if (ok) { out.push(p); const k = x * 65536 + y; if (!g.has(k)) g.set(k, []); g.get(k).push(p); } }
  return out;
}
function dotsOnLines(segs, n, sMin) {
  const L = segs.map(plen); let lo = sMin, hi = Math.max(sMin, L.reduce((a, b) => a + b, 0) / Math.max(1, n) * 4 + 1);
  const make = s => { const o = []; segs.forEach((p, i) => along(p, L[i], s, o)); return dedupe(o, s * .62); };
  let best = make(lo); if (best.length <= n) return { pts: best, s: lo };
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, o = make(m); if (o.length > n) lo = m; else { hi = m; best = o; } }
  if (best.length > n) best = make(hi).slice(0, n);
  return { pts: best, s: hi };
}

// Accents and dots over i must not melt into the letter: small parts are pushed away until the gap is clearly wider than the dot spacing.
function components(m, w, h, em) {
  const id = new Int32Array(m.length), info = [null], st = [];
  for (let i = 0; i < m.length; i++) { if (!m[i] || id[i]) continue; const k = info.length; let x0 = w, x1 = 0, y0 = h, y1 = 0; st.push(i); id[i] = k; while (st.length) { const q = st.pop(), x = q % w, y = q / w | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const d of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (m[q + d] && !id[q + d]) { id[q + d] = k; st.push(q + d); } } info.push({ small: Math.max(x1 - x0, y1 - y0) < em * .34 && Math.min(x1 - x0, y1 - y0) < em * .2, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: y1 - y0 }); }
  return { id, info, w, em };
}
function apart(pts, c, gap) {
  const of = p => { const x = p[0] | 0, y = p[1] | 0; for (let r = 0; r < 5; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = c.id[(y + j) * c.w + x + i]; if (k) return k; } return 0; };
  const by = new Map(); pts.forEach(p => { const k = of(p); if (!by.has(k)) by.set(k, []); by.get(k).push(p); });
  for (const [k, l] of by) { const f = c.info[k]; if (!f || !f.small) continue; let bd = 1e9, a = null, b = null; for (const p of l) for (const [k2, l2] of by) if (k2 !== k && !c.info[k2]?.small) for (const q of l2) { const d = D(p, q); if (d < bd) { bd = d; a = p; b = q; } }
    if (!a || bd >= gap || bd > c.em * .4) continue; const dx = a[0] - b[0], dy = a[1] - b[1], side = Math.abs(dx) > Math.abs(dy) * 1.4, m = Math.min(gap - bd, c.em * .09); for (const p of l) { if (side) p[0] += Math.sign(dx) * m; else p[1] += Math.sign(dy) * m; } }
  return pts;
}

/* ───────── weighted Voronoi stippling (Lloyd) ───────── */
// rho: density raster, fixed: points that repel but never move. Returns n moving points.
function stipple(rho, w, h, n, seed, fixed = [], iters = 22) {
  if (n <= 0) return [];
  const px = []; let sum = 0; for (let i = 0; i < rho.length; i++) if (rho[i] > 0) { px.push(i); sum += rho[i]; }
  if (!px.length) return [];
  const R = rng(seed), P = [];
  { // even start: walk the density along a serpentine of small blocks
    const B = Math.max(2, Math.round(Math.sqrt(px.length / n))); const key = i => { const x = (i % w) / B | 0, y = (i / w | 0) / B | 0; return y * 100000 + (y & 1 ? 99999 - x : x); };
    const keys = new Float64Array(rho.length); for (const i of px) keys[i] = key(i); px.sort((a, b) => keys[a] - keys[b]);
    const st = sum / n; let acc = 0, nx = st * R(); for (const i of px) { acc += rho[i]; while (acc > nx && P.length < n) { P.push([i % w + R(), (i / w | 0) + R()]); nx += st; } }
    while (P.length < n) { const i = px[R() * px.length | 0]; P.push([i % w + R(), (i / w | 0) + R()]); }
  }
  const all = P.concat(fixed), M = all.length, cs = Math.max(1.5, Math.sqrt(px.length / M) * 1.2), gw = Math.ceil(w / cs) + 1, gh = Math.ceil(h / cs) + 1, head = new Int32Array(gw * gh), nxt = new Int32Array(M);
  const sx = new Float64Array(M), sy = new Float64Array(M), sw = new Float64Array(M), X = new Float32Array(M), Y = new Float32Array(M);
  for (let i = 0; i < M; i++) { X[i] = all[i][0]; Y[i] = all[i][1]; }
  for (let it = 0; it < iters; it++) {
    head.fill(-1); for (let i = 0; i < M; i++) { const c = Math.min(gh - 1, Math.max(0, Y[i] / cs | 0)) * gw + Math.min(gw - 1, Math.max(0, X[i] / cs | 0)); nxt[i] = head[c]; head[c] = i; }
    sx.fill(0); sy.fill(0); sw.fill(0);
    for (const i of px) {
      const x = i % w + .5, y = (i / w | 0) + .5, cx = x / cs | 0, cy = y / cs | 0; let bd = 1e18, b = -1;
      for (let r = 0; r < 40; r++) {
        if (b >= 0 && (r - 1) * cs > 0 && (r - 1) * (r - 1) * cs * cs > bd) break;
        for (let gy = cy - r; gy <= cy + r; gy++) { if (gy < 0 || gy >= gh) continue; const step = gy === cy - r || gy === cy + r ? 1 : 2 * r || 1;
          for (let gx = cx - r; gx <= cx + r; gx += step) { if (gx < 0 || gx >= gw) continue; for (let q = head[gy * gw + gx]; q >= 0; q = nxt[q]) { const dx = X[q] - x, dy = Y[q] - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = q; } } } }
      }
      if (b >= 0) { const q = rho[i]; sx[b] += x * q; sy[b] += y * q; sw[b] += q; }
    }
    for (let i = 0; i < n; i++) if (sw[i] > 0) { const o = it < iters - 4 ? 1.35 : 1; X[i] += (sx[i] / sw[i] - X[i]) * o; Y[i] += (sy[i] / sw[i] - Y[i]) * o; }
  }
  const out = []; for (let i = 0; i < n; i++) out.push([X[i], Y[i]]); return out;
}

/* ───────── layout ───────── */
function tokens(text) {               // words -> runs of letters or single emoji
  return text.split(' ').filter(Boolean).map(w => { const r = []; for (const g of graphemes(w)) { if (isEmoji(g)) r.push({ e: g }); else if (r.length && r[r.length - 1].t) r[r.length - 1].t += g; else r.push({ t: g }); } return r; });
}
function layout(text, weight, box) {
  const g = mctx(), em = 100; g.font = `${weight} ${em}px ${FONT}`; try { g.letterSpacing = '4px'; } catch {}
  const words = tokens(text), space = .34, W = words.map(w => { let x = 0; for (const r of w) { r.w = r.e ? EMO : g.measureText(r.t).width / em; x += r.w; } return x; });
  let best = null; const n = words.length; if (!n) return null;
  for (let k = 1; k <= Math.min(n, 10); k++) {
    // smallest possible widest line for k lines
    const cost = [new Float64Array(n + 1).fill(1e9)], from = []; cost[0][0] = 0;
    for (let l = 1; l <= k; l++) { cost[l] = new Float64Array(n + 1).fill(1e9); from[l] = new Int32Array(n + 1); for (let e = 1; e <= n; e++) { let x = -space; for (let s = e - 1; s >= 0; s--) { x += W[s] + space; const c = Math.max(cost[l - 1][s], x); if (c < cost[l][e]) { cost[l][e] = c; from[l][e] = s; } } } }
    const wide = cost[k][n], size = Math.min(box[0] / wide, box[1] / (k * LH));
    if (!best || size > best.size * 1.04) { const lines = []; let e = n; for (let l = k; l >= 1; l--) { const s = from[l][e]; lines.unshift(words.slice(s, e)); e = s; } best = { size, lines, wide, k }; }
  }
  const items = []; best.lines.forEach((ln, li) => { let x = -space; for (const w of ln) { x += space; for (const r of w) x += r.w; } let cx = (best.wide - x) / 2; const y = li * LH + .93; for (const w of ln) { for (const r of w) { items.push({ ...r, x: cx, y, li }); cx += r.w; } cx += space; } });
  return { items, W: best.wide, H: best.k * LH, size: best.size, lines: best.k, letters: items.reduce((a, i) => a + (i.t ? graphemes(i.t).length : 0), 0), emoji: items.filter(i => i.e).length };
}
// How many lights a text needs to be read at a glance; used to split long texts into pictures.
const costOf = s => { let c = 0; for (const g of graphemes(s)) c += g === ' ' ? 0 : isEmoji(g) ? 7 : 1; return c; };
export function pages(text, n, perLetter = 21) {
  const words = cleanText(text).split(' ').filter(Boolean), budget = Math.max(6, n / perLetter), total = costOf(words.join(' '));
  if (!words.length) return []; if (total <= budget) return [words.join(' ')];
  // minimal number of pages, then balanced
  let k = Math.ceil(total / budget), out; for (; k <= words.length; k++) { const lim = Math.max(total / k * 1.12, ...words.map(costOf)); out = []; let cur = [], c = 0; for (const w of words) { const x = costOf(w); if (cur.length && c + x > Math.min(lim, budget * 1.1)) { out.push(cur.join(' ')); cur = []; c = 0; } cur.push(w); c += x; } if (cur.length) out.push(cur.join(' ')); if (out.length <= k) break; }
  return out.slice(0, 6);
}

/* ───────── colour ───────── */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function lift(r, g, b, sat = 1.25, floor = 120) {     // light cannot be black: keep the hue, raise the value
  const l = .3 * r + .59 * g + .11 * b; r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat; const m = Math.max(r, g, b, 1), k = m < floor ? floor / m : m > 255 ? 255 / m : 1;
  return [clamp(r * k, 0, 255), clamp(g * k, 0, 255), clamp(b * k, 0, 255)];
}
function inkAt(ink, t) { const k = clamp(t) * (ink.length - 1), i = Math.min(ink.length - 2, k | 0), f = k - i; if (ink.length < 2) return ink[0]; const a = ink[i], b = ink[i + 1]; return [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * f); }

/* ───────── emoji ───────── */
function emojiDots(e, size, n, gapPx, seed) {        // size = emoji em in picture pixels
  const S = 132, c = canvas(S, S), g = ctx2d(c), fs = 100; if (!/\uFE0F|\p{Emoji_Presentation}/u.test(e)) e += '\uFE0F';
  g.font = `${fs}px ${EMOJI}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#fff'; const m = g.measureText(e), bw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, bh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const k = Math.min(1.25, 112 / Math.max(bw, bh, 1)); g.setTransform(k, 0, 0, k, S / 2 - k * (bw / 2 - m.actualBoundingBoxLeft), S / 2 + k * (m.actualBoundingBoxAscent - bh / 2)); g.fillText(e, 0, 0);
  const d = g.getImageData(0, 0, S, S).data, N = S * S, A = new Uint8Array(N), L = new Float32Array(N); let area = 0;
  for (let i = 0; i < N; i++) { A[i] = d[i * 4 + 3] > 110 ? 1 : 0; area += A[i]; L[i] = (.3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]) / 255; }
  if (!area) return [];
  // a square night picture (🎆 🎇 🌃): only its lights go up, not the frame
  { let lum = 0, x0 = S, x1 = 0, y0 = S, y1 = 0; for (let i = 0; i < N; i++) if (A[i]) { lum += L[i]; const x = i % S, y = i / S | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (area > .86 * (x1 - x0 + 1) * (y1 - y0 + 1) && lum / area < .5) {
      const val = new Float32Array(N), hist = new Uint32Array(256); for (let i = 0; i < N; i++) if (A[i]) { val[i] = Math.max(L[i], .75 * Math.max(d[i * 4], d[i * 4 + 1] * .9, d[i * 4 + 2] * .55) / 255); hist[val[i] * 255 | 0]++; }
      let lo = 0, hi = 255, q = 0; for (; lo < 255 && (q += hist[lo]) < area * .5; lo++); q = 0; for (; hi > lo + 10 && (q += hist[hi]) < area * .03; hi--);
      const rho = new Float32Array(N); let mass = 0; for (let y = 4; y < S - 4; y++) for (let x = 4; x < S - 4; x++) { const i = y * S + x; if (!A[i] || !A[i - 4] || !A[i + 4] || !A[i - 4 * S] || !A[i + 4 * S]) continue; rho[i] = Math.pow(clamp((val[i] * 255 - lo) / (hi - lo)), 1.3); mass += rho[i]; }
      const sc = size * EMO / 118, gp = gapPx / sc; n = Math.min(n, Math.max(40, Math.floor(mass / (gp * gp * .8)))); return stipple(rho, S, S, n, 11 + seed, [], 26).map(p => { const i = clamp(p[1] | 0, 0, S - 1) * S + clamp(p[0] | 0, 0, S - 1); return [(p[0] - S / 2) * sc, (p[1] - S / 2) * sc, lift(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], 1.5, 150 + 100 * rho[i]), 0]; });
    } }
  const dist = edt(A, S, S), scale = size * EMO / 118, gap = gapPx / scale;             // raster px between dots
  n = Math.min(n, Math.max(12, Math.floor(area / (gap * gap * .866)))); const s = Math.sqrt(area / n / .866);
  // rim first (the outline carries most of the meaning), then an even filling that thins out over dark details
  const rim = dedupe(contours(dist, S, S, Math.min(2.2, s * .3)).flatMap(p => { const o = []; const L = plen(p); if (L < s * 1.6) return []; along(p, L, s * .92, o); return o; }), s * .6).slice(0, Math.floor(n * .55));
  const rho = new Float32Array(N); let hi = 0; for (let i = 0; i < N; i++) if (A[i] && L[i] > hi) hi = L[i];
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; if (!A[i] || dist[i] < s * .45) continue; const mx = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / 255; const ed = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + S] - L[i - S]); rho[i] = (.02 + .98 * smooth(.22, .5, mx)) * (1 + Math.min(1.2, ed * 1.6)); }
  const pts = rim.concat(stipple(rho, S, S, n - rim.length, 11 + seed, rim)), out = [];
  for (const p of pts) { const r = Math.max(1, Math.round(s * .22)), x0 = Math.round(p[0] - .5), y0 = Math.round(p[1] - .5); let R = 0, G = 0, B = 0, q = 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = clamp(x0 + x, 0, S - 1), Y = clamp(y0 + y, 0, S - 1), i = Y * S + X; const a = d[i * 4 + 3] / 255 * (.15 + Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / 255); R += d[i * 4] * a; G += d[i * 4 + 1] * a; B += d[i * 4 + 2] * a; q += a; }
    q = q || 1; const di = dist[clamp(y0, 0, S - 1) * S + clamp(x0, 0, S - 1)]; out.push([(p[0] - S / 2) * scale, (p[1] - S / 2) * scale, lift(R / q, G / q, B / q, 1.3, 130), Math.sqrt(Math.max(0, di) / S) * .55 * size]); }
  return out;
}

/* ───────── public: text ───────── */
// opts: box [w,h] in view units the picture will fill (decides the line breaks), gap = smallest distance of two dots in view units,
//       ink = [[r,g,b]…] gradient, seed, style 'auto'|'line'|'fill'
export function textPoints(text, n, opts = {}) {
  const box = opts.box || [.86, 1.1], gap = opts.gap ?? .0142, ink = opts.ink || PAPER, seed = opts.seed >>> 0 || 1; n = Math.max(1, n | 0);
  text = cleanText(text, opts.max || MAX_CHARS); const empty = { pts: new Float32Array(0), col: new Uint8Array(0), z: new Float32Array(0), aspect: 1, scale: 1 };
  let lay = layout(text, 400, box); if (!lay) return empty;
  const em = Math.min(150, 1300 / lay.W, 1300 / lay.H), nE = lay.emoji ? Math.round(n * (lay.letters ? Math.min(.62, lay.emoji * 6.5 / (lay.emoji * 6.5 + lay.letters)) : 1)) : 0, nT = n - nE, out = [];
  const raster = (l, weight) => { const w = Math.ceil(l.W * em) + 12, h = Math.ceil(l.H * em) + 12, c = canvas(w, h), g = ctx2d(c); g.font = `${weight} ${em}px ${FONT}`; try { g.letterSpacing = `${(.04 * em).toFixed(2)}px`; } catch {} g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; for (const it of l.items) if (it.t) g.fillText(it.t, 6 + (it.x + .02) * em, 6 + it.y * em); const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; m[i] = d[i * 4 + 3] > 127 ? 1 : 0; } return { m, w, h }; };
  let W = lay.W * em, H = lay.H * em, scale = Math.min(box[0] / W, box[1] / H), gapPx = gap / scale, mode = 'line', sText = gapPx;
  if (lay.letters) {
    const thinLay = lay, r = raster(lay, 400), dist = edt(r.m, r.w, r.h), segs = strokes(r.m, r.w, r.h, dist).flatMap(p => pieces(p, Math.max(3, Math.round(em * .05)))), L = segs.reduce((a, p) => a + plen(p), 0);
    const s1 = L / Math.max(1, nT); let pts;
    // enough lights for a bold letter with outline and filling?
    if (opts.style === 'fill' || (opts.style !== 'line' && s1 < em * .042 && gapPx < em * .085)) {
      mode = 'fill'; const l2 = layout(text, 800, box); lay = l2; W = lay.W * em; H = lay.H * em; scale = Math.min(box[0] / W, box[1] / H); gapPx = gap / scale;
      const b = raster(l2, 800), bd = edt(b.m, b.w, b.h); let area = 0; for (const v of b.m) area += v;
      const count = s => { let a = 0, d0 = Math.min(s * .36, em * .035); for (let i = 0; i < bd.length; i++) if (bd[i] > d0 + s * .5) a++; return a; };
      let cs = contours(bd, b.w, b.h, 2), CL = cs.reduce((a, p) => a + plen(p), 0), lo = gapPx, hi = em * .2;
      const need = s => CL / s + count(s) / (s * s * .95); if (need(lo) > nT) { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (need(m) > nT) lo = m; else hi = m; } lo = hi; }
      // two loose rows read worse than one clean line
      if (opts.style !== 'fill' && lo > em * .074) { mode = 'line'; lay = thinLay; W = lay.W * em; H = lay.H * em; scale = Math.min(box[0] / W, box[1] / H); gapPx = gap / scale; } else {
      const s = lo, d0 = Math.min(s * .36, em * .035); cs = contours(bd, b.w, b.h, Math.max(1, d0)).flatMap(p => pieces(p, Math.max(3, Math.round(em * .05)))); const rim = []; for (const p of cs) along(p, plen(p), s, rim); const R = dedupe(rim, s * .66).slice(0, nT);
      const rho = new Float32Array(b.w * b.h); let a = 0; for (let i = 0; i < rho.length; i++) if (bd[i] > d0 + s * .5) { rho[i] = 1; a++; }
      const inner = Math.min(nT - R.length, Math.round(a / (s * s * .95))); pts = R.concat(stipple(rho, b.w, b.h, inner, seed, R, 14)); sText = s; }
    }
    if (!pts) { const part = components(r.m, r.w, r.h, em); { const seen = new Set(); for (const p of segs) for (const c of p) seen.add(part.id[(c[1] | 0) * r.w + (c[0] | 0)]); part.info.forEach((c, k) => { if (c && !seen.has(k)) segs.push([[c.cx + .5, c.cy + .5]]); }); }   // thinning can swallow round dots
      const q = dotsOnLines(segs, nT, gapPx); pts = apart(q.pts, part, q.s * 1.75); sText = q.s; }
    for (const p of pts) { const x = p[0] - 6, y = p[1] - 6; out.push([x, y, inkAt(ink, x / W * .7 + y / H * .3), 0]); }
  }
  for (const it of lay.items) if (it.e) { const q = emojiDots(it.e, em, Math.floor(nE / lay.emoji), gapPx, seed); const cx = (it.x + EMO / 2) * em, cy = (it.y - .36) * em; for (const p of q) out.push([cx + p[0], cy + p[1], p[2], p[3]]); }
  // tight box around what was really drawn
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of out) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (!out.length) return empty;
  const r = pack(out, x0, x1, y0, y1, box); r.gap = sText * r.scale / Math.max(1e-6, x1 - x0); r.mode = mode; r.lines = lay.lines; return r;
}
function pack(out, x0, x1, y0, y1, box) {
  const w = Math.max(x1 - x0, 1e-3), h = Math.max(y1 - y0, w * .02), n = out.length, pts = new Float32Array(n * 2), col = new Uint8Array(n * 3), z = new Float32Array(n), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  out.forEach((p, i) => { pts[i * 2] = (p[0] - cx) / w; pts[i * 2 + 1] = -(p[1] - cy) / w; col[i * 3] = p[2][0]; col[i * 3 + 1] = p[2][1]; col[i * 3 + 2] = p[2][2]; z[i] = (p[3] || 0) / w; });
  const aspect = w / h; return { pts, col, z, aspect, scale: Math.min(box[0], box[1] * aspect) };      // scale = width of the picture in view units when it fills the box
}

/* ───────── public: photo ───────── */
// bitmap: ImageBitmap | canvas | img. opts.cut = {data:Uint8Array, w, h} alpha mask of the person (top row first, covers the whole picture) or null.
export function imagePoints(bitmap, n, opts = {}) {
  const box = opts.box || [.86, 1.1], whole = !!opts.whole, cut = !whole && opts.cut && opts.cut.data && opts.cut.w > 0 ? opts.cut : null, bw = bitmap.width || bitmap.videoWidth || 1, bh = bitmap.height || bitmap.videoHeight || 1; n = Math.max(1, n | 0);
  // crop: the person, or the middle 4:5
  let rx = 0, ry = 0, rw = bw, rh = bh, has = false, focus = null;
  if (cut) { let x0 = cut.w, x1 = 0, y0 = cut.h, y1 = 0, c = 0; for (let y = 0; y < cut.h; y++) for (let x = 0; x < cut.w; x++) if (cut.data[y * cut.w + x] > 140) { c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (c > cut.w * cut.h * .03) { has = true; const px = (x1 - x0) * .05 + 1, py = (y1 - y0) * .05 + 1; x0 = Math.max(0, x0 - px); y0 = Math.max(0, y0 - py); x1 = Math.min(cut.w, x1 + 1 + px); y1 = Math.min(cut.h, y1 + 1 + py); rx = x0 / cut.w * bw; ry = y0 / cut.h * bh; rw = (x1 - x0) / cut.w * bw; rh = (y1 - y0) / cut.h * bh; if (rh > rw * 1.45) rh = rw * 1.45; } }
  if (!whole && opts.face && opts.face.length === 4) {      // [x, y, w, h] 0..1, y down: head and shoulders fill the picture, so a face gets enough lights
    const [fx, fy, fw, fh] = opts.face.map(Number); if (fw > .02 && fh > .02 && fw <= 1 && fh <= 1) { const cx = (fx + fw / 2) * bw, W = Math.min(bw, fw * bw * 1.6), H = Math.min(bh, fh * bh * 1.6); rx = clamp(cx - W / 2, 0, bw - W); ry = clamp((fy - fh * .38) * bh, 0, bh - H); rw = W; rh = H; focus = [(cx - rx) / rw, ((fy + fh / 2) * bh - ry) / rh, fw * bw / rw * .62, fh * bh / rh * .66]; }
  } else if (!has && !whole) { if (rw > rh * 1.05) { rx = (bw - rh * 1.05) / 2; rw = rh * 1.05; } else if (rh > rw * 1.35) { ry = (rh - rw * 1.35) * .4; rh = rw * 1.35; } }
  const T = 260, k = T / Math.max(rw, rh), w = Math.max(24, Math.round(rw * k)), h = Math.max(24, Math.round(rh * k)), c = canvas(w, h), g = ctx2d(c); g.imageSmoothingQuality = 'high'; g.drawImage(bitmap, rx, ry, rw, rh, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, N = w * h, L = new Float32Array(N), A = new Float32Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; L[i] = Math.sqrt((.3 * d[i * 4] ** 2 + .59 * d[i * 4 + 1] ** 2 + .11 * d[i * 4 + 2] ** 2)) / 255; let a = d[i * 4 + 3] / 255;
    if (has) { const u = clamp((rx + (x + .5) / w * rw) / bw * cut.w - .5, 0, cut.w - 1.001), v = clamp((ry + (y + .5) / h * rh) / bh * cut.h - .5, 0, cut.h - 1.001), X = u | 0, Y = v | 0, fx = u - X, fy = v - Y, q = Y * cut.w + X, D0 = cut.data; const e = (D0[q] * (1 - fx) + (D0[q + 1] || 0) * fx) * (1 - fy) + ((D0[q + cut.w] || 0) * (1 - fx) + (D0[q + cut.w + 1] || 0) * fx) * fy; a *= smooth(105, 150, e); a *= 1 - smooth(.86, 1, y / h) * (ry + rh < bh * .999 ? 1 : .75); }
    else if (!whole) { const u = (x + .5) / w * 2 - 1, v = (y + .5) / h * 2 - 1; a *= 1 - smooth(.8, 1.02, Math.pow(Math.abs(u) ** 3 + Math.abs(v) ** 3, 1 / 3)); }
    A[i] = a; }
  const F = new Float32Array(N).fill(1); if (focus) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) F[y * w + x] = 1 - smooth(.85, 1.5, Math.hypot(((x + .5) / w - focus[0]) / focus[2], ((y + .5) / h - focus[1]) / focus[3]));   // 1 in the face, 0 far from it
  const fw0 = f => f[2] / .62;
  // local contrast, then stretch between the 3rd and 97th percentile
  const blur = r => { const s = new Float32Array(N), t = new Float32Array(N), q = new Float32Array(N), u = new Float32Array(N); for (let i = 0; i < N; i++) { s[i] = L[i] * A[i]; q[i] = A[i]; } const pass = (a, b, st, len, lines, ls) => { for (let l = 0; l < lines; l++) { let sum = 0; const o = l * ls; for (let i = -r; i <= r; i++) if (i >= 0 && i < len) sum += a[o + i * st]; for (let i = 0; i < len; i++) { b[o + i * st] = sum; if (i + r + 1 < len) sum += a[o + (i + r + 1) * st]; if (i - r >= 0) sum -= a[o + (i - r) * st]; } } }; for (let k = 0; k < 2; k++) { pass(s, t, 1, w, h, w); pass(t, s, w, h, w, 1); pass(q, u, 1, w, h, w); pass(u, q, w, h, w, 1); for (let i = 0; i < N; i++) { const m = (2 * r + 1) ** 2; s[i] /= m; q[i] /= m; } } for (let i = 0; i < N; i++) s[i] = q[i] > 1e-4 ? s[i] / q[i] : 0; return s; };
  const big = blur(Math.round(focus ? fw0(focus) * w * .16 : T * .1)), small = blur(focus ? 1 : 2), V = new Float32Array(N), hist = new Uint32Array(512); let tot = 0;
  for (let i = 0; i < N; i++) { V[i] = L[i] + (focus ? 2 : 1.1) * (small[i] - big[i]) + .7 * (L[i] - small[i]); if (A[i] > .5 && F[i] > .5) { hist[clamp((V[i] + .5) * 256 | 0, 0, 511)]++; tot++; } }
  let lo = 0, hi = 511, acc = 0; for (; lo < 511 && (acc += hist[lo]) < tot * .04; lo++); acc = 0; for (; hi > lo + 8 && (acc += hist[hi]) < tot * .05; hi--); lo = lo / 256 - .5; hi = hi / 256 - .5;
  for (let i = 0; i < N; i++) V[i] = clamp((V[i] - lo) / (hi - lo));
  const rho = new Float32Array(N), E = new Float32Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (A[i] < .04) continue; const gr = Math.hypot(V[i + 1] - V[i - 1], V[i + w] - V[i - w]), ga = has ? Math.hypot(A[i + 1] - A[i - 1], A[i + w] - A[i - w]) : 0; E[i] = ga; rho[i] = A[i] * (.02 + Math.pow(V[i], focus ? 2.3 : 2) + .2 * Math.min(1, gr * 2) * V[i]) * (focus ? .3 + .7 * F[i] : 1) + .4 * Math.min(1, ga * 1.6); }
  const sc0 = Math.min(box[0] / w, box[1] / h), gapPx = (opts.gap ?? .0115) / sc0; let mass = 0, mx = 0; for (let i = 0; i < N; i++) { mass += rho[i]; if (rho[i] > mx) mx = rho[i]; } if (!(mass > 0)) return { pts: new Float32Array(0), col: new Uint8Array(0), z: new Float32Array(0), aspect: 1, scale: 1 };
  n = Math.min(n, Math.max(60, Math.floor(mass / Math.min(mx, 1.2) / (gapPx * gapPx * .866)))); const P = stipple(rho, w, h, n, opts.seed >>> 0 || 5, [], 30), out = [];
  for (const p of P) { const x = clamp(p[0] | 0, 1, w - 2), y = clamp(p[1] | 0, 1, h - 2); let r = 0, gg = 0, b = 0, v = 0, e = 0; for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const i = (y + j) * w + x + q; r += d[i * 4]; gg += d[i * 4 + 1]; b += d[i * 4 + 2]; v += V[i]; e = Math.max(e, E[i]); } v /= 9; const t = .1 + .9 * Math.pow(v, 1.25), m = Math.max(r, gg, b, 1), l = .3 * r + .59 * gg + .11 * b, f = q => clamp((l + (q - l) * 1.45) / m) * 255 * Math.max(t, e > .25 ? .5 : 0); out.push([p[0], p[1], [f(r), f(gg), f(b)], v * .08 * w]); }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of out) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const r = pack(out, x0, x1, y0, y1, box); r.mode = has ? 'person' : 'photo'; return r;
}
