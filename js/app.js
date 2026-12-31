// app.js — the house: start screen, clock, life of a magic, frame loop, recording, links, offline (owner D). See CONTRACT.md.
import { bus, GAMES, LINK, TIERS, YEAR, rng, freshSeed, viewOf, asset } from './contract.js';
import { lang, setLang, tr, region } from './core/i18n.js';
import { T, GAMES_T } from './ui/strings.js';
import * as stand from './ui/standins.js';
import { $, el, icon } from './ui/dom.js';
import { createClock } from './ui/clock.js';
import { createHud } from './ui/hud.js';
import { createSheets } from './ui/sheets.js';
import { picture } from './ui/pictures.js';

/* ───────── switches, storage, errors ───────── */
const Q = new URLSearchParams(location.search), DEV = Q.get('dev') === '1', DEMO = DEV && Q.get('demo') === '1', NOCAM = Q.get('nocam') === '1';
const RM = matchMedia('(prefers-reduced-motion:reduce)'), entry = location.href, REG = region();
const IAB = /Instagram|FBAN|FBAV|FB_IAB|Messenger|musical_ly|Bytedance|TikTok|Snapchat|Line\/|Pinterest|Viber/i.test(navigator.userAgent);
const store = { get(k) { try { return JSON.parse(localStorage.getItem('xii.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('xii.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
const dv = window.__dv = { play: null, frames: 0, fps: 0, errors: [], ctx: null };
const told = new Set();
function report(name, e) { if (told.has(name)) return; told.add(name); const m = `[${name}] ${e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' | ') : e}`; dv.errors.push(m.slice(0, 400)); console.error(m); }
/** One failing part must not stop the evening: log once, go on with `alt`. */
function safe(name, fn, alt) { try { return fn(); } catch (e) { report(name, e); return alt; } }
const quietly = (name, p) => Promise.resolve(p).catch(e => { if (!e?.superseded) console.info(name, e?.message || e); return null; });
const load = (path, ms = 20000) => Promise.race([import(path), new Promise((_, no) => setTimeout(no, ms, Error('timeout')))]).catch(e => { console.warn('module ' + path + ':', e.message); return null; });
let coresOk; const cores = new Promise(ok => { coresOk = ok; });
const t = (k, v) => tr(T, k, v);

/* ───────── state ───────── */
let cv = $('c'), phase = 'start', now = 0, last = 0, frame = null, css = [1, 1], dirty = false;
let scene, world = stand.world(), camera = stand.camera(), body = stand.body(), audio = stand.audio(), mic = stand.mic(), clip, share = stand.share, link = stand.link, genome = stand.genome, segMod = null, seg = null;
let calm = Q.get('calm') === '1' || REG.ua || (store.get('calm') ?? false), soundOn = store.get('sound') ?? !calm, coresReady = false;
let cur = null;                       // the running magic: {id, mod, inst, needs, granted, src, ctx, link, fails}
let run = 0, sparks = cleanSparks(store.get('sparks')), chosen = null;
const mods = {}, hourOf = id => GAMES.find(g => g.id === id)?.hour ?? 0;
function cleanSparks(s) { const o = {}; if (s && typeof s === 'object') for (const g of GAMES) { const v = s[g.id]; if (v && typeof v === 'object') o[g.id] = { n: Math.min(9999, v.n | 0) || 1, best: Number.isFinite(v.best) ? v.best : null, seed: Number.isFinite(v.seed) ? v.seed >>> 0 : null, genome: /^[0-9a-f]{64}$/.test(v.genome) ? v.genome : null }; } return o; }
const unhex = h => Uint8Array.from({ length: h.length / 2 }, (_, i) => parseInt(h.substr(2 * i, 2), 16));
const hidden = () => (REG.ua ? ['stretnutie'] : []);            // see NOTES: the goodbye is not offered in the Ukrainian time zone
const night = () => { const d = new Date(); return d.getFullYear() >= YEAR; };

/* ───────── texts of a magic (its own first, ours as a spare) ───────── */
const has = (m, k) => m?.strings && (m.strings[lang]?.[k] ?? m.strings.en?.[k]);
const gt = (id, k) => (has(mods[id], k) ? tr(mods[id].strings, k) : tr(GAMES_T[id], k));

/* ───────── parts of the house ───────── */
const hud = createHud({ audio: () => audio, reduced: RM.matches });
const sheets = createSheets({ t, share: () => share, audio: () => audio, toast: hud.toast, appUrl: () => location.origin + location.pathname, onOpen(on) { if (!on) safe('audio.level', () => audio.level(1)); } });
const clock = createClock($('face'), $('hours'), { pick: id => openMagic(id), select: id => choose(id), tick() { safe('audio.tick', () => audio.tick()); try { navigator.vibrate?.(6); } catch (e) { /* no */ } } }, { get reduced() { return RM.matches; } });

function suggestions() {
  const s = REG.ua || lang === 'uk' ? ['siatie', 'obloha', 'pozdrav'] : lang === 'es' ? ['uvas', 'obloha', 'ohnostroj'] : lang === 'sk' ? ['obloha', 'sosovica', 'ohnostroj'] : ['obloha', 'stretnutie', 'spev'];
  return s;
}
function choose(id) { chosen = id; clock.select(id); $('pickTitle').textContent = gt(id, 'title'); $('pickLine').textContent = gt(id, 'line'); }
const setPhase = p => { phase = p; document.body.dataset.phase = p; for (const [id, on] of [['start', p === 'start'], ['home', p === 'home'], ['play', p === 'play'], ['face', p !== 'play'], ['gift', p === 'gift']]) $(id).hidden = !on; $('home').inert = p !== 'home'; };

/* ───────── texts on the screen ───────── */
function texts() {
  document.documentElement.lang = lang;
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  const h1 = document.querySelector('#start h1'); h1.replaceChildren(...(t('line').match(/[^.]+\.?/g) || []).map(x => el('span', { text: x.trim() })));
  for (const n of document.querySelectorAll('[data-a]')) n.setAttribute('aria-label', t(n.dataset.a));
  const flowersFirst = REG.ua || lang === 'uk';
  $('goSky').hidden = REG.ua; $('goSky').classList.toggle('plain', flowersFirst); $('choice').classList.toggle('one', flowersFirst);
  (flowersFirst ? [$('goFlowers'), $('goSky')] : [$('goSky'), $('goFlowers')]).forEach(b => $('choice').append(b));
  $('flash').textContent = t(REG.ua ? 'flashUa' : 'flash');
  for (const n of document.querySelectorAll('.langNow')) n.textContent = lang.toUpperCase();
  const glow = suggestions(), lit = Object.keys(sparks); clock.set({ glow, lit, off: hidden() }); clock.calm = calm;
  clock.label(m => ({ verb: gt(m.id, 'verb'), aria: `${m.hour}. ${gt(m.id, 'title')}. ${gt(m.id, 'line')}${lit.includes(m.id) ? ' (' + t('lit') + ')' : ''}${glow.includes(m.id) ? ' (' + t('tip') + ')' : ''}` }));
  choose(chosen && !hidden().includes(chosen) ? chosen : glow.find(id => !sparks[id]) || glow[0]); switches(); countdown(true);
}
function switches() {
  $('bQuiet').setAttribute('aria-pressed', calm); $('bQuiet').title = t('quietLong');
  for (const n of document.querySelectorAll('.bSound')) { n.setAttribute('aria-pressed', soundOn); n.querySelector('svg')?.replaceWith(icon(soundOn ? 'sound' : 'mute')); }
}
let cdText = '', wasNight = night();
function countdown(force) {
  const n = night(); let big = '', small = '';
  if (n) { big = String(YEAR); small = t('first'); }
  else if (REG.ua) { big = String(YEAR); small = t('near'); }
  else { const s = Math.max(0, Math.ceil((new Date(YEAR, 0, 1) - Date.now()) / 1000)), d = s / 86400 | 0, z = x => String(x).padStart(2, '0'); const w = t('days');
    big = d ? `${d} ${(d === 1 ? w.one : d % 10 > 1 && d % 10 < 5 && (d < 10 || d > 20) ? w.few : w.many)}` : `${z(s / 3600 | 0)}:${z((s / 60 | 0) % 60)}:${z(s % 60)}`; small = t('toMidnight'); }
  if (force || big + small !== cdText) { cdText = big + small; $('nowBig').textContent = $('cdBig').textContent = big; $('nowSmall').textContent = $('cdSmall').textContent = small; }
  if (n && !wasNight) { wasNight = true; midnight(); }
}
function midnight() { // the real one, only while the clock or the start screen is open
  if (phase === 'play') { hud.toast(t('first')); return; }
  if (!REG.ua) for (let i = 0; i < 3; i++) safe('bell', () => audio.bell({ delay: i * 1.8, gain: .8 }));
  for (let i = 0; i < 5; i++) firework(.18 + .64 * Math.random(), .55 + .35 * Math.random(), 1 + .4 * Math.random(), i * .9);
}

/* ───────── quality and layout ───────── */
let tier = (() => { const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4; const s = store.get('tier'); return Number.isInteger(s) && TIERS[s] ? s : /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 2 : c >= 6 && m >= 4 ? 1 : 0; })();
const qual = { ema: 16, slow: 0, fast: 0, ceil: 2, rest: 3 };
function sample(ms, dt) {
  if (ms > 400) return; qual.ema += (ms - qual.ema) * .05; dv.fps = Math.round(1000 / qual.ema); if ((qual.rest -= dt) > 0 || clip.state !== 'idle') return;
  qual.slow = qual.ema > 34 ? qual.slow + dt : 0; qual.fast = qual.ema < 18.5 ? qual.fast + dt : 0;
  if (qual.slow > 2.5 && tier > 0) { qual.ceil = tier - 1; setTier(tier - 1); } else if (qual.fast > 14 && tier < qual.ceil) setTier(tier + 1);
}
function setTier(n) { tier = n; qual.slow = qual.fast = 0; qual.rest = 3; store.set('tier', n); safe('scene.setTier', () => scene.setTier(n)); layout(true); bus.emit('quality:tier', { tier: n }); }
function layout(force) {
  if (clip && clip.state !== 'idle') { dirty = true; return; } dirty = false;    // the canvas must not change size inside a clip
  const w = innerWidth, h = innerHeight; if (force || css[0] !== w || css[1] !== h) { css = [w, h]; safe('scene.resize', () => scene.resize(w, h, devicePixelRatio || 1)); }
  const wasHidden = $('home').hidden; $('home').hidden = false; const r = $('room').getBoundingClientRect(); $('home').hidden = wasHidden; clock.layout(w, h, { x: r.left, y: r.top, w: r.width, h: r.height });
  const i = clock.inner, now = $('now'); now.style.left = clock.hub[0] + 'px'; now.style.width = Math.max(110, i[0] * 2) + 'px'; now.style.setProperty('--hub', clock.hub[1] + 'px'); now.style.setProperty('--gap', Math.max(26, i[1] * .36) + 'px');
}
let rz = 0; const onSize = () => { clearTimeout(rz); rz = setTimeout(layout, 90); }; addEventListener('resize', onSize); addEventListener('orientationchange', onSize);

/* ───────── light on the start screen and behind the clock ───────── */
let usedG = [];
function firework(x, y, size = 1, delay = 0, more = {}) {
  const v = scene.view || viewOf(css[0], css[1]);
  return safe('fx', () => { const g = genome.fresh(usedG, freshSeed()); usedG.push(g); if (usedG.length > 50) usedG.shift(); return scene.fx.launch({ genome: g, at: [x * v[0], y * v[1]], from: [x * v[0] + (Math.random() - .5) * .16, -.04], space: 'view', size, delay, style: calm ? 'bloom' : 'firework', ...more }); });
}
let idleAt = 9;
function ambience(dt) { if (phase !== 'home' || RM.matches || sheets.open || !clock.opened) return; if ((idleAt -= dt) < 0) { idleAt = 9 + Math.random() * 8; firework(.12 + .76 * Math.random(), .74 + .2 * Math.random(), .5, 0, { quiet: true }); } }
let begun = false;
function begin(quiet) { // the first tap of the evening
  if (begun) return; begun = true; setCalm(quiet || REG.ua); sound(!calm); safe('audio.unlock', () => audio.unlock()); wake();
  const [px, py] = clock.twelve(), x = px / css[0], y = 1 - py / css[1]; let done = false;
  document.body.classList.add('lit'); $('start').inert = true;
  const go = () => { if (done) return; done = true; clock.open(); setTimeout(() => { setPhase('home'); $('home').classList.add('in'); }, RM.matches ? 0 : 1150); warmGames(); };
  firework(x, y, 1.25, 0, { onBurst: go }); setTimeout(go, 1900);
}

/* ───────── sound, quiet mode, language ───────── */
function sound(on) { soundOn = !!on; store.set('sound', soundOn); safe('audio.setMuted', () => { if (soundOn) audio.unlock(); audio.setMuted(!soundOn); }); switches(); }
function setCalm(on) { calm = !!on; store.set('calm', calm); clock.calm = calm; if (scene) safe('scene.calm', () => { scene.calm = calm; }); bus.emit('quiet', { on: calm }); switches(); }
$('bQuiet').onclick = () => { if (REG.ua) { sound(!soundOn); return; } setCalm(!calm); sound(!calm); hud.toast(calm ? t('quietLong') : t('sound')); };
for (const n of document.querySelectorAll('.bSound')) n.onclick = () => sound(!soundOn);
for (const n of document.querySelectorAll('.bLang')) n.onclick = () => sheets.language(lang, l => { setLang(l); texts(); });
$('bAbout').onclick = () => sheets.about({ any: Object.keys(sparks).length > 0, reset: () => sheets.ask({ title: t('resetAsk') }).then(y => { if (y) { sparks = {}; store.set('sparks', {}); texts(); } }) });
$('goSky').onclick = () => begin(false); $('goFlowers').onclick = () => begin(true); $('pickGo').onclick = () => chosen && openMagic(chosen);

/* ───────── modules ───────── */
async function getMod(id) {
  if (mods[id]) return mods[id]; const m = await load(`./games/${id}.js`, 25000), d = m && m.default; if (!d || typeof d.mount !== 'function') return null;
  mods[id] = d; if (id[0] !== '_') { clock.setModule(id, d); } return d;
}
let warmed = false;
async function warmGames() { if (warmed) return; warmed = true; for (const g of [...suggestions(), ...GAMES.map(x => x.id)]) if (!mods[g] && !hidden().includes(g)) { await getMod(g); if (phase !== 'play') texts(); } }

/* ───────── life of a magic ───────── */
const VALID = id => GAMES.some(g => g.id === id) || (DEV && id === '_sample');
/** opt: {payload, gift:boolean, auto:boolean (no intro)} */
async function openMagic(id, opt = {}) {
  if (!VALID(id) || (hidden().includes(id) && !DEV)) return; const me = ++run;
  if (opt.auto || opt.gift) { const m = await getMod(id); if (me !== run) return; if (!m) return missing(id); const needs = m.needs || {}; return enter(id, m, opt, opt.gift || NOCAM ? {} : ask(needs, true)); }
  hud.toast(''); const m = mods[id] || await Promise.race([getMod(id), new Promise(ok => setTimeout(ok, 12000, null))]); if (me !== run) return; if (!m) return missing(id);
  if (!coresReady) { hud.toast(t('loading')); await cores; if (me !== run) return; hud.toast(''); }          // never inside go(): the tap must reach the camera directly
  const needs = m.needs || {}, cam = needs.camera && !NOCAM, asks = cam || needs.mic, c = el('canvas', { class: 'pic', width: 144, height: 144, 'aria-hidden': 'true' });
  const g = c.getContext('2d'), t0 = performance.now(); const anim = () => { if (!c.isConnected && performance.now() - t0 > 500) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, 144, 144); const tt = RM.matches ? 1.7 : (performance.now() - t0) / 1000; g.save(); try { m.icon ? m.icon(g, 144, tt) : picture(id, g, 144, tt, calm); } catch (e) { /* the clock reports it */ } g.restore(); if (!RM.matches) requestAnimationFrame(anim); }; anim();
  const p = sheets.intro({ hour: id[0] === '_' ? '' : String(hourOf(id)), title: tr(m.strings, 'title') === 'title' ? gt(id, 'title') : tr(m.strings, 'title'), line: tr(m.strings, 'line'), pic: c,
    why: [cam && t('camWhy'), needs.mic && t('micWhy')].filter(Boolean).join(' '), allow: cam ? t(needs.mic ? 'allowBoth' : 'allow') : needs.mic ? t('allowMic') : has(m, 'start') ? tr(m.strings, 'start') : t('start'), skip: asks && t(cam ? 'without' : 'withoutMic'),
    go(use) { const got = ask(needs, use); enter(id, m, opt, got).catch(e => { report(id + '.enter', e); sheets.close(null); leave(); }); } });
  if (await p === null && me === run && !cur) run++;                       // closed without choosing
}
function missing(id) { hud.toast(t('soon')); if (phase !== 'home') home(); }
/** Straight inside the tap: nothing may be awaited before these calls (one tap = one permission round). */
function ask(needs, use) {
  safe('audio.unlock', () => audio.unlock()); wake();
  const ori = needs.motion ? safe('world.ori', () => world.requestOrientation()) : null;
  const cam = use && needs.camera && !NOCAM ? safe('camera', () => camera.start(needs.camera)) : null;
  const m = use && needs.mic ? safe('mic', () => mic.start()) : null;
  return { ori, cam: cam && cam.then(v => ({ v }), e => ({ e })), mic: m && quietly('mic', m), tried: !!(use && needs.camera && !NOCAM) };
}
async function enter(id, m, opt, got) {
  const me = ++run, needs = m.needs || {}; if (cur) dispose();
  const wait = (p, ms, alt) => (p ? Promise.race([p, new Promise(ok => setTimeout(ok, ms, alt))]) : Promise.resolve(alt));
  const [camR, micR] = await Promise.all([wait(got.cam, IAB ? 15000 : 45000, null), wait(got.mic, IAB ? 15000 : 45000, false), wait(quietly('ori', got.ori), 8000, null)]);
  if (me !== run) { if (!cur) safe('camera', () => camera.stop()); return; }
  sheets.close(true); const code = camR?.e && !camR.e.superseded ? camR.e.code || 'other' : null;
  if (code && IAB) { await sheets.help(entry); if (me !== run) return; } else if (code) hud.toast(t('cam_' + code) === 'cam_' + code ? t('cam_other') : t('cam_' + code), 5200);
  else if (needs.mic && got.mic && !micR) hud.toast(t('micNo'), 4200);
  const granted = { camera: !!camR?.v, motion: safe('ori', () => world.oriState === 'granted', false), mic: micR === true };
  neutral(); if (camR?.v) scene.source = { el: camR.v.el, w: camR.v.el.videoWidth, h: camR.v.el.videoHeight, mirror: camR.v.mirror };
  cur = { id, mod: m, inst: null, needs, granted, cam: camR?.v?.el || null, link: null, fails: 0, opt, got, seed: freshSeed() }; dv.play = id;
  setPhase('play'); if (history.state?.xii !== id && !DEV) try { history.pushState({ xii: id }, ''); } catch (e) { /* framed */ }
  if (needs.seg) { if (!seg && segMod?.createSeg) seg = safe('seg', () => segMod.createSeg(), null); const s = seg; if (s) setTimeout(() => quietly('seg', safe('seg', () => s.init())), 500); }
  if (needs.body && (camR?.v || needs.camera === null)) quietly('body', safe('body', () => body.load(needs.body)));
  quietly('clip', clip.warm?.()); mount();
}
/** Look, sky, layers, sound: everything back to a clean table. */
let base = null;
function neutral() {
  safe('neutral', () => {
    scene.fx.clear(); scene.source = null; if (!base) return; for (const k of ['look', 'sky', 'occlude']) { const b = structuredClone(base[k]); try { Object.assign(scene[k], b); } catch (e) { scene[k] = b; } }
    for (const k of ['back', 'front']) if (cur || phase === 'play') { scene[k].clear(); scene[k].visible = true; } scene.touch?.();
  });
}
function mount() {
  const c = cur, m = c.mod; hud.clear(); safe('world.reset', () => world.reset());
  c.ctx = dv.ctx = makeCtx(c); c.fails = 0;
  try { c.inst = m.mount(c.ctx) || {}; } catch (e) { report(c.id + '.mount', e); hud.toast(t('broke')); leave(); }
}
function dispose() { const c = cur; cur = null; dv.play = null; if (clip.state !== 'idle') safe('clip', () => clip.cancel()); recUi(false); if (c?.inst?.dispose) safe(c.id + '.dispose', () => c.inst.dispose()); hud.clear(); safe('music', () => audio.music.stop()); safe('motors', () => audio.motors(0)); safe('mic', () => mic.stop()); safe('body', () => body.unload()); if (seg) { safe('seg', () => seg.dispose()); seg = null; } }
function leave(fromPop) { // back to the clock
  run++; if (cur) dispose(); sheets.close(null); neutral(); safe('camera', () => camera.stop()); if (!fromPop && history.state?.xii) try { history.back(); } catch (e) { /* framed */ } home();
}
function home() { begun = true; $('start').inert = true; clock.open(true); setPhase('home'); $('home').classList.add('in'); texts(); idleAt = 6; warmGames(); if (chosen) $('pickGo').focus({ preventScroll: true }); if (dirty) layout(); }
addEventListener('popstate', () => { if (cur) leave(true); });
$('bBack').onclick = () => leave();

function reward(c, r = {}) {
  if (c.id[0] === '_') return; const old = sparks[c.id], g = r.genome, bytes = g && safe('genome', () => (g instanceof Uint8Array ? g : genome.toBytes(g)), null);
  sparks[c.id] = { n: (old?.n || 0) + 1, best: Number.isFinite(r.score) ? Math.max(r.score, old?.best ?? -Infinity) : old?.best ?? null, seed: Number.isFinite(r.seed) ? r.seed >>> 0 : old?.seed ?? c.seed, genome: bytes?.length === 32 ? Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('') : old?.genome || null };
  store.set('sparks', sparks); const all = GAMES.every(x => sparks[x.id] || hidden().includes(x.id));
  if (!old) { safe('chime', () => audio.chime(660, { gain: .4 })); hud.toast(all ? t('allLit') : t('reward', { n: hourOf(c.id) }), 2600); }
}
function makeCtx(c) {
  const mine = () => cur === c, ui = {};
  for (const k of ['say', 'hint', 'score', 'meter', 'actions', 'toast']) ui[k] = (...a) => { if (mine()) hud[k](...a); };
  ui.countdown = n => (mine() ? hud.countdown(n) : Promise.resolve()); ui.ask = o => (mine() ? sheets.ask(o) : Promise.resolve(false)); ui.compose = o => (mine() ? sheets.compose(o) : Promise.resolve(null)); ui.pickFile = a => (mine() ? sheets.pickFile(a) : Promise.resolve(null));
  ui.result = o => (mine() ? result(c, o || {}) : Promise.resolve(null));
  return {
    id: c.id, get lang() { return lang; }, t: (k, v) => tr(c.mod.strings, k, v), region: REG, get calm() { return calm; }, get scene() { return scene; }, get fx() { return scene.fx; }, get genome() { return genome; }, get frame() { return frame; }, get now() { return now; },
    get audio() { return audio; }, get mic() { return mic; }, get world() { return world; }, get camera() { return camera; }, get body() { return body; }, get seg() { return seg; }, get clip() { return clip; }, get link() { return link; }, get share() { return share; },
    rng, freshSeed, seed: c.seed, payload: c.opt.payload || null, granted: c.granted, ui, get tier() { return tier; }, get reduced() { return RM.matches; },
    /** What the other magics left on the clock: [{id, hour, n, best, seed, genome: Uint8Array|null}] — the rockets of the finale. */
    get sparks() { return GAMES.filter(g => sparks[g.id]).map(g => ({ id: g.id, hour: g.hour, ...sparks[g.id], genome: sparks[g.id].genome ? unhex(sparks[g.id].genome) : null })); },
    reward: r => { if (mine()) reward(c, r); }, exit: () => { if (mine()) leave(); },
  };
}
async function result(c, o) {
  c.link = typeof o.link === 'string' ? o.link : null; c.linkText = o.linkText; hud.actions([]); hud.hint(null); hud.say('');
  // a finished round always leaves something to share: the running clip, otherwise a photo of this very moment
  const outside = REG.ua && c.needs.camera === 'environment' && c.granted.camera, got = clip.state === 'recording' ? endRec() : outside ? null : c.shot = quietly('photo', clip.photo()).then(file => (file ? { file } : null));
  const what = await sheets.result(o, got); if (cur !== c) return what;
  if (what === 'clock') leave();
  else if (what === 'again') { if (typeof o.again === 'function') { try { o.again(); } catch (e) { report(c.id + '.again', e); } } else if (c.opt.gift) { run++; dispose(); neutral(); setPhase('home'); clock.open(true); openMagic(c.id); } else { dispose(); const src = scene.source; neutral(); if (c.granted.camera && src) scene.source = src; cur = { ...c, inst: null, link: null, seed: freshSeed(), opt: { ...c.opt, payload: null } }; dv.play = c.id; if (c.needs.mic && c.granted.mic) quietly('mic', mic.start()); if (c.needs.seg && segMod?.createSeg) { seg = safe('seg', () => segMod.createSeg(), null); if (seg) quietly('seg', safe('seg', () => seg.init())); } if (c.needs.body) quietly('body', safe('body', () => body.load(c.needs.body))); mount(); } }
  return what;
}

/* ───────── record and photo ───────── */
let recBusy = false;
function recUi(on) { $('bRec').classList.toggle('on', on); $('bRec').setAttribute('aria-pressed', on); $('bRec').setAttribute('aria-label', t(on ? 'stop' : 'rec')); $('recTime').hidden = !on; if (!on) $('recTime').textContent = ''; }
async function endRec() { recBusy = true; recUi(false); try { const r = await clip.stop(); return r; } catch (e) { console.info('clip', e); hud.toast(t('recFail')); return null; } finally { recBusy = false; if (dirty) layout(); } }
async function stopRec() { if (clip.state !== 'recording' || recBusy) return; const c = cur; hud.toast(t('making'), 1e5); const r = await endRec(); if (r) hud.toast(''); if (r?.file && cur === c && c) sheets.preview({ file: r.file, hasAudio: r.hasAudio, link: c.link, linkText: c.linkText }); }
$('bRec').onclick = async () => {
  if (recBusy) return; if (clip.state === 'recording') return stopRec(); if (clip.supported === false) { hud.toast(t('noRec')); return; }
  recBusy = true; try { await clip.start(); if (cur) recUi(true); else clip.cancel(); } catch (e) { console.info('clip', e); hud.toast(t(e?.code === 'unsupported' ? 'noRec' : 'recFail')); } recBusy = false;
};
$('bPhoto').onclick = async () => { const c = cur; if (recBusy || !c) return; $('blink').classList.remove('go'); void $('blink').offsetWidth; $('blink').classList.add('go'); try { const file = await clip.photo(); if (cur === c && clip.state === 'idle') sheets.preview({ file, link: c.link, linkText: c.linkText }); else if (cur === c) hud.toast(t('done')); } catch (e) { console.info('photo', e); hud.toast(t('photoFail')); } };
bus.on('clip:state', d => { const lit = $('bRec').classList.contains('on'); if (lit !== (d.state === 'recording' && !!cur)) recUi(!lit);          // also when a magic started the clip itself: recording is always visible
  if (d.state === 'recording' && cur) { const s = d.seconds | 0; $('recTime').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; if (d.full) stopRec(); } });

/* ───────── fingers ───────── */
const fingers = new Map();
function bindStage(n) {
  const at = e => { const v = scene.view, r = n.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * v[0], (1 - (e.clientY - r.top) / r.height) * v[1]]; };
  const tell = (type, p, e) => { const c = cur; if (c?.inst?.pointer) safe(c.id + '.pointer', () => c.inst.pointer(type, p, e)); };
  n.addEventListener('pointerdown', e => { safe('audio.unlock', () => { if (soundOn) audio.unlock(); }); const p = at(e); fingers.set(e.pointerId, p); try { n.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } tell('down', p, e); });
  n.addEventListener('pointermove', e => { const o = fingers.get(e.pointerId); if (!o) return; const p = at(e), many = fingers.size; fingers.set(e.pointerId, p); if (cur && (!cur.inst?.pointer || many > 1)) safe('world.drag', () => world.drag((p[0] - o[0]) / many, (p[1] - o[1]) / many)); tell('move', p, e); });
  for (const k of ['pointerup', 'pointercancel']) n.addEventListener(k, e => { if (!fingers.delete(e.pointerId)) return; tell('up', at(e), e); });
  n.addEventListener('contextmenu', e => e.preventDefault());
}

/* ───────── frame loop ───────── */
let sec = 0, lostAt = 0, t00 = performance.now();
function loop(ts) {
  requestAnimationFrame(loop); const ms = ts - last; if (document.hidden || ms < 10) return; last = ts; const dt = Math.min(.1, Math.max(.001, ms / 1000)); now = (ts - t00) / 1000;
  const c = cur, s = scene.source, e = s && s.el; let ready = !!e;
  if (e && 'videoWidth' in e) { ready = e.readyState >= 2 && e.videoWidth > 0; if (ready) { s.w = e.videoWidth; s.h = e.videoHeight; } }
  const mask = seg ? safe('seg.latest', () => seg.latest(), null) : null, a = [ready ? e : null, ready ? s.w : 0, ready ? s.h : 0, cv.width, cv.height, !!s?.mirror, dt, mask];
  frame = safe('world.update', () => world.update(...a), null) || frame || spare.update(...a);
  if (c) {
    if (seg && ready) { safe('seg.tick', () => seg.tick(e, frame)); if (mask) scene.occlude.seg = mask; }
    if (c.needs.body && ready) safe('body.tick', () => body.tick(e, frame, ts));
    if (c.inst) {
      const guard = (n, f) => { try { f(); c.fails = Math.max(0, c.fails - .5); } catch (x) { report(c.id + '.' + n, x); if (++c.fails > 90) { hud.toast(t('broke')); leave(); } } };
      if (DEMO && c.inst.demo) guard('demo', () => c.inst.demo(now - (c.t0 ??= now), dt)); if (cur === c && c.inst.update) guard('update', () => c.inst.update(dt, now));
    }
  } else { ambience(dt); }
  safe('scene.render', () => scene.render(frame, dt, now)); safe('clip.frame', () => clip.frame());
  if (phase !== 'play') safe('clock', () => clock.draw(dt));
  if ((sec += dt) > .25) { sec = 0; countdown(); $('now').classList.toggle('above', !clock.up); if (dirty && clip.state === 'idle') layout(true); }
  if (scene.lost) { if (!lostAt) { lostAt = ts; if (clip.state === 'recording') stopRec(); hud.toast(t('lost')); } else if (ts - lostAt > 8000) { lostAt = ts + 1e7; sheets.ask({ title: t('lostLong'), yes: t('reload'), no: t('close') }).then(y => y && location.reload()); } } else lostAt = 0;
  dv.frames++; sample(ms, dt);
}
const spare = stand.world();

/* ───────── phone events ───────── */
let lock = null; async function wake() { try { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* not supported */ } }
let micOff = null;                       // the game whose microphone the phone took away in the background
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (cur && mic.on) { micOff = cur; mic.stop(); } if (clip.state === 'recording') stopRec(); safe('audio', () => { if (audio.context?.state === 'running') quietly('audio', audio.context.suspend()); }); if (cur?.cam) safe('camera', () => camera.setActive(false)); }
  else { last = performance.now(); if (begun || cur) wake(); safe('audio', () => { if (audio.context && audio.context.state !== 'running') quietly('audio', audio.context.resume()); });
    const c = cur; if (c?.cam && !safe('camera', () => camera.setActive(true), false)) quietly('camera', camera.start(c.needs.camera).then(v => { if (cur === c) scene.source = { el: v.el, w: 0, h: 0, mirror: v.mirror }; }));
    if (micOff && c && c === micOff) quietly('mic', mic.start()); micOff = null; }
});
function camEnded() { if (cur?.cam && !document.hidden) { cur.cam = null; cur.granted.camera = false; scene.source = null; hud.toast(t('cam_ended')); } }
addEventListener('error', e => { if (e.error) report('page', e.error); }); addEventListener('unhandledrejection', e => { const r = e.reason; if (r?.superseded || r?.name === 'AbortError') return; report('promise', r); });

/* ───────── links ───────── */
const GIFT = { [LINK.SKY]: 'obloha', [LINK.FIREWORKS]: 'ohnostroj', [LINK.MOTION]: 'pozdrav', [LINK.SEED]: 'sosovica', [LINK.SOW]: 'siatie', [LINK.RING]: 'kruh' };
function fromHash() { // hostile input: link.read checks it, we only map the type to a magic
  if (location.hash.length < 3) return false; const g = safe('link.read', () => link.read(location.hash), null);
  try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* framed */ }
  const id = g && GIFT[g.type]; if (!id || !(g.bytes instanceof Uint8Array)) { hud.toast(t('badLink'), 5000); return false; }
  begun = true; if (phase !== 'play') setPhase('gift'); openMagic(id, { payload: g.bytes, gift: true }); return true;
}
addEventListener('hashchange', () => { if (location.hash.length > 2) { if (cur) leave(true); fromHash(); } });

/* ───────── offline ───────── */
document.getElementById('toAscii').addEventListener('click', e => { e.preventDefault(); location.href = '../?lang=' + document.documentElement.lang; });
const canSW = !DEV && 'serviceWorker' in navigator && self === top && isSecureContext;
if (canSW) navigator.serviceWorker.register(asset('sw.js')).then(r => r.update()).catch(() => {});

/* ───────── start ───────── */
async function boot() {
  for (const n of document.querySelectorAll('[data-i]')) n.prepend(icon(n.dataset.i));
  const gift = location.hash.length > 2; setPhase(gift ? 'gift' : 'start'); setTierSilently();
  const N = ['scene', 'genome', 'world', 'camera', 'body', 'audio', 'mic', 'clip', 'share', 'link', 'perception/seg'], first = load('./core/scene.js'), rest = Promise.all(N.slice(1).map(n => load(`./core/${n}.js`)));
  scene = stand.scene(document.createElement('canvas')); clip = stand.clip({ canvas: cv }); texts(); layout(true);      // buttons answer before the light arrives
  const mS = await first; let made = null; const make = (name, fn, alt) => { if (!fn) return alt(); try { return fn() || alt(); } catch (e) { report(name, e); return alt(); } };
  if (mS?.createScene) try { made = mS.createScene(cv, { tier }); } catch (e) { console.warn('scene:', e.message); if (!/webgl/i.test(e.message)) report('scene', e); }
  if (!made) { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; made = stand.scene(cv, { tier: Math.min(1, tier) }); }
  scene = made; safe('scene.calm', () => { scene.calm = calm; }); bindStage(cv); base = safe('base', () => structuredClone({ look: scene.look, sky: scene.sky, occlude: { seg: null, person: null, roof: null } }), null); clip = stand.clip({ canvas: cv }); layout(true); last = performance.now(); requestAnimationFrame(loop);
  const [mG, mW, mC, mB, mA, mM, mK, mH, mL, mP] = await rest;
  if (mG?.fresh) genome = mG; if (mH?.shareFile) share = mH; if (mL?.read) link = mL; segMod = mP;
  world = make('world', mW?.createWorld && (() => mW.createWorld()), stand.world); camera = make('camera', mC?.createCamera && (() => mC.createCamera()), stand.camera); camera.onended = camEnded;
  body = make('body', mB?.createBody && (() => mB.createBody()), stand.body); audio = make('audio', mA?.createAudio && (() => mA.createAudio()), stand.audio); mic = make('mic', mM?.createMic && (() => mM.createMic(audio)), stand.mic);
  clip = make('clip', mK?.createClip && (() => mK.createClip({ canvas: cv, audio })), () => stand.clip({ canvas: cv }));
  coresReady = true; coresOk(); bus.emit('quiet', { on: calm }); safe('audio.setMuted', () => audio.setMuted(!soundOn)); if (begun && soundOn) safe('audio.unlock', () => audio.unlock());
  const play = Q.get('play');
  if (gift) { if (!fromHash()) { begun = false; setPhase('start'); texts(); } }
  else if (play && VALID(play)) { if (DEV) { begun = true; openMagic(play, { auto: true }); } else { home(); openMagic(play); } }
}
function setTierSilently() { if (tier > 2 || tier < 0) tier = 1; }
boot().catch(e => report('boot', e));
