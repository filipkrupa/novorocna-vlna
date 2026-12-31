// sw.js — offline (owner D). Shell: network first, so a new version arrives at once; cache when there is no (or a very slow) signal.
// models/ and vendor/: cache first, stored on first use. Bump SHELL_V when files disappear, HEAVY_V when a heavy file changes.
const SHELL_V = 'dvanast-23eefc31ef', HEAVY_V = 'dvanast-velke-1', SLOW = 4000, ROOT = new URL('./', self.location).href;
const G = ['obloha', 'ohnostroj', 'stretnutie', 'pozdrav', 'dirigent', 'sosovica', 'pozy', 'uvas', 'spev', 'siatie', 'kruh', 'polnoc', 'polnoc-data'].map(x => `js/games/${x}.js`);
const CORE = ['scene', 'fx', 'genome', 'gl', 'camera', 'world', 'body', 'clip', 'share', 'link', 'audio', 'mic', 'i18n', 'shape', 'drones', 'perception/const', 'perception/geom', 'perception/heur', 'perception/seg', 'perception/seg.worker', 'perception/skyfix', 'worklets/tap.worklet'].map(x => `js/core/${x}.js`);
const UI = ['clock', 'dom', 'hud', 'pictures', 'sheets', 'standins', 'strings'].map(x => `js/ui/${x}.js`);
const SHELL = ['./', 'css/app.css', 'manifest.webmanifest', 'icon-192.png', 'js/app.js', 'js/contract.js', ...UI, ...CORE, ...G, 'ar/', ...['app', 'city', 'render', 'text', 'place'].map(x => `ascii/${x}.js`), 'ascii/ascii.css'];
let slowUntil = 0;                       // page came from the cache -> its scripts too for a while, never half old, half new

self.addEventListener('install', e => e.waitUntil(caches.open(SHELL_V).then(c => Promise.allSettled(SHELL.map(async p => { const r = await fetch(ROOT + p, { cache: 'no-cache' }); if (r.ok) await c.put(ROOT + p, r); }))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('dvanast') && k !== SHELL_V && k !== HEAVY_V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(ROOT) || q.headers.has('range')) return;
  const p = new URL(q.url).pathname.slice(new URL(ROOT).pathname.length); e.respondWith(/^(models|vendor)\//.test(p) ? heavy(e, q, p) : shell(e, q, p === 'index.html' ? './' : p === 'ar/index.html' ? 'ar/' : p || './'));
});
async function heavy(e, q, p) {
  const h = await caches.open(HEAVY_V), hit = await h.match(ROOT + p); if (hit) return hit;
  const r = await fetch(q); if (r.status === 200) { const k = r.clone(); e.waitUntil(h.put(ROOT + p, k).catch(() => {})); } return r;   // put() rejects when the body breaks off or the disk is full: nothing is stored
}
async function shell(e, q, p) {
  const c = await caches.open(SHELL_V), key = ROOT + p, nav = q.mode === 'navigate';
  if (nav) slowUntil = 0; else if (Date.now() < slowUntil) { const r = await c.match(key); if (r) return r; }
  const net = fetch(q.url, { cache: 'no-cache' }); e.waitUntil(net.then(r => (r.ok && !r.redirected ? c.put(key, r.clone()) : 0)).catch(() => {}));
  let timer; const late = new Promise(ok => { timer = setTimeout(ok, SLOW, null); }), r = await Promise.race([net.then(x => x.clone(), () => null), late]); clearTimeout(timer);
  if (r && r.status < 500) return r; const old = await c.match(key); if (old) { slowUntil = Date.now() + 15000; return old; } return r || net;
}
