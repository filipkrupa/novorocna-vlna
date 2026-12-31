// genome.js — 32 bytes that describe one firework. Pure JS (also runs in Node). Every byte string decodes to something drawable;
// safe() measures the drawn silhouette, so it also protects against hostile links and unlucky crossings.
// Crossing: the outer shell comes from one parent, the core from the other, numbers are interpolated, hue on the circle.
import { rng, hash32 } from '../contract.js';
export const SIZE = 32, STRIDE = 48;      // STRIDE = bytes per star in the GPU buffer (3 × vec4 float… 8 floats + 4 × rgba8)
export const KINDS = Object.freeze(['peony', 'chrysanthemum', 'willow', 'palm', 'ring', 'saturn', 'crossette', 'multibreak', 'flower', 'galaxy', 'knot', 'heart', 'comet', 'dandelion']);
const K = Object.fromEntries(KINDS.map((k, i) => [k, i])), TAU = Math.PI * 2;
//            drag grav life trail strength head n   grain
const BASE = [[2.7, .20, 1.9, .34, .75, 1.15, 620, .2], [2.2, .17, 2.4, .85, .95, .9, 520, .55], [1.75, .40, 4.6, 1.9, 1.0, .35, 420, .95], [1.7, .36, 3.0, 1.15, 1.25, .8, 300, .7],
  [2.3, .15, 2.2, .26, .7, 1.1, 460, .25], [2.4, .16, 2.3, .22, .6, 1.1, 620, .2], [1.6, .20, 2.5, .55, 1.3, 1.0, 330, .5], [1.9, .20, 2.7, .24, .7, 1.0, 720, .3],
  [2.3, .15, 2.3, .34, .7, 1.05, 620, .25], [1.9, .09, 2.7, .42, .75, .95, 640, .35], [2.1, .11, 2.5, .28, .7, 1.05, 620, .25], [2.4, .15, 2.4, .22, .6, 1.15, 460, .2],
  [1.25, .55, 3.6, 1.5, 1.7, 1.2, 170, .9], [2.5, .14, 2.7, .42, .65, .9, 560, .4]];
const FLAT = new Set([K.flower, K.galaxy, K.knot, K.heart]), CORE = [K.peony, K.ring, K.heart, K.flower, K.knot, K.saturn], HOST = new Set([K.peony, K.chrysanthemum, K.willow, K.ring, K.dandelion]);
const KNOTS = [[2, 5], [2, 7], [3, 5], [3, 7], [3, 8]], PETALS = [5, 7, 8, 5];

/* ───────── colour: the chemistry of real stars, linear light ───────── */
const RING = [[1, .085, .05], [1, .30, .045], [1, .56, .13], [.30, 1, .22], [.07, .90, .62], [.10, .30, 1], [.46, .15, 1], [1, .16, .46]];
const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const SILVER = [.86, .90, 1], GOLD = [1, .50, .13];
export function hueColor(h, sat = 1) { h = ((h % 1) + 1) % 1 * 8; const i = Math.floor(h); return mix3(SILVER, mix3(RING[i], RING[(i + 1) & 7], h - i), sat); }

/* ───────── decoding ───────── */
export function toBytes(g) { return Uint8Array.from(g); }
export function fromBytes(b) { if (!b || b.length !== SIZE) return null; return Uint8Array.from(b); }
const kindIx = g => g[0] % 14;
export function kind(g) { return KINDS[kindIx(g)]; }
export function decode(g) {
  const a = kindIx(g), B = BASE[a], u = i => g[i] / 255, m = (i, lo, hi) => mix(lo, hi, u(i));
  let h1 = u(13), h2 = h1 + mix(.22, .78, u(14)), sat = g[15] < 34 ? .06 : m(15, .82, 1);
  if (a === K.willow && g[26] < 190) { h1 = .22 + .05 * u(13); sat = 1; }            // a willow is mostly glowing charcoal
  const core = HOST.has(a) && g[2] > 120 ? CORE[g[1] % CORE.length] : -1;
  return {
    kind: a, core, coreSize: m(2, .34, .54), a: g[3], b: g[4], c: g[5], seed: g[6] | g[7] << 8, yaw: m(7, -1, 1), tilt: m(8, -1, 1),
    drag: B[0] * m(9, .85, 1.18), grav: B[1] * m(10, .7, 1.4), life: B[2] * m(11, .88, 1.16), trail: B[3] * m(12, .7, 1.4), strength: B[4], head: B[5], n: B[6], grain: Math.min(1, B[7] * m(18, .7, 1.3)),
    c1: hueColor(h1, sat), c2: hueColor(h2, g[15] < 34 ? .75 : 1), c3: hueColor(h1 + mix(.35, .65, u(20)), .95), hue: ((h1 % 1) + 1) % 1, hue2: ((h2 % 1) + 1) % 1, sat,
    scheme: a === K.willow ? (g[16] % 3 ? 5 : 0) : g[16] % 6, crackle: a === K.dandelion ? 1 : g[17] > 176 ? (g[17] - 150) / 130 : 0, twinkle: g[23] > 150 ? (g[23] - 120) / 135 : .12,
    pistil: core < 0 && g[19] > 110, tips: (a === K.peony || a === K.chrysanthemum) && g[22] > 178, tau: m(22, .52, .78), goldTrail: g[26] > 105, smoke: m(30, .6, 1.2), size: m(24, .9, 1.12), flash: m(25, .75, 1.15), thick: m(27, .02, .16), snd: [g[28], g[29]],
  };
}
export function palette(g) { const s = decode(g), o = [s.c1, s.c2]; if (s.pistil || s.core >= 0) o.push(s.c3); return o.map(c => c.map(v => Math.round(255 * Math.pow(Math.min(1, v), 1 / 2.2)))); }
export function sound(g) { const s = decode(g); return { size: Math.min(1, .35 + .5 * g[29] / 255 + (s.kind === K.willow || s.kind === K.multibreak ? .15 : 0)), crackle: Math.max(s.crackle, s.grain > .6 ? .35 : 0) * (.6 + .4 * g[28] / 255), delay: s.kind === K.multibreak || s.kind === K.crossette ? s.tau : s.crackle > 0 ? s.life * .55 : .12 }; }

/* ───────── shapes ───────── */
// one star: x,y,z (final radius = 1), v1 xyz, tau, lifeMul, shade 0..1, trail, crackle, head, lead
function sphere(i, n) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * 2.399963229728653; return [Math.cos(t) * r, y, Math.sin(t) * r]; }
function shape(k, i, n, s, R, dirs) {
  const f = (i + .5) / n, w = f * TAU, th = 1 - s.thick * R();
  switch (k) {
    case K.ring: { const m = 1 + s.a % 3, j = i % m, q = (Math.floor(i / m) + .5) / Math.ceil(n / m) * TAU, al = m === 1 ? 1.15 : .75 + j * (m === 2 ? 1.25 : .95), be = j * 2.1 + s.b * .02, x = Math.cos(q), y = Math.sin(q); // circles leaning in different directions, never edge-on
      const p = [x, y * Math.sin(al), y * Math.cos(al)]; return { p: turnZ(p, be).map(v => v * (.985 + .03 * R())), c: j / Math.max(1, m - 1) }; }
    case K.saturn: { if (i % 5 < 3) { const d = sphere(i, n); return { p: d.map(v => v * .56 * th), c: 0 }; } const q = R() * TAU, r = .96 + .09 * R(); return { p: turnZ([Math.cos(q) * r, Math.sin(q) * r * .36, Math.sin(q) * r * .93], .25 + .3 * s.yaw), c: 1 }; }
    case K.flower: { const m = PETALS[s.a % 4], L = 2 + s.b % 2, l = i % L, P = .34 + .66 * Math.pow(Math.abs(Math.cos(m * (w + l * Math.PI / m) / 2)), .75), r = (1 - .30 * l) * P * (R() < .22 ? .45 + .5 * R() : 1); return { p: [Math.cos(w) * r, Math.sin(w) * r, .16 * (l - .5) + .05 * (R() - .5)], c: l / (L - 1) }; }
    case K.galaxy: { const m = s.a & 1 ? 2 : 5, fill = R() < .3, r = Math.sqrt(R()) * .97 + .03, q = i % m * TAU / m + r * (m === 2 ? 6.6 : 3.1) + (R() - .5) * (fill ? TAU : .34 * (1.2 - r)); return { p: [Math.cos(q) * r, Math.sin(q) * r, .1 * (R() - .5)], c: r }; }
    case K.knot: { const [p, q] = KNOTS[s.a % 5], r = .67 + .31 * Math.cos(q * w); return { p: [Math.cos(p * w) * r, Math.sin(p * w) * r, .3 * Math.sin(q * w)], c: .5 + .5 * Math.sin(w * p) }; }
    case K.heart: { const x = Math.pow(Math.sin(w), 3), y = (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) / 16, e = i % 4 === 3 ? .62 : 1; return { p: [x * .98 * e, (y + .1) * e, .08 * (R() - .5)], c: e < 1 ? 1 : 0 }; }
    case K.palm: { const D = dirs[i % dirs.length], r = .80 + .28 * R(), j = .055; return { p: [(D[0] + j * (R() - .5)) * r, (D[1] + j * (R() - .5)) * r, (D[2] + j * (R() - .5)) * r], c: R() }; }
    case K.comet: { const D = dirs[i % dirs.length], r = .93 + .14 * R(), j = .03; return { p: [(D[0] + j * (R() - .5)) * r, (D[1] + j * (R() - .5)) * r, (D[2] + j * (R() - .5)) * r], c: R() }; }
    default: { const d = sphere(i, n); return { p: d.map(v => v * th), c: k === K.peony ? (R() < .5 ? 0 : 1) : 1 - (1 - th) * 5 }; }
  }
}
function turnZ(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }
function turnX(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; }
function turnY(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; }
function orient(p, k, s) { // flat figures stay within ~45° of facing the viewer
  if (k === K.heart) return turnX(turnY(turnZ(p, s.yaw * .12), s.tilt * .22), s.yaw * .25);
  if (FLAT.has(k)) return turnX(turnY(turnZ(p, s.c * .025), s.yaw * .6), s.tilt * .6);
  if (k === K.palm || k === K.comet || k === K.saturn) return turnY(p, s.yaw * .5);
  return turnX(turnY(turnZ(p, s.c * .025), s.yaw * 3), s.tilt * .5);
}
// CPU list of stars. Deterministic: same bytes + same n → same list on every phone.
export function stars(g, nWanted) {
  const s = decode(g), n = nWanted || s.n, R = rng(hash32('stars' + s.seed) ^ s.kind), out = [], k = s.kind;
  const put = (p, o) => out.push(Object.assign({ p, v: [0, 0, 0], tau: 0, life: .9 + .2 * R(), c: 0, part: 0, trail: 1, crackle: 0, head: 1, lead: 1 }, o));
  const nIn = s.core >= 0 ? Math.round(n * .34) : s.pistil && k !== K.comet && k !== K.multibreak ? Math.round(n * .16) : 0, nOut = n - nIn;
  if (k === K.crossette || k === K.multibreak) {
    const cr = k === K.crossette, m = cr ? 14 + s.a % 9 : 7 + s.a % 5, per = Math.max(5, Math.floor(nOut / m)), split = 5 + s.b % 2;
    for (let j = 0; j < m; j++) {
      let d = sphere(j, m); d = turnY(turnX(d, s.tilt * .8 + .3), s.yaw * 3); const r = cr ? .78 + .1 * R() : .66 + .16 * R(), P = d.map(v => v * r), tau = s.tau * (cr ? 1.15 : .95 + .5 * R()), a0 = R() * TAU;
      for (let i = 0; i < per; i++) {
        let v; if (cr) { const a = a0 + (i % split) * TAU / split, e = .30 * (1 + .12 * R()); v = [Math.cos(a) * e, Math.sin(a) * e, (R() - .5) * .1]; } else { const e = .34 * (1 - .12 * R()); v = sphere(i, per).map(x => x * e); }
        put(P, { v, tau, c: cr ? 1 : j / (m - 1), part: cr ? 0 : j % 3, trail: cr ? 1.1 : .8, lead: i === 0 ? 1 : 0, crackle: s.crackle * (R() < .5), life: cr ? .95 + .1 * R() : .9 + .3 * R() });
      }
    }
  } else {
    let dirs = null;
    if (k === K.palm) { const m = 9 + s.a % 7; dirs = Array.from({ length: m }, (_, j) => { const d = sphere(j, m); d[1] = d[1] * .85 + .28; const l = Math.hypot(...d), e = .92 + .16 * R(); return d.map(v => v / l * e); }); }
    if (k === K.comet) { const m = 11 + s.a % 8; dirs = Array.from({ length: m }, (_, j) => { const a = mix(-1.28, 1.28, j / (m - 1)) + .06 * (R() - .5), e = .42 + .72 * ((j * 5 % 8) / 7) + .08 * R(); return [Math.sin(a) * e * .92, Math.cos(a) * e * 1.18 + .16, .5 * (R() - .5)]; }); }
    for (let i = 0; i < nOut; i++) { const q = shape(k, i, nOut, s, R, dirs), thick = k === K.palm || k === K.comet; put(orient(q.p, k, s), { c: q.c, trail: thick ? (i < dirs.length ? 1.5 : .55) : 1, head: thick && i >= dirs.length ? .6 : 1, crackle: s.crackle * (k === K.dandelion || R() < .6) }); }
    if (s.tips) for (let j = 0; j < 16; j++) { const d = turnY(sphere(j, 16), 1 + s.yaw), a0 = R() * TAU; for (let i = 0; i < 7; i++) { const a = a0 + i * TAU / 7; put(d.map(v => v * 1.02), { v: [Math.cos(a) * .22, Math.sin(a) * .22, .1 * (R() - .5)], tau: s.tau * 1.35, part: 2, c: 1, lead: i ? 0 : 1, trail: 1.2 }); } }
  }
  for (let i = 0; i < nIn; i++) { const kk = s.core >= 0 ? s.core : K.peony, q = shape(kk, i, nIn, s, R, null), z = s.core >= 0 ? s.coreSize : .34; put(orient(q.p, kk, s).map(v => v * z), { c: q.c, part: 1, trail: .5, life: .8 + .15 * R() }); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; } // shuffled, so a prefix is an even sample…
  out.sort((a, b) => (b.tau > 0 && b.lead) - (a.tau > 0 && a.lead));                                                  // …with the carriers of a second break always present
  return { s, list: out };
}
function colours(s, o) {
  let a = s.c1, b = s.c1; const y = o.p[1];
  if (o.part === 1) a = b = s.c3; else if (o.part === 2) a = b = s.c2;
  else switch (s.scheme) { case 1: b = s.c2; break; case 2: a = b = mix3(s.c1, s.c2, Math.min(1, Math.max(0, o.c))); break; case 3: a = b = y + o.p[0] * s.yaw > 0 ? s.c1 : s.c2; break; case 4: a = b = o.c > .5 ? s.c2 : s.c1; break; case 5: a = GOLD; b = s.kind === K.willow ? mix3(GOLD, SILVER, .3) : s.c1; break; default: break; }
  return [a, b];
}
// GPU buffer: float v0.xyz, life | float v1.xyz, tau | rgba8 colA+trail | colB+crackle | rnd×4 | head, lead, twinkle, -
export function build(g, n) {
  const { s, list } = stars(g, n), N = list.length, buf = new ArrayBuffer(N * STRIDE), f = new Float32Array(buf), b = new Uint8Array(buf), R = rng(s.seed + 77), q = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  list.forEach((o, i) => {
    const F = i * 12, B = i * STRIDE + 32, [a, c] = colours(s, o), z = o.tau > 0 ? 1 : .965 + .07 * R();
    f[F] = o.p[0] * z; f[F + 1] = o.p[1] * z; f[F + 2] = o.p[2] * z; f[F + 3] = o.life * s.life; f[F + 4] = o.v[0]; f[F + 5] = o.v[1]; f[F + 6] = o.v[2]; f[F + 7] = o.tau;
    for (let j = 0; j < 3; j++) { b[B + j] = q(Math.sqrt(a[j])); b[B + 4 + j] = q(Math.sqrt(c[j])); }
    b[B + 3] = q(o.trail / 2); b[B + 7] = q(o.crackle); for (let j = 0; j < 4; j++) b[B + 8 + j] = R() * 256; b[B + 12] = q(o.head / 2); b[B + 13] = o.lead ? 255 : 0; b[B + 14] = q(s.twinkle);
  });
  return { buf, count: N, spec: s };
}

/* ───────── measuring by looks ───────── */
export function flyAt(s, o, t) { // same closed formula as the shader (linear drag), plus the slight perspective
  const k = s.drag, vy = -s.grav / k, leg = (x, v, d) => { const e = Math.exp(-k * d), q = (1 - e) / k, r = d < .05 ? .5 * k * d * d : d - q; return [x.map((c, i) => c + v[i] * q + (i === 1 ? vy * r : 0)), v.map((c, i) => c * e + (i === 1 ? vy * (1 - e) : 0))]; };
  const two = o.tau > 0 && t > o.tau; let [p, v] = leg([0, 0, 0], o.p.map(c => c * k), two ? o.tau : t); if (two) [p] = leg(p, v.map((c, i) => c + o.v[i] * k), t - o.tau);
  const w = 1 / (1 - p[2] * .2); return [p[0] * w, p[1] * w];
}
const memo = new WeakMap();
export function features(g) {
  let F = memo.get(g); if (F) return F;
  const { s, list } = stars(g, 420), P = list.map(o => flyAt(s, o, Math.min(1.5, s.life * .55))), n = P.length; let cx = 0, cy = 0; for (const p of P) { cx += p[0] / n; cy += p[1] / n; }
  let xx = 0, yy = 0, xy = 0, rm = 0; const out = new Float64Array(16), ring = new Float64Array(8), fill = new Float64Array(16);
  const L = P.map(p => { const x = p[0] - cx, y = p[1] - cy, r = Math.hypot(x, y); xx += x * x / n; yy += y * y / n; xy += x * y / n; rm = Math.max(rm, r); return [r, Math.atan2(y, x)]; });
  for (const [r, a] of L) { const i = Math.floor((a / TAU + 1) % 1 * 16) & 15; out[i] = Math.max(out[i], r / rm); fill[i] += 16 / n / 3; ring[Math.min(7, Math.floor(r / rm * 8))] += 1 / n; }
  const tr = xx + yy, d = Math.sqrt(Math.max(0, (xx - yy) ** 2 / 4 + xy * xy)), axis = Math.sqrt(Math.max(0, tr / 2 - d) / Math.max(1e-9, tr / 2 + d));
  F = { s, pts: P, out, fill, ring, axis, rm }; memo.set(g, F); return F;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d) * 2; };
export function distance(a, b) {
  const A = features(a), B = features(b), p = A.s, q = B.s; let o = 0, f = 0, r = 0; for (let i = 0; i < 16; i++) { o += Math.abs(A.out[i] - B.out[i]) / 16; f += Math.abs(A.fill[i] - B.fill[i]) / 16; } for (let i = 0; i < 8; i++) r += Math.abs(A.ring[i] - B.ring[i]) / 2;
  const shape = Math.min(1, o * 1.6 + f + r * .7 + Math.abs(A.axis - B.axis) * .5), sa = p.sat > .5, sb = q.sat > .5, hue = sa && sb ? .65 * hueGap(p.hue, q.hue) + .35 * hueGap(p.hue2, q.hue2) : sa !== sb ? .7 : 0;
  const move = Math.min(1, Math.abs(p.trail - q.trail) * .8 + Math.abs(p.life - q.life) * .25 + Math.abs(p.crackle - q.crackle) * .3 + Math.abs(p.grav - q.grav) + (p.scheme !== q.scheme ? .15 : 0));
  return Math.max(0, Math.min(1, .45 * shape + .33 * hue + .22 * move));
}
// Silhouette test on any set of 2D points: rejects long two-lobed figures and hooked 3/4/6-fold figures. Exported for the tests.
export function safeShape(pts, oneCurve) {
  const n = pts.length; let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / n; cy += p[1] / n; }
  let xx = 0, yy = 0, xy = 0, rm = 0; const L = pts.map(p => { const x = p[0] - cx, y = p[1] - cy, r = Math.hypot(x, y); xx += x * x; yy += y * y; xy += x * y; rm = Math.max(rm, r); return [r, Math.atan2(y, x)]; });
  if (!(rm > .05) || !Number.isFinite(rm)) return false;
  const d = Math.sqrt((xx - yy) ** 2 / 4 + xy * xy), t = (xx + yy) / 2; if (Math.sqrt(Math.max(0, t - d) / (t + d)) < .45) return false;
  if (oneCurve) return true;                  // a heart or an upward fan has no arms, only its proportions matter
  const H = [[.25, .5], [.5, .75], [.75, 1.01]].map(([a, b]) => { const S = L.filter(q => q[0] >= a * rm && q[0] < b * rm); return S.length < 12 ? null : [2, 3, 4, 6].map(m => { let c = 0, s = 0; for (const q of S) { c += Math.cos(m * q[1]); s += Math.sin(m * q[1]); } return [Math.hypot(c, s) / S.length, Math.atan2(s, c) / m, m]; }); }).filter(Boolean);
  for (const ix of [1, 2, 3]) {
    const strong = H.filter(h => h[ix][0] > .42 && (ix === 1 || h[0][0] < h[ix][0] * .9) && (ix !== 3 || h[1][0] < h[ix][0] * .9));
    if (strong.length < 2) continue; const m = strong[0][ix][2], step = TAU / m; for (let i = 1; i < strong.length; i++) { let q = Math.abs(strong[i][ix][1] - strong[0][ix][1]) % step; q = Math.min(q, step - q); if (q > .2) return false; }
    if (ix === 2 && strong.length === H.length && strong.every(h => h[2][0] > .6)) return false;    // a plain cross as well
  }
  return true;
}
export function safe(g) { return !!g && g.length === SIZE && safeShape(features(g).pts, kindIx(g) === K.heart || kindIx(g) === K.comet); }

/* ───────── making new ones ───────── */
function raw(seed) { const R = rng(hash32('g' + (seed >>> 0))), g = new Uint8Array(SIZE); for (let i = 0; i < SIZE; i++) g[i] = R() * 256; return g; }
export function random(seed) { for (let i = 0; ; i++) { const g = raw((seed + Math.imul(i, 0x9E3779B1)) >>> 0); if (i > 40 || safe(g)) return g; } }
export function cross(a, b, seed) {
  for (let t = 0; ; t++) {
    const R = rng(hash32('x' + (seed >>> 0) + '.' + t)), g = new Uint8Array(SIZE), flip = R() < .5, p = flip ? b : a, q = flip ? a : b; let w = .2 + .6 * R();
    for (let i = 0; i < SIZE; i++) g[i] = Math.round(mix(p[i], q[i], Math.max(0, Math.min(1, w + .3 * (R() - .5)))));
    g[0] = p[0]; for (const i of [3, 4, 5, 16, 26]) g[i] = R() < .5 ? p[i] : q[i];                        // categories are inherited, never averaged
    const kq = kindIx(q), c = CORE.indexOf(kq); if (c >= 0 && HOST.has(kindIx(p))) { g[1] = c; g[2] = 150 + R() * 105; } else g[1] = q[1];
    const lerpHue = (x, y) => { let d = ((y - x) % 256 + 384) % 256 - 128; return (x + d * w + 256) & 255; };
    if (R() < .5) { g[13] = p[13]; g[14] = (((q[13] - p[13] + 256) & 255) - 56) / 144 * 255 & 255; } else { g[13] = lerpHue(p[13], q[13]); g[14] = lerpHue(p[14], q[14]); }
    g[6] = R() * 256; if (R() < .25) g[Math.floor(R() * 20) + 12] = R() * 256;                             // a small mutation keeps the family alive
    if (safe(g)) return g; if (t > 24) return Uint8Array.from(p);
  }
}
export function fresh(history, seed) {
  const H = (history || []).slice(-50).filter(h => h && h.length === SIZE).map(h => h instanceof Uint8Array ? h : Uint8Array.from(h)), last = H.length ? kindIx(H[H.length - 1]) : -1; let best = null, bd = -1;
  for (let i = 0; i < 60; i++) { const g = random((seed + Math.imul(i, 0x5bd1e995)) >>> 0); if (kindIx(g) === last && i < 40) continue; let d = 1; for (const h of H) { d = Math.min(d, distance(g, h)); if (d <= bd) break; } if (d > .2) return g; if (d > bd) { bd = d; best = g; } }
  return best || random(seed);
}

/* ───────── names ───────── */
const ADJ = { sk: [['Rubínový', 'Rubínová', 'Rubínové'], ['Jantárový', 'Jantárová', 'Jantárové'], ['Zlatý', 'Zlatá', 'Zlaté'], ['Smaragdový', 'Smaragdová', 'Smaragdové'], ['Tyrkysový', 'Tyrkysová', 'Tyrkysové'], ['Modrý', 'Modrá', 'Modré'], ['Fialový', 'Fialová', 'Fialové'], ['Ružový', 'Ružová', 'Ružové'], ['Strieborný', 'Strieborná', 'Strieborné']],
  en: ['Ruby', 'Amber', 'Golden', 'Emerald', 'Turquoise', 'Blue', 'Violet', 'Rose', 'Silver'], es: [['rojo', 'roja'], ['ámbar'], ['dorado', 'dorada'], ['esmeralda'], ['turquesa'], ['azul'], ['violeta'], ['rosa'], ['plateado', 'plateada']],
  uk: [['Рубіновий', 'Рубінова', 'Рубінове'], ['Бурштиновий', 'Бурштинова', 'Бурштинове'], ['Золотий', 'Золота', 'Золоте'], ['Смарагдовий', 'Смарагдова', 'Смарагдове'], ['Бірюзовий', 'Бірюзова', 'Бірюзове'], ['Блакитний', 'Блакитна', 'Блакитне'], ['Фіалковий', 'Фіалкова', 'Фіалкове'], ['Рожевий', 'Рожева', 'Рожеве'], ['Срібний', 'Срібна', 'Срібне']] };
// noun + gender (0 m, 1 f, 2 n); chrysanthemum is called an aster: in Slovakia and Ukraine chrysanthemums belong to graves
const NOUN = { sk: [['pivonka', 1], ['astra', 1], ['vŕba', 1], ['palma', 1], ['prsteň', 0], ['Saturn', 0], ['vločka', 1], ['kytica', 1], ['kvet', 0], ['galaxia', 1], ['čipka', 1], ['srdce', 2], ['kométa', 1], ['púpava', 1]],
  en: ['Peony', 'Aster', 'Willow', 'Palm', 'Ring', 'Saturn', 'Snowflake', 'Bouquet', 'Blossom', 'Galaxy', 'Lace', 'Heart', 'Comet', 'Dandelion'],
  es: [['Peonía', 1], ['Áster', 0], ['Sauce', 0], ['Palmera', 1], ['Anillo', 0], ['Saturno', 0], ['Copo', 0], ['Ramo', 0], ['Flor', 1], ['Galaxia', 1], ['Encaje', 0], ['Corazón', 0], ['Cometa', 0], ['Vilano', 0]],
  uk: [['півонія', 1], ['айстра', 1], ['верба', 1], ['пальма', 1], ['перстень', 0], ['Сатурн', 0], ['сніжинка', 1], ['букет', 0], ['квітка', 1], ['галактика', 1], ['мереживо', 2], ['серце', 2], ['комета', 1], ['кульбаба', 1]] };
export function name(g, lang = 'sk') {
  const s = decode(g), c = s.scheme === 5 ? 2 : s.sat < .5 ? 8 : Math.round(s.hue * 8) & 7, l = NOUN[lang] ? lang : 'en', N = NOUN[l][s.kind], A = ADJ[l][c];
  return l === 'en' ? A + ' ' + N : l === 'es' ? N[0] + ' ' + (A[N[1]] || A[0]) : A[N[1]] + ' ' + N[0];
}

/* ───────── the same genome as a flower of light ───────── */
// strand: angle, u, length, type(0 petal 1 leaf 2 stem 3 stamen) | openAngle, width, pointedness, delay | base colour+brightness | tip colour+dew | rnd | twist
const SPECIES = [[7, 3, 1.18, .27, .92, 0], [13, 1, 1.38, .15, .9, 0], [5, 1, 1.75, .20, .62, 0], [7, 1, 1.5, .16, .6, 0], [9, 1, 1.3, .25, 1.05, 0], [9, 2, 1.12, .18, .64, 0], [11, 1, 1.35, .17, .75, 0], [5, 3, 1.05, .36, 1.0, 0], [5, 1, 1.32, .42, 1.15, 0], [5, 2, 1.28, .30, .8, .55], [7, 2, 1.32, .22, .7, 0], [5, 2, 1.22, .40, 1.25, 0], [13, 2, 1.36, .13, .7, 0], [11, 2, 1.2, .16, .85, 0]];
export function bloomBuild(g, dens = 1) {
  const s = decode(g), S = SPECIES[s.kind], [P, L, open, width, pow, twist] = S, R = rng(s.seed + 5), rows = [], per = Math.max(9, Math.round((P * L > 16 ? 17 : 27) * dens)), T0 = 1.55;
  let hue = s.hue; if (hue < .12 || hue > .955) hue = .90; let c1 = hueColor(hue, s.sat < .5 ? .12 : .92), c2 = hueColor(s.hue2 < .1 ? .88 : s.hue2, .8); if (s.kind === K.chrysanthemum) { c1 = mix3(SILVER, c1, .35); c2 = c1; } if (s.kind === K.comet) { c1 = hueColor(.25); c2 = hueColor(.17); }
  const gold = [1, .62, .2], tipC = mix3(c1, c2, s.scheme % 2 ? .75 : .15), add = (a, b, cb, br, ct, dew) => rows.push([a, b, cb, br, ct, dew]);
  const at = g[8] / 255 * TAU / P;
  for (let l = 0; l < L; l++) for (let p = 0; p < P; p++) { const th = at + (p + l * .5) / P * TAU, len = (1 - .26 * l) * (1 + .07 * (R() - .5)), op = open * (1 - .34 * l) + .1 * (R() - .5); for (let i = 0; i < per; i++) { const u = (i + .5) / per * 2 - 1, edge = Math.abs(u); add([th, u, len, 0], [op, width * (1 - .12 * l), pow, T0 + .28 * (L - 1 - l) * 0 + .22 * l + .25 * R()], mix3(gold, c1, .55 + .45 * edge), .55 + .5 * (edge > .9 ? 1 : 0) + .18 * R(), mix3(c1, tipC, .4 + .6 * edge), R() < .3 ? .4 + .6 * R() : 0); } }
  const st = s.kind === K.dandelion ? 70 : 34; for (let i = 0; i < st; i++) add([R() * TAU, 0, (.13 + .15 * R()) * (s.kind === K.dandelion ? 2.4 : 1), 3], [.2 + 1.1 * Math.sqrt(R()), 0, 1, T0 + 1 + .5 * R()], [1, .5, .12], .7, [1, .75, .35], 1);
  const green = [.20, .75, .30]; for (let i = 0; i < 7; i++) add([i / 7 * TAU, 0, 1, 2], [0, 0, 1, 0], [.10, .5, .22], .8, [.35, .9, .4], i ? 0 : 1);
  for (const [side, h] of [[-1, .42], [1, .60]]) for (let i = 0; i < 15; i++) add([side, (i + .5) / 7.5 - 1, h > .5 ? .62 : .8, 1], [h, .15, .8, h * T0 + .1], [.10, .45, .2], .55 + .4 * (i === 7 || i === 0 || i === 14), green, 0);
  const N = rows.length, buf = new ArrayBuffer(N * STRIDE), f = new Float32Array(buf), b = new Uint8Array(buf), q = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  rows.forEach(([a, d, cb, br, ct, dew], i) => { f.set(a, i * 12); f.set(d, i * 12 + 4); const B = i * STRIDE + 32; for (let j = 0; j < 3; j++) { b[B + j] = q(Math.sqrt(cb[j])); b[B + 4 + j] = q(Math.sqrt(ct[j])); } b[B + 3] = q(br / 2); b[B + 7] = q(dew); for (let j = 0; j < 4; j++) b[B + 8 + j] = R() * 256; b[B + 12] = q(twist); });
  return { buf, count: N, spec: s, tint: mix3(c1, tipC, .3), life: 11 };
}
