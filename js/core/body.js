// body.js — pose, hands, face and person mask (MediaPipe Tasks Vision, on the phone, nothing leaves it).
// createBody() -> { load(kind,{num}?) -> Promise<boolean>, tick(el, frame, nowMs), latest(), detectOnce(source, kind) -> Promise<result|null>,
//                   unload(kind?), ready(kind), info }
// load() never rejects: false = this phone or connection cannot do it, the magic carries on with touch.
// Everything goes through a small upright 2D canvas that already holds the mirrored, cropped picture. So coordinates match the screen
// by construction, and no camera texture is handed to the GPU directly (iOS 26 can deliver those frames rotated).
import { asset, bus, cropOf } from '../contract.js';

const DIR = 'vendor/mediapipe/';
const KINDS = {
  //         class             model                          Hz  short side of the input picture
  pose:   { cls: 'PoseLandmarker', model: 'pose_landmarker_lite.task', hz: 14, side: 256, num: 1 },
  hands:  { cls: 'HandLandmarker', model: 'hand_landmarker.task', hz: 15, side: 320, num: 2 },
  face:   { cls: 'FaceLandmarker', model: 'face_landmarker.task', hz: 15, side: 320, num: 4 },
  selfie: { cls: 'ImageSegmenter', model: 'selfie_segmenter.tflite', hz: 14, side: 256, num: 1 },
};
const FACE_TALL = 1.4;               // the face finder sees a 128 px square: on a tall screen look at the upper middle, so friends further away are found too
const ONCE_LONG = 720;               // long side of the canvas for detectOnce
const STALE_MS = 1200;               // older results are dropped: better nothing than a frozen ghost
const LOAD_MS = 60e3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function sizeOf(s) {
  if (!s) return [0, 0];
  if ('videoWidth' in s) return s.readyState >= 2 ? [s.videoWidth, s.videoHeight] : [0, 0];
  return [s.naturalWidth || s.displayWidth || s.width || 0, s.naturalHeight || s.displayHeight || s.height || 0];
}

/* The bundled library reports usage statistics to a foreign address (once a minute and on close). This app promises that nothing
   leaves the phone, so exactly that one address is answered here and never reached. Everything else passes through untouched. */
let blocked = 0;
function muteTelemetry() {
  const real = globalThis.fetch;
  if (!real || real.xiiGuard) return;
  const guard = function (input, init) {
    const url = typeof input === 'string' ? input : input && (input.url || input.href) || '';
    if (/^https?:\/\/odml\.pa\.googleapis\.com\//i.test(url)) { blocked++; return Promise.resolve(new Response(null, { status: 204 })); }
    return real.call(globalThis, input, init);
  };
  guard.xiiGuard = true;
  globalThis.fetch = guard;
}
/* The wasm runtime writes its harmless INFO/W0000 lines with console.error. It binds that function while it starts, so a filter
   is needed only during start; real errors still pass. */
async function quietStart(fn) {
  const real = console.error;
  const filter = (...a) => /^\s*(INFO:|[IW]\d{4}\b|WARNING:)/.test(String(a[0])) ? console.debug(...a) : real.apply(console, a);
  console.error = filter;
  try { return await fn(); } finally { if (console.error === filter) console.error = real; }
}

async function download(url, onProgress, signal) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw Error('HTTP ' + r.status);
  const total = +r.headers.get('content-length') || 0;
  if (!total || !r.body || !r.body.getReader || r.headers.get('content-encoding')) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), buf = new Uint8Array(total); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > total) throw Error('length'); buf.set(value, n); n += value.length; onProgress(n / total); }
  if (n !== total) throw Error('length');
  return buf;
}

/** 0 = fist, 1 = open palm. Distance finger tip - wrist against the size of the palm, in 3D, so a hand turned away still counts. */
export function handOpen(w) {
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  const palm = (d(w[0], w[5]) + d(w[0], w[9]) + d(w[0], w[17])) / 3;
  if (!(palm > 0)) return 0;
  const r = (d(w[0], w[8]) + d(w[0], w[12]) + d(w[0], w[16]) + d(w[0], w[20])) / 4 / palm;
  return clamp((r - 1.1) / 0.75, 0, 1);
}

export function createBody(opts = {}) {
  const tasks = {};                  // kind -> { task, mode, delegate, side, num, last, ms, fails, busy }
  const loading = {};                // kind -> Promise<boolean>
  const pads = {};                   // canvas per purpose
  let bundle = null, chain = Promise.resolve(), epoch = 0, stamp = 0, cur = blank(0), maskSeq = 0, maskTurn = 0, cpuOnly = opts.delegate === 'CPU';
  const seen = { pose: -1e9, hands: -1e9, face: -1e9, mask: -1e9 };
  let maskBuf = [null, null];

  function blank(t) { return { t, pose: [], mask: null, hands: [], faces: [] }; }
  const status = (state, kind, progress) => bus.emit('body:status', { state, kind, ...(progress !== undefined && { progress }) });

  /* ───── loading ───── */
  function getBundle() {
    muteTelemetry();
    return bundle || (bundle = import(asset(DIR + 'vision_bundle.mjs')).catch(e => { bundle = null; throw e; }));
  }
  function options(kind, bytes, delegate, num, mode) {
    const o = { baseOptions: { modelAssetBuffer: bytes, delegate }, runningMode: mode };
    if (kind === 'pose') Object.assign(o, { numPoses: num, outputSegmentationMasks: true });
    else if (kind === 'hands') o.numHands = num;
    else if (kind === 'face') Object.assign(o, { numFaces: num, outputFaceBlendshapes: true });
    else Object.assign(o, { outputConfidenceMasks: true, outputCategoryMask: false });
    return o;
  }
  async function create(kind, num, me, mode) {
    const K = KINDS[kind], ac = new AbortController(), timer = setTimeout(() => ac.abort(), LOAD_MS);
    try {
      const [B, bytes] = await Promise.all([getBundle(), download(asset('models/' + K.model), p => status('loading', kind, p * 0.9), ac.signal)]);
      const fileset = { wasmLoaderPath: asset(DIR + 'wasm/vision_wasm_internal.js'), wasmBinaryPath: asset(DIR + 'wasm/vision_wasm_internal.wasm') };
      const probe = document.createElement('canvas'); probe.width = probe.height = 64;
      const pg = probe.getContext('2d'); pg.fillStyle = '#777'; pg.fillRect(0, 0, 64, 64);
      let err = null;
      for (const delegate of cpuOnly ? ['CPU'] : ['GPU', 'CPU']) {
        if (me !== epoch) return false;
        let task = null;
        try {
          await quietStart(async () => {
            task = await B[K.cls].createFromOptions(fileset, options(kind, bytes.slice(), delegate, num, mode));
            const e = { task, mode };                          // first run compiles shaders; do it now, and learn here whether it works at all
            infer(kind, e, probe);
          });
          if (me !== epoch) { close(task); return false; }
          tasks[kind] = { task, mode, delegate, num, side: K.side, last: -1e9, ms: 0, fails: 0, busy: false };
          status('ready', kind, 1);
          return true;
        } catch (e) { err = e; close(task); }
      }
      throw err || Error('no delegate');
    } finally { clearTimeout(timer); }
  }
  /** @returns {Promise<boolean>} */
  function load(kind, { num, mode = 'VIDEO' } = {}) {
    const K = KINDS[kind];
    if (!K) return Promise.resolve(false);
    if (tasks[kind]) return Promise.resolve(true);
    if (loading[kind]) return loading[kind];
    const me = epoch;
    status('loading', kind, 0);
    const run = () => me !== epoch ? false : create(kind, clamp(num || K.num, 1, 4), me, mode);
    const p = chain.then(run).catch(e => {                       // one at a time: the runtime starts through a global variable
      console.info('body:', kind, e && e.message || e);
      if (me === epoch) status('error', kind);
      return false;
    }).then(ok => { if (loading[kind] === p) delete loading[kind]; return ok; });
    loading[kind] = p; chain = p;
    return p;
  }
  function close(task) { if (task) try { task.close(); } catch (e) { /* already gone */ } }

  /* ───── inference ───── */
  function infer(kind, T, canvas) {
    stamp = Math.max(stamp + 1, Math.round(performance.now()));     // must grow strictly
    const video = T.mode === 'VIDEO';
    if (kind === 'selfie') return video ? T.task.segmentForVideo(canvas, stamp) : T.task.segment(canvas);
    return video ? T.task.detectForVideo(canvas, stamp) : T.task.detect(canvas);
  }
  function pad(name, w, h) {
    let g = pads[name];
    if (!g) {
      const c = document.createElement('canvas');
      g = c.getContext('2d', { willReadFrequently: true, alpha: false }); if (!g) return null;
      pads[name] = g;
    }
    if (g.canvas.width !== w || g.canvas.height !== h) { g.canvas.width = w; g.canvas.height = h; }
    g.imageSmoothingQuality = 'medium';
    return g;
  }
  /** Soft alpha mask from one or more float masks; `soft` mixes in the previous one against flicker. */
  function toMask(list, keep) {
    const m0 = list[0]; if (!m0) return null;
    const w = m0.width, h = m0.height, n = w * h, i = maskTurn ^= keep ? 1 : 0;
    let out = keep && maskBuf[i] && maskBuf[i].length === n ? maskBuf[i] : new Uint8Array(n);
    const old = keep && cur.mask && cur.mask.w === w && cur.mask.h === h ? cur.mask.data : null;
    for (let k = 0; k < list.length; k++) {
      const f = list[k].getAsFloat32Array();
      if (k === 0) for (let j = 0; j < n; j++) { const v = f[j] * 255; out[j] = v > 254.5 ? 255 : v > 0 ? v + 0.5 : 0; }
      else for (let j = 0; j < n; j++) { const v = f[j] * 255; if (v > out[j]) out[j] = v > 255 ? 255 : v; }
    }
    if (old && old !== out) for (let j = 0; j < n; j++) out[j] = (out[j] * 3 + old[j] + 2) >> 2;
    if (keep) maskBuf[i] = out;
    return { data: out, w, h, seq: ++maskSeq };
  }
  /** MediaPipe result (0..1, y down) -> our shapes. map = [ax, bx, ay, by]: x' = ax*x+bx, y' = ay*y+by */
  function convert(kind, r, m, into, mirrored, keep) {
    const X = x => m[0] * x + m[1], Y = y => m[2] * y + m[3];
    if (kind === 'pose') {
      into.pose = r.landmarks.map(l => { const p = new Float32Array(99); for (let i = 0; i < 33; i++) { const q = l[i]; p[i * 3] = X(q.x); p[i * 3 + 1] = Y(q.y); p[i * 3 + 2] = q.visibility === undefined ? 1 : q.visibility; } return { p }; });
      let mask = null;
      const list = r.segmentationMasks || [];
      try { if (list.length) mask = toMask(list, keep); } catch (e) { if (!convert.warned) { convert.warned = true; console.info('body mask:', e.message); } }
      if (!tasks.selfie || mask) into.mask = mask;
    } else if (kind === 'hands') {
      into.hands = r.landmarks.map((l, k) => {
        const p = new Float32Array(42); for (let i = 0; i < 21; i++) { p[i * 2] = X(l[i].x); p[i * 2 + 1] = Y(l[i].y); }
        const side = ((r.handedness || r.handednesses || [])[k] || [])[0], name = side && side.categoryName;
        // the model names the hand of an unmirrored picture; a mirrored one swaps the names
        const w = r.worldLandmarks && r.worldLandmarks[k];
        return { p, left: (name === 'Left') !== !!mirrored, open: handOpen(w || l), score: side ? side.score : 0 };
      });
    } else if (kind === 'face') {
      into.faces = r.faceLandmarks.map((l, k) => {
        let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
        for (let i = 0; i < 468; i++) { const q = l[i]; if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; }
        const b = {}; const cat = r.faceBlendshapes && r.faceBlendshapes[k]; if (cat) for (const c of cat.categories) b[c.categoryName] = c.score;
        const ax = X(x0), bx = X(x1), ay = Y(y0), by = Y(y1);
        return {
          box: [Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)],
          jaw: b.jawOpen || 0, pucker: b.mouthPucker || 0, smile: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2,
          mouth: [X((l[13].x + l[14].x) / 2), Y((l[13].y + l[14].y) / 2)],
        };
      });
    } else {
      const ms = r.confidenceMasks || [];
      into.mask = ms.length ? toMask([ms[ms.length - 1]], keep) : null;     // one mask = the person; with two the last one is
    }
  }
  function release(r) {
    try { if (r && r.close) r.close(); else for (const m of [...(r && r.segmentationMasks || []), ...(r && r.confidenceMasks || [])]) m.close(); } catch (e) { /* freed already */ }
  }

  /* ───── per frame: at most one inference ───── */
  function tick(el, frame, nowMs = performance.now()) {
    try {
      expire(nowMs);
      const [w, h] = sizeOf(el);
      if (!w || !h || !frame || document.hidden) return;
      let pick = null, due = 0;
      for (const k in tasks) {
        const T = tasks[k]; if (T.busy) continue;
        const gap = Math.max(1000 / KINDS[k].hz, T.ms * 2.2), late = (nowMs - T.last) / gap;      // a slow phone gets fewer results, not fewer frames
        if (late >= 1 && late > due) { due = late; pick = k; }
      }
      if (!pick) return;
      const T = tasks[pick];
      T.last = nowMs;
      if (T.mode !== 'VIDEO') { setMode(pick, 'VIDEO'); return; }
      const t0 = performance.now(), v = frame.view, s = T.side / Math.min(v[0], v[1]);
      const vh = pick === 'face' ? Math.min(v[1], v[0] * FACE_TALL) : v[1], y0 = clamp(v[1] * 0.58 - vh / 2, 0, v[1] - vh);     // part of the view, bottom edge
      const g = pad('live', Math.round(v[0] * s), Math.round(vh * s)); if (!g) return;
      const W = g.canvas.width, H = g.canvas.height, c = cropOf(frame.fit, w, h);
      c.sy += c.sh * (v[1] - y0 - vh) / v[1]; c.sh *= vh / v[1];
      g.setTransform(frame.mirror ? -1 : 1, 0, 0, 1, frame.mirror ? W : 0, 0);
      g.drawImage(el, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H);
      let r = null;
      try {
        r = infer(pick, T, g.canvas);
        const next = { ...cur, t: nowMs };
        convert(pick, r, [v[0], 0, -vh, y0 + vh], next, frame.mirror, true);
        cur = next; T.fails = 0;
        seen[pick === 'selfie' ? 'mask' : pick] = nowMs; if (pick === 'pose' && cur.mask) seen.mask = nowMs;
      } catch (e) { broken(pick, e); } finally { release(r); }
      const ms = performance.now() - t0; T.ms = T.ms ? T.ms + (ms - T.ms) * 0.2 : ms;
    } catch (e) { if (!tick.warned) { tick.warned = true; console.info('body.tick', e && e.message); } }
  }
  function expire(now) {
    const o = {};
    if (cur.pose.length && now - seen.pose > STALE_MS) o.pose = [];
    if (cur.hands.length && now - seen.hands > STALE_MS) o.hands = [];
    if (cur.faces.length && now - seen.face > STALE_MS) o.faces = [];
    if (cur.mask && now - seen.mask > STALE_MS) o.mask = null;
    for (const k in o) { cur = { ...cur, ...o }; break; }
  }
  function broken(kind, e) {                                   // three failures in a row: the GPU went away, start again on the CPU
    const T = tasks[kind]; console.info('body', kind, e && e.message);
    if (!T || ++T.fails < 3) return;
    close(T.task); delete tasks[kind];
    if (T.delegate === 'GPU') { cpuOnly = true; load(kind, { num: T.num }); } else status('error', kind);
  }
  function setMode(kind, mode) {
    const T = tasks[kind];
    if (!T || T.mode === mode) return Promise.resolve(!!T);
    T.busy = true;
    return Promise.resolve(quietStart(() => T.task.setOptions({ runningMode: mode }))).then(() => { T.mode = mode; T.busy = false; return true; },
      e => { T.busy = false; broken(kind, e); return false; });
  }

  /** Still picture or one moment of an imported video. Coordinates 0..1, y DOWN, not mirrored. null = could not look. */
  let onceChain = Promise.resolve();
  function detectOnce(source, kind) {
    const job = onceChain.then(async () => {
      const [w, h] = sizeOf(source);
      if (!w || !h || !await load(kind, { mode: 'IMAGE' })) return null;
      if (!await setMode(kind, 'IMAGE')) return null;
      const T = tasks[kind]; if (!T) return null;
      const out = blank(performance.now());
      T.busy = true; T.last = performance.now();
      const look = (x, y, cw, ch) => {                         // one part of the picture
        const k = Math.min(1, ONCE_LONG / Math.max(cw, ch)), g = pad('once', Math.max(1, Math.round(cw * k)), Math.max(1, Math.round(ch * k)));
        let r = null;
        try { g.drawImage(source, x, y, cw, ch, 0, 0, g.canvas.width, g.canvas.height); r = infer(kind, T, g.canvas); convert(kind, r, [cw / w, x / w, ch / h, y / h], out, false, false); }
        finally { release(r); }
        return out.faces.length + out.hands.length > 0;
      };
      try {
        const found = look(0, 0, w, h);
        if (!found && (kind === 'face' || kind === 'hands')) {   // small in a wide picture: look closer, square by square
          const m = Math.min(w, h), all = { faces: [], hands: [] };
          for (const side of [m, m * 0.62]) {
            const nx = Math.max(1, Math.ceil((w - side) / (side * 0.6)) + 1), ny = Math.max(1, Math.ceil((h - side) / (side * 0.6)) + 1);
            for (let a = 0; a < nx; a++) for (let b = 0; b < ny && nx * ny <= 12; b++) {
              if (!look(nx > 1 ? (w - side) * a / (nx - 1) : 0, ny > 1 ? (h - side) * b / (ny - 1) : 0, side, side)) continue;
              for (const f of out.faces) if (!all.faces.some(o => Math.hypot(o.mouth[0] - f.mouth[0], o.mouth[1] - f.mouth[1]) < f.box[2] * 0.5)) all.faces.push(f);
              for (const f of out.hands) if (!all.hands.some(o => Math.hypot(o.p[18] - f.p[18], o.p[19] - f.p[19]) < 0.06)) all.hands.push(f);
            }
            if (all.faces.length + all.hands.length) break;
          }
          out.faces = all.faces; out.hands = all.hands;
        }
        return out;
      } catch (e) { broken(kind, e); return null; }
      finally { T.busy = false; }
    }).catch(() => null);
    onceChain = job;
    return job;
  }

  /** Frees the models (all, or one kind). Call it when the magic closes. */
  function unload(kind) {
    if (kind) { const T = tasks[kind]; if (T) { close(T.task); delete tasks[kind]; } const o = blank(cur.t); cur = { ...cur, ...(kind === 'pose' ? { pose: o.pose, mask: tasks.selfie ? cur.mask : null } : kind === 'hands' ? { hands: [] } : kind === 'face' ? { faces: [] } : { mask: null }) }; return; }
    epoch++;
    for (const k in tasks) { close(tasks[k].task); delete tasks[k]; }
    for (const k in loading) delete loading[k];
    for (const k in pads) { pads[k].canvas.width = pads[k].canvas.height = 0; delete pads[k]; }
    cur = blank(0); maskBuf = [null, null];
  }

  return {
    load, tick, detectOnce, unload,
    latest: () => cur,
    ready: kind => !!tasks[kind],
    /** diagnostics */
    get info() { const o = { blocked }; for (const k in tasks) o[k] = { delegate: tasks[k].delegate, ms: +tasks[k].ms.toFixed(1), mode: tasks[k].mode }; return o; },
  };
}
