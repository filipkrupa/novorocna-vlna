// audio.js — every sound of the twelve magics, synthesised; no files. Owner: C carry.
// createAudio() is the player for the app; createSynth(ctx, out) is the same instrument on any context (tests render it offline).
// Chain: sounds + reverb -> level/mute -> compressor -> make-up trim -> soft clipper (never above 0.97) -> output -> speaker.
import { bus, freshSeed, rng } from '../contract.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const num = (x, d) => (Number.isFinite(x) ? x : d);
export const hz = midi => 440 * 2 ** ((midi - 69) / 12);

/* ───────── buffers rendered once in plain JS ───────── */
/** State-variable filter; mode 0 low, 1 band, 2 high. */
function svf(x, rate, f, q, mode) {
  const g = Math.tan(Math.PI * Math.min(f, rate * .45) / rate), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, y = new Float32Array(x.length); let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; y[i] = mode === 0 ? v2 : mode === 1 ? v1 * k : x[i] - k * v1 - v2; }
  return y;
}
function normal(x, peak) { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); m = peak / m; for (let i = 0; i < x.length; i++) x[i] *= m; return x; }
function edges(x, rate, a, b) { const n = Math.min(x.length, a * rate | 0), m = Math.min(x.length, b * rate | 0); for (let i = 0; i < n; i++) x[i] *= i / n; for (let i = 0; i < m; i++) x[x.length - 1 - i] *= i / m; return x; }
const RENDER = {
  white(rate, R) { const x = new Float32Array(rate * 3 | 0); for (let i = 0; i < x.length; i++) x[i] = R() * 2 - 1; return [x]; },
  // slow rolling noise with an uneven surface, crossfaded into a loop
  rumble(rate, R) {
    const n = rate * 4 | 0, f = rate * .4 | 0, x = new Float32Array(n + f); let b = 0, m = 0, t = 0;
    for (let i = 0; i < x.length; i++) { b += (R() * 2 - 1 - b) * .035; if (i % (rate * .07 | 0) === 0) t = .35 + R() * .65; m += (t - m) * 24 / rate; x[i] = b * m; }
    const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = i < f ? x[i] * Math.sqrt(i / f) + x[n + i] * Math.sqrt(1 - i / f) : x[i];
    return [normal(svf(y, rate, 35, .7, 2), .9)];
  },
  // open square between houses: a few early reflections, then a darkening tail
  space(rate, R) {
    return [0, 1].map(ch => {
      const n = rate * 2.6 | 0, x = new Float32Array(n), pre = rate * .018 | 0; let lp = 0;
      for (let i = pre; i < n; i++) { const t = (i - pre) / rate, c = clamp(.75 * Math.exp(-t * 1.9), .05, .75); lp += (R() * 2 - 1 - lp) * c; x[i] = lp * Math.exp(-t * 2.5) * Math.min(1, t / .03) / Math.sqrt(c); }
      for (let k = 0; k < 7; k++) { const at = pre + (R() * .16 * rate | 0); x[at] += (R() < .5 ? -1 : 1) * .8 * (1 - at / rate / .2); }
      return edges(x, rate, 0, .4);
    });
  },
  // glowing stars that pop: grains of 0.4–5 ms, many quiet, few loud
  crackle(rate, R) {
    const n = rate * 2.6 | 0, L = new Float32Array(n), Q = new Float32Array(n);
    for (let t = 0; t < 2.55; t += -Math.log(1 - R()) / 95) {
      const at = t * rate | 0, d = (.0004 + R() ** 2 * .0045) * rate, a = .1 + .9 * R() ** 5, pan = R(), c = .25 + R() * .6; let lp = 0;
      for (let i = 0; i < d * 7 && at + i < n; i++) { lp += (R() * 2 - 1 - lp) * c; const v = lp * a * Math.exp(-i / d) * Math.min(1, i / 6); L[at + i] += v * Math.sqrt(1 - pan); Q[at + i] += v * Math.sqrt(pan); }
    }
    return [L, Q].map(x => normal(svf(x, rate, 500, .7, 2), .85));
  },
  // grain: thousands of tiny dry taps, wrapped into a loop
  rustle(rate, R) {
    const n = rate * 2.4 | 0, L = new Float32Array(n), Q = new Float32Array(n);
    for (let k = 0; k < 2600; k++) {
      const at = R() * n | 0, f = 1800 + R() ** 1.5 * 6200, d = (.0003 + R() * .0016) * rate, a = .08 + R() ** 4, pan = R(), w = TAU * f / rate, p = R() * TAU;
      for (let i = 0; i < d * 6; i++) { const v = Math.sin(w * i + p) * a * Math.exp(-i / d) * Math.min(1, i / 5), j = (at + i) % n; L[j] += v * Math.sqrt(1 - pan); Q[j] += v * Math.sqrt(pan); }
    }
    return [normal(L, .8), normal(Q, .8)];
  },
  // cast bell, strike note D3: hum, prime, minor tierce, quint, nominal and the upper partials, each beating slowly
  bell(rate, R) {
    const n = rate * 9 | 0, x = new Float32Array(n), F = 146.8;
    for (const [r, a, d] of [[.5, .4, 3.4], [1, .5, 2.3], [1.189, .5, 1.9], [1.5, .24, 1.2], [2, .95, 1.7], [2.51, .36, .9], [2.67, .28, .8], [3.01, .6, .95], [4.17, .42, .6], [5.43, .26, .36], [6.8, .1, .18], [8.2, .06, .1]]) {
      for (const [det, k] of [[-.11, .55], [.17 + R() * .1, .45]]) {
        const w = TAU * (F * r + det * r ** .5) / rate, c = 2 * Math.cos(w); const q = Math.exp(-1 / (d * rate)); let s1 = -Math.sin(w), s0 = 0, e = a * k;
        for (let i = 0; i < n; i++) { x[i] += s0 * e; const s = c * s0 - s1; s1 = s0; s0 = s; e *= q; }
      }
    }
    let lp = 0; for (let i = 0; i < rate * .05; i++) { lp += (R() * 2 - 1 - lp) * .12; x[i] += lp * .9 * Math.exp(-i / rate / .012); }   // the clapper, felt rather than iron
    return [edges(normal(x, .9), rate, .003, 1.2)];
  },
  // applause and happy voices
  cheer(rate, R) {
    const n = rate * 3.4 | 0, voice = new Float32Array(n);
    for (let k = 0; k < 18; k++) {
      const f0 = 165 + R() * 250, from = R() * .55, len = 1 + R() * 1.7, up = .04 + R() * .1, a = .5 + R() * .5, vib = 4 + R() * 2.5, p0 = R() * 6; let ph = R(), j = 0;
      for (let i = from * rate | 0, m = Math.min(n, (from + len) * rate | 0), s = i; i < m; i++) {
        const u = (i - s) / (m - s), f = f0 * (1 + up * Math.sin(Math.PI * Math.min(1, u * 1.25)) + .006 * Math.sin(vib * TAU * i / rate + p0) + j); if (i % 400 === 0) j = j * .8 + (R() - .5) * .008;
        ph += f / rate; if (ph >= 1) ph -= 1; voice[i] += (ph * 2 - 1 + (R() - .5) * .5) * a * Math.min(1, u * 9) * (1 - u) ** .7;
      }
    }
    const v = new Float32Array(n); for (const [f, q, a] of [[720, 5, 1], [1180, 6, .6], [2600, 7, .22]]) { const y = svf(voice, rate, f, q, 1); for (let i = 0; i < n; i++) v[i] += y[i] * a; }
    normal(v, .5);
    return [0, 1].map(() => {
      const c = new Float32Array(n);
      for (let t = .05; t < 3.2; t += -Math.log(1 - R()) / 130) { const at = t * rate | 0, d = (.003 + R() * .006) * rate, a = (.15 + R() ** 2 * .85) * Math.min(1, t * 3) * Math.min(1, (3.3 - t) / 1.4), l = .2 + R() * .35; let lp = 0; for (let i = 0; i < d * 6 && at + i < n; i++) { lp += (R() * 2 - 1 - lp) * l; c[at + i] += lp * a * Math.exp(-i / d) * Math.min(1, i / 12); } }
      normal(c, .5); const y = svf(c, rate, 500, .7, 2); for (let i = 0; i < n; i++) y[i] = y[i] * .9 + v[i] * .9;
      return edges(normal(y, .85), rate, .02, .5);
    });
  },
  // pea whistle: short, then long
  referee(rate, R) {
    const n = rate * 1.15 | 0, x = new Float32Array(n); let p1 = 0, p2 = 0, pea = 0, lp = 0;
    for (const [from, len] of [[0, .16], [.27, .8]]) for (let i = 0; i < len * rate; i++) {
      const t = i / rate, e = Math.min(1, t / .012) * Math.min(1, (len - t) / .05); pea += (36 + 5 * Math.sin(t * 9)) / rate; const m = .5 + .5 * Math.sin(TAU * pea);
      p1 += (2780 + 90 * m) / rate; p2 += (3130 + 70 * m) / rate; lp += (R() * 2 - 1 - lp) * .5;
      x[(from * rate | 0) + i] = e * (.5 + .5 * m) * (Math.sin(TAU * p1) * .55 + Math.sin(TAU * p2) * .38 + lp * .16);
    }
    return [normal(x, .8)];
  },
};

/* ───────── the songs ─────────
 * compose(R) -> (bar, power) => {chord:[midi], scale:[pitch classes], events:[{beat, dur, midi, v, voice}]}
 * auld:      melody Auld Lang Syne, traditional (Scots Musical Museum, 1796/99), public domain; arrangement our own.
 * shchedryk: the four-note motif of Mykola Leontovych (1877–1921), public domain; harmony, counter-voices and form our own.
 * night, waltz: composed by the machine as it goes. */
const scaleOf = (root, steps) => steps.map(x => (x + root) % 12), MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], PENTA = [0, 2, 4, 7, 9];
export function snap(midi, pcs) { const m = Math.round(midi); for (let d = 0; d < 7; d++) { if (pcs.includes(((m - d) % 12 + 12) % 12)) return m - d; if (pcs.includes((m + d) % 12)) return m + d; } return m; }
const ev = (beat, dur, midi, v, voice) => ({ beat, dur, midi, v, voice });
const pickOf = (R, a) => a[Math.floor(R() * a.length)];

const AULD = (() => {                                  // [beat, length, tone] over 64 beats; the upbeat "Should" sits on beat 63
  const C = 60, D = 62, F = 65, G = 67, A = 69, c = 72, d = 74, bars = [
    [F, F, F, A], [G, F, G, A], [F, F, A, c], [d, d], [c, A, A, F], [G, F, G, A], [F, D, D, C], [F, d],
    [c, A, A, F], [G, F, G, d], [c, A, A, c], [d, d], [c, A, A, F], [G, F, G, A], [F, D, D, C], [F, C]];
  const out = []; bars.forEach((b, i) => { const at = b.length === 4 ? [[0, 1.5], [1.5, .5], [2, 1], [3, 1]] : [[0, 3], [3, 1]]; b.forEach((m, k) => out.push([i * 4 + at[k][0], at[k][1], m])); }); return out;
})();
const CH = { F: [41, 57, 60, 65], C7: [36, 58, 60, 64], F7: [41, 57, 63, 65], Bb: [46, 58, 62, 65], Dm: [38, 57, 62, 65], Am: [45, 57, 60, 64], Gm: [43, 58, 62, 67] };
const AULD_CH = ['F Dm', 'C7', 'F F7', 'Bb', 'F Dm', 'Gm C7', 'Bb C7', 'F', 'F Dm', 'Gm C7', 'F F7', 'Bb', 'Am Dm', 'Gm C7', 'Bb C7', 'F'].map(x => x.split(' ').map(k => CH[k]));

const SONGS = {
  night: { bpm: 66, beats: 4, gain: .9, compose(R) {
    const pool = { D: [38, 57, 62, 66, 69, 76], G: [43, 59, 62, 66, 69], Bm: [47, 57, 62, 66, 73], A: [45, 57, 62, 64, 71], Em: [40, 59, 62, 66, 67], Fs: [42, 57, 61, 64, 69] }, go = { D: ['G', 'Bm', 'Em', 'G'], G: ['D', 'A', 'Em', 'Fs'], Bm: ['G', 'Em', 'A'], A: ['D', 'G', 'Bm'], Em: ['A', 'G', 'D'], Fs: ['Bm', 'G'] };
    let now = 'D', idea = null; const penta = scaleOf(2, PENTA), scale = scaleOf(2, [0, 2, 4, 6, 7, 9, 11]);
    return (bar, power) => {
      if (bar && bar % 2 === 0) now = pickOf(R, go[now]); const ch = pool[now], e = [];
      if (bar % 2 === 0) { ch.slice(1).forEach(m => e.push(ev(0, 7.6, m, 1, 'pad'))); e.push(ev(0, 6, ch[0], .8, 'bass')); }
      const up = [...ch.slice(1), ch[1] + 12, ch[2] + 12]; for (let b = 0; b < 4; b += power > .55 ? .5 : 1) if (R() < .45 + power * .4) e.push(ev(b, .8, up[(b * 2 + bar) % up.length | 0], .45 + R() * .25, 'harp'));
      // a small idea is sung, answered a step away, then left alone for a while
      if (bar % 4 === 1 || (bar % 4 === 2 && idea)) { if (bar % 4 === 1) { let m = 78 + Math.floor(R() * 8); idea = [0, .5 + (R() < .5 ? .5 : 0), 2, 3].filter((_, i) => !i || R() < .8).map(b => { m += pickOf(R, [-4, -2, 2, 3, 5]); m = clamp(m, 72, 90); return [b, m]; }); } const lift = bar % 4 === 2 ? pickOf(R, [-3, 2, 4]) : 0; for (const [b, m] of idea) e.push(ev(b, 1.4, snap(m + lift, penta), .7, 'glass')); }
      return { chord: ch, scale, events: e };
    };
  } },

  waltz: { bpm: 168, beats: 3, gain: .85, compose(R) {
    const D = [38, 57, 62, 66], A = [45, 57, 61, 67], G = [43, 59, 62, 67], Bm = [47, 59, 62, 66], Em = [40, 59, 64, 67], scale = scaleOf(2, MAJOR);
    const forms = [[D, D, A, A, A, A, D, D, D, D, G, G, A, A, D, D], [G, G, D, D, A, A, D, D, G, G, D, Bm, Em, A, D, D], [D, Bm, G, A, D, Bm, Em, A, D, D, G, Em, D, A, D, D]];
    const shapes = [[[0, 2], [2, 1]], [[0, 1], [1, 1], [2, 1]], [[0, 3]], [[0, 1.5], [1.5, .5], [2, 1]], [[1, 1], [2, 1]]];
    let form = forms[0], phrase = [], last = 74;
    return bar => {
      const i = bar % 16, e = []; if (i === 0) { form = bar ? pickOf(R, forms) : forms[0]; phrase = Array.from({ length: 4 }, (_, k) => k === 3 ? [[0, 3]] : pickOf(R, shapes)); last = 74; }
      const ch = form[i], pcs = ch.map(x => x % 12), end = i === 15;
      e.push(ev(0, .9, i % 2 && !end ? ch[0] + 7 > 50 ? ch[0] - 5 : ch[0] + 7 : ch[0], 1, 'bass')); if (!end) for (const b of [.98, 2]) ch.slice(1).forEach(m => e.push(ev(b, .5, m, b < 1 ? .62 : .5, 'harp')));   // the second beat leans forward, as in Vienna
      const rhythm = end ? [[0, 2.5]] : phrase[i % 4], up = i % 8 < 4 ? 1 : -1;
      rhythm.forEach(([b, d], k) => { let m = k ? snap(last + (R() < .7 ? up : -up) * pickOf(R, [1, 2, 2, 3]), scale) : snap(last + up * pickOf(R, [0, 2, 3, 4]), pcs); m = end ? 74 : clamp(m, 69, 88); m = snap(m, k ? scale : pcs); last = m; e.push(ev(b, d * .95, m, k ? .75 : .95, 'glass')); if (bar >= 16) e.push(ev(b, d * .9, m - 12, .6, 'bow')); });
      return { chord: ch, scale, events: e };
    };
  } },

  auld: { bpm: 80, beats: 4, gain: .95, compose() {
    const scale = scaleOf(5, MAJOR);
    return (bar, power) => {
      const e = [];
      if (bar === 0) { CH.F.slice(1).forEach((m, i) => { e.push(ev(i * .5, 2.5, m, .8, 'harp')); e.push(ev(0, 3.8, m, 1, 'pad')); }); e.push(ev(0, 3, 41, .7, 'bass'), ev(3, 1, 60, .85, 'glass')); return { chord: CH.F, scale, events: e }; }
      const i = (bar - 1) % 16, turn = (bar - 1) / 16 | 0, set = AULD_CH[i], span = 4 / set.length;
      set.forEach((ch, k) => {
        const at = k * span; e.push(ev(at, span * .92, ch[0], .8, 'bass')); ch.slice(1).forEach(m => e.push(ev(at, span * .96, m, .9, 'pad')));
        const up = [ch[1], ch[2], ch[3], ch[1] + 12, ch[3], ch[2], ch[3], ch[2]]; for (let b = 0; b < span; b += .5) e.push(ev(at + b, .7, up[b * 2], b % 1 ? .36 : .5, 'harp'));
      });
      const here = AULD.filter(n => n[0] >= i * 4 && n[0] < i * 4 + 4);
      for (const [b, d, m] of here) {
        const at = b - i * 4, chorus = b >= 31 && b < 63; if (turn % 2 === 0) e.push(ev(at, d, m + (chorus ? 12 : 0), chorus ? .8 : .95, 'glass'));
        if (turn % 2 === 1 || chorus) e.push(ev(at, d * .97, m, turn % 2 ? 1 : .75, 'bow')); if (turn % 2 === 1 && power > .5) e.push(ev(at, d, m + 12, .5, 'glass'));
        if (chorus && d >= 1 && power > .35) e.push(ev(at, d * .95, snap(m - 3, (set[at / span | 0] || set[0]).map(x => x % 12)), .42, 'bow'));
      }
      return { chord: set[0], scale, events: e };
    };
  } },

  shchedryk: { bpm: 158, beats: 3, gain: .9, compose() {
    const cell = [[0, 1, 70], [1, .5, 69], [1.5, .5, 70], [2, 1, 67]], scale = scaleOf(7, MINOR);
    const Gm = [43, 58, 62, 67], F = [41, 58, 62, 67], Eb = [39, 58, 63, 67], D = [38, 58, 62, 67], Cm = [36, 60, 63, 67], D7 = [38, 57, 60, 66];
    const falls = [Gm, F, Eb, D], turn = [Cm, Cm, Gm, D7], high = [[[0, 3, 74]], [[0, 2, 72], [2, 1, 74]], [[0, 3, 70]], [[0, 1, 69], [1, 1, 70], [2, 1, 72]], [[0, 2, 75], [2, 1, 74]], [[0, 2, 72], [2, 1, 70]], [[0, 3, 74]], [[0, 1.5, 72], [1.5, 1.5, 69]]];
    return (bar, power) => {
      const i = bar % 48, part = i >> 2, q = i % 4, e = [], ch = part === 0 || part === 11 ? Gm : (part % 4 === 3 ? turn : falls)[q], dom = ch === D7;
      for (const [b, d, m] of cell) { const mm = dom && m === 67 ? 66 : m; e.push(ev(b, d, mm + 12, b ? .62 : .85, 'glass')); if (part >= 2 && part < 11) e.push(ev(b, d * .8, mm, .5, 'harp')); if (part >= 6 && part < 10 && power > .4) e.push(ev(b, d * .9, snap(mm - 4, ch.map(x => x % 12)), .42, 'harp')); }
      if (part >= 1) e.push(ev(0, 2.8, part === 11 ? 43 : ch[0], .85, 'bass')); if (part >= 3 && part < 11) ch.slice(1).forEach(m => e.push(ev(0, 2.9, m, .9, 'pad')));
      if ((part >= 4 && part < 6) || (part >= 8 && part < 10)) for (const [b, d, m] of high[i % 8]) e.push(ev(b, d * .96, snap(m, scale), .9, 'bow'));
      if (part >= 8 && part < 11 && power > .5) for (let b = 0; b < 3; b += .5) e.push(ev(b, .3, ch[1 + (b * 2) % 3] + 24, .28, 'glass'));
      return { chord: ch, scale: dom ? scaleOf(7, [0, 2, 3, 5, 7, 8, 11]) : scale, events: e };
    };
  } },
};

/* ───────── the instrument ───────── */
export function createSynth(ctx, dest, { seed = freshSeed(), calm = false } = {}) {
  const R = rng(seed), rate = ctx.sampleRate, buffers = new Map(), waves = new Map();
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const buffer = name => {
    let b = buffers.get(name); if (b) return b;
    const ch = RENDER[name](rate, R); b = ctx.createBuffer(ch.length, ch[0].length, rate); ch.forEach((x, i) => b.getChannelData(i).set(x)); buffers.set(name, b); return b;
  };
  const wave = (name, a) => { let w = waves.get(name); if (!w) { w = ctx.createPeriodicWave(new Float32Array(a.length + 1), Float32Array.from([0, ...a])); waves.set(name, w); } return w; };

  // output chain
  const master = G(1), comp = ctx.createDynamicsCompressor(), trim = G(.88), clip = ctx.createWaveShaper(), output = G(1, dest);
  comp.threshold.value = -10; comp.ratio.value = 8; comp.knee.value = 8; comp.attack.value = .003; comp.release.value = .22;
  { const n = 4097, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27)); } clip.curve = c; }
  const half = G(.5); master.connect(comp); comp.connect(trim); trim.connect(half); half.connect(clip); clip.connect(output);   // curve covers ±2
  const dry = G(1, master), wet = ctx.createConvolver(), send = G(1, wet); wet.buffer = buffer('space'); wet.connect(G(.9, master));

  const out = (pan, wetness) => {                      // one place in the picture: gain -> pan -> dry + reverb
    const g = G(1); let last = g, p = null, s = null;
    if (pan && ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); last = p; }
    last.connect(dry); if (wetness) { s = G(wetness, send); last.connect(s); }
    return { in: g, free() { g.disconnect(); if (p) p.disconnect(); if (s) s.disconnect(); } };
  };
  /** Click-free swell: 0 -> peak in `a` seconds, then exponential decay with time constant `d`. Returns the end time. */
  const env = (param, t, a, peak, d) => { param.setValueAtTime(0, t); param.linearRampToValueAtTime(peak, t + a); param.setTargetAtTime(0, t + a, d); return t + a + d * 7.5; };
  const from = delay => ctx.currentTime + .004 + Math.max(0, num(delay, 0));
  const noise = (name, t, end, loop = true) => { const s = ctx.createBufferSource(); s.buffer = buffer(name); s.loop = loop; s.start(t, loop ? R() * s.buffer.duration : 0); s.stop(end); return s; };
  const osc = (type, f, t, end) => { const o = ctx.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.start(t); o.stop(end); return o; };
  const filter = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const sample = (name, t, { gain, pan = 0, wetness = .15, rate: r = 1 }) => { const o = out(pan, wetness), s = ctx.createBufferSource(); s.buffer = buffer(name); s.playbackRate.value = r; o.in.gain.value = gain; s.connect(o.in); s.onended = o.free; s.start(t); };

  let booms = [];
  const S = {
    output, master, buffer,
    get calm() { return calm; }, setCalm(b) { calm = !!b; },

    /** Rocket: air and a thin tone, one way up and fading before it arrives. */
    whistle(sec = 1, { pan = 0, gain = 1, delay = 0 } = {}) {
      if (calm) return; sec = clamp(num(sec, 1), .25, 3);
      const t = from(delay), end = t + sec, o = out(pan, .22), f0 = 950 + R() * 250, f1 = f0 * (2 + R() * .5);
      const n = noise('white', t, end), b = filter('bandpass', f0, 7), ng = G(0, o.in), s = osc('sine', f0, t, end), sg = G(0, o.in);
      for (const p of [b.frequency, s.frequency]) { p.setValueAtTime(f0, t); p.exponentialRampToValueAtTime(f1, end); }
      const w = osc('sine', 23 + R() * 9, t, end), wg = G(18, s.frequency); w.connect(wg);          // the rocket trembles
      for (const [g, v] of [[ng.gain, .34], [sg.gain, .032]]) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(v * gain, t + sec * .18); g.linearRampToValueAtTime(v * gain * .7, t + sec * .6); g.linearRampToValueAtTime(0, end - .01); }
      n.connect(b); b.connect(ng); s.connect(sg); n.onended = o.free;
    },

    /** Deep soft burst. size .3–2, far 0 (above you) – 1 (behind the hills). */
    boom({ size = 1, delay = 0, pan = 0, gain = 1, far = .35 } = {}) {
      if (calm) return; size = clamp(num(size, 1), .2, 2.2); far = clamp(num(far, .35), 0, 1);
      const t = from(delay), near = 1 - far; booms = booms.filter(x => x > ctx.currentTime);
      if (booms.length > 14) return;                                                              // fuller than this only turns to mud
      const v = gain * (.55 + .4 * size) * lerp(1, .42, far) / (1 + booms.length * .06), o = out(pan * lerp(1, .5, far), lerp(.22, .6, far)); o.in.gain.value = v;
      const a = .004 + far * .022, d = .1 + .09 * size;
      const e1 = t + a + d * 7.5, body = noise('white', t, e1), lp = filter('lowpass', 0, .4), bg = G(0, o.in); env(bg.gain, t, a, 1.5, d);
      lp.frequency.setValueAtTime(lerp(2600, 620, far ** .6), t); lp.frequency.exponentialRampToValueAtTime(lerp(330, 230, far), t + .16 + .24 * size); body.connect(lp); lp.connect(bg);
      const dt = .13 + .1 * size, e2 = t + a + dt * 7.5, f = 118 / size ** .35 * (.92 + R() * .16);
      for (const [k, g] of [[1, .55], [2.02, .42], [3.03, .2 * near + .06]]) { const s = osc('sine', f * k, t, e2), sg = G(0, o.in); s.frequency.setValueAtTime(f * k * 1.5, t); s.frequency.exponentialRampToValueAtTime(f * k * .5, t + .22 + .1 * size); env(sg.gain, t, a + .003, g, k > 1 ? dt * .6 : dt); s.connect(sg); }
      if (near > .45) { const c = noise('white', t, t + .3), hp = filter('bandpass', 1900, .6), cg = G(0, o.in); env(cg.gain, t, .002, .2 * near * near, .022); c.connect(hp); hp.connect(cg); }
      const tail = .45 + .4 * size, e3 = t + .16 + tail * 7.5, roll = noise('rumble', t, e3), rl = filter('lowpass', lerp(520, 260, far), .3), rg = G(0, o.in); env(rg.gain, t, .16, .42, tail); roll.connect(rl); rl.connect(rg);
      booms.push(t + .5 + size * .5); roll.onended = o.free;
    },
    crackle({ sec = 1.4, delay = 0, pan = 0, gain = 1 } = {}) {
      if (calm) return; sec = clamp(num(sec, 1.4), .2, 5);
      const t = from(delay), o = out(pan, .3), s = noise('crackle', t, t + sec); s.playbackRate.value = .8 + R() * .5;
      const p = o.in.gain, v = .55 * gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + sec * .15); p.linearRampToValueAtTime(v * .55, t + sec * .6); p.linearRampToValueAtTime(0, t + sec - .005); s.connect(o.in); s.onended = o.free;
    },
    chime(freq = 880, { gain = 1, delay = 0, pan = 0 } = {}) {
      freq = clamp(num(freq, 880), 80, 6000); const t = from(delay), o = out(pan, .4), d = clamp(.75 * (880 / freq) ** .4, .25, 1.4); let last;
      for (const [k, a, q] of [[1, .2, 1], [2.756, .07, .45], [5.404, .028, .2]]) { if (freq * k > rate * .45) continue; const end = t + .003 + d * q * 7.5, s = osc('sine', freq * k * (1 + (R() - .5) * .001), t, end), g = G(0, o.in); env(g.gain, t, .003, a * gain, d * q); s.connect(g); last = last || s; }
      last.onended = o.free;
    },
    bell({ delay = 0, gain = 1, pan = 0 } = {}) { sample('bell', from(delay), { gain: .62 * gain, pan, wetness: .3 }); },
    tick({ gain = 1, delay = 0 } = {}) { const t = from(delay), o = out(0, .06); for (const [f, a, d] of [[1650, .36, .011], [2930, .14, .006]]) { const s = osc('sine', f, t, t + .12), g = G(0, o.in); env(g.gain, t, .001, a * gain, d); s.connect(g); if (f < 2000) s.onended = o.free; } },
    whoosh({ sec = .7, gain = 1, delay = 0, pan = 0 } = {}) {
      sec = clamp(num(sec, .7), .15, 3); const t = from(delay), end = t + sec, o = out(pan, .2), n = noise('white', t, end), b = filter('bandpass', 320, .8);
      b.frequency.setValueAtTime(320, t); b.frequency.exponentialRampToValueAtTime(1500, t + sec * .45); b.frequency.exponentialRampToValueAtTime(420, end);
      const p = o.in.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(.3 * gain, t + sec * .4); p.linearRampToValueAtTime(0, end - .005); n.connect(b); b.connect(o.in); n.onended = o.free;
    },
    rustle({ sec = 1, gain = 1, delay = 0, pan = 0 } = {}) {
      sec = clamp(num(sec, 1), .08, 8); const t = from(delay), o = out(pan, .08), s = noise('rustle', t, t + sec), p = o.in.gain, a = Math.min(.12, sec * .3);
      s.playbackRate.value = .85 + R() * .3; p.setValueAtTime(0, t); p.linearRampToValueAtTime(.42 * gain, t + a); p.setValueAtTime(.42 * gain, t + Math.max(a, sec * .5)); p.linearRampToValueAtTime(0, t + sec - .005); s.connect(o.in); s.onended = o.free;
    },
    whistleRef({ gain = 1, delay = 0 } = {}) { sample('referee', from(delay), { gain: .26 * gain, wetness: .25 }); },
    cheer({ gain = 1, delay = 0 } = {}) { sample('cheer', from(delay), { gain: .42 * gain, wetness: .3, rate: .96 + R() * .08 }); },
    motors,
  };

  /* The swarm: a high, soft major chord of thin voices that breathe independently, plus air. No low buzz, no glide. */
  let swarm = null;
  function motors(level = 0) {
    level = clamp(num(level, 0), 0, 1); const t = ctx.currentTime;
    if (level < .01 && !swarm) return;
    if (!swarm) {
      const o = out(0, .5), stop = []; o.in.gain.value = 0;
      [587.3, 740, 880, 1108.7, 1174.7, 1480, 1760].forEach((f, i) => {
        const g = G(.024 / (1 + i * .28), null), s = ctx.createOscillator(), l = ctx.createOscillator(), lg = G(g.gain.value * .75, g.gain), d = ctx.createOscillator(), dg = G(4 + R() * 4, s.detune), p = ctx.createStereoPanner ? ctx.createStereoPanner() : G(1);
        s.type = 'sine'; s.frequency.value = f * (1 + (R() - .5) * .004); l.frequency.value = .11 + R() * .4; d.frequency.value = .2 + R() * .5; if (p.pan) p.pan.value = R() * 1.6 - .8;
        l.connect(lg); d.connect(dg); s.connect(g); g.connect(p); p.connect(o.in); for (const x of [s, l, d]) { x.start(t); stop.push(x); }
      });
      const n = ctx.createBufferSource(), b = filter('bandpass', 5200, .7); n.buffer = buffer('white'); n.loop = true; n.connect(b); b.connect(G(.035, o.in)); n.start(t); stop.push(n);
      n.onended = o.free; swarm = { o, stop };
    }
    const w = swarm, p = w.o.in.gain; p.cancelScheduledValues(t); p.setTargetAtTime(level < .01 ? 0 : level ** 1.3, t, .35);
    if (level < .01) { swarm = null; for (const s of w.stop) s.stop(t + 3); }
  }

  /* ───────── instruments of the band ───────── */
  const VOICES = {
    glass(t, f, dur, v, to) { for (const [k, a, d] of [[1, .2, .5], [3.98, .035, .12]]) { if (f * k > rate * .45) continue; const q = d * clamp((700 / f) ** .4, .5, 1.6) * clamp(.6 + dur * .4, .6, 1.8), s = osc('sine', f * k, t, t + q * 7.5), g = G(0, to); env(g.gain, t, .004, a * v, q); s.connect(g); s.onended = () => g.disconnect(); } },
    harp(t, f, dur, v, to) { const w = wave('harp', [1, .42, .22, .1, .05, .03]), q = .28 * clamp((400 / f) ** .4, .6, 1.7), s = osc(w, f, t, t + q * 7.5), g = G(0, to); env(g.gain, t, .006, .16 * v, q); s.connect(g); s.onended = () => g.disconnect(); },
    bass(t, f, dur, v, to) { const w = wave('bass', [1, .5, .16, .05]), end = t + dur + .5, s = osc(w, f, t, end), g = G(0, to), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(.24 * v, t + .02); p.setTargetAtTime(.1 * v, t + .02, .3); p.setTargetAtTime(0, t + dur, .07); s.connect(g); s.onended = () => g.disconnect(); },
    pad(t, f, dur, v, to) { const w = wave('pad', [1, .3, .24, .1, .08, .04, .03]), a = Math.min(.9, dur * .4), end = t + dur + 2.2; for (const c of [-5, 6]) { const s = osc(w, f, t, end), g = G(0, to), p = g.gain; s.detune.value = c; p.setValueAtTime(0, t); p.linearRampToValueAtTime(.034 * v, t + a); p.setValueAtTime(.034 * v, t + Math.max(a, dur)); p.setTargetAtTime(0, t + Math.max(a, dur), .3); s.connect(g); s.onended = () => g.disconnect(); } },
    bow(t, f, dur, v, to) {
      const w = wave('bow', [1, .55, .4, .2, .14, .09, .06, .03]), end = t + dur + .7, s = osc(w, f, t, end), g = G(0, to), p = g.gain, l = osc('sine', 5.1 + R() * .5, t, end), lg = G(0, s.detune); lg.gain.setValueAtTime(0, t + .18); lg.gain.linearRampToValueAtTime(9, t + .5);
      p.setValueAtTime(0, t); p.linearRampToValueAtTime(.085 * v, t + Math.min(.09, dur * .4)); p.setTargetAtTime(.066 * v, t + Math.min(.09, dur * .4), .3); p.setTargetAtTime(0, t + dur, .09); l.connect(lg); s.connect(g); s.onended = () => { g.disconnect(); lg.disconnect(); };
    },
  };
  const place = () => { const g = G(.72), w = G(.38, send); g.connect(dry); g.connect(w); return { in: g, free() { g.disconnect(); w.disconnect(); } }; };
  let ends = [];                                       // end times of sounding notes: at most 70 at once
  const hands = place();                               // notes played by the visitor
  function playNote(t, midi, dur, v, voice, to) {
    dur = clamp(num(dur, .6), .05, 12); if (ends.length > 70) ends = ends.filter(x => x > t); if (ends.length > 70) return;
    ends.push(t + dur + .4); (VOICES[voice] || VOICES.glass)(t, hz(midi), dur, clamp(num(v, .7), 0, 1.5), to);
  }

  /* ───────── music: bars are composed on the fly and laid on a clock that may change speed ───────── */
  let song = null;                                     // {style, def, next, queue, pos, at, bar, place, now}
  let tempo = 1, power = .6;
  const spb = () => 60 / (song.def.bpm * tempo);
  function advance(until) {
    if (!song) return;
    if (song.at < ctx.currentTime - .1) song.at = ctx.currentTime + .06;                          // the page slept: go on from here
    while (song && song.at < until) {
      while (song.bars * song.def.beats < song.pos + song.def.beats) { const b = song.next(song.bars, power), base = song.bars * song.def.beats; for (const e of b.events) song.queue.push({ ...e, beat: base + e.beat }); song.info.push({ from: base, chord: b.chord, scale: b.scale }); song.bars++; }
      const step = .25, s = spb(); while (song.info.length > 1 && song.info[1].from <= song.pos + 1e-6) song.info.shift();
      song.queue = song.queue.filter(e => { if (e.beat >= song.pos + step - 1e-6) return true; const swing = (R() - .5) * .008; playNote(Math.max(ctx.currentTime, song.at + (e.beat - song.pos) * s + swing), e.midi, e.dur * s, e.v * lerp(.65, 1.15, power), e.voice, song.place.in); return false; });
      song.pos += step; song.at += step * s;
    }
  }
  const key = () => (song ? song.info[0] : { chord: [50, 57, 62, 66], scale: [0, 2, 4, 6, 7, 9, 11].map(x => (x + 2) % 12) });
  const wait = q => { if (!song || !q) return 0; const s = spb(), beat = song.pos - (song.at - ctx.currentTime) / s; return (Math.ceil(beat / q - .12) * q - beat) * s; };
  S.music = {
    start(style = 'night') {
      const def = SONGS[style] || SONGS.night; if (song && song.def === def) return; this.stop(.5);
      const p = place(); p.in.gain.setValueAtTime(0, ctx.currentTime); p.in.gain.linearRampToValueAtTime(def.gain * .72, ctx.currentTime + .25);
      song = { style: SONGS[style] ? style : 'night', def, next: def.compose(rng(R() * 2 ** 32 >>> 0)), queue: [], info: [], pos: 0, bars: 0, at: ctx.currentTime + .12, place: p }; advance(ctx.currentTime + .3);
    },
    stop(fade = 1.2) { if (!song) return; const p = song.place, t = ctx.currentTime, g = p.in.gain; song = null; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } g.linearRampToValueAtTime(0, t + fade); setTimeout(p.free, (fade + .1) * 1000); },
    tempo(x) { if (x !== undefined) tempo = clamp(num(x, 1), .4, 2.2); return tempo; },
    intensity(x) { if (x !== undefined) power = clamp(num(x, .6), 0, 1); return power; },
    /** pitch = MIDI number, moved to the nearest tone of the current key ({snap:'chord'} of the chord, {snap:false} left alone). quant = grid in beats (.5 = eighths). */
    note(pitch, { gain = .7, dur = .6, delay = 0, voice = 'glass', snap: how = 'scale', quant = 0 } = {}) { const k = key(), m = clamp(num(pitch, 72), 24, 108); playNote(from(delay + wait(quant)), how ? snap(m, how === 'chord' ? k.chord.map(x => x % 12) : k.scale) : m, dur, gain, voice, hands.in); },
    /** Without a list: the chord that is sounding now. strum = seconds between the tones. */
    chord(pitches, { gain = .6, dur = 1.6, delay = 0, voice = 'harp', strum = .035, quant = 0 } = {}) { const list = Array.isArray(pitches) ? pitches : key().chord; list.slice(0, 8).forEach((m, i) => this.note(m, { gain: gain * .8, dur, delay: delay + i * strum, voice, quant, snap: Array.isArray(pitches) ? 'scale' : false })); },
    get playing() { return song ? song.style : null; },
    /** Position in beats (fraction = phase inside the beat), 0 when silent. */
    get beat() { return song ? Math.max(0, song.pos - (song.at - ctx.currentTime) / spb()) : 0; },
    get beatsPerBar() { return song ? song.def.beats : 4; },
    get bpm() { return song ? song.def.bpm * tempo : 0; },
  };
  S.advance = advance;                                 // the player calls it from a timer, the tests once
  return S;
}

/* ───────── the player ───────── */
export function createAudio() {
  let ctx = null, synth = null, timer = 0, muted = false, volume = 1, calm = false, hidden = false, state = 'locked';
  const say = s => { if (s !== state) { state = s; bus.emit('audio:state', { state: s }); } };
  const wake = () => { if (ctx && !hidden && ctx.state !== 'running' && ctx.state !== 'closed') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } };
  const ramp = (to, sec) => { if (!synth) return; const g = synth.master.gain, t = ctx.currentTime; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } g.linearRampToValueAtTime(to, t + sec); };
  const fade = sec => ramp(muted ? 0 : volume, sec);
  // The mic needs its own session on iOS: with 'playback' getUserMedia for sound is refused. mic.js calls session().
  let holding = false;
  const session = type => { try { if (nav.audioSession) nav.audioSession.type = type; } catch (e) { /* optional API */ } };
  const nav = globalThis.navigator || {};
  const applySession = () => { if (!holding) session(muted ? 'auto' : 'playback'); };

  const api = {
    /** Call in a tap; harmless to repeat. */
    unlock() {
      try {
        if (!ctx) {
          const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) { say('error'); return; }
          applySession(); ctx = new AC({ latencyHint: 'balanced' }); synth = createSynth(ctx, ctx.destination, { calm }); synth.master.gain.value = 0; fade(.15);
          ctx.onstatechange = () => { say(ctx.state === 'running' ? 'running' : 'paused'); };
          timer = setInterval(() => { if (ctx.state === 'running') { try { synth.advance(ctx.currentTime + .28); } catch (e) { console.info('audio:', e && e.message); } } }, 60);
          // The longer recipes are cooked one by one while nobody waits, so the first midnight stroke does not stutter.
          ['white', 'rumble', 'crackle', 'bell', 'rustle', 'cheer', 'referee'].forEach((n, i) => setTimeout(() => { try { synth.buffer(n); } catch (e) { /* made on demand */ } }, 60 + i * 160));
          // iOS parks the context after a call, Siri or the background; the next touch brings it back.
          document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (hidden) { fade(.05); setTimeout(() => { if (hidden) ctx.suspend().catch(() => {}); }, 120); } else { wake(); fade(.3); } });
          for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, wake, { capture: true, passive: true });
        }
        wake(); if (ctx.state === 'running') say('running');
      } catch (e) { console.info('audio:', e && e.message); say('error'); }
    },
    get context() { return ctx; },
    get output() { return synth ? synth.output : null; },
    get state() { return state; },
    get muted() { return muted; },
    setMuted(b) { muted = !!b; if (ctx) { applySession(); fade(.12); } },
    level(v) { if (v !== undefined) { volume = clamp(num(v, 1), 0, 1); fade(.1); } return volume; },
    get calm() { return calm; },
    setCalm(b) { calm = !!b; if (synth) synth.setCalm(calm); },
    /** For mic.js. */
    holdSession(on) { holding = !!on; if (on) session('play-and-record'); else applySession(); },
  };
  // Sounds never throw and are silent before unlock().
  const safe = (f, self) => (...a) => { if (!synth || ctx.state === 'closed') return; try { return f().apply(self ? self() : null, a); } catch (e) { console.info('audio:', e && e.message); } };
  for (const n of ['whistle', 'boom', 'crackle', 'chime', 'bell', 'tick', 'whoosh', 'rustle', 'motors', 'whistleRef', 'cheer']) api[n] = safe(() => synth[n]);
  api.music = {};
  for (const n of ['start', 'stop', 'tempo', 'intensity', 'note', 'chord']) api.music[n] = safe(() => synth.music[n], () => synth.music);
  for (const [n, d] of [['playing', null], ['beat', 0], ['beatsPerBar', 4], ['bpm', 0]]) Object.defineProperty(api.music, n, { get: () => (synth ? synth.music[n] : d) });
  bus.on('quiet', d => api.setCalm(!!(d && d.on)));
  return api;
}
