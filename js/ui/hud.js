// hud.js — everything a magic can say or ask while it plays: texts, score, meter, thumb bar, toast (owner D). HTML, never recorded.
import { $, el } from './dom.js';
export function createHud({ audio, reduced }) {
  const box = { say: $('say'), hint: $('hint'), score: $('score'), meter: $('meter'), act: $('actions'), toast: $('toast') };
  let sayT = 0, toastT = 0, run = 0;
  const show = (n, on) => { n.hidden = !on; };
  const api = {
    say(text, { ms = 2200, big = false } = {}) { clearTimeout(sayT); const t = text == null ? '' : String(text); box.say.textContent = t; box.say.classList.toggle('big', !!big); show(box.say, !!t); if (t) { box.say.style.animation = 'none'; void box.say.offsetWidth; box.say.style.animation = ''; } if (t && ms > 0 && ms < 1e6) sayT = setTimeout(() => show(box.say, false), ms); },
    hint(text) { const t = text ? String(text) : ''; if (box.hint.textContent !== t) box.hint.textContent = t; show(box.hint, !!t); },
    score(text) { const t = text == null ? '' : String(text); if (box.score.textContent !== t) box.score.textContent = t; show(box.score, !!t); },
    meter(v) { const on = v != null && Number.isFinite(+v); show(box.meter, on); if (on) box.meter.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, +v)).toFixed(3)})`; },
    actions(list) { box.act.replaceChildren(...(list || []).slice(0, 4).map(a => el('button', { type: 'button', class: 'btn' + (a.primary ? '' : ' ghost'), text: a.label, 'data-id': a.id, on: { click: () => { try { a.on?.(a.id); } catch (e) { console.error(e); } } } }))); show(box.act, !!(list && list.length)); },
    toast(text, ms = 3600) { clearTimeout(toastT); const t = text ? String(text) : ''; box.toast.textContent = t; show(box.toast, !!t); if (t) toastT = setTimeout(() => show(box.toast, false), ms); },
    async countdown(n = 3) { const me = run; for (let i = Math.min(12, Math.max(1, n | 0)); i > 0; i--) { if (me !== run) return; api.say(String(i), { ms: 950, big: true }); try { audio().tick(); } catch (e) { /* silent */ } await new Promise(ok => setTimeout(ok, reduced ? 800 : 900)); } if (me === run) api.say(''); },
    clear() { run++; api.say(''); api.hint(null); api.score(null); api.meter(null); api.actions([]); },
  };
  return api;
}
