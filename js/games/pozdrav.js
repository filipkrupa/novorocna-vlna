// pozdrav.js — "Pozdrav zo svetla": five seconds of your movement become a figure of light that travels inside a link.
// The link holds 12 curves of one uniform skeleton (no body proportions, no picture, no text): 314 bytes, always the same length.
import { LINK, rng, clipRect } from '../contract.js';

/* ───────── the movement: 12 channels, 100 samples, 5 s ───────── */
// 0 trunk, 1 shoulder line, 2 neck, 3/4 left upper arm/forearm, 5/6 right, 7/8 left thigh/shin, 9/10 right, 11 sway (sideways, not an angle).
// "left" = left on the screen. Limb angles are absolute: 0 hangs down, positive turns to the right of the screen. Trunk and neck: 0 = upright.
export const CH = 12, N = 100, SECS = 5, HZ = N / SECS;
const COEF = [23, 23, 23, 36, 36, 36, 36, 16, 16, 16, 16, 23];           // waving hands need more detail than legs; 300 in total
export const BYTES = 2 + CH + COEF.reduce((a, b) => a + b, 0);
const VER = 1, INKS = 6, LIMIT = [.6, .45, .6, 0, 0, 0, 0, 1.9, 2.2, 1.9, 2.2, .24], RATE = 16;     // rad/s; a hostile link cannot make the figure flicker
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrap = a => a - TAU * Math.round(a / TAU);
const COS = (() => { const c = new Float32Array(36 * N); for (let k = 0; k < 36; k++) for (let i = 0; i < N; i++) c[k * N + i] = Math.cos(Math.PI * (i + .5) * k / N); return c; })();

/** table: Float32Array(N*CH), unwrapped radians -> BYTES bytes */
export function encodeMotion(table, ink = 0) {
  const out = new Uint8Array(BYTES); out[0] = VER; out[1] = clamp(ink | 0, 0, INKS - 1); let o = 2 + CH; const ac = new Float64Array(36);
  for (let c = 0; c < CH; c++) {
    let top = 1e-4; for (let k = 0; k < COEF[c]; k++) { let s = 0; for (let i = 0; i < N; i++) s += table[i * CH + c] * COS[k * N + i]; ac[k] = s * (k ? 2 : 1) / N; if (k) top = Math.max(top, Math.abs(ac[k])); }
    const q = clamp(Math.ceil(Math.log(top / .004) / Math.log(1.031)), 0, 255), step = .004 * 1.031 ** q / 127; out[2 + c] = q;          // .004 … 9.6 rad
    out[o++] = Math.round(wrap(ac[0]) / TAU * 256) & 255; for (let k = 1; k < COEF[c]; k++) out[o++] = clamp(Math.round(ac[k] / step), -127, 127) & 255;
  }
  return out;
}
/** bytes from anywhere -> {table, ink} | null. Fixed length, every curve ends inside human limits. */
export function decodeMotion(b) {
  if (!(b instanceof Uint8Array) || b.length !== BYTES || b[0] !== VER || b[1] >= INKS) return null;
  const table = new Float32Array(N * CH), ac = new Float64Array(N); let o = 2 + CH;
  for (let c = 0; c < CH; c++) {
    const step = .004 * 1.031 ** b[2 + c] / 127, dc = wrap(b[o++] / 256 * TAU); ac.fill(0);
    for (let k = 1; k < COEF[c]; k++) { const v = (b[o++] << 24 >> 24) * step; if (v) for (let i = 0; i < N; i++) ac[i] += v * COS[k * N + i]; }
    let fast = 0; for (let i = 1; i < N; i++) fast = Math.max(fast, Math.abs(ac[i] - ac[i - 1]) * HZ); const top = c === 11 ? 2.5 : RATE, f = fast > top ? top / fast : 1;
    for (let i = 0; i < N; i++) { const v = dc + ac[i] * f; table[i * CH + c] = LIMIT[c] ? clamp(v, -LIMIT[c], LIMIT[c]) : v; }
  }
  return { table, ink: b[1] };
}
const MIX = .75; export const LOOP = SECS + MIX;                           // the end flows back into the beginning
/** Angles at time t of the endless loop. */
export function poseAt(table, t, out) {
  t = ((t % LOOP) + LOOP) % LOOP; const x = t * HZ - .5;
  if (t > SECS - .5 / HZ) { const k = ss(0, 1, (t - SECS + .5 / HZ) / (MIX + .5 / HZ)), e = (N - 1) * CH; for (let c = 0; c < CH; c++) { const a = table[e + c]; out[c] = a + (c === 11 ? table[c] - a : wrap(table[c] - a)) * k; } return out; }
  const i = clamp(Math.floor(x), 0, N - 2), k = clamp(x - i, 0, 1), a = i * CH; for (let c = 0; c < CH; c++) out[c] = lerp(table[a + c], table[a + CH + c], k); return out;
}

/* ───────── one skeleton for everybody, height ≈ 1, ground at 0 ───────── */
const LEN = { trunk: .285, neck: .125, sh: .098, hip: .052, up: .160, fore: .145, hand: .058, thigh: .235, shin: .225, sole: .03 }, FEET = .062;
// joints: 0 hips 1 chest 2 head · 3 4 5 left shoulder elbow wrist · 6 7 8 right · 9 10 11 left hip knee ankle · 12 13 14 right · 15 16 finger tips
export const newJoints = () => new Float32Array(34);
export function solve(a, j) {
  const low = i => Math.cos(a[i]) * LEN.thigh + Math.cos(a[i + 1]) * LEN.shin, hy = Math.max(.12, low(7), low(9)) + LEN.sole, hx = a[11];
  const cx = hx + Math.sin(a[0]) * LEN.trunk, cy = hy + Math.cos(a[0]) * LEN.trunk; j[0] = hx; j[1] = hy; j[2] = cx; j[3] = cy; j[4] = cx + Math.sin(a[2]) * LEN.neck; j[5] = cy + Math.cos(a[2]) * LEN.neck;
  const tc = Math.cos(a[1]), ts = Math.sin(a[1]), limb = (at, x, y, i, l1, l2) => { j[at] = x; j[at + 1] = y; x += Math.sin(a[i]) * l1; y -= Math.cos(a[i]) * l1; j[at + 2] = x; j[at + 3] = y; x += Math.sin(a[i + 1]) * l2; y -= Math.cos(a[i + 1]) * l2; j[at + 4] = x; j[at + 5] = y; };
  limb(6, cx - LEN.sh * tc, cy - LEN.sh * ts - .012, 3, LEN.up, LEN.fore); limb(12, cx + LEN.sh * tc, cy + LEN.sh * ts - .012, 5, LEN.up, LEN.fore);
  limb(18, hx - LEN.hip, hy, 7, LEN.thigh, LEN.shin); limb(24, hx + LEN.hip, hy, 9, LEN.thigh, LEN.shin);
  j[30] = j[10] + Math.sin(a[4]) * LEN.hand; j[31] = j[11] - Math.cos(a[4]) * LEN.hand; j[32] = j[16] + Math.sin(a[6]) * LEN.hand; j[33] = j[17] - Math.cos(a[6]) * LEN.hand; return j;
}
/** Two bones from s to w. Writes absolute angles; `side` -1/1 = where the elbow (or knee) prefers to point. */
function reach(sx, sy, wx, wy, l1, l2, side, a, i, knee) {
  let dx = wx - sx, dy = wy - sy, d = Math.hypot(dx, dy) || 1e-4; const m = clamp(d, Math.abs(l1 - l2) + .02, l1 + l2 - .0015); dx *= m / d; dy *= m / d; d = m;
  const base = Math.atan2(dx, -dy), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); let best = 0, bs = -9;
  for (const s of [-1, 1]) { const u = base + s * al, ex = Math.sin(u) * l1, ey = -Math.cos(u) * l1, q = knee ? ex * side : ex * side - .6 * ey - .06 * Math.abs(wrap(u - a[i])); if (q > bs) { bs = q; best = u; } }
  const f = Math.atan2(dx - Math.sin(best) * l1, -(dy + Math.cos(best) * l1)); a[i] += wrap(best - a[i]); a[i + 1] += wrap(f - a[i + 1]);
}
/** Legs for a body whose legs nobody saw: feet stay planted, hips sway and dip. */
function stand(a, dip) { const hy = LEN.thigh + LEN.shin - .003 - clamp(dip, 0, .09) * .42; reach(a[11] - LEN.hip, hy, -FEET, 0, LEN.thigh, LEN.shin, -1, a, 7, true); reach(a[11] + LEN.hip, hy, FEET, 0, LEN.thigh, LEN.shin, 1, a, 9, true); }
export function restPose(a = new Float32Array(CH)) { a.fill(0); a[3] = -.16; a[4] = -.05; a[5] = .16; a[6] = .05; stand(a, .008); return a; }

/* ───────── camera landmarks -> movement ───────── */
/** samples: [{t seconds from the start, p: Float32Array(99) | null}] -> {table, missing 0..1, arms 0..1 (share seen)} */
export function fromPoses(samples) {
  const vis = (p, i) => p[i * 3 + 2], X = (p, i) => p[i * 3], Y = (p, i) => p[i * 3 + 1], ok = samples.filter(s => s.p && vis(s.p, 11) > .5 && vis(s.p, 12) > .5 && Math.hypot(X(s.p, 11) - X(s.p, 12), Y(s.p, 11) - Y(s.p, 12)) > .03);
  // missing = the part of the five seconds further than .16 s from any good sample
  // … or, on a slow phone, further than the pace of its own looks at the picture: rare looks are not the dancer's fault
  const gaps = samples.slice(1).map((s, i) => s.t - samples[i].t).sort((a, b) => a - b), pace = gaps[gaps.length >> 1] || 0, tol = clamp(pace * .8, .16, .5);
  let miss = 0; for (let i = 0; i < N; i++) { const t = (i + .5) / HZ; if (!ok.some(s => Math.abs(s.t - t) < tol)) miss++; }
  const missing = miss / N; if (ok.length < 5) return { table: null, missing: 1, arms: 0 };
  const med = f => { const v = ok.map(f).sort((a, b) => a - b); return v[v.length >> 1]; }, sw = med(s => Math.hypot(X(s.p, 11) - X(s.p, 12), Y(s.p, 11) - Y(s.p, 12))), odd = med(s => X(s.p, 11) - X(s.p, 12)) < 0, L = odd ? 0 : 1, R = 1 - L;
  const mx = med(s => (X(s.p, 11) + X(s.p, 12)) / 2), my = med(s => (Y(s.p, 11) + Y(s.p, 12)) / 2), cols = Array.from({ length: CH + 1 }, () => []); // [t, v]
  const dir = (s, i, k, c, min) => { const p = s.p; if (vis(p, i) < .4 || vis(p, k) < .4) return; const dx = X(p, k) - X(p, i), dy = Y(p, k) - Y(p, i); if (Math.hypot(dx, dy) < min * sw) return; cols[c].push([s.t, Math.atan2(dx, -dy)]); };
  for (const s of ok) {
    const p = s.p, l = 11 + L, r = 11 + R, sx = (X(p, 11) + X(p, 12)) / 2, sy = (Y(p, 11) + Y(p, 12)) / 2, tilt = Math.atan2(Y(p, r) - Y(p, l), Math.max(.3 * sw, X(p, r) - X(p, l)));
    cols[1].push([s.t, tilt]); if (vis(p, 23) > .5 && vis(p, 24) > .5) cols[0].push([s.t, Math.atan2(sx - (X(p, 23) + X(p, 24)) / 2, Math.max(.2 * sw, sy - (Y(p, 23) + Y(p, 24)) / 2))]); else cols[0].push([s.t, tilt * -.35]);
    const ex = (X(p, 7) + X(p, 8)) / 2, ey = (Y(p, 7) + Y(p, 8)) / 2; if (vis(p, 7) > .4 || vis(p, 8) > .4) cols[2].push([s.t, Math.atan2(ex - sx, Math.max(.2 * sw, ey - sy))]);
    dir(s, 11 + L, 13 + L, 3, .28); dir(s, 13 + L, 15 + L, 4, .26); dir(s, 11 + R, 13 + R, 5, .28); dir(s, 13 + R, 15 + R, 6, .26); dir(s, 23 + L, 25 + L, 7, .55); dir(s, 25 + L, 27 + L, 8, .55); dir(s, 23 + R, 25 + R, 9, .55); dir(s, 25 + R, 27 + R, 10, .55);
    cols[11].push([s.t, clamp((sx - mx) / sw * .2, -.24, .24)]); cols[12].push([s.t, (sy - my) / sw * .2]);
  }
  const rest = restPose(), table = new Float32Array(N * CH), dipT = new Float32Array(N), share = c => cols[c].length / ok.length, legs = [7, 8, 9, 10].every(c => share(c) > .7);
  for (let c = 0; c <= CH; c++) {
    const v = cols[c], put = (i, x) => { if (c === CH) dipT[i] = x; else table[i * CH + c] = x; }; if (c >= 7 && c <= 10 && !legs) continue;
    if (v.length < 3 || share(c) < .15) { for (let i = 0; i < N; i++) put(i, c < CH ? rest[c] : 0); continue; }
    if (c > 2 && c < 11) for (let i = 1; i < v.length; i++) v[i][1] = v[i - 1][1] + wrap(v[i][1] - v[i - 1][1]);                                    // no jumps through ±180°
    let k = 0; const raw = new Float32Array(N); for (let i = 0; i < N; i++) { const t = (i + .5) / HZ; while (k < v.length - 1 && v[k + 1][0] < t) k++; const a = v[k], b = v[Math.min(k + 1, v.length - 1)]; raw[i] = b[0] > a[0] ? lerp(a[1], b[1], ss(0, 1, (t - a[0]) / (b[0] - a[0]))) : a[1]; }
    for (let i = 0; i < N; i++) { const g = j => raw[clamp(i + j, 0, N - 1)]; put(i, (g(0) * 6 + (g(-1) + g(1)) * 4 + g(-2) + g(2)) / 16); }                 // binomial low-pass
  }
  if (!legs) { const a = restPose(); let hi = -9; for (const d of dipT) hi = Math.max(hi, d); for (let i = 0; i < N; i++) { for (let c = 0; c < CH; c++) if (c < 7 || c > 10) a[c] = table[i * CH + c]; stand(a, .008 + (hi - dipT[i]) * .7); for (let c = 7; c < 11; c++) table[i * CH + c] = a[c]; } }
  return { table, missing, arms: Math.max(share(4), share(6)) };
}
/** A made-up greeting: for the demo, the tests and nothing else. k = 0…1 changes the dance. */
export function synthMotion(k = 0) {
  const t = new Float32Array(N * CH), a = restPose();
  for (let i = 0; i < N; i++) {
    const s = (i + .5) / HZ, b = Math.sin(s * TAU * .8), up = ss(.4, 1.1, s) * (1 - ss(3.5, 4.3, s)), both = ss(2.3, 2.9, s) * (1 - ss(3.9, 4.6, s));
    a[11] = .05 * b; a[0] = .09 * b + .05 * up; a[1] = .10 * up - .10 * both + .05 * b; a[2] = -.08 * b + .12 * up * (1 - both); a[5] = lerp(.18 + .1 * b, 2.25, up); a[6] = lerp(.08, 3.0 + .55 * Math.sin(s * TAU * (2.1 + .3 * k)), up);
    a[3] = lerp(-.35 - .2 * b, -2.3, both); a[4] = lerp(-.1 + .9 * Math.max(0, b), -3.0 - .5 * Math.sin(s * TAU * 2.1), both); stand(a, .012 + .035 * Math.abs(Math.cos(s * TAU * .8))); t.set(a, i * CH);
  }
  return t;
}

/* ───────── the figure: thousands of grains of light on a body with volume ───────── */
const PARTS = [ // from joint, to joint, radius from/to, share
  [3, 4, .031, .024, 1], [4, 5, .024, .016, .95], [5, 15, .017, .010, .42], [6, 7, .031, .024, 1], [7, 8, .024, .016, .95], [8, 16, .017, .010, .42],
  [9, 10, .047, .031, 1.9], [10, 11, .032, .018, 1.35], [12, 13, .047, .031, 1.9], [13, 14, .032, .018, 1.35], [1, 2, .024, .021, .35],
];
const TINT = [ // body, rim, trail
  [[1, .62, .25], [1, .34, .13], [1, .50, .16]], [[1, .70, .40], [1, .32, .30], [1, .42, .30]], [[1, .72, .36], [.55, .66, 1], [.60, .74, 1]],
  [[1, .66, .28], [.95, .42, .08], [1, .64, .18]], [[1, .74, .46], [.42, .80, .70], [.55, .90, .74]], [[1, .66, .38], [.86, .36, .70], [.95, .48, .72]],
];
function createFigure(tier) {
  const n = [1900, 2900, 3800][tier] ?? 2900, R = rng(1203), K = 10, G = new Float32Array(n * K), TR = 90, TRK = 3, buf = new Float32Array((n + TR * TRK * 2 + 260) * 8), J = [newJoints(), newJoints(), newJoints()], A = new Float32Array(CH), LAG = [0, .07, .16], H = newJoints();
  // grain: part, u, cos, front, depth(1 surface), lag index, three random numbers, spare
  const total = PARTS.reduce((s, p) => s + p[4], 0) + 4.3 + 1.7; let i = 0;
  const put = (part, m) => { for (let q = 0; q < m && i < n; q++, i++) { const f = R() * TAU, o = i * K, r = R() < .72 ? 1 : Math.sqrt(R()); G[o] = part; G[o + 1] = R(); G[o + 2] = Math.cos(f); G[o + 3] = Math.sin(f); G[o + 4] = r * (.94 + .1 * R()); const l = R(); G[o + 5] = l < .80 ? 0 : l < .92 ? 1 : 2; G[o + 6] = R(); G[o + 7] = R(); G[o + 8] = R(); } };
  PARTS.forEach((p, k) => put(k, Math.round(n * p[4] / total))); put(100, Math.round(n * 1.7 / total)); put(101, n);
  const wide = u => u < .32 ? lerp(.083, .067, ss(0, .32, u)) : u < .82 ? lerp(.067, .101, ss(.32, .82, u)) : lerp(.101, .060, ss(.82, 1.05, u) ** 1.5);
  const dust = Float32Array.from({ length: 260 * 4 }, () => R());
  return {
    /** back(q, out) = angles q seconds ago. o: {cx, gy, S, ink, gather 0..∞ seconds since birth, fade 0..1, t, soft} */
    draw(fx, back, o) {
      const { cx, gy, S, t, fade, gather, soft } = o, ink = TINT[o.ink] || TINT[0], [B, E, T] = ink; for (let k = 0; k < 3; k++) solve(back(LAG[k], A), J[k]); let c = 0; const amp = (soft ? .62 : .50) * fade * Math.sqrt(2900 / n), dot = (x, y, s, r, g, b, a, gl) => { buf[c] = x; buf[c + 1] = y; buf[c + 2] = s; buf[c + 3] = r; buf[c + 4] = g; buf[c + 5] = b; buf[c + 6] = a; buf[c + 7] = gl; c += 8; };
      const sz = .0062 * Math.sqrt(S);
      for (let i = 0; i < n; i++) {
        const q = i * K, part = G[q], u = G[q + 1], co = G[q + 2], si = G[q + 3], rr = G[q + 4], lag = G[q + 5], r1 = G[q + 6], r2 = G[q + 7], r3 = G[q + 8], j = J[lag]; let x, y, nx, ny;
        if (part < 100) {
          const p = PARTS[part], a = p[0] * 2, b = p[1] * 2, dx = j[b] - j[a], dy = j[b + 1] - j[a + 1], l = Math.hypot(dx, dy) || 1e-3; let w = lerp(p[2], p[3], u); w *= 1 + (p[4] > 1.2 ? .10 : .13) * Math.sin(Math.PI * Math.min(1, u * 1.5)); nx = -dy / l * co; ny = dx / l * co; x = j[a] + dx * u + nx * w * rr; y = j[a + 1] + dy * u + ny * w * rr;
        } else if (part === 100) { // head: an egg that leans with the neck
          const v = u * 2 - 1, w = Math.sqrt(Math.max(0, 1 - v * v)), hx = j[4] - j[2], hy = j[5] - j[3], l = Math.hypot(hx, hy) || 1, ax = hx / l, ay = hy / l; nx = co * w; ny = v; const px = nx * .047 * rr * (1 + .08 * v), py = v * .064 * rr; x = j[4] + ax * (py + .012) + ay * px; y = j[5] + ay * (py + .012) - ax * px;
        } else { // trunk between the line of the hips and the line of the shoulders
          const lx = j[12] - j[6], ly = j[13] - j[7], l = Math.hypot(lx, ly) || 1, ex = lerp(1, lx / l, u), ey = ly / l * u, v = u * 1.09 - .07, w = wide(clamp(v, 0, 1.05)); nx = co; ny = 0; x = lerp(j[0], j[2], v) + ex * w * co * rr; y = lerp(j[1], j[3], v) + ey * w * co * rr;
        }
        // breathing, and a few grains that leave the body and rise
        x += .0022 * Math.sin(t * 1.3 + r1 * 40); y += .0022 * Math.sin(t * 1.1 + r2 * 40); let k = 1;
        if (r3 < .055) { const f = (t * (.28 + .3 * r1) + r2) % 1; x += .03 * Math.sin(f * 5 + r1 * 30) * f; y += f * (.10 + .14 * r1); k = (1 - f) * Math.min(1, f * 8) * 1.5; }
        const lit = clamp(.42 + .34 * si + .30 * (ny * .8 - nx * .5), .10, 1.1), rim = 1 - Math.abs(si) * rr, tw = .72 + .5 * r1 * r1 + .22 * Math.sin(t * (2 + 3 * r2) + r1 * 60);
        // birth: grains climb out of the ground in a slow spiral and find their place
        if (gather < 3.2) { const g = ss(0, 1, (gather - .15 - .9 * r2 - .35 * y) / (.9 + .4 * r1)), h = 1 - g, an = r1 * TAU + h * 2.4; x = x * g + (Math.cos(an) * (.10 + .34 * r3) * (1 - .3 * h)) * h; y = y * g + (Math.sin(an) * .03 + .22 * r2 * (gather / 2)) * h; k *= ss(0, .5, gather - .5 * r2) * (.35 + .65 * g); }
        if (k < .01) continue; const a = amp * lit * tw * k * (lag ? (lag > 1 ? .45 : .7) : 1), e = clamp(rim * .75 + (lag ? .2 : 0), 0, 1), hot = r1 > .93 ? .5 : 0;
        dot(cx + x * S, gy + y * S, sz * (.62 + .75 * r2 * r2) * (hot ? 1.35 : 1), lerp(lerp(B[0], E[0], e), 1, hot), lerp(lerp(B[1], E[1], e), .88, hot), lerp(lerp(B[2], E[2], e), .7, hot), a * (1 + hot), r1 > .86 ? .34 : .10);
      }
      // ribbons of light behind fast hands
      if (gather > 1.6) {
        const D = soft ? .95 : .75, dq = D / TR; let lx = 0, ly = 0, rx = 0, ry = 0;
        for (let i = 0; i <= TR; i++) {
          const q = i * dq; solve(back(q, A), H); const hx = (H[30] + H[10]) / 2, hy = (H[31] + H[11]) / 2, gx = (H[32] + H[16]) / 2, gz = (H[33] + H[17]) / 2;
          if (i) for (let s = 0; s < 2; s++) {
            const x = s ? gx : hx, y = s ? gz : hy, ox = s ? rx : lx, oy = s ? ry : ly, v = Math.hypot(x - ox, y - oy) / dq, f = i / TR, I = ss(.35, 1.7, v) * (1 - f) ** 1.5 * fade; if (I < .01) continue;
            for (let m = 0; m < TRK; m++) { const h = dust[(i * 7 + m * 31 + s * 101) % 1040], z = dust[(i * 13 + m * 57 + s * 77) % 1040], k = (i - h) / i; const px = lerp(x, ox, h), py = lerp(y, oy, h), w = m ? .007 + .030 * f : .002; dot(cx + (px + (z - .5) * w) * S, gy + (py + (h - .5) * w - .05 * f * f) * S, m ? .0042 : .0088 * (1 - .55 * f), lerp(1, T[0], f), lerp(.80, T[1], Math.min(1, f * 2)), lerp(.50, T[2], Math.min(1, f * 2)), I * (m ? .75 : .62) * k ** .1, m ? .15 : .30); }
          }
          lx = hx; ly = hy; rx = gx; ry = gz;
        }
      }
      // a pool of light on the ground
      for (let i = 0; i < 200; i++) { const a = dust[i * 4] * TAU, r = Math.sqrt(dust[i * 4 + 1]), z = dust[i * 4 + 2]; dot(cx + (J[0][0] * .7 + Math.cos(a) * r * .25) * S, gy + (Math.sin(a) * r * .036) * S, .004 + .003 * z, B[0], B[1], B[2], (1 - r) * .5 * fade * Math.min(1, gather) * (.6 + .4 * Math.sin(t * 2 + z * 40)), .3); }
      fx.points(buf.length === c ? buf : buf.subarray(0, c), c / 8, { space: 'view' }); return J[0];
    },
  };
}
/** Moments when a hand goes up over the head's middle: [{t, side}] at least .45 s apart. A calm greeting still gets one. */
export function raises(table) {
  const a = new Float32Array(CH), j = newJoints(), out = [], armed = [true, true]; let top = -9, best = null, last = -9;
  for (let t = 0; t < SECS; t += .04) { solve(poseAt(table, t, a), j); for (let s = 0; s < 2; s++) { const h = j[(s ? 33 : 31)] - j[3]; if (h > top) { top = h; best = { t, side: s }; } if (h < .02) armed[s] = true; else if (h > .13 && armed[s] && t - last > .45) { armed[s] = false; last = t; out.push({ t, side: s }); } } }
  if (!out.length && best) out.push(best); return out.slice(0, 8);
}

/* ───────── texts ───────── */
const strings = {
  sk: { title: 'Pozdrav zo svetla', verb: 'Pozdrav', line: 'Zatancuj alebo zamávaj. Tvoj pohyb docestuje v odkaze.', loading: 'Rozsvecujem…', stand: 'Postav sa tak, aby bolo vidno ruky.', seen: 'Vidím ťa. Priprav sa…', now: 'Teraz!', go: 'Začať', finger: 'Radšej prstom', puppet: 'Chyť svetlo za ruku a zamávaj.', again: 'Ešte raz', send: 'Poslať', warn: 'Kto má odkaz, uvidí tvoj pohyb. Späť sa vziať nedá.', retry: 'Nebolo ťa dobre vidno. Skúsme to ešte raz.', arms: 'Ruky zostali mimo obrazu. Cúvni o krok.', noBody: 'Kamera ťa teraz nevidí. Pôjde to aj prstom.', done: 'Tvoj pozdrav je na ceste', doneLine: 'V odkaze je iba pohyb. Žiadna tvár, žiadny obraz.', linkText: 'Posielam ti pozdrav zo svetla. Ťukni a ožije.', from: 'Toto je skutočný pohyb. Ťuknutím ho zastavíš.', got: 'Pozdrav pre teba', gotLine: 'Niekto ho zatancoval svetlom. Ako odpovieš?', own: 'Pošli svoj', askT: 'Prišiel ti pozdrav zo svetla', askL: 'Tichá postava zo svetla sa pohne a kývne ti. Bez zvuku.', yes: 'Ukázať', no: 'Teraz nie', bad: 'Tento odkaz sa cestou poškodil.' },
  en: { title: 'A greeting of light', verb: 'Greet', line: 'Dance or wave. Your movement travels in a link.', loading: 'Lighting up…', stand: 'Stand so your hands are in the picture.', seen: 'I can see you. Get ready…', now: 'Now!', go: 'Start', finger: 'Use a finger', puppet: 'Take the light by the hand and wave.', again: 'Once more', send: 'Send', warn: 'Anyone with the link will see your movement. It cannot be taken back.', retry: 'I could not see you well. Let’s try again.', arms: 'Your hands were out of the picture. Take a step back.', noBody: 'The camera can’t see you right now. A finger works too.', done: 'Your greeting is ready to go', doneLine: 'The link holds only movement. No face, no picture.', linkText: 'I’m sending you a greeting of light. Tap and it comes alive.', from: 'This is a real movement. Tap to stop it.', got: 'A greeting for you', gotLine: 'Somebody danced this in light. How will you answer?', own: 'Send yours', askT: 'A greeting of light has arrived', askL: 'A quiet figure of light will move and wave to you. No sound.', yes: 'Show it', no: 'Not now', bad: 'This link was damaged on the way.' },
  es: { title: 'Un saludo de luz', verb: 'Saluda', line: 'Baila o saluda. Tu movimiento viaja en un enlace.', loading: 'Encendiendo…', stand: 'Colócate de forma que se vean tus manos.', seen: 'Ya te veo. Prepárate…', now: '¡Ahora!', go: 'Empezar', finger: 'Mejor con el dedo', puppet: 'Coge a la luz de la mano y saluda.', again: 'Otra vez', send: 'Enviar', warn: 'Quien tenga el enlace verá tu movimiento. No se puede deshacer.', retry: 'No se te veía bien. Probemos otra vez.', arms: 'Tus manos quedaron fuera. Da un paso atrás.', noBody: 'La cámara no te ve ahora. También vale el dedo.', done: 'Tu saludo está listo', doneLine: 'El enlace solo lleva movimiento. Ni cara ni imagen.', linkText: 'Te envío un saludo de luz. Toca y cobrará vida.', from: 'Es un movimiento real. Toca para pararlo.', got: 'Un saludo para ti', gotLine: 'Alguien lo ha bailado con luz. ¿Cómo respondes?', own: 'Envía el tuyo', askT: 'Te ha llegado un saludo de luz', askL: 'Una figura tranquila de luz se moverá y te saludará. Sin sonido.', yes: 'Verlo', no: 'Ahora no', bad: 'Este enlace se ha dañado por el camino.' },
  uk: { title: 'Привіт зі світла', verb: 'Привітайтеся', line: 'Потанцюйте чи помахайте. Ваш рух мандрує в посиланні.', loading: 'Запалюємо світло…', stand: 'Станьте так, щоб було видно руки.', seen: 'Бачу вас. Приготуйтеся…', now: 'Почали', go: 'Почати', finger: 'Краще пальцем', puppet: 'Візьміть світло за руку й помахайте.', again: 'Ще раз', send: 'Надіслати', warn: 'Хто має посилання, побачить ваш рух. Скасувати це не можна.', retry: 'Вас було погано видно. Спробуймо ще раз.', arms: 'Рук не було в кадрі. Відступіть на крок.', noBody: 'Камера вас зараз не бачить. Можна й пальцем.', done: 'Ваш привіт готовий', doneLine: 'У посиланні лише рух. Ні обличчя, ні зображення.', linkText: 'Надсилаю тобі привіт зі світла. Торкнися, і він оживе.', from: 'Це справжній рух. Торкніться, щоб зупинити.', got: 'Привіт для вас', gotLine: 'Хтось станцював його світлом. Як відповісте?', own: 'Надішліть свій', askT: 'Вам надійшов привіт зі світла', askL: 'Тиха постать зі світла ворухнеться й помахає вам. Без звуку.', yes: 'Показати', no: 'Не зараз', bad: 'Це посилання пошкодилося дорогою.' },
};

/* ───────── the magic ───────── */
function mount(ctx) {
  const { ui, scene } = ctx, L = k => ctx.t(k), src = scene.source, seed = ctx.seed >>> 0, hist = 72, HT = new Float32Array(hist).fill(-9), HA = new Float32Array(hist * CH); let hp = 0, hn = 0;
  let phase = 'wait', T = 0, time = 0, dead = false, auto = false, fig = null, motion = null, bytes = null, ups = [], fired = 0, playT = 0, frozen = false, takes = 0, seenFor = 0, waited = 0, sheet = false, mine = false, clipT = 0, run = 0, painted = '', gen = null, seen = [], lastT = -1, recT0 = 0, samples = [], blind = false;
  const pup = { a: restPose(), j: newJoints(), w: [[-.13, .52], [.13, .52]], goal: [null, null], free: [9, 9], who: new Map(), v: 0 }; solve(pup.a, pup.j);
  const calm = () => ctx.calm, hasBody = () => ctx.granted.camera && !blind && !!src, tier = () => clamp(scene.tier ?? 1, 0, 2);
  const place = () => { const v = scene.view, c = clipRect(v), S = Math.min(c.w * 1.02, c.h * .60, .98); return { cx: v[0] / 2, gy: c.y + c.h * .245, S, c }; };
  const quietly = p => Promise.resolve(p).catch(() => null);
  function stage(own) { // our own night, or in quiet mode a room full of warm light
    scene.source = own ? null : src; scene.sky.stars = 1; scene.look.exposure = own ? 1 : .26; scene.look.sat = own ? 1 : .8; scene.look.vignette = .3; painted = '';
  }
  function backdrop() {
    const on = calm() && !scene.source, b = scene.back, key = on ? b.W + 'x' + b.H : 'none'; if (key === painted) return; painted = key; b.clear(); if (!on) return;
    const { g, W, H } = b, y = H * .52, r = Math.max(W, H) * .72, q = g.createRadialGradient(W / 2, y, 0, W / 2, y, r); q.addColorStop(0, '#c98b55'); q.addColorStop(.28, '#a8683f'); q.addColorStop(.62, '#6d3c2a'); q.addColorStop(1, '#3a2019'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const p = place(), f = H - (p.gy + .01) * b.k, s = g.createLinearGradient(0, f - .10 * b.k, 0, H); s.addColorStop(0, 'rgba(58,30,22,0)'); s.addColorStop(.25, 'rgba(58,30,22,.30)'); s.addColorStop(1, 'rgba(40,20,16,.75)'); g.fillStyle = s; g.fillRect(0, f - .10 * b.k, W, H); b.touch?.();
  }
  /* the last moments of the hand puppet */
  const push = (t, a) => { hp = (hp + 1) % hist; HT[hp] = t; HA.set(a, hp * CH); hn = Math.min(hist, hn + 1); };
  const past = (q, out) => { const t = time - q; let i = hp; for (let k = 1; k < hn; k++) { const p = (i + hist - 1) % hist; if (HT[p] <= t) { const f = HT[i] > HT[p] ? clamp((t - HT[p]) / (HT[i] - HT[p]), 0, 1) : 1; for (let c = 0; c < CH; c++) out[c] = lerp(HA[p * CH + c], HA[i * CH + c], f); return out; } i = p; } for (let c = 0; c < CH; c++) out[c] = HA[i * CH + c]; return out; };
  const played = (q, out) => { const t = playT - q; return poseAt(motion.table, t < 0 ? 0 : t, out); };

  /* ── making ── */
  function start() { run++; phase = 'wait'; T = seenFor = waited = 0; frozen = false; samples = []; ui.meter(null); ui.say(''); if (hasBody()) { stage(false); ui.hint(L(ready() ? 'stand' : 'loading')); ui.actions([{ id: 'finger', label: L('finger'), on: puppet }]); } else puppet(); }
  const ready = () => { try { return ctx.body.ready ? ctx.body.ready('pose') : ctx.body.latest().pose.length > 0; } catch { return false; } };
  function puppet() { run++; phase = 'puppet'; T = 0; playT = 0; frozen = false; stage(true); ui.actions([]); ui.meter(null); ui.hint(L('puppet')); restPose(pup.a); solve(pup.a, pup.j); hn = 0; samples = []; recT0 = -1; pup.who.clear(); pup.goal = [null, null]; pup.free = [9, 9]; pup.w = [[-.13, .52], [.13, .52]]; }
  async function count() { const me = ++run; phase = 'count'; ui.actions([]); ui.hint(L('seen')); await ui.countdown(3); if (dead || me !== run) return; ui.hint(null); ui.say(L('now'), { ms: 900, big: true }); phase = 'rec'; T = 0; samples = []; lastT = -1; recT0 = performance.now(); }
  function take(t) { const p = ctx.body.latest(); if (!p || p.t === lastT) return; lastT = p.t; samples.push({ t, p: p.pose[0] ? Float32Array.from(p.pose[0].p) : null }); }
  function finish(table) { bytes = encodeMotion(table, (seed + takes) % INKS); takes++; show(bytes); }
  function recorded() {
    const r = fromPoses(samples); ui.meter(null); if (r.table && r.missing <= .2 && r.arms > .12) return finish(r.table);
    takes++; ui.toast(L(r.table && r.missing <= .2 ? 'arms' : 'retry'), 4200); start(); if (takes > 1) ui.hint(L('noBody'));
  }
  function show(b) { // what you see is exactly what the link carries
    motion = decodeMotion(b); if (!motion) return false; let h = 7; for (const x of b) h = Math.imul(h ^ x, 16777619) >>> 0; gen = h; seen = []; ups = raises(motion.table); fired = 0; playT = -1.9; T = 0; phase = 'play'; frozen = false; stage(true); ui.meter(null); ui.say('');
    if (!ctx.payload) {
      ctx.reward({ seed: b[1] * 65536 + (h & 65535), label: L('title') }); ui.hint(L('warn')); ui.actions([{ id: 'send', label: L('send'), primary: true, on: send }, { id: 'again', label: L('again'), on: () => { drop(); start(); } }]);
      if (ctx.clip.state === 'idle' && ctx.clip.supported !== false) { mine = true; clipT = 0; quietly(Promise.resolve().then(() => ctx.clip.start())).then(() => { if (dead) drop(); }); }       // the clip for a story is made while you look
      if (!calm()) { ctx.audio.chime(523, { gain: .25 }); }
    } else { ui.hint(L('from')); }
    return true;
  }
  const drop = () => { if (mine) { mine = false; try { if (ctx.clip.state === 'recording') ctx.clip.cancel(); } catch { /* gone */ } } };
  async function send() {
    if (sheet || dead) return; sheet = true; mine = false; let link = null; try { link = ctx.link.make(LINK.MOTION, bytes); } catch { /* a very long address */ }
    try { let went = false; await ui.result({ title: L('done'), line: L('doneLine') + ' ' + L('warn'), link, linkText: L('linkText'), again: () => { went = true; start(); } }); if (!went && !dead && phase === 'play') { ui.hint(L('warn')); ui.actions([{ id: 'send', label: L('send'), primary: true, on: send }, { id: 'again', label: L('again'), on: start }]); } } finally { sheet = false; }
  }
  /* ── receiving ── */
  async function receive() {
    const m = decodeMotion(ctx.payload); stage(true); phase = 'idle'; if (!m) { ui.toast(L('bad'), 5000); ctx.payload = null; phase = 'idle'; return ui.result({ title: L('bad'), againText: L('own'), again: true }); }
    if (calm() || ctx.region.ua) { const y = await ui.ask({ title: L('askT'), line: L('askL'), yes: L('yes'), no: L('no') }); if (dead) return; if (!y) return ctx.exit(); } show(ctx.payload);
  }
  async function answer() { if (sheet || dead) return; sheet = true; ui.hint(null); ctx.reward({ label: L('got') }); await ui.result({ title: L('got'), line: L('gotLine'), againText: L('own'), again: true }); sheet = false; if (!dead && phase === 'play') { frozen = false; T = 0; ui.hint(L('from')); } }

  /* ── hand puppet ── */
  function doll(dt) {
    const p = place(), a = pup.a, j = pup.j; let speed = 0;
    for (let s = 0; s < 2; s++) { const g = pup.goal[s], w = pup.w[s], sg = s ? 1 : -1; if (!g) pup.free[s] += dt; const rest = !g && pup.free[s] > .35, tx = g ? g[0] : rest ? j[12 * s + 6 - 0 * s] * 1 + sg * .045 : w[0], ty = g ? g[1] : rest ? j[s ? 13 : 7] - .285 : w[1], k = 1 - Math.exp(-dt * (g ? 17 : 4)); const nx = w[0] + (tx - w[0]) * k, ny = w[1] + (ty - w[1]) * k; speed += Math.hypot(nx - w[0], ny - w[1]) / dt; w[0] = nx; w[1] = ny; }
    pup.v += (Math.min(2.5, speed) - pup.v) * Math.min(1, dt * 5); const e = 1 - Math.exp(-dt * 7), hx = pup.w.map((w, s) => w[0] - (s ? .14 : -.14)), hy = pup.w.map(w => ss(.55, .95, w[1])), breath = Math.sin(time * 1.7) * .008;
    a[11] += (clamp((hx[0] + hx[1]) * .16, -.09, .09) + breath - a[11]) * e; a[0] += (clamp((hx[0] + hx[1]) * .30, -.26, .26) - a[0]) * e; a[1] += (clamp((hy[1] - hy[0]) * .20, -.3, .3) - a[1]) * e; a[2] += (clamp((hy[0] - hy[1]) * .13 + a[0] * .3, -.4, .4) - a[2]) * e;
    solve(a, j); reach(j[6], j[7], pup.w[0][0], pup.w[0][1], LEN.up, LEN.fore + LEN.hand * .5, -1, a, 3); reach(j[12], j[13], pup.w[1][0], pup.w[1][1], LEN.up, LEN.fore + LEN.hand * .5, 1, a, 5); stand(a, .010 + .010 * (1 + Math.sin(time * 1.7)) * .5 + .022 * pup.v * (.5 + .5 * Math.sin(time * 9))); solve(a, j); push(time, a);
    if (recT0 >= 0) { const t = time - recT0; samples.push([t, Float32Array.from(a)]); ui.meter(t / SECS); if (t >= SECS + .02) { const tb = new Float32Array(N * CH); let k = 0; for (let i = 0; i < N; i++) { const q = (i + .5) / HZ; while (k < samples.length - 2 && samples[k + 1][0] < q) k++; const A = samples[k], B = samples[k + 1], f = clamp((q - A[0]) / Math.max(1e-3, B[0] - A[0]), 0, 1); for (let c = 0; c < CH; c++) tb[i * CH + c] = lerp(A[1][c], B[1][c], f); } samples = []; return finish(tb); } }
    draw(past, p, T + (hn > 2 ? .4 : 0));
  }
  const grab = (type, p, id) => {
    if (type === 'down' && recT0 < 0) { recT0 = time; ui.hint(null); }
    const q = place(), x = (p[0] - q.cx) / q.S, y = (p[1] - q.gy) / q.S; let s = pup.who.get(id);
    if (type === 'down') { s = Math.hypot(x - pup.w[0][0], y - pup.w[0][1]) < Math.hypot(x - pup.w[1][0], y - pup.w[1][1]) ? 0 : 1; if (pup.goal[s]) s = 1 - s; if (pup.goal[s]) return; pup.who.set(id, s); } if (s === undefined) return;
    if (type === 'up') { pup.goal[s] = null; pup.free[s] = 0; pup.who.delete(id); } else (pup.goal[s] = pup.goal[s] || [0, 0], pup.goal[s][0] = x, pup.goal[s][1] = y);
  };
  function draw(back, p, gather, fade = 1) {
    if (!fig || fig.tier !== tier()) { fig = createFigure(tier()); fig.tier = tier(); }
    const j = fig.draw(scene.fx, back, { cx: p.cx, gy: p.gy, S: p.S, ink: motion && phase === 'play' ? motion.ink : (seed + takes) % INKS, gather, fade, t: time, soft: calm() }), g = Math.min(1, gather / 2) * fade; scene.light(p.cx + j[2] * p.S, p.gy + j[3] * p.S * .8, [1, .62, .30], .55 * g, .42); scene.light(p.cx + j[0] * p.S, p.gy, [1, .55, .24], .35 * g, .22); return j;
  }
  /* a raised hand lets a small rocket go; in quiet mode a flower grows under it */
  function salute(j, p, ev, i) {
    const s = ev.side, x = p.cx + j[s ? 32 : 30] * p.S, y = p.gy + j[s ? 33 : 31] * p.S, R = rng((gen + i * 977) >>> 0), g = ctx.genome.fresh(seen, (gen + i * 7919) >>> 0); seen.push(g); if (seen.length > 12) seen.shift(); const c = p.c;
    if (calm()) { const sg = s ? 1 : -1, bx = clamp(p.cx + sg * p.S * (.30 + .14 * R()), c.x + .10, c.x + c.w - .10); scene.fx.launch({ genome: g, space: 'view', style: 'bloom', size: .46 + .16 * R(), at: [bx, p.gy + p.S * (.20 + .22 * R())], from: [bx - sg * .05, p.gy - .01], quiet: true }); return; }
    const at = [clamp(x + (s ? 1 : -1) * (.02 + .10 * R()), c.x + .16, c.x + c.w - .16), clamp(y + .26 + .16 * R(), 0, c.y + c.h * .90)];
    scene.fx.launch({ genome: g, space: 'view', at, from: [x, y], size: .52 + .16 * R(), rise: .75, onBurst: ctx.payload ? undefined : () => { ctx.audio.boom({ size: .25, gain: .35, far: .5, delay: .1 }); } }); if (!ctx.payload) ctx.audio.whistle(.6, { gain: .16 });
  }
  /* your own body, drawn in sparks over the dimmed camera picture */
  const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28]], lb = new Float32Array((12 * 64 + 2 * 160) * 8), sm = new Float32Array(99), wr = new Float32Array(2 * 40 * 2); let wn = 0, wt = 0, smOn = false;
  function overlay(dt, strong) {
    const now = ctx.body.latest().pose[0]; if (!now) { smOn = false; wn = 0; return; } const k = smOn ? 1 - Math.exp(-dt * 16) : 1; for (let i = 0; i < 99; i++) sm[i] += (now.p[i] - sm[i]) * k; smOn = true; let c = 0; const R = rng(5);
    const dot = (x, y, s, r, g, b, a, gl) => { lb[c] = x; lb[c + 1] = y; lb[c + 2] = s; lb[c + 3] = r; lb[c + 4] = g; lb[c + 5] = b; lb[c + 6] = a; lb[c + 7] = gl; c += 8; };
    for (const [a, b] of BONES) { const v = Math.min(sm[a * 3 + 2], sm[b * 3 + 2]); for (let i = 0; i < 64; i++) { const u = R(), r = R() - .5, q = R(); if (v < .4) continue; dot(lerp(sm[a * 3], sm[b * 3], u) + r * .035, lerp(sm[a * 3 + 1], sm[b * 3 + 1], u) + (q - .5) * .035, .006 + .005 * q, 1, .66, .30, strong * (.4 + .5 * Math.abs(Math.sin(time * 2 + q * 30))), .3); } }
    if ((wt += dt) > .03) { wt = 0; for (let s = 0; s < 2; s++) { const o = s * 80; wr.copyWithin(o + 2, o, o + 78); wr[o] = sm[(19 + s) * 3]; wr[o + 1] = sm[(19 + s) * 3 + 1]; } wn = Math.min(40, wn + 1); }
    for (let s = 0; s < 2; s++) if (sm[(15 + s) * 3 + 2] > .5) for (let n = 0; n < (wn - 1) * 4; n++) { const i = n >> 2, m = (n & 3) / 4, o = s * 80 + i * 2, f = 1 - (i + m) / 40; dot(lerp(wr[o], wr[o + 2], m), lerp(wr[o + 1], wr[o + 3], m), .012 * f + .002, 1, .62 * f + .2, .4 * f, strong * f * f * .9, .5); }
    if (c) scene.fx.points(lb, c / 8, { space: 'view' });
  }

  if (ctx.payload) receive(); else start();
  return {
    update(dt) {
      T += dt; time += dt; backdrop(); const live = scene.source && !auto;
      if (phase === 'wait') {
        waited += dt; const got = live && !!ctx.body.latest().pose[0], p = got ? ctx.body.latest().pose[0].p : null, good = got && p[11 * 3 + 2] > .6 && p[12 * 3 + 2] > .6; if (got) overlay(dt, .45); if (ready() && T > .5 && !good) ui.hint(L('stand'));
        seenFor = good ? seenFor + dt : Math.max(0, seenFor - dt * 2); if (seenFor > 1.4) return void count(); if (waited > 24 && !good) { waited = 0; blind = !ready(); ui.toast(L('noBody'), 4500); if (blind) puppet(); }
        if (!scene.source) puppet();
      } else if (phase === 'count') { if (live) overlay(dt, .7); else if (!scene.source) puppet(); }
      else if (phase === 'rec') { const t = (performance.now() - recT0) / 1000, live0 = ctx.body.latest(); if (live0) take(clamp(t - .04, 0, SECS)); overlay(dt, 1); ui.meter(t / SECS); if (!scene.source) return puppet(); if (t >= SECS + .1) recorded(); }
      else if (phase === 'puppet') doll(dt);
      else if (phase === 'play') {
        const o = playT; if (!frozen) playT += dt; const p = place(), j = draw(played, p, playT + 1.9);
        if (!frozen) for (let i = 0; i < ups.length; i++) { const e = ups[i], n0 = Math.floor((o - e.t) / LOOP), n1 = Math.floor((playT - e.t) / LOOP); if (n1 > n0 && n1 >= 0 && playT > 0) salute(j, p, e, i + (n1 % 4) * 8); }
        if (mine && (clipT += dt) > 26) drop(); if (ctx.payload && !frozen && playT > LOOP * 3) { frozen = true; answer(); }
        if (auto && playT > LOOP * 1.6 && !ctx.payload && !sheet) { auto = false; send(); }
      }
    },
    pointer(type, p, e) { if (phase === 'puppet') grab(type, p, e?.pointerId ?? 0); else if (phase === 'play' && ctx.payload && type !== 'move' && playT > -.6) { if (type === 'down') frozen = true; else if (frozen) setTimeout(answer, 220); } },
    demo(t) { // a finger takes the hand of the light and waves; then the preview and the finished link
      if (ctx.payload) return; if (!auto && phase !== 'play' && !this.ran) { this.ran = auto = true; puppet(); } if (phase !== 'puppet' || !auto) return; const q = place(); if (T < 1.2) return; const s = T - 1.2, y = v => q.gy + v * q.S;
      const up = ss(.2, 1, s), b = ss(2.2, 2.9, s); grab(recT0 < 0 ? 'down' : 'move', [q.cx + q.S * (.20 + .10 * Math.sin(s * 12) * up), y(.52 + .45 * up)], 1); if (s > 2) grab(pup.who.has(2) ? 'move' : 'down', [q.cx - q.S * (.20 + .10 * Math.sin(s * 12 + 1) * b), y(.52 + .44 * b)], 2);
    },
    dispose() { dead = true; run++; drop(); if (src && ctx.granted.camera) scene.source = src; },
  };
}
export default {
  id: 'pozdrav', needs: { camera: 'user', motion: false, mic: false, body: 'pose', seg: false }, strings, mount,
  icon(g, s, t) { // a little figure of dots that waves
    const a = restPose(), j = newJoints(), k = s * .80, w = Math.sin(t * 5); a[5] = 2.35; a[6] = 3.05 + .45 * w; a[0] = .06 * Math.sin(t * 2.5); a[2] = .1; a[3] = -.45; a[4] = .15; solve(a, j); const X = i => s * .47 + j[i * 2] * k, Y = i => s * .93 - j[i * 2 + 1] * k;
    g.lineCap = 'round'; g.strokeStyle = 'rgba(242,193,78,.22)'; g.lineWidth = s * .10; const path = l => { g.beginPath(); l.forEach((i, n) => (n ? g.lineTo(X(i), Y(i)) : g.moveTo(X(i), Y(i)))); g.stroke(); }; const lines = [[3, 4, 5], [6, 7, 16], [9, 10, 11], [12, 13, 14], [1, 0], [3, 6], [9, 12]]; lines.forEach(path); g.strokeStyle = '#f2c14e'; g.lineWidth = s * .034; g.setLineDash([.1, s * .052]); lines.forEach(path); g.setLineDash([]);
    g.fillStyle = '#ffe2a6'; g.beginPath(); g.arc(X(2), Y(2) - s * .01, s * .062, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,214,140,.55)'; g.lineWidth = s * .018; g.beginPath(); for (let i = 0; i < 12; i++) { a[6] = 3.05 + .45 * Math.sin((t - i * .03) * 5); solve(a, j); i ? g.lineTo(X(16), Y(16)) : g.moveTo(X(16), Y(16)); } g.stroke();
  },
};
