// ohnostroj.js — hour 1: fireworks that never repeat. Free sky, the round "Dvanásta je tvoja", breeding, album, open ceiling, gift link.
// Quiet mode: the same genomes grow as flowers of light; nobody hurries, nothing bangs.
import { LINK, YEAR, rng, safeRect, worldOf, screenOf } from '../contract.js';
import { KINDS, cross, decode, flyAt, fresh, kind, name as fireName, palette, random, safe, stars } from '../core/genome.js';
import { textPoints } from '../core/shape.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out3 = x => 1 - (1 - clamp(x)) ** 3;
const lin = c => c.map(v => (v / 255) ** 2.2), GOLD = [1, .56, .13], PAPER = [1, .84, .60], EMBER = [1, .28, .07];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'], NEED = 11, ROUND = 45, SERIF = 'ui-serif, "New York", Georgia, serif';

const strings = {
  sk: { title: 'Dvanásta je tvoja', verb: 'Vystreľ', line: 'Každý výbuch vznikne iba raz.', start: 'Začať', free: 'Ťukni na oblohu. Podrž dlhšie a ohňostroj bude väčší.', freeQ: 'Ťukni dole. Podrž dlhšie a kvet bude väčší.', round: 'Dvanásta je tvoja', roundQ: 'Hodiny z kvetov', hold: 'Drž, kým kruh nezozlatne. Potom pusti.', holdQ: 'Ťukaj, kam chceš. Každý kvet rozsvieti jedno číslo.', breed: 'Traf zhasínajúce iskry a narodí sa nový druh.', breedQ: 'Ťukni na kvet a vyrastie jeho dieťa.', small: 'Ešte chvíľu podrž', fizz: ['Pfff', 'Prepálené', 'Tento chcel spať'], album: 'Album', ceil: 'Otvoriť strop', ceilOff: 'Zavrieť strop', lookUp: 'Zdvihni telefón k stropu.', inside: 'Ťukni do otvorenej oblohy.', gift: 'Pošli ohňostroj', giftQ: 'Pošli kvety', bloomNow: 'Rozkvitnúť', back: 'Späť na oblohu', missing: 'Chýba ti {k}. Skús skrížiť {a} a {b}.', full: 'Album je plný. Máš všetky druhy.', pick: 'Ťukni na druh a bude v ďalšej rakete.', loaded: 'V ďalšej rakete: {k}', found: 'Nový druh v albume', done: 'Dvanásta je tvoja', doneLine: '{n} z 11 čísel svieti. Dvanásty výbuch je dieťa všetkých: {k}.', giftLine: 'Kto otvorí odkaz, uvidí ich hneď a dvanásty vystrelí sám.', giftLineQ: 'Kto otvorí odkaz, uvidí ich hneď a posledný vypestuje sám.', linkText: 'Posielam ti ohňostroj. Druhý taký nebude.', linkTextQ: 'Posielam ti kvety. Druhé také nebudú.', got: 'Toto je pre teba', last: 'Dvanásty je tvoj. Podrž a pusti.', lastQ: 'Posledný kvet je tvoj. Podrž a pusti.', gotDone: 'Toto vzniklo iba pre vás', gotLine: '{k}. Druhý raz sa nenarodí.', own: 'Pošli svoj', badLink: 'Tento odkaz je poškodený. Obloha je však tvoja.' },
  en: { title: 'Twelve is yours', verb: 'Launch', line: 'Every burst exists only once.', start: 'Start', free: 'Tap the sky. Hold for a bigger one.', freeQ: 'Tap below. Hold for a bigger flower.', round: 'Twelve is yours', roundQ: 'A clock of flowers', hold: 'Hold until the ring turns gold. Then let go.', holdQ: 'Tap anywhere. Each flower lights one number.', breed: 'Hit the fading sparks and a new kind is born.', breedQ: 'Tap a flower and its child will grow.', small: 'Hold a little longer', fizz: ['Pfff', 'Overcooked', 'This one wanted to sleep'], album: 'Album', ceil: 'Open the ceiling', ceilOff: 'Close the ceiling', lookUp: 'Point your phone at the ceiling.', inside: 'Tap the open sky.', gift: 'Send fireworks', giftQ: 'Send flowers', bloomNow: 'Let it bloom', back: 'Back to the sky', missing: 'Still missing: {k}. Try crossing {a} with {b}.', full: 'The album is full. You have every kind.', pick: 'Tap a kind to load it into your next rocket.', loaded: 'Next rocket: {k}', found: 'New in your album', done: 'Twelve is yours', doneLine: '{n} of 11 numbers are lit. The twelfth is the child of them all: {k}.', giftLine: 'Whoever opens the link sees them at once and fires the twelfth.', giftLineQ: 'Whoever opens the link sees them at once and grows the last one.', linkText: 'I made you a firework. There won\'t be another like it.', linkTextQ: 'I made you flowers. There won\'t be others like them.', got: 'This is for you', last: 'The twelfth is yours. Hold and let go.', lastQ: 'The last flower is yours. Hold and let go.', gotDone: 'Made only for the two of you', gotLine: '{k}. It will never be born again.', own: 'Send your own', badLink: 'This link is damaged. The sky is still yours.' },
  es: { title: 'Las doce son tuyas', verb: 'Lanza', line: 'Cada estallido existe una sola vez.', start: 'Empezar', free: 'Toca el cielo. Mantén el dedo para uno más grande.', freeQ: 'Toca abajo. Mantén el dedo para una flor más grande.', round: 'Las doce son tuyas', roundQ: 'Un reloj de flores', hold: 'Mantén hasta que el anillo sea de oro. Y suelta.', holdQ: 'Toca donde quieras. Cada flor enciende un número.', breed: 'Dale a las chispas que se apagan y nacerá algo nuevo.', breedQ: 'Toca una flor y crecerá su hija.', small: 'Mantén un poco más', fizz: ['Pfff', 'Se ha pasado', 'Este quería dormir'], album: 'Álbum', ceil: 'Abrir el techo', ceilOff: 'Cerrar el techo', lookUp: 'Apunta el móvil al techo.', inside: 'Toca el cielo abierto.', gift: 'Envía fuegos artificiales', giftQ: 'Envía flores', bloomNow: 'Que florezca', back: 'Volver al cielo', missing: 'Te falta: {k}. Prueba a cruzar {a} con {b}.', full: 'Álbum completo. Tienes todas las clases.', pick: 'Toca una clase y saldrá en el próximo cohete.', loaded: 'Próximo cohete: {k}', found: 'Nuevo en tu álbum', done: 'Las doce son tuyas', doneLine: 'Brillan {n} de 11 números. El doce nace de todos: {k}.', giftLine: 'Quien abra el enlace los verá al momento y lanzará el último.', giftLineQ: 'Quien abra el enlace las verá al momento y hará crecer la última.', linkText: 'Te regalo unos fuegos artificiales. No habrá otros iguales.', linkTextQ: 'Te regalo unas flores. No habrá otras iguales.', got: 'Esto es para ti', last: 'El último es tuyo. Mantén y suelta.', lastQ: 'La última flor es tuya. Mantén y suelta.', gotDone: 'Hecho solo para dos', gotLine: '{k}. No volverá a nacer.', own: 'Envía los tuyos', badLink: 'Este enlace está dañado. El cielo sigue siendo tuyo.' },
  uk: { title: 'Дванадцята — ваша', verb: 'Виростіть', line: 'Кожна квітка світла з’являється лише раз.', start: 'Почати', free: 'Торкніться неба. Що довше тримаєте, то більший феєрверк.', freeQ: 'Торкніться внизу. Затримайте палець, і квітка виросте більшою.', round: 'Дванадцята — ваша', roundQ: 'Годинник із квітів', hold: 'Тримайте, доки коло не стане золотим. Тоді відпустіть.', holdQ: 'Торкайтеся де завгодно. Кожна квітка засвітить одне число.', breed: 'Влучте в іскри, що згасають, і народиться новий вид.', breedQ: 'Торкніться квітки, і виросте її дитя.', small: 'Потримайте ще трохи', fizz: ['Пфф', 'Перетримали', 'Цей хотів спати'], album: 'Альбом', ceil: 'Відкрити стелю', ceilOff: 'Закрити стелю', lookUp: 'Підніміть телефон до стелі.', inside: 'Торкніться відкритого неба.', gift: 'Надіслати феєрверк', giftQ: 'Надіслати квіти', bloomNow: 'Хай розквітне', back: 'Назад до неба', missing: 'Ще немає: {k}. Спробуйте схрестити {a} і {b}.', full: 'Альбом повний. У вас є всі види.', pick: 'Торкніться виду, і він з’явиться наступним.', loaded: 'Наступним буде: {k}', found: 'Новий вид в альбомі', done: 'Дванадцята — ваша', doneLine: 'Світяться {n} з 11 чисел. Останнє — дитя всіх: {k}.', giftLine: 'Хто відкриє посилання, побачить їх одразу й запустить останній.', giftLineQ: 'Хто відкриє посилання, побачить їх одразу й виростить останню.', linkText: 'Дарую тобі феєрверк. Такого більше не буде.', linkTextQ: 'Дарую тобі квіти. Таких більше не буде.', got: 'Це для вас', last: 'Останній — ваш. Затримайте палець і відпустіть.', lastQ: 'Остання квітка — ваша. Затримайте палець і відпустіть.', gotDone: 'Це з’явилося лише для вас двох', gotLine: '{k}. Удруге не народиться.', own: 'Надіслати своє', badLink: 'Це посилання пошкоджене. Але небо — ваше.' },
};

/* ───────── kinds: what they are called, who their parents are ───────── */
// a genome drawn as a flower has a flower's name (same order as KINDS); no chrysanthemums, carnations or poppies
const FLOWER = {
  sk: ['Pivonka', 'Margaréta', 'Orlíček', 'Echinacea', 'Krasuľka', 'Lekno', 'Gerbera', 'Ruža', 'Nezábudka', 'Plumeria', 'Magnólia', 'Ibištek', 'Slnečnica', 'Púpava'],
  en: ['Peony', 'Daisy', 'Columbine', 'Coneflower', 'Cosmos', 'Water lily', 'Gerbera', 'Rose', 'Forget-me-not', 'Plumeria', 'Magnolia', 'Hibiscus', 'Sunflower', 'Dandelion'],
  es: ['Peonía', 'Margarita', 'Aguileña', 'Equinácea', 'Cosmos', 'Nenúfar', 'Gerbera', 'Rosa', 'Nomeolvides', 'Plumeria', 'Magnolia', 'Hibisco', 'Girasol', 'Diente de león'],
  uk: ['Півонія', 'Ромашка', 'Аквілегія', 'Ехінацея', 'Космея', 'Латаття', 'Гербера', 'Троянда', 'Незабудка', 'Плюмерія', 'Магнолія', 'Гібіскус', 'Соняшник', 'Кульбаба'],
};
const FIRE = {
  sk: ['pivonka', 'astra', 'vŕba', 'palma', 'prsteň', 'Saturn', 'vločka', 'kytica', 'kvet', 'galaxia', 'čipka', 'srdce', 'kométa', 'púpava'],
  en: ['peony', 'aster', 'willow', 'palm', 'ring', 'Saturn', 'snowflake', 'bouquet', 'blossom', 'galaxy', 'lace', 'heart', 'comet', 'dandelion'],
  es: ['peonía', 'áster', 'sauce', 'palmera', 'anillo', 'Saturno', 'copo', 'ramo', 'flor', 'galaxia', 'encaje', 'corazón', 'cometa', 'vilano'],
  uk: ['півонія', 'айстра', 'верба', 'пальма', 'перстень', 'Сатурн', 'сніжинка', 'букет', 'квітка', 'галактика', 'мереживо', 'серце', 'комета', 'кульбаба'],
};
const accus = (w, l) => (l === 'sk' ? w.replace(/ia$/, 'iu').replace(/a$/, 'u') : l === 'uk' ? w.replace(/ія$/, 'ію').replace(/ея$/, 'ею').replace(/а$/, 'у') : w);
const PETALS = [7, 13, 5, 7, 9, 9, 11, 5, 5, 5, 7, 5, 13, 11];
const RECIPE = { chrysanthemum: ['peony', 'willow'], willow: ['palm', 'chrysanthemum'], palm: ['comet', 'peony'], ring: ['saturn', 'knot'], saturn: ['ring', 'peony'], crossette: ['chrysanthemum', 'comet'], multibreak: ['peony', 'crossette'], flower: ['ring', 'chrysanthemum'], galaxy: ['ring', 'comet'], knot: ['ring', 'galaxy'], heart: ['flower', 'peony'], comet: ['willow', 'palm'], dandelion: ['chrysanthemum', 'crossette'], peony: ['dandelion', 'flower'] };
const BORN = new Map(Object.entries(RECIPE).map(([k, p]) => [[...p].sort().join('|'), KINDS.indexOf(k)]));
/** A child of two; certain pairs give birth to a kind neither of them is. */
export function breed(a, b, seed) {
  const k = BORN.get([kind(a), kind(b)].sort().join('|')); let g = cross(a, b, seed);
  if (k >= 0) for (let i = 0; i < 12; i++) { const h = cross(a, b, (seed + Math.imul(i + 1, 0x9E3779B1)) >>> 0); h[0] = k; if (safe(h)) return h; }
  return g;
}

/* ───────── gift: version, count, 32 bytes each ───────── */
export function encodeGift(W, list) { const w = new W(), l = list.slice(-NEED); w.u8(1).u8(l.length); for (const g of l) w.bytes(g); return w.done(); }
export function decodeGift(R, bytes) {
  try {
    if (!(bytes instanceof Uint8Array) || bytes.length < 34 || bytes.length > 2 + NEED * 32) return null; const r = new R(bytes), v = r.u8(), n = r.u8(); if (v !== 1 || n < 1 || n > NEED || bytes.length !== 2 + n * 32) return null;
    const l = []; for (let i = 0; i < n; i++) { const g = Uint8Array.from(r.bytes(32)); if (g.length === 32 && safe(g)) l.push(g); } return r.ok && r.left === 0 && l.length ? l : null;
  } catch { return null; }
}

/* ───────── album in localStorage ───────── */
const KEY = 'xii.ohnostroj.album', hex = g => Array.from(g, v => v.toString(16).padStart(2, '0')).join('');
function readAlbum() { const o = {}; try { const j = JSON.parse(localStorage.getItem(KEY)); for (const k of KINDS) { const h = j && j[k]; if (typeof h !== 'string' || !/^[0-9a-f]{64}$/.test(h)) continue; const g = Uint8Array.from({ length: 32 }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16)); if (kind(g) === k && safe(g)) o[k] = g; } } catch { /* private mode or damaged */ } return o; }
function saveAlbum(a) { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(a).map(([k, g]) => [k, hex(g)])))); } catch { /* it lives until the page closes */ } }

function mount(ctx) {
  const L = (k, v) => ctx.t(k, v), { scene, ui } = ctx, payload = ctx.payload, soft = () => ctx.calm || !!(ctx.region && ctx.region.ua) || (!!payload && ctx.lang === 'uk');
  const Q = k => L(soft() ? k + 'Q' : k), nameOf = g => (soft() ? (FLOWER[ctx.lang] || FLOWER.en)[KINDS.indexOf(kind(g))] : fireName(g, ctx.lang)), kindName = k => { const l = FIRE[ctx.lang] ? ctx.lang : 'en', i = KINDS.indexOf(k); return soft() ? FLOWER[l][i].toLocaleLowerCase(l) : FIRE[l][i]; };
  const snd = (n, ...a) => { try { ctx.audio[n](...a); } catch { /* silence is fine */ } }, music = (n, ...a) => { try { ctx.audio.music[n](...a); } catch { /* fine */ } }, buzz = n => { try { if (!soft() && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(n); } catch { /* fine */ } };
  let dead = false, auto = false, phase = 'none', T = 0, clockT = 0, darkTo = .7, sheet = false;
  let album = null, received = null, gifts = [], seen = [], fired = [], good = [], spare = null, loaded = null, live = [], fizz = [], shots = 0, child = null, tint = 0, tintC = [1, 1, 1], later = [];
  let H = null, C = [0, .5], rc = .39, face = 0, faceTo = 0, off = 0, menuKey = '', word = null, resultAt = 0;
  const buf = new Float32Array(8 * 2400); let bn = 0;
  const put = (x, y, s, c, a, glow = 0) => { if (bn < 2400 && a > .004) { const i = bn++ * 8; buf[i] = x; buf[i + 1] = y; buf[i + 2] = s; buf[i + 3] = c[0]; buf[i + 4] = c[1]; buf[i + 5] = c[2]; buf[i + 6] = a; buf[i + 7] = glow; } };
  const after = (s, f) => later.push([s, f]), book = () => album || (album = readAlbum());

  /* ───────── the clock of light ───────── */
  const nums = ROMAN.map(() => ({ pts: null, lit: false, t: 0, from: null, col: PAPER })); let numWork = 0;
  const angle = i => Math.PI / 2 - (i + 1) / 12 * TAU, place = i => [Math.cos(angle(i)) * rc, Math.sin(angle(i)) * rc];
  function cook() { if (numWork >= 12) return; const i = numWork++; try { const s = textPoints(ROMAN[i], [16, 24, 34, 36, 26, 38, 46, 56, 38, 28, 38, 46][i], { box: [.145, .072], gap: .0088, seed: 5 + i, style: 'line' }); const w = Math.min(s.scale, .072 * s.aspect); nums[i].pts = s.pts.map(v => v * w); } catch (e) { nums[i].pts = new Float32Array([0, 0]); } }
  let rcTo = .39, elTo = .5, roofSeq = -1;
  function room() { // the free piece of sky: [centre y, radius] in view units
    const v = ctx.frame.view, s = safeRect(v), tall = v[1] > 1.2; let r = Math.min(s.w * .455, s.h * .36), y = s.y + s.h * (tall ? .69 : .56); const S = scene.occlude.seg;
    if (S && segUse) { const top = Math.min(v[1] - .24, s.y + s.h + .16), hs = []; for (let x = 8; x < 56; x++) { let j = 0; while (j < 64 && S.cat[(j * 64 + x) * 4] + S.cat[(j * 64 + x) * 4 + 1] > 127) j++; hs.push((1 - j / 64) * v[1]); } hs.sort((a, b) => a - b); r = clamp((top - hs[36] - .06) / 2, .25, r); y = Math.max(y, Math.min(top - r - .04, hs[36] + r + .05)); }
    return [y, r];
  }
  function anchor() { const f = ctx.frame, c = ceil.on ? ceil.at : null, q = room(); rc = rcTo = c ? ceil.R * .66 : q[1]; C = c ? c.slice() : worldOf([f.view[0] / 2, q[0]], f); elTo = C[1]; off = 0; }
  function refit(dt) { // the sky mask arrives a moment later than the clock: it glides above the roofs
    if (ceil.on || !['round', 'gift'].includes(phase)) return; const S = scene.occlude.seg, f = ctx.frame; if (S && segUse && S.seq !== roofSeq && Math.abs(screenOf(C, f)[0] - f.view[0] / 2) < .2) { roofSeq = S.seq; const q = room(), e = worldOf([0, q[0]], f)[1]; if (Math.abs(e - elTo) > .025) elTo = e; if (Math.abs(q[1] - rcTo) > .02) rcTo = q[1]; }
    const k = 1 - Math.exp(-dt * 1.8); C[1] += (elTo - C[1]) * k; rc += (rcTo - rc) * k;
  }
  function wipe() { for (const n of nums) { n.lit = false; n.t = 0; } word = null; }
  function light(i, from, g, wait = 0) { const n = nums[i]; if (!n || n.lit) return; n.lit = true; n.t = -wait; n.from = from.slice(); const p = lin(palette(g)[0]), m = Math.max(...p, .05); n.col = p.map((v, k) => mix(v / m, PAPER[k], .42)); }
  const litCount = () => nums.reduce((a, n, i) => a + (n.lit && i < NEED ? 1 : 0), 0);
  function nearest(at) { const f = ctx.frame, p = screenOf(at, f), c = screenOf(C, f); let b = -1, d = 1e9; for (let i = 0; i < NEED; i++) if (!nums[i].lit) { const q = place(i), e = Math.hypot(c[0] + q[0] - p[0], c[1] + q[1] - p[1]); if (e < d) { d = e; b = i; } } return b; }
  function drawClock(dt) {
    face += (faceTo - face) * (1 - Math.exp(-dt * 2.2)); if (face < .01) return; const f = ctx.frame, c = screenOf(C, f), z = rc / .39, quiet = phase === 'hush' ? .5 + .5 * Math.cos(T * 5) * .4 : 1;
    const m = phase === 'round' && !soft() ? 15 + 45 * clamp(T / ROUND) : phase === 'round' ? -1 : 60;
    for (let i = 0; i < 60; i++) { if (i % 5 === 0) continue; const a = Math.PI / 2 - i / 60 * TAU, on = i <= m || m < 0; put(c[0] + Math.cos(a) * rc * 1.0, c[1] + Math.sin(a) * rc * 1.0, .0052 * z, on ? GOLD : PAPER, face * (on ? .42 : .13), 0); }
    if (m >= 0 && phase === 'round') { const a = Math.PI / 2 - m / 60 * TAU, urge = T > ROUND - 8 ? .7 + .3 * Math.sin(T * 6) : .75; for (let i = 0; i < 26; i++) { const q = i / 25; put(c[0] + Math.cos(a) * rc * .80 * q, c[1] + Math.sin(a) * rc * .80 * q, (.0052 + .0030 * (1 - q)) * z, PAPER, face * urge * (.35 + .65 * q), i === 25 ? .5 : 0); } }
    for (let i = 0; i < 12; i++) {
      const n = nums[i], P = n.pts; if (!P) continue; const o = place(i), k = P.length / 2; if (n.lit) n.t += dt; const t = n.t;
      const breath = .9 + .1 * Math.sin(clockT * 1.7 + i), pop = n.lit && t > 0 ? 1.4 * Math.exp(-Math.abs(t - 1.05) * 3.2) : 0; let sx = 0, sy = 0; if (n.lit && t < 1.6) { const s = screenOf(n.from, f); sx = s[0]; sy = s[1]; }
      for (let j = 0; j < k; j++) {
        const x = c[0] + o[0] + P[j * 2] * z, y = c[1] + o[1] + P[j * 2 + 1] * z; if (!n.lit || t < 1.6) put(x, y, .0050 * z, PAPER, face * (n.lit ? 1 - ss(.7, 1.2, t) : 1) * .16);
        if (n.lit && t > 0) { const d = j / k * .35, q = clamp((t - d) / (1.05)), e = q * q * (3 - 2 * q), h = ((j * 7919) % 97) / 97 - .5, bx = mix(sx, x, e) + h * .16 * Math.sin(Math.PI * q), by = mix(sy, y, e) + (.05 + .08 * h) * Math.sin(Math.PI * q); if (q > 0) put(bx, by, (.0070 + .0025 * pop) * z, n.col, face * quiet * breath * (.95 + pop) * ss(0, .1, q), j % 3 ? .04 : .14); }
      }
    }
    if (word) { word.t += dt; const W = word, k = W.pts.length / 2, a = 1 - ss(W.hold, W.hold + 2.5, W.t), s = screenOf(W.from, f); for (let j = 0; j < k; j++) { const h = ((j * 7919) % 97) / 97, q = clamp((W.t - h * 1.1) / 1.7), e = q * q * (3 - 2 * q), w = Math.sin(Math.PI * q); if (q <= 0) continue; put(mix(s[0], c[0] + W.pts[j * 2] * W.w, e) + (h - .5) * .34 * w, mix(s[1], c[1] + W.dy + W.pts[j * 2 + 1] * W.w, e) + .16 * w * h, .0090, W.col, a * (.9 + .25 * Math.sin(clockT * 3 + j)) * ss(0, .15, q), j % 4 ? .05 : .16); } if (W.t > W.hold + 2.6) word = null; }
  }

  /* ───────── words in the picture: names of what was just born (recorded with the clip) ───────── */
  let cap = null, capA = -1, capW = 0;
  const say = (big, small = '', hold = 1.7) => { cap = { big, small, t: 0, hold }; capA = -1; };
  function drawCap(dt) {
    if (phase === 'album') return; const F = scene.front; if (!cap) return; cap.t += dt; const a = Math.round(5 * Math.min(ss(0, .22, cap.t), 1 - ss(cap.hold, cap.hold + .45, cap.t))) / 5;
    if (cap.t > cap.hold + .5) { cap = null; F.clear(); F.visible = false; return; } if (a === capA && F.W === capW) return; capA = a; capW = F.W; F.visible = true; F.clear(); if (!a) return;
    const g = F.g, k = F.k, v = scene.view, s = safeRect(v), x = F.xy([s.x + s.w / 2, v[1] > 1.2 ? s.y + (phase === 'free' ? .24 : .115) : s.y + s.h * (phase === 'free' ? .30 : .05)]); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.shadowColor = 'rgba(7,10,20,.95)'; g.shadowBlur = k * .03;
    g.save(); g.translate(x[0], x[1] - k * .004); g.scale(1, .24); const cloud = g.createRadialGradient(0, 0, 0, 0, 0, k * .46); cloud.addColorStop(0, 'rgba(7,10,20,.78)'); cloud.addColorStop(.5, 'rgba(7,10,20,.55)'); cloud.addColorStop(1, 'rgba(7,10,20,0)'); g.fillStyle = cloud; g.beginPath(); g.arc(0, 0, k * .46, 0, TAU); g.fill(); g.restore();
    const line = (t, px, y, c, w) => { let z = px; do { g.font = `${w} ${Math.round(z * k)}px ${SERIF}`; z *= .93; } while (g.measureText(t).width > s.w * k && z > .02); g.fillStyle = c; g.fillText(t, x[0], y); g.fillText(t, x[0], y); }; line(cap.big, .060, x[1], '#f4ead7', 500); if (cap.small) line(cap.small, .036, x[1] + k * .052, '#f2c14e', 400); g.restore(); F.touch();
  }

  /* ───────── ceiling that opens like petals ───────── */
  const N7 = 7, ceil = { on: false, wait: 0, t: 0, open: 0, dir: 0, at: [0, 0], R: .47, p0: [0, 0], mask: null, c: [0, 0] };
  const petal = (th, t) => { const q = ((th / TAU + 2) % 1) * N7, j = Math.floor(q), u = q - j - .5, d = Math.min(Math.abs(u) * 2, 1), o = i => out3((t - .11 * ((i * 3) % N7)) / 1.7), mine = o(j), near = o((j + (u > 0 ? 1 : N7 - 1)) % N7), k = mix(mine, (mine + near) / 2, d * d); return k * (.70 + .30 * Math.sqrt(1 - d * d * .98)); };
  function askCeil() { if (ceil.on || ceil.wait) { ceil.wait = 0; ceil.dir = -1; menu(); return; } ceil.wait = .01; ui.hint(L('lookUp')); say(''); menu(); }
  function stepCeil(dt) {
    const f = ctx.frame, O = scene.occlude;
    if (ceil.wait) { ceil.wait += dt; const up = (f.view[1] / 2 - f.horizonY) / f.focal; if (!(f.ori && f.ori.has) || up > .5 || ceil.wait > 9) { ceil.wait = 0; ceil.on = true; ceil.dir = 1; ceil.t = 0; const s = safeRect(f.view); ceil.R = Math.min(f.view[0] * .485, f.view[1] * .40); ceil.p0 = [f.view[0] / 2, Math.min(s.y + s.h * .60, f.view[1] - ceil.R * .9)]; ceil.at = worldOf(ceil.p0, f); ui.hint(L('inside')); snd('chime', 392, { gain: .3 }); snd('chime', 587, { gain: .25, delay: .3 }); snd('chime', 880, { gain: .2, delay: .7 }); if (phase === 'free') face = faceTo = 0; menu(); } }
    if (!ceil.on) return; ceil.t = clamp(ceil.t + dt * (ceil.dir > 0 ? 1 : -1.8), 0, 2.6); if (ceil.dir < 0 && ceil.t <= 0) { ceil.on = false; O.person = O.roof = null; ui.hint(Q('free')); menu(); return; }
    // the phone turns around the elbow, half a metre behind it: near things (the ceiling) slide faster than the stars
    const s = screenOf(ceil.at, f), c = ceil.c = [s[0] + .29 * (s[0] - ceil.p0[0]), s[1] + .29 * (s[1] - ceil.p0[1])], w = 84, h = Math.round(84 * f.view[1] / f.view[0]), v = f.view; if (!ceil.mask || ceil.mask.h !== h) ceil.mask = { data: new Uint8Array(w * h), w, h };
    const lut = ceil.lut || (ceil.lut = new Float32Array(257)); for (let i = 0; i < 257; i++) lut[i] = petal(i / 256 * TAU - Math.PI + .22, ceil.t) * ceil.R;
    const D = ceil.mask.data; for (let y = 0; y < h; y++) { const dy = v[1] * (1 - (y + .5) / h) - c[1]; for (let x = 0; x < w; x++) { const dx = v[0] * (x + .5) / w - c[0], d = Math.hypot(dx, dy), i = (Math.atan2(dy, dx) + Math.PI) / TAU * 256 | 0; D[y * w + x] = 255 * clamp(.5 + (d - lut[i]) / .05); } }
    O.seg = null; O.person = ceil.mask; O.roof = ceil.sill || (ceil.sill = [[-60, -30], [60, -30]]);
    const glow = .55 + .9 * Math.exp(-ceil.t * .9); for (let i = 0; i < 300; i++) { const a = i / 300 * TAU - Math.PI, r = lut[Math.round(i / 300 * 256)] * .965 - .004; if (r < .02) continue; const n = ((i * 7919) % 101) / 101; put(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, .0065 + .003 * n, i % 5 ? GOLD : PAPER, glow * (.45 + .45 * Math.sin(clockT * 1.6 + n * 9) ** 2), i % 6 ? .05 : .4); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; scene.light(c[0] + Math.cos(a) * ceil.R * .8, c[1] + Math.sin(a) * ceil.R * .8, [1, .66, .34], .30 * glow * ss(0, .6, ceil.t), .42); }
  }

  /* ───────── the sky mask of the camera picture: only when it clearly sees a sky ───────── */
  let segSeq = -1, segUse = false;
  function useSeg() { const S = scene.occlude.seg; if (!S || !S.cat || ceil.on) { segUse = false; return; } if (S.seq !== segSeq) { segSeq = S.seq; let n = 0; for (let i = 0; i < 2048; i++) if (S.cat[i * 4] + S.cat[i * 4 + 1] > 127) n++; const q = n / 2048; segUse = segUse ? q > .22 : q > .32; } if (!segUse) scene.occlude.seg = null; }
  const openAt = p => { const S = scene.occlude.seg; if (!S || !segUse) return true; const v = ctx.frame.view, x = clamp(Math.floor(p[0] / v[0] * 64), 0, 63), y = clamp(Math.floor((1 - p[1] / v[1]) * 64), 0, 63), i = (y * 64 + x) * 4; return S.cat[i] + S.cat[i + 1] > 127; };
  function aim(p) { // a rocket always finds the open sky above the roofs
    const f = ctx.frame, v = f.view, q = [clamp(p[0], .05, v[0] - .05), clamp(p[1], .1, v[1] - .08)]; if (ceil.on) { const dx = q[0] - ceil.c[0], dy = q[1] - ceil.c[1], d = Math.hypot(dx, dy), m = ceil.R * .62; return d > m ? [ceil.c[0] + dx / d * m, ceil.c[1] + dy / d * m] : q; }
    const s = safeRect(v), lo = Math.min(soft() ? f.horizonY + .10 : Math.max(f.horizonY + .24, s.y + s.h * .5), v[1] - .3), gap = soft() ? 0 : .13; q[1] = Math.max(q[1], lo); for (let i = 0; i < 30 && !(openAt(q) && openAt([q[0], q[1] - gap])) && q[1] < v[1] - .30; i++) q[1] += .03; return q;
  }

  /* ───────── launching ───────── */
  const reach = (g, size) => (soft() ? .235 : .30) * size * clamp(ctx.frame.focal / 2, .7, 1.5);
  function under(p) { let b = null, d = 1e9; for (const l of live) { const q = screenOf(l.at, ctx.frame), e = Math.hypot(q[0] - p[0], q[1] - p[1]), a = clockT - l.t; if (a > .15 && a < l.life && e < l.R * 1.05 && e < d) { d = e; b = l; } } return b; }
  const next = () => { if (loaded) { const g = cross(loaded, loaded, ctx.freshSeed()); loaded = null; return g; } if (shots < 1 || (phase === 'round' && !soft() && good.length < 3)) return rich(phase === 'round' ? good.length : 0); const g = spare || fresh(seen, ctx.freshSeed()); spare = null; return g; };
  const rich = i => { const k = [2, 7, 1, 0][i % 4]; for (let j = 0; ; j++) { const g = random(ctx.freshSeed()); g[0] = k; g[15] = Math.max(g[15], 110); g[24] = 230; if (safe(g) || j > 20) return g; } }; // willow, bouquet, aster, peony
  const THIN = new Set(['ring', 'saturn', 'knot', 'galaxy', 'heart', 'flower']), heartOf = g => { const h = Uint8Array.from(g); h[0] = 0; h[2] = 0; h[13] = g[13] + g[14] * .5 + 56 & 255; return h; };
  const remember = g => { seen.push(g); if (seen.length > 50) seen.shift(); const k = kind(g), b = book(); if (b[k]) return false; b[k] = g; saveAlbum(b); return true; };
  function sounds(e, size, p) { // light first, the sound walks 336 metres a second
    if (soft()) { snd('rustle', { sec: 1.2, gain: .35 }); snd('chime', 523 * [1, 1.125, 1.25, 1.5, 1.667][shots % 5], { gain: .22, delay: .5 }); return; }
    const m = clamp(170 / size, 70, 400), d = m / 336, s = e.sound || { size: .5, crackle: 0, delay: .2 }, pan = clamp((p[0] / ctx.frame.view[0] - .5) * 1.4, -.8, .8); snd('boom', { size: clamp((.5 + s.size) * size, .3, 2), delay: d, pan, gain: .85, far: clamp(m / 450, .1, .9) }); if (s.crackle > .1) snd('crackle', { sec: 1.2 + s.crackle, delay: d + s.delay, pan, gain: .5 * s.crackle + .2 });
  }
  /** p in view units -> rocket (or flower). onBurst(entry) when it opens. */
  function shoot(p, g, size, { rise, onBurst, quiet, at, delay = 0, note = true } = {}) {
    const f = ctx.frame, w = at || worldOf(p, f), q = soft(), from = ceil.on ? worldOf([ceil.c[0] + (p[0] - ceil.c[0]) * .4, ceil.c[1] - ceil.R * 1.05], f) : undefined;
    if (note && !q) snd('whistle', rise || 1.2, { pan: clamp((p[0] / f.view[0] - .5) * 1.2, -.7, .7), gain: .4, delay });
    if (!q && rise === undefined) rise = 1.3; ctx.fx.launch({ genome: g, at: w, space: 'world', size, style: q ? 'bloom' : 'firework', quiet, delay, ...(q ? {} : { rise }), ...(from ? { from } : {}), onBurst: e => { if (dead) return; const l = { g, at: w, t: clockT, R: reach(g, size), life: q ? 10 : decode(g).life + 1.1 }; live.push(l); if (live.length > 16) live.shift(); sounds(e, size, [e.x, e.y]); onBurst && onBurst(l); } }); shots++;
    if (!q && size > .6 && THIN.has(kind(g)) && ctx.fx.active < 14) ctx.fx.launch({ genome: heartOf(g), at: w, space: 'world', size: size * .55, rise: 0, delay: delay + (rise === undefined ? 1.3 : rise) + .04, quiet: true });
  }
  function fizzle(p, g) { const f = ctx.frame, a = worldOf(p, f), b = ceil.on ? worldOf([ceil.c[0], ceil.c[1] - ceil.R], f) : [a[0] + .05, Math.max(-.03, f.horizonY > 0 ? -.03 : worldOf([0, 0], f)[1])]; fizz.push({ a, b, t: 0, g, dir: p[0] > f.view[0] / 2 ? -1 : 1, pop: false }); snd('whistle', .8, { gain: .25 }); snd('whoosh', { sec: .4, gain: .35, delay: 1.0 }); snd('tick', { delay: 1.75, gain: .7 }); const w = strings[ctx.lang]?.fizz || strings.en.fizz; after(1.0, () => say(w[shots++ % w.length], '', 1.1)); }
  function drawFizz(dt) {
    const f = ctx.frame; for (const z of fizz) {
      z.t += dt; const A = screenOf(z.a, f), B = screenOf(z.b, f), top = [mix(B[0], A[0], .62), mix(B[1], A[1], .62)], r = .042; // up, a confused loop, a small tumble down
      const pos = t => { if (t < .8) { const q = 1 - (1 - t / .8) ** 1.6; return [mix(B[0], top[0], q) + .006 * Math.sin(t * 40) * q, mix(B[1], top[1], q)]; } if (t < 1.4) { const a = (t - .8) / .6 * TAU * 1.25; return [top[0] + z.dir * r * (1 - Math.cos(a)), top[1] + r * Math.sin(a)]; } const u = t - 1.4; return [top[0] + z.dir * (r + .16 * u), top[1] + r + .05 * u - .55 * u * u]; };
      if (z.t < 2) for (let i = 0; i < 46; i++) { const t = z.t - i * .014; if (t < 0) break; const q = pos(Math.min(t, 1.85)), h = ((i * 7919 + Math.floor(clockT * 20) * 31) % 97) / 97; put(q[0] + (h - .5) * .012 * i / 20, q[1] - .00006 * i * i, i ? .0052 : .011, i < 3 ? PAPER : EMBER, (i ? .85 * (1 - i / 46) * (.4 + h) : 1.6) * (z.t > 1.8 ? 0 : 1), i ? .03 : .5); }
      if (z.t > 1.8 && !z.pop) { z.pop = true; const q = pos(1.85); ctx.fx.launch({ genome: z.g, at: worldOf(q, f), space: 'world', size: .17, rise: 0, quiet: true, style: soft() ? 'bloom' : 'firework' }); }
    } fizz = fizz.filter(z => z.t < 2.2);
  }

  /* ───────── finger: hold and let go ───────── */
  function press(p) {
    const q = aim(p), band = phase === 'round' && !soft() || phase === 'gift', n = good.length, R = Math.random, parent = under(q); if (!spare && !loaded) spare = fresh(seen, ctx.freshSeed());
    H = { p: q, raw: p, t: 0, band, rG: .150 + .045 * R(), hw: Math.max(.016, .029 - .0012 * n), v: .165 + .004 * n, r: .03, parent, inside: false, moved: 0 }; if (parent && phase !== 'gift') say(nameOf(parent.g), '', 30);
  }
  function release() {
    if (!H) return; const h = H; H = null; if (cap && cap.hold === 30) cap.hold = cap.t; const p = h.p;
    if (phase === 'gift') return void giftFire(p);
    const mine = next(), par = h.parent && clockT - h.parent.t < h.parent.life + .4 ? h.parent : null, g = par ? breed(par.g, mine, ctx.freshSeed()) : mine, quiet = soft();
    const tell = (l, extra) => { const isNew = remember(g), sub = isNew ? L('found') : extra || ''; if (par) { say(nameOf(g), `${nameOf(par.g)} × ${nameOf(mine)}`, 2.3); if (isNew) after(1.3, () => cap && (cap.small = L('found'), capA = -1)); } else say(nameOf(g), sub, quiet ? 2 : 1.4); };
    if (phase === 'free') { const size = .85 + .8 * clamp(h.t / 1.3); shoot(p, g, size, { onBurst: tell }); fired.push(g); if (fired.length > NEED) fired.shift(); if (fired.length === 3) { ui.hint(null); menu(); } return; }
    if (phase !== 'round') return; const d = h.r - h.rG;
    if (!quiet && d > h.hw) return void fizzle(p, g);
    if (!quiet && d < -h.hw) return void shoot(p, g, .30 + .25 * clamp(h.r / h.rG), { rise: .85, onBurst: () => say(L('small'), '', 1) });
    const k = Math.abs(d) / h.hw, no = good.length; if (no >= NEED) return; good.push(g); buzz(14);
    shoot(p, g, quiet ? .55 + .3 * clamp(h.t / 1.2) : (no < 3 ? 1.38 : 1.2) - .14 * k, { rise: .9, onBurst: l => { if (phase !== 'round') return; tell(l); const i = nearest(l.at); light(i, l.at, g, quiet ? 1.5 : .12); const c = litCount(); if (!quiet) ui.score(`${c} / ${NEED}`); after(quiet ? 2.4 : 1.1, () => { snd('chime', 440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, c - 1)] / 12), { gain: .32 }); }); music('intensity', .25 + .6 * c / NEED); if (c === 2) ui.hint(null); if (c === 3) ui.hint(Q('breed')); if (c === 6) ui.hint(null); if (c >= NEED) { T = Math.max(T, 0); endAt = clockT + (quiet ? 4.2 : 1.9); } else if (quiet && c === 3) menu(); } });
  }
  function drawRing(dt) {
    if (!H) return; const h = H; h.t += dt; const quiet = soft(), v = scene.view; if (h.moving) return; const over = !h.parent && under(h.p); if (over && phase !== 'gift') { h.parent = over; say(nameOf(over.g), '', 30); }
    h.r = h.band ? .03 + h.v * h.t : .035 + .13 * out3(h.t / 1.4); const tin = h.parent ? lin(palette(h.parent.g)[0]) : PAPER, x = h.p[0], y = h.p[1];
    if (h.band && !quiet) {
      const inside = Math.abs(h.r - h.rG) <= h.hw, late = h.r > h.rG + h.hw; if (inside && !h.inside) { h.inside = true; buzz(8); snd('tick', { gain: .5 }); }
      for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; for (const s of [-1, 1]) put(x + Math.cos(a) * (h.rG + s * h.hw), y + Math.sin(a) * (h.rG + s * h.hw), .0046, GOLD, inside ? .9 : .38, 0); }
      const c = inside ? GOLD : late ? EMBER : tin; for (let i = 0; i < 84; i++) { const a = i / 84 * TAU + h.t * .5, w = late ? .012 * Math.sin(a * 9 + h.t * 30) : 0; put(x + Math.cos(a) * (h.r + w), y + Math.sin(a) * (h.r + w), inside ? .0105 : .0078, c, inside ? 1.5 : .85, inside ? .28 : .08); }
      scene.light(x, y, inside ? GOLD : c, inside ? .3 : .1, .3); if (phase === 'round' && h.r > h.rG + h.hw + .045) return release();
      if (phase === 'gift' && h.r > h.rG + h.hw * .8) return release();
    } else if (h.t > .16) { const a0 = ss(.16, .4, h.t); for (let i = 0; i < 56; i++) { const a = i / 56 * TAU + h.t * .4, w = quiet ? .10 * Math.abs(Math.sin(a * 2.5)) * h.r * 2.4 : 0; put(x + Math.cos(a) * (h.r + w), y + Math.sin(a) * (h.r + w), .0075, tin, .8 * a0, .08); } }
  }

  /* ───────── phases ───────── */
  let endAt = 0;
  function go(p) { phase = p; T = 0; H = null; }
  function menu() {
    if (dead) return; const A = []; const q = soft(), cam = !!scene.source;
    if (phase === 'free') { if (ceil.on || ceil.wait) A.push(['ceil', L('ceilOff'), 0, askCeil]); A.unshift(['round', Q('round'), 1, startRound]); if (!ceil.on && !ceil.wait && cam && !q && ctx.lang !== 'uk') A.push(['ceil', L('ceil'), 0, askCeil]); A.push(['album', L('album'), 0, openAlbum]); if (fired.length >= 3) A.push(['gift', Q('gift'), 0, sendFree]); }
    else if (phase === 'round' && q && good.length >= 3) A.push(['bloom', L('bloomNow'), 1, () => finale()]); else if (phase === 'album') A.push(['back', L('back'), 1, closeAlbum]);
    const key = phase + ctx.lang + A.map(a => a[1]).join(); if (key === menuKey) return; menuKey = key; ui.actions(A.map(([id, label, primary, on]) => ({ id, label, primary: !!primary, on })));
  }
  function free(first) { go('free'); faceTo = 0; darkTo = .72; ui.score(null); ui.hint(ceil.on ? L('inside') : Q('free')); menuKey = ''; menu(); if (first && !auto) { const f = ctx.frame, s = safeRect(f.view); after(.25, () => { if (phase === 'free' && !shots) { const g = next(); shoot([s.x + s.w * .5, s.y + s.h * .66], g, 1.05, { onBurst: () => { remember(g); say(nameOf(g), '', 1.6); } }); fired.push(g); } }); } }
  function startRound() { if (dead) return; ceil.wait = 0; if (cap) cap.hold = 0; wipe(); good = []; live = []; child = null; anchor(); go('round'); faceTo = 1; darkTo = .92; endAt = 0; ui.hint(Q('hold')); ui.score(soft() ? null : `0 / ${NEED}`); menuKey = ''; menu(); snd('chime', 587, { gain: .3 }); music('start', 'night'); music('intensity', .25); }
  function finale() { // a second of quiet, then the child of all
    if (phase !== 'round' && phase !== 'gift') return; const from = phase; go('hush'); ui.hint(null); ui.score(null); menuKey = ''; ui.actions([]); if (cap) cap.hold = 0; faceTo = 1; darkTo = 1; music('stop', .5);
    const all = from === 'gift' ? [...gifts, next()] : good; child = null; for (const g of all) child = child ? breed(child, g, ctx.freshSeed()) : g; child = child || next(); H = null; hushFor = from === 'gift' ? .5 : 1.25; wasGift = from === 'gift';
  }
  let hushFor = 1.25, wasGift = false;
  function twelfth() {
    const f = ctx.frame, q = soft(), c = screenOf(C, f), W = Math.min(rc * 1.52, .62), inkP = palette(child).slice(0, 2).map(p => p.map((v, i) => Math.round(mix(v, [255, 236, 200][i], .5)))), s = textPoints(String(YEAR), 480, { box: [W, .4], ink: [inkP[0], [255, 240, 214], inkP[1]], seed: 12 }), w = s.scale;
    go('final'); const T0 = q ? 0 : 1.35, col = lin(palette(child)[0]), m = Math.max(...col, .05); tintC = col.map(v => mix(1, v / m, .30)); good.length && remember(child);
    const lit11 = l => { light(11, l.at || C, child, q ? 2.2 : .3); tint = 1; if (!q) snd('bell', { gain: .8, delay: .5 }); };
    if (q) { ctx.fx.launch({ genome: child, at: worldOf([c[0], c[1] + rc * .10], f), space: 'world', size: 1.75 * rc / .39, style: 'bloom', quiet: true, onBurst: e => { if (!dead) { lit11({ at: C }); sounds(e, 1, [e.x, e.y]); } } }); after(2.9, () => { word = { pts: s.pts, w, t: 0, dy: -rc * .40, hold: 7, from: worldOf([c[0], c[1] + rc * .1], f), col: PAPER }; snd('chime', 784, { gain: .3 }); snd('chime', 1175, { gain: .2, delay: .2 }); }); }
    else {
      const n = s.pts.length / 2, P = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P[i * 2] = C[0] + s.pts[i * 2] * w / f.focal; P[i * 2 + 1] = C[1] + s.pts[i * 2 + 1] * w / f.focal; }
      const from = ceil.on ? { from: worldOf([ceil.c[0], ceil.c[1] - ceil.R * 1.05], f) } : {}; snd('whistle', T0, { gain: .6 }); ctx.fx.paint({ pts: P, col: s.col, space: 'world', bursts: 1, hold: 7.5, fade: 3, twinkle: .35, quiet: true, ...from }); const big = 2.15 * rc / .39;
      ctx.fx.launch({ genome: child, at: C, space: 'world', size: big, rise: 0, delay: T0, onBurst: e => { if (dead) return; lit11({ at: C }); sounds(e, 1.9, [e.x, e.y]); buzz([30, 40, 60]); } });
      for (let i = 0; i < 2; i++) ctx.fx.launch({ genome: cross(child, good[i] || child, ctx.freshSeed()), at: C, space: 'world', size: big * (i ? .5 : .75), rise: 0, delay: T0 + .12 + .13 * i, quiet: true });
    }
    // sparks brought from the other magics fly as well, never as a crowd
    let ex = []; try { ex = (ctx.sparks || []).filter(x => x && x.id !== 'ohnostroj').map(x => (x.genome && safe(x.genome) ? x.genome : random((x.seed || x.hour * 977) >>> 0))); } catch { /* none yet */ } if (q && ex.length % 2) ex.pop(); // together with the big one an odd number of flowers
    ex.forEach((g, i) => { const R = rng(ctx.seed + i * 31), a = angle((i * 5 + 1) % 12), r = rc * (1.02 + .22 * R()), p = [clamp(c[0] + Math.cos(a) * r, .1, f.view[0] - .1), clamp(c[1] + Math.sin(a) * r * 1.35, f.horizonY + .2, f.view[1] - .14)]; ctx.fx.launch({ genome: g, at: worldOf(p, f), space: 'world', size: q ? .36 : .42 + .15 * R(), delay: T0 + 1.5 + i * .42, style: q ? 'bloom' : 'firework', ...(ceil.on ? { from: worldOf([ceil.c[0], ceil.c[1] - ceil.R], f) } : {}), onBurst: e => { if (!dead) sounds(e, .5, [e.x, e.y]); } }); });
    after(T0 + 1.9, () => say(nameOf(child), '', 3.2)); after(T0 + 1.6, () => { if (phase === 'final') { music('start', ctx.lang === 'uk' ? 'shchedryk' : 'auld'); music('intensity', .5); } }); resultAt = T0 + (q ? 7.4 : 5.6);
  }
  const linkOf = l => { try { return ctx.link.make(LINK.FIREWORKS, encodeGift(ctx.link.Writer, l)); } catch { return null; } };
  async function finish() {
    if (sheet) return; sheet = true; let went = false; const n = litCount(), title = wasGift ? L('gotDone') : Q('round') && L('done'); const pack = good.length ? good : [child];
    ctx.reward({ genome: child, score: wasGift ? undefined : n, label: nameOf(child) });
    try {
      const o = wasGift ? { title, line: L('gotLine', { k: nameOf(child) }), againText: L('own'), again: () => { went = true; gifts = []; wasGift = false; wipe(); startRound(); } }
        : { title, line: `${L('doneLine', { n, k: nameOf(child) })} ${Q('giftLine')}`, link: linkOf(pack), linkText: Q('linkText'), linkTitle: Q('gift'), again: () => { went = true; startRound(); }, extra: [{ label: L('album'), on: () => { went = true; faceTo = 0; openAlbum(); } }] };
      const r = await ui.result(o); if (!dead && !went && r !== 'clock') { music('stop', 1); free(); }
    } finally { sheet = false; }
  }
  async function sendFree() { if (sheet || !fired.length) return; sheet = true; let went = false; const g = fired[fired.length - 1]; ctx.reward({ genome: g, label: nameOf(g) }); try { const r = await ui.result({ title: Q('gift'), line: Q('giftLine'), link: linkOf(fired), linkText: Q('linkText'), linkTitle: Q('gift'), againText: Q('round'), again: () => { went = true; startRound(); } }); if (!dead && !went && r !== 'clock') free(); } finally { sheet = false; } }

  /* ───────── gift from a link: seen at once, the last one is fired by the receiver ───────── */
  function giftStart() { gifts = received.slice(); if (soft() && gifts.length % 2) { if (gifts.length > 1) gifts.pop(); } anchor(); wipe(); go('gift'); faceTo = 1; darkTo = 1; ui.hint(L('got')); gifts.forEach((g, i) => { const k = gifts.length === NEED ? i : Math.round(i * NEED / gifts.length) % NEED; after(.35 + i * .2, () => giftShow(g, k, true)); }); after(soft() ? 4.5 : 3.6, () => { if (phase === 'gift') ui.hint(Q('last')); }); giftNext = 6.5; }
  function giftShow(g, k, first) { if (dead || phase !== 'gift') return; const p = place(k), c = screenOf(C, ctx.frame), r = soft() ? .92 : .82; shoot([c[0] + p[0] * r, c[1] + p[1] * r], g, soft() ? .42 : .52, { rise: 1.15, note: first ? k % 4 === 0 : true, quiet: k % 2 === 1, onBurst: l => light(k, l.at, g, soft() ? 1.6 : .2) }); }
  let giftNext = 6.5;
  function giftFire() { if (T < .6) return; wasGift = true; finale(); }

  /* ───────── album: painted into the picture, so it can be photographed ───────── */
  let cells = [];
  function openAlbum() { if (dead) return; ceil.wait = 0; go('album'); faceTo = 0; cap = null; book(); music('stop', .8); menuKey = ''; menu(); ui.score(null); const miss = KINDS.filter(k => !album[k]), own = k => RECIPE[k].filter(p => album[p]).length, best = miss.sort((a, b) => own(b) - own(a))[0], l = ctx.lang; ui.hint(best ? L('missing', { k: kindName(best), a: accus(kindName(RECIPE[best][0]), l), b: accus(kindName(RECIPE[best][1]), l) }) : L('full')); paintAlbum(); }
  function closeAlbum() { const F = scene.front; F.clear(); F.visible = false; free(); }
  function thumb(g, G, x, y, r) {
    const P = palette(G), css = c => `rgb(${c[0]},${c[1]},${c[2]})`; g.save(); g.globalCompositeOperation = 'lighter';
    if (soft()) { const i = KINDS.indexOf(kind(G)), n = PETALS[i]; for (let l = 0; l < 2; l++) for (let j = 0; j < n; j++) { g.save(); g.translate(x, y); g.rotate((j + l * .5) / n * TAU); g.globalAlpha = .55 - .2 * l; g.fillStyle = css(P[l] || P[0]); g.beginPath(); g.ellipse(0, -r * (.52 - .16 * l), r * Math.min(.34, 1.5 / n), r * (.42 - .12 * l), 0, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = 1; g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, y, r * .13, 0, TAU); g.fill(); g.restore(); return; }
    const { s, list } = stars(G, 170), t = Math.min(1.5, s.life * .5), hi = g.createRadialGradient(x, y, 0, x, y, r); hi.addColorStop(0, `rgba(${P[0]},.30)`); hi.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hi; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineCap = 'round';
    list.forEach((o, i) => { const a = flyAt(s, o, Math.max(.02, t - s.trail * .55 * o.trail)), b = flyAt(s, o, t), c = css(o.part === 1 && P[2] || (s.scheme === 5 ? [255, 200, 118] : (s.scheme === 2 || s.scheme === 4) && o.c > .5 ? P[1] : P[0])), X = q => x + q[0] * r * .86, Yy = q => y - q[1] * r * .86 - r * .06; g.strokeStyle = g.fillStyle = c; g.globalAlpha = .38; g.lineWidth = r * .017; g.beginPath(); g.moveTo(X(a), Yy(a)); g.lineTo(X(b), Yy(b)); g.stroke(); g.globalAlpha = .95; g.beginPath(); g.arc(X(b), Yy(b), r * (i % 3 ? .020 : .030), 0, TAU); g.fill(); }); g.restore();
  }
  function paintAlbum() {
    const F = scene.front, g = F.g, k = F.k, v = scene.view, tall = v[1] > 1.2, cols = tall ? 3 : 7, rows = Math.ceil(14 / cols), x0 = .04, w = (v[0] - .08) / cols, top = v[1] - (tall ? .25 : .17), bottom = tall ? .60 : .30, h = Math.min((top - bottom) / rows, w * 1.12); F.clear(); F.visible = true; capW = F.W; cells = [];
    g.fillStyle = 'rgba(7,10,20,.90)'; g.fillRect(0, 0, F.W, F.H); g.textAlign = 'center'; g.fillStyle = '#f4ead7'; g.font = `500 ${Math.round(k * .066)}px ${SERIF}`; const have = KINDS.filter(q => album[q]).length; g.fillText(`${have} / 14`, ...F.xy([v[0] / 2, v[1] - (tall ? .13 : .10)]));
    KINDS.forEach((q, i) => { const last = Math.floor(i / cols) === rows - 1, n = last ? 14 - cols * (rows - 1) : cols, cx = x0 + (i % cols + .5 + (cols - n) / 2) * w, cy = top - (Math.floor(i / cols) + .44) * h, r = Math.min(w, h) * .40, p = F.xy([cx, cy]), G = album[q]; cells.push({ x: cx, y: cy, r: Math.min(w, h) * .5, g: G });
      if (G) thumb(g, G, p[0], p[1], r * k); else { g.save(); g.strokeStyle = 'rgba(244,234,215,.26)'; g.lineWidth = k * .003; g.setLineDash([k * .008, k * .014]); g.beginPath(); g.arc(p[0], p[1], r * k * .62, 0, TAU); g.stroke(); g.restore(); }
      const t = G ? nameOf(G) : kindName(q); let z = .031; do { g.font = `400 ${Math.round(z * k)}px ui-sans-serif, system-ui, sans-serif`; z *= .94; } while (g.measureText(t).width > w * k * .96 && z > .016); g.fillStyle = G ? 'rgba(244,234,215,.92)' : 'rgba(244,234,215,.42)'; g.fillText(t, p[0], p[1] + (r + .036) * k); });
    F.touch();
  }
  function tapAlbum(p) { const c = cells.find(q => Math.hypot(q.x - p[0], q.y - p[1]) < q.r); if (!c || !c.g) return; loaded = c.g; closeAlbum(); ui.toast(L('loaded', { k: nameOf(c.g) })); }

  /* ───────── fingers ───────── */
  let pid = null, last = [0, 0];
  const pointer = (type, p, e) => {
    if (auto) { auto = false; if (H) H = null; } const id = e && e.pointerId !== undefined ? e.pointerId : 0;
    if (type === 'down') { if (phase === 'album') { tapAlbum(p); return; } if (pid !== null || !ctx.frame || !['free', 'round', 'gift'].includes(phase) || sheet) return; if (ceil.wait) ceil.wait = 99; pid = id; last = p; press(p); }
    else if (id !== pid) return;
    else if (type === 'move') { const dx = p[0] - last[0], dy = p[1] - last[1]; last = p; if (H) { H.moved += Math.hypot(dx, dy); if (H.moving || (phase === 'free' && H.moved > .06 && H.t < .3)) { H.moving = true; try { ctx.world.drag(dx, dy); } catch { /* fixed view */ } } else H.p = aim(p); } }
    else { pid = null; if (H && H.moving) { if (cap && cap.hold === 30) cap.hold = cap.t; H = null; } else if (e && e.type === 'pointercancel') H = null; else release(); }
  };

  function update(dt) {
    if (dead || !ctx.frame) return; const f = ctx.frame; T += dt; clockT += dt; bn = 0; if (phase !== 'none') cook();
    if (phase === 'none') { if (payload) { received = decodeGift(ctx.link.Reader, payload); if (!received) ui.toast(L('badLink')); } if (received) giftStart(); else free(true); }
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const [, fn] = later.splice(i, 1)[0]; fn(); }
    useSeg(); stepCeil(dt); live = live.filter(l => clockT - l.t < l.life + .5);
    const sky = scene.sky, k = 1 - Math.exp(-dt * 2.2), to = ceil.on ? 1 : darkTo; sky.dark += (to - sky.dark) * k; sky.stars += (to * 1.05 - sky.stars) * k;
    if (tint > 0) { tint = Math.max(0, tint - dt / 4); const a = ss(0, .8, tint); scene.look.tint = tintC.map(v => mix(1, v, a)); }
    if (phase === 'round') { if (endAt && clockT > endAt) finale(); else if (!soft() && T > ROUND && !H) finale(); else if (!soft() && T > ROUND + 1.5) finale(); }
    else if (phase === 'hush' && T > hushFor && numWork >= 12) twelfth();
    else if (phase === 'final' && T > resultAt) { resultAt = 1e9; finish(); }
    else if (phase === 'gift' && T > giftNext && !H) { giftNext = T + (soft() ? 5 : 2.2); const i = Math.floor(Math.random() * gifts.length); giftShow(gifts[i], Math.round(i * NEED / gifts.length) % NEED); }
    if (phase === 'round' || phase === 'gift') { const c = screenOf(C, f), v = f.view, away = !ceil.on && (c[0] < .1 || c[0] > v[0] - .1 || c[1] < .25 || c[1] > v[1] - .1); off = away ? off + dt : off > 1.6 ? off : 0; if (off > 1.6) { const t = worldOf([v[0] / 2, room()[0]], f), q = 1 - Math.exp(-dt * 2.5); C[0] += (t[0] - C[0]) * q; elTo = t[1]; if (Math.hypot(t[0] - C[0], t[1] - C[1]) < .03) off = 0; } } // the clock comes along when you turn away
    refit(dt); drawClock(dt); drawRing(dt); drawFizz(dt); if (phase === 'album' && scene.front.W !== capW) paintAlbum(); drawCap(dt); if (bn) ctx.fx.points(buf, bn, { space: 'view', additive: true });
    if (!spare && !H && phase !== 'album' && live.length < 9) spare = fresh(seen, ctx.freshSeed());
  }

  /* ───────── plays by itself ───────── */
  let dNext = 0, dN = 0, dHold = 0, dDone = false;
  function demo(t) {
    if (!ctx.frame || dDone) return; if (t < 2 && !shots) auto = true; if (!auto) return; const v = ctx.frame.view;
    if (phase === 'free' && t > .4) { dDone = false; startRound(); dNext = clockT + .5; return; }
    if (phase === 'gift' && !H && T > 5) { const s = safeRect(v); press([s.x + s.w / 2, s.y + s.h * .5]); return; } if (phase === 'gift' && H && H.r > H.rG - .004) return release();
    if (phase === 'final') dDone = true; if (phase !== 'round') return;
    if (!H && clockT > dNext && good.length < NEED) { const c = screenOf(C, ctx.frame), i = [11, 3, 7, 1, 9, 5, 0, 6, 2, 10, 4, 8][dN % 12], o = place(i), old = live.filter(l => clockT - l.t > .9); let p = [c[0] + o[0] * (.35 + .5 * Math.random()), c[1] + o[1] * (.35 + .5 * Math.random()) + .06]; if (dN % 3 === 2 && old.length) p = screenOf(old[0].at, ctx.frame); dN++; dHold = soft() ? .2 + .7 * Math.random() : dN === 4 ? 9 : 0; press(p); }
    else if (H && (soft() ? H.t > dHold : H.r > H.rG - .003 + dHold)) { release(); dNext = clockT + (soft() ? .9 : .28); }
    else if (!H && dNext < clockT - 1) dNext = clockT;
  }
  return { update, pointer, demo, dispose() { dead = true; later = []; try { scene.occlude.person = scene.occlude.roof = null; scene.front.visible = true; scene.look.tint = [1, 1, 1]; } catch { /* fine */ } music('stop', .4); ui.hint(null); }, get _() { return { phase, T, good, fired, lit: litCount(), ceil, segUse, live, child, album, bn }; } };
}

/* a rocket rises, opens, and every time in another colour and with another number of rays */
function icon(g, s, t) {
  const P = 3.4, n = Math.floor(t / P), k = t / P - n, R = rng(n * 7 + 3), hues = ['#f2c14e', '#e8703a', '#9cc4ff', '#ff9fb0', '#8fe0c0'], A = hues[Math.floor(R() * 5)], B = hues[Math.floor(R() * 5)], rays = 14 + Math.floor(R() * 10), cx = .5 + .08 * (R() - .5), cy = .42; g.save(); g.scale(s, s); g.lineCap = 'round';
  if (k < .26) { const y = 1 - (1 - k / .26) ** 1.8; for (let i = 0; i < 9; i++) { g.globalAlpha = 1 - i / 9; g.fillStyle = i ? '#e8703a' : '#f4ead7'; g.beginPath(); g.arc(mix(.5, cx, y), mix(.98, cy, y) + i * .022, .021 * (1 - i / 12), 0, TAU); g.fill(); } }
  else { const q = (k - .26) / .74, r = .42 * (1 - Math.exp(-4.5 * q)) / .99; if (q < .12) { g.globalAlpha = 1 - q / .12; g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(cx, cy, .10, 0, TAU); g.fill(); } for (let i = 0; i < rays; i++) { const a = i / rays * TAU + n, z = i % 2 ? 1 : .6, x1 = cx + Math.cos(a) * r * z, y1 = cy + Math.sin(a) * r * z + .17 * q * q, b = Math.max(0, 1 - q * 1.05); g.strokeStyle = g.fillStyle = i % 2 ? A : B; g.globalAlpha = .55 * b; g.lineWidth = .018; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * z * .62, cy + Math.sin(a) * r * z * .62 + .09 * q * q); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = b * (q > .55 ? .6 + .4 * Math.sin(t * 22 + i * 5) : 1); g.beginPath(); g.arc(x1, y1, .021, 0, TAU); g.fill(); } }
  g.restore(); g.globalAlpha = 1;
}

export default { id: 'ohnostroj', needs: { camera: 'environment', motion: true, mic: false, body: null, seg: true }, strings, icon, mount };
