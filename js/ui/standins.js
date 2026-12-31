// standins.js — quiet replacements when a core module is missing or refuses to start (owner D).
// The scene stand-in is also the picture for phones without WebGL 2.
import { viewOf, fitOf, screenOf, rng, freshSeed, TIERS } from '../contract.js';
const TAU = Math.PI * 2, no = () => {}, nothing = code => () => Promise.reject(Object.assign(Error(code), { code }));

export function scene(cv, { tier = 1 } = {}) {
  const g = cv.getContext('2d', { alpha: false }); let W = 2, H = 2, k = 1, view = [1, 1], fr = null, id = 0, shows = [], pts = [], lights = [], clock = 0;
  const R = rng(2027), stars = Array.from({ length: 130 }, () => [R(), R(), .3 + R(), R() * 6]);
  const layer = () => { let c = null; const L = { visible: true, xy: p => [p[0] * k, H - p[1] * k], clear() { if (c) c.getContext('2d').clearRect(0, 0, W, H); }, touch: no, get W() { return W; }, get H() { return H; }, get k() { return k; }, get g() { if (!c) c = document.createElement('canvas'); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return c.getContext('2d'); }, get c() { return c; } }; return L; };
  const S = {
    source: null, look: { sat: 1, exposure: 1, tint: [1, 1, 1], vignette: .25, blur: 0 }, sky: { dark: 0, stars: 0, top: [.03, .04, .1], bottom: [.1, .1, .18], horizon: 0 }, occlude: { seg: null, person: null, roof: null },
    back: layer(), front: layer(), lost: false, dispose: no, get view() { return view; }, get tier() { return tier; }, setTier(t) { tier = t; },
    resize(w, h, d) { const q = Math.min(d || 1, TIERS[tier].canvasShort / Math.min(w, h)); W = cv.width = Math.round(w * q / 2) * 2; H = cv.height = Math.round(h * q / 2) * 2; view = viewOf(W, H); k = Math.min(W, H); },
    light(x, y, c, p, r) { lights.push([x, y, c, p, r]); },
    fx: {
      launch(o) { const s = o.genome && o.genome.length ? o.genome[0] * 7 + o.genome[1] : freshSeed(); shows.push({ ...o, id: ++id, t0: clock + (o.delay || 0), r: rng(s), n: 60, size: o.size || 1 }); return id; },
      paint(o) { const n = Math.min(900, o.pts.length / 2), hold = o.hold ?? 5; shows.push({ ...o, id: ++id, t0: clock, paint: true, n, hold }); return id; },
      points(d, n, o) { pts.push([d, n]); }, clear(i) { shows = i == null ? [] : shows.filter(s => s.id !== i); }, get active() { return shows.length; }, lights: () => [],
    },
    render(f, dt) {
      clock += dt; fr = f || fr; const s = S.source, dot = (x, y, r, c, a) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c; g.beginPath(); g.arc(x * k, H - y * k, r * k, 0, TAU); g.fill(); };
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (s && s.el && s.w) { const ft = fitOf(view, s.w, s.h), cw = s.w * ft[0], ch = s.h * ft[1]; g.save(); if (s.mirror) { g.translate(W, 0); g.scale(-1, 1); } try { g.drawImage(s.el, (s.w - cw) / 2, (s.h - ch) / 2, cw, ch, 0, 0, W, H); } catch (e) { /* not ready */ } g.restore(); g.fillStyle = `rgba(7,10,20,${.8 * S.sky.dark})`; g.fillRect(0, 0, W, H); }
      else { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#070a14'); q.addColorStop(.7, '#121a33'); q.addColorStop(1, '#2a2233'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
      if (!s || S.sky.stars) for (const [x, y, z, o] of stars) dot(x * view[0], view[1] * (.3 + .7 * y), .0011 * (1 + z), '#f4ead7', .25 + .5 * z * (.7 + .3 * Math.sin(clock + o)));
      if (S.back.visible && S.back.c) { g.globalAlpha = 1; g.drawImage(S.back.c, 0, 0); }
      g.globalCompositeOperation = 'lighter'; for (const [x, y, c, p, r] of lights) dot(x, y, r || .2, `rgb(${c.map(v => v * 255 | 0)})`, .1 * p); lights = [];
      shows = shows.filter(o => { let t = clock - o.t0; if (t < 0) return true; const at = o.space === 'view' ? (o.at || [0, 0]) : screenOf(o.at || [0, 0], fr);
        if (o.paint) { const a = Math.min(1, t / 1.5), z = Math.max(0, 1 - Math.max(0, t - 1.5 - o.hold) / 2.5); for (let i = 0; i < o.n; i++) { let p = [o.pts[2 * i], o.pts[2 * i + 1]]; if (o.space !== 'view') p = screenOf(p, fr); dot(p[0], p[1] - (1 - a) ** 2 * .6, .004 * (o.size || 1), `rgb(${o.col[3 * i]},${o.col[3 * i + 1]},${o.col[3 * i + 2]})`, a * z); } return z > 0; }
        const up = o.style === 'bloom' ? .9 : 1.05; if (t < up) { const e = 1 - (1 - t / up) ** 2, y0 = (o.from && o.space === 'view' ? o.from[1] : -.05); for (let i = 0; i < 8; i++) dot(at[0], y0 + (at[1] - y0) * Math.max(0, e - i * .02), .004, '#f2c14e', 1 - i / 8); return true; }
        if (!o.done) { o.done = true; try { o.onBurst && o.onBurst(); } catch (e) { console.error(e); } o.p = Array.from({ length: o.n }, () => { const a = o.r() * TAU, v = .3 + .7 * Math.sqrt(o.r()); return [Math.cos(a) * v, Math.sin(a) * v, o.r()]; }); o.c = ['#ffd98a', '#e8703a', '#9cc4ff', '#ffb7c5'][o.r() * 4 | 0]; }
        t -= up; const e = (1 - Math.exp(-2.4 * t)) * .3 * o.size, L = o.style === 'bloom' ? 4 : 2.6; for (const p of o.p) for (let j = 0; j < 4; j++) dot(at[0] + p[0] * e * (1 - j * .07), at[1] + p[1] * e * (1 - j * .07) - .05 * t * t, .0045 * (1 - j * .2), p[2] < .75 ? o.c : '#fff6e0', (1 - t / L) * (1 - j * .22)); return t < L; });
      for (const [d, n] of pts) for (let i = 0; i < n; i++) { const j = i * 8; dot(d[j], d[j + 1], d[j + 2] / 2, `rgb(${d[j + 3] * 255 | 0},${d[j + 4] * 255 | 0},${d[j + 5] * 255 | 0})`, d[j + 6]); } pts = [];
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; if (S.front.visible && S.front.c) g.drawImage(S.front.c, 0, 0);
    },
  };
  return S;
}
export function world() {
  let pan = [0, 0], t = 0;
  return { oriState: 'unavailable', requestOrientation: async () => 'unavailable', compass: () => null, dispose: no, reset() { pan = [0, 0]; }, drag(x, y) { pan = [pan[0] + x, pan[1] + y]; },
    update(e, sw, sh, w, h, mirror, dt) { const view = viewOf(w, h), fit = sw ? fitOf(view, sw, sh) : [1, 1]; t += dt; const focal = Math.max(view[0] / fit[0], view[1] / fit[1]) / 2 / Math.tan(31 * Math.PI / 180);
      return { view, fit, mirror: !!mirror, pan: [...pan], dpan: [0, 0], focal, lev: [.05, .9], night: 1, lights: [], ori: { has: false, yaw: 0, pitch: 0, roll: 0 }, horizonY: view[1] * .3 + pan[1], up: [0, 1], light: [-.457, .567, .686], t }; } };
}
export const camera = () => ({ el: null, kind: null, facing: 'environment', onended: null, start: nothing('unsupported'), flip: nothing('unsupported'), stop: no, setActive: () => false });
export const body = () => ({ load: nothing('unsupported'), tick: no, latest: () => ({ t: 0, pose: [], mask: null, hands: [], faces: [] }), detectOnce: async () => ({ pose: [], hands: [], faces: [], mask: null }), unload: no });
export const seg = () => ({ state: 'heur', init: async () => 'heur', tick: no, latest: () => null, runOnce: async () => null, retry: no, dispose: no });
export const audio = () => { const names = 'unlock whistle boom crackle chime bell tick whoosh rustle motors whistleRef cheer level'.split(' '), a = { context: null, output: null, muted: false, setMuted(b) { a.muted = b; }, music: { start: no, stop: no, tempo: no, intensity: no, note: no, chord: no } }; for (const n of names) a[n] = no; return a; };
export const mic = () => ({ start: async () => false, stop: no, level: () => 0, pitch: () => 0, blow: () => 0, steady: () => 0 });
export const clip = ({ canvas }) => ({ supported: false, state: 'idle', seconds: 0, frame: no, cancel: no, start: nothing('unsupported'), stop: nothing('unsupported'), photo: () => new Promise((ok, bad) => canvas.toBlob(b => (b ? ok(new File([b], 'dvanast.jpg', { type: 'image/jpeg' })) : bad(Error('toBlob'))), 'image/jpeg', .92)) });
export const share = { IS_IOS: false, canShare: () => false, targets: () => [], copy: async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }, shareLink: async () => 'failed', async shareFile(f) { share.downloadFile(f); return 'downloaded'; },
  downloadFile(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } };
export const link = { make: () => { throw RangeError('link'); }, read: () => null, Reader: class {}, Writer: class {} };
export const genome = { random: s => { const r = rng(s ?? freshSeed()); return Uint8Array.from({ length: 32 }, () => r() * 256); }, cross: a => a, distance: () => 1, safe: () => true, fresh: (h, s) => genome.random(s), name: () => '', kind: () => 'peony', palette: () => [[1, .8, .4]], sound: () => ({ size: 1, crackle: 0, delay: .3 }), toBytes: g => g, fromBytes: b => b };
