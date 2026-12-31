// i18n.js — language, texts, region (owner D). `lang` is a live binding; bus 'lang' tells about changes.
import { bus, LANGS } from '../contract.js';
const q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
const UA_ZONES = /^Europe\/(Kyiv|Kiev|Uzhgorod|Zaporozhye|Simferopol)$/;
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* unknown */ }
const ua = UA_ZONES.test(zone);
const NEAR = { cs: 'sk', ca: 'es', gl: 'es', eu: 'es' };           // closest of our four
function detect() {
  const want = q.get('lang'); if (LANGS.includes(want)) return want;
  try { const s = localStorage.getItem('xii.lang'); if (LANGS.includes(s)) return s; } catch (e) { /* private mode */ }
  for (const l of navigator.languages || [navigator.language || 'en']) {
    const c = String(l).slice(0, 2).toLowerCase();
    if (LANGS.includes(c)) return c; if (NEAR[c]) return NEAR[c];
  }
  return ua ? 'uk' : 'en';
}
export let lang = typeof navigator === 'undefined' ? 'en' : detect();
export function setLang(l) {
  if (!LANGS.includes(l)) return; lang = l;
  try { localStorage.setItem('xii.lang', l); } catch (e) { /* private mode */ }
  document.documentElement.lang = l; bus.emit('lang', { lang: l });
}
/** tr({sk:{a:'Mám {n}'}, …}, 'a', {n: 3}) — falls back to English, Slovak, then the key. */
export function tr(strings, key, vars) {
  const s = strings || {}; let t = s[lang]?.[key] ?? s.en?.[key] ?? s.sk?.[key] ?? key;
  if (vars && typeof t === 'string') t = t.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return t;
}
export function region() { return { lang, ua, zone }; }
