// contract.js — FROZEN shared definitions for "Dvanásť" (Twelve). Owner: architect. Nobody else edits this file.
// Prose rules and every module API: ../../CONTRACT.md. Plain ES module, no dependencies, safe in workers and in Node.
export const VERSION = '1.0.0';
export const SIGNATURE = 'by Filip K. IMMPIX';       // burned into every clip and photo: centred, 10 % above the bottom edge
export const YEAR = 2027;

/* ───────── the twelve ───────── */
// id = file name in js/games/. hour = position on the clock. cam = camera it asks for (null = none).
export const GAMES = Object.freeze([
  { hour: 12, id: 'obloha',     cam: 'environment' },  // write text / emoji / photo -> drones or fireworks draw it in the sky
  { hour: 1,  id: 'ohnostroj',  cam: 'environment' },  // procedural fireworks, never the same twice; breed; gift; bloom mode
  { hour: 2,  id: 'stretnutie', cam: 'user' },         // you from 2026 stand next to you: wave goodbye or hug
  { hour: 3,  id: 'pozdrav',    cam: 'user' },         // your movement travels in a link and comes back as a figure of light
  { hour: 4,  id: 'dirigent',   cam: 'user' },         // conduct fireworks and music with your hands
  { hour: 5,  id: 'sosovica',   cam: 'environment' },  // catch lentils, avoid the hen
  { hour: 6,  id: 'pozy',       cam: 'user' },         // 12 poses -> your 2027 calendar
  { hour: 7,  id: 'uvas',       cam: null },           // the VAR of the grapes (imported video)
  { hour: 8,  id: 'spev',       cam: 'environment' },  // hum, lanterns light up and rise (Auld Lang Syne)
  { hour: 9,  id: 'siatie',     cam: null },           // calm: lamp + sowing grain at a distance (UA)
  { hour: 10, id: 'kruh',       cam: null },           // several phones, light runs from face to face
  { hour: 11, id: 'polnoc',     cam: 'environment' },  // where midnight is right now; the year 2027 above your home
]);
export const LANGS = Object.freeze(['sk', 'en', 'es', 'uk']);

/* ───────── deterministic randomness ───────── */
export function hash32(str) { let h = 2166136261 >>> 0; const s = String(str); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; }
export function rng(seed) { let s = (typeof seed === 'number' ? seed : hash32(seed)) >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function freshSeed() { const a = new Uint32Array(2); (globalThis.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : (a[0] = Math.random() * 2 ** 32, a[1] = Date.now()); return (a[0] ^ a[1]) >>> 0; }

/* ───────── geometry (same conventions as Hviezdna noc) ───────── */
// "view units": the short side of the canvas is 1; view = [a,1] landscape or [1,1/a] portrait; origin BOTTOM-LEFT, y up.
export function viewOf(w, h) { const a = w / h; return a >= 1 ? [a, 1] : [1, 1 / a]; }
export function fitOf(view, sw, sh) { const va = view[0] / view[1], sa = sw / sh; return va > sa ? [1, sa / va] : [va / sa, 1]; }
export function cropOf(fit, sw, sh) { const cw = sw * fit[0], ch = sh * fit[1]; return { sx: (sw - cw) / 2, sy: (sh - ch) / 2, sw: cw, sh: ch }; }
// World = cylinder around the viewer: az to the right, el up, radians. pan and focal come from FrameInfo.
export function worldOf(p, f) { return [(p[0] - f.view[0] / 2 - f.pan[0]) / f.focal, (p[1] - f.view[1] / 2 - f.pan[1]) / f.focal]; }
export function screenOf(w, f) { return [w[0] * f.focal + f.view[0] / 2 + f.pan[0], w[1] * f.focal + f.view[1] / 2 + f.pan[1]]; }
// The part of the screen that ends up in the 9:16 clip (view units), and inside it the part no story/TikTok UI covers.
export function clipRect(view) { const a = 9 / 16, va = view[0] / view[1]; const w = va > a ? view[1] * a : view[0], h = va > a ? view[1] : view[0] / a; return { x: (view[0] - w) / 2, y: (view[1] - h) / 2, w, h }; }
export function safeRect(view) { const c = clipRect(view); return { x: c.x + c.w * .07, y: c.y + c.h * .20, w: c.w * .86, h: c.h * .66 }; }

/* ───────── quality ───────── */
export const TIERS = Object.freeze([
  { name: 'low',  canvasShort: 540,  points: 14000, stars: 260, bloom: 1, clipW: 720,  clipBps: 6e6 },
  { name: 'mid',  canvasShort: 720,  points: 30000, stars: 480, bloom: 2, clipW: 720,  clipBps: 8e6 },
  { name: 'high', canvasShort: 1080, points: 60000, stars: 800, bloom: 3, clipW: 1080, clipBps: 12e6 },
]);
export const FLASH_MAX_HZ = 3;                          // photosensitivity: never more than 3 full-field flashes per second

/* ───────── bus ───────── */
// 'toast' {text, ms?} · 'ori:state' {state} · 'seg:status' {state, progress?} · 'body:status' {state:'loading'|'ready'|'error', progress?}
// 'quality:tier' {tier} · 'clip:state' {state:'idle'|'recording'|'finalizing', seconds?} · 'audio:state' {state} · 'lang' {lang} · 'quiet' {on}
export const bus = (() => { const m = new Map(); return {
  on(n, f) { if (!m.has(n)) m.set(n, new Set()); m.get(n).add(f); return () => m.get(n).delete(f); },
  emit(n, d) { const s = m.get(n); if (s) for (const f of [...s]) { try { f(d); } catch (e) { console.error(e); } } },
}; })();
export function asset(path) { return new URL('../' + path, import.meta.url).href; }

/* ───────── link types (js/core/link.js) ───────── */
export const LINK = Object.freeze({ SKY: 's', FIREWORKS: 'f', MOTION: 'm', SEED: 'g', SOW: 'z', RING: 'k' });
export const LINK_MAX = 3000;                           // characters of the whole URL
