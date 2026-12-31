// stretnutie.js — "Dovidenia, 2026": your year stands next to you as a warm faded photograph, you wave, it turns into lights and brings the colour back.
// Only a few seconds of small cut-outs are kept, in memory, until the magic closes. Every sensor may be missing: then a figure of light plays the part.
import { YEAR, clipRect, cropOf, bus } from '../contract.js';
import { textPoints } from '../core/shape.js';

const PAPER = '#f4ead7', GOLD = '#f2c14e', TAU = Math.PI * 2, SERIF = 'ui-serif,"New York",Georgia,"Noto Serif",serif';
const FH = 480, FW = 340, FPS = 13, MAX = 40;                 // one cut-out ≤ 340×480 px (0.65 MB); three takes of at most 40+44+16 frames = 65 MB
const T1 = 1.6, T2 = 6.2, T3 = 10.8, T4 = 14.4;                 // goodbye: turning to light · flying around the room · the new year · settling on you
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, x) => a + (b - a) * x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const CUT = new Uint8Array(256), RIM = new Uint8Array(256); for (let i = 0; i < 256; i++) { CUT[i] = 255 * ss(.2, .62, i / 255); RIM[i] = 215 * Math.exp(-(((i / 255 - .42) / .19) ** 2)); }

/** The soft glow around a cut-out: many shifted copies (ctx.filter is missing in Safari); 10 % margin on every side. */
function halo(c) {
  const w = 56, h = Math.max(8, Math.round(w * c.height / c.width)), q = mk(w, h), a = q.getContext('2d'); a.globalCompositeOperation = 'lighter'; a.globalAlpha = .085;
  for (let i = 0; i < 16; i++) { const d = i * 2.4, e = 5.2 * Math.sqrt((i + .5) / 16); a.drawImage(c, w * .1 + Math.cos(d) * e, h * .1 + Math.sin(d) * e, w * .8, h * .8); }
  a.globalAlpha = 1; a.globalCompositeOperation = 'source-in'; a.fillStyle = '#ffb866'; a.fillRect(0, 0, w, h); return q;
}

/** A person made of warm light, feet at y = h. up 0..1 raises the hand, ph moves it. */
function puppet(g, w, h, up, ph, sway, col = ['#fff0cc', '#f4b45c', '#c4553a']) {
  const k = h, cx = w / 2 + sway * k * .012, q = g.createLinearGradient(0, h * .05, 0, h); q.addColorStop(0, col[0]); q.addColorStop(.34, col[1]); q.addColorStop(1, col[2]);
  g.save(); g.fillStyle = g.strokeStyle = q; g.lineCap = g.lineJoin = 'round';
  const X = x => cx + x * k, Y = y => y * k, line = (wd, ...p) => { g.lineWidth = wd * k; g.beginPath(); p.forEach((a, i) => (i ? g.lineTo(X(a[0]), Y(a[1])) : g.moveTo(X(a[0]), Y(a[1])))); g.stroke(); };
  line(.052, [-.035, .7], [-.042, .97]); line(.052, [.035, .7], [.045, .97]);                                                       // legs
  g.beginPath(); g.moveTo(X(-.085), Y(.265)); g.quadraticCurveTo(X(0), Y(.215), X(.085), Y(.265)); g.quadraticCurveTo(X(.075), Y(.45), X(.115), Y(.74)); g.quadraticCurveTo(X(0), Y(.765), X(-.115), Y(.74)); g.quadraticCurveTo(X(-.075), Y(.45), X(-.085), Y(.265)); g.fill(); // coat
  line(.046, [-.085, .285], [-.118, .42], [-.105, .545]);
  const a = mix(.12, 2.62 + .34 * Math.sin(ph), up), ex = mix(.118, .165, up), ey = mix(.42, .375, up); line(.046, [.085, .285], [ex, ey], [ex + Math.sin(a) * .13, ey + Math.cos(a) * .13]); // the waving arm
  g.beginPath(); g.ellipse(X(sway * .006), Y(.135), k * .052, k * .066, sway * .05, 0, TAU); g.fill(); line(.045, [0, .19], [0, .235]);
  g.fillStyle = col[0]; g.globalAlpha = .85; g.beginPath(); g.ellipse(X(0), Y(.225), k * .062, k * .022, 0, 0, TAU); g.fill();    // scarf
  g.strokeStyle = col[0]; line(.03, [-.03, .235], [-.045 - .008 * sway, .37]); g.restore();
}

export default {
  id: 'stretnutie',
  needs: { camera: 'user', motion: false, mic: false, body: 'pose', seg: false },
  strings: {
    sk: { title: 'Dovidenia, {a}', verb: 'Zamávaj', line: 'Opri telefón a odstúp na dva kroky. Vedľa teba sa postaví tvoj starý rok.', load: 'Chvíľu, svetlo sa pripravuje.', back: 'Opri telefón a odstúp na dva kroky.', see: 'Postav sa tak, aby ťa bolo vidno aspoň po pás.', left: 'Presuň sa doľava. Ukáž, aký bol tvoj rok.', wave: 'Pozri sa doprava, usmej sa a zamávaj.', again: 'Ešte raz, ruku trochu vyššie.', smile: 'Ruku dole. Už len úsmev.', right: 'A teraz sa presuň doprava.', ask: 'Zamávaj roku na rozlúčku.', small: 'Odchádza rok.', bye: 'Dovidenia, {a}.', stay: 'Zostaň, kde si', finger: 'Zamávaj prstom po obrazovke.', btn: 'Zamávať', nobody: 'Postavu teraz nevidno. Zastúpi ju svetlo.', endWave: 'Rok odišiel. Svetlo ostáva.', endHug: 'To dobré z neho zostáva v tebe.', endFade: 'Rok potichu odišiel. Svetlo ostáva.' },
    en: { title: 'Goodbye, {a}', verb: 'Wave', line: 'Lean your phone on something and take two steps back. Your old year will stand next to you.', load: 'One moment, the light is getting ready.', back: 'Lean the phone on something and take two steps back.', see: 'Stand so that you are visible at least from the waist up.', left: 'Move to the left. Show what your year was like.', wave: 'Look to the right, smile and wave.', again: 'Once more, hand a little higher.', smile: 'Hand down. Just a smile now.', right: 'Now move to the right.', ask: 'Wave your year goodbye.', small: 'A year is leaving.', bye: 'Goodbye, {a}.', stay: 'Stay where you are', finger: 'Wave with a finger on the screen.', btn: 'Wave', nobody: 'We can’t see you right now. A figure of light will stand in.', endWave: 'The year has gone. The light stays.', endHug: 'The good part of it stays with you.', endFade: 'The year left quietly. The light stays.' },
    es: { title: 'Adiós, {a}', verb: 'Despídete', line: 'Apoya el móvil y da dos pasos atrás. Tu año viejo se pondrá a tu lado.', load: 'Un momento, la luz se está preparando.', back: 'Apoya el móvil y da dos pasos atrás.', see: 'Colócate de modo que se te vea al menos de cintura para arriba.', left: 'Muévete a la izquierda. Enseña cómo fue tu año.', wave: 'Mira a la derecha, sonríe y saluda con la mano.', again: 'Otra vez, con la mano un poco más alta.', smile: 'Baja la mano. Ahora solo una sonrisa.', right: 'Y ahora muévete a la derecha.', ask: 'Dile adiós al año con la mano.', small: 'Se va un año.', bye: 'Adiós, {a}.', stay: 'Quédate donde estás', finger: 'Saluda con el dedo en la pantalla.', btn: 'Saludar', nobody: 'Ahora no se te ve. Una figura de luz ocupará tu lugar.', endWave: 'El año se ha ido. La luz se queda.', endHug: 'Lo bueno de él se queda contigo.', endFade: 'El año se ha ido en silencio. La luz se queda.' },
    uk: { title: 'До побачення, {a}', verb: 'Помахайте', line: 'Обіпріть телефон і відійдіть на два кроки. Поруч із вами стане ваш старий рік.', load: 'Хвилинку, світло готується.', back: 'Обіпріть телефон і відійдіть на два кроки.', see: 'Станьте так, щоб вас було видно принаймні до пояса.', left: 'Перейдіть ліворуч. Покажіть, яким був ваш рік.', wave: 'Подивіться праворуч, усміхніться й помахайте.', again: 'Ще раз, руку трохи вище.', smile: 'Опустіть руку. Тепер лише усмішка.', right: 'А тепер перейдіть праворуч.', ask: 'Помахайте року на прощання.', small: 'Минає рік.', bye: 'До побачення, {a}.', stay: 'Залишитися на місці', finger: 'Помахайте пальцем на екрані.', btn: 'Помахати', nobody: 'Зараз вас не видно. Замість вас буде постать зі світла.', endWave: 'Рік минув. Світло залишається.', endHug: 'Усе добре з нього залишається з вами.', endFade: 'Рік тихо минув. Світло залишається.' },
  },
  icon(g, s, t) { // two of you: the golden one waves and slowly turns to light
    const f = (t % 5) / 5, go = ss(.55, .85, f), k = s * .86; g.save(); g.translate(0, s * .08);
    g.save(); g.translate(s * .36, 0); puppet(g, s * .8, k, .9 * ss(.1, .2, f) * (1 - ss(.9, 1, f)), t * 9, 0, ['#f4ead7', '#d9cbb2', '#8c8fa8']); g.restore();
    g.save(); g.globalAlpha = 1; g.translate(-s * .16, 0); if (go < 1) { g.beginPath(); g.rect(0, -s * .1, s, k * (1 - go) + s * .1); g.clip(); puppet(g, s * .8, k, ss(.02, .12, f), t * 9, 0); } g.restore();
    g.fillStyle = GOLD; for (let i = 0; i < 16; i++) { const u = (i * .618) % 1, r = clamp(go * 1.7 - (1 - u) * .7, 0, 1); if (r <= 0 || r >= 1) continue; g.globalAlpha = 1 - r; g.beginPath(); g.arc(s * (.13 + .24 * ((i * .37) % 1)) + Math.sin(i + t * 2) * s * .04, s * .08 + k * u - r * s * .28, s * .014, 0, 7); g.fill(); }
    g.restore();
  },

  mount(ctx) {
    const { ui, scene, audio } = ctx, V = { a: YEAR - 1, b: YEAR }, T = k => ctx.t(k, V), R = ctx.rng(ctx.seed), tier = ctx.tier ?? 1;
    let st = '', t = 0, dead = false, live = false, clock = 0, stay = false, retried = false, ups = 0, still = 0, seenAt = -9, warned = false, sat = 1, satT = 1, expo = 1, expoT = 1, ownClip = false, waveBack = 0;
    const takes = { A: [], B: [], C: [] }; let fig = null;    // fig: where the figure stands {dx, s, ax, ay, x, y, w, h}
    const camOn = () => { const e = scene.source && scene.source.el; return !!e && (e.videoWidth ? e.readyState >= 2 : e.width > 1); };

    /* ───── what the phone sees: real senses, or the actor of the demo ───── */
    let actor = null, lastSeq = -1, me = null, sw = .2; const ME = { cx: .5, sy: 1, head: 1.2, raised: false, down: true, w: [null, null] };
    const seen = () => (actor ? actor.sense : ctx.body.latest());
    const zig = () => ({ x: 0, dir: 0, turns: [], n: 0 }), Z = [zig(), zig()], finger = zig();
    /** Counts turns of a swinging hand: a turn = it went back by more than `amp` from its last extreme. */
    function swing(z, x, amp) {
      if (!z.n++) { z.x = x; z.dir = 0; return 0; } const d = x - z.x; if (!z.dir) { if (Math.abs(d) > amp) { z.dir = Math.sign(d); z.x = x; } } else if (d * z.dir > 0) z.x = x; else if (Math.abs(d) > amp) { z.dir = -z.dir; z.x = x; z.turns.push(clock); }
      while (z.turns.length && clock - z.turns[0] > 1.6) z.turns.shift(); return z.turns.length;
    }
    const calmHands = () => { for (const z of [...Z, finger]) { z.n = 0; z.turns.length = 0; } };
    let turns = 0;
    /** true when there is a new look at the person */
    function look() {
      const L = seen(), m = L && L.mask, seq = m ? m.seq : L ? L.t : -1; if (seq === lastSeq || !L) return false; lastSeq = seq;
      const p = L.pose && L.pose[0] && L.pose[0].p; if (!p) { if (clock - seenAt > 1.2) me = null; return false; }
      const g = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], a = g(11), b = g(12), d = Math.hypot(a[0] - b[0], a[1] - b[1]); sw = clamp(Math.max(d, sw * .996), .05, .7); seenAt = clock; me = ME;
      me.cx = (a[0] + b[0]) / 2; me.sy = (a[1] + b[1]) / 2; me.head = g(0)[1] + sw * .55; me.raised = false; me.down = true; turns = 0;
      for (let i = 0; i < 2; i++) { const w = g(15 + i), e = g(13 + i), ok = w[2] > .4; if (ok && w[1] > me.sy - sw * .45) me.down = false; if (ok && w[1] > me.sy - sw * .1 && w[1] > e[1]) me.raised = true; if (ok && w[1] > e[1] && w[1] > me.sy - sw * .6) turns = Math.max(turns, swing(Z[i], w[0] - me.cx, sw * .25)); else { Z[i].n = 0; Z[i].turns.length = 0; } }
      return true;
    }
    const at = (m, x, y) => { const v = scene.view, i = x / v[0] * m.w | 0, j = (1 - y / v[1]) * m.h | 0; return i < 0 || j < 0 || i >= m.w || j >= m.h ? 0 : m.data[j * m.w + i] / 255; };

    /* ───── recording small cut-outs ───── */
    let mc = null, rc = null, mi = null, ri = null, probe = null;
    function alphaOf(m) { // mask -> two small canvases: the soft cut and the thin rim of light
      if (!mc || mc.width !== m.w || mc.height !== m.h) { mc = mk(m.w, m.h); rc = mk(m.w, m.h); mi = new ImageData(m.w, m.h); ri = new ImageData(m.w, m.h); const d = ri.data; for (let i = 0; i < d.length; i += 4) { d[i] = 255; d[i + 1] = 214; d[i + 2] = 150; } }
      const a = mi.data, b = ri.data, s = m.data; for (let i = 0, j = 3; i < s.length; i++, j += 4) { a[j] = CUT[s[i]]; b[j] = RIM[s[i]]; } mc.getContext('2d').putImageData(mi, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0);
    }
    function boxOf(m) { let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let y = 0; y < m.h; y += 2) for (let x = 0, o = y * m.w; x < m.w; x += 2) if (m.data[o + x] > 110) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 - x0 < m.w * .05 || y1 - y0 < m.h * .08) return null; const v = scene.view, u = v[0] / m.w, p = .035, X = Math.max(0, x0 * u - p), Y = Math.max(0, v[1] - (y1 + 2) * u - p); return { x: X, y: y1 > m.h - 5 ? 0 : Y, w: Math.min(v[0], (x1 + 2) * u + p) - X, h: Math.min(v[1], v[1] - y0 * u + p) - (y1 > m.h - 5 ? 0 : Y) }; }
    function camera(g, r, w, h) { // the part r (view units) of the live picture, as it is on the screen
      const e = scene.source.el, f = ctx.frame, v = scene.view, c = cropOf(f.fit, e.videoWidth || e.width, e.videoHeight || e.height), m = !!scene.source.mirror; g.save(); if (m) { g.translate(w, 0); g.scale(-1, 1); }
      g.drawImage(e, c.sx + (m ? 1 - (r.x + r.w) / v[0] : r.x / v[0]) * c.sw, c.sy + (1 - (r.y + r.h) / v[1]) * c.sh, r.w / v[0] * c.sw, r.h / v[1] * c.sh, 0, 0, w, h); g.restore();
    }
    /** mean colour of the room around the figure, without the living person; null = cannot tell */
    function room(r, m) {
      try {
        probe = probe || mk(12, 16).getContext('2d', { willReadFrequently: true }); camera(probe, r, 12, 16); const d = probe.getImageData(0, 0, 12, 16).data, o = [0, 0, 0]; let n = 0;
        for (let i = 0; i < 192; i++) { const w = 1 - (m ? at(m, r.x + (i % 12 + .5) / 12 * r.w, r.y + r.h - ((i / 12 | 0) + .5) / 16 * r.h) : 0); n += w; for (let k = 0; k < 3; k++) o[k] += d[i * 4 + k] * w; } return n < 14 ? null : o.map(x => x / n + 4);
      } catch (e) { return null; }
    }
    function bake(r, draw, m) { // picture -> warm faded photograph, cut out, with a rim; colour work first, the cut last
      const s = Math.min(FH / r.h, FW / r.w), c = mk(r.w * s, r.h * s), g = c.getContext('2d'), w = c.width, h = c.height; draw(g, w, h);
      g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.30)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,226,184,.62)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(92,58,34,.52)'; g.fillRect(0, 0, w, h);
      const v = scene.view, k = m.w / v[0], sx = r.x * k, sy = (v[1] - r.y - r.h) * m.h / v[1], sW = r.w * k, sH = r.h * m.h / v[1]; g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, sx, sy, sW, sH, 0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .62; g.drawImage(rc, sx, sy, sW, sH, 0, 0, w, h);
      return { c, glow: halo(c), x: r.x, y: r.y, w: r.w, h: r.h };
    }
    let lastShot = -9, light0 = null;
    function grab(list, max = MAX) {
      const m = seen().mask; if (!m || list.length >= max || clock - lastShot < 1 / FPS - .01) return; const r = boxOf(m); if (!r) return; lastShot = clock; alphaOf(m);
      try { list.push(bake(r, (g, w, h) => camera(g, r, w, h), m)); if (list === takes.B && !light0) light0 = room(r, m); } catch (e) { console.info('cut', e.message); }
    }
    const free = l => { for (const f of l) f.c.width = f.glow.width = 0; l.length = 0; };
    function drawn() { // no camera: the same three takes, drawn
      const v = scene.view, c = clipRect(v), h = c.h * .55, w = h * .62, r = { x: v[0] / 2 - w / 2, y: c.y + c.h * .215, w, h }, k = 128 / v[0], M = mk(128, 128 * v[1] / v[0]), mg = M.getContext('2d', { willReadFrequently: true });
      const shot = (l, up, ph, sway) => { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, M.width, M.height); mg.translate(r.x * k, (v[1] - r.y - r.h) * k); puppet(mg, r.w * k, r.h * k, up, ph, sway); const d = mg.getImageData(0, 0, M.width, M.height).data, m = { w: M.width, h: M.height, data: new Uint8Array(M.width * M.height) }; for (let i = 0; i < m.data.length; i++) m.data[i] = d[i * 4 + 3]; alphaOf(m);
        const s = Math.min(FH / r.h, FW / r.w), f = { c: mk(r.w * s, r.h * s), glow: null, ...r }; puppet(f.c.getContext('2d'), f.c.width, f.c.height, up, ph, sway); f.glow = halo(f.c); l.push(f); };
      for (let i = 0; i < 14; i++) shot(takes.A, 0, 0, Math.sin(i / 13 * Math.PI) * 1.6 - .8); for (let i = 0; i < 34; i++) shot(takes.B, ss(0, 6, i) * (1 - ss(28, 33, i)), i * .72, 0); for (let i = 0; i < 6; i++) shot(takes.C, 0, 0, i * .05);
    }

    /* ───── the figure ───── */
    let play = null, prev = null, cross = 1, alpha = 0, sweep = 1, up = true, gain = [1, 1, 1], gainT = [1, 1, 1], probeAt = 0, dirtyBack = false, glowUp = 0;
    const start = k => { if (!takes[k].length) k = takes.A.length ? 'A' : 'B'; prev = play && frameOf(play); cross = 0; play = { k, t: 0 }; };
    function frameOf(p) { const l = takes[p.k], n = l.length; if (!n) return null; if (p.k === 'B') return l[Math.min(n - 1, p.t * FPS | 0)]; const q = Math.max(1, 2 * n - 2), i = Math.floor(p.t * (p.k === 'C' ? 5 : FPS)) % q; return l[i < n ? i : q - i]; }
    const over = () => !play || play.k !== 'B' || play.t * FPS >= takes.B.length;
    const FX = x => fig.ax + (x - fig.ax) * fig.s + fig.dx, FY = y => fig.ay + (y - fig.ay) * fig.s;
    function place() { // where the year stands: exactly where you stood, or beside you
      const l = takes.C.length ? takes.C : takes.B.length ? takes.B : takes.A, f = l[l.length >> 1], v = scene.view, c = clipRect(v); fig = { dx: 0, s: 1, ax: f.x + f.w / 2, ay: f.y, x: f.x + f.w / 2, y: f.y + f.h * .55, w: f.w, h: f.h };
      if (stay && live) { const x = me ? me.cx : fig.ax, left = x > c.x + c.w / 2 - .02, s = .92, w = f.w * s, to = clamp(x + (left ? -1 : 1) * Math.max(w * .82, c.w * .34), c.x + c.w * .2, c.x + c.w * .8); fig.s = s; fig.dx = to - fig.ax; fig.x = to; fig.w = w; fig.h *= s; fig.y = f.y + fig.h * .55; }
      gain = [1, 1, 1]; gainT = [1, 1, 1];
    }
    function match(m) { // the light in the room changes (automatic exposure): the photograph follows it
      if (!live || !light0 || !fig || clock < probeAt) return; probeAt = clock + .5; const v = scene.view, x = clamp(fig.x - fig.w / 2, 0, v[0] - .1), n = room({ x, y: fig.ay, w: Math.min(fig.w, v[0] - x), h: Math.min(fig.h, v[1] - fig.ay) }, m); if (n) gainT = n.map((q, i) => clamp(q / light0[i], .6, 1.45));
    }
    function figure(dt) {
      const l = scene.back, g = l.g, f = play && frameOf(play); if (!fig || !f || alpha < .004) { if (dirtyBack) { l.clear(); dirtyBack = false; } return; }
      l.clear(); dirtyBack = true; cross = Math.min(1, cross + dt / .35); const breath = 1 + .0035 * Math.sin(clock * 1.7);
      const put = (im, q, a, m = 0) => { if (a < .004) return; const w = q.w * fig.s * l.k, h = q.h * fig.s * l.k * breath, X = FX(q.x + q.w / 2) * l.k, B = l.H - FY(q.y) * l.k; g.globalAlpha = Math.min(1, a); g.drawImage(im, X - w * (.5 + m), B - h * (1 + m), w * (1 + 2 * m), h * (1 + 2 * m)); };
      g.imageSmoothingQuality = 'high'; put(f.glow, f, alpha * ((live ? .34 : .7) + .05 * Math.sin(clock * 1.3) + glowUp * .4), .125); if (prev && cross < 1) put(prev.c, prev, alpha * (1 - cross ** 3)); put(f.c, f, alpha * (prev ? Math.min(1, cross * 1.4) : 1));
      const L = (gain[0] * .3 + gain[1] * .59 + gain[2] * .11), top = Math.max(...gain); if (L > 1.02) { g.globalCompositeOperation = 'lighter'; put(f.c, f, alpha * Math.min(.4, (L - 1) * .8)); }
      g.globalCompositeOperation = 'source-atop'; if (L < .98) { g.globalAlpha = (1 - L) * .9; g.fillStyle = '#0a0708'; g.fillRect(0, 0, l.W, l.H); } const dev = (top - Math.min(...gain)) / top; if (dev > .04) { g.globalAlpha = Math.min(.22, dev * .7); g.fillStyle = `rgb(${gain.map(q => 255 * q / top | 0)})`; g.fillRect(0, 0, l.W, l.H); }
      if (glowUp > .01) { g.globalAlpha = glowUp * .75; g.fillStyle = '#ffdf9e'; g.fillRect(0, 0, l.W, l.H); }
      if (sweep < 1) { // feet first, the face last
        const y0 = l.H - fig.ay * l.k, H = fig.h * l.k * 1.12, y = y0 - H * mix(-.1, 1.1, sweep), b = H * .12; g.globalAlpha = 1; let q = g.createLinearGradient(0, y - b, 0, y + b); const c = 'rgba(255,214,140,'; q.addColorStop(0, c + '0)'); q.addColorStop(.5, c + '.9)'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(0, y - b, l.W, b * 2);
        g.globalCompositeOperation = 'destination-in'; q = g.createLinearGradient(0, y - b, 0, y + b); q.addColorStop(up ? 1 : 0, '#000'); q.addColorStop(up ? 0 : 1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, l.W, l.H);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; l.touch();
    }

    /* ───── thousands of lights in the colours of your clothes ───── */
    const N = [1300, 1900, 2600][tier] || 1900, F = () => new Float32Array(N), Q = { hx: F(), hy: F(), x: F(), y: F(), vx: F(), vy: F(), r: F(), g: F(), b: F(), a: F(), tx: F(), ty: F(), u: F(), v: F(), w: F(), pal: new Uint8Array(N) }, buf = new Float32Array(N * 8);
    let mode = null, mt = 0, glows = [], avg = [1, .7, .35];
    function harvest() { // places and colours from the photograph itself
      const f = play && frameOf(play); if (!f || !fig) return; const w = 90, h = Math.max(8, Math.round(w * f.h / f.w)), c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(f.c, 0, 0, w, h); let d; try { d = g.getImageData(0, 0, w, h).data; } catch (e) { return; }
      const ok = []; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 150) ok.push(i); if (!ok.length) return; const s = [0, 0, 0];
      for (let i = 0; i < N; i++) {
        const j = ok[R() * ok.length | 0], px = f.x + ((j % w) + R()) / w * f.w, py = f.y + f.h - ((j / w | 0) + R()) / h * f.h; Q.hx[i] = FX(px); Q.hy[i] = FY(py); Q.u[i] = R(); Q.v[i] = R(); Q.w[i] = R();
        let q = [0, 1, 2].map(k => d[j * 4 + k] / 255); const m = Math.max(...q), n = Math.min(...q), y = (m + n) / 2; q = q.map(z => Math.max(0, y + (z - y) * 2)); const M = Math.max(...q, .02), dark = 1 - ss(.16, .42, m), W = [1, .66, .30]; q = q.map((z, k) => mix(Math.pow(z / M, 1.8), W[k], .16 + .6 * dark)); Q.r[i] = q[0]; Q.g[i] = q[1]; Q.b[i] = q[2]; for (let k = 0; k < 3; k++) s[k] += q[k];
      }
      const M = Math.max(...s); avg = s.map(z => z / M); const pal = Array.from({ length: 10 }, (_, k) => { const i = (k * 997 + 13) % N; return [Q.r[i], Q.g[i], Q.b[i]]; });
      for (let i = 0; i < N; i++) { let b = 9; for (let k = 0; k < 10; k++) { const e = (pal[k][0] - Q.r[i]) ** 2 + (pal[k][1] - Q.g[i]) ** 2 + (pal[k][2] - Q.b[i]) ** 2; if (e < b) { b = e; Q.pal[i] = k; } } }
      glows = pal.map(q => { const o = mk(32, 32), a = o.getContext('2d'), z = q.map(e => Math.round(255 * Math.pow(e, .45))), e = a.createRadialGradient(16, 16, 0, 16, 16, 16); e.addColorStop(0, '#fffaf0'); e.addColorStop(.16, `rgba(${z},.95)`); e.addColorStop(.42, `rgba(${z},.25)`); e.addColorStop(1, `rgba(${z},0)`); a.fillStyle = e; a.fillRect(0, 0, 32, 32); return o; });
    }
    function lights(m) { mode = m; mt = 0; const v = scene.view; if (m === 'in') for (let i = 0; i < N; i++) { const a = Q.u[i] * TAU, r = .25 + .6 * Q.v[i]; Q.x[i] = Q.hx[i] + Math.cos(a) * r * .7; Q.y[i] = clamp(Q.hy[i] + Math.sin(a) * r, .02, v[1]); Q.vx[i] = -Math.sin(a) * .3; Q.vy[i] = Math.cos(a) * .3; Q.a[i] = 0; } else if (m === 'bye' || m === 'hug' || m === 'fade') for (let i = 0; i < N; i++) { Q.x[i] = Q.hx[i]; Q.y[i] = Q.hy[i]; Q.vx[i] = Q.vy[i] = Q.a[i] = 0; } }
    let yearSet = false, bodySet = false, body0 = .5;
    function aimYear() { // the numerals stand above the heads when there is room
      const v = scene.view, c = clipRect(v), P = textPoints(String(YEAR), Math.min(N, 1100), { box: [.8, .4], seed: 7 }).pts, n = P.length >> 1; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P[i * 2]); x1 = Math.max(x1, P[i * 2]); y0 = Math.min(y0, P[i * 2 + 1]); y1 = Math.max(y1, P[i * 2 + 1]); }
      const k = .8 * c.w / Math.max(.01, x1 - x0), H = (y1 - y0) * k, head = Math.max(me && live ? me.head : 0, fig ? fig.ay + fig.h * .97 : 0), Y = clamp(head + .05 + H / 2, c.y + c.h * .52, c.y + c.h * .90 - H / 2), X = c.x + c.w / 2;
      for (let i = 0; i < N; i++) { const j = n ? (i * 7919) % n : 0, z = i < n ? .002 : .011; Q.tx[i] = n ? X + (P[j * 2] - (x0 + x1) / 2) * k + (Q.v[i] - .5) * z : X; Q.ty[i] = n ? Y + (P[j * 2 + 1] - (y0 + y1) / 2) * k + (Q.w[i] - .5) * z : Y; } yearSet = true;
    }
    function aimBody() { // places on the living person
      const v = scene.view, m = seen() && seen().mask, L = []; body0 = me ? me.cx : v[0] / 2; if (m && live) for (let i = 0; i < 9000 && L.length < 1400; i += 1) { const x = R() * v[0], y = R() * v[1]; if (at(m, x, y) > .7) L.push(x, y); }
      const c = clipRect(v); for (let i = live ? 0 : 1100; i < N; i++) { const j = L.length ? (R() * (L.length >> 1) | 0) * 2 : 0; Q.tx[i] = L.length ? L[j] : c.x + c.w * (.1 + .8 * R()); Q.ty[i] = L.length ? L[j + 1] : c.y - .1 + .35 * R(); } bodySet = true;
    }
    const sprites = [];
    function swarm(dt, m) {
      sprites.length = 0; if (!mode) return; mt += dt; const v = scene.view, c = clipRect(v), cx = c.x + c.w / 2, cy = c.y + c.h * .52, Rx = c.w * .47, Ry = c.h * .24, k0 = 1 - Math.exp(-dt * 9), shift = me && bodySet ? me.cx - body0 : 0; let n = 0, alive = 0; const T = mt;
      if (mode === 'bye' && T > T2 - .1 && !yearSet) aimYear(); if ((mode === 'bye' && T > T3 || mode === 'hug') && !bodySet) aimBody();
      for (let i = 0; i < N; i++) {
        const u = Q.u[i], w = Q.w[i], z = Q.v[i], hf = clamp((Q.hy[i] - fig.ay) / (fig.h || 1), 0, 1); let tx = Q.hx[i], ty = Q.hy[i], k = 14, d = 6, a = 0, sz = .0046 + .0042 * z * z, front = true;
        if (mode === 'in') { const s = hf * .9 + u * .3; if (T < s) { k = .6; d = .8; } else { k = 22; d = 7.5; } a = ss(0, .5, T - u * .3) * (1 - ss(s + 1.0, s + 1.7, T)) * .8; front = false; if (!live && T > s) { a = Math.max(a, (.42 + .4 * Math.sin(T * (1.2 + z * 2) + w * 40)) * (Q.hx[i] - fig.x > fig.h * .088 ? 0 : 1)); tx += Math.sin(T * .8 + u * 30) * .004; ty += Math.cos(T * .7 + w * 30) * .004; } }
        else if (mode === 'bye') {
          const s = hf * 1.05 + u * .22; a = ss(s - .1, s + .25, T);
          if (T < s + .3) { k = 40; d = 9; tx += Math.sin(T * 9 + u * 40) * .002; }
          else if (T < T2 + u * .5) { // around the room, half of the way behind you
            const q = u * TAU + (T - s) * (.95 + .55 * z), dp = -Math.sin(q); tx = cx + Math.cos(q) * Rx * (.55 + .5 * w); ty = cy + (z - .5) * Ry * 2.1 - dp * Ry * .30 + Math.sin(T * 1.1 + w * 9) * .03; k = 4.2; d = 2.7; front = dp > 0; sz *= 1 + .45 * dp; a *= .72 + .3 * dp; }
          else if (T < T3 + u * .5) { tx = Q.tx[i]; ty = Q.ty[i]; k = 17; d = 7; sz = .0062; a = i < 1100 ? 1.25 + .25 * Math.sin(T * 5 + u * 60) : .32; }
          else if (!live && i < 1100) { tx = Q.tx[i]; ty = Q.ty[i]; k = 17; d = 7; sz = .0062; a = 1.15 + .3 * Math.sin(T * 5 + u * 60); } // nobody to settle on: the new year stays in the sky
          else { const mine = i % 5 < 3, e = T - T3 - u * .5; if (mine) { tx = Q.tx[i] + shift; ty = Q.ty[i]; k = 5; d = 4; a = 1 - ss(1.5, 3.0, e); } else { tx = Q.x[i] + Math.sin(T + u * 9) * .05; ty = Q.y[i] + .14; k = 3; d = 3; a = 1 - ss(.2, 1.9, e); } }
          if (T > T3 && !bodySet) a = 0;
        } else if (mode === 'hug') { const s = u * 1.2 + hf * .4; a = ss(s - .5, s, T) * (1 - ss(s + 1.7, s + 3, T)); if (T > s) { tx = Q.tx[i] + shift; ty = Q.ty[i]; k = 7; d = 4; } }
        else { const s = hf * 1.2 + u * .5, e = T - s; a = ss(-.1, .4, e) * (1 - ss(1.2, 3.2, e)); if (e > 0) { tx += Math.sin(e * 1.4 + u * 20) * .06; ty += .16 * e; k = 6; d = 4; } }
        const f = Math.exp(-d * dt); Q.vx[i] = (Q.vx[i] + (tx - Q.x[i]) * k * dt) * f; Q.vy[i] = (Q.vy[i] + (ty - Q.y[i]) * k * dt) * f; Q.x[i] += Q.vx[i] * dt; Q.y[i] += Q.vy[i] * dt; Q.a[i] += (a - Q.a[i]) * k0; a = Q.a[i]; if (a < .012) continue; alive++;
        if (front && m) { const o = ss(.3, .7, at(m, Q.x[i], Q.y[i])); if (o > .1 && sprites.length < 2700) sprites.push(i, sz, a * o); }
        const j = n * 8, e = a * .8; buf[j] = Q.x[i]; buf[j + 1] = Q.y[i]; buf[j + 2] = sz; buf[j + 3] = Q.r[i]; buf[j + 4] = Q.g[i]; buf[j + 5] = Q.b[i]; buf[j + 6] = e; buf[j + 7] = .7; n++;
      }
      if (n) ctx.fx.points(buf, n, { space: 'view', additive: true }); if (!alive && T > 3) mode = null;
      const lit = n / N; if (mode === 'bye') { if (!live && T > T3) scene.light(cx, Q.ty[0], avg, .5, .5); else if (T < T2) scene.light(cx + Math.cos(T * 1.2) * Rx * .5, cy, avg, .55 * lit, .6); else if (T < T3 + .5) scene.light(cx, Q.ty[0] || cy, avg, .6 * lit, .55); }
    }

    /* ───── words that belong to the clip ───── */
    const cap = { big: '', small: '', a: 0, on: false }; let dirtyFront = false;
    const words = (big, small = '') => { cap.big = big; cap.small = small; cap.on = true; cap.a = 0; };
    function front(dt) {
      cap.a = clamp(cap.a + (cap.on ? dt / .9 : -dt / .7), 0, 1); const l = scene.front, g = l.g; if (cap.a < .01 && !sprites.length) { if (dirtyFront) { l.clear(); dirtyFront = false; } return; } l.clear(); dirtyFront = true;
      if (sprites.length) { g.globalCompositeOperation = 'lighter'; for (let j = 0; j < sprites.length; j += 3) { const i = sprites[j], s = sprites[j + 1] * l.k * 4.2; g.globalAlpha = Math.min(1, sprites[j + 2]); g.drawImage(glows[Q.pal[i]], Q.x[i] * l.k - s / 2, l.H - Q.y[i] * l.k - s / 2, s, s); } g.globalCompositeOperation = 'source-over'; }
      if (cap.a > .01) {
        const c = clipRect(scene.view), K = c.w * l.k, X = (c.x + c.w / 2) * l.k, a = ss(0, 1, cap.a), y0 = l.H - (c.y + c.h * .30) * l.k; g.globalAlpha = a; const q = g.createLinearGradient(0, y0 - K * .30, 0, y0 + K * .30); q.addColorStop(0, 'rgba(7,10,20,0)'); q.addColorStop(.5, 'rgba(7,10,20,.46)'); q.addColorStop(1, 'rgba(7,10,20,0)'); g.fillStyle = q; g.fillRect(0, y0 - K * .30, l.W, K * .60);
        const size = K * .092; g.font = `500 ${size}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const L = ['']; for (const w of cap.big.split(' ')) { const s = L[L.length - 1]; if (s && g.measureText(s + ' ' + w).width > K * .82) L.push(w); else L[L.length - 1] = s ? s + ' ' + w : w; }
        let y = y0 - (L.length - 1) * size * .57 + size * .1 + (1 - a) * size * .25; g.lineJoin = 'round'; for (const s of L) { g.strokeStyle = 'rgba(7,10,20,.35)'; g.lineWidth = size * .16; g.strokeText(s, X, y); g.fillStyle = PAPER; g.fillText(s, X, y); y += size * 1.14; }
        if (cap.small) { g.font = `400 ${size * .52}px ${SERIF}`; g.fillStyle = GOLD; g.fillText(cap.small, X, y - size * .2); }
      }
      g.globalAlpha = 1; l.touch();
    }

    /* ───── the story ───── */
    const say = k => { ui.say(k ? T(k) : '', { ms: 1e7 }); if (k) audio.chime(587, { gain: .35 }); };
    const done = new Set(), once = (k, f) => { if (!done.has(k)) { done.add(k); f(); } };
    function go(s) { st = s; t = 0; still = 0; if (ENTER[s]) ENTER[s](); }
    const stayButton = () => ui.actions([{ id: 'stay', label: T('stay'), primary: false, on: () => { if (st === 'left' || st === 'wait') { stay = true; ui.actions([]); if (me) go('recA'); } else if (st === 'go') { stay = true; go('meet'); } } }]);
    const ENTER = {
      wait() { ui.hint(T('back')); ui.say(T('load'), { ms: 1e7 }); stayButton(); },
      left() { ui.hint(null); say('left'); stayButton(); },
      recA() { ui.actions([]); ui.hint(null); say('left'); }, recB() { say(retried ? 'again' : 'wave'); ups = 0; }, recC() { say('smile'); },
      go() { say('right'); stayButton(); record(); },
      meet() { ui.actions([]); ui.say(''); ui.hint(null); if (!live) drawn(); else record(); place(); play = null; start('A'); alpha = live ? 1 : .72; sweep = 0; up = true; harvest(); lights('in'); satT = .74; expoT = .86; audio.whoosh({ sec: 2.6, gain: .3 }); [0, 4, 7, 11, 14].forEach((n, i) => audio.chime(392 * 2 ** (n / 12), { delay: .3 + i * .34, gain: .3 })); },
      ask() { start('C'); words(T('ask'), T('small')); calmHands(); if (!live) { ui.hint(T('finger')); ui.actions([{ id: 'wave', label: T('btn'), primary: true, on: () => { if (st === 'ask') go('bye'); } }]); } base = null; },
      bye() { quiet(); harvest(); sweep = 1; up = false; lights('bye'); audio.whoosh({ sec: 3, gain: .32 }); },
      hug() { quiet(); harvest(); lights('hug'); audio.whoosh({ sec: 3, gain: .25 }); [0, 4, 7, 12].forEach((n, i) => audio.chime(330 * 2 ** (n / 12), { delay: i * .3, gain: .4 })); },
      fade() { quiet(); harvest(); sweep = 1; up = false; lights('fade'); audio.whoosh({ sec: 3, gain: .2 }); },
    };
    function quiet() { cap.on = false; ui.hint(null); ui.actions([]); }
    function record() { const c = ctx.clip; if (ownClip || (actor && !/[?&]clip=1/.test(location.search)) || !c || c.state !== 'idle' || c.supported === false) return; ownClip = true; Promise.resolve().then(() => c.start()).then(() => { if (dead) c.cancel(); }).catch(() => {}); } // nobody can reach the button from two metres
    function end(how) { st = 'end'; ctx.reward({ seed: ctx.seed, score: 1 }); ui.result({ title: T('bye'), line: T(how), again: true }); }
    let base = null, armed = 0, hugT = 0;
    function overlap(m) { let n = 0, o = 0; const f = frameOf(play); if (!f) return 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) { n++; if (at(m, FX(f.x + f.w * (.3 + .4 * i / 5)), FY(f.y + f.h * (.1 + .75 * j / 11))) > .5) o++; } return o / n; }

    function step(fresh, m) {
      const c = clipRect(scene.view), rel = me ? (me.cx - c.x) / c.w : .5;
      if (st === 'wait') { if (!live) { if (t > .6) go('meet'); return; } if (me && fresh) { still++; if (still > 5 && t > 1.2) { if (stay) go('recA'); else go('left'); } } else if (!me && t > 7 && ctx.body.ready && ctx.body.ready('pose')) once('see', () => { ui.say(''); ui.hint(T('see')); }); if (t > 50) alone(); }
      else if (st === 'left') { if (fresh) { still = rel < .42 ? still + 1 : 0; ui.hint(sw > .42 * c.w ? T('back') : null); } if (t > 1.6 && still > 6) go('recA'); else if (t > 14 && me) { stay = true; go('recA'); } else if (t > 40) alone(); }
      else if (st === 'recA') { if (fresh) grab(takes.A); if (t > 3 && takes.A.length > 9 || t > 9) go('recB'); }
      else if (st === 'recB') { if (t > .8 && fresh) { grab(takes.B, 44); if (me.raised) ups++; } if (t > 4.1 && takes.B.length > 9 || t > 10) { if (ups < 3 && !retried) { retried = true; free(takes.B); light0 = null; go('recB'); } else go('recC'); } }
      else if (st === 'recC') { if (fresh && (me.down || t > 2.2) && t > .8) grab(takes.C, 16); if (takes.C.length > 9 || t > 5) { if (!takes.A.length && !takes.B.length) alone(); else go(stay ? 'meet' : 'go'); } }
      else if (st === 'go') { if (fresh) still = rel > .54 ? still + 1 : 0; if (still > 3) go('meet'); else if (t > 13) { stay = true; go('meet'); } }
      else if (st === 'meet') {
        sweep = ss(.5, 2.1, t); if (sweep >= 1) sweep = 1;
        if (play.k === 'A' && t > 3 && (!live || stay || rel > .56 || t > 7)) { start('B'); waveBack = 1; calmHands(); }
        else if (play.k === 'B' && over()) { if (live && turns >= 2 && waveBack < 3) { waveBack++; start('B'); calmHands(); } else if (play.t * FPS > takes.B.length + 5) go('ask'); }
      }
      else if (st === 'ask') {
        if (live && fresh) { armed = me.down ? armed + Math.max(0, clock - (step.at || clock)) : armed >= .8 ? armed : 0; if (armed < .8) calmHands(); else if (turns >= 3) { step.at = 0; return go('bye'); }
          if (m) { const o = overlap(m); if (!base) base = { x: me.cx, o, d: Math.sign(fig.x - me.cx) || 1 }; const near = (me.cx - base.x) * base.d; hugT = near > .6 * sw || o > base.o + .18 ? hugT + 1 : 0; if (hugT > 3) return go('hug'); } }
        if (t > 14) go('fade');
      }
      else if (st === 'bye') {
        sweep = 1 - ss(0, T1 - .15, t); if (t > T1) alpha = 0; if (t > T1) satT = 1.06; expoT = t < T3 ? .55 : 1; const P = [0, 2, 4, 7, 9]; for (let i = 0; i < 10; i++) if (t > T1 + i * .42) once('n' + i, () => audio.chime(440 * 2 ** ((P[i % 5] + 12 * (i / 5 | 0)) / 12), { gain: .3, pan: Math.sin(i * 1.3) * .6 }));
        if (t > T2 + .7) once('year', () => { audio.music.chord(null, { gain: .5, dur: 3 }); audio.chime(880, { gain: .4 }); }); if (t > T3 - .4) once('line', () => words(T('bye')));
        if (t > T3 + .8) { satT = 1; warm(ss(T3 + .8, T3 + 2, t) * (1 - ss(T4, T4 + 1.4, t)) * .5); } if (t > T4 + .9) end('endWave');
      }
      else if (st === 'hug') { glowUp = ss(0, 1, t); alpha = 1 - ss(.8, 2.4, t); satT = 1.08; expoT = 1; warm(ss(.6, 2.4, t) * (1 - ss(5.5, 7.5, t)) * .95); if (t > 2.8) once('line', () => words(T('bye'))); if (t > 6.6) { satT = 1; end('endHug'); } }
      else if (st === 'fade') { sweep = 1 - ss(0, 2.4, t); if (t > 2.4) alpha = 0; satT = 1; expoT = 1; if (t > 2.6) once('line', () => words(T('bye'))); if (t > 6.2) end('endFade'); }
      step.at = fresh ? clock : step.at;
    }
    function warm(p) { const v = scene.view; if (p > .004) scene.light(me && live ? me.cx : v[0] / 2, me && live ? me.sy - sw * .4 : v[1] * .4, [1, .72, .40], p, .55 + p * .4); }
    function alone() { if (!live) return; live = false; me = null; scene.occlude.person = null; for (const k in takes) free(takes[k]); ui.toast(T('nobody'), 4200); go('meet'); }     // sensors gave up: the figure of light plays it

    /* ───── demo: an actor in a painted room, cut out of the camera picture; it goes through the real recognition of waves and takes ───── */
    let demo = null; const src0 = scene.source;
    async function hire(e) {
      demo = 'busy'; for (let i = 0; i < 120 && !dead && !ctx.body.ready('pose'); i++) await new Promise(ok => setTimeout(ok, 200)); if (dead) return;
      const r = await ctx.body.detectOnce(e, 'pose'); if (dead) return; const m = r && r.mask, p = r && r.pose[0] && r.pose[0].p, W = e.videoWidth, H = e.videoHeight; if (!m || !p) { demo = 'none'; alone(); return; } ctx.body.unload('pose');
      const M = mk(m.w, m.h), I = new ImageData(m.w, m.h); for (let i = 0; i < m.data.length; i++) { I.data[i * 4 + 3] = CUT[m.data[i]]; } M.getContext('2d').putImageData(I, 0, 0); const mx = (p[33] + p[36]) / 2, sh = Math.abs(p[33] - p[36]), cw = Math.min(sh * 1.9, mx * 2, (1 - mx) * 2), X = (mx - cw / 2) * W, cut = mk(cw * W, H), g = cut.getContext('2d'); g.drawImage(e, -X, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(M, -X, 0, W, H);
      const v = scene.view, S = 540, stage = mk(S, S * v[1] / v[0]), G = stage.getContext('2d'), wall = mk(S, stage.height), w = wall.getContext('2d'), hh = stage.height; let q = w.createLinearGradient(0, 0, 0, hh); q.addColorStop(0, '#4d3f3c'); q.addColorStop(1, '#8a6b52'); w.fillStyle = q; w.fillRect(0, 0, S, hh); w.fillStyle = '#18233f'; w.fillRect(S * .55, hh * .1, S * .36, hh * .3); w.strokeStyle = '#b8a58c'; w.lineWidth = 9; w.strokeRect(S * .55, hh * .1, S * .36, hh * .3); w.strokeRect(S * .73, hh * .1, 1, hh * .3);
      for (let i = 0; i < 16; i++) { const x = S * (i + .5) / 16, y = hh * (.06 + .02 * Math.sin(i * 1.3)); q = w.createRadialGradient(x, y, 0, x, y, 26); q.addColorStop(0, 'rgba(255,220,150,.95)'); q.addColorStop(.25, 'rgba(255,180,90,.4)'); q.addColorStop(1, 'rgba(255,160,70,0)'); w.fillStyle = q; w.fillRect(x - 26, y - 26, 52, 52); }
      const mm = mk(128, 128 * v[1] / v[0]), mg = mm.getContext('2d', { willReadFrequently: true }); scene.source = { el: stage, w: S, h: hh, mirror: false };
      actor = { x: .5, up: 0, ph: 0, seq: 0, at: -1, cut, stage, G, wall, mm, mg, S, hh, sw: sh / cw, sy: (p[34] + p[37]) / 2, nose: p[1], sense: { t: 0, pose: [], mask: null } }; demo = 'on';
    }
    function act(dt) {
      const A = actor, v = scene.view, near = /[?&]hug=1/.test(location.search), pw = .47, ph = pw * A.cut.height / A.cut.width, floor = v[1] * .2, tx = /^(go|meet|ask|bye|hug|fade|end)$/.test(st) ? (near && /ask|hug|end/.test(st) ? .5 : .76) : st === 'wait' ? .5 : .25; A.x += clamp(tx - A.x, -dt * .38, dt * .38);
      const want = st === 'recB' ? t > .7 && t < 3.3 : st === 'meet' ? play && play.k === 'B' && waveBack < 2 : st === 'ask' ? !near && t > 2.6 : st === 'bye' ? t < .5 : false; A.up += clamp((want ? 1 : 0) - A.up, -dt * 3.5, dt * 3.5); if (A.up > .6) A.ph += dt * TAU * 1.5;
      const s = pw * A.sw, sy = floor + ph * (1 - A.sy), sx = A.x + s * .52, el = [sx + s * .42, sy - s * .42 + A.up * s * .1], a = mix(-.2, 1.45 - .42 * Math.sin(A.ph), A.up), wr = [el[0] + Math.cos(a) * s * .62 * (A.up > .1 ? 1 : .3), el[1] + (A.up * 2 - 1) * Math.abs(Math.sin(a)) * s * .62];
      const paint = (g, k, H, shape) => { const Y = y => H - y * k; g.drawImage(A.cut, (A.x - pw / 2) * k, Y(floor + ph), pw * k, ph * k); if (A.up > .05) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = shape ? '#fff' : '#cf4a22'; g.lineWidth = s * .36 * k; g.beginPath(); g.moveTo(sx * k, Y(sy - s * .12)); g.lineTo(el[0] * k, Y(el[1])); g.lineTo(wr[0] * k, Y(wr[1])); g.stroke(); g.strokeStyle = shape ? '#fff' : '#dba386'; g.lineWidth = s * .09 * k; for (let i = -2; i < 3; i++) { const b = a + i * .22; g.beginPath(); g.moveTo(wr[0] * k, Y(wr[1] + s * .08)); g.lineTo((wr[0] + Math.cos(b) * s * .42) * k, Y(wr[1] + s * .05 + Math.sin(b) * s * .38)); g.stroke(); } g.lineWidth = s * .26 * k; g.beginPath(); g.moveTo(wr[0] * k, Y(wr[1] + s * .1)); g.lineTo((wr[0] + Math.cos(a) * s * .1) * k, Y(wr[1] + s * .18)); g.stroke(); } };
      A.G.drawImage(A.wall, 0, 0); paint(A.G, A.S / v[0], A.hh, false); const fy = A.hh - floor * A.S / v[0], q = A.G.createLinearGradient(0, fy, 0, A.hh); q.addColorStop(0, '#6b4a33'); q.addColorStop(1, '#2c1d17'); A.G.fillStyle = q; A.G.fillRect(0, fy, A.S, A.hh);
      if (clock - A.at < .07) return; A.at = clock; const k = A.mm.width / v[0], g = A.mg; g.clearRect(0, 0, A.mm.width, A.mm.height); paint(g, k, A.mm.height, true); g.clearRect(0, A.mm.height - floor * k, A.mm.width, A.mm.height); const d = g.getImageData(0, 0, A.mm.width, A.mm.height).data, data = new Uint8Array(A.mm.width * A.mm.height); for (let i = 0; i < data.length; i++) data[i] = d[i * 4 + 3];
      const p = new Float32Array(99), set = (i, x, y) => { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = 1; }; set(0, A.x, floor + ph * (1 - A.nose)); set(11, A.x - s / 2, sy); set(12, A.x + s / 2, sy); set(13, A.x - s * .7, sy - s); set(15, A.x - s * .7, sy - s * 1.8); set(14, el[0], el[1]); set(16, wr[0], A.up > .3 ? wr[1] : sy - s * 1.5); A.sense = { t: ++A.seq, pose: [{ p }], mask: { data, w: A.mm.width, h: A.mm.height, seq: A.seq } };
    }

    /* ───── start ───── */
    live = !!ctx.granted.camera && camOn() || !!ctx.granted.camera; scene.look.vignette = .3; audio.music.start('night'); audio.music.intensity(.2);
    const off = bus.on('body:status', d => { if (d.state === 'error' && d.kind === 'pose' && live && !actor && !demo) alone(); });
    if (live) Promise.resolve(ctx.body.load('pose')).then(ok => { if (ok === false && !dead && live && !actor) alone(); }, () => {});
    go('wait');

    return {
      update(dt) {
        clock += dt; t += dt; if (demo === 'busy') t = 0; if (live && !scene.source) return alone();       // the camera went away
        const fresh = live && look(), m = live && seen() ? seen().mask : null; if (play) play.t += dt; step(fresh, m); if (dead) return;
        scene.occlude.person = fig && live ? m : null; if (fig) { match(m); const k = 1 - Math.exp(-dt * 1.6); for (let i = 0; i < 3; i++) gain[i] += (gainT[i] - gain[i]) * k; } sat += (satT - sat) * (1 - Math.exp(-dt * .9)); scene.look.sat = sat; expo += (expoT - expo) * (1 - Math.exp(-dt * 1.5)); scene.look.exposure = expo;
        if (fig && alpha > .3 && (st === 'meet' || st === 'ask')) scene.light(fig.x, fig.y, [1, .70, .38], (.26 + .04 * Math.sin(clock * 1.3)) * sweep, .42);
        figure(dt); swarm(dt, m); front(dt);
      },
      pointer(type, p) { if (live || st !== 'ask') return; if (type === 'down') { finger.n = 0; finger.turns.length = 0; } if (swing(finger, p[0], .07) >= 3) go('bye'); },
      demo(now, dt) { if (!live) { if (st === 'ask' && t > 2.4) for (let i = 0; i < 1 && st === 'ask'; i++) if (swing(finger, .5 + .16 * Math.sin((t - 2.4) * TAU * 1.5), .07) >= 3) go('bye'); return; } if (!demo && camOn()) hire(scene.source.el).catch(e => { console.info('demo', e); demo = 'none'; alone(); }); if (actor) act(dt); },
      dispose() { dead = true; off(); for (const k in takes) free(takes[k]); if (src0 && actor) { scene.source = src0; actor.cut.width = 0; } scene.occlude.person = null; scene.look.sat = scene.look.exposure = 1; ui.hint(null); },
    };
  },
};
