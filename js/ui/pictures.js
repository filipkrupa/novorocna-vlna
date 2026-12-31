// pictures.js — small living pictures for the clock (owner D). A game module's own icon() wins; these are drawn until it is loaded.
const GOLD = '#f2c14e', EMBER = '#e8703a', FROST = '#9cc4ff', PAPER = '#f4ead7', TAU = Math.PI * 2;
const dot = (g, x, y, r, c, a = 1) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); g.globalAlpha = 1; };
const line = (g, pts, c, w, a = 1) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.globalAlpha = 1; };
const fr = x => x - Math.floor(x), ease = x => 1 - (1 - x) ** 3;
function person(g, x, y, s, c, up, a = 1) { // small figure, `up` = angle of the raised arm
  dot(g, x, y - s * .62, s * .15, c, a); line(g, [[x, y - s * .42], [x, y]], c, s * .16, a);
  line(g, [[x, y - s * .36], [x + s * .2, y - s * .42], [x + s * .2 + Math.cos(up) * s * .28, y - s * .42 - Math.sin(up) * s * .28]], c, s * .09, a);
  line(g, [[x, y - s * .36], [x - s * .2, y - s * .12]], c, s * .09, a); line(g, [[x - s * .1, y + s * .34], [x, y], [x + s * .1, y + s * .34]], c, s * .1, a);
}
// all in a 1×1 box, y down
const DRAW = {
  obloha(g, t) { // dots gather into a heart
    const k = fr(t / 6), m = k < .3 ? ease(k / .3) : k < .8 ? 1 : 1 - ease((k - .8) / .2);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, hx = .5 + .022 * 16 * Math.sin(a) ** 3, hy = .46 - .022 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)), sx = .5 + .47 * Math.cos(i * 2.4 + t * .2), sy = .9 - .2 * fr(i * .37); dot(g, sx + (hx - sx) * m, sy + (hy - sy) * m, .026, i % 4 ? FROST : PAPER, .55 + .45 * Math.sin(t * 3 + i)); }
  },
  ohnostroj(g, t, calm) {
    const k = fr(t / 3.2);
    if (calm) { const h = ease(Math.min(1, k * 2)), f = Math.max(0, Math.min(1, (k - .3) * 3)), a = k > .85 ? (1 - k) / .15 : 1; line(g, [[.5, .95], [.52, .95 - .5 * h]], '#7fa98a', .03, a); for (let i = 0; i < 7; i++) { const b = i / 7 * TAU + .2; for (let j = 1; j < 4; j++) dot(g, .52 + Math.cos(b) * .09 * j * f, .42 + Math.sin(b) * .09 * j * f, .035, j < 3 ? '#ffb7c5' : PAPER, a * f); } dot(g, .52, .42, .05 * f, GOLD, a); return; }
    if (k < .25) { const y = .95 - .53 * ease(k * 4); line(g, [[.5, y + .16], [.5, y]], GOLD, .025, .8); return; }
    const q = (k - .25) / .75, r = .42 * ease(q);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, rr = r * (i % 2 ? 1 : .62), y = .42 + Math.sin(a) * rr + .16 * q * q, x = .5 + Math.cos(a) * rr; line(g, [[.5 + Math.cos(a) * rr * .72, .42 + Math.sin(a) * rr * .72 + .1 * q * q], [x, y]], i % 2 ? GOLD : EMBER, .022, 1 - q); dot(g, x, y, .022, PAPER, 1 - q * q); }
  },
  stretnutie(g, t) { const w = 1.2 + .45 * Math.sin(t * 5); person(g, .3, .62, .62, PAPER, w); person(g, .68, .62, .62, GOLD, Math.PI - w, .45 + .15 * Math.sin(t)); },
  pozdrav(g, t) { const w = 1.1 + .6 * Math.sin(t * 3); person(g, .46, .62, .68, FROST, w); for (let i = 0; i < 5; i++) { const k = fr(t * .5 + i / 5); dot(g, .62 + .3 * k, .3 - .2 * k + .05 * Math.sin(i * 9), .025, GOLD, 1 - k); } },
  dirigent(g, t) { const a = -.9 + .6 * Math.sin(t * 2.6), x = .34, y = .8; line(g, [[x, y], [x + Math.cos(a) * .5, y + Math.sin(a) * .5]], PAPER, .035); for (let i = 1; i < 9; i++) { const b = -.9 + .6 * Math.sin((t - i * .07) * 2.6); dot(g, x + Math.cos(b) * .52, y + Math.sin(b) * .52, .035 * (1 - i / 10), i % 2 ? GOLD : FROST, 1 - i / 9); } },
  sosovica(g, t) { for (let i = 0; i < 6; i++) { const k = fr(t * .45 + i / 6), x = .3 + .4 * fr(i * .618); g.save(); g.translate(x, .08 + .6 * k * k); g.rotate(i + t); g.scale(1, .55); dot(g, 0, 0, .055, i % 2 ? '#c98a4b' : '#a9b36a', k > .92 ? 0 : 1); g.restore(); } g.fillStyle = PAPER; g.beginPath(); g.moveTo(.16, .64); g.quadraticCurveTo(.2, .92, .5, .92); g.quadraticCurveTo(.8, .92, .84, .64); g.fill(); },
  pozy(g, t) { const n = Math.floor(t / .9) % 4; g.strokeStyle = PAPER; g.lineWidth = .025; g.strokeRect(.16, .1, .68, .8); person(g, .46, .62, .56, GOLD, [1.5, .2, 2.4, -.6][n]); for (let i = 0; i < 4; i++) dot(g, .32 + i * .12, .85, .018, i === n ? EMBER : PAPER, i === n ? 1 : .4); },
  uvas(g, t) { const left = 10 - Math.floor(fr(t / 8) * 10); let i = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - r; c++, i++) if (i < left) { const x = .5 + (c - (3 - r) / 2) * .17, y = .36 + r * .145; dot(g, x, y, .083, '#8fae5a'); dot(g, x - .025, y - .03, .022, PAPER, .8); } line(g, [[.5, .28], [.54, .1]], '#a98f72', .03); },
  spev(g, t) { for (let i = 0; i < 4; i++) { const k = fr(t * .16 + i / 4), x = .5 + .26 * Math.sin(i * 2.4 + k * 2), y = .92 - .85 * k, a = Math.sin(k * Math.PI); dot(g, x, y, .13, GOLD, .16 * a); dot(g, x, y, .055, PAPER, a); } },
  siatie(g, t) { for (let i = 0; i < 9; i++) { const k = fr(t * .4 + i / 9); dot(g, .12 + .6 * k + .05 * Math.sin(i * 7), .35 - .5 * k * (1 - k) + .5 * k * k + .06 * fr(i * .7), .022, GOLD, 1 - k * k); } const s = .03 * Math.sin(t * 1.3); line(g, [[.72, .95], [.72 + s, .45]], '#c9b06a', .028); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { g.save(); g.translate(.72 + s + d * .045, .3 + i * .07); g.rotate(d * .5); g.scale(.5, 1); dot(g, 0, 0, .05, GOLD); g.restore(); } },
  kruh(g, t) { const n = 7, p = t * .9 % n; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, d = Math.min(Math.abs(p - i), n - Math.abs(p - i)), k = Math.max(0, 1 - d); dot(g, .5 + .34 * Math.cos(a), .5 + .34 * Math.sin(a), .14, GOLD, .3 * k); dot(g, .5 + .34 * Math.cos(a), .5 + .34 * Math.sin(a), .065, k > .1 ? GOLD : PAPER, .35 + .65 * k); } },
  polnoc(g, t) { g.save(); g.beginPath(); g.arc(.5, .5, .36, 0, TAU); g.clip(); g.fillStyle = '#2b456f'; g.fillRect(0, 0, 1, 1); for (let i = -1; i < 3; i++) { const x = fr(t * .05 + i * .33) * 1.4 - .2; g.fillStyle = '#5f86ad'; g.beginPath(); g.ellipse(x, .38 + .16 * (i & 1), .13, .1, .4, 0, TAU); g.fill(); } g.fillStyle = 'rgba(7,10,20,.62)'; g.fillRect(.5 + .1 * Math.sin(t * .4), 0, 1, 1); g.restore(); const x = .5 + .1 * Math.sin(t * .4); line(g, [[x, .1], [x, .9]], GOLD, .026); },
};
/** Draws into g, s×s px. */
export function picture(id, g, s, t, calm) { const f = DRAW[id]; if (!f) return; g.save(); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; f(g, t, calm); g.restore(); }
