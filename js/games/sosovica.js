// sosovica.js — "Šošovica a sliepka": lentils of warm light rain down, a clay bowl turns them into coins, a dignified hen
// carries the luck away, a clay pig digs forward and keeps what you tip into it. The same seed gives every friend the same round.
import { LINK, rng } from '../contract.js';

const TAU = Math.PI * 2, STEP = 1 / 120, ROUND = 45, CAP = 22, MAXN = 200, RIM = .155, GROUND = -.385;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// [shade, body, light through the edge]
const LENTILS = [['#4b5a2c', '#8c9a4c', '#e4dc8c'], ['#7d3a14', '#d9722c', '#ffc27a'], ['#4a2c1a', '#94603a', '#eab07a'], ['#8a6420', '#dcae48', '#fff0b0'], ['#39452f', '#66774c', '#c9cf92']];
const LIGHT = [[1, .86, .42], [1, .58, .24], [1, .66, .36], [1, .82, .4], [.92, .88, .46]];

/* ───────── the round: a pure function of the seed ───────── */
export function level(seed) {
  const R = rng(seed), L = [], hens = []; let t = .6, x = .3 + .4 * R(), last = -1;
  const add = (tt, xx, v) => { if (tt < ROUND - 2.2) L.push({ t: tt, x: clamp(xx, .1, .9), v, sw: (R() - .5) * .05, ph: R() * TAU, spin: (R() < .5 ? -1 : 1) * (1.5 + 3 * R()), c: R() * 5 | 0, r: .023 + .006 * R() }); };
  while (t < ROUND - 3) {
    let k = R() * 5 | 0; if (k === last) k = (k + 1) % 5; last = k; const p = t / ROUND, v = .62 + .3 * p, gap = mix(.40, .25, p), n = 9 + (R() * 5 | 0), to = .12 + .76 * R(), w = .12 + .16 * R(), f = .5 + R() * .6;
    if (k === 0) for (let i = 0; i < n; i++) { const q = i / n; add(t, x + (to - x) * q * q * (3 - 2 * q), v); t += gap; }                                  // a ribbon that wanders
    else if (k === 1) { const c = clamp(x, .32, .68); for (let i = 0; i < n + 3; i++) { add(t, c + w * 1.3 * Math.sin(i * f), v); t += gap; } }               // a wave
    else if (k === 2) for (let i = 0; i < 3; i++) { const a = .16 + .68 * R(); for (let j = 0; j < 4; j++) add(t + j * .07, a + (R() - .5) * .16, v * (1 + .06 * R())); t += .95 - .25 * p; }   // handfuls
    else if (k === 3) for (let i = 0; i < n; i++) { add(t, i % 2 ? .5 - w - .06 : .5 + w + .06, v * .94); t += gap * 1.25; }                                // two streams
    else for (let i = 0; i < n + 2; i++) { add(t, .12 + .76 * R(), v); t += gap; }                                                                        // plain rain
    x = L.length ? L[L.length - 1].x : x; t += .45;
  }
  for (let i = 0, h = 8 + 3 * R(); i < 3; i++, h += 11 + 3 * R()) hens.push({ t: h, dir: R() < .5 ? 1 : -1, dip: .26 + .48 * R(), low: .02 + .05 * R(), dur: 5.2 - .5 * i });
  return { L, hens };
}

/* ───────── hand-made pictures, y down, unit = short side ───────── */
const path = (g, f) => { g.beginPath(); f(g); };
const lin = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
const rad = (g, x, y, r0, r1, ...c) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };

function drawLentil(g, r, i) { // a lens lit from behind: dark heart, glowing edge
  const [a, b, c] = LENTILS[i]; g.fillStyle = rad(g, -r * .18, -r * .2, r * .05, r * 1.12, b, b, a, b, c); path(g, q => q.arc(0, 0, r, 0, TAU)); g.fill();
  g.strokeStyle = c; g.globalAlpha = .75; g.lineWidth = r * .1; path(g, q => q.arc(0, 0, r * .93, .3, 2.7)); g.stroke();
  g.globalAlpha = .4; g.fillStyle = a; for (let j = 0; j < 9; j++) { const q = j * 2.4, d = r * .72 * Math.sqrt((j + .5) / 9); path(g, z => z.arc(Math.cos(q) * d, Math.sin(q) * d, r * (.05 + .03 * (j % 3)), 0, TAU)); g.fill(); }
  g.globalAlpha = .8; g.fillStyle = '#fff7df'; path(g, q => q.ellipse(-r * .34, -r * .42, r * .26, r * .12, -.6, 0, TAU)); g.fill(); g.globalAlpha = 1;
}
function drawCoin(g, r) {
  g.fillStyle = lin(g, -r, -r, r, r, '#fff0b8', '#efb93f', '#a96a17'); path(g, q => q.arc(0, 0, r, 0, TAU)); g.fill();
  g.fillStyle = lin(g, r, r, -r, -r, '#ffe49a', '#dc9f2f', '#b97a1e'); path(g, q => q.arc(0, 0, r * .8, 0, TAU)); g.fill();
  g.strokeStyle = 'rgba(110,62,10,.75)'; g.lineWidth = r * .13; g.lineCap = 'round';                                              // an ear of grain
  path(g, q => { q.moveTo(0, r * .55); q.lineTo(0, -r * .5); for (let i = 0; i < 3; i++) { const y = r * (.25 - .27 * i); q.moveTo(0, y); q.quadraticCurveTo(-r * .3, y - r * .06, -r * .3, y - r * .3); q.moveTo(0, y); q.quadraticCurveTo(r * .3, y - r * .06, r * .3, y - r * .3); } }); g.stroke();
}
const BR = .168, BE = .036, BD = .142;                    // bowl: rim half-width, rim ellipse, depth
const bowlSide = q => { q.moveTo(-BR, 0); q.bezierCurveTo(-BR * .98, BD * .62, -BR * .62, BD * .93, -.07, BD * .95); q.lineTo(-.066, BD); q.quadraticCurveTo(0, BD * 1.09, .066, BD); q.lineTo(.07, BD * .95); q.bezierCurveTo(BR * .62, BD * .93, BR * .98, BD * .62, BR, 0); };
function drawBowlBack(g) {
  g.fillStyle = lin(g, 0, -BE, 0, BE, '#5a3420', '#8a5733', '#c58a58'); path(g, q => q.ellipse(0, 0, BR, BE, 0, 0, TAU)); g.fill();
  g.strokeStyle = lin(g, -BR, 0, BR, 0, '#fff3da', '#d9b98f', '#8f6a48'); g.lineWidth = .009; path(g, q => q.ellipse(0, 0, BR - .003, BE - .002, 0, Math.PI, TAU)); g.stroke();
}
function drawBowlFront(g) {
  g.save(); path(g, q => { bowlSide(q); q.ellipse(0, 0, BR, BE, 0, 0, Math.PI); q.closePath(); }); g.clip();
  g.fillStyle = lin(g, -BR, 0, BR, 0, '#b98a63', '#a4633c', '#8d4c2c', '#6d3620', '#43210f'); g.fillRect(-.2, -.05, .4, .25);                                // bare clay
  g.fillStyle = lin(g, -BR, 0, BR, 0, '#d9c7a8', '#fff6e2', '#eedcbd', '#c3a582', '#7b6048');                                                              // cream glaze that ran down in drops
  path(g, q => { q.moveTo(-.2, -.05); q.lineTo(.2, -.05); q.lineTo(.2, .07); const n = 11; for (let i = n; i > 0; i--) { const x0 = -.18 + .36 * i / n, x1 = -.18 + .36 * (i - 1) / n, d = .092 + .011 * Math.sin(i * 2.3) + .008 * Math.sin(i * 5.1); q.bezierCurveTo(x0 - .004, d + .012, x1 + .006, d + .012, x1, d - .008); } }); g.fill();
  const arc = (y, w, c) => { g.strokeStyle = c; g.lineWidth = w; path(g, q => q.ellipse(0, y - .012, BR * (1 - y * 1.6), BE * (1 + y * 1.2), 0, 0, Math.PI)); g.stroke(); };
  arc(.022, .0035, '#36507d'); arc(.066, .0035, '#36507d'); g.fillStyle = '#b5482e';
  for (let i = -4; i <= 4; i++) { const a = i * .29, x = Math.sin(a) * BR * .95, y = .044 - .012 + BE * Math.cos(a), s = Math.cos(a) * .7 + .3; g.save(); g.translate(x, y); g.scale(s, 1); g.fillStyle = i % 2 ? '#36507d' : '#b5482e';
    if (i % 2) { path(g, q => { q.ellipse(-.006, 0, .009, .0042, .6, 0, TAU); q.ellipse(.006, 0, .009, .0042, -.6, 0, TAU); }); g.fill(); } else { for (let j = 0; j < 5; j++) { path(g, q => q.arc(Math.cos(j * 1.257 - 1.57) * .0068, Math.sin(j * 1.257 - 1.57) * .0068, .0046, 0, TAU)); g.fill(); } g.fillStyle = '#efb93f'; path(g, q => q.arc(0, 0, .0036, 0, TAU)); g.fill(); } g.restore(); }
  g.globalAlpha = .16; g.fillStyle = '#5a3a20'; for (let i = 0; i < 46; i++) { const a = i * 2.39996, d = Math.sqrt(i / 46) * .17; path(g, q => q.arc(Math.cos(a) * d, .06 + Math.sin(a) * d * .5, .0009 + .0008 * (i % 3), 0, TAU)); g.fill(); }   // iron specks
  g.globalAlpha = 1; g.fillStyle = lin(g, 0, .05, 0, BD * 1.05, 'rgba(40,16,8,0)', 'rgba(40,16,8,.5)'); g.fillRect(-.2, .03, .4, .16);
  g.fillStyle = rad(g, -.092, .058, 0, .058, 'rgba(255,255,246,.85)', 'rgba(255,250,232,.28)', 'rgba(255,250,232,0)'); g.save(); g.translate(-.092, .058); g.rotate(.25); g.scale(.42, 1); g.translate(.092, -.058); g.fillRect(-.3, -.05, .4, .25); g.restore();
  g.strokeStyle = 'rgba(255,190,110,.55)'; g.lineWidth = .006; path(g, q => { q.moveTo(BR - .003, .01); q.bezierCurveTo(BR * .96, BD * .62, BR * .6, BD * .92, .07, BD * .94); }); g.stroke(); g.restore();   // warm light from behind
  g.strokeStyle = lin(g, -BR, 0, BR, 0, '#fffaf0', '#fff1d4', '#c79c70'); g.lineWidth = .0105; g.lineCap = 'round'; path(g, q => q.ellipse(0, 0, BR - .003, BE, 0, 0, Math.PI)); g.stroke();
}
function drawPig(g) { // everything but legs and head
  g.strokeStyle = '#a5563c'; g.lineWidth = .009; g.lineCap = 'round'; path(g, q => { q.moveTo(-.13, -.01); q.bezierCurveTo(-.175, -.02, -.17, .03, -.148, .012); q.bezierCurveTo(-.132, -.006, -.172, -.035, -.182, -.022); }); g.stroke();
  const body = q => q.ellipse(0, 0, .14, .096, 0, 0, TAU);
  g.fillStyle = rad(g, -.045, -.05, .01, .2, '#f7c3a4', '#df8f6d', '#b9603f', '#6d2f1e'); path(g, body); g.fill(); g.save(); path(g, body); g.clip();
  g.strokeStyle = '#fbe9cf'; g.lineWidth = .0045; g.globalAlpha = .92;                                                          // slip painting: a vine over the back
  path(g, q => { q.moveTo(-.128, .012); q.bezierCurveTo(-.1, -.075, .08, -.095, .128, -.004); }); g.stroke(); g.fillStyle = '#fbe9cf';
  for (let i = 0; i < 9; i++) { const u = i / 8, x = mix(-.112, .112, u), y = -.052 - .012 * Math.sin(u * Math.PI) + (i % 2 ? .012 : -.011) + .05 * (2 * u - 1) ** 2; path(g, q => q.ellipse(x, y, .0095, .0045, i % 2 ? .8 : -.8, 0, TAU)); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = lin(g, 0, .02, 0, .1, 'rgba(60,20,12,0)', 'rgba(60,20,12,.6)'); g.fillRect(-.15, 0, .3, .1);
  g.fillStyle = rad(g, -.06, -.062, 0, .042, 'rgba(255,255,250,.9)', 'rgba(255,240,225,.22)', 'rgba(255,240,225,0)'); g.fillRect(-.12, -.1, .12, .09);
  g.strokeStyle = 'rgba(255,196,120,.6)'; g.lineWidth = .007; path(g, q => q.ellipse(-.002, .001, .139, .095, 0, -.9, .9)); g.stroke(); g.restore();
  g.fillStyle = '#2a0f0a'; path(g, q => q.ellipse(0, -.0885, .034, .0058, 0, 0, TAU)); g.fill(); g.strokeStyle = 'rgba(255,214,176,.8)'; g.lineWidth = .0025; path(g, q => q.ellipse(0, -.0872, .035, .0062, 0, .1, Math.PI - .1)); g.stroke();
}
function drawPigHead(g) { // origin = neck, looks right
  g.fillStyle = '#b05c40'; path(g, q => { q.moveTo(.02, -.05); q.quadraticCurveTo(.055, -.098, .07, -.05); q.closePath(); }); g.fill();
  g.fillStyle = rad(g, .012, -.035, .005, .11, '#f9cbae', '#e09372', '#b65f41', '#7a3724'); path(g, q => q.ellipse(.03, 0, .07, .062, .1, 0, TAU)); g.fill();
  g.fillStyle = lin(g, .08, -.02, .1, .045, '#f3b495', '#cf7a58', '#8c452e'); path(g, q => { q.moveTo(.072, -.018); q.lineTo(.116, -.006); q.ellipse(.116, .014, .0115, .0215, .1, -1.57, 1.57); q.lineTo(.07, .04); q.closePath(); }); g.fill();
  g.fillStyle = '#eaa585'; path(g, q => q.ellipse(.117, .014, .0095, .0215, .1, 0, TAU)); g.fill(); g.fillStyle = '#5a2417'; for (const y of [.006, .022]) { path(g, q => q.ellipse(.119, y, .0028, .0046, .1, 0, TAU)); g.fill(); }
  g.fillStyle = '#d5805f'; path(g, q => { q.moveTo(-.012, -.048); q.bezierCurveTo(-.03, -.095, .03, -.1, .034, -.05); q.quadraticCurveTo(.012, -.032, -.012, -.048); }); g.fill(); g.fillStyle = 'rgba(120,48,32,.5)'; path(g, q => { q.moveTo(-.002, -.052); q.quadraticCurveTo(-.004, -.084, .024, -.054); q.closePath(); }); g.fill();
  g.fillStyle = '#27100b'; path(g, q => q.arc(.055, -.018, .0072, 0, TAU)); g.fill(); g.fillStyle = '#fff'; path(g, q => q.arc(.0575, -.0208, .0024, 0, TAU)); g.fill();
  g.strokeStyle = '#7a3322'; g.lineWidth = .003; g.lineCap = 'round'; path(g, q => q.arc(.07, .022, .022, .7, 1.7)); g.stroke(); g.fillStyle = 'rgba(214,84,66,.3)'; path(g, q => q.ellipse(.03, .016, .015, .011, 0, 0, TAU)); g.fill();
}
function feather(g, len, w, c0, c1, c2) { // from the quill at 0 to the tip at +x
  g.fillStyle = lin(g, 0, 0, len, 0, c0, c1, c2); path(g, q => { q.moveTo(0, 0); q.bezierCurveTo(len * .3, -w, len * .85, -w, len, 0); q.bezierCurveTo(len * .85, w * .8, len * .3, w * .8, 0, 0); }); g.fill();
  g.strokeStyle = 'rgba(255,226,180,.35)'; g.lineWidth = Math.max(.0012, w * .1); path(g, q => { q.moveTo(0, 0); q.lineTo(len * .94, 0); }); g.stroke();
}
function drawHenBody(g) { // looks right
  for (let i = 0; i < 8; i++) { g.save(); g.translate(-.07, -.022); g.rotate(Math.PI + .1 + i * .155); g.scale(1, -1); feather(g, .088 + .018 * Math.sin(i * .5), .015, '#4a261a', '#2b2a2e', i % 2 ? '#1f4a43' : '#3b2b45'); g.restore(); }
  const body = q => { q.moveTo(.078, -.052); q.bezierCurveTo(.108, -.01, .092, .05, .03, .066); q.bezierCurveTo(-.035, .076, -.088, .032, -.096, -.03); q.bezierCurveTo(-.06, -.05, -.02, -.024, .02, -.05); q.quadraticCurveTo(.05, -.075, .078, -.052); };
  g.fillStyle = rad(g, .035, -.035, .01, .15, '#dd8646', '#b9592b', '#7f3519', '#47190e'); path(g, body); g.fill(); g.save(); path(g, body); g.clip();
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const x = .098 - i * .024 - (r % 2) * .012, y = -.03 + r * .019; g.fillStyle = `rgba(${r < 3 ? '236,160,92' : '196,104,54'},.30)`; path(g, q => q.ellipse(x, y, .013, .0105, .5, 0, TAU)); g.fill(); g.strokeStyle = 'rgba(66,22,10,.55)'; g.lineWidth = .0017; path(g, q => q.ellipse(x, y, .013, .0105, .5, .1, 2.4)); g.stroke(); }
  g.fillStyle = 'rgba(255,214,150,.22)'; path(g, q => q.ellipse(.055, -.028, .035, .026, .6, 0, TAU)); g.fill(); g.restore();
}
function drawWing(g) { // raised wing, root at 0, the tips go up and back
  for (let i = 9; i >= 0; i--) { const u = i / 9; g.save(); g.translate(-.004 - u * .02, -.004 * i * .4); g.rotate(-Math.PI + .28 + (1 - u) * 1.2 - .1); feather(g, .092 + .055 * Math.sin((1 - u) * 1.9 + .25), .0135, '#c2652f', '#8f3f1c', '#4b1e10'); g.restore(); }
  for (let i = 6; i >= 0; i--) { const u = i / 6; g.save(); g.translate(-.002, -.003); g.rotate(-Math.PI + .42 + (1 - u) * 1.05); feather(g, .06 + .012 * (i % 2), .013, '#e8954f', '#cf6f35', '#93461f'); g.restore(); }
  g.fillStyle = '#d27a3d'; path(g, q => q.ellipse(-.002, -.008, .022, .016, -.7, 0, TAU)); g.fill();
}
function drawHenHead(g) { // origin = middle of the head
  g.fillStyle = '#c8372b'; path(g, q => { q.moveTo(.018, -.014); q.bezierCurveTo(.03, -.036, .012, -.036, .012, -.026); q.bezierCurveTo(.012, -.046, -.006, -.046, -.004, -.03); q.bezierCurveTo(-.012, -.044, -.026, -.034, -.016, -.014); q.closePath(); }); g.fill();
  g.fillStyle = lin(g, .02, 0, .046, .004, '#f2c063', '#b9761f'); path(g, q => { q.moveTo(.018, -.009); q.quadraticCurveTo(.036, -.007, .044, .005); q.quadraticCurveTo(.03, .006, .017, .009); q.closePath(); }); g.fill(); g.strokeStyle = '#7a4a10'; g.lineWidth = .0016; path(g, q => { q.moveTo(.02, .001); q.lineTo(.04, .003); }); g.stroke();
  g.fillStyle = rad(g, .003, -.007, .002, .032, '#e6924f', '#bb5a2b', '#83371a'); path(g, q => q.ellipse(0, 0, .0235, .0215, 0, 0, TAU)); g.fill();
  g.fillStyle = '#d2443a'; path(g, q => q.ellipse(.009, .001, .0105, .0095, 0, 0, TAU)); g.fill(); path(g, q => { q.moveTo(.012, .008); q.bezierCurveTo(.026, .02, .02, .036, .013, .034); q.bezierCurveTo(.006, .034, .004, .018, .008, .008); }); g.fill();
  g.fillStyle = '#f5b13c'; path(g, q => q.arc(.0095, -.004, .0062, 0, TAU)); g.fill(); g.fillStyle = '#160a06'; path(g, q => q.arc(.0105, -.004, .0036, 0, TAU)); g.fill(); g.fillStyle = '#fff'; path(g, q => q.arc(.0118, -.0054, .0013, 0, TAU)); g.fill();
  g.strokeStyle = '#8f2a20'; g.lineWidth = .0024; path(g, q => { q.moveTo(.001, -.0125); q.lineTo(.017, -.0095); }); g.stroke();     // a slightly severe brow
}
/** One hen in local units; flap = phase, look = head offset (the head stays still while the body bobs). */
function hen(g, S, flap, hx, hy) {
  const w = Math.sin(flap), up = w > 0 ? w : w * .72;
  g.save(); g.translate(-.012, -.036); g.scale(.92, up * .9 || .01); S.wing(g); g.restore();
  g.strokeStyle = '#d99a3a'; g.lineWidth = .0062; g.lineCap = g.lineJoin = 'round';
  for (const [x, p] of [[-.012, 0], [.014, 1.3]]) { const a = .35 + .28 * Math.sin(flap * .5 + p), kx = x - .018 * a, ky = .083, fx = kx - .02 * a - .004, fy = .112; path(g, q => { q.moveTo(x, .058); q.lineTo(kx, ky); q.lineTo(fx, fy); q.moveTo(fx + .016, fy + .008); q.lineTo(fx, fy); q.lineTo(fx + .004, fy + .014); q.moveTo(fx, fy); q.lineTo(fx - .011, fy + .008); }); g.stroke(); }
  S.hen(g);
  g.fillStyle = lin(g, hx, hy, .06, -.02, '#d98243', '#e39a55', '#b9592b'); path(g, q => { q.moveTo(hx - .02, hy + .002); q.bezierCurveTo(hx - .03, hy + .04, .018, -.05, .014, -.034); q.quadraticCurveTo(.05, .012, .094, -.018); q.bezierCurveTo(.092, -.05, hx + .024, hy + .04, hx + .017, hy + .012); q.closePath(); }); g.fill();
  g.strokeStyle = 'rgba(110,42,16,.55)'; g.lineWidth = .0022; path(g, q => { for (let i = 0; i < 5; i++) { const u = i / 4; q.moveTo(hx - .013 + .025 * u, hy + .016); q.quadraticCurveTo(hx + .004 * u, hy + .045, .024 + .062 * u, -.03 + .02 * Math.sin(u * 3)); } }); g.stroke();
  g.save(); g.translate(hx, hy); S.head(g); g.restore();
  g.save(); g.translate(.012, -.03); g.scale(1, up || .01); S.wing(g); g.restore();
}
/** Pictures are painted once per size, then only moved. */
function studio() {
  let px = 0; const S = {}, make = (name, x, y, w, h, f) => { const c = document.createElement('canvas'), p = Math.min(px * 1.25, 1400); c.width = Math.ceil(w * p); c.height = Math.ceil(h * p); const g = c.getContext('2d'); g.setTransform(p, 0, 0, p, -x * p, -y * p); f(g); S[name] = to => to.drawImage(c, x, y, w, h); };
  S.size = want => {
    if (px && Math.abs(want / px - 1) < .04) return; px = want;
    LENTILS.forEach((_, i) => make('l' + i, -.034, -.034, .068, .068, g => drawLentil(g, .03, i))); make('coin', -.028, -.028, .056, .056, g => drawCoin(g, .026));
    make('bowlB', -.18, -.05, .36, .1, drawBowlBack); make('bowlF', -.18, -.02, .36, .19, drawBowlFront); make('pig', -.2, -.11, .36, .22, drawPig); make('pigHead', -.05, -.11, .19, .19, drawPigHead);
    make('hen', -.2, -.14, .33, .24, drawHenBody); make('wing', -.17, -.19, .22, .24, drawWing); make('head', -.04, -.05, .1, .1, drawHenHead); make('feather', -.002, -.016, .066, .032, g => feather(g, .062, .013, '#f0b070', '#cf6f35', '#7f3519'));
  };
  return S;
}
// where the n-th coin rests in the bowl (rows from the bottom up)
const SEAT = Array.from({ length: CAP }, (_, i) => { const row = i < 6 ? 0 : i < 12 ? 1 : i < 17 ? 2 : i < 20 ? 3 : 4, st = [0, 6, 12, 17, 20][row], n = [6, 6, 5, 3, 2][row], u = n > 1 ? (i - st) / (n - 1) - .5 : 0; return [u * (.235 - row * .03) + .006 * Math.sin(i * 7), .026 - row * .019 - .012 * (1 - 4 * u * u) * (row > 1 ? 1 : .3), Math.sin(i * 5.3) * .5, .45 + .25 * Math.abs(Math.sin(i * 3.1))]; });

const strings = {
  sk: { title: 'Šošovica a sliepka', verb: 'Chytaj', line: 'Šošovica je na šťastie. Chytaj ju do misky a sliepke sa vyhni.', start: 'Chytať', h1: 'Hýb miskou. Plnú vysyp do prasiatka.', tip: 'Vysypať', last: 'Vysyp misku', heavy: 'Miska je plná', hen: 'Šťastie uletelo', dare: 'Mám {n}. Dáš viac?', won: 'Prekonané: {a} proti {b}', lost: 'Tentoraz {a}. Prekonať treba {b}.', even: 'Presne {a}. Remíza.', end: 'Šťastie na rok 2027: {n}', endLine: 'V odkaze pošleš presne to isté kolo, zrnko po zrnku.', same: 'To isté kolo', best: 'Doteraz najviac: {n}' },
  en: { title: 'Lentils and the hen', verb: 'Catch', line: 'Lentils bring luck. Catch them in the bowl and mind the hen.', start: 'Start catching', h1: 'Move the bowl. When it is full, tip it into the pig.', tip: 'Tip it in', last: 'Tip the bowl now', heavy: 'The bowl is full', hen: 'There goes the luck', dare: 'I got {n}. Can you beat that?', won: 'You did it: {a} against {b}', lost: '{a} this time. {b} is the one to beat.', even: 'Exactly {a}. A draw.', end: 'Luck for 2027: {n}', endLine: 'Your link carries the very same round, lentil by lentil.', same: 'Same round again', best: 'Best so far: {n}' },
  es: { title: 'Lentejas y la gallina', verb: 'Atrapa', line: 'Las lentejas traen suerte. Recógelas en el cuenco y esquiva a la gallina.', start: 'Atrapar', h1: 'Mueve el cuenco. Cuando esté lleno, vacíalo en el cerdito.', tip: 'Vaciar', last: 'Vacía el cuenco', heavy: 'El cuenco está lleno', hen: 'La suerte ha volado', dare: 'Llevo {n}. ¿Me superas?', won: 'Superado: {a} contra {b}', lost: 'Esta vez, {a}. Hay que superar {b}.', even: 'Justo {a}. Empate.', end: 'Suerte para 2027: {n}', endLine: 'El enlace lleva la misma partida, lenteja a lenteja.', same: 'La misma partida', best: 'Tu mejor marca: {n}' },
  uk: { title: 'Сочевиця і курка', verb: 'Ловіть', line: 'Сочевиця — на щастя. Ловіть її в миску, а курку обминайте.', start: 'Ловити', h1: 'Рухайте миску. Повну висипте в скарбничку.', tip: 'Висипати', last: 'Висипте миску', heavy: 'Миска повна', hen: 'Щастя полетіло', dare: 'У мене {n}. Набереш більше?', won: 'Є! {a} проти {b}', lost: 'Цього разу {a}. Треба більше ніж {b}.', even: 'Рівно {a}. Нічия.', end: 'Щастя на 2027 рік: {n}', endLine: 'У посиланні — той самий раунд, зернятко до зернятка.', same: 'Той самий раунд', best: 'Найкраще досі: {n}' },
};

let iconArt = null;
export default {
  id: 'sosovica', needs: { camera: 'environment', motion: true, mic: false, body: null, seg: false }, strings,
  icon(g, s, t) {
    if (!iconArt) { iconArt = studio(); } iconArt.size(Math.max(120, s * 1.7)); const S = iconArt, bx = .5 + .16 * Math.sin(t * 1.1);
    g.save(); g.scale(s * 1.7, s * 1.7); const w = 1 / 1.7;
    g.save(); g.translate(bx * w, .4); g.rotate(.1 * Math.cos(t * 1.1)); S.bowlB(g); for (let i = 0; i < 9; i++) { const q = SEAT[i]; g.save(); g.translate(q[0], q[1] - .012); g.rotate(q[2]); g.scale(1, q[3]); S.coin(g); g.restore(); } S.bowlF(g); g.restore();
    for (let i = 0; i < 4; i++) { const k = (t * .42 + i / 4) % 1, tt = t + (1 - k) / .42, x = (.5 + .16 * Math.sin(tt * 1.1) + .05 * Math.sin(i * 9)) * w; g.save(); g.globalAlpha = Math.min(1, k * 5); g.translate(x, -.03 + k * .42); g.rotate(t * 2 + i); g.scale(1.15, .45 + .6 * Math.abs(Math.cos(t * 3 + i))); S['l' + i](g); g.restore(); }
    g.restore();
  },

  mount(ctx) {
    const { ui, scene, audio } = ctx, S = studio(), t = ctx.t, R = rng(ctx.freshSeed()), pts = new Float32Array(8 * 420); let pn = 0;
    let rival = null, seed = ctx.seed >>> 0;
    if (ctx.payload) { const r = new ctx.link.Reader(ctx.payload), v = r.u8(), s = r.varint(), n = r.u16(); if (r.ok && v === 1 && r.left === 0 && n <= MAXN) { seed = s >>> 0; rival = n; } }
    let L, hens, clock, wait, next, falling, loose, fluff, flash, acc, bowl, pig, total, shown, phase, ended, told, pour, hen0, hit, lastPitch, panRef, pan0, drag, aim, ghost, warned, comb;
    scene.sky.dark = .5; scene.sky.stars = .9; scene.look.exposure = .82; scene.look.tint = [1, .95, .88];

    function begin() {
      ({ L, hens } = level(seed)); clock = 0; wait = rival == null ? .9 : 2.6; next = 0; falling = []; loose = []; fluff = []; flash = []; acc = 0; total = 0; shown = 0; phase = 'play'; ended = 0; told = {}; pour = null; hen0 = null; hit = 0; panRef = null; pan0 = 0; drag = 0; aim = .5; comb = 0; warned = 0;
      bowl = { x: .5, v: 0, a: 0, y: 0, rot: 0, rv: 0, n: 0, heat: 0 }; pig = { x: .17, dig: 0, joy: 0 }; hens.forEach(h => { h.hit = false; h.away = 0; h.fx = 0; });
      ui.score(null); ui.meter(1); ui.hint(t('h1')); ui.actions([{ id: 'tip', label: t('tip'), primary: true, on: tip }]); if (rival != null) ui.say(t('dare', { n: rival }), { ms: 2400 });
    }
    function tip() { if (phase !== 'play' || pour || !bowl.n) return; const side = pig.x < .34 ? -1 : 1; pour = { t: 0, side, x0: bowl.x, left: bowl.n, next: .34, back: 0 }; audio.whoosh({ sec: .4, gain: .4 }); buzz(12); told.tip = 1; }
    const buzz = ms => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch (e) { /* no */ } };
    const spark = (x, y, c, n, sp = .3) => { for (let i = 0; i < n && flash.length < 90; i++) { const a = R() * TAU, v = sp * (.3 + R()); flash.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + sp * .5, t: 0, l: .35 + R() * .5, c }); } };
    const throwCoin = (x, y, vx, vy, mode) => { if (loose.length < 70) loose.push({ x, y, vx, vy, x0: x, y0: y, t: 0, r: R() * 6, s: (R() - .5) * 14, mode, b: 0 }); };

    /* ── fixed step ── */
    function step(h) {
      clock += h; const load = bowl.n / CAP;
      // bowl: a spring pulls it to the hand, more luck = more weight
      if (pour) {
        const p = pour; p.t += h; const sx = pig.x - p.side * .165, k = ss(0, .3, p.t), b = p.back ? ss(0, .34, p.t - p.back) : 0; bowl.x = mix(mix(p.x0, sx, k), clamp(aim, .1, .9), b); bowl.y = .14 * k * (1 - b); bowl.rot = p.side * 1.72 * ss(.16, .42, p.t) * (1 - b); bowl.v = 0;
        if (p.t > p.next && p.left > 0) { p.left--; p.next += mix(.05, .026, clamp((bowl.n) / CAP, 0, 1)); bowl.n--; const c = Math.cos(-bowl.rot), s = Math.sin(-bowl.rot); throwCoin(bowl.x + p.side * BR * .8 * c, bowl.y - p.side * -BR * .8 * s * p.side, 0, 0, 'in'); if (!p.left) p.back = p.t + .1; }
        if (p.back && b >= 1) { pour = null; bowl.y = 0; bowl.rot = 0; bowl.rv = 0; }
      } else {
        const m = 1 + 1.5 * load, a = clamp((240 * (clamp(aim, .1, .9) - bowl.x) - 25 * bowl.v) / m, -16, 16); bowl.a = a; bowl.v += a * h; bowl.x += bowl.v * h;
        bowl.rv += (-150 * bowl.rot - 13 * bowl.rv - a * (2.6 + 2.4 * load)) * h; bowl.rot += bowl.rv * h;
        const lim = .30 - .17 * load; if (bowl.n > 2 && Math.abs(bowl.rot) > lim) { hit += h * (14 + 30 * load); while (hit > 1 && bowl.n) { hit--; bowl.n--; const d = Math.sign(bowl.rot); throwCoin(bowl.x + d * BR, .02, d * (.25 + R() * .3) + bowl.v * .4, .25 + R() * .25, 'out'); audio.chime(700 + R() * 200, { gain: .12 }); } } else hit = 0;
      }
      if (phase === 'play') {
        pig.x = mix(.17, .8, clock / ROUND);
        while (next < L.length && L[next].t <= clock) { const q = L[next++]; falling.push({ q, y: 1.5, t: 0, hit: false }); }
        const w = hens.find(q => !q.gone && clock >= q.t); if (w && w !== hen0) { hen0 = w; audio.whoosh({ sec: .5, gain: .25, pan: -w.dir * .8 }); }
      }
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i], q = f.q, y0 = f.y; f.t += h; f.y -= q.v * h; f.x = q.x + q.sw * Math.sin(f.t * 2.2 + q.ph);
        if (!f.hit && y0 > bowl.y && f.y <= bowl.y && !pour) {
          const d = f.x - bowl.x; if (Math.abs(d) < RIM + .012) {
            if (bowl.n >= CAP) { f.hit = true; throwCoin(f.x, .02, d * 3, .5, 'lentil' + q.c); falling.splice(i, 1); audio.tick({ gain: .5 }); if (!warned) { warned = 1; ui.toast(t('heavy'), 1600); } continue; }
            falling.splice(i, 1); bowl.n++; bowl.heat = 1; comb = Math.min(comb + 1, 14); bowl.rv += d * 1.1; const note = [0, 2, 4, 7, 9][bowl.n % 5] + 12 * (bowl.n / 5 | 0); audio.chime(523.25 * 2 ** (Math.min(note, 31) / 12), { gain: .34, pan: (bowl.x - .5) * 1.2 }); spark(f.x, .015, [1, .78, .32], 5, .22); buzz(5); continue;
          }
        }
        if (f.y < GROUND + .012) { comb = 0; falling.splice(i, 1); if (fluff.length < 40) fluff.push({ x: f.x, y: GROUND, t: 0, l: 1, lent: q.c, rot: q.ph }); }
      }
      if (hen0) moveHen(hen0, h);
      for (let i = loose.length - 1; i >= 0; i--) {
        const c = loose[i]; c.t += h; c.r += c.s * h;
        if (c.mode === 'in') { const u = c.t / .3; c.x = mix(c.x0, pig.x + Math.sin(c.r) * .008, u); c.y = mix(c.y0, -.176, u * u) + .05 * u * (1 - u) * 4 * .4; if (u >= 1) { loose.splice(i, 1); total++; pig.joy = 1; lastPitch = Math.min(lastPitch + 1, 24); audio.chime(392 * 2 ** ([0, 2, 4, 7, 9][lastPitch % 5] / 12 + (lastPitch / 5 | 0)), { gain: .4, pan: (pig.x - .5) }); spark(pig.x, -.17, [1, .8, .35], 3, .2); } }
        else if (c.mode === 'hen') { c.vy += .5 * h; c.x += (c.vx + Math.sin(c.t * 7 + c.r) * .12) * h; c.y += c.vy * h; if (c.y > 1.7) loose.splice(i, 1); }
        else { c.vy -= 2.6 * h; c.x += c.vx * h; c.y += c.vy * h; if (c.y < GROUND + .01 && c.vy < 0) { if (c.b++ > 1) { loose.splice(i, 1); continue; } c.vy *= -.35; c.vx *= .6; } }
      }
      for (let i = fluff.length - 1; i >= 0; i--) { const f = fluff[i]; f.t += h; if (f.fe) { f.x += (f.vx * Math.exp(-f.t * 2) + .10 * Math.cos(f.t * 3 + f.rot)) * h; f.y += (f.vy * Math.exp(-f.t * 2.4) - .11) * h; } if (f.t > f.l) fluff.splice(i, 1); }
      for (let i = flash.length - 1; i >= 0; i--) { const f = flash[i]; f.t += h; f.vy -= .9 * h; f.x += f.vx * h; f.y += f.vy * h; if (f.t > f.l) flash.splice(i, 1); }
      bowl.heat *= Math.exp(-h * 6); pig.joy *= Math.exp(-h * 3); pig.dig += h;
    }
    /** Path of a hen: down over the dip, then up; after a touch it hurries away, offended. */
    function henAt(w, q) { const x = w.dir > 0 ? mix(-.4, 1.4, q) : mix(1.4, -.4, q), d = (x - w.dip) / .9; return [x, w.low + .11 + 1.05 * d * d]; }
    function moveHen(w, h) {
      w.fx += h * (w.hit ? 1.5 : 1) / w.dur; const [x, y] = henAt(w, w.fx); if (w.hit) w.away += h; w.x = x; w.y = y + w.away * w.away * .5; if (w.fx >= 1) { w.gone = true; hen0 = null; return; }
      if (!w.clucked && w.fx > .2) { w.clucked = true; cluck(.5); }
      if (!w.hit && !pour && phase === 'play' && Math.abs(w.x - bowl.x) < .2 && w.y - bowl.y < .185) {
        w.hit = true; const n = Math.ceil(bowl.n / 2); bowl.n -= n; for (let i = 0; i < n; i++) throwCoin(bowl.x + (R() - .5) * .2, .03, (R() - .5) * .3 + w.dir * .15, .35 + R() * .5, 'hen'); bowl.rv += w.dir * 3; cluck(1); buzz(40); audio.whoosh({ sec: .6, gain: .5 });
        for (let i = 0; i < 9; i++) fluff.push({ fe: 1, x: w.x + (R() - .5) * .1, y: w.y + (R() - .3) * .08, vx: (R() - .5) * .7, vy: .1 + R() * .4, t: 0, l: 2.6 + R() * 1.4, rot: R() * TAU }); if (n) ui.toast(t('hen'), 1500);
      }
    }
    function cluck(v) { const o = { voice: 'bow', snap: false }; audio.music.note(67, { ...o, gain: .5 * v, dur: .05 }); audio.music.note(66, { ...o, gain: .4 * v, dur: .05, delay: .13 }); audio.music.note(74, { ...o, gain: .6 * v, dur: .13, delay: .3 }); if (v > .9) audio.music.note(71, { ...o, gain: .5, dur: .08, delay: .47 }); }

    /* ── picture ── */
    let u = 1, ox = 0, oy = 0, k = 1, H = 1;
    function layout() { const v = scene.view, f = scene.front, tall = v[1] > v[0], short = Math.min(innerWidth, innerHeight) || 390, floor = tall ? Math.max(.5, 206 / short) : .07; u = tall ? 1 : Math.min(1, (v[1] - floor) / 1.3); ox = v[0] / 2; oy = floor - GROUND * u; k = f.k * u; H = f.H; }
    const X = x => ox + (x - .5 + pan0) * u, Y = y => oy + y * u;
    const dot = (x, y, r, c, a, gl) => { if (pn >= 420) return; const i = pn++ * 8; pts[i] = X(x); pts[i + 1] = Y(y); pts[i + 2] = r * u; pts[i + 3] = c[0]; pts[i + 4] = c[1]; pts[i + 5] = c[2]; pts[i + 6] = a; pts[i + 7] = gl; };
    const at = (g, x, y, rot = 0, sx = 1, sy = 1) => { const c = Math.cos(rot), s = Math.sin(rot), q = scene.front.k * u; g.setTransform(c * q * sx, s * q * sx, -s * q * sy, c * q * sy, X(x) * scene.front.k, H - Y(y) * scene.front.k); };
    function drawPigAt(g) {
      const x = pig.x, st = phase === 'play' ? clock : clock * .2, bob = .004 * Math.sin(st * 7), y = GROUND + .125 + bob, j = pig.joy, sq = 1 + .05 * j * Math.sin(clock * 40);
      at(g, x, GROUND); g.globalAlpha = .55; g.save(); g.scale(1, .14); g.fillStyle = rad(g, 0, 0, .02, .22, 'rgba(5,4,10,.95)', 'rgba(5,4,10,.5)', 'rgba(5,4,10,0)'); g.fillRect(-.24, -.24, .48, .48); g.restore(); g.globalAlpha = 1;
      // the furrow behind it and the little heap it pushes ahead
      const heap = .028 + .006 * Math.sin(st * 3.5); g.fillStyle = lin(g, 0, -.045, 0, .01, '#a86b3c', '#5b331c', '#2c160c'); path(g, q => { q.moveTo(.155, .008); q.bezierCurveTo(.175, -heap, .2, -heap * 1.35, .222, -heap * .7); q.quadraticCurveTo(.245, -.002, .262, .008); q.closePath(); }); g.fill();
      g.fillStyle = '#c98a52'; for (let i = 0; i < 6; i++) { const p = (st * .9 + i / 6) % 1, a = .5 + i * .17; path(g, q => q.arc(.19 + p * .07 * a, -.02 - .075 * a * p * (1 - p) * 4 * .5, .0045 * (1 - p * .4), 0, TAU)); g.fill(); }
      const leg = (lx, ph, c) => { const a = .34 * Math.sin(st * 5 + ph); at(g, x + lx, GROUND + .055, a * .8); g.fillStyle = c; path(g, q => { q.moveTo(-.021, -.03); q.lineTo(.021, -.03); q.lineTo(.0155, .052); q.quadraticCurveTo(0, .058, -.0155, .052); q.closePath(); }); g.fill(); g.fillStyle = '#4a1f14'; g.fillRect(-.0152, .043, .0304, .01); };
      leg(-.075, 0, '#8a452f'); leg(.07, Math.PI, '#8a452f');
      const dig = .20 + .20 * Math.sin(st * 3.5); at(g, x, y, 0, sq, 2 - sq); S.pig(g);
      leg(-.048, Math.PI, '#bd6a4b'); leg(.095, 0, '#bd6a4b'); at(g, x + .098, y - .004, dig); S.pigHead(g);
      const s = String(shown); at(g, x - .012, y - .028, 0, 1 + .14 * j, 1 + .14 * j); g.font = `600 ${s.length > 2 ? .07 : .084}px ui-serif, "New York", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = .013; g.strokeStyle = 'rgba(78,28,16,.9)'; g.strokeText(s, 0, .004); g.fillStyle = '#fff4dc'; g.fillText(s, 0, .004);
    }
    function drawBowl(g) {
      const b = bowl; at(g, b.x, b.y, b.rot); S.bowlB(g);
      if (b.heat > .02) { g.globalAlpha = b.heat * .8; g.fillStyle = rad(g, 0, 0, 0, .15, '#ffe09a', 'rgba(255,190,90,0)'); g.fillRect(-.15, -.035, .3, .07); g.globalAlpha = 1; }
      for (let i = 0; i < b.n; i++) { const q = SEAT[i], o = i === b.n - 1 ? b.heat : 0; g.save(); g.translate(q[0], q[1] - .05 * o); g.rotate(q[2] + o * 3); g.scale(1, mix(q[3], Math.abs(Math.cos(o * 9)) + .1, o)); S.coin(g); g.restore(); }
      S.bowlF(g);
    }
    function draw() {
      layout(); const f = scene.front, g = f.g; f.clear(); S.size(f.k * u); pn = 0; g.globalAlpha = 1;
      at(g, .5, GROUND); const gr = g.createLinearGradient(-.62, 0, .62, 0); gr.addColorStop(0, 'rgba(255,190,110,0)'); gr.addColorStop(.5, 'rgba(255,190,110,.28)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(-.62, .002, 1.24, .004);
      if (pig.x > .19) { g.fillStyle = 'rgba(38,20,12,.75)'; path(g, q => { q.moveTo(-.36, .004); q.quadraticCurveTo(-.3, .014, pig.x - .42, .012); q.lineTo(pig.x - .4, .003); q.closePath(); }); g.fill(); }
      for (const q of fluff) if (!q.fe) { at(g, q.x, q.y + .006, q.rot, 1, .5); g.globalAlpha = 1 - q.t / q.l; S['l' + q.lent](g); g.globalAlpha = 1; }
      drawPigAt(g);
      for (const q of falling) { const c = q.q, fl = Math.cos(q.t * c.spin + c.ph), a = Math.min(1, q.t * 3); at(g, q.x, q.y, c.ph + q.t * c.spin * .4, c.r / .03 * 1.15, c.r / .03 * 1.15 * (.36 + .64 * Math.abs(fl))); S['l' + c.c](g); dot(q.x, q.y, c.r * 1.15, LIGHT[c.c], .34 * a, .55); dot(q.x, q.y + .035, .011, LIGHT[c.c], .28 * a, .3); dot(q.x, q.y + .062, .007, LIGHT[c.c], .16 * a, .3); }
      if (!(pour && pour.t > .1)) drawBowl(g);
      for (const c of loose) { at(g, c.x, c.y, c.r, 1, .25 + .75 * Math.abs(Math.cos(c.r * 1.7))); if (c.mode[0] === 'l') S['l' + c.mode[6]](g); else { S.coin(g); dot(c.x, c.y, .02, [1, .72, .26], .3, .5); } }
      if (pour && pour.t > .1) drawBowl(g);
      if (hen0) { const w = hen0, bob = .012 * Math.sin(clock * 11), fl = clock * 11; at(g, w.x, w.y - bob, w.dir * (w.hit ? -.22 : .04), w.dir * 1.28, 1.28); hen(g, S, fl, .092, -.092 - bob * .8); dot(w.x, w.y, .1, [1, .6, .3], .10, .4); }
      for (const q of fluff) if (q.fe) { at(g, q.x, q.y, q.rot + Math.sin(q.t * 3) * .7); g.globalAlpha = clamp((q.l - q.t) * 2, 0, 1); S.feather(g); g.globalAlpha = 1; }
      for (const q of flash) dot(q.x, q.y, .006, q.c, 1 - q.t / q.l, .5);
      dot(bowl.x, bowl.y + .01, .09, [1, .7, .3], .10 + .10 * bowl.n / CAP + .35 * bowl.heat, .5); if (pig.joy > .05) dot(pig.x, -.17, .05, [1, .78, .34], pig.joy * .6, .6);
      if (phase !== 'play') { const e = ss(0, 1.2, ended); for (let i = 0; i < 34; i++) { const p = (ended * .33 + i * .618) % 1, a = i * 2.4 + ended * .6, r = .1 + p * .5; dot(pig.x + Math.cos(a) * r, -.2 + Math.abs(Math.sin(a)) * r * .8 + p * .25, .006 + .005 * (1 - p), i % 3 ? [1, .76, .32] : [1, .93, .75], e * (1 - p) * .9, .5); } }
      g.setTransform(1, 0, 0, 1, 0, 0); f.touch(); if (pn) ctx.fx.points(pts.subarray(0, pn * 8), pn, { space: 'view' });
      scene.light(X(bowl.x), Y(.05), [1, .68, .32], .22 + .02 * bowl.n + .2 * bowl.heat, .5); scene.light(X(pig.x), Y(-.2), [1, .7, .36], .12 + .3 * pig.joy, .4);
    }
    function finish() {
      const won = rival != null && total > rival, w = new ctx.link.Writer(); w.u8(1).varint(seed).u16(total); let url; try { url = ctx.link.make(LINK.SEED, w.done()); } catch (e) { /* no link */ }
      const old = ctx.sparks?.find(q => q.id === 'sosovica')?.best; ctx.reward({ seed, score: total }); ui.meter(null);
      ui.result({ title: rival == null ? t('end', { n: total }) : t(won ? 'won' : total === rival ? 'even' : 'lost', { a: total, b: rival }), line: (rival == null && old > total ? t('best', { n: old }) + '. ' : '') + t('endLine'), link: url, linkText: t('dare', { n: total }), again() { if (rival == null) seed = ctx.freshSeed() >>> 0; begin(); }, extra: rival == null ? [{ id: 'same', label: t('same'), on: () => begin() }] : [] });
    }
    lastPitch = 0; begin();
    let down = null, tapT = 0;
    return {
      update(dt) {
        dt = Math.min(dt, .1); const f = ctx.frame;
        if (f) { // moving the phone moves the bowl through the falling rain; tilting lets it slide like on a tray
          if (panRef == null) panRef = f.pan[0]; pan0 = f.pan[0] - panRef; const over = Math.abs(pan0) - .46 * u; if (over > 0) { panRef += Math.sign(pan0) * over; pan0 = f.pan[0] - panRef; } pan0 /= u;
          if (f.ori?.has && phase === 'play') { const r = Math.atan2(-f.up[0], f.up[1]), q = Math.abs(r) > .1 ? r - Math.sign(r) * .1 : 0; drag = clamp(drag + clamp(q, -.5, .5) * 2.4 * dt, -.42, .42); }
        }
        aim = .5 + drag - pan0;
        if (wait > 0) wait -= dt; else { acc = Math.min(acc + dt, .1); while (acc >= STEP) { acc -= STEP; step(STEP); } }
        shown = total; if (!pour && !loose.some(q => q.mode === 'in')) lastPitch = 0;
        if (phase === 'play') {
          ui.meter(1 - clock / ROUND); if (!told.hint && (clock > 6 || told.tip)) { told.hint = 1; ui.hint(null); } if (clock > ROUND - 5.5 && !told.last && bowl.n) { told.last = 1; ui.say(t('last'), { ms: 1800 }); } if (bowl.n >= CAP * .7 && !told.full && !told.tip) { told.full = 1; ui.say(t('tip'), { ms: 1400 }); }
          if (clock >= ROUND && !pour && !loose.some(q => q.mode === 'in')) { phase = 'end'; ui.actions([]); ui.hint(null); pig.joy = 1; audio.music.chord([62, 66, 69, 74], { voice: 'harp', strum: .09 }); if (!ctx.calm) audio.cheer({ gain: .4 }); }
        } else if (phase === 'end') { ended += dt; if (ended > 2.4) { phase = 'done'; finish(); } } else ended += dt;
        draw();
      },
      pointer(type, p, e) {
        const T = performance.now();
        if (type === 'down') { down = { id: e?.pointerId, x: p[0], y: p[1], lx: p[0], sx: p[0], sy: p[1], t: T }; tapT = T; }
        else if (type === 'move' && down && e?.pointerId === down.id) { drag = clamp(drag + (p[0] - down.lx) / u * 1.2, pan0 - .42, pan0 + .42); down.lx = p[0]; if (T - down.t > 220) { down.t = T; down.sx = p[0]; down.sy = p[1]; } if (p[1] - down.sy > .15 && Math.abs(p[0] - down.sx) < .6 * (p[1] - down.sy)) { tip(); down.sy = 9; } }
        else if (type === 'up' && down) { if (T - tapT < 260 && Math.hypot(p[0] - X(pig.x), p[1] - Y(-.25)) < .17 * u) tip(); down = null; }
      },
      demo() { // reads the rain, keeps away from the hen, tips in time
        if (phase !== 'play') return; let best = null, bv = 1e9; for (const f of falling) { if (f.y < .01) continue; const tt = f.y / f.q.v, need = Math.abs(f.x - bowl.x); if (need / Math.max(.05, tt) < 1.1) { const v = tt + need * .5; if (v < bv) { bv = v; best = f; } } }
        let go = best ? best.x : .5; const w = hen0; if (w && !w.hit && w.y < .5) { const ahead = w.x + w.dir * .05; if (Math.abs(go - ahead) < .3) go = ahead > .5 ? ahead - .34 : ahead + .34; }
        drag = clamp(drag + clamp(clamp(go, .1, .9) - .5 + pan0 - drag, -.045, .045), -.42, .42); if (bowl.n >= 15 || (clock > ROUND - 2.6 && bowl.n)) tip();
      },
      dispose() { ui.actions([]); ui.hint(null); },
      get _state() { return { clock, total, n: bowl.n, phase, seed, rival, lost: L.length }; },
    };
  },
};
