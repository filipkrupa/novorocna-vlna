// share.js — saving and sharing of finished files and links. Owner: C carry.
// On iPhone the only road into Photos, Instagram (Story, DM), TikTok, Facebook, Messenger and WhatsApp is the system share
// sheet, and iOS opens it only straight from a tap with the file already built. So shareFile() and shareLink() call
// navigator.share synchronously: never await anything before calling them.
const nav = globalThis.navigator || {};
export const IS_IOS = /iPhone|iPad|iPod/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
const FRAMED = (() => { try { return globalThis.self !== globalThis.top && !!globalThis.top; } catch (e) { return true; } })();

const z = n => String(n).padStart(2, '0');
/** dvanast-YYYYMMDD-HHMMSS.<ext> in local time. */
export function fileName(ext, d = new Date()) {
  return 'dvanast-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()) + '.' + ext;
}

/* ───────── files ───────── */
export function canShare(file) {
  try { return !FRAMED && !!nav.share && !!nav.canShare && nav.canShare({ files: [file] }); } catch (e) { return false; }
}
/** Call directly from a tap. Resolves 'shared' | 'cancelled' | 'downloaded'; never rejects.
 *  Only `files` is passed: with a title or text iOS hides "Save Video" / "Save Image". */
export function shareFile(file) {
  let p;
  try { p = canShare(file) ? nav.share({ files: [file] }) : Promise.reject(Error('no file sharing')); } catch (e) { p = Promise.reject(e); }
  return p.then(() => 'shared', e => {
    if (e && e.name === 'AbortError') return 'cancelled';
    downloadFile(file);
    return 'downloaded';
  });
}
export function downloadFile(file) {
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; a.target = '_self'; a.rel = 'noopener';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);   // the browser reads the blob after the click returns
}

/* ───────── text and links ───────── */
/** Call directly from a tap. Resolves true when the text is in the clipboard. */
export async function copy(text) {
  text = String(text);
  try { if (nav.clipboard && globalThis.isSecureContext) { await nav.clipboard.writeText(text); return true; } } catch (e) { /* in-app browsers refuse it: the old way */ }
  try {
    const t = document.createElement('textarea'); t.value = text; t.readOnly = true;
    t.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
    document.body.append(t); t.focus(); t.select(); t.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy'); t.remove(); return !!ok;
  } catch (e) { return false; }
}
export function canShareLink() { return !FRAMED && !!nav.share; }
/** System sheet for a link; call directly from a tap. Resolves 'shared' | 'cancelled' | 'copied' | 'failed'; never rejects. */
export function shareLink(url, text = '') {
  let p;
  try { p = canShareLink() ? nav.share(text ? { text: String(text), url: String(url) } : { url: String(url) }) : Promise.reject(Error('no share')); } catch (e) { p = Promise.reject(e); }
  return p.then(() => 'shared', e => (e && e.name === 'AbortError' ? 'cancelled' : copy(text ? text + ' ' + url : url).then(ok => (ok ? 'copied' : 'failed'))));
}

// Everything outside A-Z a-z 0-9 - _ . ~ becomes %XX, so the # of our links (and any & + or quote) survives inside a parameter.
// A lone half of an emoji would make encodeURIComponent throw; it is replaced first.
export function enc(s) {
  s = String(s); let out = ''; for (const ch of s) { const c = ch.codePointAt(0); out += c >= 0xD800 && c <= 0xDFFF ? '\uFFFD' : ch; }
  return encodeURIComponent(out).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}
const WORDS = {
  sk: { copy: 'Kopírovať odkaz', system: 'Ďalšie možnosti' }, en: { copy: 'Copy link', system: 'More options' },
  es: { copy: 'Copiar enlace', system: 'Más opciones' }, uk: { copy: 'Скопіювати посилання', system: 'Інші способи' },
};
/** Ways to send a LINK: [{id, label, href}]. 'copy' and 'system' have href '' because they are not addresses: call run() in the tap.
 *  run() exists on every entry and works everywhere. Messenger, Viber and SMS open an app, so they are offered on phones only. */
export function targets(url, text = '', { lang, mobile } = {}) {
  url = String(url); text = String(text).trim();
  const w = WORDS[lang || (globalThis.document && document.documentElement.lang || '').slice(0, 2)] || WORDS.en, both = text ? text + ' ' + url : url;
  const phone = mobile !== undefined ? mobile : IS_IOS || /Android|Mobile/i.test(nav.userAgent || '');
  const web = (id, label, href) => ({ id, label, href, run() { const a = document.createElement('a'); a.href = href; if (/^https:/.test(href)) a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.append(a); a.click(); a.remove(); return Promise.resolve('opened'); } });
  return [
    phone && web('messenger', 'Messenger', 'fb-messenger://share?link=' + enc(url)),
    web('whatsapp', 'WhatsApp', 'https://wa.me/?text=' + enc(both)),
    web('facebook', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)),
    web('telegram', 'Telegram', 'https://t.me/share/url?url=' + enc(url) + (text ? '&text=' + enc(text) : '')),
    phone && web('viber', 'Viber', 'viber://forward?text=' + enc(both)),
    phone && web('sms', 'SMS', 'sms:' + (IS_IOS ? '&' : '?') + 'body=' + enc(both)),
    { id: 'copy', label: w.copy, href: '', run: () => copy(url).then(ok => (ok ? 'copied' : 'failed')) },
    canShareLink() && { id: 'system', label: w.system, href: '', run: () => shareLink(url, text) },
  ].filter(Boolean);
}
