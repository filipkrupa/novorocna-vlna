// clock.js — the oval clock that is the menu, and the big XII of the start screen (owner D).
// Drawing: one 2D canvas. Interaction and screen readers: a real <ol> of twelve buttons lying over the pictures.
import { GAMES } from '../contract.js';
import { el } from './dom.js';
import { picture } from './pictures.js';
const TAU = Math.PI * 2, ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const SERIF = 'ui-serif,"New York",Georgia,"Noto Serif","DejaVu Serif",serif';
const ORDER = [...GAMES].sort((a, b) => a.hour % 12 - b.hour % 12);            // index 0 = twelve
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/** h: {pick(id) tap, select(id) hand or focus, tick()}   opt: {reduced} */
export function createClock(cv, list, h, opt) {
  const g = cv.getContext('2d'); let W = 1, H = 1, D = 1, land = false;
  let hub = [0, 0], R = [1, 1], tile = 54, items = [], ticks = [];
  let u = 0, uGo = -1, sparks = [], dust = [], modules = {}, glow = new Set(), lit = new Set(), off = new Set(), sel = null, calm = false;
  let dragging = false, dragH = null, dragT = 0, shownH = 0, hot = null, rr = 0, clock = 0, flare = 0;
  const pics = ORDER.map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d'), t: Math.random() * 5, n: 0, bad: false }; });
  const btns = ORDER.map((m, i) => {
    const verb = el('span', { class: 'verb' });
    const b = el('button', { type: 'button', class: 'hour', on: { click: () => !off.has(m.id) && h.pick(m.id), focus: () => { if (b.matches(':focus-visible')) { select(m.id); } } } }, verb);
    list.append(el('li', {}, b)); return { b, verb, m, i };
  });
  const oval = (a, k = 1) => [hub[0] + Math.sin(a) * R[0] * k, hub[1] - Math.cos(a) * R[1] * k];
  function layout(w, hh, box) { // box = {x,y,w,h} free for the clock, CSS px
    W = w; H = hh; D = Math.min(2, devicePixelRatio || 1); land = w > hh * 1.15; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    tile = clamp(Math.min(box.w, box.h) * .152, 44, 96); const pad = tile / 2 + 4;
    hub = [box.x + box.w / 2, box.y + box.h / 2 - 7]; R = [Math.min(box.w / 2 - pad - 6, box.h * .82), Math.min(box.h / 2 - pad - 11, box.w * .78)];
    // equal steps along the edge, not equal angles: every picture gets the same room
    const N = 720, acc = [0]; let p = oval(0); for (let i = 1; i <= N; i++) { const q = oval(i / N * TAU); acc.push(acc[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
    const at = f => { const want = f * acc[N]; let i = 1; while (i < N && acc[i] < want) i++; return (i - 1 + (want - acc[i - 1]) / (acc[i] - acc[i - 1] || 1)) / N * TAU; };
    items = ORDER.map((m, i) => { const a = at(i / 12), [x, y] = oval(a), dx = x - hub[0], dy = y - hub[1], l = Math.hypot(dx, dy); const side = Math.abs(dx) / l > .55; return { m, x, y, dir: Math.atan2(dx, -dy), l, ...(side ? { nx: x - Math.sign(dx) * tile * .92, ny: y } : {}), ...(!side && { nx: x - dx / l * tile * .88, ny: y - dy / l * tile * .82 + (dy < 0 ? -dy / l * 19 : 0) }) }; });
    ticks = Array.from({ length: 60 }, (_, i) => { const p1 = oval(at(i / 60)), d = [p1[0] - hub[0], p1[1] - hub[1]], l = Math.hypot(...d); return { x: hub[0] + d[0] / l * (l - tile * 1.5), y: hub[1] + d[1] / l * (l - tile * 1.5), dx: d[0] / l, dy: d[1] / l }; });
    for (const { b, i } of btns) { const s = Math.max(44, tile + 8); b.style.left = items[i].x + 'px'; b.style.top = items[i].y + 'px'; b.style.width = b.style.height = s + 'px'; b.style.setProperty('--tile', tile / 2 + 2 + 'px'); }
    for (const p of pics) { const s = Math.round(tile * D); p.c.width = p.c.height = s; p.n = 0; }
  }
  const realH = () => { const d = new Date(); return (d.getHours() % 12) + d.getMinutes() / 60 + d.getSeconds() / 3600; };
  function dirOf(hf) { const i = Math.floor(hf) % 12, a = items[i].dir; let b = items[(i + 1) % 12].dir; while (b < a) b += TAU; return a + (b - a) * (hf - Math.floor(hf)); }
  function hourOf(x, y) { const a = Math.atan2(x - hub[0], -(y - hub[1])); let best = 0, bd = 9; for (let k = 0; k < 240; k++) { let d = Math.abs(dirOf(k / 20) - a) % TAU; if (d > Math.PI) d = TAU - d; if (d < bd) { bd = d; best = k / 20; } } return best; }
  function select(id, quiet) { if (sel === id) return; sel = id; paint(); if (!quiet) h.select(id); }
  function paint() { for (const { b, m } of btns) { b.classList.toggle('glow', glow.has(m.id)); b.classList.toggle('sel', sel === m.id); } }

  cv.addEventListener('pointerdown', e => { if (u < 1) return; if (Math.hypot(e.clientX - hub[0], e.clientY - hub[1]) > Math.max(...R)) return; dragging = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } move(e); });
  const move = e => { if (!dragging) return; if (Math.hypot(e.clientX - hub[0], e.clientY - hub[1]) < 14) return; dragH = hourOf(e.clientX, e.clientY); dragT = clock; const k = Math.round(dragH) % 12; if (k !== hot && !off.has(ORDER[k].id)) { hot = k; h.tick(); select(ORDER[k].id); } };
  cv.addEventListener('pointermove', move);
  const up = () => { if (!dragging) return; dragging = false; if (dragH != null) dragH = Math.round(dragH) % 12; dragT = clock; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  const start = () => (land ? { x: W * .26, y: H * .33, s: H * .4, hx: W * .26, hy: H * .86 } : { x: W / 2, y: H * .215, s: Math.min(W * .4, H * .22), hx: W / 2, hy: H * .5 });
  /** The spot of the big XII in CSS px: the first rocket bursts there. */
  const twelve = () => { const s = start(); return [s.x, s.y]; };
  function open(instant) { // the burst becomes the clock
    uGo = clock; flare = 1; if (instant || opt.reduced) { u = 1; uGo = -1; return; }
    const s = start(), R1 = Math.random;
    sparks = items.map((it, i) => ({ i, a: Math.random() * TAU, d: .1 + .05 * i, x0: s.x, y0: s.y, cx: s.x + Math.cos(i / 12 * TAU - 1.57) * W * .5, cy: s.y - H * .12 + Math.sin(i / 12 * TAU - 1.57) * H * .14, tr: [] }));
    dust = Array.from({ length: 90 }, () => { const a = R1() * TAU, v = (.2 + R1()) * Math.min(W, H) * .55; return { x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.2 + R1() * 1.6, c: R1() < .7 ? '242,193,78' : '232,112,58' }; });
  }
  function hand(x, y, a, len, w, alpha) { // a lance of warm light
    g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = alpha; g.shadowColor = 'rgba(240,140,60,.85)'; g.shadowBlur = w * 6 * D;
    const gr = g.createLinearGradient(0, 0, 0, -len); gr.addColorStop(0, 'rgba(242,193,78,.55)'); gr.addColorStop(.7, '#f2c14e'); gr.addColorStop(1, '#fff6e0'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(-w * .35, len * .1); g.lineTo(-w * .9, -len * .55); g.quadraticCurveTo(-w * .5, -len * .8, 0, -len); g.quadraticCurveTo(w * .5, -len * .8, w * .9, -len * .55); g.lineTo(w * .35, len * .1); g.closePath(); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#0d1426'; g.beginPath(); g.arc(0, 0, w * 1.5, 0, TAU); g.fill(); g.strokeStyle = '#f2c14e'; g.lineWidth = Math.max(1.2, w * .45); g.stroke(); g.restore();
  }
  function draw(dt) {
    clock += dt; if (!items.length) return; flare = Math.max(0, flare - dt / 1.4);
    if (uGo >= 0) { u = clamp((clock - uGo) / 2.3); if (u >= 1) { uGo = -1; sparks = []; } }
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    const e = smooth(u * 1.25), s = start(), t0 = items[0], vis = smooth((u - .35) / .6);
    // twelve: the same numeral shrinks from the start screen to its place on the clock
    const nx = mix(s.x, t0.nx, e), ny = mix(s.y, t0.ny, e), ns = mix(s.s, tile * .3, e);
    // minute track
    if (vis > 0) { const sec = new Date().getSeconds() + (opt.reduced ? 0 : new Date().getMilliseconds() / 1000); g.lineCap = 'butt';
      ticks.forEach((k, i) => { let d = (sec - i + 60) % 60; const on = Math.max(0, 1 - d / 9); g.strokeStyle = on ? `rgba(242,193,78,${(.22 + .78 * on) * vis})` : `rgba(244,234,215,${.2 * vis})`; g.lineWidth = i % 5 ? 1 : 1.6; const L = i % 5 ? 4 : 7; g.beginPath(); g.moveTo(k.x, k.y); g.lineTo(k.x - k.dx * L, k.y - k.dy * L); g.stroke(); }); }
    // pictures: three are redrawn per frame, the rest is reused
    const step = opt.reduced ? (pics[11].n ? 0 : 12) : pics[11].n ? 3 : 12;
    for (let q = 0; q < step; q++) { const i = rr++ % 12, p = pics[i], S = p.c.width, m = modules[ORDER[i].id]; p.n++;
      const t = opt.reduced ? 1.7 : p.t + clock; p.g.setTransform(1, 0, 0, 1, 0, 0); p.g.globalAlpha = 1; p.g.globalCompositeOperation = 'source-over'; p.g.clearRect(0, 0, S, S); p.g.save();
      if (m?.icon && !p.bad) try { m.icon(p.g, S, t); } catch (x) { p.bad = true; console.warn('icon ' + ORDER[i].id, x); }
      p.g.restore(); if (!m?.icon || p.bad) picture(ORDER[i].id, p.g, S, t, calm); }
    items.forEach((it, i) => { const id = it.m.id, a = clamp((u - .45 - i * .022) / .2), dead = off.has(id), gl = glow.has(id), pulse = opt.reduced ? .7 : .7 + .3 * Math.sin(clock * 1.7 + i * 2);
      if (a > 0 && !dead) { const r = tile / 2 + 1;
        if (gl) { const q = g.createRadialGradient(it.x, it.y, r * .7, it.x, it.y, r * 1.75); q.addColorStop(0, `rgba(242,170,78,${.42 * pulse * a})`); q.addColorStop(1, 'rgba(242,170,78,0)'); g.fillStyle = q; g.beginPath(); g.arc(it.x, it.y, r * 1.75, 0, TAU); g.fill(); }
        g.globalAlpha = a; g.fillStyle = gl ? 'rgba(30,24,30,.94)' : 'rgba(9,13,26,.78)'; g.beginPath(); g.arc(it.x, it.y, r, 0, TAU); g.fill();
        g.lineWidth = sel === id ? 2 : 1; g.strokeStyle = sel === id ? '#f4ead7' : gl ? 'rgba(242,193,78,.85)' : 'rgba(244,234,215,.2)'; g.stroke();
        const k = tile * .8; g.drawImage(pics[i].c, it.x - k / 2, it.y - k / 2, k, k); g.globalAlpha = 1; }
      const on = lit.has(id), z = i ? tile * .27 : ns, al = i ? a : 1; if (al <= 0) return; g.save(); g.globalAlpha = al * (dead ? .5 : 1); g.font = `${on ? 600 : 400} ${z}px ${SERIF}`;
      const big = i ? 0 : 1 - e; if (on || big > .02 || flare > 0 && !i) { g.shadowColor = `rgba(242,160,70,${on ? .95 : .5 * big + flare * .5})`; g.shadowBlur = (on ? 9 : 26 * big + 30 * flare) * D; }
      g.fillStyle = on ? '#ffdf8e' : big > .02 || (!i && flare) ? mixCol(big, flare) : 'rgba(244,234,215,.62)'; g.fillText(ROMAN[i], i ? it.nx : nx, i ? it.ny : ny); if (on) g.fillText(ROMAN[i], i ? it.nx : nx, i ? it.ny : ny); g.restore(); });
    // the hand: real time, goes back there after a drag
    const real = realH(); if (dragH != null && !dragging && clock - dragT > 7) { dragH = null; hot = null; }
    const want = dragH ?? real; let d = want - shownH; d = ((d + 6) % 12 + 12) % 12 - 6; shownH = (shownH + d * Math.min(1, dt * (dragging ? 16 : 2.2)) + 12) % 12;
    const a1 = dirOf(shownH), breathe = opt.reduced ? 0 : Math.sin(clock * .8) * .006, a0 = -.13 + Math.min(.05, clock * .0022) + breathe;
    let da = a1 - a0; da = ((da + Math.PI) % TAU + TAU) % TAU - Math.PI; const i0 = items[Math.round(shownH) % 12];
    hand(mix(s.hx, hub[0], e), mix(s.hy, hub[1], e), a0 + da * e, mix((s.hy - s.y) - s.s * .56, i0.l - tile * 1.62, e), mix(land ? 4 : 4.4, 3.2, e), 1);
    // sparks that fall into place
    if (sparks.length) { g.globalCompositeOperation = 'lighter';
      for (const q of sparks) { const k = clamp((u - q.d * .35) / .55), ek = smooth(k), it = items[q.i]; if (k >= 1) continue; const x = (1 - ek) ** 2 * q.x0 + 2 * ek * (1 - ek) * q.cx + ek * ek * it.x, y = (1 - ek) ** 2 * q.y0 + 2 * ek * (1 - ek) * q.cy + ek * ek * it.y; q.tr.unshift([x, y]); if (q.tr.length > 14) q.tr.pop();
        q.tr.forEach((p, i) => { g.fillStyle = `rgba(242,${193 - i * 6},78,${.5 * (1 - i / 14)})`; g.beginPath(); g.arc(p[0], p[1], 3.4 * (1 - i / 15), 0, TAU); g.fill(); }); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'source-over'; }
    if (dust.length) { g.globalCompositeOperation = 'lighter'; for (const p of dust) { p.l -= dt; p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) + 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.l > 0) { g.fillStyle = `rgba(${p.c},${Math.min(1, p.l) * .8})`; g.beginPath(); g.arc(p.x, p.y, 1.4, 0, TAU); g.fill(); } } dust = dust.filter(p => p.l > 0); g.globalCompositeOperation = 'source-over'; }
  }
  const mixCol = (b, f) => `rgba(255,${Math.round(234 + 10 * f)},${Math.round(215 + 20 * f)},${.62 + .38 * Math.max(b, f)})`;
  return {
    layout, draw, open, twelve, select: id => select(id, true), setModule(id, m) { modules[id] = m; },
    set calm(v) { calm = v; },
    set(o) { if (o.glow) glow = new Set(o.glow); if (o.lit) lit = new Set(o.lit); if (o.off) off = new Set(o.off); paint(); },
    /** labels: id -> {verb, aria} */
    label(f) { for (const { b, verb, m } of btns) { const l = f(m); verb.textContent = l.verb; b.setAttribute('aria-label', l.aria); b.hidden = off.has(m.id); } },
    get hub() { return hub; }, get tile() { return tile; }, get inner() { return [R[0] - tile * 1.6, R[1] - tile * 1.6]; }, get up() { const h = shownH; return h > 9 || h < 3; }, get opened() { return u >= 1; },
  };
}
