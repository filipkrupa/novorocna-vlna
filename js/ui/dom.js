// dom.js — tiny DOM helpers and line icons (owner D). Text always goes through textContent.
export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const k in props) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'on') for (const t in v) n.addEventListener(t, v[t]);
    else if (k in n && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter(x => x != null && x !== false)); return n;
}
const P = {
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 13l4 4L19 7',
  sound: 'M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11', mute: 'M4 10v4h3.5L12 18V6L7.5 10zM16 9.5l5 5M21 9.5l-5 5',
  moon: 'M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z', globe: 'M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17',
  info: 'M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM12 11v5.5M12 7.6v.4', photo: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10a3.3 3.3 0 100 6.6 3.3 3.3 0 000-6.6z',
  share: 'M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9h14v-9h-1', save: 'M12 4v11M8 11.5l4 4 4-4M5 19.5h14', link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  send: 'M5 12h13M13 6.5l5.5 5.5-5.5 5.5', image: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 3-3L20 17M15.5 9.2v.1',
};
export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', P[name] || ''); s.append(p); return s;
}
export const btn = (label, on, cls = 'btn', ic) => el('button', { type: 'button', class: cls, on: { click: on } }, ic && icon(ic), el('span', { text: label }));
/** Only links a share target may really use. */
export const okHref = h => typeof h === 'string' && /^(https:|sms:|viber:|fb-messenger:|whatsapp:|tg:|mailto:)/i.test(h);
