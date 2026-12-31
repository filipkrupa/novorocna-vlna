// mic.js — listens for level, blowing and a held tone. Owner: C carry.
// The microphone goes into an analyser and nowhere else: nothing is recorded, played back or sent.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const MIN_HZ = 75, MAX_HZ = 1100, CLEAR = .6, HOLD = .3, EVERY = 40;

/** One window of sound -> {rms, hz, clear, low, edge}. Pure, used by the tests. hz is 0 when nothing periodic is there. */
export function analyse(buf, rate) {
  const k = Math.max(1, Math.round(rate / 12000)), n = Math.floor(buf.length / k), r = rate / k, x = analyse.x && analyse.x.length === n ? analyse.x : (analyse.x = new Float32Array(n));
  let mean = 0; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += buf[i * k + j]; x[i] = s / k; mean += x[i]; } mean /= n;
  let e = 0, lowE = 0, lp = 0, lp2 = 0; const a = 1 - Math.exp(-2 * Math.PI * 250 / r);
  for (let i = 0; i < n; i++) { x[i] -= mean; e += x[i] * x[i]; lp += (x[i] - lp) * a; lp2 += (lp - lp2) * a; lowE += lp2 * lp2; }
  const rms = Math.sqrt(e / n); if (rms < .0015) return { rms, hz: 0, clear: 0, low: 0 };
  // normalised autocorrelation; the first peak close to the best one is the tone, not its octave below
  const from = Math.max(2, Math.floor(r / MAX_HZ)), to = Math.min(Math.floor(r / MIN_HZ), n >> 1), c = analyse.c && analyse.c.length === to + 2 ? analyse.c : (analyse.c = new Float32Array(to + 2)), m = n - to - 2;
  let e0 = 0; for (let i = 0; i < m; i++) e0 += x[i] * x[i]; let eL = e0; c[0] = 1;
  for (let L = 1; L <= to + 1; L++) { eL += x[L + m - 1] ** 2 - x[L - 1] ** 2; let s = 0; for (let i = 0; i < m; i++) s += x[i] * x[i + L]; c[L] = s / Math.sqrt(e0 * Math.max(eL, 1e-12) + 1e-18); }
  let L0 = 1; while (L0 <= to && c[L0] > 0) L0++;                         // leave the hill around lag 0; noise has nothing behind it
  let best = 0; for (let L = Math.max(from, L0); L <= to; L++) if (c[L] > best && c[L] >= c[L - 1] && c[L] >= c[L + 1]) best = c[L];
  let hz = 0; if (best > .3) for (let L = Math.max(from, L0); L <= to; L++) if (c[L] >= best * .9 && c[L] >= c[L - 1] && c[L] >= c[L + 1]) { const q = c[L - 1] - 2 * c[L] + c[L + 1], d = q ? .5 * (c[L - 1] - c[L + 1]) / q : 0; hz = r / (L + clamp(d, -.5, .5)); break; }
  return { rms, hz, clear: best, low: lowE / e };
}
/** Turns windows into what the magics ask for. feed(analysis, seconds since the last one). */
export function createEar() {
  let level = 0, blow = 0, hz = 0, held = 0, gap = 0, floor = .004;
  return {
    feed(a, dt) {
      floor += (Math.min(a.rms, .03) - floor) * (a.rms < floor ? .2 : .004);                      // the room's own murmur
      const loud = clamp((20 * Math.log10(Math.max(a.rms, 1e-5)) + 50) / 40, 0, 1); level += (loud - level) * (loud > level ? .6 : .2);
      const tone = a.clear > CLEAR && a.hz && a.rms > Math.max(.004, floor * 1.6), same = tone && (!hz || Math.abs(Math.log2(a.hz / hz)) < .2);
      if (same) { hz = hz ? hz * (a.hz / hz) ** .5 : a.hz; held += dt; gap = 0; }
      else if ((gap += dt) > .16) { hz = tone ? a.hz : 0; held = 0; gap = 0; }                    // a breath or a consonant shorter than this does not break the tone
      // breath on the microphone: strong, deep, turbulent
      const b = clamp((a.rms - Math.max(.02, floor * 2.5)) / .1, 0, 1) * clamp((.85 - a.clear) / .35, 0, 1) * clamp((a.low - .18) / .3, 0, 1);
      blow += (b - blow) * (b > blow ? .22 : .3);
    },
    rest() { level = blow = hz = held = 0; },
    get level() { return level; }, get blow() { return blow < .03 ? 0 : blow; },
    get pitch() { return held >= HOLD ? hz : 0; }, get steady() { return held >= HOLD ? held : 0; },
  };
}

/** start() in a tap -> Promise<boolean> (false = refused or missing; `error` says 'denied' | 'none' | 'busy' | 'unsupported'). */
export function createMic(audio) {
  const ear = createEar(); let stream = null, nodes = [], timer = 0, starting = null, run = 0, error = null, buf = null;
  function close() {
    clearInterval(timer); timer = 0; for (const n of nodes) { try { n.disconnect(); } catch (e) { /* gone */ } } nodes = [];
    if (stream) { stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); stream = null; }
    ear.rest(); if (audio && audio.holdSession) audio.holdSession(false);
  }
  async function open(id) {
    error = null;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { error = 'unsupported'; return false; }
      if (audio && audio.holdSession) audio.holdSession(true);                                    // iOS refuses the mic in a playback-only session
      if (audio && audio.unlock) audio.unlock();
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
      if (id !== run) { s.getTracks().forEach(t => t.stop()); return false; }
      const ctx = audio && audio.context; stream = s; if (!ctx) { error = 'unsupported'; close(); return false; }
      const src = ctx.createMediaStreamSource(s), an = ctx.createAnalyser(), mute = ctx.createGain(); an.fftSize = 4096; an.smoothingTimeConstant = 0; mute.gain.value = 0;
      src.connect(an); an.connect(mute); mute.connect(ctx.destination); nodes = [src, an, mute];   // Safari only pulls nodes that lead somewhere; the gain is 0
      buf = new Float32Array(an.fftSize); let last = performance.now();
      timer = setInterval(() => { const now = performance.now(), dt = Math.min(.12, (now - last) / 1000); last = now; if (ctx.state !== 'running') return ear.rest(); an.getFloatTimeDomainData(buf); ear.feed(analyse(buf, ctx.sampleRate), dt); }, EVERY);
      s.getTracks().forEach(t => { t.onended = close; });
      return true;
    } catch (e) {
      const n = e && e.name; error = n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'none' : n === 'NotReadableError' || n === 'AbortError' ? 'busy' : 'unsupported';
      if (id === run) close(); return false;
    }
  }
  return {
    start() { if (stream) return Promise.resolve(true); return starting || (starting = open(++run).finally(() => { starting = null; })); },
    stop() { run++; close(); },
    get on() { return !!stream; }, get error() { return error; },
    /** 0..1, about 0 in a quiet room, 1 when singing close to the phone. */
    level: () => ear.level,
    /** Hz of a tone held for at least 0.3 s, else 0. */
    pitch: () => ear.pitch,
    blow: () => ear.blow,
    steady: () => ear.steady,
  };
}
