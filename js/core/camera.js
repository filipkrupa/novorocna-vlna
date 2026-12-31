// camera.js — getUserMedia wrapper, ported from Hviezdna noc (proven on iPhone).
// createCamera() -> { start(facing?) -> Promise<{el, mirror}>, stop(), flip(), setActive(on), el, kind, facing, onended }
// start()/flip() reject with an Error whose .code is insecure|framed|unsupported|denied|none|busy|other|ended; the UI translates codes.
// A start that was overtaken by a newer start()/stop() rejects with .superseded = true (code 'ended'): ignore it silently.

const CODE = {
  NotAllowedError: 'denied', SecurityError: 'denied', NotFoundError: 'none', OverconstrainedError: 'none', DevicesNotFoundError: 'none',
  NotReadableError: 'busy', AbortError: 'busy', TrackStartError: 'busy',
};
const fail = (code, more) => Object.assign(Error('camera: ' + code), { code }, more);

export function createCamera() {
  const el = document.createElement('video');
  el.playsInline = true; el.muted = true;
  el.setAttribute('playsinline', ''); el.setAttribute('muted', '');
  el.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
  (document.body || document.documentElement).append(el);

  let stream = null, facing = 'environment', run = 0;

  function stop() {
    run++;
    if (stream) { for (const t of stream.getTracks()) { t.onended = null; t.stop(); } stream = null; }
    el.pause(); el.srcObject = null; el.removeAttribute('src');
  }

  async function start(want = facing) {
    const framed = self !== top, md = navigator.mediaDevices;
    if (!isSecureContext) throw fail('insecure');
    if (!md || !md.getUserMedia) throw fail(framed ? 'framed' : 'unsupported');
    facing = want; stop();
    const me = run;
    const ideal = { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    try {
      let s;
      try { s = await md.getUserMedia({ audio: false, video: ideal }); }
      catch (e) { if (e.name !== 'OverconstrainedError') throw e; s = await md.getUserMedia({ audio: false, video: true }); }
      if (me !== run) { s.getTracks().forEach(t => t.stop()); throw fail('ended', { superseded: true }); }
      stream = s;
      const tr = s.getVideoTracks()[0];
      tr.onended = () => { if (stream === s && api.onended) api.onended('ended'); };
      el.loop = false; el.srcObject = s;
      await el.play();
      const f = tr.getSettings().facingMode;
      return { el, mirror: f ? f === 'user' : facing === 'user' || !/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) };
    } catch (e) {
      if (e.superseded || me !== run) throw fail('ended', { superseded: true });
      console.info('camera:', e.name, e.message);
      stop();
      throw fail(framed && e.name === 'NotAllowedError' ? 'framed' : CODE[e.name] || 'other');
    }
  }

  const api = {
    el, start, stop,
    flip: () => start(facing === 'user' ? 'environment' : 'user'),
    /** Page hidden / visible. Returns false when the camera died in the background and start() is needed. */
    setActive(on) {
      const t = stream && stream.getVideoTracks()[0];
      if (!t || t.readyState === 'ended') return false;
      t.enabled = on;
      if (on) el.play().catch(() => {});
      return true;
    },
    get kind() { return stream ? 'cam' : null; },
    get facing() { return facing; },
    onended: null,
  };
  return api;
}
