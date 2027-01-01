// app.js — PF 2027, the ASCII edition: one scene, twelve magics, everything printed as characters.
// World units: x 0…1 across the 9:16 clip, y down from its top edge (0…1.778). Layers: sky → sparks → title → city → water → toys.
import { createRenderer, SX, SY, MONO } from './render.js';
import { CITIES, drawCity, drawVillage, distance, nearest, byZone, offset, rng } from './city.js';
import { T, LANGS, greeting } from './text.js';
import { placeAt } from './place.js';
import { createAudio } from '../js/core/audio.js';
import { createClip } from '../js/core/clip.js';
import { createMic } from '../js/core/mic.js';
import { cleanText as clean, graphemes, textPoints, imagePoints } from '../js/core/shape.js';
import { shareFile, downloadFile, canShare, shareLink, canShareLink, copy } from '../js/core/share.js';
import { b64, unb64, crc8 } from '../js/core/link.js';
import { SIGNATURE } from '../js/contract.js';

// a gift made in the AR mode belongs there
if (/^#[sfmgzk]/.test(location.hash)) location.replace('ar/' + location.search + location.hash);
const MAX = 120, cleanText = s => clean(s, MAX);
const $ = id => document.getElementById(id), TAU = Math.PI * 2, R = Math.random, CH = 16 / 9, WL = 1.455, SKY = .72;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3, inout = t => t * t * (3 - 2 * t), pick = a => a[R() * a.length | 0];
const store = { get(k) { try { return localStorage.getItem('pf-ascii-' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('pf-ascii-' + k, v); } catch (e) { /* private window */ } } };
const PUBLIC = 'https://filipkrupa.github.io/novorocna-vlna/', framed = (() => { try { return self !== top; } catch (e) { return true; } })();
const query = new URLSearchParams(location.search), want = (query.get('lang') || store.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase();
let lang = LANGS.includes(want) ? want : want === 'cs' ? 'sk' : 'en', t = T[lang];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, soft = () => lang === 'uk' || reduced;     // no bangs, no rockets, no flashes

const canvas = $('c'), P = createRenderer(canvas);
if (!P) { $('line').textContent = 'WebGL 2'; throw Error('WebGL 2 is missing'); }
const g = P.g, audio = createAudio(), mic = createMic(audio), clip = createClip({ canvas, audio, signed: false });
const layer = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; }, fx = layer(), town = layer(), head = layer();
let U = 1, OX = 0, OY = 0, dpr = 1, dense = +(store.get('dense') || 80), city = 0, time = 0, reveal = 0, flash = 0, flashCol = '#fff', live = false;

/* ───────── layout ───────── */
const world = (c, flipAt) => flipAt === undefined ? c.setTransform(U * SX / P.gw, 0, 0, U * SY / P.gh, OX * SX / P.gw, OY * SY / P.gh) : c.setTransform(U * SX / P.gw, 0, 0, -U * SY / P.gh, OX * SX / P.gw, (OY + flipAt * U) * SY / P.gh);
const px = c => c.setTransform(1, 0, 0, 1, 0, 0);
function resize() {
  const w = innerWidth, h = innerHeight; if (w < 10 || h < 10) return; const cw = w / h > 9 / 16 ? h * 9 / 16 : w; dpr = Math.min(devicePixelRatio || 1, 1080 / cw); if (w * dpr > 2400) dpr = 2400 / w;
  const W = Math.round(w * dpr), H = Math.round(h * dpr); U = cw * dpr; OX = (W - U) / 2; OY = (H - U * CH) / 2; P.resize(W, H, Math.max(5, Math.round(U / dense)));
  for (const l of [fx, town, head]) { l.c.width = P.pic.width; l.c.height = P.pic.height; } paintTown(); said = ''; overlay();
}
function paintTown() { const c = town.g; px(c); c.clearRect(0, 0, town.c.width, town.c.height); world(c, WL); if (place?.own) drawVillage(c, place.name, place.pop); else drawCity(c, city); }
// The place found by GPS (never an address) and how much of it is shown: 0 village or town, 1 region, 2 both, 3 nothing.
let place = null, shows = clamp(+(store.get('shows') ?? (lang === 'uk' ? 1 : 0)) | 0, 0, 3);   // in Ukraine only the region by default
const label = () => shows === 3 ? '' : !place ? CITIES[city][0] : shows === 1 ? place.region || place.name : shows === 2 && place.region && place.region !== place.name ? `${place.name} · ${place.region}` : place.name;
function setCity(i, keep = true) { place = null; city = clamp(i | 0, 0, CITIES.length - 1); reveal = 0; if (keep) store.set('city', CITIES[city][0]); paintTown(); }

/* ───────── big letters and the text layer ───────── */
function big(c, s, x, y, size, fill, font = '900 1000px "Arial Black", "Helvetica Neue", Roboto, Arial, sans-serif', fit = 9) { c.save(); world(c); c.translate(x, y); c.scale(size / 1000, size / 1000); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width * size / 1000; if (w > fit) c.scale(fit / w, fit / w); c.fillStyle = fill; c.fillText(s, 0, 0); c.restore(); }
const RAIN = [[255, 212, 94], [255, 138, 92], [255, 111, 174], [169, 139, 255], [98, 200, 255], [125, 255, 192]];
function title(dt) {
  const c = head.g; px(c); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, head.c.width, head.c.height); const y = CH * .2, k = clamp((time - .4) / 1.6);
  const gr = c.createLinearGradient(-2000, 0, 2000, 0), s = time * .06; for (let i = 0; i <= 12; i++) { const h = ((i / 18 + s) % 1) * 6, a = RAIN[h | 0], b = RAIN[((h | 0) + 1) % 6], f = h % 1; gr.addColorStop(i / 12, `rgb(${a.map((v, j) => Math.round(mix(v, b[j], f)))})`); }
  big(c, 'PF 2027', .5, y, .24, gr, undefined, .88);
  // light travels through the letters, so the characters inside keep changing
  c.globalCompositeOperation = 'source-atop'; world(c); for (let i = -2; i < 14; i++) { const x = ((i / 12 + time * .07) % 1.3) - .15; c.fillStyle = `rgba(0,0,0,${.16 + .3 * (.5 + .5 * Math.sin(i * 2.1 + time * .8))})`; c.beginPath(); c.moveTo(x, y - .2); c.lineTo(x + .05, y - .2); c.lineTo(x - .03, y + .2); c.lineTo(x - .08, y + .2); c.fill(); }
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; k < 1 && i < 24; i++) { const at = (i * 7 % 24) / 24; if (k < at * .9 + .1) { c.fillStyle = '#000'; c.fillRect(i / 24, y - .2, 1 / 24 + .002, .4); } }
  px(g); g.globalAlpha = 1; g.drawImage(head.c, 0, 0);
}
let said = '', extra = '', litWas = 0, litAt = 0;
const pad = n => String(n).padStart(2, '0');
const targetOf = i => Date.UTC(2027, 0, 1) - offset(CITIES[i][3], new Date(Date.UTC(2026, 11, 31, 12))) * 60000;
let target = 0;
function clockText(ms, plain) { if (ms <= 0) return t.year; const s = Math.ceil(ms / 1000), d = s / 86400 | 0, h = pad(s / 3600 % 24 | 0) + ':' + pad(s / 60 % 60 | 0) + ':' + pad(s % 60); const n = d === 1 ? 0 : d > 1 && d < 5 ? 1 : 2; return (d ? d + ' ' + t.days[n] + ' ' : '') + h + (plain ? '' : ' ' + t.left); }
function overlay() {
  const lit = show?.chars ? show.chars.reduce((a, q) => a + q.on, 0) : 0; if (lit !== litWas && time > litAt) { litAt = time + .07; litWas = lit; } else if (!lit) litWas = 0;
  const s = [clockText(target - Date.now()), litWas, label(), extra, live, lang, P.over.width].join('|'); if (s === said) return; said = s;
  const c = P.og, k = P.over.width / canvas.width, u = U * k; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, P.over.width, P.over.height); c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#000'; c.shadowBlur = u * .012;
  const put = (x, y, z, col, w = 600) => { let f = u * z; c.font = `${w} ${f}px ${MONO}`; const m = c.measureText(x).width; if (m > u * .94) { f *= u * .94 / m; c.font = `${w} ${f}px ${MONO}`; } c.fillStyle = col; c.fillText(x, OX * k + u / 2, OY * k + u * y); };
  put(SIGNATURE, CH * .9, .028, '#fff8e6', 600); if (label()) put(label().toLocaleUpperCase(lang), 1.542, .027, '#aeb8d4'); put(clockText(target - Date.now()), .475, .036, '#ffd45e'); if (extra) put(extra, .53, .036, '#fff');
  if (litWas) { c.font = `700 ${u * show.size}px ${MONO}`; for (const q of show.chars) if (q.on) { c.fillStyle = q.col; c.fillText(q.g, OX * k + u * q.x, OY * k + u * q.y); } }
  P.overlay();
}

/* ───────── sparks ───────── */
let sparks = [], rockets = [], glows = [], cap = 2200;
const HUES = [['#ffd45e', '#fff3c4'], ['#ff6fae', '#ffd0e6'], ['#62c8ff', '#d7f2ff'], ['#7dffc0', '#eafff4'], ['#ff8a5c', '#ffe1c4'], ['#a98bff', '#e8dfff'], ['#ff5f5f', '#ffd45e'], ['#f4f6ff', '#9fc2ff']];
const spark = (x, y, vx, vy, col, life = 1.6, o = {}) => { if (sparks.length < cap) sparks.push({ x, y, vx, vy, col, life, age: 0, g: o.g ?? .16, drag: o.drag ?? 1.25, r: o.r ?? .0072, tw: o.tw || 0, split: o.split || 0 }); };
/** Every burst rolls its own shape, colours, size and habits, so no two are the same. */
function burst(x, y, o = {}) {
  const [a, b] = o.hue || pick(HUES), [a2] = pick(HUES), power = (o.power || 1) * (.8 + R() * .5), n = Math.round((o.n || 130) * (.75 + R() * .6)), kind = o.kind || pick(['peony', 'peony', 'willow', 'palm', 'ring', 'double', 'cross', 'spiral', 'heart', 'star', 'strobe', 'rose']), sp = .52 * power, turn = R() * TAU, tilt = .35 + R() * .65, petals = 3 + (R() * 6 | 0);
  for (let i = 0; i < n; i++) { let q = i / n * TAU, v = sp * Math.sqrt(R()) * 1.05, vx = Math.cos(q) * v, vy = Math.sin(q) * v, col = R() < .22 ? b : a, life = 1.2 + R() * .9, op = {};
    if (kind === 'willow') { vx *= .85; vy = vy * .85 - .05; life = 2.4 + R(); op = { g: .22, drag: 1.7 }; col = i % 5 ? '#ffc861' : '#fff3c4'; }
    else if (kind === 'palm') { const k = i % (petals + 4) / (petals + 4) * TAU + turn, w = sp * (.35 + .8 * R()); vx = Math.cos(k) * w; vy = Math.sin(k) * w; op = { r: .0085, g: .2 }; life = 1.9; }
    else if (kind === 'ring') { const c = Math.cos(q) * sp, s = Math.sin(q) * sp * tilt; vx = c * Math.cos(turn) - s * Math.sin(turn); vy = c * Math.sin(turn) + s * Math.cos(turn); }
    else if (kind === 'double') { const w = i % 2 ? sp : sp * .48; vx = Math.cos(q) * w; vy = Math.sin(q) * w; col = i % 2 ? a : a2; }
    else if (kind === 'cross') op = { split: i % 6 === 0 ? 1 : 0 };
    else if (kind === 'spiral') { const w = sp * (i / n), k = q * petals + turn; vx = Math.cos(k) * w; vy = Math.sin(k) * w; col = i % 2 ? a : a2; }
    else if (kind === 'heart') { vx = sp * .062 * 16 * Math.sin(q) ** 3; vy = -sp * .062 * (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)); op = { g: .07 }; life = 1.8; }
    else if (kind === 'star') { const w = sp * (.55 + .45 * Math.abs(((q * 5 / TAU) % 1) * 2 - 1)); vx = Math.cos(q + turn) * w; vy = Math.sin(q + turn) * w; op = { g: .08 }; }
    else if (kind === 'rose') { const w = sp * (.35 + .65 * Math.abs(Math.cos(q * petals / 2))); vx = Math.cos(q) * w; vy = Math.sin(q) * w; col = i % 3 ? a : a2; }
    else if (kind === 'strobe') { op = { tw: 14 }; life = 2; }
    spark(x, y, vx, vy, col, life, op); }
  if (!o.quiet) { glows.push({ x, y, col: a, t: 0, r: .34 * power }); if (!reduced) { flash = Math.max(flash, soft() ? .25 : .6); flashCol = a; } }
  if (soft()) audio.chime(pick([523, 587, 659, 784, 880]), { gain: .3, pan: clamp(x * 2 - 1, -1, 1) }); else if (!o.mute) { audio.boom({ size: .5 + power * .6, pan: clamp(x * 2 - 1, -1, 1), gain: o.gain ?? .7 }); if (R() < .4) audio.crackle({ delay: .3, gain: .35, sec: 1.2 }); }
}
function rocket(x, y, o = {}) { const T1 = o.time || .75 + R() * .35; if (soft() && !o.done) { if (!o.quiet) burst(x, y, { ...o, power: .7 }); return; } rockets.push({ x0: x + (R() - .5) * .18, y0: WL - .02, x, y, t: 0, T: T1, wob: R() * TAU, o, col: (o.hue || ['#ffe2a0'])[0] }); if (!soft()) audio.whistle(T1, { pan: clamp(x * 2 - 1, -1, 1), gain: .28 }); }
function moveSparks(dt) {
  const c = fx.g; world(c);
  for (const r of rockets) { r.t += dt; const k = clamp(r.t / r.T), e = ease(k), x = mix(r.x0, r.x, e) + Math.sin(r.wob + k * 9) * .004, y = mix(r.y0, r.y, e); c.fillStyle = r.col; c.fillRect(x - .005, y - .008, .01, .02); if (R() < .7) spark(x, y, (R() - .5) * .05, .1 + R() * .08, '#ffb45e', .35, { r: .004 }); if (k >= 1) { if (r.o.done) r.o.done(x, y); else burst(x, y, r.o); } }
  rockets = rockets.filter(r => r.t < r.T);
  for (const s of sparks) { s.age += dt; const d = Math.exp(-s.drag * dt); s.vx *= d; s.vy = s.vy * d + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; const k = 1 - s.age / s.life; if (k <= 0) continue; if (s.split && k < .55) { s.split = 0; for (let i = 0; i < 6; i++) spark(s.x, s.y, Math.cos(i * TAU / 6) * .16, Math.sin(i * TAU / 6) * .16, '#fff3c4', .7, { r: .005 }); s.age = s.life; } if (s.tw && Math.sin(s.age * s.tw * 3 + s.x * 90) < 0) continue; c.globalAlpha = Math.min(1, k * 1.8); c.fillStyle = s.col; c.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r * 1.15); }
  c.globalAlpha = 1; sparks = sparks.filter(s => s.age < s.life);
}

/* ───────── pictures in the sky: written by fireworks or by drones ───────── */
let show = null, queue = [], shown = null;
const INK = { fire: [[255, 212, 94], [255, 138, 92], [255, 111, 174]], drone: [[125, 220, 255], [240, 246, 255], [255, 212, 94]] };
function form(pts, style, hold, cy = SKY) {
  const n = pts.pts.length / 2, dots = [], S = pts.scale, groups = clamp(Math.round(n / 160), 3, 6);
  for (let i = 0; i < n; i++) { const x = .5 + pts.pts[i * 2] * S, y = cy - pts.pts[i * 2 + 1] * S; dots.push({ tx: x, ty: y, x: 0, y: 0, a: 0, col: `rgb(${pts.col[i * 3]},${pts.col[i * 3 + 1]},${pts.col[i * 3 + 2]})`, ph: R() * TAU, k: clamp(Math.floor((x - .5 + S / 2) / S * groups), 0, groups - 1), d: 0, fx: 0, fy: 0, T: 1, ch: pts.ch ? pts.ch[i] : -1 }); }
  const s = { dots, style, t: 0, hold, out: 0 };
  if (style === 'fire' && !soft()) for (let j = 0; j < groups; j++) { const mine = dots.filter(d => d.k === j); if (!mine.length) continue; const cx = mine.reduce((a, d) => a + d.tx, 0) / mine.length, cy = mine.reduce((a, d) => a + d.ty, 0) / mine.length; mine.forEach(d => { d.d = 1e9; }); setTimeout(() => { if (show !== s) return; rocket(cx, cy, { time: .8, done: (x, y) => { mine.forEach(d => { d.d = s.t; d.fx = x; d.fy = y; d.T = .7 + R() * .7; }); burst(x, y, { n: 36, power: .8, kind: 'peony' }); } }); }, j * 260); }
  else { dots.sort((a, b) => a.tx - b.tx).forEach((d, i) => { const left = i < n / 2; d.fx = left ? -.12 - R() * .1 : 1.12 + R() * .1; d.fy = WL - .15 - R() * .3; d.d = .1 + (left ? i : n - i) / n * 1.8 + R() * .2; d.T = 2 + R() * .5; }); audio.whoosh({ sec: 2.4, gain: .5 }); audio.whoosh({ sec: 2.4, gain: .4, delay: 1 }); }
  return s;
}
function stepShow(dt) {
  if (!show) { if (queue.length) show = queue.shift()(); return; }
  const s = show; s.t += dt; const c = g, ready = s.t > 4 + s.hold;
  if (ready && !s.out) { s.out = s.t; if (s.style === 'fire' && !queue.length) for (const d of s.dots) if (d.a) spark(d.x, d.y, (R() - .5) * .16, -.05 - R() * .12, d.col, 1.2 + R(), { r: .006 }); audio.whoosh({ sec: 1.2, gain: .3 }); }
  world(c); c.globalCompositeOperation = 'source-over'; world(fx.g); let gone = true;
  // the whole photograph develops behind the lights, nothing cut off
  if (s.pic) { const p = s.pic, a = clamp((s.t - 2.2) / 1.6) * (s.out ? clamp(1 - (s.t - s.out) * 1.4) : 1); if (a > 0) { c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(.5 - p.w / 2 - .012, p.cy - p.h / 2 - .012, p.w + .024, p.h + .024); c.drawImage(p.c, .5 - p.w / 2, p.cy - p.h / 2, p.w, p.h); c.globalAlpha = 1; } s.veil = a; }
  if (s.chars && s.out) for (const q of s.chars) q.on = false;
  for (const d of s.dots) {
    const k = (s.t - d.d) / d.T; if (k <= 0) { gone = false; continue; } let x, y, a = 1; const e = s.style === 'fire' && !soft() ? ease(clamp(k)) : inout(clamp(k));
    x = mix(d.fx, d.tx, e); y = mix(d.fy, d.ty, e); if (s.style !== 'fire' || soft()) y -= Math.sin(clamp(k) * Math.PI) * .12; else y -= Math.sin(clamp(k) * Math.PI) * .03; d.a = 1; d.x = x; d.y = y;
    if (s.out) { const q = s.t - s.out; if (s.style === 'fire') a = clamp(1 - q * 2.5); else { const v = Math.max(0, q - (d.ph / TAU) * .8); y -= v * v * .35; x += (d.tx - .5) * v * v * .6; a = clamp(1.6 - v * .8); d.y = y; } if (a > 0 && y > -.3) gone = false; else continue; } else gone = false;
    if (d.ch >= 0 && k >= 1 && !s.out) { s.chars[d.ch].on = true; continue; } if (s.veil) a *= 1 - s.veil; a *= .82 + .18 * Math.sin(time * 5 + d.ph); if (k < 1 && s.style === 'fire' && R() < .5) { fx.g.fillStyle = d.col; fx.g.fillRect(x - .003, y - .003, .006, .006); }
    c.globalAlpha = a; c.fillStyle = d.col; c.fillRect(x - .0052, y - .0058, .0104, .0116);
  }
  c.globalAlpha = 1; if (s.out && gone) { show = null; if (!queue.length && s.last) s.last(); }
}
/** A long message is set in real type, line by line, so that every letter stays readable. */
function typeset(text) {
  const words = text.split(' ').flatMap(w => { const g = graphemes(w), o = []; for (let i = 0; i < g.length; i += 22) o.push(g.slice(i, i + 22)); return o; }), wide = g => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) ? 2 : 1, len = w => w.reduce((a, g) => a + wide(g), 0); let best = null;
  for (let cols = 12; cols <= 26; cols++) { const lines = []; let cur = [], n = 0; for (const w of words) { const l = len(w); if (cur.length && n + 1 + l > cols) { lines.push(cur); cur = []; n = 0; } if (cur.length) { cur.push(' '); n++; } cur.push(...w); n += l; } if (cur.length) lines.push(cur); const long = Math.max(...lines.map(len)), size = Math.min(.9 / (long * .6), .42 / (lines.length * 1.2)); if (!best || size > best.size) best = { size, lines }; }
  const chars = [], pts = [], col = [], ch = [], ink = INK.fire; best.lines.forEach((l, j) => { let x = -len(l) / 2; const y = (j - (best.lines.length - 1) / 2) * best.size * 1.2; for (const g of l) { const w = wide(g), cx = (x + w / 2) * best.size * .6; x += w; if (g === ' ') continue; const f = clamp(cx / .9 + .5) * 1.99, a = ink[f | 0], b = ink[(f | 0) + 1], c = a.map((v, i) => Math.round(mix(v, b[i], f % 1))); for (let q = 0; q < 6; q++) { pts.push(cx + (R() - .5) * best.size * .4, -y - .035 + (R() - .5) * best.size * .6); col.push(...c); ch.push(chars.length); } chars.push({ g, x: .5 + cx, y: SKY + .035 + y, col: `rgb(${c.map(v => Math.round(mix(v, 255, .35)))})`, on: false }); } });
  return { pts, col, ch, chars, size: best.size, scale: 1 };
}
function sayInSky(text, style, last) { clearSky(); const s0 = cleanText(text), n = graphemes(s0).length; if (!n) return; queue.push(() => { const p = n > 26 ? typeset(s0) : textPoints(s0, n > 16 ? 2600 : 1600, { box: [.9, .46], gap: n > 16 ? .0072 : .0085, ink: INK[style], style: 'fill', seed: 7, max: MAX }), s = form(p, style, 6 + n * .07); s.chars = p.chars; s.size = p.size; s.last = last; return s; }); shown = { text, style }; }
/** Characters show light, not colour: stretch the tones and lift local contrast, so faces and edges stay visible. */
function develop(c) {
  const w = c.width, h = c.height, q = c.getContext('2d'), im = q.getImageData(0, 0, w, h), d = im.data, n = w * h, L = new Float32Array(n), hist = new Uint32Array(256), sw = 14, sh = Math.max(2, Math.round(14 * h / w)), sum = new Float32Array(sw * sh), cnt = new Float32Array(sw * sh);
  for (let i = 0; i < n; i++) { L[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]; hist[L[i] | 0]++; const b = (Math.floor(i / w) * sh / h | 0) * sw + ((i % w) * sw / w | 0); sum[b] += L[i]; cnt[b]++; }
  let lo = 0, hi = 255, a = 0; while (lo < 200 && (a += hist[lo]) < n * .03) lo++; a = 0; while (hi > lo + 30 && (a += hist[hi]) < n * .03) hi--;
  for (let i = 0; i < n; i++) { const x = clamp((i % w + .5) * sw / w - .5, 0, sw - 1.001), y = clamp((Math.floor(i / w) + .5) * sh / h - .5, 0, sh - 1.001), X = x | 0, Y = y | 0, fx = x - X, fy = y - Y, m = b => sum[b] / cnt[b], k = Y * sw + X, avg = mix(mix(m(k), m(k + 1), fx), mix(m(k + sw), m(k + sw + 1), fx), fy), v = clamp((L[i] - lo) / (hi - lo)), o = clamp(.52 * v + .24 + (L[i] - avg) / 255 * 2.1, .05, 1) ** 1.35, z = o * 255 / Math.max(12, L[i]); d[i * 4] = d[i * 4] * z; d[i * 4 + 1] = d[i * 4 + 1] * z; d[i * 4 + 2] = d[i * 4 + 2] * z; }
  q.putImageData(im, 0, 0);
}
function drawInSky(pic, style, last) { clearSky(); const k = Math.min(1, 640 / Math.max(pic.width, pic.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k)); c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); develop(c); queue.push(() => { const box = [.9, .72], cy = .88, z = Math.min(box[0] / c.width, box[1] / c.height), s = form(imagePoints(c, 1800, { box, gap: .0085, whole: true }), style, 8, cy); s.pic = { c, w: c.width * z, h: c.height * z, cy }; s.last = last; return s; }); }
function clearSky() { queue = []; if (show) { for (const d of show.dots) if (d.a && R() < .3) spark(d.x, d.y, (R() - .5) * .1, R() * .1, d.col, .8); show = null; } }

/* ───────── gifts in links: #a + version, style, city, text, checksum ───────── */
function makeLink(text, style) { const b = [1, style === 'drone' ? 1 : 0, city, ...new TextEncoder().encode(cleanText(text)).slice(0, 240)]; return (framed || !location.protocol.startsWith('http') ? PUBLIC : location.origin + location.pathname) + '#a' + b64(new Uint8Array([...b, crc8('a', b)])); }
function readLink() { const h = location.hash; if (!/^#a[\w-]{6,400}$/.test(h)) return null; const b = unb64(h.slice(2)); if (!b || b.length < 5 || b[0] !== 1 || crc8('a', b.subarray(0, -1)) !== b[b.length - 1] || b[2] >= CITIES.length) return null; try { const text = cleanText(new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(3, -1))); return text ? { text, style: b[1] ? 'drone' : 'fire', city: b[2] } : null; } catch (e) { return null; } }

/* ───────── camera ───────── */
const cam = { v: null, stream: null, run: 0, small: layer(), old: null };
cam.small.c.width = 36; cam.small.c.height = 48;
async function camOn() { if (cam.v) return true; const id = ++cam.run; try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); if (id !== cam.run) { s.getTracks().forEach(x => x.stop()); return false; } const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = s; cam.stream = s; await v.play(); if (id !== cam.run) return false; cam.v = v; return true; } catch (e) { if (id === cam.run) { camOff(); toast(t.cam); } return false; } }
function camOff() { cam.run++; if (cam.stream) cam.stream.getTracks().forEach(x => x.stop()); cam.stream = cam.v = cam.old = null; }
const cover = (c, w, h) => { const v = cam.v, a = v.videoWidth / v.videoHeight, W = a > w / h ? h * a : w, H = a > w / h ? h : w / a; c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(v, (w - W) / 2, (h - H) / 2, W, H); c.restore(); };
function drawCam() { if (!cam.v || !cam.v.videoWidth) return; world(g); g.save(); g.beginPath(); g.rect(0, 0, 1, WL); g.clip(); g.globalAlpha = .8; cover(g, 1, WL); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, CH * .2 - .13, 1, .33); g.restore(); }

/* ───────── the twelve ───────── */
const sing = (m, o) => audio.music.note(m, o), PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const glyph = (s, x, y, size, col) => big(g, s, x, y, size, col, `700 1000px ${MONO}`);
const TOYS = [
  { open: () => writeSheet('') },
  { down(x, y) { rocket(x, Math.min(y, WL - .3), { time: .45 + R() * .2 }); } },
  { async start() { this.on = await camOn(); }, n: 0,
    step(dt) { if (!cam.v || !cam.v.videoWidth || ++this.n % 2) return; const s = cam.small; cover(s.g, 36, 48); const d = s.g.getImageData(0, 0, 36, 48).data, L = new Uint8Array(36 * 48); for (let i = 0; i < L.length; i++) L[i] = (d[i * 4] + d[i * 4 + 1] * 2 + d[i * 4 + 2]) >> 2; const o = cam.old; cam.old = L; if (!o) return; let made = 0; for (let k = 0; k < 300 && made < 26; k++) { const i = R() * L.length | 0; if (Math.abs(L[i] - o[i]) > 34) { made++; const x = (i % 36 + .5) / 36, y = (Math.floor(i / 36) + .5) / 48 * WL; spark(x, y, (R() - .5) * .2, -.08 - R() * .15, pick(HUES[(time | 0) % HUES.length]), 1 + R() * .6, { r: .009 }); } } if (made > 14 && time > (this.next || 0)) { this.next = time + .22; sing(pick(PENTA), { gain: .5, voice: 'glass' }); } },
    down(x, y) { burst(x, y); } },
  { open: () => writeSheet(greeting(lang)) },
  { on: 0, down(x, y) { this.on = 1; this.move(x, y); }, move(x, y) { if (!this.on) return; const h = HUES[(x * 7.9 | 0) % HUES.length]; for (let i = 0; i < 7; i++) spark(x, y, (R() - .5) * .22, (R() - .5) * .22, pick(h), .9 + R() * .9, { r: .008, g: .06 }); const k = clamp(Math.floor((1 - y / WL) * PENTA.length), 0, PENTA.length - 1); if (k !== this.k || time > this.at + .3) { this.k = k; this.at = time; sing(PENTA[k], { gain: .75, voice: 'glass', dur: .8 }); } this.x = x; this.y = y; }, up() { if (this.on && time - this.at < .5) burst(this.x, Math.min(this.y, WL - .2), { power: .7, n: 60 }); this.on = 0; } },
  { async start() { this.t = 0; this.st = 0; if (await camOn()) this.st = 1; }, step(dt) { if (this.st !== 1) return; this.t += dt; const n = 4 - Math.ceil(this.t); if (n > 0 && n !== this.n) { this.n = n; audio.tick({ gain: .8 }); } if (n > 0) this.show = n; else this.snap(); }, draw() { if (this.st === 1 && this.n > 0) big(g, String(this.n), .5, 1, .5, '#fff'); },
    snap() { const c = document.createElement('canvas'); c.width = 300; c.height = 380; if (!cam.v?.videoWidth) return; cover(c.getContext('2d'), 300, 380); this.st = 2; flash = .8; flashCol = '#fff'; camOff(); drawInSky(c, 'drone', null); actions([[t.again, () => play(5)]]); }, stop() { this.st = 0; this.n = 0; } },
  { start() { this.t = -1.2; this.hit = 0; this.i = -1; this.ok = 1; this.eaten = new Set(); extra = `0/12 ${t.grapes}`; }, pos: i => [.5 + ((i % 4) - 1.5) * .15 + (Math.floor(i / 4) % 2 ? .035 : -.035), .68 + Math.floor(i / 4) * .15],
    step(dt) { this.t += dt; const i = Math.floor(this.t / 1.7); if (i !== this.i && i >= 0 && i < 12) { this.i = i; this.ok = 0; audio.bell({ gain: .8 }); flash = .3; flashCol = '#ffd45e'; } if (i >= 13 && !this.end) { this.end = 1; for (let k = 0; k < this.hit; k++) setTimeout(() => cur === 6 && burst(.15 + R() * .7, .55 + R() * .4), k * 170); if (!soft()) audio.cheer({ gain: .5 }); actions([[t.again, () => play(6)]]); } },
    draw() { for (let i = 0; i < 12; i++) if (!this.eaten.has(i)) { const [x, y] = this.pos(i), p = !this.ok ? 1 + .12 * Math.sin(time * 14) : 1; world(g); g.beginPath(); g.ellipse(x, y, .05 * p, .056 * p, 0, 0, TAU); g.fillStyle = this.ok ? '#3d6b2a' : '#8fdc5a'; g.fill(); g.strokeStyle = '#dcffb8'; g.lineWidth = .006; g.stroke(); g.fillStyle = '#f4ffe6'; g.fillRect(x - .02, y - .028, .012, .012); } },
    down(x, y) { if (this.ok || this.i < 0 || this.i > 11) return; for (let i = 0; i < 12; i++) { const [a, b] = this.pos(i); if (!this.eaten.has(i) && Math.hypot(x - a, y - b) < .075) { this.eaten.add(i); this.ok = 1; this.hit++; extra = `${this.hit}/12 ${t.grapes}`; sing(72 + this.hit, { gain: .6 }); burst(a, b, { n: 30, power: .4, hue: ['#b7f27a', '#c08bff'], quiet: 1, mute: 1 }); break; } } }, stop() { this.end = 0; } },
  { start() { this.x = .5; this.tx = .5; this.n = 0; this.t = 0; this.drops = []; this.end = 0; extra = `0 ${t.score}`; }, down(x) { this.tx = x; }, move(x) { this.tx = x; },
    step(dt) { this.t += dt; this.x = mix(this.x, clamp(this.tx, .1, .9), 1 - Math.exp(-dt * 16)); if (this.t < 30 && R() < dt * (3 + this.t * .14)) this.drops.push({ x: .08 + R() * .84, y: .56, v: .32 + R() * .25 + this.t * .008, s: pick(soft() ? ['$', 'o', '*'] : ['$', '$', 'o', 'o', '*']) }); for (const d of this.drops) { d.y += d.v * dt; if (d.y > 1.29 && d.y < 1.36 && Math.abs(d.x - this.x) < .11) { d.y = 9; this.n += d.s === '*' ? 5 : 1; extra = `${this.n} ${t.score}`; sing(PENTA[this.n % PENTA.length], { gain: .5 }); for (let i = 0; i < 6; i++) spark(d.x, 1.29, (R() - .5) * .3, -.2 * R(), '#ffd45e', .5); } } this.drops = this.drops.filter(d => d.y < WL); if (this.t > 32 && !this.end) { this.end = 1; for (let k = 0; k < Math.min(14, 2 + this.n / 4); k++) setTimeout(() => cur === 7 && burst(.12 + R() * .76, .56 + R() * .35, { hue: HUES[0] }), k * 180); actions([[t.again, () => play(7)]]); } },
    draw() { for (const d of this.drops) glyph(d.s, d.x, d.y, .085, d.s === '$' ? '#ffd45e' : d.s === 'o' ? '#d79a62' : '#fff'); world(g); g.beginPath(); g.moveTo(this.x - .12, 1.3); g.bezierCurveTo(this.x - .1, 1.42, this.x + .1, 1.42, this.x + .12, 1.3); g.closePath(); g.fillStyle = '#29426b'; g.fill(); g.strokeStyle = '#e8f1ff'; g.lineWidth = .009; g.stroke(); } },
  { async start() { this.on = await mic.start(); this.next = 0; this.x = .1; if (!this.on && cur === 8) toast(t.mic); }, step(dt) { if (!this.on) return; const l = mic.level(), hz = mic.pitch(); this.l = l; if ((hz > 60 || l > .35) && time > this.next) { this.next = time + .3; this.x = (this.x + .13) % .84; const k = hz > 60 ? clamp((Math.log2(hz) - 6.6) / 3) : l; rocket(.08 + this.x, mix(1.02, .56, k), { time: .4, power: .5 + l * .8, hue: HUES[k * 7.9 | 0], gain: .25 }); } }, draw() { if (!this.on) return; world(g); for (let i = 0; i < 24; i++) { const h = .01 + (this.l || 0) * .12 * (.4 + .6 * Math.abs(Math.sin(i * 1.7 + time * 9))); g.fillStyle = HUES[i % 8][0]; g.fillRect(.14 + i * .03, WL - h, .018, h); } }, down(x, y) { rocket(x, Math.min(y, WL - .3), { time: .4 }); }, stop() { mic.stop(); this.on = 0; } },
  { start() { this.w = []; }, down(x) { this.on = 1; this.x = x - .03; this.move(x); }, move(x) { if (!this.on) return; const s = Math.sign(x - this.x) || 1; while (Math.abs(x - this.x) > .016 && this.w.length < 170) { this.x += s * .016; this.w.push({ x: this.x + (R() - .5) * .01, t: 0, h: .16 + R() * .16, ph: R() * TAU }); if (this.w.length % 4 === 0) { audio.rustle({ sec: .3, gain: .5 }); sing(pick(PENTA), { gain: .35 }); } } }, up() { this.on = 0; if (this.w.length > 110 && !this.done) { this.done = 1; for (let i = 0; i < 6; i++) setTimeout(() => cur === 9 && burst(.12 + R() * .76, .6 + R() * .25, { kind: 'willow', hue: HUES[0] }), i * 260); } },
    step(dt) { for (const s of this.w) s.t = Math.min(1, s.t + dt * .7); }, draw() { world(g); for (const s of this.w) { const h = s.h * ease(s.t), b = Math.sin(time * 1.3 + s.x * 9 + s.ph * .3) * .025 * h / .2; g.strokeStyle = '#d9a63f'; g.lineWidth = .0055; g.beginPath(); g.moveTo(s.x, WL); g.quadraticCurveTo(s.x, WL - h * .6, s.x + b, WL - h); g.stroke(); if (s.t > .5) { g.fillStyle = '#ffe08a'; for (let i = 0; i < 4; i++) { g.fillRect(s.x + b - .011, WL - h + i * .014, .008, .009); g.fillRect(s.x + b + .003, WL - h + i * .014 + .006, .008, .009); } } } }, stop() { this.done = 0; } },
  { start() { this.lit = []; this.done = 0; extra = '0/12'; }, at: i => { const a = i / 12 * TAU - Math.PI / 2; return [.5 + Math.cos(a) * .34, .93 + Math.sin(a) * .32]; }, down(x, y) { for (let i = 0; i < 12; i++) { const [a, b] = this.at(i); if (!this.lit.includes(i) && Math.hypot(x - a, y - b) < .09) { this.lit.push(i); extra = `${this.lit.length}/12`; sing(PENTA[i % PENTA.length], { gain: .8, dur: 1.4 }); for (let k = 0; k < 14; k++) spark(a, b - .05, (R() - .5) * .16, -R() * .2, '#ffd45e', .8); if (this.lit.length === 12) { this.done = 1; audio.bell({ gain: .8 }); this.lit.forEach((c, k) => setTimeout(() => cur === 10 && burst(...this.at(c), { n: 50, power: .6, gain: .3 }), 400 + k * 150)); actions([[t.again, () => play(10)]]); } break; } } },
    draw() { world(g); for (let i = 0; i < 12; i++) { const [x, y] = this.at(i), on = this.lit.includes(i); g.fillStyle = on ? '#e9c98c' : '#a9b8de'; g.fillRect(x - .018, y - .02, .036, .075); g.fillStyle = '#fff'; g.fillRect(x - .002, y - .032, .004, .012); if (on) { const f = .9 + .2 * Math.sin(time * 11 + i); g.beginPath(); g.moveTo(x - .017, y - .042); g.quadraticCurveTo(x - .014, y - .075 * f, x + Math.sin(time * 6 + i) * .004, y - .1 * f); g.quadraticCurveTo(x + .014, y - .075 * f, x + .017, y - .042); g.closePath(); g.fillStyle = '#ffd45e'; g.fill(); g.fillStyle = '#fff'; g.fillRect(x - .005, y - .06, .01, .018); } } } },
  { open: () => citySheet(true) },
];
let cur = -1;
function leave() { if (cur >= 0) TOYS[cur].stop?.(); cur = -1; camOff(); extra = ''; actions([]); hint(''); $('bBack').hidden = true; $('bAR').hidden = framed; }
function play(i) { closeSheet(); leave(); if (TOYS[i].open) { TOYS[i].open(); return; } clearSky(); cur = i; $('bBack').hidden = false; $('bAR').hidden = true; hint(t.h[i]); TOYS[i].start?.(); }

/* ───────── interface ───────── */
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === 'on') e.onclick = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...kids); return e; };
let hintT = 0, toastT = 0; function hint(s) { $('hint').textContent = s; clearTimeout(hintT); } function toast(s) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3200); }
function actions(list) { $('act').replaceChildren(...list.map(([label, on]) => el('button', { on }, label))); }
let back = null, freed = null;
function sheet(name, ...kids) { back = back || document.activeElement; const s = $('sheet'); s.replaceChildren(el('h2', {}, name, el('button', { on: closeSheet, 'aria-label': t.close }, '[x]')), ...kids); s.setAttribute('aria-label', name); s.hidden = false; s.scrollTop = 0; $('act').hidden = true; s.querySelector('button').focus({ preventScroll: true }); }
function closeSheet() { $('sheet').hidden = true; $('sheet').replaceChildren(); $('act').hidden = false; if (freed) { freed(); freed = null; } back?.focus?.({ preventScroll: true }); back = null; }
function menuSheet() {
  sheet(t.menu, el('ol', {}, ...t.m.map(([a, b], i) => el('li', {}, el('button', { on: () => play(i) }, el('i', {}, pad(i + 1)), el('b', {}, a), el('small', {}, b))))),
    el('div', { className: 'row' }, el('button', { on: () => { P.tint = (P.tint + 1) % 4; store.set('tint', P.tint); } }, t.colour), el('button', { on: () => { dense = { 80: 104, 104: 60, 60: 80 }[dense] || 80; store.set('dense', dense); resize(); } }, t.size), el('button', { on: () => citySheet(false) }, t.city)),
    placeRow(), langRow(), el('p', { className: 'dim' }, t.privacy + ' ' + t.geo), ...(framed ? [] : [el('div', { className: 'row' }, el('button', { on: toAR, className: 'hot' }, t.full))]));
}
function placeRow() { const b = el('button', { on: () => { shows = (shows + 1) % 4; store.set('shows', shows); name(); } }), name = () => { b.textContent = `${t.place}: ${t.placeModes[shows]}`; }; name(); return el('div', { className: 'row' }, b, el('button', { on: () => { closeSheet(); find(); } }, 'GPS')); }
const langRow = () => el('div', { className: 'row' }, ...LANGS.map(l => el('button', { on: () => { setLang(l); if (!$('sheet').hidden) { closeSheet(); menuSheet(); } }, 'aria-pressed': String(l === lang) }, l === 'uk' ? 'UA' : l.toUpperCase())));
function writeSheet(first, style = shown?.style || 'fire') {
  const box = el('textarea', { rows: 3, maxLength: MAX, value: first, placeholder: t.write, 'aria-label': t.write, enterKeyHint: 'send' }), kinds = [['fire', t.fire], ['drone', t.drone]].map(([k, n]) => el('button', { on: () => { style = k; mark(); } }, n)), mark = () => kinds.forEach((b, i) => b.setAttribute('aria-pressed', String((i ? 'drone' : 'fire') === style)));
  const go = () => { const s = cleanText(box.value); if (!s) { box.focus(); return; } closeSheet(); leave(); sayInSky(s, style, null); offer(s, style); }; mark(); box.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } };
  sheet(t.m[first ? 3 : 0][0], box, el('div', { className: 'row' }, ...kinds), el('div', { className: 'row' }, el('button', { on: () => { box.value = greeting(lang); } }, t.gen), el('button', { on: () => { $('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const b = await createImageBitmap(f); closeSheet(); leave(); drawInSky(b, style, null); actions([]); } catch (x) { toast('?'); } }; $('file').click(); } }, t.pic)), el('button', { on: go, className: 'hot' }, t.send));
}
function offer(s, style) { const url = makeLink(s, style); actions([[t.link, () => { if (canShareLink()) shareLink(url).then(r => { if (r === 'copied') toast(t.copied); }); else copy(url).then(ok => { toast(ok ? t.copied : url); }); }], [t.again, () => sayInSky(s, style, null)], [t.edit, () => writeSheet(s, style)]]); }
const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
function citySheet(midnight) {
  const now = Date.now(), list = CITIES.map((c, i) => ({ c, i, ms: targetOf(i) - now })); if (midnight) list.sort((a, b) => (a.ms <= 0) - (b.ms <= 0) || (a.ms > 0 ? a.ms - b.ms : b.ms - a.ms)); else list.sort((a, b) => a.c[0].localeCompare(b.c[0], lang));
  sheet(midnight ? t.m[11][0] : t.pick, ...(midnight ? [] : [el('button', { on: () => { closeSheet(); find().then(() => { if (!live) begin(); }); } }, t.near), el('input', { type: 'search', className: 'seek', placeholder: t.city + '…', 'aria-label': t.pick, oninput: e => { const q = plain(e.target.value); for (const b of $('sheet').querySelectorAll('.cities li')) b.hidden = !plain(b.querySelector('b').textContent).includes(q); } })]), el('ol', { className: 'cities' }, ...list.map(({ c, i, ms }) => el('li', {}, el('button', { on: () => { closeSheet(); setCity(i, !midnight); target = targetOf(i); if (live) { burst(.3, .8); setTimeout(() => burst(.7, .75), 300); } else begin(); } }, el('b', {}, c[0]), el('small', {}, ms <= 0 ? t.was : clockText(ms, true)))))));
}
function find() { return new Promise(ok => { if (!navigator.geolocation) { toast(t.locNo); return ok(false); } navigator.geolocation.getCurrentPosition(async p => {
  const { latitude: la, longitude: lo } = p.coords, i = nearest(la, lo), km = distance(i, la, lo); setCity(i); target = new Date(2027, 0, 1).getTime(); let q = null; try { q = await placeAt(la, lo); } catch (e) { /* offline: the nearest big city stays */ }
  if (q) { place = { name: km < 6 && q.pop > 6 ? CITIES[i][0] : q.name, region: q.region, pop: q.pop, own: km > 28 }; if (shows === 3) { shows = lang === 'uk' ? 1 : 0; store.set('shows', shows); } if (place.own) { reveal = 0; paintTown(); } } ok(true); }, () => { toast(t.locNo); ok(false); }, { maximumAge: 6e5, timeout: 9000, enableHighAccuracy: false }); }); }
function setLang(l) { lang = l; t = T[l]; store.set('lang', l); words(); audio.setCalm(soft()); if (live) music(); if (cur >= 0) hint(t.h[cur]); }
const music = () => { if (audio.music.playing) audio.music.stop(.6); audio.music.start(lang === 'uk' ? 'shchedryk' : 'night'); audio.music.intensity(.45); };
let gift = readLink();
function words() { document.documentElement.lang = lang; $('line').textContent = gift ? t.gift : t.line; $('bNear').textContent = gift ? t.open : t.near; $('bGo').textContent = t.go; $('bGo').hidden = !!gift; $('bPick').textContent = t.pick; $('bPick').hidden = !!gift; $('why').textContent = gift ? '' : t.locWhy; $('bMenu').textContent = t.menu; $('bRec').textContent = clip.state === 'recording' ? t.stop : t.rec; $('bPhoto').textContent = t.photo; $('bSound').textContent = audio.muted ? '[×]' : '[♪]'; $('bSound').setAttribute('aria-label', t.sound); $('bBack').setAttribute('aria-label', t.close); $('langs').replaceChildren(...langRow().children); said = ''; }
function begin() { if (live) return; live = true; document.body.dataset.phase = 'live'; time = Math.max(time, 2); reveal = 0; audio.unlock(); audio.setCalm(soft()); music(); clip.warm(); wake(); if (gift) { const q = gift; gift = null; setTimeout(() => { sayInSky(q.text, q.style, null); offer(q.text, q.style); }, 900); } else for (let i = 0; i < 3; i++) setTimeout(() => cur < 0 && rocket(.2 + i * .3, .62 + R() * .2), 700 + i * 380); }
let lock = null; async function wake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* not supported */ } }
$('bNear').onclick = () => { audio.unlock(); if (gift) return begin(); $('bNear').disabled = true; find().then(() => { $('bNear').disabled = false; begin(); }); };
const toAR = () => { if (clip.state === 'recording') return; camOff(); mic.stop(); location.href = 'ar/?lang=' + lang; };
$('bAR').onclick = toAR; $('bAR').hidden = framed; $('bGo').onclick = begin; $('bPick').onclick = () => { audio.unlock(); citySheet(false); }; $('bMenu').onclick = menuSheet; $('bBack').onclick = leave;
$('bSound').onclick = () => { audio.unlock(); audio.setMuted(!audio.muted); words(); };
$('bRec').onclick = async () => { if (clip.state === 'recording') return stopRec(); if (clip.state !== 'idle') return; try { await clip.start(); document.body.dataset.rec = '1'; } catch (e) { toast(t.noRec); } words(); };
async function stopRec() { document.body.dataset.rec = ''; toast(t.busy); try { const r = await clip.stop(); $('toast').hidden = true; result(r.file); } catch (e) { toast(t.noRec); } words(); }
$('bPhoto').onclick = () => clip.photo().then(result, () => toast('…'));
function result(file) { const url = URL.createObjectURL(file), v = file.type.startsWith('video'), m = v ? el('video', { src: url, playsInline: true, loop: true, controls: true, muted: true, autoplay: true }) : el('img', { src: url, alt: '' }); sheet(t.done, m, el('div', { className: 'row' }, ...(canShare(file) ? [el('button', { className: 'hot', on: () => shareFile(file) }, t.share)] : []), el('button', { on: () => downloadFile(file), className: canShare(file) ? '' : 'hot' }, t.save)), ...(canShare(file) ? [el('p', { className: 'dim' }, t.shareHint)] : [])); freed = () => { m.src = ''; URL.revokeObjectURL(url); }; }
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('sheet').hidden) closeSheet(); else if (cur >= 0) leave(); } });
const at = e => [(e.clientX * canvas.width / innerWidth - OX) / U, (e.clientY * canvas.height / innerHeight - OY) / U];
canvas.addEventListener('pointerdown', e => { if (!live) return; if (!$('sheet').hidden) return closeSheet(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } const p = at(e); if (cur < 0) TOYS[1].down(...p); else TOYS[cur].down?.(...p); });
canvas.addEventListener('pointermove', e => { if (live && cur >= 0) TOYS[cur].move?.(...at(e)); }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { if (cur >= 0) TOYS[cur].up?.(); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (clip.state === 'recording') stopRec(); if (cur >= 0 && (cam.stream || mic.on)) leave(); } else { last = performance.now(); if (live) wake(); } });
addEventListener('hashchange', () => { const q = readLink(); if (!q) return; setCity(q.city, false); target = targetOf(city); if (live) { sayInSky(q.text, q.style, null); offer(q.text, q.style); } else { gift = q; words(); } });

/* ───────── the picture ───────── */
const starR = rng(27), stars = Array.from({ length: 90 }, () => [starR() * 3 - 1, starR() * 1.3 - .1, starR() * TAU, starR()]);
let last = performance.now(), nextAuto = 0, tock = 0, party = 0, slow = 0, odd = 0, wasLeft = 1e15;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05); time += dt; slow = mix(slow, raw, .04); cap = slow > .034 ? 900 : slow > .024 ? 1500 : 2200;
  const W = P.pic.width, H = P.pic.height, left = (target - Date.now()) / 1000;
  // midnight in the chosen city
  if (live && left < 10 && left > 0 && Math.ceil(left) !== tock) { tock = Math.ceil(left); audio.tick({ gain: 1 }); if (tock === 10) { leave(); clearSky(); } }
  if (live && left <= 0 && wasLeft > 0 && wasLeft < 60) { party = time + 45; if (!soft()) audio.cheer({ gain: .9 }); audio.bell({ gain: 1 }); if (lang !== 'uk') { audio.music.stop(.2); audio.music.start('auld'); } audio.music.intensity(.9); setTimeout(() => sayInSky(t.wish?.[0] || t.year, 'fire', null), 2500); } wasLeft = left;
  if (time > nextAuto && (cur < 0 || party > time) && !(left < 10 && left > 0)) { const p = party > time; nextAuto = time + (p ? .28 + R() * .3 : soft() ? 2.6 + R() * 2 : 1.5 + R() * 2.2); if (!show && !queue.length) rocket(.1 + R() * .8, .56 + R() * .36, { gain: live ? .5 : 0 }); else if (p || R() < .35) rocket(R() < .5 ? .08 : .92, .98 + R() * .12, { power: .5, n: 50, gain: .25 }); }

  if (++odd % 2) { px(fx.g); fx.g.globalCompositeOperation = 'destination-out'; fx.g.fillStyle = `rgba(0,0,0,${clamp(dt * 2 * 4.2, .09, .5)})`; fx.g.fillRect(0, 0, W, H); fx.g.globalCompositeOperation = 'source-over'; }
  px(g); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); world(g);
  for (const [x, y, p, k] of stars) { const a = .3 + .7 * k * (.5 + .5 * Math.sin(time * (1 + k * 2) + p)); g.fillStyle = `rgba(190,208,255,${a})`; const z = k > .6 ? .011 : .007; g.fillRect(x, y, z, z); }
  drawCam();
  g.globalCompositeOperation = 'lighter'; for (const f of glows) { f.t += dt; const a = (1 - f.t / .9) * (soft() ? .16 : .3); if (a <= 0) continue; const r = f.r * (1 + f.t * .4), q = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); q.addColorStop(0, f.col); q.addColorStop(1, '#000'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(f.x - r, f.y - r, r * 2, r * 2); } glows = glows.filter(f => f.t < .9); g.globalAlpha = 1;
  moveSparks(dt); px(g); g.drawImage(fx.c, 0, 0); g.globalCompositeOperation = 'source-over'; title(dt);
  // the town types itself out from the middle, then answers every burst with light
  reveal = Math.min(1, reveal + dt * .55); px(g); const k = inout(reveal), mid = (OX + U / 2) * SX / P.gw, cols = Math.ceil(W / SX);
  if (reveal < 1) { for (let i = 0; i < cols; i++) { const x = i * SX, d = Math.abs(x - mid) / (W * .5), n = Math.sin(i * 78.2) * .06; if (d + n < k * 1.12) g.drawImage(town.c, x, 0, SX, H, x, 0, SX, H); } } else g.drawImage(town.c, 0, 0);
  flash = Math.max(0, flash - dt * 1.5); if (flash > .02 && reveal > .6) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = flash; g.drawImage(town.c, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  // blinking windows
  world(g); for (let i = 0; i < 9; i++) { const q = Math.floor(time * .7 + i * .37), a = Math.sin(q * 91.7 + i * 47) * 43758.5; if (reveal === 1) { g.fillStyle = '#ffe9a8'; g.fillRect(Math.round((a - Math.floor(a)) * 60) / 60, WL - .02 - (i % 3) * .018, .007, .01); } }
  // water
  const wy = Math.round((OY + WL * U) * SY / P.gh); px(g); g.fillStyle = '#000'; g.fillRect(0, wy, W, H - wy); for (let y = 0; wy + y < H; y += 2) { const d = y / Math.max(1, H - wy), sy = wy - 2 - y * 1.9; if (sy < 0) break; g.globalAlpha = .5 * (1 - d) ** 1.5 + .05; g.drawImage(P.pic, 0, sy, W, 2, Math.sin(time * 1.7 + y * .55) * (1 + d * 5), wy + y, W, 2); } g.globalAlpha = .5; g.fillStyle = '#5a7bb0'; g.fillRect(0, wy, W, 1); g.globalAlpha = 1;
  stepShow(dt); if (cur >= 0) { TOYS[cur].step?.(dt); if (cur >= 0) TOYS[cur].draw?.(); }
  if (live && left < 10 && left > 0) big(g, String(Math.ceil(left)), .5, .82, .5 * (1 + .25 * (left % 1)), '#fff3c4');
  // quiet space under the small print
  world(g); g.globalAlpha = .9; g.fillStyle = '#000'; g.fillRect(.34, CH * .9 - .024, .32, .048); if (label()) g.fillRect(.17, 1.522, .66, .04); g.fillRect(.18, .449, .64, extra ? .108 : .052); g.globalAlpha = 1;
  overlay(); P.draw(time); clip.frame(); if (clip.full && clip.state === 'recording') stopRec();
  if (self.__a) { self.__a.frames++; }
}
P.tint = clamp(+(store.get('tint') || 0) | 0, 0, 3); const saved = CITIES.findIndex(c => c[0] === store.get('city')); city = gift ? gift.city : saved >= 0 ? saved : byZone(); target = targetOf(city);
if (query.has('dev')) self.__a = { frames: 0, play, setCity: i => { setCity(i); target = targetOf(i); }, sayInSky, burst, T: TOYS, get show() { return show; }, get cur() { return cur; }, makeLink, nearest, CITIES, get slow() { return slow; }, get place() { return place; } };
if (!framed && !query.has('dev') && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 80); }); words(); resize(); requestAnimationFrame(frame);
