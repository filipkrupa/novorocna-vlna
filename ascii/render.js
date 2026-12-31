// render.js — ASCII printer on the GPU. Every cell looks at 2×3 zones of the picture and takes the character whose own
// shape is nearest, so edges stay sharp (idea: Alex Harri, "ASCII characters are not pixels"; code written from scratch).
export const SX = 4, SY = 6;                      // picture pixels per character cell
const FIRST = 32, COUNT = 95, FONT = 'ui-monospace, Menlo, Consolas, "Roboto Mono", "DejaVu Sans Mono", monospace';
export const MONO = FONT;
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const PICK = `#version 300 es
precision highp float;precision highp int;uniform sampler2D pic,shp;uniform ivec2 grid;uniform float tick;
layout(location=0) out vec4 oG;layout(location=1) out vec4 oC;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);ivec2 o=c*ivec2(4,6);float L[6];vec3 sum=vec3(0);float m=0.;
for(int z=0;z<6;z++){vec3 a=vec3(0);ivec2 b=o+ivec2(z%2,z/2)*2;for(int k=0;k<4;k++)a+=texelFetch(pic,b+ivec2(k%2,k/2),0).rgb;a*=.25;sum+=a*a;L[z]=max(a.g,max(a.r*.92,a.b*.86));m=max(m,L[z]);}
if(m<.035){oG=vec4(0);oC=vec4(0,0,0,1);return;}
float k=min(1.,m*1.12);for(int z=0;z<6;z++)L[z]=pow(L[z]/m,1.7)*k+(h(vec2(c)+float(z)*17.+tick)-.5)*.10*k;
vec3 lo=vec3(L[0],L[1],L[2]),hi=vec3(L[3],L[4],L[5]);float best=1e9;int g=0;
for(int i=0;i<${COUNT};i++){vec3 a=lo-texelFetch(shp,ivec2(i,0),0).rgb,b=hi-texelFetch(shp,ivec2(i,1),0).rgb;float d=dot(a,a)+dot(b,b);if(d<best){best=d;g=i;}}
vec3 col=sqrt(sum/6.);col/=max(.001,max(col.r,max(col.g,col.b)));
oG=vec4(float(g)/255.,0,0,1);oC=vec4(col*(.30+.70*sqrt(m)),1);}`;
const PRINT = `#version 300 es
precision highp float;precision highp int;uniform sampler2D gly,colr,atl,over;uniform vec2 cell,res;uniform ivec2 grid;uniform int tint;out vec4 o;
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);ivec2 c=clamp(ivec2(p/cell),ivec2(0),grid-1);vec2 f=p-vec2(c)*cell;
int g=int(texelFetch(gly,c,0).r*255.+.5);float a=texelFetch(atl,ivec2(g%16,g/16)*ivec2(cell)+ivec2(f),0).r;vec3 col=texelFetch(colr,c,0).rgb;
vec2 u=p/cell/vec2(grid),s=1.6/vec2(grid);vec3 glow=(texture(colr,u+s*vec2(1,.5)).rgb+texture(colr,u+s*vec2(-1,.5)).rgb+texture(colr,u+s*vec2(.5,-1)).rgb+texture(colr,u+s*vec2(-.5,-1)).rgb)*.25;
vec3 q=col*a*1.12+glow*glow*.20;vec4 t=texture(over,vec2(p.x/res.x,p.y/res.y));
if(tint>0){float l=max(q.g,max(q.r,q.b));q=l*(tint==1?vec3(.36,1.,.52):tint==2?vec3(1.,.69,.2):vec3(.95,.96,1.));if(tint<3)t.rgb*=tint==1?vec3(.5,1.,.62):vec3(1.,.76,.36);}
o=vec4(vec3(.016,.020,.034)+q,1);o.rgb=o.rgb*(1.-t.a)+t.rgb;}`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const prog = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); U[a.name] = gl.getUniformLocation(p, a.name); } return { p, U }; };
  let pick, print, T, fbo; const vao = () => gl.bindVertexArray(gl.createVertexArray());
  const tex = f => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  function init() { pick = prog(PICK); print = prog(PRINT); vao(); T = { pic: tex(gl.NEAREST), shp: tex(gl.NEAREST), gly: tex(gl.NEAREST), colr: tex(gl.LINEAR), atl: tex(gl.NEAREST), over: tex(gl.LINEAR) }; fbo = gl.createFramebuffer(); }
  init(); let lost = false, last = null;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { init(); lost = false; if (last) R.resize(...last); });
  const pic = document.createElement('canvas'), g = pic.getContext('2d', { alpha: false }), over = document.createElement('canvas'), og = over.getContext('2d');
  const R = {
    pic, g, over, og, tint: 0, cols: 0, rows: 0, gw: 0, gh: 0, get lost() { return lost; },
    /** W,H = size in device pixels, gw = width of one character. */
    resize(W, H, gw) {
      last = [W, H, gw]; const gh = Math.round(gw * 1.9); canvas.width = W; canvas.height = H; R.gw = gw; R.gh = gh; R.cols = Math.ceil(W / gw); R.rows = Math.ceil(H / gh);
      pic.width = R.cols * SX; pic.height = R.rows * SY; over.width = Math.min(W, 1080); over.height = Math.round(H * over.width / W);
      // the printing types, and how much ink each has in its 2×3 zones
      const a = document.createElement('canvas'); a.width = gw * 16; a.height = gh * 6; const c = a.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, a.width, a.height); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.textAlign = 'center';
      const size = gw / .6; c.font = `600 ${size}px ${FONT}`;
      for (let i = 0; i < COUNT; i++) { const x = i % 16 * gw, y = (i / 16 | 0) * gh; c.save(); c.beginPath(); c.rect(x, y, gw, gh); c.clip(); c.fillText(String.fromCharCode(FIRST + i), x + gw / 2, y + gh * .76); c.restore(); }
      const d = c.getImageData(0, 0, a.width, a.height).data, red = new Uint8Array(a.width * a.height); for (let i = 0; i < red.length; i++) red[i] = d[i * 4];
      const V = Array.from({ length: COUNT }, () => new Float32Array(6)), top = new Float32Array(6);
      for (let i = 0; i < COUNT; i++) for (let z = 0; z < 6; z++) { const x0 = i % 16 * gw + (z % 2) * gw / 2, y0 = (i / 16 | 0) * gh + (z / 2 | 0) * gh / 3; let s = 0, n = 0; for (let y = Math.floor(y0); y < Math.floor(y0 + gh / 3); y++) for (let x = Math.floor(x0); x < Math.floor(x0 + gw / 2); x++) { s += red[y * a.width + x]; n++; } V[i][z] = s / Math.max(1, n) / 255; top[z] = Math.max(top[z], V[i][z]); }
      const S = new Float32Array(COUNT * 8); V.forEach((v, i) => { for (let z = 0; z < 6; z++) S[(z < 3 ? i : COUNT + i) * 4 + z % 3] = v[z] / top[z]; });
      const put = (t, inF, w, h, f, ty, data) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inF, w, h, 0, f, ty, data); }; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      put(T.shp, gl.RGBA32F, COUNT, 2, gl.RGBA, gl.FLOAT, S); put(T.atl, gl.R8, a.width, a.height, gl.RED, gl.UNSIGNED_BYTE, red);
      put(T.gly, gl.RGBA8, R.cols, R.rows, gl.RGBA, gl.UNSIGNED_BYTE, null); put(T.colr, gl.RGBA8, R.cols, R.rows, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.gly, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, T.colr, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      R.overlay();
    },
    /** Call after drawing into `og`. */
    overlay() { gl.bindTexture(gl.TEXTURE_2D, T.over); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, over); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); },
    draw(t) {
      if (lost) return; const use = (P, list) => { gl.useProgram(P.p); list.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[n]); gl.uniform1i(P.U[n], i); }); gl.activeTexture(gl.TEXTURE0); };
      gl.bindTexture(gl.TEXTURE_2D, T.pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      use(pick, ['pic', 'shp']); gl.uniform1f(pick.U.tick, Math.floor(t * 7) % 512); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, R.cols, R.rows); gl.drawArrays(gl.TRIANGLES, 0, 3);
      use(print, ['gly', 'colr', 'atl', 'over']); gl.uniform2f(print.U.cell, R.gw, R.gh); gl.uniform2f(print.U.res, canvas.width, canvas.height); gl.uniform2i(print.U.grid, R.cols, R.rows); gl.uniform1i(print.U.tint, R.tint); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return R;
}
