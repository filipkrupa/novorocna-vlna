// obloha.js (E) — write on the sky: text, emoji or a photo, drawn by a swarm of drones or by fireworks (quiet mode: fireflies or flowers).
import { TIERS, LINK, YEAR, rng, safeRect, worldOf, screenOf, clipRect } from '../contract.js';
import { textPoints, imagePoints, pages, cleanText, MAX_CHARS } from '../core/shape.js';
import { createDrones } from '../core/drones.js';

const DRONES = 0, FIRE = 1, STRIDE = 8;
const INKS = [
  [[255, 244, 220], [255, 208, 110]], [[255, 214, 120], [255, 150, 92]], [[214, 232, 255], [255, 240, 214]], [[255, 236, 205], [255, 170, 160]],
  [[190, 240, 224], [255, 240, 205]], [[255, 226, 150], [255, 244, 224], [170, 205, 255]], [[255, 190, 200], [255, 226, 150]],
];
const strings = {
  sk: { title: 'Napíš na oblohu', verb: 'Napíš', line: 'Napíš slovo, vlož emoji alebo fotku. Obloha to nakreslí.', start: 'Začať', invite: 'Čo napísať?', hint: 'Čo má obloha nakresliť? Vyber, kto to urobí.', drones: 'Drony', fire: 'Ohňostroj', flies: 'Svetlušky', flowers: 'Kvety', placeholder: 'Slovo, emoji alebo fotka', send: 'Poslať', rec: 'Nahrať a poslať', edit: 'Upraviť', again: 'Znova', from: 'Slová od toho, kto ti poslal odkaz', own: 'Pošli svoj', done: 'Tvoja obloha', doneLine: 'Odkaz ju nakreslí aj na druhej strane.', photoLine: 'Fotka zostáva v telefóne, odkaz nesie iba text. Fotku pošli ako video.', got: 'Toto prišlo pre teba', gotLine: 'Chceš poslať vlastnú oblohu?', linkText: 'Mám pre teba niečo zo svetla. Otvor to.', badPhoto: 'Túto fotku sa nepodarilo otvoriť.', badLink: 'Tento odkaz je poškodený.', noRec: 'Nahrávanie sa nespustilo. Skús tlačidlo nahrávania.', away: 'Obraz visí tam, kde vznikol. Dvojité ťuknutie ho pritiahne.', empty: 'Napíš aspoň jedno písmeno.' },
  en: { title: 'Write on the sky', verb: 'Write', line: 'Type a word, add an emoji or a photo. The sky will draw it.', start: 'Start', invite: 'Write to me', hint: 'What should the sky draw? Choose who does it.', drones: 'Drones', fire: 'Fireworks', flies: 'Fireflies', flowers: 'Flowers', placeholder: 'A word, an emoji or a photo', send: 'Send', rec: 'Record and send', edit: 'Edit', again: 'Again', from: 'Words from the person who sent you the link', own: 'Send your own', done: 'Your sky', doneLine: 'The link draws it again on the other side.', photoLine: 'The photo stays on your phone, the link carries only the text. Send the photo as a video.', got: 'This came for you', gotLine: 'Would you like to send a sky of your own?', linkText: 'I made you something out of light. Open it.', badPhoto: 'This photo could not be opened.', badLink: 'This link is damaged.', noRec: 'Recording did not start. Try the record button.', away: 'The picture hangs where it was made. Double tap to bring it here.', empty: 'Write at least one letter.' },
  es: { title: 'Escribe en el cielo', verb: 'Escribe', line: 'Escribe una palabra, añade un emoji o una foto. El cielo lo dibuja.', start: 'Empezar', invite: '¿Qué escribo?', hint: '¿Qué dibuja el cielo? Elige quién lo hace.', drones: 'Drones', fire: 'Fuegos artificiales', flies: 'Luciérnagas', flowers: 'Flores', placeholder: 'Una palabra, un emoji o una foto', send: 'Enviar', rec: 'Grabar y enviar', edit: 'Editar', again: 'Otra vez', from: 'Palabras de quien te ha enviado el enlace', own: 'Envía el tuyo', done: 'Tu cielo', doneLine: 'El enlace lo dibuja también al otro lado.', photoLine: 'La foto se queda en tu móvil, el enlace solo lleva el texto. Envía la foto como vídeo.', got: 'Esto es para ti', gotLine: '¿Quieres enviar tu propio cielo?', linkText: 'Te he hecho algo con luz. Ábrelo.', badPhoto: 'No se ha podido abrir esta foto.', badLink: 'Este enlace está dañado.', noRec: 'La grabación no ha empezado. Prueba el botón de grabar.', away: 'La imagen se queda donde nació. Toca dos veces para traerla aquí.', empty: 'Escribe al menos una letra.' },
  uk: { title: 'Напис на небі', verb: 'Напишіть', line: 'Напишіть слово, додайте емодзі чи фото. Небо це намалює.', start: 'Почати', invite: 'Що написати?', hint: 'Що намалювати на небі? Оберіть, хто це зробить.', drones: 'Світлячки', fire: 'Феєрверк', flies: 'Світлячки', flowers: 'Квіти', placeholder: 'Слово, емодзі або фото', send: 'Надіслати', rec: 'Записати й надіслати', edit: 'Змінити', again: 'Ще раз', from: 'Слова від того, хто надіслав вам посилання', own: 'Надіслати своє', done: 'Ваше небо', doneLine: 'Посилання намалює його і на іншому боці.', photoLine: 'Фото залишається в телефоні, посилання несе лише текст. Фото надішліть як відео.', got: 'Це для вас', gotLine: 'Бажаєте надіслати власне небо?', linkText: 'Маю для вас дещо зі світла. Відкрийте.', badPhoto: 'Не вдалося відкрити це фото.', badLink: 'Це посилання пошкоджене.', noRec: 'Запис не почався. Спробуйте кнопку запису.', away: 'Малюнок висить там, де виник. Торкніться двічі, щоб наблизити його.', empty: 'Напишіть хоча б одну літеру.' },
};

/* ───────── link: version, mode, seed, text. Never the photo. ───────── */
export function encodeSky(W, { mode, seed, text }) { return new W().u8(1).u8(mode === FIRE ? 1 : 0).u16(seed & 65535).str(cleanText(text), MAX_CHARS).done(); }
export function decodeSky(R, bytes) {
  try { if (!(bytes instanceof Uint8Array) || bytes.length > 300) return null; const r = new R(bytes), v = r.u8(), mode = r.u8(), seed = r.u16(), raw = r.str(MAX_CHARS); if (!r.ok || r.left !== 0 || v !== 1 || mode > 1) return null; const text = cleanText(raw); return text ? { mode, seed, text } : null; } catch { return null; }
}

const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(ok => setTimeout(ok, ms, null))]);
async function openPhoto(file) {        // -> canvas of at most 1024 px, upright
  if (!file || file.size > 40e6 || (file.type && !/^image\//.test(file.type)) || /svg/i.test(file.type)) return null;
  let src = null, url = null;
  try {
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { url = URL.createObjectURL(file); const im = new Image(); im.src = url; await im.decode(); src = im; }
    const w = src.width, h = src.height; if (!w || !h) return null; const k = Math.min(1, 1024 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
  } catch { return null; } finally { if (url) URL.revokeObjectURL(url); try { src && src.close && src.close(); } catch { /* an <img> */ } }
}

function mount(ctx) {
  const L = k => ctx.t(k), quiet = () => ctx.calm || !!(ctx.region && ctx.region.ua) || (ctx.lang === 'uk' && !!ctx.payload); let dead = false, auto = false, received = null;
  let phase = 'idle', T = 0, show = null, work = [], swarm = null, out = new Float32Array(1500 * STRIDE), paints = [], darkTo = .35, page = -1, sheet = false, recording = false, offT = 0, motorT = 0, looked = false, runId = 0, home = null, firstTurn = true;
  let last = { mode: DRONES, text: '', seed: ctx.seed & 65535, photo: null };
  const box = () => { const v = ctx.frame ? ctx.frame.view : ctx.scene.view, s = safeRect(v); return [s.w * .98, s.h * .82]; };
  const sound = (n, ...a) => { try { ctx.audio[n](...a); } catch { /* silence is fine */ } };

  /* where the picture hangs: the middle of the part of the screen that survives in a story, a little above the centre */
  function spot(h = .4) { const f = ctx.frame, s = safeRect(f.view), p = [s.x + s.w / 2, s.y + s.h * (.52 + .2 * (1 - Math.min(1, h / s.h)))], c = clipRect(f.view); return { at: worldOf(p, f), base: worldOf([p[0], Math.max(-.12, Math.min(f.horizonY, c.y + c.h * .17))], f)[1] }; }
  const width = s => s.scale / ctx.frame.focal;

  /* ───────── preparing: one picture per frame, so nothing stutters ───────── */
  function prepare(o) {
    const N = Math.max(420, TIERS[ctx.scene.tier]?.stars || 480), ink = INKS[Math.floor(rng(o.seed ^ 0x51f)() * INKS.length)], id = ++runId, list = o.text ? pages(o.text, N) : [], b = box();
    show = { ...o, id, N, items: [], final: o.final !== false && list[list.length - 1] !== String(YEAR), ready: 0, want: 0, photoWait: !!o.photo }; const S = show, add = (slot, fn) => { S.want++; work.push(() => { if (S.id !== runId) return; let r = null; try { r = fn(); } catch (e) { console.error(e); } if (r && r.pts.length) S.items[slot] = r; S.ready++; }); };
    if (o.photo) { S.want++; (async () => {
      let face = null, cut = null; const im = o.photo; if (o.look) { face = o.look.face; cut = o.look.cut; }
      else { try { const r = await within(ctx.body.detectOnce(im, 'face'), 7000), q = r && r.faces && r.faces.reduce((a, c) => (!a || c.box[2] * c.box[3] > a.box[2] * a.box[3] ? c : a), null); if (q) face = Array.from(q.box); } catch { /* no model */ } try { const r = await within(ctx.body.detectOnce(im, 'selfie'), 7000); if (r && r.mask) cut = r.mask; } catch { /* whole picture */ } try { ctx.body.unload(); } catch { /* fine */ } }
      if (dead || S.id !== runId) return; o.look = S.look = last.look = { face, cut }; work.push(() => { if (S.id !== runId) return; try { const r = imagePoints(im, [1000, 1300, 1500][ctx.scene.tier] || 1300, { box: b, cut, face, seed: o.seed }); if (r.pts.length) { r.photo = true; S.items[0] = r; } } catch (e) { console.error(e); } S.ready++; });
    })(); }
    const off = o.photo ? 1 : 0; list.forEach((p, i) => add(off + i, () => textPoints(p, N, { box: b, ink, seed: o.seed })));
    if (S.final) add(off + list.length, () => textPoints(String(YEAR), N, { box: b, ink: INKS[(INKS.indexOf(ink) + 3) % INKS.length], seed: o.seed }));
  }

  /* ───────── the show ───────── */
  function begin(o) {               // o: {mode, text, photo, seed, record, auto, received}
    ctx.ui.actions([]); ctx.ui.hint(null); ctx.ui.say(''); recording = false; prepare(o);
    if (swarm && swarm.active) swarm.dim(.8); for (const id of paints) { if (ctx.fx.fade) ctx.fx.fade(id, .8); }
    phase = 'clear'; T = 0; darkTo = 1; page = -1; home = null; sound('motors', 0);
    if (o.record) { recording = true; Promise.resolve().then(() => ctx.clip.start()).catch(() => { recording = false; if (!dead) ctx.ui.toast(L('noRec')); }); }
  }
  function place(first) { const s = show.items[page]; if (!home || first) home = spot(s.scale / s.aspect); return s; }
  function next() {
    page++; const S = show; if (page >= S.items.length) return finish(); const s = place(page === 0); T = 0; phase = 'page'; S.shown = false;
    const fast = S.record || S.auto || S.received;
    if (S.mode === FIRE && !quiet()) {
      const f = ctx.frame, W = width(s), n = s.pts.length / 2, pts = new Float32Array(n * 2), c = home.at; for (let i = 0; i < n; i++) { pts[i * 2] = c[0] + s.pts[i * 2] * W; pts[i * 2 + 1] = c[1] + s.pts[i * 2 + 1] * W; }
      const end = page === S.items.length - 1, hold = end ? (fast ? 2.6 : 5) : 2.5, bursts = s.photo ? 6 : Math.max(3, Math.min(6, Math.round(n / 110))); S.len = 1.35 + 1.9 + hold + (end ? 1.6 : .9);
      sound('whistle', 1.1, { gain: .45 }); paints.push(ctx.fx.paint({ pts, col: s.col, space: 'world', bursts, hold, fade: end ? 2.4 : 1.3, size: 1, twinkle: .3, onBurst: e => { if (!dead) { sound('boom', { size: .35 + .1 * (e.index % 3), delay: .12 + .1 * e.index, gain: .5, pan: (e.index % 3 - 1) * .5 }); if (e.index === 0) sound('crackle', { sec: 1.6, delay: .5 }); } } })); if (paints.length > 8) paints.shift();
      if (end) accents(c, W, s, f);
    } else {
      const style = S.mode === FIRE ? 'petal' : quiet() ? 'firefly' : 'drone', max = Math.max(...S.items.filter(Boolean).map(q => q.pts.length / 2));
      if (!swarm || !swarm.active || swarm.style !== style || swarm.count < s.pts.length / 2) { swarm = createDrones({ count: max, seed: S.seed + 17, style }); swarm.style = style; if (out.length < max * STRIDE) out = new Float32Array(max * STRIDE); }
      const fresh = !swarm.active; if (fresh) swarm.place(home.at[0], home.at[1], width(s), true, home.base); else swarm.place(swarm.goal[0], swarm.goal[1], width(s));
      const secs = fresh ? (fast ? 4.7 : 5.2) : 2; swarm.show(s, { secs }); S.len = secs + (page === S.items.length - 1 ? (fast ? 2.3 : 4) : s.photo ? 3 : 2.1);
      if (fresh && style === 'petal') bed(); else if (style === 'drone') sound('whoosh', { gain: .25 });
    }
  }
  function accents(c, W, s, f) { const R = rng(show.seed + 99), h = W / s.aspect, gs = []; for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1, g = ctx.genome.fresh(gs, (show.seed * 31 + i * 977 + 5) >>> 0); gs.push(g); const e = f.view[0] / f.focal, x = c[0] + sd * Math.min(e * .40, W * .42 + .05) * (.75 + .25 * R()), y = c[1] + h / 2 + (.10 + .16 * R()) * (f.view[1] / 2 / f.focal); ctx.fx.launch({ genome: g, at: [x, y], space: 'world', size: .42 + .2 * R(), delay: .9 + i * .85, style: 'firework', onBurst: () => { if (!dead) sound('boom', { size: .6, delay: .3, gain: .5, pan: sd * .5 }); } }); } }
  function bed() { const R = rng(show.seed + 7), gs = [], f = ctx.frame, s = safeRect(f.view); for (let i = 0; i < 3; i++) { const g = ctx.genome.fresh(gs, (show.seed * 13 + i * 401 + 3) >>> 0); gs.push(g); ctx.fx.launch({ genome: g, at: worldOf([s.x + s.w * (.14 + .36 * i + .06 * (R() - .5)), s.y + s.h * (-.02 + .05 * (i === 1 ? -1 : 1))], f), space: 'world', size: .5 + .15 * R(), delay: .4 + i * .5, style: 'bloom', quiet: true }); } sound('rustle', { sec: 2, gain: .4 }); }
  function finish() {
    const S = show; T = 0; if (S.invite) { phase = 'stay'; page = 0; return; }
    if (S.mode === DRONES || quiet()) { if (S.record || S.auto || S.received) { phase = 'away'; swarm && swarm.leave(2.8); return; } phase = 'loop'; return; } phase = S.record || S.auto || S.received ? 'away' : 'loop';
  }
  function over() {
    const S = show; phase = 'over'; T = 0; if (S.auto) return; ctx.reward({ seed: S.seed, label: S.text });
    if (S.record) return void deliver(); if (S.received) return void gift();
  }
  // buttons under the picture as soon as the first one can be read
  function buttons() {
    if (auto || !show || show.record || show.received || show.invite) return; if (!show.told) { show.told = true; ctx.reward({ seed: show.seed, label: show.text }); }
    ctx.ui.actions([{ id: 'send', label: L('send'), primary: true, on: deliver }, { id: 'rec', label: L('rec'), on: () => replay(true) }, { id: 'edit', label: L('edit'), on: choose }, { id: 'again', label: L('again'), on: () => replay(false) }]);
  }
  const replay = record => { looked = true; begin({ ...last, seed: record ? last.seed : last.seed, record }); };
  function linkOf(o) { if (!o.text) return null; try { return ctx.link.make(LINK.SKY, encodeSky(ctx.link.Writer, o)); } catch { return null; } }
  async function deliver() {
    if (sheet) return; sheet = true; const o = last, link = linkOf(o); let edit = false;
    try { const r = await ctx.ui.result({ title: L('done'), line: o.photo ? L('photoLine') : L('doneLine'), link, linkText: L('linkText'), again: () => { edit = true; replay(false); }, extra: [{ label: L('edit'), on: () => { edit = true; choose(); } }] }); if (!dead && !edit && r !== 'clock') { if (phase === 'over') replay(false); else buttons(); } } finally { sheet = false; }
  }
  async function gift() {
    if (sheet) return; sheet = true; let went = false; const o = { mode: received.mode, text: received.text, seed: received.seed };
    try { const r = await ctx.ui.result({ title: L('got'), line: L('gotLine'), again: () => { went = true; begin({ ...o, received: true }); label(); }, extra: [{ label: L('own'), on: () => { went = true; last = { ...last, text: '', photo: null }; choose(); } }] }); if (!dead && !went && r !== 'clock') choose(); } finally { sheet = false; }
  }
  const label = () => ctx.ui.hint(L('from'));

  /* ───────── writing ───────── */
  function choose() {
    ctx.ui.hint(L('hint')); const c = quiet(), d = { id: 'drones', label: L(c ? 'flies' : 'drones'), primary: true, on: () => write(DRONES) }, f = { id: 'fire', label: L(c ? 'flowers' : 'fire'), primary: true, on: () => write(FIRE) };
    ctx.ui.actions(ctx.lang === 'uk' && c ? [f, d] : [d, f]);
  }
  async function write(mode) {
    if (sheet) return; sheet = true; let r = null; try { r = await ctx.ui.compose({ placeholder: L('placeholder'), max: MAX_CHARS, photo: true, value: last.text }); } finally { sheet = false; }
    if (dead || !r) return; const text = cleanText(r.text || ''); let photo = null;
    if (r.file) { photo = await openPhoto(r.file); if (dead) return; if (!photo) { ctx.ui.toast(L('badPhoto')); if (!text) return; } }
    if (!text && !photo) { ctx.ui.toast(L('empty')); return; }
    last = { mode, text, photo, look: null, seed: ctx.freshSeed() & 65535 }; looked = true; begin(last);
  }
  function invite() { show = null; begin({ mode: DRONES, text: L('invite'), seed: ctx.seed & 65535, final: false, invite: true }); darkTo = .85; choose(); }

  /* ───────── start ───────── */
  if (ctx.payload) { received = decodeSky(ctx.link.Reader, ctx.payload); if (!received) ctx.ui.toast(L('badLink')); }

  /* ───────── fingers ───────── */
  let down = null, tapAt = -9, tapP = [0, 0];
  function centre() {
    const q0 = show && show.items[page], s = spot(q0 ? q0.scale / q0.aspect : .4); if (swarm && swarm.active) swarm.place(s.at[0], s.at[1], swarm.goal[2]); else if (home) { const p = screenOf(home.at, ctx.frame), q = screenOf(s.at, ctx.frame); try { ctx.world.drag(q[0] - p[0], q[1] - p[1]); } catch { /* fixed view */ } return; } home = s;
  }
  const pointer = (type, p) => {
    if (type === 'down') down = { p, moved: 0 };
    else if (type === 'move' && down) { const dx = p[0] - down.p[0], dy = p[1] - down.p[1]; down.moved += Math.hypot(dx, dy); down.p = p; if (down.moved > .02) { const f = ctx.frame.focal; if (swarm && swarm.active) { swarm.nudge(dx / f, dy / f); if (home) home.at = [home.at[0] + dx / f, home.at[1] + dy / f]; } else try { ctx.world.drag(dx, dy); } catch { /* fixed view */ } } }
    else if (type === 'up' && down) { if (down.moved < .03) { if (ctx.now - tapAt < .4 && Math.hypot(p[0] - tapP[0], p[1] - tapP[1]) < .12) { centre(); tapAt = -9; } else { tapAt = ctx.now; tapP = p; } } down = null; }
  };

  function update(dt) {
    if (dead || !ctx.frame) return; T += dt; const sky = ctx.scene.sky;
    if (firstTurn) { firstTurn = false; if (auto) { /* demo() starts it */ } else if (received) { begin({ ...received, received: true }); label(); } else invite(); }
    if (work.length) work.shift()();
    // the sky fades to night, the stars come out a little later
    const k = 1 - Math.exp(-dt * 2.6), dark = Math.min(1, darkTo); sky.dark += (dark - sky.dark) * k; sky.stars += (dark * .9 - sky.stars) * (1 - Math.exp(-dt * 1.5));
    if (show) {
      const S = show, ready = S.want > 0 && S.ready >= S.want;
      if (phase === 'clear' && T > .85) { if (swarm && !swarm.active) swarm = null; if (paints.length) { for (const id of paints) ctx.fx.clear(id); paints = []; } phase = 'breath'; T = 0; }
      else if (phase === 'breath' && T > (S.invite ? .1 : .6) && ready) { S.items = S.items.filter(Boolean); if (S.items.length) next(); else { phase = 'over'; show = null; if (!auto) choose(); } }
      else if (phase === 'page') { const at = S.mode === FIRE && !quiet() ? 3 : swarm && swarm.duration * (page ? .8 : .96); if (!S.shown && T > at) { S.shown = true; if (page === 0) buttons(); if (S.mode !== FIRE || quiet()) { sound('chime', 659, { gain: .3 }); sound('chime', 988, { gain: .2, delay: .14 }); } } if (T > S.len) next(); }
      else if (phase === 'loop' && T > (S.mode === FIRE && !quiet() ? 1.6 : 1.5)) { if (S.items.length === 1 && (S.mode !== FIRE || quiet())) { T = 0; } else { page = -1; const h = home; next(); if (h && S.mode === FIRE) home = h; } }
      else if (phase === 'away' && T > (S.mode === FIRE && !quiet() ? 1.2 : S.record ? 2.2 : 2.9)) over();
    }
    if (swarm && swarm.active) {
      swarm.update(dt); const v = ctx.frame.view, n = swarm.write(ctx.frame, out, swarm.count > 850 ? .0066 : show && show.items[page] ? Math.max(.0072, Math.min(.0105, (show.items[page].gap || .017) * .48)) : .0085); if (n) ctx.fx.points(out, n, { space: 'view', additive: true });
      if (swarm.settled && show && show.items[page]) { const p = screenOf(swarm.anchor, ctx.frame), s = show.items[page]; let r = 0, g = 0, b = 0; const c = s.col; for (let i = 0; i < c.length; i += 3 * 16) { r += c[i]; g += c[i + 1]; b += c[i + 2]; } const m = Math.max(r, g, b, 1); ctx.scene.light(p[0], p[1], [r / m, g / m, b / m], .16, .5);
        offT = p[0] < -.12 || p[0] > v[0] + .12 || p[1] < -.12 || p[1] > v[1] + .12 ? offT + dt : 0; if (offT > 1.4 && !auto) { offT = -20; ctx.ui.toast(L('away')); } }
    }
    if ((motorT += dt) > .2) { motorT = 0; const on = swarm && swarm.active && swarm.style === 'drone'; sound('motors', on ? .5 * swarm.energy : 0); }
  }
  let act = -1;
  return {
    update, pointer,
    demo(t) { // plays by itself: drones, then fireworks
      auto = true; const n = Math.floor(t / 34) * 2 + (t % 34 > 17.5 ? 1 : 0); if (n === act) return; act = n; if (received && n === 0) { auto = false; return; }
      begin({ mode: n % 2 ? FIRE : DRONES, text: n % 2 ? 'Feliz 2027 🎆' : 'Šťastný nový rok', seed: (ctx.seed + n) & 65535, auto: true });
    },
    dispose() { dead = true; runId++; work = []; sound('motors', 0); for (const id of paints) try { ctx.fx.clear(id); } catch { /* gone */ } },
    get _() { return { phase, page, T, show, swarm, begin, last }; },
  };
}

/* a small moving picture for the clock: dots stream up and gather into a heart */
const HEART = Array.from({ length: 30 }, (_, i) => { const a = i / 30 * Math.PI * 2; return [16 * Math.sin(a) ** 3 / 36, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 36]; });
function icon(g, s, t) {
  const p = (t % 6) / 6; for (let i = 0; i < HEART.length; i++) { const h = HEART[i], q = Math.min(1, Math.max(0, (p - i / 30 * .16) / .34)), e = 1 - (1 - q) ** 3, away = Math.max(0, (p - .84) / .16), side = i % 2 ? 1 : -1, x = .5 + (h[0] * .95) * e + side * .5 * (1 - e) * (1 - e) + side * .25 * away * away, y = .5 - (h[1] * .95) * e + .48 * (1 - e) + .05 * Math.sin(t * 1.3) * e; g.globalAlpha = Math.min(1, q * 4) * (1 - away) * (.75 + .25 * Math.sin(t * 2 - i * .4)); g.fillStyle = q > .95 ? '#ffd98a' : i % 3 ? '#9cc4ff' : '#e8703a'; g.beginPath(); g.arc(x * s, y * s, s * .019, 0, 7); g.fill(); } g.globalAlpha = 1;
}

export default { id: 'obloha', needs: { camera: 'environment', motion: true, mic: false, body: null, seg: false }, strings, icon, mount };
