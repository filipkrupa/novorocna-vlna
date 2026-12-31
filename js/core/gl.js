// gl.js — thin WebGL2 helpers (ported from Hviezdna noc): programs with reflected uniforms, half-float targets with RGBA8 fallback, instanced buffers.
import { rng } from '../contract.js';
export const H = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
export const VQ = H + 'out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}';
export function makeGL(gl) {
  // half-float is only used after a real framebuffer test: some drivers offer the extension and then fail
  let hf = !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
  const par = (min, wrap = gl.CLAMP_TO_EDGE, mag = gl.LINEAR) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const bind = t => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); };
  function prog(v, f) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error('shader: ' + gl.getProgramInfoLog(p) + sh.map(o => gl.getShaderInfoLog(o)).join(''));
    sh.forEach(o => gl.deleteShader(o));
    const u = []; for (let i = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0) - 1; i >= 0; i--) { const a = gl.getActiveUniform(p, i); u.push([a.name.replace('[0]', ''), gl.getUniformLocation(p, a.name), a.type]); }
    return { p, u };
  }
  function use(p, vals) {
    gl.useProgram(p.p); let unit = 0;
    for (const [n, l, t] of p.u) {
      const v = vals[n]; if (v === undefined) throw Error('uniform ' + n);
      if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); }
      else if (t === gl.FLOAT) { if (v.length) gl.uniform1fv(l, v); else gl.uniform1f(l, v); } else if (t === gl.INT) gl.uniform1i(l, v);
      else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v);
    }
  }
  function target(w, h, half = false) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const f = gl.createFramebuffer(), t = gl.createTexture(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); bind(t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, half && hf ? gl.RGBA16F : gl.RGBA8, w, h); par(gl.LINEAR);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h, half: half && hf };
  }
  const free = r => { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } };
  if (hf) { const r = target(4, 4, true); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) hf = false; free(r); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  function data(w, h, px, filter, wrap) { const t = gl.createTexture(); bind(t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); par(filter || gl.LINEAR, wrap); return t; }
  function alpha(t, w, h, px) { t = t || gl.createTexture(); bind(t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, px); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); par(gl.LINEAR); return t; }
  function noise() { const n = 128, d = new Uint8Array(n * n * 4), r = rng(5); for (let i = 0; i < d.length; i++) d[i] = 255 * r(); return data(n, n, d, gl.LINEAR, gl.REPEAT); }
  // attributes: [[location, size, 'f'|'b', offset]…]; every attribute advances once per `div` instances
  function vao(src, stride, attrs, div, usage) {
    const o = { v: gl.createVertexArray(), b: gl.createBuffer(), cap: 0 }; gl.bindVertexArray(o.v); gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
    if (src) { gl.bufferData(gl.ARRAY_BUFFER, src, usage || gl.STATIC_DRAW); o.cap = src.byteLength; }
    for (const [l, n, t, off] of attrs) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t === 'b' ? gl.UNSIGNED_BYTE : gl.FLOAT, t === 'b', stride, off); gl.vertexAttribDivisor(l, div); }
    gl.bindVertexArray(null); return o;
  }
  function fill(o, arr, len) { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); if (arr.byteLength > o.cap) o.cap = arr.byteLength; gl.bufferData(gl.ARRAY_BUFFER, o.cap, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr, 0, len); }
  const freeVao = o => { if (o) { gl.deleteVertexArray(o.v); gl.deleteBuffer(o.b); } };
  return { get hf() { return hf; }, par, bind, prog, use, target, free, data, alpha, noise, vao, fill, freeVao };
}
