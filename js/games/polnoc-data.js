// polnoc-data.js — cities, time zones, greetings, Sun and Moon. Pure functions, no DOM: tests/sun.py runs them in Node.
const RAD = Math.PI / 180, wrap = d => ((d + 180) % 360 + 360) % 360 - 180;
// id, IANA zone, winter offset in minutes (spare when the phone does not know the zone), latitude, longitude, [sk,en,es,uk], greeting, side of the label on the globe
export const CITIES = [
  ['kiritimati', 'Pacific/Kiritimati', 840, 1.87, -157.4, ['Kiritimati', 'Kiritimati', 'Kiritimati', 'Кірітіматі'], 'Happy New Year!', 1],
  ['auckland', 'Pacific/Auckland', 780, -36.85, 174.76, ['Auckland', 'Auckland', 'Auckland', 'Окленд'], 'Ngā mihi o te Tau Hou!', -1],
  ['sydney', 'Australia/Sydney', 660, -33.87, 151.21, ['Sydney', 'Sydney', 'Sídney', 'Сідней'], 'Happy New Year!', 1],
  ['adelaide', 'Australia/Adelaide', 630, -34.93, 138.6, ['Adelaide', 'Adelaide', 'Adelaida', 'Аделаїда'], 'Happy New Year!', -1],
  ['tokyo', 'Asia/Tokyo', 540, 35.68, 139.69, ['Tokio', 'Tokyo', 'Tokio', 'Токіо'], '明けましておめでとう', 1],
  ['seoul', 'Asia/Seoul', 540, 37.57, 126.98, ['Soul', 'Seoul', 'Seúl', 'Сеул'], '새해 복 많이 받으세요', -1],
  ['shanghai', 'Asia/Shanghai', 480, 31.23, 121.47, ['Šanghaj', 'Shanghai', 'Shanghái', 'Шанхай'], '新年快乐', -1],
  ['manila', 'Asia/Manila', 480, 14.6, 120.98, ['Manila', 'Manila', 'Manila', 'Маніла'], 'Manigong Bagong Taon!', 1],
  ['bangkok', 'Asia/Bangkok', 420, 13.76, 100.5, ['Bangkok', 'Bangkok', 'Bangkok', 'Бангкок'], 'สวัสดีปีใหม่', -1],
  ['jakarta', 'Asia/Jakarta', 420, -6.21, 106.85, ['Jakarta', 'Jakarta', 'Yakarta', 'Джакарта'], 'Selamat Tahun Baru!', 1],
  ['kathmandu', 'Asia/Kathmandu', 345, 27.72, 85.32, ['Káthmandu', 'Kathmandu', 'Katmandú', 'Катманду'], 'नयाँ वर्षको शुभकामना', 1],
  ['delhi', 'Asia/Kolkata', 330, 28.61, 77.21, ['Dillí', 'Delhi', 'Delhi', 'Делі'], 'नव वर्ष की शुभकामनाएँ', -1],
  ['tashkent', 'Asia/Tashkent', 300, 41.3, 69.24, ['Taškent', 'Tashkent', 'Taskent', 'Ташкент'], 'Yangi yilingiz bilan!', 1],
  ['dubai', 'Asia/Dubai', 240, 25.2, 55.27, ['Dubaj', 'Dubai', 'Dubái', 'Дубай'], 'سنة جديدة سعيدة', -1],
  ['tbilisi', 'Asia/Tbilisi', 240, 41.72, 44.79, ['Tbilisi', 'Tbilisi', 'Tiflis', 'Тбілісі'], 'გილოცავთ ახალ წელს!', 1],
  ['istanbul', 'Europe/Istanbul', 180, 41.01, 28.98, ['Istanbul', 'Istanbul', 'Estambul', 'Стамбул'], 'Mutlu yıllar!', 1],
  ['nairobi', 'Africa/Nairobi', 180, -1.29, 36.82, ['Nairobi', 'Nairobi', 'Nairobi', 'Найробі'], 'Heri ya Mwaka Mpya!', 1],
  ['kyiv', 'Europe/Kyiv', 120, 50.45, 30.52, ['Kyjev', 'Kyiv', 'Kyiv', 'Київ'], 'З Новим роком!', 1],
  ['athens', 'Europe/Athens', 120, 37.98, 23.73, ['Atény', 'Athens', 'Atenas', 'Афіни'], 'Καλή χρονιά!', -1],
  ['bratislava', 'Europe/Bratislava', 60, 48.15, 17.11, ['Bratislava', 'Bratislava', 'Bratislava', 'Братислава'], 'Šťastný nový rok!', -1],
  ['madrid', 'Europe/Madrid', 60, 40.42, -3.7, ['Madrid', 'Madrid', 'Madrid', 'Мадрид'], '¡Feliz Año Nuevo!', -1],
  ['london', 'Europe/London', 0, 51.51, -.13, ['Londýn', 'London', 'Londres', 'Лондон'], 'Happy New Year!', -1],
  ['laspalmas', 'Atlantic/Canary', 0, 28.12, -15.43, ['Las Palmas', 'Las Palmas', 'Las Palmas', 'Лас-Пальмас'], '¡Feliz Año Nuevo!', -1],
  ['rio', 'America/Sao_Paulo', -180, -22.91, -43.17, ['Rio de Janeiro', 'Rio de Janeiro', 'Río de Janeiro', 'Ріо-де-Жанейро'], 'Feliz Ano Novo!', -1],
  ['stjohns', 'America/St_Johns', -210, 47.56, -52.71, ['St. John’s', 'St. John’s', 'San Juan de Terranova', 'Сент-Джонс'], 'Happy New Year!', 1],
  ['newyork', 'America/New_York', -300, 40.71, -74.01, ['New York', 'New York', 'Nueva York', 'Нью-Йорк'], 'Happy New Year!', -1],
  ['mexico', 'America/Mexico_City', -360, 19.43, -99.13, ['Mexiko', 'Mexico City', 'Ciudad de México', 'Мехіко'], '¡Feliz Año Nuevo!', -1],
  ['honolulu', 'Pacific/Honolulu', -600, 21.31, -157.86, ['Honolulu', 'Honolulu', 'Honolulu', 'Гонолулу'], 'Hauʻoli Makahiki Hou!', 1],
].map(([id, zone, off, lat, lon, names, hello, side]) => ({ id, zone, off, lat, lon, names, hello, side }));
// the year above a home
export const YEARS = [
  ['bratislava', 'Europe/Bratislava', 48.15, 17.11, ['Bratislava', 'Bratislava', 'Bratislava', 'Братислава']],
  ['trnava', 'Europe/Bratislava', 48.38, 17.59, ['Trnava', 'Trnava', 'Trnava', 'Трнава']],
  ['zilina', 'Europe/Bratislava', 49.22, 18.74, ['Žilina', 'Žilina', 'Žilina', 'Жиліна']],
  ['bystrica', 'Europe/Bratislava', 48.74, 19.15, ['Banská Bystrica', 'Banská Bystrica', 'Banská Bystrica', 'Банська Бистриця']],
  ['kosice', 'Europe/Bratislava', 48.72, 21.26, ['Košice', 'Košice', 'Košice', 'Кошиці']],
  ['prague', 'Europe/Prague', 50.08, 14.44, ['Praha', 'Prague', 'Praga', 'Прага']],
  ['vienna', 'Europe/Vienna', 48.21, 16.37, ['Viedeň', 'Vienna', 'Viena', 'Відень']],
  ['madrid', 'Europe/Madrid', 40.42, -3.7, ['Madrid', 'Madrid', 'Madrid', 'Мадрид']],
  ['barcelona', 'Europe/Madrid', 41.39, 2.17, ['Barcelona', 'Barcelona', 'Barcelona', 'Барселона']],
  ['valencia', 'Europe/Madrid', 39.47, -.38, ['Valencia', 'Valencia', 'Valencia', 'Валенсія']],
  ['bilbao', 'Europe/Madrid', 43.26, -2.93, ['Bilbao', 'Bilbao', 'Bilbao', 'Більбао']],
  ['seville', 'Europe/Madrid', 37.39, -5.98, ['Sevilla', 'Seville', 'Sevilla', 'Севілья']],
  ['cadiz', 'Europe/Madrid', 36.53, -6.29, ['Cádiz', 'Cádiz', 'Cádiz', 'Кадіс']],
  ['malaga', 'Europe/Madrid', 36.72, -4.42, ['Málaga', 'Málaga', 'Málaga', 'Малага']],
  ['laspalmas', 'Atlantic/Canary', 28.12, -15.43, ['Las Palmas', 'Las Palmas', 'Las Palmas', 'Лас-Пальмас']],
  ['kyiv', 'Europe/Kyiv', 50.45, 30.52, ['Kyjev', 'Kyiv', 'Kyiv', 'Київ']],
  ['lviv', 'Europe/Kyiv', 49.84, 24.03, ['Ľvov', 'Lviv', 'Leópolis', 'Львів']],
  ['odesa', 'Europe/Kyiv', 46.48, 30.73, ['Odesa', 'Odesa', 'Odesa', 'Одеса']],
  ['kharkiv', 'Europe/Kyiv', 49.99, 36.23, ['Charkiv', 'Kharkiv', 'Járkiv', 'Харків']],
  ['dnipro', 'Europe/Kyiv', 48.46, 35.05, ['Dnipro', 'Dnipro', 'Dnipró', 'Дніпро']],
  ['london', 'Europe/London', 51.51, -.13, ['Londýn', 'London', 'Londres', 'Лондон']],
  ['edinburgh', 'Europe/London', 55.95, -3.19, ['Edinburg', 'Edinburgh', 'Edimburgo', 'Единбург']],
  ['dublin', 'Europe/Dublin', 53.35, -6.26, ['Dublin', 'Dublin', 'Dublín', 'Дублін']],
  ['reykjavik', 'Atlantic/Reykjavik', 64.15, -21.94, ['Reykjavík', 'Reykjavik', 'Reikiavik', 'Рейк’явік']],
  ['newyork', 'America/New_York', 40.71, -74.01, ['New York', 'New York', 'Nueva York', 'Нью-Йорк']],
  ['buenosaires', 'America/Argentina/Buenos_Aires', -34.6, -58.38, ['Buenos Aires', 'Buenos Aires', 'Buenos Aires', 'Буенос-Айрес']],
  ['sydney', 'Australia/Sydney', -33.87, 151.21, ['Sydney', 'Sydney', 'Sídney', 'Сідней']],
].map(([id, zone, lat, lon, names]) => ({ id, zone, lat, lon, names }));

/* ───────── time zones ───────── */
const WANT = Date.UTC(2027, 0, 1), OLD = { 'Europe/Kyiv': 'Europe/Kiev', 'Asia/Kolkata': 'Asia/Calcutta', 'Asia/Kathmandu': 'Asia/Katmandu' };
function offsetAt(zone, ms) { // minutes east of UTC, from Intl; NaN when unknown
  for (const z of [zone, OLD[zone]]) if (z) try { const p = {}; for (const q of new Intl.DateTimeFormat('en-GB', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms)) p[q.type] = +q.value; return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 6e4) * 6e4) / 6e4); } catch (e) { /* the older name, then the spare */ }
  return NaN;
}
/** The moment (UTC ms) when the clocks of a zone turn to 2027. */
export function jumpOf(zone, spare = 0) { let o = offsetAt(zone, WANT - spare * 6e4); if (Number.isFinite(o)) o = offsetAt(zone, WANT - o * 6e4); return WANT - (Number.isFinite(o) ? o : spare) * 6e4; }
export const FIRST = Date.UTC(2026, 11, 31, 10), LAST = Date.UTC(2027, 0, 1, 12);      // 11:00 and 13:00 CET: UTC+14 … UTC−12
/** Great-circle direction, degrees clockwise from north, and distance in km. */
export function bearing(a, b) { const f = a.lat * RAD, g = b.lat * RAD, d = (b.lon - a.lon) * RAD, y = Math.sin(d) * Math.cos(g), x = Math.cos(f) * Math.sin(g) - Math.sin(f) * Math.cos(g) * Math.cos(d); return { deg: (Math.atan2(y, x) / RAD + 360) % 360, km: 6371 * Math.acos(Math.max(-1, Math.min(1, Math.sin(f) * Math.sin(g) + Math.cos(f) * Math.cos(g) * Math.cos(d)))) }; }

/* ───────── Sun and Moon ───────── */
/** Geometric height and azimuth (degrees, clockwise from north): declination, equation of time, hour angle. */
export function sun(ms, lat, lon, o = [0, 0]) {
  const n = ms / 864e5 - 10957.5, L = 280.460 + .9856474 * n, g = (357.528 + .9856003 * n) * RAD, l = (L + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g)) * RAD, e = (23.439 - 4e-7 * n) * RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), eot = wrap(L - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD), H = ((ms % 864e5) / 864e5 * 360 - 180 + lon + eot) * RAD, f = lat * RAD;
  o[0] = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)) / RAD; o[1] = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dec) * Math.cos(f)) / RAD + 180 + 360) % 360; return o;
}
/** How far the Moon is ahead of the Sun, degrees: 0 new, 90 first quarter, 180 full. */
export function moonAge(ms) { const n = ms / 864e5 - 10957.5, D = (297.850 + 12.19074912 * n) * RAD, m = (134.963 + 13.06499295 * n) * RAD, M = (357.529 + .98560028 * n) * RAD, F = (93.272 + 13.22935024 * n) * RAD; return ((D / RAD + 6.289 * Math.sin(m) - 2.100 * Math.sin(M) + 1.274 * Math.sin(2 * D - m) + .658 * Math.sin(2 * D) + .214 * Math.sin(2 * m) - .114 * Math.sin(2 * F)) % 360 + 360) % 360; }
/** Hours between sunrise and sunset on the day around `noon` (refraction and the Sun's radius included). */
export function dayLength(noon, lat, lon) { let n = 0; const o = [0, 0]; for (let m = -720; m < 720; m += 2) if (sun(noon + m * 6e4, lat, lon, o)[0] > -.833) n += 2; return n / 60; }

/* ───────── 2 August 2027, from the package astronomy-engine (python3 tests/sun.py --write) ───────── */
// o obscured share at the peak, k Moon radius : Sun radius, t [first contact, peak, last contact] UTC ms, v Moon minus Sun in Sun radii at these moments (x right, y up as seen by somebody facing the Sun)
export const ECLIPSE = {
  bratislava: {"o": 0.4666, "k": 1.0764, "t": [1817194493517, 1817198289395, 1817202191065], "v": [1.704, 1.191, 0.774, -0.562, -0.83, -1.902]},
  trnava: {"o": 0.4547, "k": 1.0765, "t": [1817194550166, 1817198323399, 1817202198487], "v": [1.727, 1.157, 0.784, -0.583, -0.832, -1.901]},
  zilina: {"o": 0.4165, "k": 1.0765, "t": [1817194712947, 1817198402925, 1817202179695], "v": [1.8, 1.04, 0.814, -0.652, -0.817, -1.907]},
  bystrica: {"o": 0.4299, "k": 1.0766, "t": [1817194705609, 1817198439198, 1817202259157], "v": [1.777, 1.079, 0.798, -0.635, -0.859, -1.889]},
  kosice: {"o": 0.4129, "k": 1.0768, "t": [1817194881795, 1817198602072, 1817202391091], "v": [1.813, 1.018, 0.797, -0.684, -0.922, -1.858]},
  prague: {"o": 0.4163, "k": 1.0758, "t": [1817194465964, 1817198085539, 1817201818150], "v": [1.793, 1.049, 0.841, -0.617, -0.648, -1.972]},
  vienna: {"o": 0.47, "k": 1.0763, "t": [1817194441182, 1817198231637, 1817202135109], "v": [1.696, 1.201, 0.775, -0.551, -0.804, -1.913]},
  madrid: {"o": 0.8622, "k": 1.0733, "t": [1817192724281, 1817196668442, 1817200955001], "v": [0.919, 1.856, 0.301, -0.094, -0.458, -2.024]},
  barcelona: {"o": 0.8155, "k": 1.0747, "t": [1817193048760, 1817197104350, 1817201465398], "v": [0.985, 1.824, 0.369, -0.127, -0.572, -1.995]},
  valencia: {"o": 0.9012, "k": 1.0742, "t": [1817192819546, 1817196882778, 1817201291304], "v": [0.805, 1.909, 0.245, -0.07, -0.537, -2.005]},
  bilbao: {"o": 0.7426, "k": 1.0734, "t": [1817192937070, 1817196790911, 1817200943591], "v": [1.175, 1.706, 0.47, -0.18, -0.425, -2.031]},
  seville: {"o": 0.983, "k": 1.0728, "t": [1817192485959, 1817196444664, 1817200789874], "v": [0.647, 1.966, 0.112, -0.027, -0.463, -2.023]},
  cadiz: {"o": 1, "k": 1.0727, "t": [1817192439888, 1817196404188, 1817200765703], "v": [0.565, 1.991, 0.057, -0.013, -0.469, -2.022]},
  malaga: {"o": 1, "k": 1.0732, "t": [1817192520779, 1817196537983, 1817200947304], "v": [0.561, 1.992, 0.066, -0.015, -0.492, -2.016]},
  laspalmas: {"o": 0.7737, "k": 1.0698, "t": [1817191992140, 1817195660194, 1817199762228], "v": [-0.116, 2.063, -0.448, 0.043, -0.548, -1.999]},
  kyiv: {"o": 0.2726, "k": 1.077, "t": [1817195906055, 1817199265770, 1817202623788], "v": [2.043, 0.386, 0.784, -1.049, -1.005, -1.814]},
  lviv: {"o": 0.3518, "k": 1.0768, "t": [1817195220598, 1817198793206, 1817202408431], "v": [1.923, 0.79, 0.823, -0.817, -0.919, -1.86]},
  odesa: {"o": 0.3869, "k": 1.0778, "t": [1817195654808, 1817199436664, 1817203208705], "v": [1.909, 0.83, 0.68, -0.861, -1.337, -1.583]},
  kharkiv: {"o": 0.2262, "k": 1.0772, "t": [1817196503010, 1817199712241, 1817202889379], "v": [2.077, 0.033, 0.679, -1.227, -1.117, -1.747]},
  dnipro: {"o": 0.2785, "k": 1.0775, "t": [1817196261106, 1817199695572, 1817203096593], "v": [2.058, 0.3, 0.664, -1.116, -1.242, -1.66]},
  london: {"o": 0.4178, "k": 1.0734, "t": [1817193813333, 1817197202116, 1817200759524], "v": [1.788, 1.05, 0.883, -0.547, -0.262, -2.058]},
  edinburgh: {"o": 0.272, "k": 1.0725, "t": [1817194271614, 1817197223551, 1817200291686], "v": [1.989, 0.581, 1.05, -0.777, -0.044, -2.074]},
  dublin: {"o": 0.3559, "k": 1.0722, "t": [1817193828191, 1817196978419, 1817200283468], "v": [1.884, 0.862, 0.962, -0.625, -0.102, -2.071]},
  reykjavik: {"o": 0.0558, "k": 1.0691, "t": [1817195446768, 1817197142510, 1817198869670], "v": [2.0, -0.524, 1.302, -1.254, 0.59, -1.984]},
};
