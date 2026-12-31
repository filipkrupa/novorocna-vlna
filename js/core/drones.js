// drones.js (E) — a swarm of light. Pure state, no drawing: write() fills x,y,size,r,g,b,a,glow per dot for fx.points().
// Space: a point (X, Y, Z) relative to the horizon under the picture, in radians at Z = 0. Perspective D/(D+Z) pulls everything far away
// towards the horizon, so the swarm really comes out of the distance: tiny, dim and low, then larger and higher.
// No crossing: targets are matched so that swapping any two drones never shortens the flight. For drones that start and arrive together
// this guarantees (p1-p2)·(q1-q2) >= 0, i.e. two drones never meet on the way.
import { rng, screenOf } from '../contract.js';

const DIST = 1.35, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smoother = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const settle = t => { t = clamp(t); return 1 - Math.pow(1 - t, 3) * (1 + 1.2 * t); };        // fast in, soft stop

// from, to: Float32Array [x,y]*n -> Int32Array: drone i flies to target m[i]
export function assign(from, to, n) {
  const a = Int32Array.from({ length: n }, (_, i) => i), b = Int32Array.from(a), m = new Int32Array(n);
  (function split(lo, hi, depth) {
    if (hi - lo < 2) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = lo; i < hi; i++) { const q = b[i]; x0 = Math.min(x0, to[q * 2]); x1 = Math.max(x1, to[q * 2]); y0 = Math.min(y0, to[q * 2 + 1]); y1 = Math.max(y1, to[q * 2 + 1]); }
    const k = x1 - x0 > y1 - y0 ? 0 : 1; a.subarray(lo, hi).sort((p, q) => from[p * 2 + k] - from[q * 2 + k]); b.subarray(lo, hi).sort((p, q) => to[p * 2 + k] - to[q * 2 + k]); const c = (lo + hi) >> 1; split(lo, c, depth + 1); split(c, hi, depth + 1);
  })(0, n, 0);
  for (let i = 0; i < n; i++) m[a[i]] = b[i];
  for (let pass = 0; pass < 14; pass++) {
    let ch = 0;
    for (let i = 0; i < n; i++) { const px = from[i * 2], py = from[i * 2 + 1]; let qx = to[m[i] * 2], qy = to[m[i] * 2 + 1]; for (let j = i + 1; j < n; j++) { const k = m[j]; if ((px - from[j * 2]) * (qx - to[k * 2]) + (py - from[j * 2 + 1]) * (qy - to[k * 2 + 1]) < -1e-9) { m[j] = m[i]; m[i] = k; qx = to[k * 2]; qy = to[k * 2 + 1]; ch++; } } }
    if (!ch) break;
  }
  return m;
}

export function createDrones({ count = 480, seed = 1, style = 'drone', lanes = 5 } = {}) {       // style: 'drone' | 'firefly' | 'petal' (grows on stems from below, for the quiet mode)
  const firefly = style === 'firefly', petal = style === 'petal';
  const N = count, R = rng(seed), P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C0 = new Float32Array(N * 4), C1 = new Float32Array(N * 4), now3 = new Float32Array(N * 3), nowC = new Float32Array(N * 4);
  const ph = new Float32Array(N * 4), t0 = new Float32Array(N), ctl = new Float32Array(N * 6), side = new Uint8Array(N); for (let i = 0; i < ph.length; i++) ph[i] = R(); for (let i = 0; i < N; i++) side[i] = R() < .5 ? 1 : 0;
  const S = { state: 'idle', t: 0, T: 0, time: 0, az: 0, el: .3, size: .3, base: 0, spin: 0, energy: 0, lit: 0, count: N, fade: 1, fading: 0 };
  const goal = { az: 0, el: .3, size: .3 }; let flight = 4;
  function targets(shape) {                     // shape -> Q (local to the picture centre), C1; surplus drones wait dark behind it
    const m = Math.min(N, shape.pts.length / 2), T = new Float32Array(N * 2); S.lit = m;
    const st = m < shape.pts.length / 2 ? shape.pts.length / 2 / m : 1, at = i => i < m ? Math.floor(i * st) : Math.floor(((i - m) * .618034 % 1) * m);
    for (let i = 0; i < N; i++) { const k = at(i); T[i * 2] = shape.pts[k * 2] || 0; T[i * 2 + 1] = shape.pts[k * 2 + 1] || 0; }
    return { m, T, at };
  }
  function put(i, j, tg, shape) {
    const k = tg.at(j), lit = j < tg.m; Q[i * 3] = tg.T[j * 2]; Q[i * 3 + 1] = tg.T[j * 2 + 1]; Q[i * 3 + 2] = lit ? -(shape.z ? shape.z[k] || 0 : 0) : .35 + ph[i * 4] * .3;
    C1[i * 4] = shape.col[k * 3] / 255; C1[i * 4 + 1] = shape.col[k * 3 + 1] / 255; C1[i * 4 + 2] = shape.col[k * 3 + 2] / 255; C1[i * 4 + 3] = lit ? 1 : 0;
  }
  const freeze = () => { P.set(now3); C0.set(nowC); };
  const api = {
    get state() { return S.state; }, get t() { return S.t; }, get duration() { return S.T; }, get settled() { return S.state === 'hold' || S.state === 'morph' ? 1 : 0; }, get energy() { return S.energy; }, get active() { return S.state !== 'idle' && S.state !== 'gone'; }, get lit() { return S.lit; }, count: N,
    // base = elevation of the point the swarm comes from (the horizon, or lower when the picture hangs at eye level)
    place(az, el, size, now = false, base = null) { if (base !== null && !api.active) S.base = base; goal.az = az; goal.el = el; goal.size = size; if (now || S.state === 'idle' || S.state === 'gone') { S.az = az; S.el = goal.el; S.size = size; } },
    nudge(da, de) { goal.az += da; goal.el += de; S.az += da; S.el += de; },
    get anchor() { return [S.az, S.el]; }, get goal() { return [goal.az, goal.el, goal.size]; },
    // stream in from beyond the horizon (when nothing is in the air) or change into the next picture
    show(shape, { secs } = {}) {
      if (!shape || !shape.pts.length) return; const tg = targets(shape);
      if (!api.active) {
        flight = (secs || 5.2) * .74; const spread = (secs || 5.2) - flight;
        // lanes: equal numbers of targets left to right; inside a lane the far places are filled first
        const L = firefly ? 9 : lanes, order = Array.from({ length: N }, (_, j) => j).sort((a, b) => tg.T[a * 2] - tg.T[b * 2]), per = Math.ceil(N / L); let i = 0;
        for (let l = 0; l < L; l++) {
          const u = L > 1 ? l / (L - 1) * 2 - 1 : 0, sd = l % 2 ? -1 : 1, ex = u * 2.6 + sd * 1.8 + (R() - .5) * .8, bend = sd * (.34 + R() * .22), hi = .1 + R() * .25, grp = order.slice(l * per, (l + 1) * per).sort((a, b) => tg.T[b * 2 + 1] - tg.T[a * 2 + 1]);
          grp.forEach((j, r) => { put(i, j, tg, shape); const q = r / Math.max(1, grp.length); t0[i] = spread * (.82 * q + .1 * (l / L) + .08 * R()) ; const w = (firefly ? .5 : .1), a = r * 2.4;
            if (petal) { const hx = u * .36 * S.size, sw = (R() - .5) * .004, h = S.el - S.base, k = i * 6; P[i * 3] = u * .5 * S.size + sw; P[i * 3 + 1] = -.05; P[i * 3 + 2] = 0; ctl[k] = P[i * 3] + sd * .05; ctl[k + 1] = h * .35; ctl[k + 2] = 0; ctl[k + 3] = hx + sw; ctl[k + 4] = h * .3 - .04; ctl[k + 5] = -.05; i++; return; }
            P[i * 3] = ex + Math.cos(a) * w * 1.2; P[i * 3 + 1] = -.12 + (firefly ? -.1 : 0) + Math.sin(a) * w * .5; P[i * 3 + 2] = firefly ? .8 + R() * 1.6 : 7 + R() * .5;
            ctl[i * 6] = ex * .55 + bend * 1.4 + Math.cos(a) * w; ctl[i * 6 + 1] = hi * .5 + Math.sin(a) * w * .5; ctl[i * 6 + 2] = firefly ? .7 : 2.6;
            ctl[i * 6 + 3] = u * .16 + bend + Math.cos(a) * w * .6; ctl[i * 6 + 4] = hi + .12 + Math.sin(a) * w * .4; ctl[i * 6 + 5] = .32; i++; });
        }
        S.fade = 1; S.fading = 0; S.state = 'in'; S.t = 0; S.T = secs || 5.2; S.spin = 0;
      } else {
        freeze(); const F = new Float32Array(N * 2); for (let i = 0; i < N; i++) { F[i * 2] = P[i * 3]; F[i * 2 + 1] = P[i * 3 + 1]; } const m = assign(F, tg.T, N); for (let i = 0; i < N; i++) { put(i, m[i], tg, shape); t0[i] = 0; }
        S.state = 'morph'; S.t = 0; S.T = secs || 2.4;
      }
    },
    leave(secs = 3.6) { if (!api.active || S.state === 'out') return; freeze(); for (let i = 0; i < N; i++) { const u = P[i * 3]; t0[i] = (firefly ? ph[i * 4] : clamp(.5 + u * .8 + .1 * ph[i * 4])) * secs * .32; } S.state = 'out'; S.t = 0; S.T = secs; },
    // the picture goes out where it hangs
    dim(secs = .8) { if (api.active) S.fading = 1 / secs; },
    stop() { S.state = 'idle'; S.t = 0; S.energy = 0; },
    update(dt) {
      if (!api.active) { S.energy = 0; return; } dt = Math.min(dt, .1); S.t += dt; S.time += dt; if (S.fading && (S.fade -= dt * S.fading) <= 0) { api.stop(); return; } const k = 1 - Math.exp(-dt * 3.2); S.az += (goal.az - S.az) * k; S.el += (goal.el - S.el) * k; S.size += (goal.size - S.size) * k;
      S.energy += ((S.state === 'hold' ? .32 : S.state === 'in' ? .5 + .5 * smooth(0, S.T * .6, S.t) : S.state === 'out' ? 1 - smooth(.4, 1, S.t / S.T) : .7) - S.energy) * Math.min(1, dt * 3);
      if (S.state !== 'in') S.spin += dt; if (S.t >= S.T && (S.state === 'in' || S.state === 'morph')) { S.state = 'hold'; S.t = 0; } else if (S.state === 'out' && S.t >= S.T) { S.state = 'gone'; S.energy = 0; }
    },
    // out: Float32Array(count*8); dot = dot size in view units; returns the number of dots written
    write(frame, out, dot = .0042) {
      if (!api.active) return 0; const t = S.t, T = S.T, tm = S.time, sz = S.size, st = S.state, foc = frame.focal; let n = 0;
      const turn = .15 * Math.sin(S.spin * .52), tilt = .035 * Math.sin(S.spin * .37 + 1), cy = Math.cos(turn), sy = Math.sin(turn), cx = Math.cos(tilt), sx = Math.sin(tilt), swx = .0035 * Math.sin(tm * .43) + .0018 * Math.sin(tm * .97), swy = .0028 * Math.sin(tm * .36 + 2);
      const o = screenOf([S.az, S.base], frame), sel = S.el - S.base, jit = firefly ? .0034 : petal ? .0016 : .0009;
      for (let i = 0; i < N; i++) {
        const i3 = i * 3, i4 = i * 4, p0 = ph[i4], p1 = ph[i4 + 1], p2 = ph[i4 + 2]; let x, y, z, r, g, b, a = 1, fly = 0, X, Y, Z;
        const wx = jit * (Math.sin(tm * (1.1 + p0) + p1 * TAU) + .5 * Math.sin(tm * (2.3 + p1) + p2 * TAU)), wy = jit * (Math.sin(tm * (1.3 + p1) + p0 * TAU) + .5 * Math.sin(tm * (2.7 + p2) + p1 * TAU));
        if (st === 'morph') { const e = smoother(clamp(t / T * 1.06 - .06 * p0)); x = P[i3] + (Q[i3] - P[i3]) * e; y = P[i3 + 1] + (Q[i3 + 1] - P[i3 + 1]) * e; const d = Math.hypot(Q[i3] - P[i3], Q[i3 + 1] - P[i3 + 1]); z = P[i3 + 2] + (Q[i3 + 2] - P[i3 + 2]) * e - Math.sin(Math.PI * e) * d * .45; const c = smooth(.25, .9, e), dip = 1 - .5 * Math.sin(Math.PI * e); r = (C0[i4] + (C1[i4] - C0[i4]) * c) * dip; g = (C0[i4 + 1] + (C1[i4 + 1] - C0[i4 + 1]) * c) * dip; b = (C0[i4 + 2] + (C1[i4 + 2] - C0[i4 + 2]) * c) * dip; a = C0[i4 + 3] + (C1[i4 + 3] - C0[i4 + 3]) * c; }
        else { x = Q[i3]; y = Q[i3 + 1]; z = Q[i3 + 2]; r = C1[i4]; g = C1[i4 + 1]; b = C1[i4 + 2]; a = C1[i4 + 3]; if (st === 'out') { x = P[i3]; y = P[i3 + 1]; z = P[i3 + 2]; r = C0[i4]; g = C0[i4 + 1]; b = C0[i4 + 2]; a = C0[i4 + 3]; } }
        now3[i3] = x; now3[i3 + 1] = y; now3[i3 + 2] = z; nowC[i4] = r; nowC[i4 + 1] = g; nowC[i4 + 2] = b; nowC[i4 + 3] = a;
        { const u = x * cy + z * sy, w = -x * sy + z * cy, v = y * cx - w * sx; Z = (y * sx + w * cx) * sz; X = u * sz + swx + wx; Y = sel + v * sz + swy + wy; }
        let show = 1, blink = 0;
        if (st === 'in') {
          const q = (t - t0[i]) / flight; if (q <= 0) continue; const e = q >= 1 ? 1 : .35 * q + .65 * settle(q), f = 1 - e, k = i * 6; const b0 = f * f * f, b1 = 3 * f * f * e, b2 = 3 * f * e * e, b3 = e * e * e; const ay = sel;
          X = b0 * P[i3] + b1 * ctl[k] + b2 * ctl[k + 3] + b3 * X; Y = b0 * P[i3 + 1] + b1 * ctl[k + 1] + b2 * (ctl[k + 4] + ay * .6) + b3 * Y; Z = b0 * P[i3 + 2] + b1 * ctl[k + 2] + b2 * ctl[k + 5] + b3 * Z;
          show = smooth(0, .06, q); fly = 1 - smooth(petal ? .55 : .9, 1.0, q + .04 * p0);
        } else if (st === 'out') {
          const q = clamp((t - t0[i]) / (T * .68)); const e = q * q * (.4 + .6 * q), dir = side[i] * 2 - 1;
          if (petal) { X += e * .10 * Math.sin(tm * (1.2 + p0) + p1 * TAU); Y -= e * (.10 + .16 * p2); show = 1 - smooth(.35, 1, q); }
          else if (firefly) { X += e * (Math.cos(p0 * TAU) * .5); Y += e * (Math.sin(p0 * TAU) * .35 + .15); Z += e * p1; show = 1 - smooth(.45, 1, q); }
          else { const sd = x < 0 ? -1 : 1; X += sd * e * (1.1 + .5 * p1) * (1 + 3 * e) + dir * .02 * e; Y = Y * (1 - e * .9) + .22 * Math.sin(Math.PI * Math.min(1, q * 1.1)) * (1 - q * .6) - .05 * e; Z += e * 6.5; show = 1 - smooth(.88, 1, q); }
          fly = petal ? 0 : smooth(0, .22, q);
        }
        // position lights: a dim red or green lamp and a short white blink, every drone in its own rhythm
        if (fly > 0 && petal) { const v = .55; r += (.55 * v - r) * fly; g += (.95 * v - g) * fly; b += (.42 * v - b) * fly; if (C1[i4 + 3] === 0) a = 0; } else if (fly > 0) { const w = firefly ? 0 : fly; if (!firefly) { const per = 1.15 + p1 * .5, pq = (tm / per + p2) % 1; blink = pq < .07 ? 1 : 0; } if (firefly) { const v = .35 + .35 * Math.sin(tm * (1.5 + p0) + p1 * TAU); r = r * (1 - fly) + .95 * v * fly; g = g * (1 - fly) + 1 * v * fly; b = b * (1 - fly) + .38 * v * fly; } else { const v = .62 + blink * .5, R0 = side[i] ? .95 : .25, G0 = side[i] ? .3 : .95, B0 = side[i] ? .25 : .5; r = r * (1 - w) + (blink ? 1 : R0) * v * w; g = g * (1 - w) + (blink ? 1 : G0) * v * w; b = b * (1 - w) + (blink ? 1 : B0) * v * w; } a = Math.max(a, fly * .9); if (st === 'in' && C1[i4 + 3] === 0) a = fly * .9; if (st === 'out' && C0[i4 + 3] === 0) a = 0; }
        if (a < .01 || show < .01) continue;
        const pf = DIST / Math.max(.12, DIST + Z); X *= pf; Y *= pf;
        // the picture breathes: a slow wave of light runs across it
        const br = petal ? .95 + .12 * Math.sin(tm * (.9 + p0 * .5) + p1 * TAU) : st === 'in' || st === 'out' ? 1 : (firefly ? .78 + .3 * Math.sin(tm * (1.4 + p0 * .8) + p1 * TAU) : .93 + .1 * Math.sin(tm * 1.5 - x * 4.2 + y * 2)), vx = o[0] + X * foc, vy = o[1] + Y * foc;
        if (vx < -.05 || vy < -.05 || vx > frame.view[0] + .05 || vy > frame.view[1] + .05) continue;
        const far = clamp(pf * 1.15, .16, 1.25), s = Math.max(.0022, dot * Math.pow(far, .7)) * (fly && !firefly ? .8 + .3 * blink : 1), al = a * show * br * S.fade * (.5 + .5 * Math.min(1, far)), q = n * 8;
        out[q] = vx; out[q + 1] = vy; out[q + 2] = s; out[q + 3] = r; out[q + 4] = g; out[q + 5] = b; out[q + 6] = al; out[q + 7] = firefly ? .7 : petal ? .4 : .22 + .12 * fly; n++;
      }
      return n;
    },
  };
  return api;
}
