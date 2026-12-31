// uvas.js — "¡Doce!": the twelve grapes of the Puerta del Sol with your own mouth. Quarters first (a trap), then twelve bells.
import { YEAR, clipRect } from '../contract.js';

const PAPER = '#f4ead7', GOLD = '#f2c14e', EMBER = '#e8703a', FROST = '#9cc4ff', INK = '#070a14', TAU = Math.PI * 2;
const SERIF = 'ui-serif,"New York",Georgia,"Noto Serif",serif', SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif';
const TINT = [GOLD, FROST, '#ff9f7a', '#c9b3ff'];
const OPEN = .3, SHUT = .17, FOUL = .42;                      // jawOpen 0..1: eats | counts as closed again | clearly open too early (talking stays below)
const FULL = { carillon: 2.2, pairs: 4, pair: 1.5, rest: 1.7, bells: 12, gap: 3 }, SHORT = { carillon: 1.2, pairs: 2, pair: 1.25, rest: 1.2, bells: 4, gap: 2.4 };
const RING = 26, RING_DT = .08, COLS = 6;                     // the last two seconds: 26 small pictures in one canvas
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, x) => a + (b - a) * x, ease = x => 1 - (1 - clamp(x, 0, 1)) ** 3, soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

function text(g, s, x, y, size, max, { font = SERIF, weight = 500, color = PAPER, halo = 0 } = {}) {
  g.font = `${weight} ${size}px ${font}`; const w = g.measureText(s).width; if (w > max) { size *= max / w; g.font = `${weight} ${size}px ${font}`; }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  if (halo) { g.save(); g.shadowColor = 'rgba(7,10,20,.85)'; for (const b of [.4, .1]) { g.shadowBlur = size * b * halo; g.fillText(s, x, y); } g.restore(); } else g.fillText(s, x, y); return Math.min(w, max);
}
/** A green table grape, lit from the upper left, light glowing through the lower right. r = radius in px. */
function grape(g, x, y, r, rot = 0, squash = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / squash, squash * 1.14);
  let q = g.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); q.addColorStop(0, '#eef2b0'); q.addColorStop(.35, '#bfd06a'); q.addColorStop(.78, '#7d9a3c'); q.addColorStop(1, '#46611f');
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  q = g.createRadialGradient(r * .38, r * .45, 0, r * .38, r * .45, r * .7); q.addColorStop(0, 'rgba(255,240,150,.65)'); q.addColorStop(1, 'rgba(255,240,150,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,250,.9)'; g.beginPath(); g.ellipse(-r * .36, -r * .46, r * .2, r * .11, -.7, 0, TAU); g.fill();
  g.strokeStyle = '#7a5a34'; g.lineWidth = r * .14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -r * .96); g.quadraticCurveTo(r * .05, -r * 1.2, r * .2, -r * 1.3); g.stroke(); g.restore();
}
/** The friendly moon that eats for you when there is no camera. jaw 0..1, look = where the eyes turn [-1..1]. */
function moon(g, x, y, r, jaw, t, happy, look = [0, 0]) {
  g.save(); g.translate(x, y); let q = g.createRadialGradient(0, 0, r * .8, 0, 0, r * 2.1); q.addColorStop(0, 'rgba(242,193,78,.34)'); q.addColorStop(1, 'rgba(242,193,78,0)'); g.fillStyle = q; g.fillRect(-r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
  q = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); q.addColorStop(0, '#fff7e0'); q.addColorStop(.55, '#f7dc9c'); q.addColorStop(1, '#d99a4c'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = 'rgba(190,120,60,.16)'; for (const [a, b, c] of [[-.55, -.52, .15], [.6, -.35, .11], [.45, .62, .13], [-.7, .2, .09], [.1, -.74, .08]]) { g.beginPath(); g.arc(a * r, b * r, c * r, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(232,112,58,.28)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * .5, r * .16, r * .15, r * .1, 0, 0, TAU); g.fill(); }
  const wink = Math.sin(t * .9) > .985; g.strokeStyle = g.fillStyle = '#3a2418'; g.lineCap = 'round'; g.lineWidth = r * .055;
  for (const s of [-1, 1]) { const ex = s * r * .3 + look[0] * r * .05, ey = -r * .14 - look[1] * r * .06; if (happy > .1 || wink) { g.beginPath(); g.arc(ex, ey + r * .05, r * .11, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } else { g.beginPath(); g.ellipse(ex, ey, r * .06, r * .085, 0, 0, TAU); g.fill(); } }
  const mw = r * mix(.3, .25, jaw), mh = r * (.03 + .3 * jaw); g.fillStyle = '#5a2320';
  if (jaw > .06) { g.beginPath(); g.ellipse(0, r * .36, mw, mh, 0, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = '#d8604e'; g.beginPath(); g.ellipse(0, r * .36 + mh * .85, mw * .8, mh * .6, 0, 0, TAU); g.fill(); g.restore(); } else { g.beginPath(); g.arc(0, r * .2, r * .3, Math.PI * .18, Math.PI * .82); g.stroke(); }
  g.restore();
}
const mouthY = (y, r) => y + r * .36;

export default {
  id: 'uvas',
  needs: { camera: 'user', motion: false, mic: false, body: 'face', seg: false },
  strings: {
    sk: { title: '¡Doce! Dvanásť hrozien', verb: 'Jedz', line: 'Španielska polnoc: na každý úder zjedz jedno zrnko. Otvor ústa, ale nie skôr.', safe: 'Skutočné hrozno malým deťom vždy pozdĺžne rozkroj na štvrtiny.', full: 'Dvanásť úderov', short: 'Tréning 15 s', test: 'Otvor ústa na skúšku. Toto kolo sa nahrá a zostane v telefóne.', testNo: 'Kamera nevidí tvár. Ťukaj a mesiac bude jesť za teba.', fear: 'Ešte nie! Toto sú len štvrťhodinové údery.', go: 'Teraz! Na každý úder jedno zrnko.', goTap: 'Teraz! Na každý úder ťukni.', yum: 'Mňam', chew: 'Najprv prežuť', stamp: '¡UVA ANULADA!', why: 'Priskoro. Dvanásť ešte nebije.', review: 'KONTROLA ZRNKA', warm: 'Nič sa nestalo, dvanásť zrniek stále čaká.', lip: 'ústa otvorené', happy: '¡Feliz {y}!', happy2: 'Šťastný nový rok', all: 'Všetkých {b}!', end: 'Zjedené: {n} z {b}', team: 'Zrnká šťastia spolu: {n}', endLine: 'V Španielsku je každé zrnko jeden šťastný mesiac.', faces: 'Pri stole: {n}' },
    en: { title: '¡Doce! Twelve grapes', verb: 'Eat', line: 'Midnight in Spain: one grape for every bell. Open your mouth, but not too early.', safe: 'Real grapes for small children: always cut them lengthwise into quarters.', full: 'Twelve bells', short: 'Practice, 15 s', test: 'Open your mouth to try it. This round is recorded and stays on your phone.', testNo: 'No face in view. Tap, and the moon will eat for you.', fear: 'Not yet! These are only the quarters.', go: 'Now! One grape for every bell.', goTap: 'Now! Tap on every bell.', yum: 'Yum', chew: 'Chew first', stamp: '¡UVA ANULADA!', why: 'Too early. It isn’t twelve yet.', review: 'GRAPE REVIEW', warm: 'No harm done, all twelve are still waiting.', lip: 'mouth open', happy: '¡Feliz {y}!', happy2: 'Happy New Year', all: 'All {b}!', end: '{n} of {b} grapes', team: '{n} lucky grapes together', endLine: 'In Spain every grape stands for one lucky month.', faces: 'At the table: {n}' },
    es: { title: '¡Doce!', verb: 'Come', line: 'Una uva por campanada. Abre la boca a tiempo y no te líes con los cuartos.', safe: 'Las uvas de verdad, para los peques: siempre cortadas a lo largo en cuartos.', full: 'Las doce', short: 'Ensayo de 15 s', test: 'Abre la boca para probar. Esta ronda se graba y se queda en tu móvil.', testNo: 'No veo ninguna cara. Toca y la luna comerá por ti.', fear: '¡Todavía no! Que son los cuartos.', go: '¡Ahora sí! Una uva por campanada.', goTap: '¡Ahora sí! Toca en cada campanada.', yum: 'Ñam', chew: 'Primero mastica', stamp: '¡UVA ANULADA!', why: '¡Que eran los cuartos!', review: 'REVISIÓN DE LA UVA', warm: 'No pasa nada, las doce te siguen esperando.', lip: 'boca abierta', happy: '¡Feliz {y}!', happy2: 'Y que se cumpla todo', all: '¡Las {b}!', end: '{n} de {b} uvas', team: '{n} uvas de la suerte entre todos', endLine: 'Cada uva, un mes de buena suerte.', faces: 'En la mesa: {n}' },
    uk: { title: '¡Doce! 12 виноградин', verb: 'Їжте', line: 'Іспанський Новий рік: одна виноградина на кожен удар. Відкрийте рот, але не зарано.', safe: 'Справжній виноград для малих дітей завжди розрізайте вздовж на чотири частини.', full: 'Дванадцять ударів', short: 'Тренування, 15 с', test: 'Спробуйте відкрити рот. Цей раунд запишеться й залишиться в телефоні.', testNo: 'Обличчя не видно. Торкайтеся екрана, і місяць їстиме за вас.', fear: 'Ще ні! Це лише чверті.', go: 'Тепер! Одна виноградина на кожен удар.', goTap: 'Тепер! Торкайтеся на кожен удар.', yum: 'Ням', chew: 'Спершу прожуйте', stamp: '¡UVA ANULADA!', why: 'Зарано. Дванадцята ще не б’є.', review: 'ПЕРЕВІРКА ВИНОГРАДИНИ', warm: 'Нічого страшного, усі дванадцять ще чекають.', lip: 'рот відкрито', happy: '¡Feliz {y}!', happy2: 'З Новим роком', all: 'Усі {b}!', end: 'З’їдено: {n} з {b}', team: 'Щасливих виноградин разом: {n}', endLine: 'В Іспанії кожна виноградина — один щасливий місяць.', faces: 'За столом: {n}' },
  },
  icon(g, s, t) { // a grape drops into an open mouth
    const c = (t / 1.7) % 1, jaw = c < .25 ? 0 : c < .62 ? soft((c - .25) / .2) : 1 - soft((c - .62) / .08), r = s * .3, x = s * .5, y = s * .62; g.save();
    moon(g, x, y, r, jaw, 1, c > .66 ? 1 : 0, [0, 1]); if (c < .64) grape(g, x, mix(-s * .05, mouthY(y, r), (c / .64) ** 1.6), s * .075, c * 3); g.restore();
  },

  mount(ctx) {
    const { ui, scene, audio } = ctx, T = (k, v) => ctx.t(k, v), Rn = ctx.rng(ctx.seed), calm = () => ctx.calm;
    let mode = FULL, st = 'lobby', t = 0, clock = 0, dead = false, ev = [], evI = 0, bell = 0, bellT = 99, pairT = 99, pairs = 0, hush = 0, demoOn = false, lastFace = -1, replayUsed = false, rep = null, done = 0, said = '', carT = 99, auto = false;
    const players = [], drops = [], words = [], seenG = [];
    const player = kind => ({ kind, id: players.length, x: .5, y: .9, tx: .5, ty: .9, w: .3, tw: .3, jaw: 0, raw: 0, tap: 0, seen: 0, n: 0, foul: 0, got: [], chewed: true, over: 0, g: null, happy: 0, bump: 0, flag: 0 });
    const cr = () => clipRect(scene.view), faces = () => players.filter(p => p.kind === 'face' && p.seen < 1.5), team = () => players.reduce((a, p) => a + p.n, 0);
    const src = () => { const e = scene.source && scene.source.el; return e && e.videoWidth && e.readyState >= 2 ? e : null; };

    /* ───── who is at the table ───── */
    function people(dt) {
      const L = src() && ctx.body ? ctx.body.latest() : null, F = L && L.faces ? L.faces : [];
      for (const p of players) p.seen += dt;
      if (L && L.t !== lastFace) {
        lastFace = L.t; const free = F.filter(f => f && f.box && f.box[2] > .05).map(f => ({ f, m: f.mouth || [f.box[0] + f.box[2] / 2, f.box[1] + f.box[3] * .24], p: null }));
        const pairsOf = []; for (const a of free) for (const p of players) if (p.kind === 'face') { const d = Math.hypot(a.m[0] - p.tx, a.m[1] - p.ty); if (p.seen < 1.5 ? d < Math.max(p.tw, a.f.box[2]) * 1.1 : true) pairsOf.push([d + (p.seen < 1.5 ? 0 : 5), a, p]); }
        pairsOf.sort((a, b) => a[0] - b[0]); const used = new Set(); for (const [, a, p] of pairsOf) if (!a.p && !used.has(p)) { a.p = p; used.add(p); }
        for (const a of free) {
          let p = a.p, fresh = false; if (!p) { p = players.find(q => q.kind === 'moon'); if (p) { p.kind = 'face'; fresh = true; } else if (players.length < 4) { p = player('face'); players.push(p); fresh = true; } else continue; }
          if (fresh || p.seen > 1) { p.x = a.m[0]; p.y = a.m[1]; p.w = a.f.box[2]; } p.tx = a.m[0]; p.ty = a.m[1]; p.tw = a.f.box[2]; p.box = a.f.box; p.raw = a.f.jaw || 0; p.seen = 0;
        }
      }
      if (!players.length || (!faces().length && st !== 'over' && clock > (src() ? 5 : 0) && !players.some(p => p.kind === 'moon') && players.length < 4 && !players.some(p => p.n))) if (!players.some(p => p.kind === 'moon') && (!src() || clock > 5)) players.push(player('moon'));
      const c = cr(), k = Math.min(1, dt * 16);
      for (const p of players) {
        if (p.kind === 'moon') { p.w = p.tw = src() ? .3 : .52; p.tx = c.x + c.w * .5; p.ty = src() ? c.y + c.h * .36 : c.y + c.h * .47 - p.w * .18; p.seen = 0; p.raw = 0; }
        p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.w += (p.tw - p.w) * k; p.tap = Math.max(0, p.tap - dt); p.happy = Math.max(0, p.happy - dt); p.bump = Math.max(0, p.bump - dt * 3); p.flag = Math.max(0, p.flag - dt);
        const want = p.tap > 0 ? 1 : p.seen > .7 ? 0 : p.raw; p.jaw += (want - p.jaw) * Math.min(1, dt * 24); if (p.jaw < SHUT) p.chewed = true;
      }
    }
    const here = p => p.seen < 1.2;

    /* ───── the clock of the square ───── */
    function plan() {
      const e = [], m = mode; let a = .5; e.push([a, 'carillon']); a += m.carillon; for (let i = 0; i < m.pairs; i++) { e.push([a, 'pair', i]); a += m.pair; } e.push([a - .35, 'endpairs']); a += m.rest;
      e.push([a - .9, 'ready']); for (let i = 0; i < m.bells; i++) { e.push([a, 'bell', i + 1]); a += m.gap; } e.push([a + .1, 'feliz']); e.push([a + (m === FULL ? 5.2 : 4.6), 'over']); return e;
    }
    function start(m) {
      if (st !== 'lobby') return; mode = m; st = 'play'; t = 0; evI = 0; ev = plan(); bell = 0; pairs = 0; bellT = pairT = 99; replayUsed = false; ringN = 0; for (const p of players) { p.n = 0; p.got = []; p.foul = 0; p.chewed = true; p.g = null; }
      ui.actions([]); ui.hint(null); ui.say(''); const c = ctx.clip; if (c && c.state === 'idle' && c.supported !== false && ctx.tier > 0) { auto = true; Promise.resolve().then(() => c.start()).catch(() => { auto = false; }); }
    }
    function fire(k, v) {
      if (k === 'carillon') { carT = 0; const n = mode === FULL ? 14 : 8, up = [0, 4, 7, 12, 11, 7, 4, 9, 7, 5, 4, 2, 4, 0]; for (let i = 0; i < n; i++) audio.chime(784 * 2 ** (up[i] / 12), { delay: i * .13, gain: .4 }); }
      else if (k === 'pair') { pairT = 0; pairs = v + 1; hush = 1; audio.chime(659, { gain: .95 }); audio.chime(494, { gain: .95, delay: .42 }); if (v === 0) { ui.hint(T('fear')); for (const p of players) { p.armed = p.jaw < .3; p.over = 0; p.g = { t: 0, tease: true, k: Rn() * 6 }; } } }
      else if (k === 'endpairs') { hush = 0; for (const p of players) if (p.g && p.g.tease) p.g.leave = p.g.t; }
      else if (k === 'ready') { ui.hint(T(players.some(p => p.kind === 'face') ? 'go' : 'goTap')); }
      else if (k === 'bell') { bell = v; bellT = 0; audio.bell({ gain: calm() ? .55 : 1 }); if (v === 3) ui.hint(null); for (const p of players) { if (p.g && !p.g.eaten && !p.g.miss) p.g.miss = p.g.t; p.old = p.g && p.g.miss != null ? p.g : null; p.g = here(p) ? { t: 0, no: v, k: Rn() * 6, side: Rn() < .5 ? -1 : 1 } : null; } }
      else if (k === 'feliz') { done = .001; ui.hint(null); for (const p of players) if (p.g && !p.g.eaten) p.g.miss = p.g.t; if (!ctx.region?.ua) audio.cheer({ gain: calm() ? .3 : .9 }); [523, 659, 784, 1047].forEach((f, i) => audio.chime(f, { delay: .1 + i * .13, gain: .6 })); show(); }
      else if (k === 'over') over();
    }
    function show() { // the sky answers
      const c = cr(), soft_ = calm(), n = soft_ ? 5 : 6; for (let i = 0; i < n; i++) {
        const g = ctx.genome.fresh(seenG, ctx.freshSeed()); seenG.push(g); const x = c.x + c.w * [.24, .76, .5, .18, .82, .5][i], y = soft_ ? c.y + c.h * [.3, .3, .36, .24, .25][i % 5] : c.y + c.h * [.72, .76, .83, .6, .62, .74][i];
        ctx.fx.launch({ genome: g, at: [x, y], from: soft_ ? undefined : [x + (x < .5 ? .08 : -.08), -.04], space: 'view', size: soft_ ? .75 : .8, delay: i * (soft_ ? .35 : .55), style: soft_ ? 'bloom' : 'firework', onBurst: () => { if (!soft_ && !dead) { audio.boom({ size: .9, pan: (x - .5) * 1.4, far: .4 }); audio.crackle({ delay: .3, gain: .5 }); } } });
      }
    }
    function over() {
      if (st === 'over') return; st = 'over'; const P = players.filter(p => p.kind === 'moon' || p.n || here(p)), best = Math.max(0, ...P.map(p => p.n)), b = mode.bells;
      ctx.reward({ seed: ctx.seed, score: best, genome: seenG[0] });
      Promise.resolve(ui.result({ title: P.length > 1 ? T('team', { n: team() }) : best === b ? T('all', { b }) : T('end', { n: best, b }), line: T('endLine'), again: true })).then(v => { if (!dead && v == null) { st = 'lobby'; done = 0; bell = 0; lobby(); } });
    }

    /* ───── eating ───── */
    const reach = p => p.w * (p.kind === 'moon' ? .5 : .55);
    function splash(p, n) { const s = p.w; for (let i = 0; i < n && drops.length < 90; i++) { const a = -Math.PI * Rn(), v = s * (.8 + 1.9 * Rn()); drops.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, r: s * (.012 + .03 * Rn()), t: 0, L: .5 + .5 * Rn(), c: Rn() < .7 ? '#d5e27c' : '#fdf6c8' }); } }
    function say(p, s, c) { words.push({ x: p.x + p.w * (Rn() < .5 ? -.62 : .62), y: p.y + p.w * .12, s, c, t: 0, z: p.w, r: (Rn() - .5) * .3 }); if (words.length > 8) words.shift(); }
    function eat(p) { const g = p.g; g.eaten = g.t; p.n++; p.got[g.no] = true; p.chewed = false; p.happy = .7; p.bump = 1; splash(p, 20); say(p, T('yum'), TINT[p.id]); audio.chime([523, 587, 659, 784, 880][(p.n - 1) % 5] * (p.n > 5 ? 2 : 1) * (p.n > 10 ? 1.5 : 1), { gain: .55, pan: (p.x - .5) }); audio.rustle({ sec: .16, gain: .5 }); try { navigator.vibrate?.(12); } catch (e) { /* no */ } }
    function bites(dt) {
      for (const p of players) {
        for (const g of [p.old, p.g]) if (g) g.t += dt; if (p.old && p.old.t - p.old.miss > 1) p.old = null;
        const g = p.g; if (!g) continue;
        if (g.tease) { if (g.leave != null && g.t - g.leave > .8) p.g = null; if (p.jaw < .3) p.armed = true;
          if (hush && p.armed && g.leave == null && here(p)) { if (p.jaw > FOUL) p.over += dt; else p.over = 0; if (p.over > .1 && t > ev[1][0] + .35) foul(p); } continue; }
        if (g.eaten != null || g.miss != null) continue;
        if (g.t > .62 && p.jaw > OPEN) { if (p.chewed) { eat(p); continue; } if (!g.told && g.t > 1.1) { g.told = true; say(p, T('chew'), PAPER); } }
        if (g.t > mode.gap - .35) g.miss = g.t;
      }
    }
    function foul(p) {
      p.over = 0; p.armed = false; p.foul++; p.flag = 3; p.g = null; if (p.foul > 2) return; audio.whistleRef({ gain: calm() ? .35 : .8 }); say(p, '✕', EMBER);
      if (replayUsed || ringN < 8) { ui.hint(T('why')); return; } replayUsed = true; rep = { p, t: -.55, jaw: p.jaw, n: Math.min(RING, ringN), head: ringN }; ui.hint(null);
    }

    /* ───── the last two seconds, kept only in memory ───── */
    let ring = null, rg = null, ringN = 0, ringT = 0, RW = 0, RH = 0; const track = [];
    function remember(dt) {
      if ((ringT += dt) < RING_DT) return; ringT = 0; const e = src(), v = scene.view, f = ctx.frame;
      if (!ring) { const k = 250 / Math.min(v[0], v[1]); RW = Math.round(v[0] * k); RH = Math.round(v[1] * k); ring = document.createElement('canvas'); ring.width = RW * COLS; ring.height = RH * Math.ceil(RING / COLS); rg = ring.getContext('2d', { alpha: false }); }
      const i = ringN % RING, x = (i % COLS) * RW, y = Math.floor(i / COLS) * RH;
      if (e && f) { const sw = e.videoWidth, sh = e.videoHeight, cw = sw * f.fit[0], ch = sh * f.fit[1]; rg.save(); rg.beginPath(); rg.rect(x, y, RW, RH); rg.clip(); rg.translate(x, y); if (f.mirror) { rg.translate(RW, 0); rg.scale(-1, 1); } try { rg.drawImage(e, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, RW, RH); } catch (q) { /* skip */ } rg.restore(); }
      track[i] = { cam: !!e, p: players.map(p => ({ id: p.id, kind: p.kind, x: p.x, y: p.y, w: p.w, jaw: p.jaw, g: p.g ? pos(p, p.g) : null })) }; ringN++;
    }
    function replay() { // slow motion with two measuring lines on the lips; returns true while it runs
      const l = scene.front, g = l.g, W = l.W, H = l.H, k = l.k, slow = (rep.n - 1) * RING_DT / .5, hold = 2.1, A = soft((rep.t + .1) / .3) * (1 - soft((rep.t - slow - hold) / .35));
      if (rep.t > slow + hold + .35) { rep = null; ui.hint(T('warm')); setTimeout(() => { if (!dead && hush) ui.hint(T('fear')); }, 1500); return; } if (A <= 0) return;
      const u = clamp(rep.t / slow, 0, 1) * (rep.n - 1), a = Math.floor(u), fr = u - a, at = q => (rep.head - rep.n + Math.min(q, rep.n - 1) + RING * 4) % RING, ta = track[at(a)], tb = track[at(a + 1)] || ta, end = soft((rep.t - slow) / .3);
      const me = ta.p.find(q => q.id === rep.p.id) || rep.p, me2 = tb.p.find(q => q.id === rep.p.id) || me, mx = mix(me.x, me2.x, fr), my = mix(me.y, me2.y, fr), mw = mix(me.w, me2.w, fr), jaw = mix(me.jaw, me2.jaw, fr);
      const c = cr(), Z = mix(1, clamp(.62 / mw, 1.05, 2.3), soft(u / (rep.n * .75))), [px, py] = l.xy([mx, my]), tx = mix(px, W / 2, soft(u / (rep.n * .75))), ty = mix(py, H * .47, soft(u / (rep.n * .75)));
      g.save(); g.globalAlpha = A; g.fillStyle = INK; g.fillRect(0, 0, W, H); g.translate(tx, ty); g.scale(Z, Z); g.translate(-px, -py);
      const cell = (i, al) => { g.globalAlpha = al; g.drawImage(ring, (i % COLS) * RW + .5, Math.floor(i / COLS) * RH + .5, RW - 1, RH - 1, 0, 0, W, H); };
      if (ta.cam) { g.imageSmoothingQuality = 'high'; cell(at(a), A); if (fr > .05) cell(at(a + 1), A * fr); } else { night(g, l); g.globalAlpha = A; }
      if (me.kind === 'moon') moon(g, px, py - me.w * k * .5 * .36, me.w * k * .5, jaw, 1, 0, [0, .4]); if (me.g) { const [gx, gy] = l.xy([me.g[0], me.g[1]]); grape(g, gx, gy, me.g[2] * k, me.g[3]); } g.restore();
      // cool grade and letterbox, own look: a paper evening newspaper, not a TV brand
      g.globalAlpha = A; g.fillStyle = 'rgba(13,20,38,.26)'; g.fillRect(0, 0, W, H); const [x0, yT] = l.xy([c.x, c.y + c.h]), cw = c.w * k, half = Math.max(.02, jaw * (me.kind === 'moon' ? .3 : .34)) * mw * k * Z * .5, sweep = soft((u / (rep.n - 1) - .35) / .3);
      const measure = (y, col, lab, up) => { g.strokeStyle = col; g.lineWidth = Math.max(1.5, k * .0048); g.beginPath(); g.moveTo(tx - W * sweep, y); g.lineTo(tx + W * sweep, y); g.stroke(); g.fillStyle = col; for (const s of [-1, 1]) { g.beginPath(); g.arc(tx + s * mw * k * Z * .24 * sweep, y, k * .009, 0, TAU); g.fill(); } void lab; void up; };
      if (sweep > .02) { g.save(); const q = g.createLinearGradient(0, ty - half, 0, ty + half); q.addColorStop(0, 'rgba(156,196,255,.26)'); q.addColorStop(1, 'rgba(232,112,58,.26)'); g.fillStyle = q; g.fillRect(tx - W * sweep, ty - half, 2 * W * sweep, half * 2); measure(ty - half, FROST); measure(ty + half, EMBER); g.setLineDash([k * .012, k * .012]); g.strokeStyle = 'rgba(244,234,215,.8)'; g.lineWidth = k * .003; g.beginPath(); g.moveTo(tx, ty - half - k * .34 * sweep); g.lineTo(tx, ty - half); g.moveTo(tx, ty + half); g.lineTo(tx, ty + half + k * .2 * sweep); g.stroke(); g.setLineDash([]);
        g.globalAlpha = A * sweep; const lx = x0 + cw * .8, s = `${T('lip')}: ${Math.round(clamp(jaw, 0, 1) * 100)} %`; text(g, s, lx, ty + half + k * .055, k * .036, cw * .34, { font: SANS, weight: 600, halo: 1 }); g.restore(); }
      { const y = yT + cw * .1; g.globalAlpha = A; g.fillStyle = PAPER; const w = cw * .66; g.fillRect(x0 + (cw - w) / 2, y - cw * .052, w, cw * .078); text(g, T('review'), x0 + cw / 2, y + cw * .001, cw * .043, w * .9, { font: SANS, weight: 700, color: INK }); const pr = clamp(rep.t / slow, 0, 1); g.fillStyle = EMBER; g.fillRect(x0 + (cw - w) / 2, y + cw * .026, w * pr, cw * .008); }
      if (end > 0) { const s = mix(1.5, 1, ease((rep.t - slow) / .22)); g.save(); g.globalAlpha = A * end; g.translate(x0 + cw / 2, ty + Math.max(half, k * .1) + cw * .36); g.rotate(-.055); g.scale(s, s); const w = cw * .9, h = cw * .215; g.fillStyle = PAPER; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = k * .05; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; g.strokeStyle = EMBER; g.lineWidth = k * .006; g.strokeRect(-w / 2 + k * .014, -h / 2 + k * .014, w - k * .028, h - k * .028);
        grape(g, -w * .4, 0, h * .24, -.3); g.strokeStyle = EMBER; g.lineWidth = h * .075; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w * .4 - h * .28, h * .3); g.lineTo(-w * .4 + h * .28, -h * .3); g.stroke(); text(g, T('stamp'), w * .065, h * .03, h * .48, w * .74, { weight: 700, color: '#a8391b' }); text(g, T('why'), w * .065, h * .31, h * .2, w * .74, { font: SANS, weight: 600, color: INK }); g.restore(); if (!rep.rang) { rep.rang = true; audio.tick(); audio.chime(330, { gain: .6 }); } }
      g.globalAlpha = 1;
    }

    /* ───── pictures ───── */
    const origin = () => { const c = cr(); return [c.x + c.w * .5, c.y + c.h - c.w * .16]; };
    function pos(p, g) { // [x, y, radius, turn, squash]
      const o = origin(), r = clamp(p.w * .13, .03, .075), T0 = .62;
      if (g.tease) { const a = ease(g.t / 1.1), wob = g.t * 2.1 + g.k, off = g.leave != null ? soft((g.t - g.leave) / .8) : 0, d = p.w * (.5 + .22 * Math.sin(g.t * 1.7 + g.k)); const x = p.x + Math.cos(wob) * d * .8, y = p.y - p.w * .12 + Math.sin(wob) * d * .42; return [mix(o[0], x, a), mix(o[1], y, a) + off * off * 1.4, r, wob, 1 + .06 * Math.sin(wob * 3)]; }
      const u = clamp(g.t / T0, 0, 1), e = u * u * (3 - 2 * u), bx = Math.sin(u * Math.PI) * .16 * g.side, wait = Math.max(0, g.t - T0), y1 = p.y + (g.eaten == null ? Math.sin(wait * 5) * p.w * .025 : 0) - p.w * .01; let x = mix(o[0], p.x, e) + bx, y = mix(o[1], y1, u * u * .35 + e * .65), R = r * mix(.7, 1, u), q = 1;
      if (g.eaten != null) R *= 1 - soft((g.t - g.eaten) / .1); if (g.miss != null) { const m = g.t - g.miss; x += g.side * m * .28; y += m * .25 - m * m * 1.9; q = 1 + .15 * Math.exp(-m * 6); } return [x, y, R, g.k + g.t * 2.2 * (1 - u * .8), q];
    }
    let skyKey = '', sky = null;
    function night(g, l) { const key = l.W + 'x' + l.H; if (key !== skyKey) { skyKey = key; sky = sky || document.createElement('canvas'); sky.width = l.W >> 2; sky.height = l.H >> 2; const q = sky.getContext('2d'), a = q.createLinearGradient(0, 0, 0, sky.height); a.addColorStop(0, '#0a1024'); a.addColorStop(1, '#272038'); q.fillStyle = a; q.fillRect(0, 0, sky.width, sky.height); } g.drawImage(sky, 0, 0, l.W, l.H); }
    function face(g, l) { // the clock of the square, drawn from light: ticks light up with every bell, a small ball comes down before
      const c = cr(), [x, y] = l.xy(origin()), k = l.k, r = c.w * .118 * k, a = st === 'over' || done ? 1 - soft(done * 2) : 1; if (a <= 0) return; const hit = Math.exp(-bellT * 2.6), q = g.createRadialGradient(x, y, r * .2, x, y, r * 2.1);
      g.globalAlpha = a; q.addColorStop(0, `rgba(242,193,78,${.24 + .3 * hit})`); q.addColorStop(1, 'rgba(242,193,78,0)'); g.fillStyle = q; g.fillRect(x - r * 2.1, y - r * 2.1, r * 4.2, r * 4.2); g.fillStyle = 'rgba(7,10,20,.72)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = GOLD; g.lineWidth = r * .055; g.stroke();
      const B = mode.bells; for (let i = 0; i < 12; i++) { const A = (i + 1) / 12 * TAU - Math.PI / 2, on = i < Math.round(bell * 12 / B); g.globalAlpha = a * (on ? 1 : .4); g.fillStyle = on ? GOLD : PAPER; g.beginPath(); g.arc(x + Math.cos(A) * r * .8, y + Math.sin(A) * r * .8, r * (on ? .068 : .04), 0, TAU); g.fill(); } g.globalAlpha = a;
      if (bell) text(g, String(bell), x, y + r * .26, r * (.78 + .16 * hit), r * 1.2, { color: PAPER }); else if (pairT < 9 && hush) { for (let i = 0; i < mode.pairs; i++) for (const s of [0, 1]) { const on = i < pairs - 1 || (i === pairs - 1 && pairT > s * .42); g.globalAlpha = a * (on ? 1 : .3); g.fillStyle = on ? FROST : PAPER; g.beginPath(); g.arc(x + (i - (mode.pairs - 1) / 2) * r * .3, y + (s - .5) * r * .3, r * .07, 0, TAU); g.fill(); } g.globalAlpha = a; }
      else { const m = -.5 - (st === 'play' ? clamp(1 - t / (ev.length ? ev[ev.length - mode.bells - 2][0] : 9), 0, 1) : 1) * .5; g.strokeStyle = PAPER; g.lineCap = 'round'; g.lineWidth = r * .06; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(m * Math.PI) * r * .6, y + Math.sin(m * Math.PI) * r * .6); g.moveTo(x, y); g.lineTo(x, y - r * .4); g.stroke(); }
      if (carT < mode.carillon) { const u = soft(carT / mode.carillon), Y = mix(y - r * 1.55, y - r * 1.02, u), z = g.createRadialGradient(x, Y, 0, x, Y, r * .4); z.addColorStop(0, '#fff6dc'); z.addColorStop(.3, GOLD); z.addColorStop(1, 'rgba(242,193,78,0)'); g.fillStyle = z; g.fillRect(x - r * .4, Y - r * .4, r * .8, r * .8); } g.globalAlpha = 1;
    }
    function crown(g, l, p) { // the eaten grapes grow into a garland above the head
      if (!here(p) && !p.n) return; const c = cr(), k = l.k, B = mode.bells, R = p.w * (p.kind === 'moon' ? .66 : .78), r = clamp(R * .1, .012, .05), hy = p.kind === 'moon' ? p.y + p.w * .18 : p.box ? p.y + p.w * .42 : p.y + p.w * .4;
      let top = c.y + c.h - c.w * .33, oy = Math.min(hy, top - R - r), ox = clamp(p.x, c.x + Math.min(R, c.w * .46) + r, c.x + c.w - Math.min(R, c.w * .46) - r); const span = 2.35, al = here(p) ? 1 : .4;
      for (let i = 1; i <= B; i++) { const a = Math.PI / 2 + span / 2 - (B > 1 ? (i - 1) / (B - 1) : .5) * span, [x, y] = l.xy([ox + Math.cos(a) * R, oy + Math.sin(a) * R]), z = r * k; if (x < 0 || x > l.W) continue; const have = i <= p.n; g.globalAlpha = al * (have ? 1 : .55); if (have) grape(g, x, y, z * (i === p.n ? 1 + .5 * p.bump : 1), a - 1.57); else { g.fillStyle = 'rgba(7,10,20,.35)'; g.strokeStyle = TINT[p.id]; g.lineWidth = Math.max(1, k * .003); g.beginPath(); g.arc(x, y, z * .8, 0, TAU); g.fill(); g.stroke(); } }
      g.globalAlpha = al; const [nx, ny] = l.xy([ox, oy + R - r * 3.1]); text(g, String(p.n), nx, ny + p.w * .09 * k, p.w * k * (.24 + .07 * p.bump), p.w * k, { color: TINT[p.id], halo: 1 }); g.globalAlpha = 1;
    }
    function draw(dt) {
      const l = scene.front, g = l.g, k = l.k, c = cr(), [x0, y0] = l.xy([c.x, c.y + c.h]), cw = c.w * k; l.clear();
      for (const p of players) if (p.kind === 'moon') { const o = p.g ? pos(p, p.g) : null, r = p.w * .5 * k, [x, y] = l.xy([p.x, p.y]); moon(g, x, y - r * .36, r, p.jaw, clock, p.happy, o ? [clamp((o[0] - p.x) * 4, -1, 1), clamp((o[1] - p.y) * 2, -1, 1)] : [0, 0]); }
      face(g, l); if (st !== 'lobby' || clock > .4) for (const p of players) crown(g, l, p);
      for (const p of players) { // where to open: a soft ring that closes when the grape is there
        if (!here(p)) continue; const [x, y] = l.xy([p.x, p.y]), G = p.g; if (st === 'lobby' && p.kind === 'face') { g.strokeStyle = TINT[p.id]; g.globalAlpha = .4 + .5 * p.jaw; g.lineWidth = k * .005; g.beginPath(); g.ellipse(x, y, p.w * k * .2, p.w * k * (.07 + .2 * p.jaw), 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
        for (const q of [p.old, G]) if (q && !(q.eaten != null && q.t - q.eaten > .1)) { const s = pos(p, q), [gx, gy] = l.xy(s), R = s[2] * k; if (!q.tease && q.eaten == null && q.miss == null) { const w = clamp((q.t - .5) / (mode.gap - .85), 0, 1), z = g.createRadialGradient(gx, gy, 0, gx, gy, R * 2.6); z.addColorStop(0, 'rgba(255,236,150,.5)'); z.addColorStop(1, 'rgba(255,236,150,0)'); g.fillStyle = z; g.fillRect(gx - R * 2.6, gy - R * 2.6, R * 5.2, R * 5.2); if (w > 0) { g.strokeStyle = TINT[p.id]; g.lineCap = 'round'; g.lineWidth = k * .009; g.beginPath(); g.arc(gx, gy, R * 1.65, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - w)); g.stroke(); } } grape(g, gx, gy, R, s[3], s[4]); }
      }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; if (d.t > d.L) { drops.splice(i, 1); continue; } d.vy -= 2.4 * dt; d.x += d.vx * dt; d.y += d.vy * dt; const [x, y] = l.xy([d.x, d.y]); g.globalAlpha = 1 - (d.t / d.L) ** 2; g.fillStyle = d.c; g.beginPath(); g.arc(x, y, d.r * k * (1 - .5 * d.t / d.L), 0, TAU); g.fill(); }
      for (let i = words.length - 1; i >= 0; i--) { const w = words[i]; w.t += dt; if (w.t > 1) { words.splice(i, 1); continue; } const [x, y] = l.xy([clamp(w.x, c.x + .14, c.x + c.w - .14), w.y + ease(w.t) * w.z * .2]); g.save(); g.globalAlpha = 1 - soft((w.t - .6) / .4); g.translate(x, y); g.rotate(w.r); const s = .7 + .3 * ease(w.t * 5); g.scale(s, s); text(g, w.s, 0, 0, clamp(w.z * .2, .06, .12) * k, cw * .4, { weight: 700, color: w.c, halo: 1 }); g.restore(); }
      g.globalAlpha = 1;
      if (done) { done += dt; const a = ease(done / .5), s = .8 + .2 * a; g.save(); g.globalAlpha = a; g.translate(x0 + cw / 2, y0 + cw * 1.33); g.scale(s, s); text(g, T('happy', { y: YEAR }), 0, 0, cw * .19, cw * .92, { weight: 600, halo: 1.2 }); text(g, T('happy2'), 0, cw * .1, cw * .068, cw * .88, { color: GOLD, halo: 1 }); g.restore(); }
      if (rep) replay(); l.touch();
    }

    /* ───── before the bells ───── */
    function lobby() { said = ''; ui.say(T('safe'), { ms: 5200 }); ui.actions([{ id: 'full', label: T('full'), primary: true, on: () => start(FULL) }, { id: 'short', label: T('short'), on: () => start(SHORT) }]); }
    function lobbyTick() { const f = faces().length, s = f > 1 ? T('faces', { n: f }) : f || (src() && clock < 6) ? T('test') : T('testNo'); if (s !== said) { said = s; ui.hint(s); } for (const p of players) { if (p.jaw > OPEN && p.chewed) { p.chewed = false; splash(p, 8); audio.chime(784, { gain: .35 }); p.happy = .5; } } }
    if (src() || ctx.granted.camera) { scene.look.tint = [1.05, 1, .94]; scene.look.vignette = .4; scene.look.exposure = .94; } else { scene.sky.dark = .85; scene.sky.stars = 1; }
    lobby();

    return {
      update(dt) {
        clock += dt; people(dt);
        if (st === 'lobby') lobbyTick();
        if (rep) { rep.t += dt; } else if (st === 'play') { t += dt; bellT += dt; pairT += dt; carT += dt; if (hush || t < ev[1][0] + 1) remember(dt); while (evI < ev.length && t >= ev[evI][0]) { const e = ev[evI++]; fire(e[1], e[2]); if (st !== 'play') break; } bites(dt); }
        draw(dt);
      },
      pointer(type, p) { if (type !== 'down' || rep) return; let b = null, d = 1e9; for (const q of players) { if (!here(q)) continue; const e = Math.hypot(p[0] - q.x, p[1] - q.y); if (e < d) { d = e; b = q; } } if (b) { b.tap = .3; b.chewed = true; } },
      demo(time) { // a good round with one funny mistake
        demoOn = true; if (st === 'lobby') { if (time > 2.2 && players.length) start(/[?&]short=1/.test(location.search) ? SHORT : FULL); return; }
        if (st !== 'play' || rep) return; for (const p of players) { if (hush && !p.foul && pairs === 2 && p.id === 0 && p.armed) p.tap = .5; const g = p.g; if (g && !g.tease && g.eaten == null && g.no !== 5 && g.t > .75 + .1 * p.id) { if (p.tap <= 0) { p.tap = .25; p.chewed = true; } } }
      },
      dispose() { dead = true; if (auto && ctx.clip && ctx.clip.state === 'recording') { try { ctx.clip.cancel(); } catch (e) { /* idle */ } } if (ring) { ring.width = ring.height = 0; ring = null; } if (sky) sky.width = 0; track.length = players.length = 0; ui.hint(null); ui.actions([]); },
    };
  },
};
