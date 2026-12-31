// scene.js — one WebGL2 canvas: camera picture or own winter night, light on top, everything that gets recorded.
// Passes: mask → light (HDR, additive) → smoke (¼) → relight (⅙) → bloom chain (¼…) → composite with dithering. Light is added as
// out = 1 − (1 − picture)·e^(−light), so the picture without light stays exactly the camera picture and light never clips to flat colour.
// back is hidden by the same things that hide the light (occlude.*); front never is. scene.calm = true removes all flashes.
import { TIERS, viewOf, fitOf, rng } from '../contract.js';
import { makeGL, H, VQ } from './gl.js';
import { createFx, HILL } from './fx.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), s2l = v => Math.pow(clamp(v, 0, 1), 2.2);
const TOP = [.0022, .0046, .0135], BOTTOM = [.014, .024, .056];
const UNI = `uniform vec2 uView;uniform vec4 uHor;`; // uHor: x,y of world (0,0) on screen, focal, 1 = own sky
const MASK_F = H + `in vec2 uv;out vec4 o;uniform sampler2D uSeg,uPer,uCam;uniform vec4 uFit,uOn;uniform vec2 uView,uShift;uniform float uRoof[33];
vec2 cam(vec2 p){vec2 q=.5+(p-.5)*uFit.xy;if(uFit.z>.5)q.x=1.-q.x;if(uFit.w>.5)q.y=1.-q.y;return q;}
float Y(vec2 p){return dot(texture(uCam,cam(p)).rgb,vec3(.3,.6,.1));}
void main(){float open=1.,sky=0.,per=0.;
 if(uOn.x>.5){vec2 s=vec2(uv.x-uShift.x,1.-uv.y+uShift.y);float y0=Y(uv),a=0.,w=0.;for(int i=0;i<16;i++){float f=float(i)+.5,r=sqrt(f/16.)*.026,t=f*2.4;vec2 d=vec2(cos(t),sin(t))*r;float k=Y(uv+vec2(d.x,-d.y))-y0;float g=exp(-k*k*160.)*(1.2-f/16.);a+=texture(uSeg,s+d).r*g;w+=g;}a/=max(w,1e-4);sky=smoothstep(.34,.66,a);open=sky;}
 if(uOn.y>.5){per=smoothstep(.3,.7,texture(uPer,vec2(uv.x,1.-uv.y)).r);open*=1.-per;sky*=1.-per;}
 if(uOn.z>.5){float x=clamp(uv.x,0.,1.)*32.;int i=int(min(x,31.));float h=mix(uRoof[i],uRoof[i+1],x-float(i));float k=smoothstep(h-.004,h+.004,uv.y*uView.y);open*=k;sky=uOn.x>.5?sky*k:k*(1.-per);}
 o=vec4(open,sky,per,1.);}`;
const DOWN_F = H + `in vec2 uv;out vec4 o;uniform sampler2D uTex,uMask;uniform vec2 uPix;uniform float uFirst;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=texture(uTex,uv+d*uPix).rgb;c+=texture(uTex,uv+d*uPix*.35).rgb;}c*=.125;if(uFirst>.5)c*=texture(uMask,uv).r;o=vec4(c,1.);}`;
const UP_F = H + `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPix;uniform float uK;void main(){vec3 c=texture(uTex,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=texture(uTex,uv+d*uPix).rgb;c+=texture(uTex,uv+(i<2?vec2(d.x*1.6,0.):vec2(0.,d.x*1.6))*uPix).rgb*2.;}o=vec4(c/16.*uK,1.);}`;
// light on what is below: Σ I·c·falloff·(0.3+0.7·n·l), n from a wide luminance gradient of the camera picture
const REL_F = H + `in vec2 uv;out vec4 o;uniform sampler2D uCam;uniform vec4 uFit,uL[8];uniform vec3 uC[8];uniform vec2 uView;uniform float uHas;
float Y(vec2 p){vec2 q=.5+(p-.5)*uFit.xy;if(uFit.z>.5)q.x=1.-q.x;if(uFit.w>.5)q.y=1.-q.y;return dot(texture(uCam,q).rgb,vec3(.3,.6,.1));}
void main(){vec2 p=uv*uView;vec3 n=normalize(vec3(0.,.55,.8));if(uHas>.5){vec2 e=.014/uView;float x=Y(uv+vec2(e.x,0.))+Y(uv+vec2(e.x*2.,e.y))-Y(uv-vec2(e.x,0.))-Y(uv-vec2(e.x*2.,-e.y)),y=Y(uv+vec2(0.,e.y))+Y(uv+vec2(e.x,e.y*2.))-Y(uv-vec2(0.,e.y))-Y(uv-vec2(-e.x,e.y*2.));n=normalize(vec3(-x*1.1,.22-y*1.1,.9));}
 vec3 s=vec3(0.);for(int i=0;i<8;i++){vec3 d=vec3(uL[i].xy-p,.22);float r=uL[i].w,q=dot(d,d)/(r*r+1e-5);s+=uC[i]*uL[i].z/(1.+q*1.6)*(.3+.7*max(0.,dot(n,normalize(d))));}o=vec4(s*.125,1.);}`;
const COMP = own => H + `in vec2 uv;out vec4 o;uniform sampler2D uLight,uBloom,uSmoke,uRel,uMask,uBack,uFront,uNoise${own ? '' : ',uCam'};${UNI}
uniform vec4 uFit,uLook,uOn;uniform vec3 uTint,uTop,uBot,uHaze;uniform float uEnc,uT,uDark,uBlur;
${HILL}
vec3 lin(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}vec3 srgb(vec3 c){c=max(c,0.);return max(1.055*pow(c,vec3(.416667))-.055,0.);}
float N(vec2 p){return texture(uNoise,p).r;}
vec3 heaven(vec2 e){float h=max(e.y,0.);vec3 c=mix(uBot,uTop,1.-exp(-h*2.6));c+=vec3(.075,.030,.012)*uHaze.x*exp(-h*13.)*(.65+.7*N(vec2(e.x*.035,.31)));c+=vec3(.003,.008,.013)*exp(-h*4.);
 float x=e.x-(-.34+.62*e.y);x=mod(x+3.14159,6.28318)-3.14159;float b=exp(-x*x*16.)+.55*exp(-(abs(x)-3.0)*(abs(x)-3.0)*14.);vec2 q=vec2(x,e.y);
 float f=N(q*.045+.17)*.5+N(q*.11+.4)*.28+N(q*.27)*.15+N(q*.6)*.07;float rift=smoothstep(.10,.0,abs(x+.03+.16*(N(vec2(e.y*.05,.7))-.5)))*smoothstep(.35,.62,N(q*.09+.6));
 c+=vec3(.020,.022,.032)*b*smoothstep(.28,.78,f)*(1.-.75*rift)*smoothstep(.02,.4,e.y)*uHaze.y;return c;}
uint pc(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}float hs(float i){return float(pc(uint(int(i)+100000))>>8u)/16777216.;}
${own ? `vec3 land(vec2 e,vec3 c,vec3 rel,inout float g){ // two ridges, a village between them, a dark spruce edge in front
 float px=1./(uHor.z*900.),h1=hill(e.x);float far=smoothstep(px,-px,e.y-h1);float ft=e.x*150.,fi=floor(ft),tr=hs(fi)*.0045*(1.-abs(fract(ft)-.5)*2.);far=max(far,smoothstep(px,-px,e.y-h1-tr));
 vec3 snow=vec3(.009,.014,.027);float sh=.55+.45*smoothstep(-.03,.0,e.y-h1)+.35*(N(vec2(e.x*.4,e.y*1.6))-.5);vec3 L=snow*sh;L=mix(L,c*.5+L*.5,.30);
 L+=rel*vec3(.10,.105,.12)*sh;c=mix(c,L,far);g=far;
 float base=-.018+.007*sin(e.x*5.+1.);float k=e.x*58.,ci=floor(k),fx=fract(k),r=hs(ci+500.),has=step(.40,r)*smoothstep(-.35,.25,sin(e.x*3.+.4));float hw=.34+.1*hs(ci+90.),hh=(.0060+.0040*hs(ci+40.));
 float roof=hh+.0072*(1.-abs(fx-.5)/(hw+.07));float bx=max(abs(fx-.5)-hw,0.);float inH=has*step(abs(fx-.5),hw+.07)*smoothstep(px,-px,e.y-base-(abs(fx-.5)<hw?max(roof,hh):roof))*smoothstep(-px,px,e.y-base+.002);
 float tx=(e.x-.17)*58.;float tw=max(step(abs(tx),.22)*smoothstep(px,-px,e.y-base-.026),smoothstep(px,-px,e.y-base-.026-.024*(1.-abs(tx)/.26))*step(abs(tx),.26));inH=max(inH,tw*smoothstep(-px,px,e.y-base+.002));
 float top=step(base+hh,e.y);vec3 hc=mix(vec3(.010,.012,.022),vec3(.030,.040,.066),top)+rel*mix(vec3(.02),vec3(.09,.095,.11),top);c=mix(c,hc,inH);
 vec2 wq=vec2(abs(fx-.5)-.15,(e.y-base-hh*.52)*58.);float win=has*step(.30,hs(ci*2.+step(.5,fx)))*smoothstep(.10,.06,max(abs(wq.x),abs(wq.y)));vec3 wc=mix(vec3(1.,.50,.16),vec3(1.,.72,.40),hs(ci+7.));c+=wc*win*.85*(.9+.1*sin(uT*.7+ci));
 c+=vec3(1.,.45,.15)*.030*smoothstep(-.5,.6,sin(e.x*3.+.4))*exp(-pow((e.y-base-.002)*(e.y>base?60.:95.),2.))*(1.-inH);
 float t2=e.x*64.,near=-.075+.018*sin(e.x*4.+3.)+.010*sin(e.x*11.);float nh=near;for(int i=-1;i<2;i++){float id=floor(t2)+float(i),x=t2-id-.5-(hs(id+31.)-.5)*.5,H1=.014+.046*hs(id+11.)*hs(id+77.);float q=clamp((e.y-near)/H1,0.,1.);float w=(1.-q)*(.50+.34*fract(-q*5.)*(1.-q*.5));if(abs(x)<w&&e.y<near+H1)nh=max(nh,e.y+px);}
 float nr=smoothstep(px,-px,e.y-nh);c=mix(c,vec3(.0045,.0065,.0125)+rel*vec3(.012,.013,.014)*smoothstep(-.35,.0,e.y),nr);g=max(max(g,inH),nr);return c;}` : `vec3 cam(vec2 p){vec2 q=.5+(p-.5)*uFit.xy;if(uFit.z>.5)q.x=1.-q.x;if(uFit.w>.5)q.y=1.-q.y;return texture(uCam,q).rgb;}`}
void main(){vec2 p=uv*uView,e=(p-uHor.xy)/uHor.z;vec4 M=texture(uMask,uv);vec3 rel=texture(uRel,uv).rgb*8.;vec3 bg,add=vec3(0.);float sky;
${own ? ` float g=0.;bg=heaven(e);sky=1.;bg=land(e,bg,rel,g);sky=1.-g;` : ` vec3 c=cam(uv);if(uBlur>0.){for(int i=0;i<14;i++){float f=float(i)+.5,t=f*2.4;c+=cam(uv+vec2(cos(t),sin(t))*sqrt(f/14.)*uBlur*.035/uView);}c/=15.;}
 bg=lin(c);float y=dot(bg,vec3(.2126,.7152,.0722));bg=max(mix(vec3(y),bg,uLook.x),0.)*uLook.y*uTint;
 sky=uOn.w>.5?M.g:smoothstep(-.10,.16,(p.y-uHor.y));float d=uDark*sky;vec3 nt=heaven(e);bg=mix(bg*(1.-.45*uDark*(1.-sky)),nt+bg*.05,d);
 add+=bg*rel*4.2*(1.-.8*(uOn.w>.5?sky:sky*.55))+rel*.006;`}
 vec4 sm=texture(uSmoke,uv);sm*=uOn.w>.5?mix(.25,1.,M.r):1.;bg=bg*(1.-sm.a)+sm.rgb;
 if(uOn.x>.5){vec4 k=texture(uBack,uv);k*=M.r;bg=mix(bg,lin(k.rgb/max(k.a,1e-4)),k.a);}
 vec4 L=texture(uLight,uv)*vec4(vec3(1./uEnc*M.r),M.r);vec3 B=texture(uBloom,uv).rgb/uEnc;bg*=1.-clamp(L.a,0.,1.);
 vec3 l=L.rgb+B*uHaze.z+add;l+=.022*max(max(l.r,l.g),l.b); // a little of every colour spills into the others: bright light goes white, not flat
 vec3 x=1.-(1.-min(bg,vec3(1.)))*exp(-l);vec2 v=uv-.5;x*=1.-uLook.w*smoothstep(.12,.62,dot(v,v)*1.15);
 vec3 s=srgb(x);if(uOn.y>.5){vec4 k=texture(uFront,uv);s=s*(1.-k.a)+k.rgb;}
 s+=(texture(uNoise,gl_FragCoord.xy/128.).rgb+texture(uNoise,gl_FragCoord.yx/128.+.37).gbr-1.)/255.;o=vec4(s,1.);}`;

/* ───────── real stars: right ascension h, declination °, magnitude, colour index B−V ───────── */
const CAT = [[6.752, -16.7, -1.46, 0], [6.399, -52.7, -.72, .15], [5.278, 46, .08, .8], [5.242, -8.2, .13, -.03], [7.655, 5.2, .34, .42], [5.919, 7.4, .5, 1.85], [4.599, 16.5, .85, 1.54], [7.755, 28, 1.14, 1], [7.577, 31.9, 1.58, .03], [6.977, -29, 1.5, -.21], [5.419, 6.35, 1.64, -.22], [5.438, 28.6, 1.65, -.13], [5.604, -1.2, 1.7, -.18], [5.679, -1.94, 1.77, -.2], [5.533, -.3, 2.23, -.22], [5.796, -9.67, 2.09, -.17], [5.588, -5.9, 2.77, -.24], [5.585, 9.93, 3.4, -.18], [3.405, 49.9, 1.79, .48], [3.136, 40.96, 2.12, -.05], [3.791, 24.1, 2.87, -.09], [3.77, 24.05, 3.6, -.07], [3.82, 24.05, 3.6, -.08], [3.747, 24.1, 3.7, -.11], [3.753, 24.47, 4.2, -.1], [5.992, 44.95, 1.9, .03], [5.995, 37.2, 2.65, -.08], [6.629, 16.4, 1.93, 0], [6.378, -17.96, 1.98, -.24], [7.14, -26.4, 1.84, .67], [7.4, -29.3, 2.4, -.08], [7.452, 8.3, 2.9, -.09], [6.383, 22.5, 2.88, 1.6], [6.732, 25.1, 3.0, 1.4], [4.477, 15.9, 3.4, .18], [4.33, 15.6, 3.65, .98], [4.382, 17.5, 3.76, .98], [4.476, 19.2, 3.5, 1.01], [10.139, 11.97, 1.35, -.11], [11.818, 14.6, 2.14, .09], [10.333, 19.8, 2.0, 1.15], [11.235, 20.5, 2.56, .13], [9.46, -8.66, 1.98, 1.44], [11.062, 61.75, 1.79, 1.07], [11.031, 56.4, 2.37, -.02], [11.897, 53.7, 2.44, 0], [12.257, 57, 3.31, .08], [12.9, 55.96, 1.77, -.02], [13.399, 54.9, 2.27, .02], [13.792, 49.3, 1.86, -.19], [2.53, 89.26, 1.98, .6], [14.845, 74.2, 2.08, 1.47], [15.345, 71.8, 3.05, .05], [.153, 59.15, 2.27, .34], [.675, 56.5, 2.23, 1.17], [.945, 60.7, 2.47, -.15], [1.43, 60.2, 2.68, .13], [1.907, 63.7, 3.38, -.15], [2.12, 23.5, 2.0, 1.15], [1.911, 20.8, 2.64, .13], [2.065, 42.3, 2.26, 1.37], [1.162, 35.6, 2.05, 1.58], [.14, 29.1, 2.06, -.11], [23.079, 15.2, 2.49, -.04], [23.063, 28.1, 2.42, 1.67], [.22, 15.2, 2.83, -.23], [21.31, 62.6, 2.51, .22], [3.038, 4.1, 2.53, 1.64], [.726, -18, 2.04, 1.02], [20.69, 45.3, 1.25, .09], [18.616, 38.8, .03, 0], [14.261, 19.2, -.05, 1.23], [13.42, -11.2, .98, -.23], [12.694, -1.45, 2.74, .36], [13.036, 10.96, 2.83, .94], [12.934, 38.3, 2.9, -.12]];
const LST = 6.85, LAT = 48.4 * Math.PI / 180;           // the sky over Slovakia at the New Year midnight: Sirius stands due south
function tone(bv) { const t = clamp((bv + .3) / 2, 0, 1), P = [[.62, .74, 1], [.80, .87, 1], [1, .97, .93], [1, .85, .66], [1, .68, .42]], i = Math.min(3, Math.floor(t * 4)), f = t * 4 - i; return P[i].map((v, k) => v + (P[i + 1][k] - v) * f); }
function starField(n) {
  const out = [], R = rng(2027), put = (az, el, m, bv) => { const f = Math.pow(10, -.4 * (m - 2.2)), c = tone(bv), s = clamp(.0021 + .0010 * Math.sqrt(f), .0021, .0062), I = clamp(.55 * Math.pow(f, .55), .035, 2.0); out.push(az, el, s, c[0] * I, c[1] * I, c[2] * I, 1, m < 1.2 ? .55 : m < 2.2 ? .22 : 0); };
  for (const [ra, dec, m, bv] of CAT) { const ha = (LST - ra) * Math.PI / 12, d = dec * Math.PI / 180, sa = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(ha), el = Math.asin(sa); if (el < .02) continue; put(Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(LAT) - Math.tan(d) * Math.cos(LAT)), el, m, bv); }
  for (let i = 0; i < n; i++) { let az = (R() * 2 - 1) * Math.PI, el = Math.asin(R()); if (i % 4 === 0) az = -.34 + .62 * el + (R() + R() + R() - 1.5) * .28; put(az, el, 2.6 + 3.3 * Math.pow(R(), .42), R() < .15 ? 1.1 + .6 * R() : -.1 + .8 * R() * R()); }
  return new Float32Array(out);
}

export function createScene(canvas, { tier = 1 } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  let G = null, P = null, rt = null, black = null, vq = null, sv = null, sn = 0, lost = !gl, dead = false, cam = null, camW = 0, camT = -1, camEl = null, segT = null, segSeq = -1, segBuf = new Uint8Array(4096), perT = null, W = canvas.width || 2, HH = canvas.height || 2, css = [W, HH, 1], view = viewOf(W, HH);
  const roof = new Float32Array(33), uL = new Float32Array(32), uC = new Float32Array(24), layers = {};
  const S = {
    source: null, look: { sat: 1, exposure: 1, tint: [1, 1, 1], vignette: .25, blur: 0 }, sky: { dark: 0, stars: 0, top: TOP.map(v => v ** .4545), bottom: BOTTOM.map(v => v ** .4545), horizon: 0 }, occlude: { seg: null, person: null, roof: null },
    calm: !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), get view() { return view; }, get tier() { return tier; }, get lost() { return lost; }, get canvas() { return canvas; }, get hdr() { return !!(G && G.hf); }, _noise: null,
  };
  const fx = S.fx = createFx(S);
  function init() { G = makeGL(gl); P = { mask: G.prog(VQ, MASK_F), down: G.prog(VQ, DOWN_F), up: G.prog(VQ, UP_F), rel: G.prog(VQ, REL_F), own: G.prog(VQ, COMP(true)), cam: G.prog(VQ, COMP(false)) }; S._noise = G.noise(); black = G.data(1, 1, new Uint8Array([0, 0, 0, 0])); S._white = G.data(1, 1, new Uint8Array([255, 255, 255, 255])); vq = gl.createVertexArray(); fx._init(gl, G); rt = null; cam = segT = perT = null; segSeq = -1; camW = 0; camT = -1; for (const k in layers) { layers[k].tex = null; layers[k].dirty = true; } sky(); lost = false; }
  function sky() { if (sv) G.freeVao(sv); const d = starField(TIERS[tier].stars * 7); sn = d.length / 8; sv = G.vao(d, 32, fx.DOT, 0); }
  function targets() {
    const n = [3, 4, 5][tier]; if (rt && rt.L.w === W && rt.L.h === HH && rt.n === n) return; if (rt) [rt.L, rt.S, rt.R, rt.M, ...rt.B].forEach(G.free);
    const k = Math.min(W, HH), q = s => [Math.ceil(W * s), Math.ceil(HH * s)]; rt = { n, L: G.target(W, HH, true), S: G.target(...q(.25), true), R: G.target(...q(Math.min(.25, 130 / k)), true), M: G.target(...q(Math.min(1, 300 / k))), B: [] };
    for (let i = 0, w = W / 4, h = HH / 4; i < n; i++, w /= 2, h /= 2) rt.B.push(G.target(Math.max(2, w), Math.max(2, h), true));
  }
  function resize(w, h, dpr) { css = [w, h, dpr]; const k = Math.min(dpr || 1, TIERS[tier].canvasShort / Math.min(w, h)); W = Math.max(2, Math.round(w * k / 2) * 2); HH = Math.max(2, Math.round(h * k / 2) * 2); if (canvas.width !== W) canvas.width = W; if (canvas.height !== HH) canvas.height = HH; view = viewOf(W, HH); for (const k2 in layers) layers[k2].fit(); }
  function layer(name) {
    if (layers[name]) return layers[name]; const c = document.createElement('canvas'), g = c.getContext('2d');
    const l = layers[name] = { g, W: 0, H: 0, k: 1, visible: true, dirty: true, tex: null, canvas: c, xy: p => [p[0] * l.k, l.H - p[1] * l.k], clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, l.W, l.H); l.dirty = true; }, touch() { l.dirty = true; }, fit() { if (l.W !== W || l.H !== HH) { l.W = c.width = W; l.H = c.height = HH; l.k = Math.min(W, HH); l.dirty = true; } } };
    l.fit(); return l;
  }
  for (const n of ['back', 'front']) Object.defineProperty(S, n, { get: () => layer(n), enumerable: true });
  const pass = (r, p, u) => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : W, r ? r.h : HH); G.use(p, u); gl.bindVertexArray(vq); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const isBmp = e => typeof ImageBitmap !== 'undefined' && e instanceof ImageBitmap;
  function upload(src) { // returns true when a usable camera texture exists
    const e = src && src.el; if (!e) return false; const vid = typeof HTMLVideoElement !== 'undefined' && e instanceof HTMLVideoElement, w = src.w || e.videoWidth || e.width, h = src.h || e.videoHeight || e.height;
    if (e !== camEl) { camEl = e; camT = -1; camW = 0; } if (!w || !h || (vid && (e.readyState < 2 || !e.videoWidth))) return camW > 0;
    if (vid && e.currentTime === camT && camW) return true;
    try { if (!cam) { cam = gl.createTexture(); G.bind(cam); G.par(gl.LINEAR); } G.bind(cam); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !isBmp(e)); if (vid || !camW || e instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); camW = w; camT = vid ? e.currentTime : 0; return true; } catch { return camW > 0; }
  }
  function tex2d(l) { if (!l || !l.visible) return null; if (!l.tex) { l.tex = gl.createTexture(); G.bind(l.tex); G.par(gl.LINEAR); l.dirty = true; } if (l.dirty) { G.bind(l.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); l.dirty = false; } return l.tex; }
  const idle = { view, pan: [0, 0], focal: 2, up: [0, 1], horizonY: 0 };
  function own(f) { if (f && f.view && f.focal > 0 && f.pan) return f; idle.view = view; idle.focal = Math.max(view[0], view[1]) / 1.082; idle.horizonY = view[1] * .16; idle.pan[1] = idle.horizonY - view[1] / 2; return idle; }
  function render(frame, dt, now) {
    if (lost || dead || gl.isContextLost()) return false;
    const f = own(frame), d = clamp(dt || 0, 0, .1), t = Number.isFinite(now) ? (now > 1e5 ? now / 1000 : now) : 0; targets(); fx._step(f, d, view);
    const has = upload(S.source), px = Math.min(W, HH), enc = G.hf ? 1 : .22, hor = [f.view[0] / 2 + f.pan[0], f.view[1] / 2 + f.pan[1], f.focal, has ? 0 : 1], gnd = [hor[0], hor[1], f.focal, has ? 0 : 1];
    const src = S.source, fit = has ? [...fitOf(view, src.w || camEl.videoWidth || camEl.width, src.h || camEl.videoHeight || camEl.height), src.mirror ? 1 : 0, isBmp(camEl) ? 1 : 0] : [1, 1, 0, 0], O = S.occlude, seg = has && O.seg && O.seg.cat ? O.seg : null, per = O.person && O.person.data && O.person.data.length >= O.person.w * O.person.h ? O.person : null, rf = O.roof && O.roof.length > 1 ? O.roof : null;
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    // 1 mask
    let mask = S._white; const any = seg || per || rf;
    if (any) {
      if (seg && seg.seq !== segSeq) { segSeq = seg.seq; for (let i = 0; i < 4096; i++) segBuf[i] = Math.min(255, seg.cat[i * 4] + seg.cat[i * 4 + 1]); segT = G.alpha(segT, 64, 64, segBuf); }
      if (per) perT = G.alpha(perT, per.w, per.h, per.data.length === per.w * per.h ? per.data : per.data.subarray(0, per.w * per.h));
      if (rf) for (let i = 0; i < 33; i++) { const az = (i / 32 * view[0] - hor[0]) / f.focal; let y = az <= rf[0][0] ? rf[0][1] : rf[rf.length - 1][1]; for (let j = 1; j < rf.length; j++) { const a = rf[j - 1], b = rf[j]; if ((az - a[0]) * (az - b[0]) <= 0 && a[0] !== b[0]) { y = a[1] + (b[1] - a[1]) * (az - a[0]) / (b[0] - a[0]); break; } } roof[i] = y * f.focal + hor[1]; }
      pass(rt.M, P.mask, { uSeg: segT || black, uPer: perT || black, uCam: has ? cam : black, uFit: fit, uOn: [seg ? 1 : 0, per ? 1 : 0, rf ? 1 : 0, 0], uView: view, uShift: seg ? [(f.pan[0] - seg.pan[0]) / view[0], (f.pan[1] - seg.pan[1]) / view[1]] : [0, 0], uRoof: roof }); mask = rt.M.t;
    }
    // 2 light
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.L.f); gl.viewport(0, 0, W, HH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const sk = S.sky, sa = has ? clamp(sk.stars, 0, 1.5) * (sk.dark > 0 ? 1 : .6) : sk.stars < 0 ? 0 : 1; if (sa > .01) fx._drawStars(sv, sn, sa, f, view, px, enc, t, gnd);
    fx._draw(f, view, px, enc, t, gnd);
    // 3 smoke
    let smoke = black; if (fx._smokeOn()) { gl.bindFramebuffer(gl.FRAMEBUFFER, rt.S.f); gl.viewport(0, 0, rt.S.w, rt.S.h); gl.clear(gl.COLOR_BUFFER_BIT); fx._drawSmoke(view); smoke = rt.S.t; }
    // 4 relight
    const lit = fx._lit(), am = fx._amb; let rel = black; if (lit.length) { uL.fill(0); uC.fill(0); lit.forEach((l, i) => { uL.set([l.x, l.y, l.power * am, l.radius], i * 4); uC.set([l.r, l.g, l.b], i * 3); }); for (let i = lit.length; i < 8; i++) uL[i * 4 + 3] = 1; pass(rt.R, P.rel, { uCam: has ? cam : black, uFit: fit, uL, uC, uView: view, uHas: has ? 1 : 0 }); rel = rt.R.t; }
    // 5 bloom: down with a wide box, up with a tent
    let a = rt.L; rt.B.forEach((b, i) => { pass(b, P.down, { uTex: a.t, uMask: mask, uPix: i ? [1 / a.w, 1 / a.h] : [1.5 / a.w, 1.5 / a.h], uFirst: i ? 0 : 1 }); a = b; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = rt.B.length - 1; i > 0; i--) pass(rt.B[i - 1], P.up, { uTex: rt.B[i].t, uPix: [1 / rt.B[i].w, 1 / rt.B[i].h], uK: 1.05 }); gl.disable(gl.BLEND);
    // 6 composite
    const L = S.look, bk = tex2d(layers.back), fr = tex2d(layers.front);
    pass(null, has ? P.cam : P.own, { uLight: rt.L.t, uBloom: rt.B[0].t, uSmoke: smoke, uRel: rel, uMask: mask, uBack: bk || black, uFront: fr || black, uNoise: S._noise, uCam: has ? cam : black, uView: view, uHor: hor, uFit: fit, uLook: [L.sat, L.exposure, 0, L.vignette], uOn: [bk ? 1 : 0, fr ? 1 : 0, 0, any && (seg || rf) ? 1 : 0], uTint: L.tint, uTop: sk.top.map(s2l), uBot: sk.bottom.map(s2l), uHaze: [has ? sk.horizon : 1 + sk.horizon, 1, .16], uEnc: enc, uT: t % 1000, uDark: clamp(sk.dark, 0, 1), uBlur: clamp(L.blur, 0, 1) });
    gl.bindVertexArray(null); return true;
  }
  const onLost = e => { e.preventDefault(); lost = true; }, onBack = () => { if (!dead) { try { sv = null; init(); } catch (x) { console.error(x); lost = true; } } };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack);
  Object.assign(S, {
    resize, render, touch() { for (const k in layers) layers[k].dirty = true; }, setTier(n) { n = clamp(n | 0, 0, 2); if (n === tier) return; tier = n; if (!lost) sky(); resize(...css); },
    light(x, y, c, power = 1, radius = .4) { if ([x, y, power, radius].every(Number.isFinite)) fx._light({ x, y, r: c[0], g: c[1], b: c[2], power, radius }); },
    dispose() { if (dead) return; dead = true; fx.clear(); canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack); if (gl && !gl.isContextLost()) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } lost = true; },
  });
  if (gl) init(); return S;
}
