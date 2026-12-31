// pozy.js — "Rok v 12 pózach": twelve quick poses, then the reveal which pose is which month of 2027. Pictures live in memory only.
import { YEAR, clipRect, cropOf } from '../contract.js';

const PAPER = '#f4ead7', GOLD = '#f2c14e', INK = '#070a14', TAU = Math.PI * 2;
const SERIF = 'ui-serif,"New York",Georgia,"Noto Serif",serif', SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif';
const FW = 264, FH = 330, FRAMES = 5;                         // one pose = a strip of 5 small frames (1.7 MB), 12 poses = 21 MB
const MONTHS = {
  sk: 'január február marec apríl máj jún júl august september október november december'.split(' '),
  en: 'January February March April May June July August September October November December'.split(' '),
  es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '),
  uk: 'січень лютий березень квітень травень червень липень серпень вересень жовтень листопад грудень'.split(' '),
};
// light of the month, from frost through July gold to ember and back
const HUE = [[120, 160, 230], [150, 150, 225], [130, 185, 170], [150, 195, 130], [190, 200, 110], [240, 200, 95], [250, 190, 80], [245, 160, 75], [232, 130, 70], [214, 104, 66], [150, 110, 130], [120, 145, 215]];
// word called out | the wish it turns into | wording for sitting (optional)
const W = {
  sk: ['TANCUJ|veľa tanca', 'SPI|tvrdý spánok', 'OBJÍM|dlhé objatia', 'BOHATSTVO|plné vrecká', 'PRVÝ BOZK|bozky bez príčiny', 'ZJEDZ MESIAC|chuť do života', 'SUPERHRDINA|kus odvahy', 'ŠÉF|dobrá práca', 'PST, TAJOMSTVO|sladké tajomstvo', 'VÍŤAZSTVO|malé víťazstvá', 'PRI MORI|slaný vzduch', 'BRRR, ZIMA|teplé ponožky', 'ROCKOVÁ HVIEZDA|hudba naplno', 'LENIVÁ MAČKA|lenivé popoludnia', 'PREKVAPENIE|milé prekvapenia', 'JOGA|pokojný dych', 'BABKINE KOLÁČE|koláče od babky', 'VYPNI MOBIL|ticho v telefóne', 'VESMÍR|noci plné hviezd', 'ZAĽÚBENOSŤ|motýle v bruchu', 'DIRIGENT|veci, čo ladia', 'PREMÝŠĽAJ|dobré nápady', 'SMIECH|smiech až do sĺz', 'VYSKOČ|ľahké nohy|RUKY HORE', 'NA JEDNEJ NOHE|rovnováha|DRŽ ROVNOVÁHU', 'TANGO|štipka vášne|RUŽA V ZUBOCH', 'DOVOLENKA|dlhé voľno', 'ĎAKUJEM|za čo ďakovať', 'ROBOT|veci, čo fungujú', 'PRVÁ KÁVA|káva, kým je teplá'],
  en: ['DANCE|plenty of dancing', 'SLEEP|deep sleep', 'HUG|long hugs', 'RICH|full pockets', 'FIRST KISS|kisses for no reason', 'EAT THE MOON|a big appetite for life', 'SUPERHERO|a bit of courage', 'THE BOSS|good work', 'SHH, A SECRET|a sweet secret', 'VICTORY|small victories', 'AT THE BEACH|salty air', 'BRRR, COLD|warm socks', 'ROCK STAR|music turned up', 'LAZY CAT|lazy afternoons', 'SURPRISE|kind surprises', 'YOGA|calm breathing', 'GRANDMA’S CAKE|cake from grandma', 'PHONE OFF|a silent phone', 'OUTER SPACE|nights full of stars', 'IN LOVE|butterflies', 'CONDUCTOR|things in tune', 'THINK|good ideas', 'LAUGH|laughing till it hurts', 'JUMP|light feet|HANDS UP', 'ON ONE LEG|balance|KEEP YOUR BALANCE', 'TANGO|a pinch of passion|ROSE IN YOUR TEETH', 'HOLIDAY|a long holiday', 'THANK YOU|reasons to be thankful', 'ROBOT|things that just work', 'FIRST COFFEE|coffee while it’s hot'],
  es: ['BAILA|mucho baile', 'DUERME|sueño profundo', 'ABRAZA|abrazos largos', 'RIQUEZA|bolsillos llenos', 'PRIMER BESO|besos porque sí', 'CÓMETE LA LUNA|ganas de todo', 'SUPERHÉROE|un poco de valor', 'QUIEN MANDA|buen trabajo', 'CHIS, UN SECRETO|un dulce secreto', 'VICTORIA|pequeñas victorias', 'EN LA PLAYA|aire salado', 'BRRR, QUÉ FRÍO|calcetines calentitos', 'ESTRELLA DE ROCK|música a tope', 'GATO PEREZOSO|siestas largas', 'SORPRESA|sorpresas bonitas', 'YOGA|respirar en calma', 'TARTA DE LA ABUELA|tarta de la abuela', 'APAGA EL MÓVIL|un móvil en silencio', 'EL ESPACIO|noches con estrellas', 'AMOR|mariposas en la tripa', 'DIRIGE LA ORQUESTA|todo afinado', 'PIENSA|buenas ideas', 'CARCAJADA|risas hasta llorar', 'SALTA|pies ligeros|MANOS ARRIBA', 'A LA PATA COJA|equilibrio|GUARDA EL EQUILIBRIO', 'TANGO|una pizca de pasión|ROSA ENTRE LOS DIENTES', 'VACACIONES|vacaciones largas', 'GRACIAS|mucho que agradecer', 'ROBOT|cosas que funcionan', 'PRIMER CAFÉ|café aún caliente'],
  uk: ['ТАНЕЦЬ|багато танців', 'СОН|міцний сон', 'ОБІЙМИ|довгі обійми', 'БАГАТСТВО|повні кишені', 'ПЕРШИЙ ПОЦІЛУНОК|поцілунки просто так', 'З’ЇСТИ МІСЯЦЬ|смак до життя', 'СУПЕРГЕРОЙ|трохи сміливості', 'НАЧАЛЬСТВО|добра робота', 'ТСС, ТАЄМНИЦЯ|солодка таємниця', 'УСПІХ|маленькі радощі', 'БІЛЯ МОРЯ|солоне повітря', 'БРРР, ХОЛОДНО|теплі шкарпетки', 'РОК-ЗІРКА|улюблена музика', 'ЛІНИВИЙ КІТ|ліниві вечори', 'СЮРПРИЗ|приємні сюрпризи', 'ЙОГА|спокійний подих', 'БАБУСИН ПИРІГ|пироги від бабусі', 'БЕЗ ТЕЛЕФОНУ|час без телефону', 'КОСМОС|зоряні ночі', 'ЗАКОХАНІСТЬ|метелики в животі', 'ДИРИГЕНТ|усе в лад', 'ДУМКА|добрі ідеї', 'СМІХ|сміх до сліз', 'СТРИБОК|легкі ноги|РУКИ, ЯК НА КОНЦЕРТІ', 'НА ОДНІЙ НОЗІ|рівновага|РІВНОВАГА', 'ТАНГО|дрібка пристрасті|ТРОЯНДА В ЗУБАХ', 'ВІДПУСТКА|довга відпустка', 'ДЯКУЮ|за що дякувати', 'РОБОТ|речі, що працюють', 'ПЕРША КАВА|кава, поки гаряча'],
};
// arms of the figure of light for the same thirty words: left upper, left fore, right upper, right fore, tilt of head, sway
const P = [[2.5, 3.2, 1.3, .3, .3, .5], [1, -2.75, 1, -2.75, .55, .1], [.9, -1.5, .9, -1.5, .25, .15], [1.9, 1.1, 1.9, 1.1, -.1, .2], [.9, -2.5, .9, -2.5, .35, .2], [1.6, 2.7, 1.6, 2.7, -.35, .1], [2.9, 3, .7, -.9, .1, .1], [.8, -.8, .8, -.8, 0, .05], [.3, .1, .9, -2.7, .2, .1], [2.6, 2.9, 2.6, 2.9, -.15, .3], [2, -2.6, 2, -2.6, .1, .2], [.7, -1.9, .7, -1.9, .1, .5], [1, -.5, 2.6, 3.3, .3, .4], [2.3, -2.6, .7, .2, .5, .1], [1.2, 2.7, 1.2, 2.7, -.2, .1], [1.57, 2.5, 1.57, 2.5, 0, .1], [1.2, -1.7, .4, .1, .2, .1], [.4, .2, 1.4, 1.6, -.3, .1], [2.2, 2.4, 2.2, 2.4, -.3, .5], [2.1, -2.3, 2.1, -2.3, .15, .3], [1.9, 2.6, 1.4, 2.2, .15, .6], [.5, -1.2, .9, -2.7, .35, .1], [.7, -1.1, .7, -1.1, -.35, .4], [2.8, 3, 2.8, 3, -.1, .5], [1.6, 1.5, 1.6, 1.7, .1, .5], [1.6, 1.4, 1, -1.2, .3, .3], [2.3, -2.4, 1.3, 2.6, .2, .2], [.6, -2.1, .6, -2.1, .4, .1], [1.57, 3.1, 1.57, 0, 0, .1], [.3, .1, 1, -2.4, .1, .1]];
const TONE = [['#f8d98a', '#e8703a'], ['#ffe9c2', '#f2c14e'], ['#d9e6ff', '#9cc4ff'], ['#ffd6c4', '#e0705a'], ['#f6efc9', '#a9bf6a']];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = x => 1 - (1 - clamp(x, 0, 1)) ** 3, mix = (a, b, x) => a + (b - a) * x, soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/** One line that never leaves `max` px. */
function text(g, s, x, y, size, max, { font = SERIF, weight = 500, color = PAPER, align = 'center', halo = 0 } = {}) {
  g.font = `${weight} ${size}px ${font}`; const w = g.measureText(s).width; if (w > max) { size *= max / w; g.font = `${weight} ${size}px ${font}`; }
  g.textAlign = align; g.textBaseline = 'alphabetic';
  g.fillStyle = color; if (halo) { g.save(); g.shadowColor = 'rgba(7,10,20,.85)'; for (const b of [.42, .1]) { g.shadowBlur = size * b * halo; g.fillText(s, x, y); } g.restore(); } else g.fillText(s, x, y);
  return size;
}
/** A person made of light; w × h px, ph = phase of the movement. Stands in when there is no camera. */
function figure(g, w, h, pose, ph, tone, sky = true) {
  const q = P[pose % P.length], [c0, c1] = TONE[tone % TONE.length], k = w, sw = Math.sin(ph) * q[5], cx = w / 2 + sw * k * .045, cy = h * .5;
  if (sky) {
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#0a1022'); b.addColorStop(1, '#2a2333'); g.globalAlpha = 1; g.fillStyle = b; g.fillRect(0, 0, w, h);
    const r = g.createRadialGradient(w / 2, h * .42, 0, w / 2, h * .42, w * .62); r.addColorStop(0, c1); r.addColorStop(1, 'rgba(10,16,34,0)'); g.globalAlpha = .34; g.fillStyle = r; g.fillRect(0, 0, w, h);
  }
  const arm = (s, a, b) => { const e = [cx + s * k * (.115 + .19 * Math.sin(a)), cy + k * (-.12 + .19 * Math.cos(a))]; return [[cx + s * k * .115, cy - k * .12], e, [e[0] + s * k * .175 * Math.sin(b), e[1] + k * .175 * Math.cos(b)]]; };
  const wob = Math.sin(ph) * q[5] * .5, hip = [cx - sw * k * .05, cy + k * .24], lines = [[arm(-1, q[0] + wob, q[1] + wob), .062], [arm(1, q[2] - wob, q[3] - wob), .062], [[[hip[0] - k * .05, hip[1]], [hip[0] - k * .09, cy + k * .75]], .088], [[[hip[0] + k * .05, hip[1]], [hip[0] + k * .09, cy + k * .75]], .088]];
  const hx = cx + Math.sin(q[4] + sw * .12) * k * .17, hy = cy - k * (.15 + .16 * Math.cos(q[4]));
  g.lineCap = g.lineJoin = 'round';
  const body = (grow, a, c) => {
    g.globalAlpha = a; g.strokeStyle = g.fillStyle = c;
    for (const [l, wd] of lines) { g.lineWidth = k * (wd + grow); g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
    g.lineWidth = k * (.09 + grow); g.beginPath(); g.moveTo(cx - k * .085, cy - k * .11); g.lineTo(cx + k * .085, cy - k * .11); g.lineTo(hip[0] + k * .05, hip[1]); g.lineTo(hip[0] - k * .05, hip[1]); g.closePath(); g.stroke(); g.fill();
    g.beginPath(); g.arc(hx, hy, k * (.088 + grow * .5), 0, TAU); g.fill();
  };
  const grad = g.createLinearGradient(0, cy - k * .45, 0, cy + k * .6); grad.addColorStop(0, '#fff6e2'); grad.addColorStop(.35, c0); grad.addColorStop(1, c1);
  body(.13, .1, c1); body(.06, .2, c1); body(0, 1, grad); g.globalAlpha = 1;
}

export default {
  id: 'pozy',
  needs: { camera: 'user', motion: false, mic: false, body: null, seg: false },
  strings: {
    sk: { title: 'Rok v 12 pózach', verb: 'Zapózuj', line: 'Ako na Nový rok, tak po celý rok. Dvanásť rýchlych póz a každá bude jeden mesiac.', slow: 'Pomalšie', fast: 'Rýchlejšie', sit: 'Posediačky', stand: 'Postojačky', ready: 'Zapózuj na každé slovo.', sitting: 'Všetko sa dá aj posediačky.', now: 'Teraz sa ukáže, ktorá póza je ktorý mesiac.', your: 'Tvoj {m} {y}', sub: 'dvanásť póz, dvanásť želaní', edit: 'Potiahnutím vymeníš mesiace. Ťuknutím obrázok odložíš alebo vrátiš.', done: 'Hotovo', mixit: 'Zamiešať', pick: 'Vybrať fotky', light: 'Figúrka zo svetla', nocam: 'Bez kamery: vyber až 12 fotiek, alebo nech zapózuje figúrka zo svetla.', load: 'Pripravujem fotky', bad: 'Tieto fotky sa nedajú otvoriť. Skús iné.', end: 'Tvoj rok {y}', endLine: 'Je to želanie, nie proroctvo. {m}: {w}.', skip: 'Ťukni a pôjde to rýchlejšie.' },
    en: { title: 'A year in 12 poses', verb: 'Pose', line: 'Start the year the way you want it to go. Twelve quick poses, each one becomes a month.', slow: 'Slower', fast: 'Faster', sit: 'Sitting down', stand: 'Standing up', ready: 'Strike a pose for every word.', sitting: 'Everything works sitting down too.', now: 'Now see which pose is which month.', your: 'Your {m} {y}', sub: 'twelve poses, twelve wishes', edit: 'Drag to swap months. Tap a picture to put it away or bring it back.', done: 'Done', mixit: 'Shuffle', pick: 'Choose photos', light: 'Figure of light', nocam: 'No camera: choose up to 12 photos, or let a figure of light pose for you.', load: 'Getting your photos ready', bad: 'These photos won’t open. Try others.', end: 'Your year {y}', endLine: 'A wish, not a prophecy. {m}: {w}.', skip: 'Tap to go faster.' },
    es: { title: 'Un año en 12 poses', verb: 'Posa', line: 'Empieza el año como quieres que siga. Doce poses rápidas y cada una será un mes.', slow: 'Más lento', fast: 'Más rápido', sit: 'En la silla', stand: 'De pie', ready: 'Haz una pose para cada palabra.', sitting: 'Todo se puede hacer sin levantarse.', now: 'Ahora verás qué pose es cada mes.', your: 'Tu {m} de {y}', sub: 'doce poses, doce deseos', edit: 'Arrastra para cambiar los meses. Toca una foto para quitarla o recuperarla.', done: 'Listo', mixit: 'Mezclar', pick: 'Elegir fotos', light: 'Figura de luz', nocam: 'Sin cámara: elige hasta 12 fotos o deja que pose una figura de luz.', load: 'Preparando las fotos', bad: 'Estas fotos no se pueden abrir. Prueba con otras.', end: 'Tu {y}', endLine: 'Es un deseo, no una profecía. {m}: {w}.', skip: 'Toca para ir más rápido.' },
    uk: { title: 'Рік у 12 позах', verb: 'Позуйте', line: 'Як зустрінеш рік, так його й проведеш. Дванадцять швидких поз, і кожна стане місяцем.', slow: 'Повільніше', fast: 'Швидше', sit: 'Сидячи', stand: 'Стоячи', ready: 'Покажіть позу до кожного слова.', sitting: 'Усе можна робити й сидячи.', now: 'А тепер побачимо, яка поза стане яким місяцем.', your: 'Ваш {m} {y}', sub: 'дванадцять поз, дванадцять побажань', edit: 'Перетягніть, щоб поміняти місяці. Торкніться фото, щоб прибрати або повернути його.', done: 'Готово', mixit: 'Перемішати', pick: 'Вибрати фото', light: 'Постать зі світла', nocam: 'Без камери: виберіть до 12 фото або нехай позує постать зі світла.', load: 'Готуємо фото', bad: 'Ці фото не відкриваються. Спробуйте інші.', end: 'Ваш рік {y}', endLine: 'Це побажання, а не пророцтво. {m}: {w}.', skip: 'Торкніться, щоб пришвидшити.' },
  },
  icon(g, s, t) { // a small calendar page; the figure changes its pose
    const n = Math.floor(t / 1.1), w = s * .62, h = s * .78, x = (s - w) / 2, y = s * .13; g.save();
    rr(g, x, y, w, h, s * .07); g.fillStyle = '#141d36'; g.fill(); g.save(); g.clip(); g.translate(x, y + s * .06); figure(g, w, h * .84, [0, 9, 12, 2, 18, 24][n % 6], t * 5, n, false); g.restore();
    g.fillStyle = GOLD; for (let i = 0; i < 4; i++) { g.globalAlpha = i === n % 4 ? 1 : .35; g.beginPath(); g.arc(x + w * (.2 + .2 * i), y + s * .035, s * .02, 0, TAU); g.fill(); }
    g.globalAlpha = .9; g.strokeStyle = PAPER; g.lineWidth = s * .022; rr(g, x, y, w, h, s * .07); g.stroke(); g.restore();
  },

  mount(ctx) {
    const { ui, scene, audio } = ctx, R = ctx.rng(ctx.seed), lang = W[ctx.lang] ? ctx.lang : 'en', months = MONTHS[lang], T = (k, v) => ctx.t(k, v);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const words = shuffle(W[lang].map((s, i) => { const [word, wish, seat] = s.split('|'); return { word, wish, seat, i }; })).slice(0, 12);
    const poses = [], cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    let st = 'wait', t = 0, idx = -1, slow = false, seat = false, shot = 0, dead = false, clock = 0, speed = 1, revealed = 0, months12 = null, drag = null, lit = 0, wave = -1, file = null, probe = null, outro = null, taught = false;
    const slots = Array.from({ length: 12 }, () => ({ pose: null, off: false, x: 0, y: 0, k: 0, seen: false }));      // slot = month
    const live = () => { const e = scene.source && scene.source.el; return !!(e && e.videoWidth && e.readyState >= 2); };
    const box = () => { const v = scene.view, c = clipRect(v), w = Math.min(.92, c.w * .92), h = w * FH / FW; return { x: (v[0] - w) / 2, y: c.y + c.h - h - c.w * .012, w, h }; };

    /* ───── pictures ───── */
    function strip() { const c = document.createElement('canvas'); c.width = FW * FRAMES; c.height = FH; return { c, g: c.getContext('2d'), n: 0, word: null }; }
    function lift(p, i) { // a dark party room: one gentle step of light, decided once per pose
      if (p.dim === undefined) { try { probe = probe || document.createElement('canvas').getContext('2d', { willReadFrequently: true }); probe.canvas.width = probe.canvas.height = 8; probe.drawImage(p.c, i * FW, 0, FW, FH, 0, 0, 8, 8); const d = probe.getImageData(0, 0, 8, 8).data; let s = 0; for (let k = 0; k < 256; k += 4) s += .3 * d[k] + .6 * d[k + 1] + .1 * d[k + 2]; p.dim = clamp((92 - s / 64) / 70, 0, .85); } catch (e) { p.dim = 0; } }
      if (p.dim > .05) { p.g.save(); p.g.globalCompositeOperation = 'screen'; p.g.globalAlpha = p.dim; p.g.drawImage(p.c, i * FW, 0, FW, FH, i * FW, 0, FW, FH); p.g.restore(); }
    }
    function grab(p) {
      const i = p.n, g = p.g, f = ctx.frame; if (i >= FRAMES) return;
      if (live() && f) {
        const e = scene.source.el, v = f.view, c = cropOf(f.fit, e.videoWidth, e.videoHeight), b = box();
        g.save(); g.beginPath(); g.rect(i * FW, 0, FW, FH); g.clip(); g.translate(i * FW, 0); if (f.mirror) { g.translate(FW, 0); g.scale(-1, 1); }
        try { g.drawImage(e, c.sx + b.x / v[0] * c.sw, c.sy + (1 - (b.y + b.h) / v[1]) * c.sh, b.w / v[0] * c.sw, b.h / v[1] * c.sh, 0, 0, FW, FH); } catch (x) { /* the next frame will do */ } g.restore(); lift(p, i);
      } else light(p, i);
      p.n++;
    }
    function light(p, i) { const g = p.g; g.save(); g.beginPath(); g.rect(i * FW, 0, FW, FH); g.clip(); g.translate(i * FW, 0); figure(g, FW, FH, p.word.i, i / FRAMES * TAU, p.word.i); g.restore(); }
    async function still(f) { // a photo from the gallery: five slightly different crops, so it breathes
      let im = null, url = null;
      try { im = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { url = URL.createObjectURL(f); im = await new Promise((ok, no) => { const q = new Image(); q.onload = () => ok(q); q.onerror = no; q.src = url; }).catch(() => null); }
      const w = im && (im.naturalWidth || im.width), h = im && (im.naturalHeight || im.height); let p = null;
      if (w > 8 && h > 8 && !dead) {
        p = strip(); const a = FW / FH, cw = Math.min(w, h * a), ch = cw / a, turn = R() * TAU;
        for (let i = 0; i < FRAMES; i++) { const z = .93 - .05 * Math.sin(i / FRAMES * Math.PI), dx = Math.cos(turn) * i * .006 * cw, dy = Math.sin(turn) * i * .006 * ch; p.g.drawImage(im, clamp((w - cw * z) / 2 + dx, 0, w - cw * z), clamp((h - ch * z) * .42 + dy, 0, h - ch * z), cw * z, ch * z, i * FW, 0, FW, FH); }
        p.n = FRAMES;
      }
      if (im && im.close) im.close(); if (url) URL.revokeObjectURL(url); return p;
    }
    function pickPhotos() { // must stay inside the tap
      if (file) file.remove(); file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.multiple = true; file.hidden = true;
      file.addEventListener('change', async () => {
        const list = [...file.files].filter(f => !f.type || f.type.startsWith('image/')).slice(0, 12); file.remove(); if (!list.length || st !== 'wait') return;
        st = 'load'; ui.actions([]); ui.hint(T('load')); let n = 0;
        for (const f of list) { const p = await still(f).catch(() => null); if (dead) { if (p) p.c.width = 0; return; } if (p) { p.word = words[poses.length]; poses.push(p); } ui.meter(++n / list.length); }
        ui.meter(null); if (!poses.length) { ui.toast(T('bad')); st = 'wait'; menu(); return; }
        while (poses.length < 12) { const p = strip(); p.word = words[poses.length]; for (let i = 0; i < FRAMES; i++) light(p, i); p.n = FRAMES; poses.push(p); }
        reveal();
      });
      document.body.append(file); file.click();
    }

    /* ───── course of the magic ───── */
    const pace = () => (slow ? 5.6 : 3);
    function toggles() { ui.actions([{ id: 'slow', label: T(slow ? 'fast' : 'slow'), on: () => { slow = !slow; toggles(); } }, { id: 'sit', label: T(seat ? 'stand' : 'sit'), on: () => { seat = !seat; toggles(); if (seat) ui.toast(T('sitting'), 2200); } }]); }
    function menu() { ui.hint(T('nocam')); ui.actions([{ id: 'pick', label: T('pick'), primary: true, on: pickPhotos }, { id: 'light', label: T('light'), on: begin }]); }
    function begin() { if (st !== 'wait') return; st = 'shoot'; idx = -1; t = 0; ui.hint(T('ready')); if (live()) toggles(); else { ui.actions([]); speed = 1.7; } }
    function next() {
      idx++; t = 0; shot = 0; if (idx === 1) ui.hint(null); if (idx >= 12) return reveal();
      const p = strip(); p.word = words[idx]; poses.push(p); audio.whoosh({ sec: .35, gain: .35 });
    }
    function reveal() {
      st = 'reveal'; t = -1.5; revealed = 0; speed = 1; ui.actions([]); ui.hint(null); ui.meter(null); ui.say(T('now'), { ms: 1500 });
      const order = shuffle(poses.map((_, i) => i)); slots.forEach((s, m) => { s.pose = poses[order[m]]; s.seen = false; }); if (!ctx.calm) audio.music.start('waltz'); else audio.music.start('night'); audio.music.intensity(.35);
    }
    function edit() { st = 'edit'; drag = null; slots.forEach(s => { s.seen = true; }); ui.hint(T('edit')); ui.actions([{ id: 'done', label: T('done'), primary: true, on: finish }, { id: 'mix', label: T('mixit'), on: () => { const a = shuffle(slots.map(s => ({ pose: s.pose, off: s.off, x: s.x, y: s.y, k: s.k }))); slots.forEach((s, i) => Object.assign(s, a[i])); audio.whoosh({ gain: .5 }); } }]); }
    async function finish() { // six moving seconds, recorded, so there is always a living calendar to share
      if (st !== 'edit') return; st = 'outro'; t = 0; wave = -1; drag = null; ui.actions([]); ui.hint(null); outro = { ready: false };
      const mine = outro, c = ctx.clip; if (c && c.state === 'idle' && c.supported !== false) await Promise.race([Promise.resolve().then(() => c.start()).catch(() => {}), new Promise(ok => setTimeout(ok, 2500))]);
      if (dead || outro !== mine) return; mine.ready = true; t = 0; wave = 0; [523, 659, 784, 1047].forEach((f, i) => audio.chime(f, { delay: i * .16, gain: .5 }));
    }
    function end() {
      st = 'final'; ctx.reward({ seed: ctx.seed, score: slots.filter(s => !s.off).length });
      const on = slots.map((s, m) => [s, m]).filter(([s]) => !s.off), one = on.length ? on[Math.floor(R() * on.length)] : null;
      Promise.resolve(ui.result({ title: T('end', { y: YEAR }), line: one ? T('endLine', { m: cap(months[one[1]]), w: one[0].pose.word.wish }) : T('sub'), again: true })).then(v => { if (!dead && st === 'final' && v == null) edit(); });
    }

    /* ───── drawing ───── */
    const D = { k: 1, x: 0, y: 0 };            // clip rectangle in px (y down)
    function area(l) { const v = scene.view, c = clipRect(v); D.k = l.k * c.w; D.x = c.x * l.k; D.y = (v[1] - c.y - c.h) * l.k; D.s = l.k; }
    const COLS = 3, GW = .285, GH = .293, GAP = .022, GX = .05, GY = .305;
    const home = m => [GX + (m % COLS) * (GW + GAP) + GW / 2, GY + Math.floor(m / COLS) * (GH + GAP) + GH / 2];
    let zoom = .86; const px = (x, y) => [D.x + D.k * (.5 + (x - .5) * zoom), D.y + D.k * (.02 + (y - .02) * zoom)];
    const fidx = (i, sp = 7) => { const n = FRAMES * 2 - 2, q = Math.floor(clock * sp + i * 1.7) % n; return q < FRAMES ? q : n - q; };
    function picture(g, p, fr, x, y, w, h) { const a = w / h, sw = Math.min(FW, FH * a), sh = sw / a; g.drawImage(p.c, Math.min(fr, p.n - 1) * FW + (FW - sw) / 2 + .5, (FH - sh) * .1, sw - 1, sh, x, y, w, h); }
    function tile(g, m, s, big = 0) {
      const w = GW * D.k * zoom * (1 + .12 * s.k), h = GH * D.k * zoom * (1 + .12 * s.k), [cx, cy] = px(s.x, s.y), x = cx - w / 2, y = cy - h / 2, r = D.k * .018 * zoom, c = HUE[m];
      g.save(); if (s.k > .02) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = D.k * .04 * s.k; g.shadowOffsetY = D.k * .015 * s.k; rr(g, x, y, w, h, r); g.fillStyle = INK; g.fill(); g.shadowColor = 'transparent'; }
      rr(g, x, y, w, h, r); g.clip();
      if (s.seen && !s.off) { picture(g, s.pose, fidx(m), x, y, w, h); g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(${c},.42)`; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }
      else { const q = g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, `rgba(${c},.10)`); q.addColorStop(1, `rgba(${c},.30)`); g.fillStyle = q; g.fillRect(x, y, w, h); text(g, String(m + 1), cx, cy + h * .08, h * .34, w * .8, { color: `rgba(${c},.62)` }); }
      const q = g.createLinearGradient(0, y + h * .56, 0, y + h); q.addColorStop(0, 'rgba(7,10,20,0)'); q.addColorStop(1, 'rgba(7,10,20,.82)'); g.fillStyle = q; g.fillRect(x, y + h * .56, w, h * .45);
      text(g, cap(months[m]), cx, y + h * .925, h * .135, w * .9, { weight: 600 });
      if (wave >= 0) { const d = Math.abs(wave * 1.6 - .35 - (m % 3) * .2 - Math.floor(m / 3) * .16), a = Math.max(0, 1 - d / .22); if (a > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(242,193,78,${.26 * a})`; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; } }
      g.restore(); g.save(); rr(g, x, y, w, h, r); g.strokeStyle = `rgba(${c},.55)`; g.lineWidth = Math.max(1, D.k * .0028); g.stroke(); g.restore();
    }
    let paperKey = '', paper = null;
    function ground(g, W, H) { // deep night with a warm lamp above the year; drawn once per size
      const key = W + 'x' + H; if (paperKey !== key) {
        paperKey = key; paper = paper || document.createElement('canvas'); paper.width = Math.ceil(W / 3); paper.height = Math.ceil(H / 3); const q = paper.getContext('2d'), w = paper.width, h = paper.height;
        let l = q.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#101a35'); l.addColorStop(.55, '#0b1122'); l.addColorStop(1, '#070a14'); q.fillStyle = l; q.fillRect(0, 0, w, h);
        l = q.createRadialGradient(w / 2, D.y / 3 + D.k * .06, 0, w / 2, D.y / 3 + D.k * .06, D.k * .24); l.addColorStop(0, 'rgba(242,160,78,.38)'); l.addColorStop(.5, 'rgba(232,112,58,.13)'); l.addColorStop(1, 'rgba(232,112,58,0)'); q.fillStyle = l; q.fillRect(0, 0, w, h);
        const r = ctx.rng(YEAR); q.fillStyle = PAPER; for (let i = 0; i < 90; i++) { q.globalAlpha = .12 + .4 * r(); q.fillRect(r() * w, r() * h, .7, .7); }
      }
      g.globalAlpha = 1; g.drawImage(paper, 0, 0, W, H);
    }
    function calendar(dt) {
      const l = scene.back, g = l.g; area(l); l.clear(); ground(g, l.W, l.H);
      const want = st === 'edit' ? .86 : 1; zoom += (want - zoom) * Math.min(1, dt * 5);
      const [hx, hy] = px(.5, .175); g.globalAlpha = st === 'reveal' ? .45 : 1; text(g, String(YEAR), hx, hy, D.k * .175 * zoom, D.k * .8); g.globalAlpha = 1; if (st !== 'reveal') { const [sx, sy] = px(.5, .25); text(g, T('sub'), sx, sy, D.k * .037 * zoom, D.k * .84, { color: GOLD, font: SERIF }); }
      const e = Math.min(1, dt * 11), over = drag && drag.moved ? drag.m : -1;
      slots.forEach((s, m) => { const flying = st === 'reveal' && m === revealed, [x, y] = home(m); if (flying && t < rt(m) * .78) return; if (m !== over) { s.x += (x - s.x) * e; s.y += (y - s.y) * e; s.k += (0 - s.k) * e; } if (m !== over) tile(g, m, s); });
      if (over >= 0) tile(g, over, slots[over]);
      l.touch();
    }
    const rt = m => (m < 2 ? 1.6 : m === 11 ? 1.7 : 1.12) / speed;       // seconds one month stays in the light
    function card(dt) { // the month that is just being revealed, large
      const l = scene.front, g = l.g; area(l); l.clear(); l.touch(); const m = revealed, s = slots[m]; if (t < 0 || m > 11) return;
      const d = rt(m), a = ease(t / .28), out = soft((t / d - .74) / .26), w = D.k * mix(.66, GW * zoom, out) * (.82 + .18 * a), h = w * mix(FH / FW, GH / GW, out), [hx, hy] = px(...home(m)), cx = mix(D.x + D.k * .5, hx, out), cy = mix(D.y + D.k * .82, hy, out), c = HUE[m];
      g.globalAlpha = .74 * a * (1 - out); g.fillStyle = INK; g.fillRect(0, 0, l.W, l.H); g.globalAlpha = a; g.save(); g.translate(cx, cy); g.rotate((1 - a) * .12 * (m % 2 ? 1 : -1) + (1 - out) * .025 * (m % 2 ? 1 : -1));
      const glow = g.createRadialGradient(0, 0, w * .3, 0, 0, w * 1.05); glow.addColorStop(0, `rgba(${c},${.5 * (1 - out)})`); glow.addColorStop(1, `rgba(${c},0)`); g.fillStyle = glow; g.fillRect(-w * 1.1, -w * 1.1, w * 2.2, w * 2.2);
      rr(g, -w / 2, -h / 2, w, h, D.k * .022); g.fillStyle = PAPER; g.fill(); const b = D.k * .012 * (1 - out); g.save(); rr(g, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b, D.k * .016); g.clip(); picture(g, s.pose, fidx(m, 9), -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b); g.restore(); g.restore();
      const ta = a * (1 - soft(out * 2.5)); if (ta > .01) { g.globalAlpha = ta; text(g, T('your', { m: months[m], y: YEAR }), D.x + D.k / 2, D.y + D.k * .29, D.k * .088, D.k * .88, { halo: .6 }); text(g, s.pose.word.wish, D.x + D.k / 2, D.y + D.k * 1.36, D.k * .064, D.k * .86, { color: GOLD, halo: .6 }); } g.globalAlpha = 1;
    }
    function lamp(g, l, a) { // a frame of warm light: the phone itself lights the face, nothing flashes
      if (a < .01) return; const w = l.W, h = l.H, m = Math.min(w, h) * .2, C = q => `rgba(255,226,178,${q})`; g.save(); g.globalAlpha = a;
      for (const [x0, y0, x1, y1, X, Y, WW, HH] of [[0, 0, m, 0, 0, 0, m, h], [w, 0, w - m, 0, w - m, 0, m, h], [0, 0, 0, m, 0, 0, w, m], [0, h, 0, h - m, 0, h - m, w, m]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, C(.95)); q.addColorStop(.3, C(.5)); q.addColorStop(1, C(0)); g.fillStyle = q; g.fillRect(X, Y, WW, HH); }
      g.restore();
    }
    function shoot(dt) {
      const l = scene.front, g = l.g, d = pace() / speed; area(l); l.clear(); const flash = d - 1.05 / Math.max(1, speed * .8), want = idx < 0 ? .22 : t > flash - .35 && idx < 12 ? 1 : .3; lit += (want - lit) * Math.min(1, dt * 5); lamp(g, l, lit * (ctx.calm ? .7 : .95));
      if (!live()) { // the figure of light poses on the stage itself
        const b = box(), [x, y] = l.xy([b.x, b.y + b.h]), W0 = b.w * l.k, H0 = b.h * l.k; g.save(); g.translate(x, y); figure(g, W0, H0, words[clamp(idx, 0, 11)].i, clock * 5, words[clamp(idx, 0, 11)].i, false); g.restore();
      }
      { const b = box(), [x, y] = l.xy([b.x, b.y + b.h]), w = b.w * l.k, h = b.h * l.k, q = D.k * .07; g.strokeStyle = PAPER; g.lineWidth = D.k * .0055; g.globalAlpha = .75; g.lineCap = 'round'; for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = x + sx * w, Y = y + sy * h, u = sx ? -1 : 1, v = sy ? -1 : 1; g.beginPath(); g.moveTo(X + u * q, Y); g.arcTo(X, Y, X, Y + v * q, D.k * .03); g.lineTo(X, Y + v * q); g.stroke(); } g.globalAlpha = 1; }
      const n = 12, tw = .062, gap = .0125, x0 = .5 - (n * tw + (n - 1) * gap) / 2;
      for (let i = 0; i < n; i++) { const x = D.x + D.k * (x0 + i * (tw + gap)), y = D.y + D.k * .045, w = D.k * tw, h = w * 1.25, p = poses[i]; g.save(); rr(g, x, y, w, h, w * .16); g.fillStyle = 'rgba(7,10,20,.5)'; g.fill(); if (p && p.n >= FRAMES) { g.save(); g.clip(); picture(g, p, fidx(i), x, y, w, h); g.restore(); } rr(g, x, y, w, h, w * .16); g.strokeStyle = i === idx ? GOLD : 'rgba(244,234,215,.55)'; g.lineWidth = D.k * (i === idx ? .006 : .003); g.stroke(); g.restore(); }
      if (idx < 0) { const left = Math.ceil(3 - t); text(g, String(clamp(left, 1, 3)), D.x + D.k / 2, D.y + D.k * .86, D.k * .34 * (1 + .12 * (1 - ease((t % 1) * 2))), D.k, { halo: 1 }); }
      else if (idx < 12) {
        const w = words[idx], s = seat && w.seat ? w.seat : w.word, a = ease(t / .22), Y = D.y + D.k * 1.44; g.globalAlpha = a; const sz = text(g, s, D.x + D.k / 2, Y + (1 - a) * D.k * .05, D.k * .15, D.k * .9, { weight: 600, halo: 1 });
        const u = clamp(1 - t / flash, 0, 1), L = D.k * .3; g.globalAlpha = .9; g.fillStyle = t > flash ? PAPER : GOLD; rr(g, D.x + D.k / 2 - L * Math.max(.03, t > flash ? 1 : u) / 2, Y + D.k * .035, L * Math.max(.03, t > flash ? 1 : u), D.k * .009, D.k * .004); g.fill(); g.globalAlpha = 1; void sz;
      }
      l.touch(); return flash;
    }

    function step(dt) {
      if (st === 'shoot') {
        const flash = shoot(dt); if (idx < 0) { if (t >= 3 || (!live() && t > .8)) next(); return; }
        if (idx < 12) { const p = poses[idx]; if (p.n < FRAMES && t >= flash + p.n * (.5 / (FRAMES - 1))) { grab(p); if (p.n === 1) audio.tick({ gain: .8 }); if (p.n === FRAMES) audio.chime(660 * 2 ** ((idx % 5) * 2 / 12), { gain: .4 }); } if (t >= pace() / speed && p.n >= FRAMES) next(); }
      } else if (st === 'reveal') {
        const m = revealed; if (t < 0) return; const s = slots[m];
        if (!s.rung) { s.rung = true; const scale = [0, 2, 4, 7, 9]; audio.chime(392 * 2 ** ((Math.floor(m / 5) * 12 + scale[m % 5]) / 12), { gain: .7 }); if (m === 1 && !taught) { taught = true; ui.hint(T('skip')); } if (m === 3) ui.hint(null); }
        if (t >= rt(m)) { s.seen = true;[s.x, s.y] = home(m); sparkAt(m); t = 0; if (++revealed > 11) { scene.front.clear(); scene.front.touch(); audio.cheer({ gain: ctx.calm ? .25 : .6 }); edit(); } }
      } else if (st === 'outro' && outro.ready) { wave = Math.min(1, t / 2.6); if (t > 5.4) { wave = -1; end(); } }
    }
    /* a few warm glints where a month lands */
    const glints = [], buf = new Float32Array(8 * 160);
    function sparkAt(m) { const [x, y] = home(m), v = scene.view, c = clipRect(v), X = c.x + c.w * (.5 + (x - .5) * zoom), Y = c.y + c.h - c.w * (.02 + (y - .02) * zoom); for (let i = 0; i < 14 && glints.length < 150; i++) { const a = Math.random() * TAU, r = .1 + .25 * Math.random(); glints.push([X + Math.cos(a) * .1, Y + Math.sin(a) * .1, Math.cos(a) * r, Math.sin(a) * r, .5 + .5 * Math.random(), 0]); } }
    function shine(dt) {
      if (wave >= 0 && glints.length < 140 && Math.random() < .7) { const v = scene.view, c = clipRect(v); glints.push([c.x + c.w * Math.random(), c.y + c.h * (.95 - wave * .8 + .1 * Math.random()), .04 * (Math.random() - .5), .05, 1.1, 0]); }
      let n = 0; for (let i = glints.length - 1; i >= 0; i--) { const p = glints[i]; p[5] += dt; if (p[5] > p[4]) { glints.splice(i, 1); continue; } p[0] += p[2] * dt; p[1] += (p[3] - .12 * p[5]) * dt; p[2] *= 1 - dt * 2; p[3] *= 1 - dt * 2; const a = 1 - p[5] / p[4]; buf.set([p[0], p[1], .007, 1, .72, .34, a * a, .5], n * 8); n++; } if (n) ctx.fx.points(buf, n, { space: 'view', additive: true });
    }

    scene.look.vignette = .3; scene.look.tint = [1.03, 1, .96]; audio.music.start(ctx.calm ? 'night' : 'waltz'); audio.music.intensity(.3);
    if (live() || ctx.granted.camera) begin(); else { scene.sky.dark = .7; scene.sky.stars = 1; menu(); }

    return {
      update(dt) {
        clock += dt; if (!(st === 'outro' && !outro.ready)) t += dt;
        if (st === 'wait') { const l = scene.front, g = l.g; area(l); l.clear(); const b = box(), i = Math.floor(clock / 1.6) % 12, W0 = b.w * l.k * .8, [x, y] = l.xy([scene.view[0] / 2 - b.w * .4, b.y + b.h]); g.save(); g.translate(x, y); figure(g, W0, W0 * 1.25, words[i].i, clock * 4, i, false); g.restore(); l.touch(); }
        step(dt); if (st === 'reveal' || st === 'edit' || st === 'outro' || st === 'final') { calendar(dt); if (st === 'reveal') card(dt); } shine(dt);
      },
      pointer(type, p) {
        if (type === 'down' && st === 'reveal') { speed = Math.min(3, speed * 1.6); return; }
        if (st !== 'edit') return; const v = scene.view, c = clipRect(v), x = .5 + ((p[0] - c.x) / c.w - .5) / zoom, y = .02 + ((c.y + c.h - p[1]) / c.w - .02) / zoom;
        const hit = () => { for (let m = 0; m < 12; m++) { const [a, b] = home(m); if (Math.abs(x - a) < GW / 2 + GAP / 2 && Math.abs(y - b) < GH / 2 + GAP / 2) return m; } return -1; };
        if (type === 'down') { const m = hit(); drag = m < 0 ? null : { m, x, y, dx: slots[m].x - x, dy: slots[m].y - y, moved: false }; }
        else if (drag && type === 'move') { if (Math.hypot(x - drag.x, y - drag.y) > .035) drag.moved = true; if (drag.moved) { const s = slots[drag.m]; s.x = x + drag.dx; s.y = y + drag.dy; s.k = Math.min(1, s.k + .25); } }
        else if (drag && type === 'up') {
          const a = slots[drag.m], m = hit(), b = m >= 0 ? slots[m] : null, moved = drag.moved; drag = null;
          if (!moved) { a.off = !a.off; audio.tick(); } else if (b && b !== a) { [a.pose, b.pose] = [b.pose, a.pose]; [a.off, b.off] = [b.off, a.off]; [a.x, b.x] = [b.x, a.x]; [a.y, b.y] = [b.y, a.y]; [a.k, b.k] = [b.k, a.k]; audio.chime(784, { gain: .45 }); }
        }
      },
      demo(time) { if (st === 'wait' && time > 1.2) begin(); if (st === 'edit' && !drag) { months12 = months12 ?? clock; if (clock - months12 > 2.2) finish(); } },
      dispose() {
        dead = true; if (file) file.remove(); for (const p of poses) { p.c.width = p.c.height = 0; } poses.length = 0; slots.forEach(s => { s.pose = null; }); if (paper) paper.width = 0; if (probe) probe.canvas.width = 0; ui.hint(null); ui.actions([]);
      },
    };
  },
};
