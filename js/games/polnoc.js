// polnoc.js — where midnight is right now (a curtain of light, cities, a rocket that writes the local greeting) and the year 2027 above a home.
// In the Ukrainian time zone: no camera, no direction, no line that moves. The cities are lights on a calm globe and flowers open instead of rockets.
import { clipRect, rng, screenOf, worldOf, LANGS } from '../contract.js';
import { region } from '../core/i18n.js';
import { textPoints } from '../core/shape.js';
import { CITIES, YEARS, ECLIPSE, FIRST, LAST, jumpOf, bearing, sun, moonAge, dayLength } from './polnoc-data.js';

const SERIF = 'ui-serif,"New York",Georgia,"Noto Serif",serif', SANS = 'system-ui,-apple-system,"Segoe UI","Noto Sans",sans-serif', TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const UA = region().ua;
const S = {
  sk: { title: 'Kde je práve polnoc', verb: 'Cestuj', line: 'Nájdi oponu svetla a pošli pozdrav do mesta, kde už je rok 2027.', hint: 'Švihni prstom hore k mestu. Svetlo napíše želanie po miestnom.', hintSoft: 'Ťukni na mesto. Rozkvitne tam miestne želanie.', turn: 'Otoč sa za svetlom alebo potiahni oblohu.', last: 'Posledná polnoc', next: 'Ďalšia: {c}, zostáva {t}', nextAt: 'Ďalšia: {c}, {t}', you: 'Do tvojej polnoci: {t}', here: 'U teba už je rok 2027', not: 'Tu je ešte rok 2026. Do polnoci: {t}.', notAt: 'Tu je ešte rok 2026.', before: 'Rok 2027 ešte nikde nezačal', first: 'Prvá polnoc: {c}, zostáva {t}', firstAt: 'Prvá polnoc: {c}, {t}', over: 'Rok 2027 je už všade', overL: 'Posledné mesto na mape: {c}, {t}', year: 'Rok 2027', sky: 'Kde je polnoc', share: 'Zdieľať', rT: 'Rok 2027 sa začal tu', rL: '{n} z {m} miest už má rok 2027. Tvoje svetlo videli: {g}.', pick: 'Vyber mesto', warn: 'Do Slnka sa nikdy nepozeraj, ani cez telefón.', ecl: 'Mesiac zakryje {p} % Slnka', total: 'Úplné zatmenie Slnka', no: 'Zatmenie odtiaľto nevidno', y1: 'Rok 2027 · {c}', y2: 'Najdlhší deň {a}, najkratší {b}', yL: '52 oblúkov Slnka, 52 podôb Mesiaca a jedno zatmenie. Toľko oblohy je nad jedným domovom.', other: 'Iné mesto', drawing: 'Každý oblúk je jeden týždeň, každá perla Mesiac v ten deň.' },
  en: { title: 'Where midnight is now', verb: 'Travel', line: 'Find the curtain of light and send a greeting to a city that already has 2027.', hint: 'Flick up towards a city. The light writes its local greeting.', hintSoft: 'Tap a city. Its local greeting will bloom there.', turn: 'Turn towards the light, or drag the sky.', last: 'Latest midnight', next: 'Next: {c} in {t}', nextAt: 'Next: {c}, {t}', you: 'Reaches you in {t}', here: 'It is already 2027 where you are', not: 'Still 2026 here. Midnight in {t}.', notAt: 'Still 2026 here.', before: '2027 has not begun anywhere yet', first: 'First midnight: {c} in {t}', firstAt: 'First midnight: {c}, {t}', over: 'It is 2027 everywhere', overL: 'Last city on our map: {c}, {t}', year: 'The year 2027', sky: 'Where midnight is', share: 'Share', rT: '2027 begins here', rL: '{n} of {m} cities already have 2027. They saw your light: {g}.', pick: 'Choose a city', warn: 'Never look at the Sun, not even through a phone.', ecl: 'The Moon will cover {p}% of the Sun', total: 'Total solar eclipse', no: 'The eclipse can’t be seen from here', y1: '2027 · {c}', y2: 'Longest day {a}, shortest {b}', yL: '52 arcs of the Sun, 52 faces of the Moon and one eclipse: a year of sky above one home.', other: 'Another city', drawing: 'Each arc is one week, each bead the Moon on that day.' },
  es: { title: '¿Dónde es medianoche?', verb: 'Viaja', line: 'Busca la cortina de luz y envía un saludo a una ciudad que ya está en 2027.', hint: 'Desliza hacia arriba, hacia una ciudad. La luz escribirá su saludo.', hintSoft: 'Toca una ciudad. Allí florecerá su saludo.', turn: 'Gira hacia la luz o arrastra el cielo.', last: 'Última medianoche', next: 'Siguiente: {c}, en {t}', nextAt: 'Siguiente: {c}, {t}', you: 'Llega a ti en {t}', here: 'Donde estás ya es 2027', not: 'Aquí todavía es 2026. Medianoche en {t}.', notAt: 'Aquí todavía es 2026.', before: '2027 aún no ha empezado en ningún sitio', first: 'Primera medianoche: {c}, en {t}', firstAt: 'Primera medianoche: {c}, {t}', over: 'Ya es 2027 en todas partes', overL: 'Última ciudad del mapa: {c}, {t}', year: 'El año 2027', sky: 'Dónde es medianoche', share: 'Compartir', rT: '2027 empieza aquí', rL: '{n} de {m} ciudades ya están en 2027. Han visto tu luz: {g}.', pick: 'Elige una ciudad', warn: 'No mires nunca al Sol, tampoco a través del móvil.', ecl: 'La Luna tapará el {p} % del Sol', total: 'Eclipse total de Sol', no: 'El eclipse no se ve desde aquí', y1: '2027 · {c}', y2: 'Día más largo {a}, más corto {b}', yL: '52 arcos del Sol, 52 caras de la Luna y un eclipse: un año de cielo sobre un hogar.', other: 'Otra ciudad', drawing: 'Cada arco es una semana, cada perla la Luna de ese día.' },
  uk: { title: 'Де вже Новий рік', verb: 'Мандруйте', line: UA ? 'Торкніться міста, де вже 2027-й, — і там розквітне привітання.' : 'Знайдіть завісу світла й надішліть вогник у місто, де вже 2027-й.', hint: 'Змахніть пальцем угору до міста. Вогник напише місцеве привітання.', hintSoft: 'Торкніться міста. Там розквітне місцеве привітання.', turn: 'Поверніться до світла або потягніть небо.', last: 'Новий рік щойно настав', next: 'Далі: {c}, за {t}', nextAt: 'Далі: {c}, {t}', you: 'До вас — за {t}', here: 'У вас уже 2027-й', not: 'Тут іще 2026-й. Новий рік за {t}.', notAt: 'Тут іще 2026-й.', before: '2027-й ще ніде не почався', first: 'Першими зустрінуть: {c}, за {t}', firstAt: 'Першими зустрінуть: {c}, {t}', over: '2027-й уже всюди', overL: 'Останніми зустріли: {c}, {t}', year: '2027 рік', sky: 'До міст', share: 'Поділитися', rT: '2027-й починається тут', rL: 'Міст, де вже 2027-й: {n} з {m}. Ваше світло побачили: {g}.', pick: 'Виберіть місто', warn: 'Ніколи не дивіться на Сонце, навіть через телефон.', ecl: 'Місяць закриє {p} % Сонця', total: 'Повне сонячне затемнення', no: 'Звідси затемнення не видно', y1: '2027 · {c}', y2: 'Найдовший день {a}, найкоротший {b}', yL: '52 дуги Сонця, 52 обличчя Місяця й одне затемнення: рік неба над однією домівкою.', other: 'Інше місто', drawing: 'Кожна дуга — один тиждень, кожна намистина — Місяць того дня.' },
};

export default {
  id: 'polnoc',
  needs: UA ? { camera: null, motion: false, mic: false, body: null, seg: false } : { camera: 'environment', motion: true, mic: false, body: null, seg: false },
  strings: S,
  icon(g, s, t) { // a night globe, cities light up one after the other
    g.save(); g.scale(s, s); const q = g.createRadialGradient(.40, .36, .05, .5, .5, .40); q.addColorStop(0, '#35568a'); q.addColorStop(.75, '#172a50'); q.addColorStop(1, '#0d1730'); g.fillStyle = q; g.beginPath(); g.arc(.5, .5, .37, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(.5, .5, .37, 0, TAU); g.clip(); g.strokeStyle = 'rgba(156,196,255,.20)'; g.lineWidth = .012; for (let i = 0; i < 6; i++) { const a = Math.sin(wrap(i / 6 * Math.PI + t * .18) / 2 % (Math.PI / 2)); g.beginPath(); g.ellipse(.5, .5, Math.abs(a) * .37, .37, 0, 0, TAU); g.stroke(); } g.beginPath(); g.ellipse(.5, .5, .37, .10, 0, 0, TAU); g.stroke();
    for (let i = 0; i < 9; i++) { const lon = wrap(i * 2.4 + t * .18), la = Math.sin(i * 1.9) * .75, z = Math.cos(lon) * Math.cos(la); if (z < .05) continue; const x = .5 + .37 * Math.sin(lon) * Math.cos(la), y = .5 - .37 * Math.sin(la), on = ss(0, 1, 5 * ((t * .16 + i / 9) % 1)), a = z * on; const h = g.createRadialGradient(x, y, 0, x, y, .10); h.addColorStop(0, `rgba(255,214,130,${.9 * a})`); h.addColorStop(.25, `rgba(242,170,78,${.45 * a})`); h.addColorStop(1, 'rgba(232,112,58,0)'); g.fillStyle = h; g.fillRect(x - .1, y - .1, .2, .2); g.fillStyle = `rgba(255,244,215,${.35 + .65 * a})`; g.beginPath(); g.arc(x, y, .018, 0, TAU); g.fill(); }
    g.restore(); g.strokeStyle = 'rgba(242,193,78,.75)'; g.lineWidth = .018; g.beginPath(); g.arc(.5, .5, .38, -1.2, 1.0); g.stroke(); g.restore();
  },
  mount(ctx) {
    const { ui, scene, audio } = ctx, t = ctx.t, li = Math.max(0, LANGS.indexOf(ctx.lang)), ua = ctx.region.ua, soft = () => ctx.calm || ua, nameOf = c => c.names[li];
    // time; ?dev=1&at=2026-12-31T21:00:00Z lets the tests stand at any moment
    const Q = new URLSearchParams(location.search), at = Q.get('dev') === '1' ? Date.parse(Q.get('at') || '') : NaN, shift = Number.isFinite(at) ? at - Date.now() : 0, clock = () => Date.now() + shift;
    const places = CITIES.map(c => ({ ...c, jump: jumpOf(c.zone, c.off), x: 0, y: 0, a: 0, sx: 0, sy: 0, vis: 0, seen: false }));
    const jumps = [...new Set(places.map(c => c.jump))].sort((a, b) => a - b).map(j => ({ at: j, c: places.filter(c => c.jump === j) }));
    const zone = ctx.region.zone || 'UTC', mine = jumpOf(zone, -new Date(2027, 0, 1).getTimezoneOffset()), near = places.find(c => c.zone === zone) || YEARS.find(c => c.zone === zone) || places.find(c => c.jump === mine), home = near || { lat: 47, lon: wrap((Date.UTC(2027, 0, 1) - mine) / 36e5 * 15 * RAD) / RAD };
    const own = places.find(c => c.zone === zone && c.jump === mine) || null;
    const idxAt = ms => { let i = -1; for (let k = 0; k < jumps.length; k++) if (jumps[k].at <= ms) i = k; return i; };
    const fmtIn = z => { try { return new Intl.DateTimeFormat(ctx.lang === 'en' ? 'en-GB' : ctx.lang, { ...z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { return new Intl.DateTimeFormat(ctx.lang, { hour: '2-digit', minute: '2-digit' }); } }, wall = fmtIn({}), wallDay = fmtIn({ day: 'numeric', month: 'long', year: 'numeric' });
    const UN = ctx.lang === 'uk' ? ['год', 'хв', 'с'] : ['h', 'min', 's'], left = ms => { const q = Math.max(0, Math.ceil(ms / 1000)), h = q / 3600 | 0, m = (q / 60 | 0) % 60, x = q % 60; return h ? `${h} ${UN[0]} ${String(m).padStart(2, '0')} ${UN[1]}` : m ? `${m} ${UN[1]} ${String(x).padStart(2, '0')} ${UN[2]}` : `${x} ${UN[2]}`; };

    let mode = ua ? 'globe' : 'sky', T = 0, cur = idxAt(clock()), layKey = '', wish = null, seen = [], hero = 0, azC = null, azGo = null, facing = 1, tick = 0, dead = false, down = null, dirty = true, head = { key: '' }, flare = 0, turned = false, lonC = 0, latC = 12, spin = 0, lastPan = 1e9, foundT = 0, resultAt = 0, warned = false;
    const baseLook = { sat: scene.look.sat, exposure: scene.look.exposure }, P = new Float32Array(8 * 128), text = document.createElement('canvas');

    /* ───────── words as pictures (drawn once, shown every frame) ───────── */
    const F = () => scene.front;
    function sprite(lines, k, maxW) { // lines [{s, size (view units), color, font, weight, gap}]
      const c = document.createElement('canvas'), g = c.getContext('2d'), font = (l, z) => `${l.weight || 500} ${z}px ${l.font || SERIF}`, L = lines.filter(l => l.s).map(l => { let z = l.size * k; g.font = font(l, z); let w = g.measureText(l.s).width; if (maxW && w > maxW * k) { z *= maxW * k / w; w = maxW * k; } return { ...l, z, w }; });
      const pad = Math.ceil(.022 * k), W = Math.ceil(Math.max(1, ...L.map(l => l.w))) + 2 * pad, H = Math.ceil(L.reduce((a, l) => a + l.z * 1.24 + (l.gap || 0) * k, 0)) + 2 * pad; c.width = W; c.height = H; let y = pad; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (const l of L) { y += l.z * .98 + (l.gap || 0) * k; g.font = font(l, l.z); g.shadowColor = 'rgba(5,8,18,.95)'; g.shadowBlur = Math.min(pad, l.z * .35); g.fillStyle = l.color || '#f4ead7'; g.fillText(l.s, W / 2, y); g.shadowBlur = l.z * .12; g.fillText(l.s, W / 2, y); y += l.z * .26; }
      return { c, w: W / k, h: H / k, pad: pad / k };
    }
    const put = (g, L, s, x, y, a = 1) => { if (a <= .01) return; g.globalAlpha = a; g.drawImage(s.c, Math.round(x * L.k), Math.round(L.H - y * L.k)); g.globalAlpha = 1; };      // x left, y top

    /* ───────── sky: rows of time. The hem of the curtain = the last midnight; above and behind it the cities that have 2027 ───────── */
    function layout() {
      const v = scene.view, tall = v[1] > 1.3, cam = ctx.granted.camera && !!scene.source, ground = (cam ? .45 : .30) * v[1], c = clipRect(v), span = Math.max(.3, (tall ? c.y + c.h * .775 : .74) - ground), L = F(), fut = '#b9cdf0'; hero = ground + span * .70;
      for (const p of places) {
        const r = cur - jumps.findIndex(j => j.at === p.jump), was = r >= 0, z = was ? mix(.037, .029, clamp(r / 7)) : .030; p.r = r; p.show = mode === 'globe' || r >= -4;
        p.y = was ? span * (.37 + .60 * (1 - Math.exp(-(r + .25) / 5.5))) : span * (.335 + r * .078); p.x = facing * -(clamp(p.lat, -38, 52) - 14) / 38 * .37; p.lab = sprite([{ s: nameOf(p), size: tall ? z : z * 1.1, color: was ? (r === 0 ? '#fff3d6' : '#f6dfae') : fut, font: SANS, weight: r === 0 || p === own ? 700 : 500 }], L.k); p.d = p.x > .06 ? -1 : 1;
      }
      const B = places.filter(p => p.show), box = p => { const w = p.lab.w - 2 * p.lab.pad + .03, h = .040; return p.d > 0 ? [p.x - .015, p.x + w, h] : [p.x - w, p.x + .015, h]; };
      for (let i = 0; i < 90; i++) for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) { const p = B[a], q = B[b], u = box(p), w = box(q), ox = Math.min(u[1], w[1]) - Math.max(u[0], w[0]), oy = .042 - Math.abs(p.y - q.y); if (ox <= 0 || oy <= 0) continue; const s = (p.x + (p.d > 0 ? .1 : -.1)) < (q.x + (q.d > 0 ? .1 : -.1)) ? -1 : 1, m = Math.min(.012, ox / 2 + .001); p.x = clamp(p.x + s * m, -.60, .60); q.x = clamp(q.x - s * m, -.60, .60); if (i > 20) { const e = p.y < q.y ? -1 : 1, n = Math.min(.002, oy / 2); p.y += e * n; q.y -= e * n; } }
      layKey = L.W + 'x' + L.H + scene.look.exposure; head.key = ''; dirty = true;
    }
    function aim(first) { // direction of the curtain
      const j = cur >= 0 ? jumps[cur] : jumps[0], ref = j.c.find(c => c.zone === zone) || j.c[0], b = bearing(home, ref), f = ctx.frame, mid = -f.pan[0] / f.focal, was = facing; facing = b.km < 300 || b.deg < 180 ? 1 : -1; if (was !== facing) layKey = '';
      const n = ctx.world.northAz ? ctx.world.northAz() : null, c = ctx.world.compass?.(); if (n != null && !(c?.acc > 45)) azGo = b.km < 300 ? (azGo ?? mid) : n + b.deg * RAD; else if (azGo == null) azGo = mid + (ctx.reduced ? 0 : .32 / f.focal) * facing;
      if (first || azC == null) azC = azGo;
    }
    const strip = (() => { const c = document.createElement('canvas'); c.width = 48; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 128, 0, 0); for (const [p, s] of [[0, 'rgba(255,240,205,0)'], [.035, 'rgba(255,240,205,1)'], [.09, 'rgba(255,205,120,.82)'], [.26, 'rgba(242,160,72,.48)'], [.48, 'rgba(222,112,78,.22)'], [.66, 'rgba(196,90,110,.09)'], [.82, 'rgba(170,90,140,.025)'], [.9, 'rgba(170,90,140,0)']]) q.addColorStop(p, s); g.fillStyle = q; g.fillRect(0, 0, 48, 128); const m = g.createLinearGradient(0, 0, 48, 0); for (let i = 0; i <= 12; i++) { const d = (i / 6 - 1) * 2.1; m.addColorStop(i / 12, `rgba(0,0,0,${(Math.exp(-d * d) * (1 - (i / 6 - 1) ** 6)).toFixed(3)})`); } g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(0, 0, 48, 128); return c; })();
    function curtain(L, cx, hem, h, k) { // two folded veils; where the cloth turns back it is brighter
      const g = L.g, N = [44, 62, 84][scene.tier]; g.globalCompositeOperation = 'lighter'; const tt = ctx.reduced ? 3 : T;
      for (let v = 0; v < 2; v++) { const W = v ? 1.75 : 2.1, ph = v * 2.3; let px = null; for (let i = 0; i <= N; i++) {
        const u = i / N, x = (u - .5) * W + .085 * Math.sin(u * 11 + tt * .16 + ph) + .040 * Math.sin(u * 27 - tt * .23 + ph * 2), w = px == null ? .02 : Math.abs(x - px); px = x; const X = (cx + x) * L.k; if (X < -.12 * L.k || X > L.W + .12 * L.k) continue;
        const y = hem + (v ? .020 : 0) + .012 * Math.sin(u * 15 + tt * .3 + ph), ray = .5 + .5 * Math.sin(u * 71 + tt * .5 + 3 * Math.sin(u * 13 - tt * .2)), H = h * (.62 + .30 * ray + .16 * Math.sin(u * 7 + ph)) * (v ? .82 : 1), edge = ss(0, .16, u) * (1 - ss(.84, 1, u));
        const a = clamp((.10 + .16 * ray) * (v ? .75 : 1) * edge * k * clamp(.026 / (w + .008), .65, 1.6)), ww = Math.max(w * 4.2, W / N * 3.4) * L.k; g.globalAlpha = a; g.drawImage(strip, X - ww / 2, L.H - (y + H) * L.k, ww, H * L.k); } }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }

    /* ───────── globe: only lights ───────── */
    const globeOf = v => (v[1] > 1.3 ? { x: v[0] / 2, y: clipRect(v).y + clipRect(v).h * .505, r: .43 } : { x: v[0] / 2, y: .53, r: .30 });
    function place(p, G) { const la = p.lat * RAD, lo = p.lon * RAD - lonC, l0 = latC * RAD, z = Math.sin(l0) * Math.sin(la) + Math.cos(l0) * Math.cos(la) * Math.cos(lo); p.sx = G.x + G.r * Math.cos(la) * Math.sin(lo); p.sy = G.y + G.r * (Math.cos(l0) * Math.sin(la) - Math.sin(l0) * Math.cos(la) * Math.cos(lo)); p.vis = ss(.02, .28, z); }
    function globe(L, G) {
      const g = L.g, k = L.k, X = G.x * k, Y = L.H - G.y * k, R = G.r * k; const bg = g.createLinearGradient(0, 0, 0, L.H); bg.addColorStop(0, '#070a14'); bg.addColorStop(.55, '#0f1830'); bg.addColorStop(1, '#0a0f1e'); g.fillStyle = bg; g.fillRect(0, 0, L.W, L.H);
      const Z = rng(41); g.fillStyle = '#dfe6f7'; for (let i = 0; i < 110; i++) { g.globalAlpha = .08 + .30 * Z() * Z(); const z = 1 + 1.2 * Z(); g.fillRect(Z() * L.W, Z() * L.H * .8, z, z); } g.globalAlpha = 1;
      let q = g.createRadialGradient(X, Y, R * .9, X, Y, R * 1.35); q.addColorStop(0, 'rgba(232,150,78,.20)'); q.addColorStop(.35, 'rgba(120,120,190,.08)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - R * 1.4, Y - R * 1.4, R * 2.8, R * 2.8);
      q = g.createRadialGradient(X - R * .25, Y - R * .35, R * .1, X, Y, R); q.addColorStop(0, '#24406e'); q.addColorStop(.6, '#152748'); q.addColorStop(.93, '#0f1b35'); q.addColorStop(1, '#5b5a72'); g.fillStyle = q; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fill();
      g.fillStyle = '#9cc4ff'; const p = { lat: 0, lon: 0 }; for (let la = -60; la <= 75; la += 15) for (let lo = -180; lo < 180; lo += la > 50 || la < -50 ? 15 : 7.5) { p.lat = la; p.lon = lo; place(p, G); if (p.vis > .02) { g.globalAlpha = .17 * p.vis; g.fillRect(p.sx * k - .8, L.H - p.sy * k - .8, 1.6, 1.6); } } g.globalAlpha = 1;
    }

    /* ───────── a rocket (or a flower) to a city ───────── */
    function send(p) {
      if (wish || mode === 'year') return; const has = p.jump <= clock(), f = ctx.frame, g = ctx.genome.random(ctx.freshSeed()), globeM = mode === 'globe', space = globeM ? 'view' : 'world', pos = globeM ? [p.sx, p.sy] : worldOf([p.sx, p.sy], f), v = scene.view;
      const c = globeM ? [v[0] / 2, globeOf(v).y + .06] : [clamp(p.sx, v[0] / 2 - .06, v[0] / 2 + .06), hero + (screenOf([0, 0], f)[1] - (ctx.granted.camera && scene.source ? .45 : .30) * v[1])];
      wish = { p, t: 0, has, space, c: space === 'world' ? worldOf(c, f) : c, from: pos, pts: null, soft: soft() || p.id === 'kyiv', hit: 0, cap: null, end: has ? 7.2 : 3.6 }; ui.hint(null);
      if (!wish.soft) audio.whistle(1.1, { pan: clamp((p.sx - v[0] / 2) * 1.4, -.7, .7), gain: .5 });
      const hit = () => { if (!wish || wish.hit) return; wish.hit = wish.t || .01; if (!wish.soft) audio.boom({ size: has ? .45 : .2, delay: .2, far: .5, gain: .8 }); audio.chime(has ? 587.33 : 392, { gain: .28 }); if (has) { audio.chime(880, { gain: .2, delay: .16 }); audio.chime(1174.66, { gain: .14, delay: .32 }); } };
      ctx.fx.launch({ genome: g, at: pos, space, size: has ? (wish.soft ? .62 : .52) : .26, style: wish.soft ? 'bloom' : 'firework', onBurst: hit }); setTimeout(() => { if (!dead) hit(); }, 2400);
      const w = wish; if (has) setTimeout(() => { if (dead || wish !== w) return; try { const q = textPoints(p.id === 'tokyo' ? '明けまして おめでとう' : p.hello, [680, 1000, 1400][scene.tier], { box: [.86, .42], gap: .0105, ink: [[255, 240, 205], [242, 193, 78]] }); w.pts = q; w.h = q.scale / q.aspect; } catch (e) { console.warn('polnoc text', e); } }, 60);
      if (has && !seen.includes(p)) { seen.push(p); if (seen.length === 1) buttons(); }
    }
    function writeWish(dt) {
      const w = wish, f = ctx.frame; if (w.space === 'world') w.c[0] -= (screenOf(w.c, f)[0] - f.view[0] / 2) / f.focal * (1 - Math.exp(-dt / .5)); const C = w.space === 'world' ? screenOf(w.c, f) : w.c; w.t += dt; if (w.t > w.end) { wish = null; if (!seen.length || seen.length < 2) ui.hint(t(soft() ? 'hintSoft' : 'hint')); return; }
      const L = F(); if (w.hit && !w.cap) { let when = ''; try { when = new Intl.DateTimeFormat(ctx.lang === 'en' ? 'en-GB' : ctx.lang, { timeZone: w.p.zone, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(clock()); } catch (e) { /* unknown zone */ } w.cap = sprite([{ s: nameOf(w.p), size: .062, color: '#fff3d6' }, w.has && { s: w.p.hello, size: .050, color: '#f2c14e' }, { s: w.has ? when : ua ? t('notAt') : t('not', { t: left(w.p.jump - clock()) }), size: .036, color: '#d9d3c4', font: SANS, weight: 400 }].filter(Boolean), L.k, .88); }
      const a = w.hit ? ss(0, .7, w.t - w.hit) * (1 - ss(w.end - .8, w.end, w.t)) : 0; if (w.cap) put(L.g, L, w.cap, C[0] - w.cap.w / 2, C[1] - (w.h || .02) / 2 - .035, a);
      if (!w.pts || !w.hit) return;
      if (!w.go) { w.go = w.t; const n = w.pts.pts.length / 2, s = w.pts.scale; w.tgt = new Float32Array(n * 2); for (let i = 0; i < n; i++) { w.tgt[2 * i] = w.pts.pts[2 * i] * s; w.tgt[2 * i + 1] = w.pts.pts[2 * i + 1] * s; } w.buf = new Float32Array(n * 8); const R = rng(9); w.rnd = Float32Array.from({ length: n }, R); w.end = w.t + 5.6; w.sz = clamp(Math.sqrt(s * w.h / n) * .30, .0044, .0088); }
      // the sparks of the burst gather into the letters, glitter, then let go; one closed formula, no flash
      const n = w.rnd.length, S0 = w.space === 'world' ? screenOf(w.from, f) : w.from, q = w.t - w.go, out = w.end - w.t;
      for (let i = 0; i < n; i++) { const r = w.rnd[i], e = ss(0, 1, (q - r * .55) / 1.15), b = i * 2.39996, d = Math.sqrt(r) * .20 * Math.min(1, q * 2.2); const x = C[0] + w.tgt[2 * i], y = C[1] + w.tgt[2 * i + 1];
        const gone = 1 - ss(0, 1.1, out - r * .5), X = mix(S0[0] + Math.cos(b) * d, x, e) + .010 * gone * Math.sin(i), Y = mix(S0[1] + Math.sin(b) * d, y, e) - .07 * gone * gone, tw = ctx.reduced ? 1 : .80 + .30 * Math.sin(T * (2 + 3 * r) + i), al = ss(0, .25, q) * (1 - gone) * tw, j = i * 8, c = w.pts.col; w.buf[j] = X; w.buf[j + 1] = Y; w.buf[j + 2] = w.sz * (1 + .4 * (1 - e)); w.buf[j + 3] = (c[3 * i] / 255) ** 2; w.buf[j + 4] = (c[3 * i + 1] / 255) ** 2 * .95; w.buf[j + 5] = (c[3 * i + 2] / 255) ** 2 * .85; w.buf[j + 6] = al * .95; w.buf[j + 7] = .16; }
      scene.fx.points(w.buf, n, { space: 'view' }); if (!w.soft) scene.light(C[0], C[1], [1, .74, .4], .35 * ss(.6, 1.6, q) * ss(0, 1, out), .5);
    }

    /* ───────── header ───────── */
    function header() {
      const ms = clock(), L = F(), v = scene.view, c = clipRect(v), tall = v[1] > 1.3, j = cur >= 0 ? jumps[cur] : null, nx = jumps[cur + 1], names = a => a.c.map(nameOf).join(' · '); let A, B, C = '', D = '';
      if (ms < FIRST) { A = t('last'); B = t('before'); A = ''; C = ua ? t('firstAt', { c: names(jumps[0]), t: wallDay.format(jumps[0].at) }) : t('first', { c: names(jumps[0]), t: left(jumps[0].at - ms) }); }
      else if (ms >= LAST) { A = ''; B = t('over'); C = t('overL', { c: names(jumps[jumps.length - 1]), t: wallDay.format(jumps[jumps.length - 1].at) }); }
      else { A = t('last'); B = j ? names(j) : ''; if (nx) C = ua ? t('nextAt', { c: names(nx), t: wall.format(nx.at) }) : t('next', { c: names(nx), t: left(nx.at - ms) }); D = ms >= mine ? t('here') : ua ? '' : t('you', { t: left(mine - ms) }); }
      const key = [A, B, C, D, L.k].join('|'); if (key !== head.key) head = { key, s: sprite([{ s: A, size: .034, color: '#d8c9a5', font: SANS, weight: 400 }, { s: B, size: tall ? .082 : .07, color: '#ffeec6' }, { s: C, size: .037, color: '#e6e0d2', font: SANS, weight: 400, gap: .004 }, { s: D, size: .037, color: '#f2c14e', font: SANS, weight: 600 }], L.k, c.w * .90) };
      put(L.g, L, head.s, v[0] / 2 - head.s.w / 2, tall ? c.y + c.h * .985 : .99, 1);
    }
    const buttons = () => ui.actions(mode === 'year' ? (yr?.done ? [{ id: 'share', label: t('share'), primary: true, on: finishYear }, { id: 'sky', label: t('sky'), on: toSky }] : [{ id: 'sky', label: t('sky'), on: toSky }]) : [seen.length && { id: 'share', label: t('share'), primary: true, on: finish }, { id: 'year', label: t('year'), on: () => toYear() }].filter(Boolean));
    function finish() { const n = places.filter(c => c.jump <= clock()).length; ctx.reward({ score: seen.length }); ui.result({ title: t('rT'), line: t('rL', { n, m: places.length, g: seen.map(nameOf).join(', ') }), again: () => { seen = []; wish = null; buttons(); ui.hint(t(soft() ? 'hintSoft' : 'hint')); } }); }

    /* ───────── 2027 above a home ───────── */
    let yr = null; const pick = document.createElement('select'); pick.id = 'polnocCity'; pick.setAttribute('aria-label', t('pick')); pick.hidden = true;
    pick.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 13px);max-width:56%;min-height:46px;padding:6px 14px;font:600 17px ' + SANS + ';color:#f4ead7;background:#0d1426;border:1.5px solid rgba(244,234,215,.42);border-radius:14px;pointer-events:auto;text-align:center';
    [...YEARS].sort((a, b) => nameOf(a).localeCompare(nameOf(b), ctx.lang)).forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = nameOf(c); pick.append(o); }); pick.onchange = () => toYear(YEARS.find(c => c.id === pick.value)); document.getElementById('play')?.append(pick);
    const NOON = i => Date.UTC(2027, 0, 4 + 7 * i, 12), ECL = 30, ARC = 12 / 52;                       // 52 Mondays; number 30 is 2 August 2027
    const hm = h => { const m = Math.round(h * 60); return `${m / 60 | 0} ${UN[0]} ${m % 60} ${UN[1]}`; };
    function season(i) { const S4 = [[128, 176, 255], [255, 204, 104], [255, 236, 190], [255, 128, 56]], q = ((i + 1.5) / 13) % 4, a = q | 0, f = ss(0, 1, q - a), A = S4[a], B = S4[(a + 1) % 4]; return A.map((v, k) => mix(v, B[k], f) | 0); }
    function toYear(c = yr?.c || YEARS.find(x => x.zone === zone) || YEARS[li === 2 ? 7 : li === 3 ? 15 : li === 1 ? 20 : 0]) {
      mode = 'year'; wish = null; scene.fx.clear(); ui.hint(null); ui.say(''); pick.hidden = false; pick.value = c.id; scene.sky.stars = scene.source ? 0 : -1; const south = c.lat > 0 ? 180 : 0;
      yr = { c, e: ECLIPSE[c.id] || null, t: -.6, drawn: 0, arcs: Array.from({ length: 52 }, (_, i) => { const n0 = NOON(i) - c.lon * 24e4, o = [0, 0], a = []; for (let m = -72; m <= 72; m++) { const ms = n0 + m * 6e5; sun(ms, c.lat, c.lon, o); a.push([ms, wrap((o[1] - south) * RAD) / RAD, o[0]]); } return a; }), south, key: '', done: false, pause: 0, seenE: false, cap: null }; const D = [[5, 21], [11, 22]].map(([m, d]) => dayLength(Date.UTC(2027, m, d, 12) - c.lon * 24e4, c.lat, c.lon)); yr.max = Math.max(...D); yr.min = Math.min(...D);
      yr.moon = yr.arcs.map((_, i) => moonAge(NOON(i))); ui.hint(scene.view[1] > 1.3 ? t('drawing') : null); buttons();
    }
    function toSky() { mode = ua ? 'globe' : 'sky'; yr = null; pick.hidden = true; scene.sky.stars = ua ? -1 : 1; layKey = ''; dirty = true; resultAt = 0; ui.hint(t(soft() ? 'hintSoft' : 'hint')); buttons(); scene.back.clear(); }
    function finishYear() { resultAt = 0; if (mode !== 'year') return; ctx.reward({ score: 52 }); ui.result({ title: t('y1', { c: nameOf(yr.c) }), line: t('yL'), again: () => toYear(yr?.c), againText: t('other') }); }
    const geo = () => { const v = scene.view, tall = v[1] > 1.3, c = clipRect(v); return tall ? { y: c.y + c.h * .375, h: .80, w: .485, x: v[0] / 2, top: c.y + c.h * .935, bead: .0148, bw: .88, warn: c.y + c.h * .232, sun: .135, sunY: c.y + c.h * .60 } : { y: .41, h: .42, w: .62, x: v[0] / 2, top: .84, bead: .012, bw: .9, warn: .185, sun: .10, sunY: .64, side: .66 }; };
    const xy = (L, G, az, al) => [(G.x + az / 132 * G.w) * L.k, L.H - (G.y + al / 90 * G.h) * L.k];
    const ridge = (x, G) => G.y + .010 + .020 * Math.sin(x * 5 + .8) + .010 * Math.sin(x * 13 + 2) + .003 * Math.sin(x * 41);
    function paper(L, G) { // the empty photographic paper with the land in front of it
      const g = L.g, k = L.k, W = L.W, H = L.H; yr.key = W + 'x' + H; g.setTransform(1, 0, 0, 1, 0, 0); const q = g.createLinearGradient(0, 0, 0, H - (G.y - .02) * k); q.addColorStop(0, '#0a1424'); q.addColorStop(.45, '#12283c'); q.addColorStop(.78, '#2b4450'); q.addColorStop(1, '#8a6445'); g.fillStyle = q; g.fillRect(0, 0, W, H);
      const R = rng(27); for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? 'rgba(255,240,210,.035)' : 'rgba(0,0,0,.07)'; g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); } yr.drawn = 0;
    }
    function land(L, G) {
      const g = L.g, k = L.k, W = L.W, H = L.H, V = W / k; g.fillStyle = '#070b14'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 80; i++) { const x = i / 80 * V; g.lineTo(x * k, H - ridge(x, G) * k); } g.lineTo(W, H); g.fill();
      const R = rng(11); for (let i = 0; i < 26; i++) { const x = (R() * R() * (i & 1 ? 1 : -1) * .5 + (i & 1 ? 0 : 1)) * V, h = .022 + .034 * R(), y = ridge(x, G) - .004; g.beginPath(); for (let j = 0; j < 4; j++) { const a = y + h * (j * .22), w = h * (.30 - .06 * j); g.moveTo((x - w) * k, H - a * k); g.lineTo(x * k, H - (a + h * .36) * k); g.lineTo((x + w) * k, H - a * k); } g.fill(); }
      const x = G.x + .13, y = ridge(x, G) - .006, s = .046; g.fillRect((x - s) * k, H - (y + s * .8) * k, 2 * s * k, s * k); g.beginPath(); g.moveTo((x - s * 1.25) * k, H - (y + s * .78) * k); g.lineTo(x * k, H - (y + s * 1.62) * k); g.lineTo((x + s * 1.25) * k, H - (y + s * .78) * k); g.fill(); g.fillRect((x + s * .45) * k, H - (y + s * 1.7) * k, s * .26 * k, s * .7 * k);
      for (const d of [-.42, .36]) { const X = (x + d * s) * k, Y = H - (y + s * .42) * k; g.fillStyle = '#ffd48a'; g.fillRect(X - s * .15 * k, Y - s * .19 * k, s * .30 * k, s * .38 * k); }
    }
    function arc(L, G, i, a, b) { // part a..b of one day burns into the paper
      const g = L.g, A = yr.arcs[i], c = season(i).join(), n = A.length - 1, seg = []; let run = null; for (let j = Math.max(0, Math.floor(a * n) - 1); j <= Math.min(n, Math.ceil(b * n)); j++) { const p = A[j]; if (p[2] < -3 || Math.abs(p[1]) > 140) { run = null; continue; } const q = xy(L, G, p[1], p[2]); if (run && Math.abs(p[1] - run.az) > 60) run = null; if (!run) seg.push(run = []); run.push(q); run.az = p[1]; }
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt'; g.lineJoin = 'round'; for (const [w, al] of [[.024, .022], [.0085, .085], [.0030, .46]]) { g.lineWidth = w * L.k; g.strokeStyle = `rgba(${c},${al})`; for (const s of seg) { if (s.length < 2) continue; g.beginPath(); s.forEach((q, j) => (j ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); } } g.restore();
    }
    const beadAt = (i, G) => { const r = i < 26 ? 0 : 1, u = ((i % 26) + .5) / 26 - .5; return [G.x + u * G.bw, G.y - (r ? .108 : .060) - .016 * (1 - 4 * u * u)]; };
    function moonDisc(g, X, Y, r, age, a = 1) { // age 0 new … 180 full; the southern half of the Earth sees it mirrored
      const m = yr.c.lat < 0 ? -1 : 1, wax = age < 180 ? 1 : -1, c = Math.cos(age * RAD); g.save(); g.globalAlpha = a; g.translate(X, Y); g.fillStyle = '#26314b'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.scale(m * wax, 1); g.fillStyle = '#fbeecb'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(c) * r, r, 0, Math.PI / 2, -Math.PI / 2, c > 0); g.fill(); g.restore();
    }
    const quad = (e, u, o) => { const V = e.v, a = u < .5 ? u * 2 : u * 2 - 1, i = u < .5 ? 0 : 2; return mix(V[i + o], V[i + 2 + o], a); };                // first contact -> peak -> last contact, straight lines
    function covered(d, k) { if (d >= 1 + k) return 0; if (d <= Math.abs(k - 1)) return k >= 1 ? 1 : k * k; const a = Math.acos((d * d + 1 - k * k) / (2 * d)), b = Math.acos((d * d + k * k - 1) / (2 * d * k)); return (a + k * k * b - .5 * Math.sqrt(Math.max(0, (-d + 1 + k) * (d + 1 - k) * (d - 1 + k) * (d + 1 + k)))) / Math.PI; }
    function year(dt) {
      const L = scene.back, Fr = F(), G = geo(), k = L.k, H = L.H; if (yr.key !== L.W + 'x' + L.H) { const was = yr.drawn; paper(L, G); for (let i = 0; i < was; i++) arc(L, G, i, 0, 1); yr.drawn = was; land(L, G); L.touch(); }
      const g = Fr.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, Fr.W, Fr.H); let u = 0, i = yr.drawn;
      if (yr.t < 0) yr.t += dt; else if (!yr.done) {
        const e = yr.e, stop = i === ECL && !yr.seenE; if (stop && !yr.pause) { yr.pause = .001; ui.hint(null); }
        if (stop) { yr.pause += dt; if (yr.pause > (e ? 7.6 : 2.6)) { yr.seenE = true; yr.pause = 0; ui.hint(scene.view[1] > 1.3 ? t('drawing') : null); } } else yr.t += dt;
        const goal = Math.min(52, yr.t / ARC); if (!stop) { while (yr.drawn < Math.min(52, Math.floor(goal)) && !(yr.drawn === ECL && !yr.seenE)) { arc(L, G, yr.drawn, 0, 1); yr.drawn++; } land(L, G); L.touch(); i = yr.drawn; u = clamp(goal - i); if (yr.drawn >= 52) { yr.done = true; ui.hint(null); buttons(); resultAt = T + 5; audio.chime(523.25, { gain: .2 }); audio.chime(659.25, { gain: .16, delay: .2 }); } else if (i !== yr.rung) { yr.rung = i; if (i % 4 === 0) audio.chime([392, 440, 523.25, 587.33, 659.25, 783.99, 880][Math.round(3 + 3 * Math.sin((i - 11) / 52 * TAU))], { gain: .09 }); } }
      }
      // beads: the Moon of every week
      for (let j = 0; j < 52; j++) { const on = yr.done || j < i ? 1 : j === i ? .5 : 0, [bx, by] = beadAt(j, G); if (on) moonDisc(g, bx * k, H - by * k, G.bead * k, yr.moon[j], on * .95); else { g.globalAlpha = .35; g.fillStyle = '#26314b'; g.beginPath(); g.arc(bx * k, H - by * k, G.bead * k * .5, 0, TAU); g.fill(); g.globalAlpha = 1; } }
      const glow = (X, Y, r, a) => { const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(255,250,232,${a})`); q.addColorStop(.12, `rgba(255,236,190,${a * .9})`); q.addColorStop(.3, `rgba(255,196,110,${a * .32})`); q.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); };
      { const hx = G.x + .13, hy = ridge(hx, G) + .014; for (const d of [-.019, .017]) { const X = (hx + d) * k, Y = H - hy * k, z = .075 * k, q = g.createRadialGradient(X, Y, 0, X, Y, z); q.addColorStop(0, 'rgba(255,190,96,.42)'); q.addColorStop(.4, 'rgba(255,165,75,.12)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(X - z, Y - z, 2 * z, 2 * z); } }
      const paused = yr.pause > 0; if (!yr.done && yr.t >= 0) { // the Sun of this week
        const A = yr.arcs[Math.min(51, i)]; let j; if (paused && yr.e) { const ms = mix(A[0][0] + 144 * 6e5 * .22, yr.e.t[1], ss(0, 1.2, yr.pause)); j = (ms - A[0][0]) / 6e5; } else j = (paused ? .5 : .2 + .6 * u) * 144; const j0 = clamp(Math.floor(j), 0, 143), fr = j - j0, az = mix(A[j0][1], A[j0 + 1][1], fr), al = mix(A[j0][2], A[j0 + 1][2], fr); if (al > -1 && Math.abs(az) < 132) { const [X, Y] = xy(L, G, az, al); glow(X, Y, .085 * k, paused ? 1 : .8); }
      }
      if (paused && yr.e) { // 2 August 2027
        const e = yr.e, p = yr.pause, w = ss(1.0, 1.7, p) * (1 - ss(6.9, 7.6, p)), q = p < 4 ? .5 * ss(1.7, 4, p) : p < 5.2 ? .5 : .5 + .5 * ss(5.2, 7.2, p), mx = quad(e, q, 0), my = quad(e, q, 1), ob = e.o === 1 && q === .5 ? 1 : Math.min(e.o, covered(Math.hypot(mx, my), e.k));
        const light = Math.pow(Math.max(.0008, 1 - ob), 1 / 2.2); g.fillStyle = `rgba(3,6,16,${(1 - light) * .97 * w})`; g.fillRect(0, 0, Fr.W, Fr.H);              // exactly the light that is left, in linear light
        const X = G.x * k, Y = H - G.sunY * k, r = G.sun * k; g.globalAlpha = w; const back = g.createRadialGradient(X, Y, r * .6, X, Y, r * 2.5); back.addColorStop(0, 'rgba(8,13,26,.96)'); back.addColorStop(.55, 'rgba(8,13,26,.80)'); back.addColorStop(1, 'rgba(8,13,26,0)'); g.fillStyle = back; g.fillRect(X - r * 2.6, Y - r * 2.6, r * 5.2, r * 5.2);
        const tot = ss(.985, 1, ob); if (tot > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const R = rng(5), halo = g.createRadialGradient(X, Y, r * .97, X, Y, r * 2.4); halo.addColorStop(0, `rgba(255,236,220,${.75 * tot * w})`); halo.addColorStop(.06, `rgba(214,224,255,${.42 * tot * w})`); halo.addColorStop(.3, `rgba(170,190,240,${.14 * tot * w})`); halo.addColorStop(1, 'rgba(150,170,230,0)'); g.fillStyle = halo; g.globalAlpha = 1; g.fillRect(X - r * 2.5, Y - r * 2.5, r * 5, r * 5); for (let j = 0; j < 120; j++) { const a = R() * TAU, l = r * (1.3 + 1.15 * R() * (.35 + .65 * Math.abs(Math.cos(a - .2)))), q2 = g.createRadialGradient(X, Y, r * .9, X, Y, l); q2.addColorStop(0, `rgba(225,232,255,${.10 * tot * w})`); q2.addColorStop(1, 'rgba(180,200,255,0)'); g.fillStyle = q2; const s = .05 + .16 * R(); g.beginPath(); g.moveTo(X + Math.cos(a - s) * r * .9, Y + Math.sin(a - s) * r * .9); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.lineTo(X + Math.cos(a + s) * r * .9, Y + Math.sin(a + s) * r * .9); g.fill(); } g.restore(); }
        g.globalAlpha = w; const disc = g.createRadialGradient(X, Y, 0, X, Y, r); disc.addColorStop(0, '#fff6dc'); disc.addColorStop(.7, '#ffdf9a'); disc.addColorStop(1, '#f0a24c'); g.fillStyle = disc; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); g.fillStyle = '#0a101e'; g.beginPath(); g.save(); g.arc(X, Y, r * 1.03, 0, TAU); g.clip(); g.beginPath(); g.arc(X + mx * r, Y - my * r, r * e.k, 0, TAU); g.fill(); g.restore(); g.globalAlpha = 1;
        if (!yr.cap || yr.cap.k !== k) { const z = fmtIn({ timeZone: yr.c.zone, day: 'numeric', month: 'long', year: 'numeric' }).format(e.t[1]), pc = e.o === 1 ? 100 : Math.min(99, Math.round(e.o * 100)); yr.cap = { k, s: sprite([{ s: z, size: .040, color: '#d9d3c4', font: SANS, weight: 400 }, { s: e.o === 1 ? t('total') : t('ecl', { p: pc }), size: .058, color: '#ffeec6' }], k, G.side ? .62 : .9) }; } put(g, Fr, yr.cap.s, G.x - (G.side || 0) - yr.cap.s.w / 2, G.side ? .80 : G.sunY + G.sun * 1.45 + yr.cap.s.h, w);
      } else if (paused) { if (!yr.cap || yr.cap.k !== k) yr.cap = { k, s: sprite([{ s: fmtIn2(yr.c.zone), size: .040, color: '#d9d3c4', font: SANS, weight: 400 }, { s: t('no'), size: .050, color: '#ffeec6' }], k, .9) }; put(g, Fr, yr.cap.s, G.x - yr.cap.s.w / 2, G.sunY + yr.cap.s.h / 2, ss(0, .4, yr.pause) * (1 - ss(2.1, 2.6, yr.pause))); }
      // words: month while drawing, the sum at the end, the warning always
      const key = (yr.done ? 'd' : 'm' + new Date(NOON(Math.min(51, i))).getUTCMonth()) + k; if (yr.hk !== key) { yr.hk = key; const mon = new Intl.DateTimeFormat(ctx.lang === 'en' ? 'en-GB' : ctx.lang, { month: 'long', timeZone: 'UTC' }).format(NOON(Math.min(51, i))); yr.hs = sprite(yr.done ? [{ s: t('y1', { c: nameOf(yr.c) }), size: .076, color: '#ffeec6' }, { s: t('y2', { a: hm(yr.max), b: hm(yr.min) }), size: .035, color: '#e6e0d2', font: SANS, weight: 400 }] : [{ s: `${mon} 2027`, size: .060, color: '#ffeec6' }], k, .92); } if (!(paused && yr.e)) put(g, Fr, yr.hs, G.x - yr.hs.w / 2, G.top, 1);
      if (!yr.warn || yr.wk !== k) { yr.wk = k; yr.warn = sprite([{ s: t('warn'), size: .034, color: '#f2c14e', font: SANS, weight: 600 }], k, .9); } put(g, Fr, yr.warn, G.x - yr.warn.w / 2, G.warn + yr.warn.h, 1); Fr.touch();
    }
    const fmtIn2 = z => new Intl.DateTimeFormat(ctx.lang === 'en' ? 'en-GB' : ctx.lang, { timeZone: z, day: 'numeric', month: 'long', year: 'numeric' }).format(Date.UTC(2027, 7, 2, 12));

    /* ───────── midnight moves on while we watch ───────── */
    function jumped(i) {
      cur = i; layKey = ''; flare = 1; dirty = true; aim(false); if (mode === 'year') return; const j = jumps[i]; audio.chime(659.25, { gain: .3 }); audio.chime(987.77, { gain: .2, delay: .25 }); if (!soft()) audio.bell({ gain: .4, delay: .1 });
      ui.toast(`${j.c.map(nameOf).join(' · ')}: 2027`); const c = j.c.find(q => q === own) || (j.at === mine ? j.c[0] : null); if (c && !wish) setTimeout(() => { if (!dead && !wish && mode !== 'year') { frameCities(); send(c); } }, 900);
    }
    function frameCities() { const f = ctx.frame, v = scene.view; if (mode === 'globe') { const G = globeOf(v); for (const p of places) place(p, G); } else { const o = screenOf([azC, 0], f), dx = wrap(azC + f.pan[0] / f.focal) * f.focal; for (const p of places) { p.sx = v[0] / 2 + dx + p.x; p.sy = o[1] + p.y; p.vis = p.show && dx + p.x > -v[0] && dx + p.x < v[0] ? 1 : 0; } } }

    scene.sky.dark = ctx.granted.camera ? .86 : 0; scene.sky.stars = ua ? -1 : 1; if (ctx.granted.camera) scene.look.exposure = Math.min(1, baseLook.exposure) * .85;
    let demoAt = 2.6;
    lonC = ((cur >= 0 ? jumps[cur].c[0].lon : 170) - 14) * RAD; ui.hint(t(ua ? 'hintSoft' : 'turn')); buttons();
    return {
      update(dt) {
        if (dead) return; T += dt; const now = clock(), f = ctx.frame, i = idxAt(now); if (i !== cur) jumped(i); if (resultAt && T > resultAt) finishYear();
        if (mode === 'year') { year(dt); return; }
        const L = scene.back, Fr = F(), g = Fr.g, v = scene.view; if (mode === 'sky') { aim(false); azC += wrap(azGo - azC) * (1 - Math.exp(-dt / .5)); } if (layKey !== Fr.W + 'x' + Fr.H + scene.look.exposure) layout();
        flare = Math.max(0, flare - dt / 3); const dim = wish ? 1 - .86 * ss(0, .8, wish.t) * (1 - ss(wish.end - .9, wish.end, wish.t)) : 1; if (mode === 'globe') { if (!down) { lonC += spin * dt; spin *= Math.exp(-dt / .8); } } frameCities();
        // the veil / the globe on the lower layer
        tick++; const moved = Math.abs(f.pan[0] - lastPan) + Math.abs(f.pan[1] - (lastPan.y || 0)) > .0008; if (mode === 'globe') { if (dirty || down || Math.abs(spin) > .002 || tick % 30 === 0) { globe(L, globeOf(v)); L.touch(); dirty = false; } }
        else if (dirty || moved || tick % 2 === 0) { const c = screenOf([azC, 0], f), dx = wrap(azC + f.pan[0] / f.focal) * f.focal, live = now >= FIRST && now < LAST ? 1 : .28, S0 = places[0], hem = c[1] + layoutHem(); L.g.setTransform(1, 0, 0, 1, 0, 0); L.g.clearRect(0, 0, L.W, L.H); if (Math.abs(dx) < v[0] / 2 + 1.2) curtain(L, v[0] / 2 + dx, hem, v[1] > 1.3 ? .74 : .5, live * (1 + (soft() ? .3 : .6) * flare) * mix(.45, 1, dim)); L.touch(); dirty = false; }
        lastPan = f.pan[0];
        // cities
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, Fr.W, Fr.H); let n = 0;
        const order = mode === 'globe' ? [...places].sort((a, b) => Math.abs(a.r) - Math.abs(b.r)) : places, boxes = [];
        for (const p of order) {
          if (p.vis < .02 || !p.show) continue; const had = p.r >= 0, fresh = p.r === 0, nxt = p.r === -1, hot = seen.includes(p), pulse = nxt && !ctx.reduced ? .75 + .25 * Math.sin(T * 1.6) : 1, a = p.vis * mix(dim, 1, wish && wish.p === p && !wish.hit ? .6 : 0) * (had ? 1 : .62 * pulse); if (n < 120) P.set([p.sx, p.sy, had ? (fresh ? .0105 : .0078) : .0058, ...(had ? [1, .66, .26] : [.42, .60, 1]), a * (hot ? 1.3 : 1), had ? (fresh ? .9 : .5) : .2], n++ * 8);
          const w = p.lab.w, room = w - 2 * p.lab.pad + .02; let d = mode === 'globe' ? p.side : p.d; if (mode === 'globe') { if (d > 0 && p.sx + room > v[0] - .01) d = -1; else if (d < 0 && p.sx - room < .01) d = 1; } p.dd = d; const gap = p === own ? .025 : .016, x = d > 0 ? p.sx + gap - p.lab.pad : p.sx - gap - w + p.lab.pad, y = p.sy + p.lab.h * .5 + .002, b = [x + p.lab.pad, x + w - p.lab.pad, p.sy]; if (mode === 'globe') { if (boxes.some(q => q[0] < b[1] && q[1] > b[0] && Math.abs(q[2] - b[2]) < .036)) { p.la = Math.max(0, (p.la ?? 0) - dt * 3); } else { boxes.push(b); p.la = Math.min(1, (p.la ?? 1) + dt * 3); } } else p.la = 1; put(g, Fr, p.lab, x, y, a * p.la);
          if (p === own) { g.globalAlpha = a; g.strokeStyle = '#f4ead7'; g.lineWidth = .0026 * Fr.k; g.beginPath(); g.arc(p.sx * Fr.k, Fr.H - p.sy * Fr.k, .017 * Fr.k, 0, TAU); g.stroke(); g.globalAlpha = 1; }
        }
        scene.fx.points(P, n, { space: 'view' }); header(); if (wish) writeWish(dt);
        if (mode === 'sky') { // where is the light?
          const dx = wrap(azC + f.pan[0] / f.focal) * f.focal, off = Math.abs(dx) > .34; if (!off) { if ((foundT += dt) > .5 && !turned) { turned = true; if (!wish && !seen.length) ui.hint(t(soft() ? 'hintSoft' : 'hint')); } } else { foundT = 0; if (turned && Math.abs(dx) > .8 && !wish) { turned = false; ui.hint(t('turn')); } const s = Math.sign(dx), X = (v[0] / 2 + s * .455) * Fr.k, Y = Fr.H - v[1] * .47 * Fr.k, z = .022 * Fr.k, m = s * .008 * Fr.k * Math.sin(T * 3); g.strokeStyle = '#ffe2a0'; g.lineWidth = .008 * Fr.k; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = .9 * ss(.34, .5, Math.abs(dx)); for (const q of [0, -.9]) { g.beginPath(); g.moveTo(X + m + s * (q - .5) * z, Y - z); g.lineTo(X + m + s * (q + .5) * z, Y); g.lineTo(X + m + s * (q - .5) * z, Y + z); g.stroke(); g.globalAlpha *= .5; } g.globalAlpha = 1; }
        }
        Fr.touch();
      },
      pointer(type, p, e) {
        if (mode === 'year') return; const last = down, at = (e?.timeStamp || performance.now()) / 1000;
        if (type === 'down') { down = { p0: p, p, path: [[at, p]], drag: false }; spin = 0; return; } if (!last) return; const dx = p[0] - last.p[0], dy = p[1] - last.p[1]; last.p = p; last.path.push([at, p]); if (last.path.length > 20) last.path.shift(); const X = p[0] - last.p0[0], Y = p[1] - last.p0[1]; if (!last.drag && Math.hypot(X, Y) > .03) last.drag = Math.abs(X) > Math.abs(Y) ? 'x' : 'y';
        if (type === 'move') { if (mode === 'globe') { if (last.drag) { lonC -= dx / globeOf(scene.view).r; latC = clamp(latC - dy * 60, -30, 45); } } else if (last.drag === 'x') ctx.world.drag(dx, 0); return; }
        down = null; let i = last.path.length - 1; while (i > 0 && at - last.path[i][0] < .16) i--; if (at - last.path[0][0] < .5) i = 0; const h = Math.max(.03, at - last.path[i][0]); let vx = (p[0] - last.path[i][1][0]) / h, vy = (p[1] - last.path[i][1][1]) / h; if (vy < .25 && Y > .09) { vx = X; vy = Y; } const on = places.filter(c => c.vis > .3 && c.show && c.sx > -.05 && c.sx < scene.view[0] + .05);
        if (!last.drag) { let b = null, bd = .11; for (const c of on) { const d = (c.dd || c.d) * (p[0] - c.sx), lx = d > 0 ? Math.max(0, d - c.lab.w) : -d, q = Math.hypot(lx, (p[1] - c.sy) * 1.5); if (q < bd) { bd = q; b = c; } } if (b) send(b); return; }
        if (mode === 'globe') { spin = clamp(-vx / globeOf(scene.view).r * .6, -2.5, 2.5); return; }
        if (last.drag === 'y' && Y > .04 && (vy > .25 || Y > .09)) { const l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l; let b = null, bd = 1e9; for (const c of on) { const a = c.sx - last.p0[0], e = c.sy - last.p0[1], along = a * ux + e * uy; if (along < .05) continue; const q = Math.abs(a * uy - e * ux) / (.12 + along * .5) + (c.r < 0 ? .25 : 0) + Math.abs(along - Math.hypot(X, Y) - .35) * .10; if (q < bd) { bd = q; b = c; } } if (b) send(b); }
      },
      demo(t2, dt) {
        if (mode === 'year') return; if (mode === 'sky') { const f = ctx.frame, dx = wrap(azC + f.pan[0] / f.focal) * f.focal; if (Math.abs(dx) > .03) ctx.world.drag(clamp(-dx * 1.4 * dt, -.03, .03), 0); }
        if (t2 > demoAt && !wish) { demoAt = t2 + 1.2; const L2 = places.filter(p => p.r >= 0 && p.vis > .5 && p.sx > .05 && p.sx < scene.view[0] - .05 && !seen.includes(p)).sort((a, b) => a.r - b.r); if (seen.length < 2 && L2[0]) send(L2[seen.length % L2.length]); else if (seen.length || !L2[0]) toYear(); }
      },
      dispose() { dead = true; pick.remove(); ui.hint(null); },
    };
    function layoutHem() { const v = scene.view, tall = v[1] > 1.3, cam = ctx.granted.camera && !!scene.source, ground = (cam ? .45 : .30) * v[1], c = clipRect(v); return Math.max(.3, (tall ? c.y + c.h * .775 : .74) - ground) * .352; }
  },
};
