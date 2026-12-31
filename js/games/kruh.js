// kruh.js — "Kruh svetla": phones under chins, the light runs from face to face. Tap while it is with you; two mistakes and you go dark.
// Nothing connects the phones: order and speed are a pure function of (code, players, half minute), every phone follows its own clock.
// The same ring also works on one phone handed round, and alone against five virtual candles.
import { LINK, hash32, rng } from '../contract.js';

const TAU = Math.PI * 2, SLOT = 30, PLAY = 25, FAST = .46;      // FAST: the shortest stay of the light, 2.2 Hz for the whole group
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TONES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

/** The run of the light: [{t, d, s}] = when it arrives, how long it stays, at which seat. Same input, same run on every phone. */
export function course(code, n, slot, len = PLAY, slow = 1.7, fast = FAST) {
  const R = rng(hash32(code + '|' + n + '|' + slot)), out = []; let t = 1.2, at = R() * n | 0, dir = R() < .5 ? 1 : -1;
  while (t < len) {
    const d = mix(slow, fast, ss(0, len, t)) * (1 + .16 * R()); if (t + d > len + .4) break; const stay = n < 3 && R() < .3; out.push({ t, d: stay ? d * 1.7 : d, s: at }); t += stay ? d * 1.7 : d;
    const r = R(); if (n > 2 && r < .16) dir = -dir; at = (at + dir * (n > 3 && r > .88 && t > 8 ? 2 : 1) + 2 * n) % n;
  }
  return out;
}
const lin = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(',')})`;
const path = (g, f) => { g.beginPath(); f(g); };
/** Beeswax candle, y down, 0 = top of the wax. fire 0..2, smoke = seconds since it went out (or -1). */
function candle(g, h, fire, t, smoke, lit) {
  const w = .021;
  g.fillStyle = lin(g, -w, 0, w, 0, '#7d4a1f', '#e2a551', '#f5cf85', '#c98838', '#5f3414'); path(g, q => { q.moveTo(-w, 0); q.lineTo(-w * 1.04, h); q.ellipse(0, h, w * 1.04, w * .34, 0, Math.PI, 0, true); q.lineTo(w, 0); q.closePath(); }); g.fill();
  g.fillStyle = lin(g, 0, 0, 0, h, `rgba(255,214,130,${.75 * lit})`, 'rgba(120,50,14,.12)', 'rgba(20,8,4,.6)'); g.fill();
  g.fillStyle = lit > .1 ? '#ffe2a4' : '#8a5c2c'; path(g, q => q.ellipse(0, 0, w, w * .34, 0, 0, TAU)); g.fill();
  g.fillStyle = '#c98838'; path(g, q => q.ellipse(-w * .72, h * .2, w * .18, h * .2, 0, 0, TAU)); g.fill();                  // a drop that ran down
  g.strokeStyle = '#2a1408'; g.lineWidth = .0032; g.lineCap = 'round'; path(g, q => { q.moveTo(0, .001); q.quadraticCurveTo(.001, -.007, .003, -.012); }); g.stroke();
  if (fire > .02) {
    const s = .052 * Math.sqrt(fire), sway = (Math.sin(t * 5.3) + .6 * Math.sin(t * 8.9 + 1)) * .0022, wd = s * .27;
    g.fillStyle = lin(g, 0, -.004, 0, -s - .008, 'rgba(120,150,255,.55)', '#ffb145', '#ffe7a3', '#fff8e2', 'rgba(255,190,90,.75)'); path(g, q => { q.moveTo(0, -.004); q.bezierCurveTo(-wd * 1.25, -s * .22, -wd * .85, -s * .6, sway, -s - .008); q.bezierCurveTo(wd * .85, -s * .6, wd * 1.25, -s * .22, 0, -.004); }); g.fill();
  } else if (smoke >= 0 && smoke < 4) { g.strokeStyle = `rgba(214,206,196,${.35 * (1 - smoke / 4)})`; g.lineWidth = .003 + smoke * .0015; path(g, q => { q.moveTo(.003, -.014); for (let i = 1; i < 9; i++) { const y = i * .012 * Math.min(1, smoke * 1.5); q.lineTo(.003 + Math.sin(i * .8 - smoke * 3) * .0014 * i, -.014 - y); } }); g.stroke(); }
}

const strings = {
  sk: { title: 'Kruh svetla', verb: 'Ožiar', line: 'Svetlo beží od tváre k tvári. Ťukni, keď je pri tebe.', start: 'Do kruhu', how: 'Ako budete hrať?', honest: 'Telefóny nie sú spojené. Každý ide podľa svojich hodín.', many: 'Viac telefónov', one: 'Jeden koluje', solo: 'Len ja', phones: 'Telefóny: {n}', people: 'Ľudia: {n}', seat: 'Všetci rovnaký kód. Potom si ťukni na svoje miesto v kruhu.', code: 'Kód {c}', codeAsk: 'Trojciferný kód', badCode: 'Kód má tri číslice.', ready: 'Hotovo', wait: 'Telefón pod bradu', sync: 'Majú všetci rovnaké číslo? Ak nie, dolaďte sa.', earlier: '− 0,1 s', later: '+ 0,1 s', you: 'Ty', tap: 'Ťukni, keď je svetlo pri tebe', warn: 'Ešte jedna chyba a zhasneš', out: 'Tma. Svetlo beží ďalej.', give: 'Podaj ho hráčovi {n}', hold: 'Pod bradu a ťukni, keď vzplanie', got: 'Mám ho', early: 'Priskoro', winPass: 'Posledné svetlo: hráč {n}', win: 'Svietiš až do konca', dark: 'Tvoje svetlo: {s} s', winSolo: 'Posledné svetlo je tvoje', lineGroup: 'Kto ešte svieti, vyhráva. Ďalšie kolo je o chvíľu.', lineSolo: 'Zachytené svetlo: {n}×', invite: 'Kruh svetla, kód {c}. Nájdi si v ňom miesto.', again: 'Ďalšie kolo' },
  en: { title: 'Circle of light', verb: 'Glow', line: 'The light runs from face to face. Tap when it is with you.', start: 'Join the circle', how: 'How will you play?', honest: 'The phones are not connected. Each one follows its own clock.', many: 'Several phones', one: 'Pass one phone', solo: 'Just me', phones: 'Phones: {n}', people: 'People: {n}', seat: 'Everyone uses the same code. Then tap your own place in the circle.', code: 'Code {c}', codeAsk: 'Three-digit code', badCode: 'The code has three digits.', ready: 'Ready', wait: 'Phone under your chin', sync: 'Does everyone see the same number? If not, adjust.', earlier: '− 0.1 s', later: '+ 0.1 s', you: 'You', tap: 'Tap when the light is with you', warn: 'One more slip and you go dark', out: 'Dark. The light runs on.', give: 'Pass it to player {n}', hold: 'Under your chin. Tap when it flares', got: 'I have it', early: 'Too soon', winPass: 'Last light: player {n}', win: 'Still glowing at the end', dark: 'You glowed for {s} s', winSolo: 'The last light is yours', lineGroup: 'Whoever still glows wins. The next round is moments away.', lineSolo: 'Light caught: {n}×', invite: 'Circle of light, code {c}. Take your place.', again: 'Next round' },
  es: { title: 'Círculo de luz', verb: 'Brilla', line: 'La luz corre de cara en cara. Toca cuando esté contigo.', start: 'Entrar en el círculo', how: '¿Cómo vais a jugar?', honest: 'Los móviles no están conectados. Cada uno sigue su propio reloj.', many: 'Varios móviles', one: 'Un móvil para todos', solo: 'Solo yo', phones: 'Móviles: {n}', people: 'Personas: {n}', seat: 'Todos con el mismo código. Después, toca tu sitio en el círculo.', code: 'Código {c}', codeAsk: 'Código de tres cifras', badCode: 'El código tiene tres cifras.', ready: 'Listo', wait: 'El móvil bajo la barbilla', sync: '¿Veis todos el mismo número? Si no, ajustadlo.', earlier: '− 0,1 s', later: '+ 0,1 s', you: 'Tú', tap: 'Toca cuando la luz esté contigo', warn: 'Un fallo más y te apagas', out: 'A oscuras. La luz sigue corriendo.', give: 'Pásalo al jugador {n}', hold: 'Bajo la barbilla. Toca cuando se avive', got: 'Lo tengo', early: 'Demasiado pronto', winPass: 'Última luz: jugador {n}', win: 'Brillas hasta el final', dark: 'Has brillado {s} s', winSolo: 'La última luz es tuya', lineGroup: 'Gana quien siga brillando. La próxima ronda empieza enseguida.', lineSolo: 'Luz atrapada: {n}×', invite: 'Círculo de luz, código {c}. Busca tu sitio.', again: 'Otra ronda' },
  uk: { title: 'Коло світла', verb: 'Сяйте', line: 'Світло біжить від обличчя до обличчя. Торкніться, коли воно у вас.', start: 'До кола', how: 'Як будете грати?', honest: 'Телефони не з’єднані. Кожен іде за своїм годинником.', many: 'Кілька телефонів', one: 'Один на всіх', solo: 'Лише я', phones: 'Телефони: {n}', people: 'Люди: {n}', seat: 'Код у всіх однаковий. Потім торкніться свого місця в колі.', code: 'Код {c}', codeAsk: 'Код із трьох цифр', badCode: 'Код має три цифри.', ready: 'Готово', wait: 'Телефон під підборіддя', sync: 'Чи в усіх однакове число? Якщо ні, підлаштуйтеся.', earlier: '− 0,1 с', later: '+ 0,1 с', you: 'Ви', tap: 'Торкніться, коли світло у вас', warn: 'Ще одна помилка — і світло згасне', out: 'Світло побігло далі.', give: 'Передайте гравцеві {n}', hold: 'Під підборіддя. Торкніться, коли спалахне', got: 'Тримаю', early: 'Зарано', winPass: 'Останнє світло: гравець {n}', win: 'Ви сяєте до кінця', dark: 'Ви сяяли {s} с', winSolo: 'Останнє світло — ваше', lineGroup: 'Хто ще сяє, той виграє. Наступний раунд за мить.', lineSolo: 'Спіймане світло: {n}×', invite: 'Коло світла, код {c}. Займіть своє місце.', again: 'Ще раунд' },
};

export default {
  id: 'kruh', needs: { camera: null, motion: false, mic: false, body: null, seg: false }, strings,
  icon(g, s, t) {
    g.save(); g.scale(s, s); const n = 7, p = (t * .8) % n;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.PI / 2, d = Math.min(Math.abs(p - i), n - Math.abs(p - i)), k = Math.max(0, 1 - d), x = .5 + .35 * Math.cos(a), y = .5 + .33 * Math.sin(a);
      if (k > .02) { const q = g.createRadialGradient(x, y - .03, 0, x, y - .03, .24); q.addColorStop(0, `rgba(255,200,110,${.6 * k})`); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(x - .25, y - .28, .5, .5); }
      g.save(); g.translate(x, y); g.scale(1.75, 1.75); candle(g, .045, .35 + 1.3 * k, t + i, -1, .3 + .7 * k); g.restore(); }
    g.restore();
  },

  mount(ctx) {
    const { ui, scene, audio, t } = ctx, pts = new Float32Array(8 * 260); let pn = 0;
    let mode = 'menu', n = 5, me = 0, code = 100 + (rng(ctx.seed)() * 900 | 0), off = 0, L = .25, goal = .25, T = 0, seats = [], light = null, text = '', small = '', lastSec = -1, seatPick = false, joined = false, demoOn = false;
    try { off = clamp(+localStorage.getItem('xii.kruh.off') || 0, -3000, 3000); } catch (e) { /* private mode */ }
    let run = null;                                             // the round: {kind, steps, i, hits, miss, tapped:Set, slot, …}
    scene.sky.stars = -1; scene.look.vignette = 0;
    if (ctx.payload) { const r = new ctx.link.Reader(ctx.payload), v = r.u8(), c = r.u16(), m = r.u8(); if (r.ok && v === 1 && !r.left && c >= 100 && c <= 999 && m >= 2 && m <= 12) { code = c; n = m; joined = true; } }
    const clock = () => (Date.now() + off) / 1000, buzz = ms => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch (e) { /* no */ } };
    const tone = (i, gain = .5) => audio.chime(293.66 * 2 ** (TONES[i % 12] / 12), { gain });
    const fresh = k => { seats = Array.from({ length: k }, () => ({ on: true, dim: 0, out: -9, fire: 1 })); };

    /* ── screens before the round ── */
    function menu() { mode = 'menu'; run = null; light = null; fresh(6); me = 0; goal = .3; text = ''; small = ''; ui.score(null); ui.meter(null); ui.say(t('how'), { ms: 1e7 }); ui.hint(null); ui.actions([{ id: 'many', label: t('many'), primary: true, on: () => setup('group') }, { id: 'one', label: t('one'), on: () => setup('pass') }, { id: 'solo', label: t('solo'), on: solo }]); }
    function setup(kind) {
      mode = 'setup'; seatPick = kind === 'group'; ui.say(''); fresh(n); if (me >= n) me = 0; goal = .3; text = String(n); small = ''; light = null;
      ui.score(t(kind === 'group' ? 'phones' : 'people', { n })); ui.hint(kind === 'group' ? t('seat') : null);
      const more = d => { n = clamp(n + d, 2, 12); setup(kind); }, a = [{ id: 'less', label: '−', on: () => more(-1) }, { id: 'more', label: '+', on: () => more(1) }];
      if (kind === 'group') a.push({ id: 'code', label: t('code', { c: code }), on: askCode }); a.push({ id: 'go', label: t('ready'), primary: true, on: () => (kind === 'group' ? waitRound() : pass()) }); ui.actions(a);
    }
    async function askCode() { const r = await ui.compose({ placeholder: t('codeAsk'), max: 3, value: String(code) }); if (!r) return; if (/^[1-9]\d\d$/.test(r.text)) { code = +r.text; } else ui.toast(t('badCode')); if (mode === 'setup') setup('group'); }
    function waitRound() {
      mode = 'wait'; seatPick = false; fresh(n); light = null; run = null; ui.score(t('code', { c: code })); ui.hint(t('sync') + ' ' + t('honest')); small = t('wait');
      const nudge = d => { off = clamp(off + d, -3000, 3000); try { localStorage.setItem('xii.kruh.off', off); } catch (e) { /* private mode */ } };
      ui.actions([{ id: 'minus', label: t('earlier'), on: () => nudge(-100) }, { id: 'plus', label: t('later'), on: () => nudge(100) }]);
    }

    /* ── one ring, several phones: everything from the clock ── */
    function group(slot) { mode = 'play'; small = ''; text = ''; run = { kind: 'group', slot, steps: course(code, n, slot, PLAY, ctx.calm ? 2 : 1.7, FAST), hits: 0, miss: 0, done: new Set(), t: 0, said: -9 }; ui.actions([]); ui.hint(t('tap')); buzz(30); }
    /* ── alone: five candles that get tired one after another ── */
    function solo() {
      mode = 'play'; n = 6; me = 0; fresh(6); text = ''; small = ''; ui.say(''); ui.actions([]); ui.hint(t('tap')); ui.score(null); const R = rng(ctx.freshSeed()), order = [1, 2, 3, 4, 5].map(i => [R(), i]).sort((a, b) => a[0] - b[0]);
      run = { kind: 'solo', steps: [{ t: 1.4, d: 1.5, s: 1 + (R() * 5 | 0) }], hits: 0, miss: 0, done: new Set(), t: 0, said: -9, R, dir: R() < .5 ? 1 : -1, tired: {} }; order.forEach(([, i], k) => { run.tired[i] = 9 + k * 6.2 + R() * 2; });
    }
    function more(r) { // the next stop of the light in the solo round
      const a = r.steps[r.steps.length - 1], t1 = a.t + a.d; if (r.R() < .16) r.dir = -r.dir; let s = a.s; const alive = seats.filter(q => q.on).length; if (alive < 1) return; do { s = (s + r.dir + n) % n; } while (!seats[s].on); if (alive > 3 && r.R() > .9) do { s = (s + r.dir + n) % n; } while (!seats[s].on);
      r.steps.push({ t: t1, d: mix(1.45, ctx.calm ? .72 : .5, ss(0, 36, t1)) * (1 + .15 * r.R()) * (alive < 3 ? 1.15 : 1), s });
    }
    /* ── one phone handed round ── */
    function pass() { mode = 'play'; fresh(n); ui.hint(null); ui.score(null); run = { kind: 'pass', who: 0, turn: 0, st: 'give', t: 0, R: rng(ctx.freshSeed()), hits: 0 }; give(0); }
    function give(who) { const r = run; r.who = who; me = who; r.st = 'give'; r.t = 0; goal = .22; light = { from: who, to: who, k: 1 }; text = String(who + 1); small = t('give', { n: who + 1 }); ui.hint(t('hold')); ui.actions([{ id: 'got', label: t('got'), primary: true, on: got }]); }
    function got() { const r = run; if (!r || r.st !== 'give') return; r.st = 'hold'; r.t = 0; r.wait = 1.3 + 2.8 * r.R(); r.win = Math.max(ctx.calm ? .55 : .38, 1.05 - .055 * r.turn); r.turn++; small = ''; ui.actions([]); ui.hint(null); }
    function passEnd(ok, why) { const r = run; r.st = ok ? 'ok' : 'gone'; r.t = 0; if (ok) { r.hits++; tone(r.who, .6); buzz(20); } else { const q = seats[r.who]; q.on = false; q.out = T; goal = 0; audio.music.note(50, { voice: 'pad', dur: 1, gain: .6, snap: false }); buzz(120); small = why || ''; } }

    function mistake() { const r = run, q = seats[me]; r.miss++; r.said = r.t; audio.music.note(52, { voice: 'pad', dur: .7, gain: .6, snap: false }); buzz(90); if (r.miss > 1) { q.on = false; q.out = T; r.out = r.t; small = ''; ui.hint(t('out')); } else { q.dim = 1; ui.hint(t('warn')); } }
    function press() {
      const r = run; if (mode !== 'play' || !r) return;
      if (r.kind === 'pass') { if (r.st === 'give') got(); else if (r.st === 'hold' && r.t > .35) passEnd(false, t('early')); else if (r.st === 'flare') passEnd(true); return; }
      if (!seats[me].on || r.over) return; if (r.t - (r.last ?? -9) < .3) return; r.last = r.t;
      const i = r.steps.findIndex(q => q.s === me && r.t > q.t - .16 && r.t < q.t + q.d + .14); if (i >= 0) { if (!r.done.has(i)) { r.done.add(i); r.hits++; r.ok = r.t; tone(r.hits, .6); buzz(18); } return; } mistake();
    }

    /* ── time ── */
    function update(dt) {
      T += dt; dt = Math.min(dt, .1); const now = clock();
      if (mode === 'wait') { const into = now % SLOT, left = SLOT - into; const s = Math.ceil(left); text = String(s); goal = .16 + .34 * Math.exp(-(into % 1) * 3); if (s !== lastSec) { lastSec = s; if (s < 6) audio.tick(); } if (left < .08 || into < .3) group(Math.floor((now + .1) / SLOT)); }
      if (mode === 'play' && run.kind === 'pass') stepPass(dt); else if (mode === 'play') stepRing(dt, now);
      if (mode === 'menu') { const p = T * .7, a = Math.floor(p); light = { from: a % 6, to: (a + 1) % 6, k: ss(.45, 1, p - a) }; }
      const rate = ctx.calm ? 4 : goal > L ? 13 : 6; L += (goal - L) * (1 - Math.exp(-dt * rate)); draw();
    }
    function stepRing(dt, now) {
      const r = run; r.t = r.kind === 'group' ? now - r.slot * SLOT : r.t + dt; if (r.kind === 'solo') while (!r.over && r.steps[r.steps.length - 1].t < r.t + .1) more(r);
      let i = r.steps.length - 1; while (i > 0 && r.steps[i].t > r.t) i--; const c = r.steps[i], nx = r.steps[i + 1];
      for (let j = Math.max(0, i - 3); j < r.steps.length; j++) { const q = r.steps[j]; if (q.t + q.d + .14 > r.t) break; if (q.s === me && !r.done.has(j)) { r.done.add(j); if (seats[me].on && !r.over) mistake(); } }
      if (r.i !== i && r.t >= c.t) { // the light arrives
        r.i = i; if (c.s === me && seats[me].on) { audio.chime(440, { gain: .22 }); }
        if (r.kind === 'solo' && c.s !== me && r.t > r.tired[c.s] && seats[c.s].on) { seats[c.s].on = false; seats[c.s].out = T + .3; c.d = Math.min(c.d, .7); audio.whoosh({ sec: .5, gain: .25 }); } else if (c.s !== me && seats[me].on) tone(c.s, .07);
      }
      light = r.t < c.t ? null : { from: c.s, to: nx ? nx.s : c.s, k: nx ? ss(.62, 1, (r.t - c.t) / c.d) : 0 };
      const with_ = c.s === me && r.t >= c.t && r.t < c.t + c.d; goal = !seats[me].on ? 0 : with_ ? 1 : seats[me].dim ? .13 : .24; if (r.said != null && r.t - r.said > 1.8 && r.t - r.said < 2 && seats[me].on) ui.hint(null); if (r.t > 6 && !r.quiet) { r.quiet = 1; if (!r.miss) ui.hint(null); }
      text = seats[me].on ? String(r.hits) : ''; const alone = r.kind === 'solo' && seats.filter(q => q.on).length === 1 && seats[me].on;
      ui.meter(r.kind === 'group' ? clamp(1 - r.t / PLAY, 0, 1) : null);
      if (!r.over && (r.kind === 'group' ? r.t > PLAY : !seats[me].on || alone || r.t > 43)) { r.over = r.t; light = null; if (seats[me].on) for (let k = 0; k < 4; k++) audio.chime(293.66 * 2 ** ([0, 4, 7, 12][k] / 12), { gain: .5, delay: k * .13 }); }
      if (r.over) { goal = seats[me].on ? .8 : 0; light = null; if (r.t - r.over > 1.8) finish(); }
    }
    function stepPass(dt) {
      const r = run; r.t += dt; const m = r.st;
      if (m === 'hold') { goal = .24 + .05 * Math.sin(r.t * 2.4); if (r.t > r.wait) { r.st = 'flare'; r.t = 0; audio.chime(587, { gain: .5 }); buzz(35); } }
      else if (m === 'flare') { goal = 1; if (r.t > r.win) passEnd(false); }
      else if (m === 'ok') { goal = .6; } else if (m === 'gone') goal = 0;
      if ((m === 'ok' && r.t > .7) || (m === 'gone' && r.t > 1.4)) { const alive = seats.filter(q => q.on).length; if (alive < 2) { mode = 'end'; me = seats.findIndex(q => q.on); goal = .85; text = String(me + 1); small = ''; setTimeout(() => { if (run === r) finish(); }, 1500); return; } let w = r.who; do { w = (w + 1) % n; } while (!seats[w].on); light = { from: r.who, to: w, k: 1 }; give(w); }
    }
    function finish() {
      const r = run; mode = 'end'; ui.meter(null); ui.hint(null); ui.score(null); const on = seats[me]?.on, w = new ctx.link.Writer(); const c = code, k = r.kind === 'solo' ? 5 : n; w.u8(1).u16(c).u8(k); let link; try { link = ctx.link.make(LINK.RING, w.done()); } catch (e) { /* no link */ }
      ctx.reward({ score: r.hits }); const s = Math.round(r.out || r.over || 0);
      ui.result({ title: r.kind === 'pass' ? t('winPass', { n: me + 1 }) : on ? t(r.kind === 'solo' ? 'winSolo' : 'win') : t('dark', { s }), line: r.kind === 'group' ? t('lineGroup') : t('lineSolo', { n: r.hits }), link, linkText: t('invite', { c }), againText: t('again'),
        again() { run = null; if (r.kind === 'group') waitRound(); else if (r.kind === 'pass') pass(); else solo(); }, extra: [{ id: 'menu', label: t('how'), on: menu }] });
    }

    /* ── picture ── */
    let cx = .5, cy = 1.2, rad = .34, u = 1;
    const place = i => { const a = -Math.PI / 2 - (i - (seatPick || run?.kind === 'pass' ? 0 : me)) / n0() * TAU; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]; }, n0 = () => seats.length || 1;
    const dot = (x, y, s, c, a, gl) => { if (pn >= 260) return; const i = pn++ * 8; pts[i] = x; pts[i + 1] = y; pts[i + 2] = s; pts[i + 3] = c[0]; pts[i + 4] = c[1]; pts[i + 5] = c[2]; pts[i + 6] = a; pts[i + 7] = gl; };
    function draw() {
      const v = scene.view, tall = v[1] > v[0], B = scene.back, F = scene.front, b = B.g, g = F.g, k = B.k; u = tall ? 1 : .82; cx = v[0] / 2; cy = tall ? v[1] * .6 : .54; rad = .335 * u; pn = 0;
      B.clear(); const [px, py] = B.xy([cx, cy]), q = b.createRadialGradient(px, py, 0, px, py, Math.hypot(v[0], v[1]) * .62 * k), l = L * (1 + .02 * Math.sin(T * 6.1) + .015 * Math.sin(T * 9.7)), e = clamp(l, 0, 1);
      q.addColorStop(0, rgb([9, 7, 10], [255, 238, 200], e)); q.addColorStop(.35, rgb([10, 7, 10], [255, 208, 132], e ** 1.08)); q.addColorStop(.75, rgb([9, 7, 12], [240, 140, 58], e ** 1.25)); q.addColorStop(1, rgb([6, 6, 12], [176, 74, 28], e ** 1.4)); b.fillStyle = q; b.fillRect(0, 0, B.W, B.H); B.touch();
      F.clear(); g.globalAlpha = 1; const N = n0(), size = clamp(8 / N, .8, 1.15) * u, p = light && place(light.from);
      // the ring itself: a faint line of light, brighter near the runner
      g.strokeStyle = e > .55 ? 'rgba(120,50,14,.28)' : 'rgba(255,196,120,.20)'; g.lineWidth = .003 * k; path(g, z => z.arc(px, py, rad * k, 0, TAU)); g.stroke();
      if (light) { let a0 = Math.atan2(p[1] - cy, p[0] - cx), p1 = place(light.to), a1 = Math.atan2(p1[1] - cy, p1[0] - cx), d = a1 - a0; d -= TAU * Math.round(d / TAU); if (light.k > .01) for (let i = 0; i < 26; i++) { const s = light.k - i * .02; if (s < 0) break; const a = a0 + d * s; dot(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad + .055 * u, .016 * (1 - i / 28), [1, .72, .32], .9 * (1 - i / 26) ** 1.6, i ? .3 : .7); } }
      for (let i = 0; i < N; i++) {
        const s = seats[i], c = place(i), here = light ? (light.from === i ? 1 - light.k : 0) + (light.to === i && light.from !== i ? ss(.75, 1, light.k) : 0) : 0, mine = i === me && mode !== 'menu', z = size * (mine ? 1.45 : 1.05), want = s.on || T < s.out ? (s.dim ? .3 : .55) + 1.5 * here : 0; s.fire += (want - s.fire) * .22;
        const x = c[0] * F.k, y = F.H - c[1] * F.k; g.setTransform(F.k * z, 0, 0, F.k * z, x, y); if (e > .5) { g.globalAlpha = 1; } candle(g, .062, s.fire, T + i * 1.7, s.on ? -1 : T - s.out, clamp(s.fire, 0, 1)); g.setTransform(1, 0, 0, 1, 0, 0);
        if (s.fire > .03) dot(c[0], c[1] + .032 * z, .03 * z * Math.sqrt(s.fire), [1, .60, .24], .30 * s.fire * (1 - .5 * e), .7);
        if (mode === 'setup' || run?.kind === 'pass') label(g, String(i + 1), x, y + .094 * z * F.k, (mine ? .046 : .036) * F.k * u, mine ? '#fff4dc' : 'rgba(244,234,215,.72)');
      }
      const ink = e > .5 ? '#5a2408' : '#f4ead7'; if (text) label(g, text, px, py, (mode === 'play' && run?.kind !== 'pass' ? .17 : .24) * F.k * u, ink, true); if (small) { let f = .052 * F.k * u; g.font = `500 ${f}px ui-serif, "New York", Georgia, serif`; const w = g.measureText(small).width, m = v[0] * F.k * .9; if (w > m) f *= m / w; label(g, small, px, py + (rad + .235 * u) * -F.k, f, ink); }
      F.touch(); if (pn) ctx.fx.points(pts.subarray(0, pn * 8), pn, { space: 'view' });
    }
    function label(g, s, x, y, f, c, big) { g.font = `500 ${f}px ui-serif, "New York", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y + (big ? f * .04 : 0)); }

    if (joined) setup('group'); else menu();
    return {
      update,
      pointer(type, p) { if (type !== 'down') return; if (mode === 'setup' && seatPick) { let b = -1, d = .13; for (let i = 0; i < n; i++) { const q = place(i), z = Math.hypot(q[0] - p[0], q[1] - .03 - p[1]); if (z < d) { d = z; b = i; } } if (b >= 0) { me = b; tone(b, .4); buzz(10); } } else press(); },
      demo(time) { // practice round: patient, mostly right
        if (mode === 'menu' && time > 1.6 && !demoOn) { demoOn = true; solo(); } const r = run; if (mode !== 'play' || !r || r.kind !== 'solo') return; const i = r.steps.findIndex((q, j) => q.s === me && !r.done.has(j) && r.t > q.t + .22 && r.t < q.t + q.d); if (i >= 0) press();
      },
      dispose() { run = null; mode = 'off'; ui.actions([]); ui.hint(null); },
      get _state() { return { phase: mode === 'end' ? 'done' : mode, hits: run?.hits, miss: run?.miss, t: run?.t, on: seats.filter(q => q.on).length }; }, get _press() { return press; }, _setup: setup, _wait: waitRound, _pass: pass,
    };
  },
};
