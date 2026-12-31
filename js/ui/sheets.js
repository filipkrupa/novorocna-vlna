// sheets.js — every dialog of the house: intro, questions, writing, result, settings, browser help (owner D).
import { LANGS } from '../contract.js';
import { $, el, btn, icon } from './dom.js';
const NAMES = { sk: 'Slovenčina', en: 'English', es: 'Español', uk: 'Українська' };

/** h: {t(key,vars), share() module, audio(), onOpen(open:boolean), toast(text), appUrl()} */
export function createSheets(h) {
  const t = (k, v) => h.t(k, v), dlg = $('sheet'), body = $('sheetBody');
  let closed = null, urls = [], media = null, openedAt = 0;
  dlg.addEventListener('cancel', e => { e.preventDefault(); if (dlg.dataset.lock !== '1') close(null); });
  dlg.addEventListener('click', e => { if (e.target === dlg && dlg.dataset.lock !== '1' && performance.now() - openedAt > 400) close(null); });       // the click that belongs to the opening tap does not count
  const fit = () => { const v = visualViewport; if (v) dlg.style.setProperty('--kb', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'); };
  self.visualViewport?.addEventListener('resize', fit); self.visualViewport?.addEventListener('scroll', fit);
  /** One dialog at a time; a new one ends the previous with null. */
  function open(kind, kids, { lock = false, label } = {}) {
    if (closed) close(null);
    dlg.className = kind; dlg.dataset.lock = lock ? '1' : ''; if (label) dlg.setAttribute('aria-label', label); body.replaceChildren(...kids.filter(Boolean)); body.scrollTop = 0; fit();
    return new Promise(ok => { closed = ok; openedAt = performance.now(); if (!dlg.open) dlg.showModal(); h.onOpen(true); (body.querySelector('[data-first]') || body.querySelector('h2'))?.focus({ preventScroll: true }); });
  }
  function close(v) {
    const c = closed; closed = null; if (media) { media.pause?.(); media.removeAttribute('src'); media = null; } if (dlg.open) dlg.close(); for (const u of urls) URL.revokeObjectURL(u); urls = [];
    body.replaceChildren(); if (c) { h.onOpen(false); c(v); }
  }
  const title = s => el('h2', { tabindex: '-1', text: s }), para = (s, c) => s && el('p', { class: c, text: s });
  const x = () => el('button', { type: 'button', class: 'x', 'aria-label': t('close'), on: { click: () => close(null) } }, icon('close'));

  function filePart(file, hasAudio) { // preview + share + save; share runs synchronously inside the tap
    const S = h.share(), video = !file.type.startsWith('image/'), url = URL.createObjectURL(file); urls.push(url);
    const m = el(video ? 'video' : 'img', { class: 'clip', src: url }); if (video) { m.muted = m.loop = m.autoplay = m.controls = m.playsInline = true; m.setAttribute('playsinline', ''); m.setAttribute('muted', ''); media = m; m.play?.().catch(() => {}); if (hasAudio) m.onvolumechange = () => { try { h.audio().level(m.muted ? 1 : 0); } catch (e) { /* no sound */ } }; } else m.alt = t('yourPhoto');
    let can = false; try { can = S.canShare ? S.canShare(file) : !!S.shareFile; } catch (e) { /* no sheet */ }
    const ios = !!S.IS_IOS, note = el('p', { class: 'note', role: 'status', text: can ? t('shareHint') : '' });
    const after = r => { note.textContent = r === 'shared' ? t('done') : r === 'downloaded' ? t('saveHint') : can ? t('shareHint') : ''; };
    const share = () => { Promise.resolve(S.shareFile(file)).then(after, () => after('')); };
    const save = () => { if (ios && can) { note.textContent = t('iosSave'); share(); } else { S.downloadFile(file); after('downloaded'); } };
    return { media: m, row: el('div', { class: 'row' }, can && btn(t('share'), share, 'btn', 'share'), btn(t('save'), save, can ? 'btn ghost' : 'btn', 'save')), note };
  }
  function linkPart(url, text, head) {
    const S = h.share(), note = el('p', { class: 'note', role: 'status' }); let list = []; try { list = S.targets(url, text || '', { lang: document.documentElement.lang }) || []; } catch (e) { /* none */ }
    const say = r => { if (r === 'copied') note.textContent = t('copied'); else if (r === 'failed') { note.textContent = t('noCopy') + ' '; note.append(el('span', { class: 'raw', text: url })); } };
    const sys = list.find(q => q.id === 'system'), chips = list.filter(q => q !== sys);
    return el('section', { class: 'link' }, el('h3', { text: head || t('sendLink') }), sys && btn(t('send'), () => Promise.resolve(sys.run()).then(say), 'btn', 'send'),
      el('div', { class: 'chips' }, ...chips.map(q => el('button', { type: 'button', class: 'chip', text: q.id === 'copy' ? t('copy') : q.label, on: { click: () => Promise.resolve(q.run()).then(say) } }))), note);
  }
  const api = {
    close, get open() { return !!closed; },
    /** go(useDevices) is called straight inside the tap; the sheet stays with "waiting" until the caller closes it. */
    intro({ hour, title: ti, line, why, allow, skip, pic, go }) {
      const press = use => { body.querySelectorAll('button').forEach(b => { b.disabled = true; }); main.lastElementChild.textContent = t(use && why ? 'wait' : 'loading'); go(use); };
      const main = btn(allow, () => press(true)); main.dataset.first = '';
      return open('intro', [x(), el('div', { class: 'head' }, pic, el('div', {}, el('p', { class: 'num', text: hour || '' }), title(ti))), para(line, 'lead'), para(why, 'why'), el('div', { class: 'row' }, main, skip && btn(skip, () => press(false), 'btn ghost'))], { label: ti });
    },
    ask: ({ title: ti, line, yes, no }) => open('ask', [title(ti), para(line, 'lead'), el('div', { class: 'row' }, btn(yes || t('yes'), () => close(true)), btn(no || t('no'), () => close(false), 'btn ghost'))], { label: ti }).then(v => v === true),
    compose({ placeholder = '', max = 40, photo = false, value = '' } = {}) {
      let file = null; const inp = el('input', { type: 'text', maxlength: String(max), placeholder, 'aria-label': placeholder || t('send'), enterkeyhint: 'send', autocomplete: 'off', 'data-first': '' }); inp.value = String(value).slice(0, max);
      const chip = el('button', { type: 'button', class: 'chip', hidden: true, 'aria-label': t('removePhoto'), on: { click: () => { file = null; chip.hidden = true; sync(); } } });
      const send = el('button', { type: 'button', class: 'round send', 'aria-label': t('send'), on: { click: () => fin() } }, icon('send'));
      const pick = el('input', { type: 'file', accept: 'image/*', hidden: true, on: { change: () => { file = pick.files[0] || null; if (file) { const u = URL.createObjectURL(file); urls.push(u); chip.replaceChildren(el('img', { src: u, alt: '' }), icon('close')); chip.hidden = false; } sync(); } } });
      const sync = () => { send.disabled = !inp.value.trim() && !file; }, fin = () => { if (!send.disabled) close({ text: inp.value.trim(), file }); };
      inp.addEventListener('input', sync); inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); fin(); } }); sync();
      const p = open('compose', [chip, el('div', { class: 'write' }, photo && el('button', { type: 'button', class: 'round', 'aria-label': t('addPhoto'), on: { click: () => pick.click() } }, icon('image')), inp, send), pick], { label: placeholder || t('send') }); inp.focus(); return p;
    },
    /** r = ctx.ui.result argument; clip = {file, hasAudio}|Promise|null; resolves 'again' | 'clock' | null */
    result(r, clip) {
      const slot = el('div', { class: 'slot' }), rows = el('div', { class: 'fileRow' });
      const put = c => { if (!c?.file) { slot.remove(); return; } const f = filePart(c.file, c.hasAudio); slot.replaceChildren(f.media); rows.replaceChildren(f.row, f.note); };
      if (clip && clip.then) { slot.append(el('p', { class: 'wait', text: t('making') })); } else put(clip);
      const p = open('result', [x(), el('div', { class: 'cols' }, slot, el('div', { class: 'txt' }, title(r.title || t('done')), para(r.line, 'lead'), rows)), r.link && linkPart(r.link, r.linkText, r.linkTitle),
        el('div', { class: 'row end' }, ...(r.extra || []).map(e => btn(e.label, () => { if (e.keep) { e.on?.(); return; } close('extra'); e.on?.(); }, 'btn ghost')), r.again !== false && btn(typeof r.againText === 'string' ? r.againText : t('again'), () => close('again'), 'btn ghost'), btn(t('toClock'), () => close('clock'), r.link ? 'btn ghost' : 'btn ghost'))], { label: r.title });
      const mine = closed; if (clip && clip.then) clip.then(c => { if (closed === mine) put(c); }, () => { if (closed === mine) put(null); });
      return p;
    },
    preview: ({ file, hasAudio, link, linkText }) => { if (dlg.open) close(null); const f = filePart(file, hasAudio); return open('result', [x(), el('div', { class: 'cols' }, el('div', { class: 'slot' }, f.media), el('div', { class: 'txt' }, title(t(file.type.startsWith('image/') ? 'yourPhoto' : 'yourClip')), f.row, f.note)), link && linkPart(link, linkText)]); },
    language(now, pick) { return open('ask', [title(t('language')), el('div', { class: 'langs' }, ...LANGS.map(l => el('button', { type: 'button', class: 'btn' + (l === now ? '' : ' ghost'), lang: l, 'aria-pressed': String(l === now), text: NAMES[l], on: { click: () => { close(l); pick(l); } } })))]); },
    about(opt) { const S = h.share(); return open('about', [x(), title(t('about')), para(t('privacy')), para(t('offline')), para(t('safety')), linkPart(h.appUrl(), t('shareAppText'), t('shareApp')), opt.any && btn(t('reset'), () => { close(null); opt.reset(); }, 'btn ghost'), para('by Filip K. IMMPIX', 'sig')]); },
    help(url) { // in-app browsers: Instagram, TikTok, Messenger …
      const S = h.share(), ios = S.IS_IOS ?? /iPhone|iPad/.test(navigator.userAgent), b = ios ? 'Safari' : 'Chrome', note = el('p', { class: 'note', role: 'status' });
      const href = ios ? 'x-safari-' + url : 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
      const plain = !url.includes('#');                      // the fragment (a gift) cannot travel inside an Android intent: only copying keeps it
      return open('ask', [x(), title(t('helpTitle')), para(t('helpLine', { b }), 'lead'), el('div', { class: 'row' }, (ios || plain) && btn(t('openIn', { b }), () => { location.href = href; }), btn(t('copy'), () => Promise.resolve(S.copy(url)).then(ok => { note.textContent = ok ? t('copied') : t('noCopy') + ' ' + url; }), 'btn ghost', 'link'), btn(t('without'), () => close(null), 'btn ghost')), para(t('helpMenu', { b }), 'why'), note]);
    },
    pickFile: accept => new Promise(ok => { const i = el('input', { type: 'file', accept: accept || '', hidden: true }); let end = f => { end = () => {}; i.remove(); ok(f); }; i.addEventListener('change', () => end(i.files[0] || null)); i.addEventListener('cancel', () => end(null)); document.body.append(i); i.click(); }),
  };
  return api;
}
