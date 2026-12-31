// dirigent.js — "Dirigent polnoci": your hands lead the music and the light. A raised hand lifts a rocket, an open palm lets it burst,
// always on an eighth note. Keep the whole audience lit for forty seconds. Without a camera, fingers on the screen do the same.
import { rng, clipRect } from '../contract.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const ROUND = 40, SLOTS = 5, TIPS = [4, 8, 12, 16, 20], RING = 24, OPEN = .70, SHUT = .42;
const HUE = [[1, .62, .24], [1, .44, .34], [1, .66, .30], [1, .50, .42], [.92, .70, .40]];

const strings = {
  sk: { title: 'Dirigent polnoci', verb: 'Diriguj', line: 'Zdvihni päsť, otvor dlaň. Hudba aj svetlo idú za tebou.', loading: 'Orchester ladí…', h1: 'Zovri päsť a zdvihni ju.', h2: 'Teraz otvor dlaň.', t1: 'Polož prst na oblohu, veď svetlo a pusti.', goal: 'Udrž celé publikum rozsvietené', dim: 'Publikum zhasína. Skús aj druhú stranu.', lost: 'Ukáž ruky kamere, alebo diriguj prstami.', by: 'dirigovalo:', hands: 'tvoje ruky', result: 'Publikum svietilo na {n} %', r1: 'Dirigovalo: tvoje ruky. Potlesk patrí im.', r0: 'Dirigovalo: tvoje ruky. Rozdeľ svetlo na obe strany a bude ho viac.' },
  en: { title: 'Midnight conductor', verb: 'Conduct', line: 'Raise a fist, open your palm. Music and light follow you.', loading: 'The orchestra is tuning…', h1: 'Make a fist and raise it.', h2: 'Now open your palm.', t1: 'Put a finger on the sky, lead the light, let go.', goal: 'Keep the whole audience lit', dim: 'The lights are fading. Try the other side too.', lost: 'Show your hands to the camera, or conduct with your fingers.', by: 'conducted by:', hands: 'your hands', result: 'The audience was {n}% lit', r1: 'Conducted by: your hands. The applause is theirs.', r0: 'Conducted by: your hands. Share the light with both sides and it will grow.' },
  es: { title: 'Dirige las doce', verb: 'Dirige', line: 'Levanta el puño, abre la mano. La música y la luz te siguen.', loading: 'La orquesta está afinando…', h1: 'Cierra el puño y levántalo.', h2: 'Ahora abre la mano.', t1: 'Pon un dedo en el cielo, guía la luz y suelta.', goal: 'Mantén a todo el público iluminado', dim: 'El público se apaga. Prueba también al otro lado.', lost: 'Enseña las manos a la cámara o dirige con los dedos.', by: 'dirección:', hands: 'tus manos', result: 'El público brilló al {n} %', r1: 'Dirección: tus manos. El aplauso es suyo.', r0: 'Dirección: tus manos. Reparte la luz a ambos lados y habrá más.' },
  uk: { title: 'Диригент новорічної ночі', verb: 'Диригуйте', line: 'Підніміть кулак, розкрийте долоню. Музика і світло йдуть за вами.', loading: 'Оркестр налаштовується…', h1: 'Стисніть кулак і підніміть його.', h2: 'Тепер розкрийте долоню.', t1: 'Покладіть палець на екран, ведіть світло й відпустіть.', goal: 'Нехай світиться вся зала', dim: 'Зала згасає. Спробуйте й інший бік.', lost: 'Покажіть руки камері або диригуйте пальцями.', by: 'диригували:', hands: 'ваші руки', result: 'Зала світилася на {n} %', r1: 'Диригували: ваші руки. Оплески — їм.', r0: 'Диригували: ваші руки. Подаруйте світло обом бокам, і його стане більше.' },
};

function mount(ctx) {
  const { ui, scene, audio } = ctx, L = (k, v) => ctx.t(k, v), R = rng(ctx.seed), calm = () => ctx.calm, tier = () => clamp(scene.tier ?? 1, 0, 2);
  const cam = () => ctx.granted.camera && !!scene.source;
  let phase = 'wait', T = 0, time = 0, round = 0, dead = false, auto = null, bursts = 0, lastSlot = -9, speed = 0, steer = 0, sum = 0, cnt = 0, lostFor = 0, dimFor = 0, dimSaid = -99, seenT = -1, hintNow = '', hintUntil = 0, layerKey = '', wordKey = '', finale = 0, words = -1, clipAsked = false, sheet = false, beatAt = 0;
  const seen = [], spots = [];
  const S = Array.from({ length: SLOTS }, (_, i) => ({ i, on: false, t: 0, x: .5, y: .5, tx: .5, ty: .5, v: 0, vy: 0, open: 1, shutT: 0, low: 9, held: false, age: 0, wish: false, byRaise: false, cool: 0, ex: 0, ey: 0, tips: new Float32Array(10), goal: new Float32Array(10), n: 0, ring: new Float32Array(RING * 10), rt: new Float32Array(RING).fill(-9), rp: 0, glow: 0, touch: i > 1 ? null : undefined, fresh: true }));
  const buf = new Float32Array((5200) * 8); let bn = 0;
  const dot = (x, y, s, r, g, b, a, gl) => { if (bn >= buf.length) return; buf[bn] = x; buf[bn + 1] = y; buf[bn + 2] = s; buf[bn + 3] = r; buf[bn + 4] = g; buf[bn + 5] = b; buf[bn + 6] = a; buf[bn + 7] = gl; bn += 8; };
  const noise = Float32Array.from({ length: 512 }, () => R());

  /* ───────── the audience: a dark crowd, everybody holds a small light ───────── */
  const people = []; for (let row = 0; row < 3; row++) { const n = 15 - row * 2; for (let i = 0; i < n; i++) people.push({ row, u: (i + .5 + (R() - .5) * .5 + (row % 2) * .3) / n, h: R(), a: R(), hand: R() < .5 ? -1 : 1, v: 0, w: R(), cool: R() < .22 }); }
  const spot = p => { const v = scene.view, c = clipRect(v), k = 1 + p.row * .22; return { x: v[0] * p.u, base: c.y + c.h * (.215 - p.row * .040) + p.h * .016, k, c }; };
  const phone = p => { const q = spot(p); return [q.x + p.hand * .034 * q.k, q.base + (.064 + .034 * p.a) * q.k]; };
  function crowd() { // drawn once; it lies under the light, so every small light shines over it
    const f = scene.back, key = f.W + 'x' + f.H; if (key === layerKey) return; layerKey = key; f.clear(); const { g, k } = f, tone = ['#0c111f', '#090d18', '#06080f'];
    for (let row = 0; row < 3; row++) {
      g.fillStyle = g.strokeStyle = tone[row]; g.lineCap = 'round';
      for (const p of people) if (p.row === row) {
        const q = spot(p), [x, y] = f.xy([q.x, q.base]), r = .025 * q.k * k, [px, py] = f.xy(phone(p));
        g.lineWidth = r * .42; g.beginPath(); g.moveTo(x + p.hand * r * 1.5, y + r * 2.6); g.quadraticCurveTo(x + p.hand * r * 2.1, y + r * .6, px, py + r * .55); g.stroke();
        g.beginPath(); g.ellipse(x, y, r * .82, r, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - r * 2.3, f.H); g.quadraticCurveTo(x - r * 2.2, y + r * 1.25, x, y + r * 1.05); g.quadraticCurveTo(x + r * 2.2, y + r * 1.25, x + r * 2.3, f.H); g.fill();
        g.save(); g.strokeStyle = 'rgba(255,206,140,.13)'; g.lineWidth = Math.max(1, r * .09); g.beginPath(); g.ellipse(x, y, r * .82, r, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.restore();
      }
    }
    const c = clipRect(scene.view), [, by] = f.xy([0, c.y + c.h * .13]), low = g.createLinearGradient(0, by - .10 * k, 0, f.H); low.addColorStop(0, 'rgba(5,7,13,0)'); low.addColorStop(.6, 'rgba(5,7,13,.92)'); low.addColorStop(1, 'rgba(5,7,13,1)'); g.fillStyle = low; g.fillRect(0, by - .10 * k, f.W, f.H);
    f.touch?.();
  }
  function credits(alpha) { // recorded, therefore on the canvas
    const f = scene.front, over = !!scene.source, key = f.W + 'x' + f.H + ':' + Math.round(alpha * 10) + over; if (key === wordKey) return; wordKey = key; f.clear(); const { g, k } = f, c = clipRect(scene.view);
    if (over && scene.back.canvas) { // over a camera picture the crowd stands in front as well, open only where a small light shines
      g.drawImage(scene.back.canvas, 0, 0); g.save(); g.globalCompositeOperation = 'destination-out'; for (const p of people) { const [x, y] = f.xy(phone(p)), r = (.026 + .006 * p.row) * k, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.35, 'rgba(0,0,0,.8)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore();
    }
    if (alpha > .02) {
      const [x, y] = f.xy([c.x + c.w / 2, c.y + c.h * .50]), serif = 'ui-serif, "New York", Georgia, serif'; g.globalAlpha = alpha; g.save(); g.translate(x, y - .03 * k); g.scale(1, .36); const z0 = c.w * .56 * k, dk = g.createRadialGradient(0, 0, 0, 0, 0, z0); dk.addColorStop(0, 'rgba(6,9,18,.72)'); dk.addColorStop(.55, 'rgba(6,9,18,.5)'); dk.addColorStop(1, 'rgba(6,9,18,0)'); g.fillStyle = dk; g.fillRect(-z0, -z0, 2 * z0, 2 * z0); g.restore(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(4,6,12,.85)'; g.shadowBlur = .05 * k; g.fillStyle = '#f4ead7';
      g.font = `400 ${.056 * k}px ${serif}`; g.fillText(L('by'), x, y - .095 * k); let z = .125 * k; g.font = `600 ${z}px ${serif}`; const w = g.measureText(L('hands')).width, m = c.w * .86 * k; if (w > m) { z *= m / w; g.font = `600 ${z}px ${serif}`; } g.fillStyle = '#ffe3ad'; g.fillText(L('hands'), x, y + .02 * k); g.globalAlpha = 1; g.shadowBlur = 0; g.shadowColor = 'transparent';
    }
    f.touch?.();
  }
  const litShare = () => { let n = 0; for (const p of people) if (p.v > .38) n++; return n / people.length; };
  function feed(x, k) { for (const p of people) { const d = (scene.view[0] * p.u - x) / .25; p.v = Math.min(1.12, p.v + k * Math.exp(-d * d)); } }
  function audience(dt) {
    const fall = phase === 'play' ? .12 + .08 * round / ROUND : phase === 'fin' ? -.9 : .03, b = beat(); let l = 0, m = 0, r = 0;
    for (const p of people) {
      p.v = clamp(p.v - fall * dt * (.7 + .6 * p.w), phase === 'wait' ? .10 : 0, 1.12); const [x, y] = phone(p), on = ss(.12, .55, p.v), tw = .9 + .1 * Math.sin(time * 3 + p.a * 40), sway = Math.sin(b * Math.PI * .333 + p.w * .8) * .005 * on, a = (.06 + 1.5 * on) * tw, q = 1 + p.row * .22;
      if (p.cool) dot(x + sway, y, .0098 * q, .74, .84, 1, a, .62 * on + .1); else dot(x + sway, y, .0098 * q, 1, .74, .42, a, .62 * on + .1); if (p.u < .34) l += on; else if (p.u < .67) m += on; else r += on;
    }
    const n = people.length / 3, W = scene.view[0], y = spot(people[0]).base + .05; scene.light(W * .17, y, [1, .72, .42], .30 * l / n, .20); scene.light(W * .5, y, [1, .72, .42], .30 * m / n, .20); scene.light(W * .83, y, [1, .72, .42], .30 * r / n, .20);
  }

  /* ───────── the beat: the orchestra's, or our own when there is no sound ───────── */
  const playing = () => { try { return !!audio.music.playing && audio.context?.state === 'running' && audio.music.bpm > 0; } catch { return false; } };
  const beat = () => (playing() ? audio.music.beat : time * 2.4), bpm = () => (playing() ? audio.music.bpm : 144);
  /** Seconds to an eighth note that is at least `lead` away and far enough from the previous burst. */
  function slot(lead) { const e = 30 / bpm(), q = beat() * 2; let w = (Math.ceil(q - .02) - q) * e; const gap = calm() ? .55 : [.62, .52, .44][tier()]; let n = 0; while ((w < lead || time + w < lastSlot + gap) && n++ < 40) w += e; lastSlot = time + w; return w; }

  /* ───────── hands ───────── */
  const palm = p => [(p[0] + p[10] + p[18] + p[34]) / 4, (p[1] + p[11] + p[19] + p[35]) / 4];
  function appear(s, x, y) { s.on = true; s.fresh = true; s.tx = s.x = x; s.ty = s.y = y; s.v = s.vy = 0; s.low = y; s.held = s.wish = false; s.age = 0; s.shutT = 0; s.cool = .1; s.rt.fill(-9); }
  function ingest(hands) { // two hands keep their places by nearness, not by the model's order
    const c = hands.slice(0, 2).map(h => ({ h, m: palm(h.p) })), a = S[0], b = S[1], d = (s, q) => (s.on ? Math.hypot(s.tx - q.m[0], s.ty - q.m[1]) : .45 + (q.m[0] < scene.view[0] / 2 ? s.i : 1 - s.i) * .1); let to = [];
    if (c.length === 2) to = d(a, c[0]) + d(b, c[1]) <= d(a, c[1]) + d(b, c[0]) ? [a, b] : [b, a]; else if (c.length) to = [d(a, c[0]) <= d(b, c[0]) ? a : b];
    c.forEach((q, i) => { const s = to[i], p = q.h.p; if (!p || !Number.isFinite(q.m[0] + q.m[1])) return; if (!s.on) appear(s, q.m[0], q.m[1]); s.tx = q.m[0]; s.ty = q.m[1]; s.open = clamp(+q.h.open || 0, 0, 1); s.t = time; s.n = 5; for (let k = 0; k < 5; k++) { s.goal[k * 2] = p[TIPS[k] * 2]; s.goal[k * 2 + 1] = p[TIPS[k] * 2 + 1]; } if (s.fresh) { s.tips.set(s.goal); s.fresh = false; } });
  }
  function release(s, x, y) { // the light opens above the hand on the next eighth
    s.held = s.wish = false; s.cool = .3; s.low = s.y; if (phase === 'wait') begin(); if (phase !== 'play') return;
    if (lastSlot - time > .55) { audio.music.note(76, { gain: .4, quant: .5, snap: 'chord' }); return; } // too many at once: the light waits for the music
    const c = clipRect(scene.view), power = ss(.2, 1.5, s.v), w = slot(.13), g = ctx.genome.fresh(seen, ctx.freshSeed()); seen.push(g); if (seen.length > 24) seen.shift();
    const at = [clamp(x, c.x + .13, c.x + c.w - .13), clamp(y + .05 + (calm() ? (R() - .6) * .34 : 0), c.y + c.h * .40, c.y + c.h * .90)], size = clamp(.58 + .34 * power + .12 * R(), .5, 1); let same = 0; for (const q of spots) if (Math.hypot(q[0] - at[0], (q[1] - at[1]) * .6) < .16) same++; spots.push(at); if (spots.length > 3) spots.shift();
    const worth = 1.2 * [1, .6, .35, .25][same], pan = clamp((at[0] / scene.view[0] - .5) * 1.4, -.8, .8), pitch = 55 + 24 * clamp((at[1] - c.y) / c.h, 0, 1);
    if (calm()) scene.fx.launch({ genome: g, space: 'view', style: 'bloom', at, from: [at[0] + (R() - .5) * .1, c.y + c.h * .20], size: size * .85, quiet: true });
    else { scene.fx.launch({ genome: g, space: 'view', at, from: [x, y], rise: w, size }); audio.boom({ size: .3 + .4 * size, gain: .42, far: .5, delay: w, pan }); if (audio.crackle && R() < .35) audio.crackle({ sec: .9, delay: w + .35 }); }
    audio.music.chord(undefined, { gain: .55 + .3 * power, delay: w, voice: 'harp', strum: .03 }); audio.music.note(pitch + 12, { gain: .6, delay: w + .06, dur: 1.2, voice: 'glass', snap: 'chord' });
    later.push([time + w, at[0], worth]); bursts++; if (bursts === 3) { ui.say(L('goal'), { ms: 2600 }); hint(''); }
  }
  const later = [];
  function hand(s, dt) {
    if (!s.on) { s.glow = Math.max(0, s.glow - dt * 3); return; } const touch = s.i > 1;
    if (!touch && time - s.t > .55) { s.on = s.held = false; return; }
    const k = 1 - Math.exp(-dt * (touch ? 26 : 17)), ox = s.x, oy = s.y; s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; const vx = (s.x - ox) / dt, vy = (s.y - oy) / dt; s.v += (Math.min(3, Math.hypot(vx, vy)) - s.v) * Math.min(1, dt * 8); s.vy += (vy - s.vy) * Math.min(1, dt * 10); s.glow = Math.min(1, s.glow + dt * 5); s.cool -= dt;
    for (let i = 0; i < 10; i++) s.tips[i] += (s.goal[i] - s.tips[i]) * k;
    if (time - s.rt[s.rp] > .034) { s.rp = (s.rp + 1) % RING; s.rt[s.rp] = time; } s.ring.set(s.tips, s.rp * 10); if (s.rt[s.rp] < 0) s.rt[s.rp] = time;
    if (phase === 'play' || phase === 'wait') feed(s.x, dt * .16 * Math.min(1.6, s.v));
    s.shutT = s.open < SHUT ? s.shutT + dt : 0; if (!s.held) s.low = Math.min(s.low, s.y);
    if (!s.held && s.cool <= 0 && !touch) { const shut = s.shutT > .10, up = s.y - s.low > .17 && s.vy > .12; if (shut || up) { s.held = true; s.wish = false; s.age = 0; s.byRaise = !shut; } }
    if (!s.held) return; s.age += dt; const c = clipRect(scene.view), up = touch ? .10 : .17, g = ss(0, .55, s.age), by = c.y + c.h * .24; s.ex = s.x; s.ey = lerp(Math.min(by, s.y), Math.min(s.y + up, c.y + c.h * .92), g);
    if (!touch) { if (s.shutT > .12) s.byRaise = false; if (s.byRaise ? s.age > .5 && s.vy < .12 : s.open > OPEN) s.wish = true; }
    if (s.wish && s.age > .34) release(s, s.ex, s.ey);
  }
  function drawHand(s) {
    const [r, g, b] = HUE[s.i], q = s.glow; if (q < .02) return; const n = s.i > 1 ? 1 : 5, soft = calm() ? .8 : 1;
    for (let f = 0; f < n; f++) for (let i = 0; i < RING - 1; i++) { // light that hangs in the air behind every fingertip
      const a = (s.rp + RING - i) % RING, p = (a + RING - 1) % RING, ta = s.rt[a], tp = s.rt[p]; if (tp < 0 || ta - tp > .4) break; const x0 = s.ring[a * 10 + f * 2], y0 = s.ring[a * 10 + f * 2 + 1], x1 = s.ring[p * 10 + f * 2], y1 = s.ring[p * 10 + f * 2 + 1], len = Math.hypot(x1 - x0, y1 - y0); if (len < .0015 && i) continue;
      const M = clamp(Math.ceil(len / .0065), 1, 14); for (let m = 0; m < M; m++) { const u = (m + noise[(i * 7 + f * 3 + m) & 511]) / M, age = time - lerp(ta, tp, u), k = 1 - age / .85; if (k <= 0) continue; const w = noise[(a * 11 + f * 29 + m * 5) & 511] - .5, d = 1 - k; dot(lerp(x0, x1, u) + w * .016 * d, lerp(y0, y1, u) - .035 * d * d + w * .01 * d, .0105 * k + .0022, 1, lerp(g, .88, k * k * .8), lerp(b, .66, k * k * .8), .62 * q * soft * k * k * Math.min(1, len * 90 + .25), .28); }
    }
    for (let f = 0; f < n; f++) dot(s.tips[f * 2], s.tips[f * 2 + 1], n === 1 ? .017 : .0095, 1, .84, .58, 1.1 * q, .55); scene.light(s.x, s.y, [r, g, b], .34 * q, .24);
    if (s.held) { // the waiting rocket: a trembling ember on a thread of sparks
      const e = ss(0, .3, s.age), c = clipRect(scene.view), by = s.i > 1 ? s.ey - .16 : Math.min(s.y, s.ey - .05), pulse = 1 + .16 * Math.sin(time * 15); dot(s.ex, s.ey, .015 * pulse, 1, .86, .60, 2.1 * e, .85); dot(s.ex, s.ey, .028 * pulse, 1, .52, .20, .5 * e, .6);
      for (let i = 0; i < 34; i++) { const z = (noise[i * 3] + time * (1.1 + noise[i * 5 & 511])) % 1, w = noise[i * 7 & 511] - .5; dot(s.ex + w * (.006 + .05 * z) + .004 * Math.sin(time * 9 + z * 6), lerp(s.ey, Math.max(by, c.y), z), .0030 + .0038 * (1 - z), 1, lerp(.74, .34, z), lerp(.36, .08, z), (1 - z) ** 1.4 * 1.1 * e, .22); } scene.light(s.ex, s.ey, [1, .62, .30], .5 * e, .26);
    }
  }

  /* ───────── the evening ───────── */
  function hint(k, ms = 0) { if (ms) hintUntil = time + ms / 1000; else if (time < hintUntil && k !== '') return; if (k === hintNow) return; hintNow = k; ui.hint(k ? L(k) : null); }
  function begin() { if (phase !== 'wait') return; phase = 'play'; round = 0; T = 0; for (const p of people) p.v = Math.max(p.v, .42 + .2 * p.w); }
  const bodyReady = () => { try { return ctx.body.ready ? ctx.body.ready('hands') : ctx.body.latest().hands.length > 0; } catch { return false; } };
  function lead(dt) {
    let a = 0; for (const s of S) if (s.on) a = Math.max(a, s.v); speed += (a - speed) * (1 - Math.exp(-dt / (a > speed ? .5 : 1.3))); if ((steer -= dt) > 0) return; steer = .2;
    if (!audio.music.playing && !sheet && phase !== 'over') audio.music.start(calm() ? 'night' : 'waltz'); const e = ss(.10, 1.5, speed), f = phase === 'fin' ? 1 : e; audio.music.tempo(phase === 'fin' ? 1.02 : lerp(calm() ? .85 : .78, calm() ? 1.1 : 1.2, e)); audio.music.intensity(lerp(.25, 1, f));
  }
  function conclude() { phase = 'fin'; finale = 0; T = 0; hint(''); ui.score(null); ui.meter(null); ui.say(''); for (const s of S) { s.held = s.wish = false; } fired = 0; }
  let fired = 0; const SHOW = [[.25, .5, .70, 1.0], [.95, .24, .66, .8], [1.55, .76, .66, .8], [2.3, .36, .78, .75], [2.8, .64, .78, .75]];
  function curtain(dt) {
    finale += dt; const c = clipRect(scene.view); while (fired < SHOW.length && finale > SHOW[fired][0]) { const [, x, y, z] = SHOW[fired++], g = ctx.genome.fresh(seen, ctx.freshSeed()); seen.push(g); const at = [c.x + c.w * x, c.y + c.h * y]; if (calm()) scene.fx.launch({ genome: g, space: 'view', style: 'bloom', at: [at[0], at[1] - .12], from: [at[0], c.y + c.h * .2], size: z * .8, quiet: true }); else { audio.whistle(1, { gain: .2 }); scene.fx.launch({ genome: g, space: 'view', at, from: [at[0] * .8 + scene.view[0] * .1, c.y + c.h * .25], size: z, rise: 1.05, onBurst: () => audio.boom({ size: .55, gain: .5, far: .45, delay: .08 }) }); } }
    if (beatAt === 0 && finale > .8) { beatAt = 1; audio.cheer({ gain: calm() ? .35 : .9 }); if (calm()) [523, 659, 784].forEach((f, i) => audio.chime(f, { gain: .22, delay: i * .25 })); } if (beatAt === 1 && finale > 3.4) { beatAt = 2; audio.cheer({ gain: calm() ? .25 : .7 }); }
    words = ss(2.2, 3.3, finale); if (finale > 6.1 && beatAt === 2) { beatAt = 3; audio.music.stop(1.6); } if (finale > 7) over();
  }
  async function over() {
    phase = 'over'; if (sheet || dead) return; sheet = true; const n = Math.round(100 * sum / Math.max(1e-3, cnt)); ctx.reward({ seed: ctx.seed, score: n, label: L('title') }); await ui.result({ title: L('result', { n }), line: L(n >= 60 ? 'r1' : 'r0'), again: true });
  }

  scene.sky.stars = 1; scene.look.vignette = .34; if (scene.source) { scene.look.exposure = .20; scene.look.sat = .78; scene.look.tint = [.86, .92, 1.06]; scene.sky.horizon = .3; }
  return {
    update(dt) {
      time += dt; T += dt; bn = 0; dt = Math.max(dt, .001);
      if (!cam() && scene.look.exposure !== 1) { scene.look.exposure = 1; scene.look.sat = 1; scene.look.tint = [1, 1, 1]; }
      if (cam() && !auto) { const l = ctx.body.latest(); if (l.t !== seenT) { seenT = l.t; if (l.hands.length) ingest(l.hands); } }
      for (const s of S) hand(s, dt); for (let i = later.length - 1; i >= 0; i--) if (time >= later[i][0]) { feed(later[i][1], later[i][2]); later.splice(i, 1); }
      const eyes = S[0].on || S[1].on, anyHand = eyes || S[2].on || S[3].on || S[4].on, anyHeld = S.some(s => s.held); lead(dt);
      if (phase === 'wait') { if (cam() && !auto) { hint(!bodyReady() && T < 20 ? 'loading' : anyHand ? (anyHeld ? 'h2' : 'h1') : 'h1'); if (bodyReady() || T > 20) { lostFor = anyHand ? 0 : lostFor + dt; if (lostFor > 7) { lostFor = 0; hint('lost', 4500); } } } else hint(auto === 'hands' ? 'h1' : 't1'); }
      else if (phase === 'play') {
        round += dt; const lit = litShare(); if (round > 2.5) { sum += lit * dt; cnt += dt; } ui.meter(lit); ui.score(String(Math.max(0, Math.ceil(ROUND - round))));
        if (bursts < 3) hint(cam() && (eyes || auto === 'hands') ? (S[0].held || S[1].held ? 'h2' : 'h1') : 't1'); else { lostFor = anyHand ? 0 : lostFor + dt; dimFor = lit < .45 ? dimFor + dt : 0; if (lostFor > 3.5 && cam()) { lostFor = 0; hint('lost', 3000); } else if (dimFor > 1.2 && time - dimSaid > 9) { dimSaid = time; hint('dim', 2800); } else if (time > hintUntil) hint(''); }
        if (!clipAsked && round > 25) { clipAsked = true; if (ctx.clip.state === 'idle' && ctx.clip.supported !== false) Promise.resolve().then(() => ctx.clip.start()).catch(() => {}); }        // the last part and the applause become the clip
        if (round >= ROUND) conclude();
      } else if (phase === 'fin') curtain(dt);
      crowd(); credits(Math.max(0, words)); audience(dt); for (const s of S) drawHand(s); if (bn) scene.fx.points(buf.subarray(0, bn), bn / 8, { space: 'view' });
    },
    pointer(type, p, e) {
      const id = e?.pointerId ?? 0; let s = S.find(q => q.i > 1 && q.touch === id && q.on);
      if (type === 'down') { if (phase !== 'play' && phase !== 'wait') return; s = s || S.find(q => q.i > 1 && !q.on); if (!s) return; if (s.wish) s.on = false; appear(s, p[0], p[1]); s.touch = id; s.n = 1; for (let i = 0; i < 10; i++) s.goal[i] = s.tips[i] = p[i & 1]; s.held = true; s.age = 0; if (phase === 'wait') begin(); return; }
      if (!s) return; if (type === 'move') { s.tx = p[0]; s.ty = p[1]; for (let i = 0; i < 10; i++) s.goal[i] = p[i & 1]; return; }
      s.touch = null; if (s.held && phase === 'play') { const y = Math.min(s.ty + .10, 9); release(s, s.tx, s.age < .3 ? y : s.ey); } s.held = false; s.on = false;
    },
    demo(t) { // two made-up hands, or two made-up fingers when there is no camera
      if (phase === 'over') return; auto = auto || (cam() ? 'hands' : 'touch'); const v = scene.view, c = clipRect(v), pos = (s, q) => { const per = 1.9, z = q / per, n = Math.floor(z), f = z - n, x = c.x + c.w * (s ? .73 + .13 * Math.sin(n * 2.1) : .27 + .13 * Math.sin(n * 1.7 + 1)); return [x + .05 * Math.sin(q * 3), c.y + c.h * (.40 + .24 * ss(.08, .55, f) - .24 * ss(.72, 1, f)), f]; };
      if (t < .8) return;
      if (auto === 'hands') ingest([0, 1].map(s => { const [x, y, f] = pos(s, t - .8 + s * .95), open = f > .58 && f < .95 ? 1 : 0, p = new Float32Array(42), k = open ? 1 : .55; for (let i = 0; i < 21; i++) { p[i * 2] = x; p[i * 2 + 1] = y; } p[1] = y - .06; [[-.075, .02], [-.04, .10], [-.005, .115], [.03, .105], [.062, .08]].forEach((q, i) => { p[TIPS[i] * 2] = x + q[0] * (s ? 1 : -1) * k; p[TIPS[i] * 2 + 1] = y + q[1] * k; }); return { p, open, left: !s }; }));
      else for (let s = 0; s < 2; s++) { const [x, y, f] = pos(s, t - .8 + s * .95), id = 900 + s, on = S.some(q => q.touch === id && q.on), want = f > .06 && f < .62; if (want && !on) this.pointer('down', [x, y], { pointerId: id }); else if (want) this.pointer('move', [x, y], { pointerId: id }); else if (on) this.pointer('up', [x, y], { pointerId: id }); }
    },
    dispose() { dead = true; ui.hint(null); audio.music.tempo(1); },
  };
}
export default {
  id: 'dirigent', needs: { camera: 'user', motion: false, mic: false, body: 'hands', seg: false }, strings, mount,
  icon(g, s, t) { // a point of light conducts, a row of small lights listens
    const at = q => [s * (.5 + .27 * Math.sin(q * 2.2)), s * (.40 - .17 * Math.sin(q * 4.4) - .05 * Math.cos(q * 2.2))]; g.lineCap = 'round';
    for (let i = 26; i > 0; i--) { const a = at(t - i * .04), b = at(t - (i - 1) * .04), k = 1 - i / 27; g.strokeStyle = `rgba(242,193,78,${(.75 * k * k).toFixed(3)})`; g.lineWidth = s * (.012 + .045 * k); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    const [x, y] = at(t), h = g.createRadialGradient(x, y, 0, x, y, s * .14); h.addColorStop(0, 'rgba(255,240,205,1)'); h.addColorStop(.25, 'rgba(255,214,130,.65)'); h.addColorStop(1, 'rgba(242,160,60,0)'); g.fillStyle = h; g.beginPath(); g.arc(x, y, s * .14, 0, 7); g.fill();
    for (let i = 0; i < 7; i++) { const u = (i + .5) / 7, d = Math.abs(u - x / s), a = .28 + .72 * Math.exp(-d * d * 18); g.fillStyle = `rgba(255,${200 + 30 * a | 0},${130 + 60 * a | 0},${a.toFixed(3)})`; g.beginPath(); g.arc(s * (.12 + .76 * u), s * (.82 - .04 * (i % 2)), s * (.020 + .014 * a), 0, 7); g.fill(); }
  },
};
