// spev.js — "Spievajúce svetlo": hold a tone (or a finger) and a light grows in the colours of your pitch, every new pitch adds a ring.
// Breathe in and it flies up to the stars, high notes higher. After 40 s the lights sing the evening back. Pitch is never judged.
import { screenOf, worldOf, rng } from '../contract.js';

const TAU = Math.PI * 2, SING = 40, GA = 2.39996323, MAX = 48;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const midiOf = hz => 69 + 12 * Math.log2(hz / 440);
// low voices glow like embers, high ones like frost; between them gold, rose and lilac
const HUES = [[1, .34, .12], [1, .52, .16], [1, .76, .30], [1, .60, .46], [.96, .50, .72], [.72, .56, 1], [.50, .72, 1], [.70, .92, 1]];
export function colour(m, out = [0, 0, 0]) { const x = clamp((m - 43) / (81 - 43), 0, .9999) * (HUES.length - 1), i = x | 0, f = x - i; for (let k = 0; k < 3; k++) out[k] = mix(HUES[i][k], HUES[i + 1][k], f); return out; }
const SONGS = { auld: { style: 'auld', keys: [5, 7, 9, 0, 2], call: [[60, .5], [65, .75], [65, .25], [65, .5], [69, .9]], demo: [60, 65, 65, 65, 69, 67, 65, 67, 69, 65, 65, 69, 72, 74] }, shch: { style: 'shchedryk', keys: [7, 9, 10, 0, 2, 5], call: [[70, .5], [69, .25], [70, .25], [67, .8]], demo: [70, 69, 70, 67, 70, 69, 70, 67, 74, 72, 70, 69, 70, 67] }, own: { keys: [2, 4, 6, 9, 11], demo: [62, 66, 69, 71, 69, 66, 64, 62] }, long: { keys: [2, 4, 6, 9, 11], demo: [57] } };

const strings = {
  sk: { title: 'Spievajúce svetlo', verb: 'Spievaj', line: 'Podrž tón a rastie z neho svetlo. Pri nádychu odletí medzi hviezdy.', start: 'Spievať', what: 'Čo zaspievame?', auld: 'Auld Lang Syne', shch: 'Ščedryk', own: 'Vlastnú pieseň', long: 'Jeden dlhý tón', mic: 'Spievaj alebo si hmkaj. Nádych a svetlo vyletí.', finger: 'Podrž prst na oblohe. Vyššie znie vyššie.', back: 'Nechaj ich spievať', choir: 'Teraz spievajú ony', end: 'Svetlá na oblohe: {n}', endLine: 'Tvoja melódia, nakreslená svetlom.', sec: '{n} s' },
  en: { title: 'Singing light', verb: 'Sing', line: 'Hold a note and it grows into light. Breathe in and it joins the stars.', start: 'Sing', what: 'What shall we sing?', auld: 'Auld Lang Syne', shch: 'Shchedryk', own: 'My own song', long: 'One long note', mic: 'Sing or hum. Breathe in and the light flies up.', finger: 'Hold a finger on the sky. Higher sounds higher.', back: 'Let them sing', choir: 'Now they sing', end: 'Lights in the sky: {n}', endLine: 'Your melody, drawn in light.', sec: '{n} s' },
  es: { title: 'Luz que canta', verb: 'Canta', line: 'Mantén una nota y se vuelve luz. Al tomar aire, sube a las estrellas.', start: 'Cantar', what: '¿Qué cantamos?', auld: 'Auld Lang Syne', shch: 'Shchedryk', own: 'Mi canción', long: 'Una nota larga', mic: 'Canta o tararea. Toma aire y la luz sube.', finger: 'Mantén el dedo en el cielo. Más arriba, más agudo.', back: 'Que canten ellas', choir: 'Ahora cantan ellas', end: 'Luces en el cielo: {n}', endLine: 'Tu melodía, dibujada con luz.', sec: '{n} s' },
  uk: { title: 'Співоче світло', verb: 'Співайте', line: 'Тягніть ноту — і з нього росте світло. Вдих — і воно летить до зірок.', start: 'Співати', what: 'Що заспіваємо?', auld: 'Auld Lang Syne', shch: 'Щедрик', own: 'Свою пісню', long: 'Один довгий звук', mic: 'Співайте або мугикайте. Вдих — і світло злетить.', finger: 'Тримайте палець на екрані. Що вище, то вищий звук.', back: 'Хай заспівають', choir: 'Тепер співають вони', end: 'Вогників угорі: {n}', endLine: 'Ваша мелодія, намальована світлом.', sec: '{n} с' },
};

export default {
  id: 'spev', needs: { camera: 'environment', motion: true, mic: true, body: null, seg: false }, strings,
  icon(g, s, t) {
    g.save(); g.scale(s, s); const c = [0, 0, 0], N = 5; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < N; i++) { const k = (t * .13 + i / N) % 1, m = [50, 60, 68, 57, 74][i]; colour(m, c); const grow = ss(0, .3, k), up = ss(.3, .9, k), x = .5 + (.36 * Math.sin(i * 2.6 + 1)) * up, y = .78 - (.38 + .012 * (m - 50)) * up, a = Math.min(1, k * 8) * (1 - ss(.88, 1, k)), r = (.10 + .14 * grow) * (1 - .55 * up), q = g.createRadialGradient(x, y, 0, x, y, r * 1.5), f = z => c.map(v => Math.round(255 * (v + (1 - v) * z))).join(',');
      q.addColorStop(0, `rgba(${f(.8)},${a})`); q.addColorStop(.22, `rgba(${f(.35)},${.75 * a})`); q.addColorStop(.5, `rgba(${f(0)},${.22 * a})`); q.addColorStop(1, `rgba(${f(0)},0)`); g.fillStyle = q; g.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3); }
    g.restore();
  },

  mount(ctx) {
    const { ui, scene, audio, mic, t } = ctx, uk = ctx.lang === 'uk' || ctx.region.ua, canMic = !!ctx.granted.mic, CAP = 900, pts = new Float32Array(8 * CAP), R = rng(ctx.seed), col = [0, 0, 0]; let pn = 0;
    let phase = 'menu', song = null, T = 0, clock = 0, first = -1, now = null, stars = [], order = [], finger = null, quiet = 0, deaf = 0, blow = 0, asked = 0, plan = [], pi = 0, choirT = 0, head = -1, ending = 0, offered = false, voice = null, motes = [];
    scene.sky.dark = .66; scene.sky.stars = 1; scene.look.exposure = .72; scene.look.sat = .8;
    const dot = (x, y, s, c, a, gl, w = 0) => { if (pn >= CAP || a < .004) return; const i = pn++ * 8; pts[i] = x; pts[i + 1] = y; pts[i + 2] = s; pts[i + 3] = mix(c[0], 1, w); pts[i + 4] = mix(c[1], .97, w); pts[i + 5] = mix(c[2], .9, w); pts[i + 6] = a; pts[i + 7] = gl; };
    const say = (m, o) => audio.music.note(clamp(m, 30, 100), { snap: false, ...o });
    const audible = m => { while (m < 55) m += 12; while (m > 88) m -= 12; return m; };       // small speakers do not reach the low voices

    function menu() { ui.say(t('what'), { ms: 1e7 }); const a = [uk ? 'shch' : 'auld', 'own', 'long']; ui.actions(a.map((id, i) => ({ id, label: t(id), primary: !i, on: () => begin(id) }))); }
    function begin(id) {
      if (phase !== 'menu') return; song = SONGS[id]; song.id = id; phase = 'sing'; clock = 0; ui.say(''); ui.actions([]); ui.hint(t(canMic ? 'mic' : 'finger'));
      if (song.call) { let d = .15; for (const [m, len] of song.call) { say(m, { voice: 'harp', gain: .8, dur: len, delay: d }); d += len * .85; } deaf = d + .5; }     // two bars to remember it by; the mic waits until they fade
    }
    /* ── what is sounding right now: {m, v} or null ── */
    function listen(dt) {
      if (voice) return voice;
      if (finger) { const v = scene.view, raw = 50 + clamp((finger[1] / v[1] - .18) / .7, 0, 1) * 31; let m = Math.round(raw), k = 0; while (!song.keys.includes(m % 12) && k < 12) { k++; m += k % 2 ? k : -k; } return { m, v: .75, f: true }; }
      if (!canMic || deaf > 0) return null; const p = mic.pitch(), l = mic.level(); if (p > 60) return { m: midiOf(p), v: clamp(.35 + l, 0, 1) };
      return now && !now.f && l > .22 ? { m: now.m, v: l * .8, weak: true } : null;
    }
    function sing(dt) {
      if (deaf > 0) deaf -= dt; const s = listen(dt), v = scene.view;
      if (s) {
        if (!now) { now = { m: s.m, t: 0, notes: [{ m: s.m, d: 0, at: clock }], x: v[0] / 2, y: v[1] * .47, v: 0, f: s.f, tick: 0, seed: R() * 9 }; if (first < 0) first = clock; ui.hint(null); }
        quiet = 0; const n = now; n.t += dt; n.v += (s.v - n.v) * (1 - Math.exp(-dt * 6)); let c = n.notes[n.notes.length - 1];
        if (!s.weak) { n.m += (s.m - n.m) * (1 - Math.exp(-dt * 9)); if (Math.abs(s.m - c.m) > .8) { n.move = (n.move || 0) + dt; if (n.move > (s.f || voice ? .02 : .16)) { if (c.d > .2) n.notes.push(c = { m: s.m, d: 0, at: clock }); else c.m = s.m; n.move = 0; n.tick = 0; } } else { n.move = 0; c.m += (s.m - c.m) * .06; } }
        c.d += dt; if (s.f && (n.tick -= dt) <= 0) { say(audible(s.m), { voice: 'bow', gain: .55, dur: .55 }); n.tick = .5; }
        if (finger) { n.x += (clamp(finger[0], .2, v[0] - .2) - n.x) * (1 - Math.exp(-dt * 7)); n.y += (Math.min(finger[1] + .2, v[1] - .45) - n.y) * (1 - Math.exp(-dt * 7)); }
        if (n.t > 24 && song.id !== 'long') fly();
      } else if (now && (quiet += dt) > (now.f || voice === null && !canMic ? .06 : .3)) fly();
    }
    /** The breath in: every pitch of this breath becomes a star, left to right as it was sung, higher for higher. */
    function fly() {
      const n = now, v = scene.view, f = ctx.frame; now = null; quiet = 0; if (!n || n.t < .22 || !f) return; const list = n.notes.filter(q => q.d > .12 || n.notes.length === 1).slice(0, 12); audio.whoosh({ sec: 1.1, gain: .22 });
      const lo = v[1] > v[0] ? .56 : .5, hi = v[1] > v[0] ? .86 : .84; let far = 0; const rr = radius(n);
      list.forEach((q, i) => {
        if (stars.length >= MAX) return; let x = song.id === 'long' ? .5 + .33 * Math.sin(stars.length * 2.4) : .1 + .8 * clamp((q.at - first) / SING, 0, 1), y = v[1] * mix(lo, hi, clamp((audible(q.m) - 55) / 26, 0, 1)); x *= v[0]; const near = stars[stars.length - 1]; if (near && song.id !== 'long' && x - near.tx < .05 * v[0]) x = Math.min(v[0] * .93, near.tx + .05 * v[0]); far = Math.max(far, x);
        const a = i * GA; stars.push({ m: q.m, d: q.d, at: q.at, tx: x, w: worldOf([x, y], f), from: worldOf([n.x + Math.cos(a) * rr * .4, n.y + Math.sin(a) * rr * .4], f), size: clamp(.55 + q.d * .28, .6, 1.7), t: -i * .13, len: 2.3 + .4 * R(), hit: 0, seed: R() * TAU, bend: (R() - .5) * .3, r0: rr });
      });
      for (let i = 0; i < 26 && motes.length < 90; i++) { const a = R() * TAU, q = list[i % list.length]; motes.push({ x: n.x + Math.cos(a) * rr * R(), y: n.y + Math.sin(a) * rr * R(), vx: Math.cos(a) * .05, vy: .04 + R() * .12, t: 0, l: 1.6 + R() * 1.8, m: q.m }); }
      if (song.id === 'long') { choir(); } else if (!offered && stars.length > 2) { offered = true; ui.actions([{ id: 'choir', label: t('back'), on: choir }]); }
    }
    const radius = n => .055 + .15 * (1 - Math.exp(-n.t / 2.6)) + .018 * n.v;

    /* ── the choir ── */
    function choir() {
      if (phase !== 'sing') return; if (now) { fly(); if (phase !== 'sing') return; } if (!stars.length) return; phase = 'choir'; choirT = 0; pi = 0; finger = null; ui.actions([]); ui.hint(null); ui.meter(null); ui.say(t('choir'), { ms: 2600 }); try { mic.stop(); } catch (e) { /* was off */ }
      order = [...stars].sort((a, b) => a.at - b.at); plan = []; let at = 2.6; const n = order.length;
      if (song.id === 'long') { const s = order[0]; [0, 7, 12, 16, 19, 24].forEach((d, i) => { plan.push({ t: at + i * 1.15, s: order[i % n], m: audible(s.m) + d, dur: 9 - i * 1.15, voice: i % 2 ? 'pad' : 'bow', v: .8 - i * .07 }); }); at += 10; }
      else if (song.style) { audio.music.start(song.style); audio.music.intensity(ctx.calm ? .3 : .5); const beats = clamp(n, 8, 18), gap = Math.max(.62, 13 / beats * .9); for (let i = 0; i < beats; i++) plan.push({ t: at + i * gap, s: order[i % n], m: audible(order[i % n].m), dur: gap * 1.4, voice: 'bow', v: 1.1, snap: 'scale' }); at += beats * gap; }
      else { const span = order[n - 1].at - order[0].at, f = span > 12 ? 12 / span : 1; let prev = 0; order.forEach((s, i) => { const raw = (s.at - order[0].at) * f, w = i ? Math.max(prev + .34, Math.min(prev + 1.7, raw)) : 0; prev = w; plan.push({ t: at + w, s, m: audible(s.m), dur: clamp(s.d, .5, 1.8), voice: 'bow', v: 1 }); }); const b = audible(order[0].m) - 12; for (let k = 0; k * 4 < prev + 1; k++) plan.push({ t: at + k * 4, s: null, m: b, dur: 4.2, voice: 'pad', v: .9 }, { t: at + k * 4, s: null, m: b + 7, dur: 4.2, voice: 'pad', v: .7 }); at += prev + 1; plan.sort((p, q) => p.t - q.t); }
      ending = at + .8;
    }
    function lead(dt) {
      choirT += dt; while (pi < plan.length && plan[pi].t <= choirT) { const p = plan[pi++]; audio.music.note(p.m, { voice: p.voice, gain: p.v, dur: p.dur, snap: p.snap || false }); if (p.s) { p.s.hit = 1; p.s.dur = p.dur; head = order.indexOf(p.s); } }
      if (choirT > ending && phase === 'choir') { phase = 'bow'; choirT = ending; for (const s of order) s.hit = Math.max(s.hit, .55); if (song.style) audio.music.stop(3); else { const m = audible(order[0].m); [0, 4, 7, 12].forEach((d, i) => say(m + d, { voice: 'pad', gain: .9, dur: 3, delay: i * .12 })); } }
      if (phase === 'bow') { for (const s of order) s.hit = Math.max(s.hit, .5 * (1 - ss(1, 3, choirT - ending))); if (choirT > ending + 2.2) { phase = 'done'; ctx.reward({ score: stars.length }); ui.result({ title: t('end', { n: stars.length }), line: t('endLine'), again: true }); } }
    }

    /* ── picture ── */
    function orb(n) { // a sphere of small lights; the rings inside it are the pitches of this breath
      const r = radius(n), N = Math.min(230, 40 + n.t * 60 | 0), sum = n.notes.reduce((s, q) => s + q.d, 0) || 1, wob = 1 + .03 * Math.sin(T * 7) * n.v; colour(n.m, col);
      dot(n.x, n.y, r * .34, col, .55 * ss(0, .5, n.t) + .1, .85, .35); dot(n.x, n.y, r * .16, col, .8, .5, .85);
      const c = Math.cos(T * .5), s = Math.sin(T * .5); let k = 0, acc = n.notes[0].d / sum;
      for (let i = 0; i < N; i++) {
        const q = (i + .5) / N, y0 = 1 - 2 * ((i * .618034) % 1), h = Math.sqrt(1 - y0 * y0), a = i * GA, X = Math.cos(a) * h, Z = Math.sin(a) * h; while (q > acc && k < n.notes.length - 1) acc += n.notes[++k].d / sum;
        const rr = r * wob * (.30 + .85 * Math.pow(q, .55)) * (1 + .05 * Math.sin(T * 3 + i)), z = X * s + Z * c; colour(n.notes[k].m, col); dot(n.x + (X * c - Z * s) * rr, n.y + y0 * rr, .0062 + .0035 * z, col, (.34 + .34 * z) * Math.min(1, n.t * 2 + .2), .32, .12 + .25 * Math.max(0, z));
      }
      colour(n.m, col); scene.light(n.x, n.y, col, .25 + .9 * ss(0, 6, n.t) + .25 * n.v, .35 + r * 1.6);
    }
    function star(s, dt, f, i) {
      s.t += dt; s.hit *= Math.exp(-dt / Math.max(.35, (s.dur || .8) * .75)); const q = clamp(s.t / s.len, 0, 1), e = q * q * (3 - 2 * q), sway = phase === 'choir' || phase === 'bow' ? .010 * Math.sin(T * .9 + s.seed) : .003 * Math.sin(T * .7 + s.seed);
      const at = u => { const x = mix(s.from[0], s.w[0], u) + s.bend * .5 * Math.sin(Math.PI * u) / f.focal, y = mix(s.from[1], s.w[1], u ** .8); return screenOf([x, y], f); }, p = at(e); p[0] += sway * e; p[1] += sway * .6 * e; s.p = p; colour(s.m, col);
      if (s.t < 0) { dot(p[0], p[1], .02 * s.size, col, .7, .6, .4); return; }
      const z = s.size, tw = .86 + .14 * Math.sin(T * 2.3 + s.seed) * e, big = mix(1.6, 1, e) * (1 + .9 * s.hit); if (e < 1) for (let j = 1; j < 14; j++) { const o = at(Math.max(0, e - j * .016)); dot(o[0], o[1], .009 * z * (1 - j / 15), col, .5 * (1 - j / 14) * (1 - e * .3), .3, .1); }
      dot(p[0], p[1], .0125 * z * big, col, (.85 + 1.0 * s.hit) * tw, .72, .55); dot(p[0], p[1], .03 * z * big, col, .11 + .34 * s.hit, .8);
      if (e > .6) { const m = 6 + (z * 5 | 0), rr = (.021 + .010 * z) * (1 + 1.1 * s.hit); for (let j = 0; j < m; j++) { const a = j / m * TAU + T * .15 + s.seed; dot(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr, .0036, col, (.38 + .6 * s.hit) * (e - .6) * 2.5, .25, .3); } }
      if (s.hit > .04) scene.light(p[0], p[1], col, .7 * s.hit, .42);
    }
    function thread() { // the melody as a fine line from star to star
      const B = scene.back; B.clear(); B.touch(); if (order.length < 2 || song.id === 'long' || (phase !== 'choir' && phase !== 'bow' && phase !== 'done')) return; const g = B.g, show = clamp((choirT - .4) / 2.2, 0, 1) * (order.length - 1); g.lineCap = g.lineJoin = 'round';
      for (const [w, a] of [[.012, .10], [.0028, .55]]) { g.lineWidth = w * B.k; g.strokeStyle = `rgba(255,224,170,${a})`; g.beginPath(); for (let i = 0; i < order.length - 1 && i < show; i++) { const p = order[i].p, q = order[i + 1].p; if (!p || !q) continue; const f = Math.min(1, show - i), x = (p[0] + q[0]) / 2, P = B.xy(p), Q = B.xy([mix(p[0], q[0], f), mix(p[1], q[1], f)]), X = B.xy([x, p[1]])[0]; g.moveTo(P[0], P[1]); if (f < 1) g.lineTo(Q[0], Q[1]); else g.bezierCurveTo(X, P[1], X, Q[1], Q[0], Q[1]); } g.stroke(); }
    }
    menu();
    return {
      update(dt) {
        dt = Math.min(dt, .1); T += dt; pn = 0; const f = ctx.frame, v = scene.view; if (!f) return;
        if (phase === 'sing') {
          clock += dt; if (first < 0 && clock > 9 && !asked) { asked = 1; ui.hint(t('finger')); } sing(dt); if (phase === 'sing') { if (first >= 0 && song.id !== 'long') ui.meter(1 - (clock - first) / SING); if (song.id === 'long') ui.score(now ? t('sec', { n: Math.floor(now.t) }) : null); if (first >= 0 && song.id !== 'long' && clock - first > SING) { if (now) fly(); if (stars.length) choir(); else first = -1; } }
        } else if (phase !== 'menu') lead(dt);
        if (phase === 'menu' || (phase === 'sing' && !now)) { // a spark that waits for your voice
          const x = v[0] / 2, y = v[1] * .47, a = .5 + .25 * Math.sin(T * 1.7); colour(58 + 6 * Math.sin(T * .4), col); dot(x, y, .017, col, a, .8, .4); for (let j = 0; j < 7; j++) { const b = j / 7 * TAU + T * .4, r = .045 + .006 * Math.sin(T * 1.7 + j); dot(x + Math.cos(b) * r, y + Math.sin(b) * r, .0042, col, a * .7, .3, .2); } scene.light(x, y, col, .15, .3);
        }
        if (now) orb(now); stars.forEach((s, i) => star(s, dt, f, i)); for (let i = motes.length - 1; i >= 0; i--) { const m = motes[i]; m.t += dt; m.x += (m.vx + .03 * Math.sin(m.t * 3 + i)) * dt; m.y += m.vy * dt; colour(m.m, col); dot(m.x, m.y, .005, col, .55 * (1 - m.t / m.l), .3); if (m.t > m.l) motes.splice(i, 1); }
        thread(); if (pn) ctx.fx.points(pts.subarray(0, pn * 8), pn, { space: 'view' });
      },
      pointer(type, p) { if (type === 'up') { finger = null; return; } if (phase === 'sing' && (type === 'down' || finger)) { if (type === 'down' && now && !now.f) fly(); finger = p; } },
      demo(time) { // a small voice sings the first line
        if (phase === 'menu') { if (time > 1.4) begin(uk ? 'shch' : 'auld'); return; } if (phase !== 'sing') { voice = null; return; }
        const d = song.demo, step = .92, q = clock - .3, i = Math.floor(q / step), breath = i % 4 === 3 && q / step - i > .55; voice = q > 0 && i < d.length && !breath ? { m: d[i] + .15 * Math.sin(time * 30), v: .7 + .2 * Math.sin(time * 5) } : null; if (i >= d.length + 1) choir();
      },
      dispose() { finger = null; ui.actions([]); ui.hint(null); ui.score(null); },
      get _state() { return { phase, stars: stars.length, clock, T }; },
    };
  },
};
