// siatie.js — «Посівання»: a lamp, a wooden table, grain thrown by a finger. The gesture travels in the link and falls the same way elsewhere.
// Calm on purpose: no camera, no microphone, no flashes, no countdown. The table is ray-marched once; grain and wheat are drawn in 2D over it.
import { LINK, rng, clipRect } from '../contract.js';

const SERIF = 'ui-serif,"New York",Georgia,"Noto Serif",serif', SANS = 'system-ui,-apple-system,"Noto Sans",sans-serif';
const VERSE = ['Сію, сію, посіваю,', 'з Новим роком вас вітаю!'], ALARM = 'Якщо лунає тривога, прямуйте в укриття. Зерно зачекає.';
const TREATS = ['apple', 'walnut', 'sweet'], MAX = 8, STEP = 1 / 120, GR = 4.6, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* ───────── room: metres-ish, x right, y up, z away from us; the same numbers in the shader ───────── */
const EYE = [0, 1.25, -1.9], CA = Math.cos(.384), SA = Math.sin(.384), LAMP = [-.2, .75, .78];
const focalOf = v => (v[0] < v[1] ? 1.7 : 1.7 * clamp(v[1] * .86, .8, 1));
function camera(view) {
  const f = focalOf(view), cx = view[0] / 2, cy = view[1] / 2;
  return {
    f, at(x, y, z, o = [0, 0, 0]) { const X = x - EYE[0], Y = y - EYE[1], Z = z - EYE[2], d = Math.max(.05, Z * CA - Y * SA); o[0] = cx + f * X / d; o[1] = cy + f * (Z * SA + Y * CA) / d; o[2] = f / d; return o; },   // o[2] = view units per metre there
    down(p, h) { const u = (p[0] - cx) / f, v = (p[1] - cy) / f, dy = v * CA - SA, dz = CA + v * SA; if (dy > -.08) return [clamp(EYE[0] + u * 3.2, -1.2, 1.2), .95]; const t = (h - EYE[1]) / dy; return [clamp(EYE[0] + u * t, -1.25, 1.25), clamp(EYE[2] + dz * t, -1.05, .95)]; },
  };
}
const edge = z => .77 * .5 / 1.7 * ((z + 1.9) * CA + 1.25 * SA) * .98;   // how far to the side grain may land and still be seen in every clip
function onTable(x, z) { z = clamp(z, -.62, .5); const m = edge(z); x = clamp(x, -m, m); const dx = x - LAMP[0], dz = z - LAMP[2], d = Math.hypot(dx, dz); if (d < .3) { x = LAMP[0] + dx / (d || 1) * .3; z = LAMP[2] + dz / (d || 1) * .3; } return [x, z]; }
const lit = (x, y, z) => { const a = x - LAMP[0], b = y - LAMP[1], c = z - LAMP[2]; return clamp(1.32 / (1 + 1.75 * (a * a + b * b + c * c)), .12, 1); };

/* ───────── the picture of the table, once ───────── */
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R,V;uniform float F;uniform int M,K;uniform mat3 Q;uniform vec3 P0;
const vec3 E=vec3(0.,1.25,-1.9),B=vec3(-.2,.75,.78);
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}
float h2(vec2 p){ivec2 i=ivec2(p)+4096;return float(pcg(uint(i.x)*7919u+pcg(uint(i.y)))>>8u)/16777216.;}
float h3(vec3 p){ivec3 i=ivec3(p)+4096;return float(pcg(uint(i.x)*7919u+pcg(uint(i.y)*104729u+pcg(uint(i.z))))>>8u)/16777216.;}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*n2(p);p=p*2.03+17.;w*=.5;}return a;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float jug(vec3 p){vec3 q=p-vec3(B.x,0.,B.z);float r=length(q.xz);float d=ell(q-vec3(0,.2,0),vec3(.165,.185,.165));d=smin(d,max(r-.028-.03*smoothstep(.62,.36,q.y),abs(q.y-.46)-.16),.09);d=min(d,length(max(vec2(r-.105,abs(q.y-.018)-.010),0.))-.008);return d;}
float shade(vec3 p){vec3 q=p-vec3(B.x,0.,B.z);float r=length(q.xz),h=clamp((q.y-.57)/.43,0.,1.),R1=mix(.315,.205,h);return max(abs(r-R1)*.965-.004,abs(q.y-.785)-.215);}
float map(vec3 p){vec2 e=vec2(p.z-1.12,abs(p.y+.045)-.045+.012);float t=length(max(e,0.))+min(max(e.x,e.y),0.)-.012;return min(min(t,2.5-p.z),min(jug(p),shade(p)));}
vec3 nor(vec3 p){vec2 e=vec2(.0009,-.0009);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 wood(vec2 q,out float gl,out float bump){ // boards run away from us; rings are a cut through a slightly bent trunk
 float w=.37,id=floor(q.x/w),fx=q.x-id*w;float s=h2(vec2(id,3.))*40.;vec2 u=vec2(q.x+s,q.y+s*.7);
 float bend=.10*(fb(vec2(u.x*2.2,u.y*.55))-.5)+.02*(fb(vec2(u.x*9.,u.y*2.2))-.5);float c=(h2(vec2(id,9.))-.5)*.5;float d=length(vec2(fx-w*.5+c+bend*2.4,.16+.05*sin(q.y*.9+s)));
 vec2 kn=vec2(w*(.3+.4*h2(vec2(id,5.))),-.5+1.3*h2(vec2(id,6.)));vec2 kd=(vec2(fx,q.y)-kn)*vec2(1.,.42);float kr=length(kd);float kk=exp(-kr*kr*900.)*step(.45,h2(vec2(id,7.)));d+=.10*exp(-kr*26.)*step(.45,h2(vec2(id,7.)));
 float ring=fract(d*34.);ring=smoothstep(0.,.72,ring)*(1.-smoothstep(.86,1.,ring));float fib=n2(vec2(u.x*230.,u.y*5.))*.6+n2(vec2(u.x*90.,u.y*2.2))*.4;float pore=smoothstep(.72,.9,n2(vec2(u.x*300.,u.y*14.)))*ring;
 float tone=h2(vec2(id,1.));vec3 a=mix(vec3(.40,.185,.070),vec3(.52,.27,.115),tone),b=mix(vec3(.17,.062,.020),vec3(.25,.10,.036),tone);
 vec3 col=mix(a,b,ring*.72+.10*fib);col*=.80+.38*fib;col*=1.-.35*pore;col=mix(col,vec3(.07,.026,.010),kk*.9);col*=.86+.28*fb(u*1.7);
 float gap=min(fx,w-fx);float g=smoothstep(.0008,.0045,gap);col*=mix(.10,1.,g);gl=(.55+.45*fib)*g*(1.-.4*ring);bump=(fib-.5)*.05+(ring-.5)*.018;return col;}
float body(vec3 p){vec3 d=B-p;float L=length(d);d/=L;float t=.02+.05*h2(gl_FragCoord.xy),s=1.;for(int i=0;i<34;i++){float h=jug(p+d*t);s=min(s,9.*h/t);t+=clamp(h*.8,.010,.07);if(s<.01||t>L-.06)break;}return smoothstep(0.,1.,s);}
float cone(vec3 p){vec3 d=B-p;float y=p.y<.57?.57:p.y>1.?1.:p.y;float k=(y-p.y)/d.y;vec2 h=p.xz+d.xz*k-B.xz;return p.y<.57?1.-smoothstep(.255,.37,length(h)):p.y>1.?1.-smoothstep(.12,.25,length(h)):0.;}
const vec3 W=vec3(1.,.60,.27),C=vec3(.26,.36,.62);
vec3 light(vec3 p,vec3 n,out float dir){vec3 d=B-p;float r2=dot(d,d);d/=sqrt(r2);dir=cone(p)*max(dot(n,d),0.)/(.18+r2);vec3 a=W*.105/(.35+r2)*(.45+.55*max(dot(n,d),0.));return W*dir*1.18+a+C*.010*(.6+.4*n.y);}
vec3 tone(vec3 c){c=max(c,0.);c=c*(2.2*c+.05)/(c*(2.05*c+.62)+.10);return pow(clamp(c,0.,1.),vec3(.4545));}
/* small things on the table */
float obj(vec3 p){float r=length(p.xz);if(K==0){vec2 q=vec2(r-.030,p.y*(1.-.10*p.y/.1)+.0);float d=length(q)-.074-.004*cos(atan(p.z,p.x)*5.)*smoothstep(.02,-.08,p.y);float st=length(p-vec3(clamp(p.y-.05,0.,.07)*.25,clamp(p.y,.03,.125),0.))-.0055;return min(d*.8,st);}
 if(K==1){float d=ell(p,vec3(.082,.070,.070));float a=n3(p*46.+vec3(3.)*n3(p*22.));d+=.0075*abs(a-.5)*2.-.004;d-=.007*exp(-p.y*p.y*9000.);return d*.6;}
 float x=abs(p.x);float d=ell(p,vec3(.062,.044,.044));vec2 q=vec2(x-.088,r*0.+length(p.yz));float fan=mix(.010,.046,clamp((x-.052)/.056,0.,1.));float an=atan(p.y,p.z);float pl=(length(p.yz)-fan*(1.+.16*cos(an*9.)));float slab=max(max(pl,.05-x),x-.108);float shell=max(slab,-(pl+.006));return min(d,shell)*.55;}
vec3 onor(vec3 p){vec2 e=vec2(.0008,-.0008);return normalize(e.xyy*obj(p+e.xyy)+e.yyx*obj(p+e.yyx)+e.yxy*obj(p+e.yxy)+e.xxx*obj(p+e.xxx));}
void small(vec2 uv){ // uv -1..1, transparent around
 vec3 f=normalize(vec3(0.,.07,0.)+P0-E),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);vec3 ro=-f*.6+(r*uv.x+u*uv.y)*.15,rd=f;mat3 T=transpose(Q);ro=T*ro;rd=T*rd;float t=.35,h;bool hit=false;
 for(int i=0;i<90;i++){h=obj(ro+rd*t);if(h<.0004){hit=true;break;}t+=h;if(t>.85)break;}if(!hit){o=vec4(0.);return;}
 vec3 p=ro+rd*t,n=onor(p),wn=Q*n,wp=Q*p;vec3 col;float gls=.25,pw=30.;
 if(K==0){float a=atan(p.z,p.x),s=n2(vec2(a*9.,p.y*7.))*.6+n2(vec2(a*26.,p.y*9.))*.4;col=mix(vec3(.50,.020,.012),vec3(.80,.34,.06),smoothstep(.50,.82,s*.55+.45*(.5+.5*sin(a+1.))));col=mix(col,vec3(.62,.50,.12),smoothstep(.045,.0,length(p.xz))*step(0.,p.y));col+=.10*step(.86,h3(p*260.));if(p.y>.062&&length(p.xz)<.03)col=mix(col,vec3(.11,.055,.02),step(length(p.xz),.022));gls=.75;pw=60.;}
 else if(K==1){float a=n3(p*46.+vec3(3.)*n3(p*22.));float c=abs(a-.5)*2.;col=mix(vec3(.50,.29,.13),vec3(.20,.09,.032),smoothstep(.30,.0,c)*.8+.2*n3(p*90.));gls=.12;pw=14.;}
 else{float a=atan(p.y,p.z);float s=smoothstep(-.12,.12,sin(a*3.+p.x*46.));bool body=abs(p.x)<.056;col=body?mix(vec3(.88,.72,.48),vec3(.62,.045,.03),s):mix(vec3(.85,.60,.25),vec3(.95,.80,.52),.5+.5*cos(a*9.));gls=.8;pw=70.;}
 vec3 L=normalize(B-P0-wp),v=-f;float dir=max(dot(wn,L),0.);vec3 q=B-P0;float at=1./(.18+dot(q,q));vec3 c=col*(W*dir*at*1.5+W*at*.17*(.7+.3*wn.y)+W*.05*max(-wn.y,0.)+C*.035);c+=W*gls*at*pow(max(dot(wn,normalize(L+v)),0.),pw)*.9;c+=C*.05*pow(1.-max(dot(wn,v),0.),3.);
 o=vec4(tone(c*1.35),1.);}
void grains(vec2 fc){ // atlas 8 x 2: turned grain, seen from the side with the crease and from its round back
 vec2 g=R/vec2(8.,2.),ce=floor(fc/g),uv=(fc-(ce+.5)*g)/g.y*2.3;float a=(ce.x)/8.*3.14159;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 ro=vec3(uv.x,3.,uv.y/.86);ro.yz=vec2(3.,uv.y*1.05);float d=0.;bool hit=false;vec3 p,n;
 vec3 L=normalize(vec3(-.35,.75,.75));float t=0.;
 for(int i=0;i<40;i++){p=vec3(uv.x,1.-t,uv.y*1.05);p.xz=m*p.xz;float cr=.10*exp(-p.z*p.z*150.)*smoothstep(1.,.5,abs(p.x))*(ce.y<.5?1.:.15);float wd=.40-.10*p.x;d=ell(p,vec3(.98,wd,wd))+cr*step(0.,p.y);d*=.6;if(d<.004){hit=true;break;}t+=d;if(t>2.)break;}
 if(!hit){o=vec4(0.);return;}
 vec2 e=vec2(.01,0.);float w0=.40-.10*p.x;n=normalize(p/vec3(.96,w0*w0,w0*w0));float cg=-300.*p.z*.10*exp(-p.z*p.z*150.)*(ce.y<.5?1.:.15);n=normalize(n-vec3(0.,0.,cg*.35));L.xz=m*L.xz;
 float k=max(dot(n,L),0.);vec3 col=mix(vec3(.58,.31,.11),vec3(.86,.60,.28),smoothstep(-.9,.7,p.x)+.15*n3(p*9.));col=mix(col,vec3(.93,.80,.55),smoothstep(.80,.98,p.x)*.6);col*=1.-.45*exp(-p.z*p.z*220.)*(ce.y<.5?1.:.1);
 o=vec4(tone(col*(W*1.9*k+W*.34+C*.05)+W*.55*pow(max(dot(n,normalize(L+vec3(0,1,0))),0.),28.)),1.);}
void main(){vec2 fc=gl_FragCoord.xy;if(M==1){small(fc/R*2.-1.);return;}if(M==2){grains(fc);return;}
 vec2 p=(fc/R-.5)*V/F;const float ca=.92717,sa=.37464;vec3 rd=normalize(vec3(p.x,p.y*ca-sa,ca+p.y*sa));float t=0.,h;int i=0;for(;i<110;i++){h=map(E+rd*t);if(h<.0006*t+.0002)break;t+=h*.92;if(t>7.)break;}
 vec3 q=E+rd*t,n=nor(q),c=vec3(0.);float dir,gls;
 float dj=jug(q),ds=shade(q);
 if(ds<.004){ // linen, glowing from inside
  vec3 u=q-vec3(B.x,0.,B.z);float a=atan(u.z,u.x);bool inn=dot(n,vec3(u.x,0.,u.z))<0.;float y=(q.y-.57)/.43;float hot=1./(.055+dot(q-B,q-B)*2.2)*.30;float wv=.93+.07*sin(a*420.)*sin(q.y*900.)+.08*(n2(vec2(a*60.,q.y*14.))-.5)+.05*(n2(vec2(a*9.,q.y*150.))-.5);
  float f=exp(-pow((y-.38)*1.7,2.))*(.55+.45*max(0.,-u.z/.3));c=vec3(1.,.50,.18)*(hot*.36+.20)*(.42+.75*f)*wv*(inn?1.7:1.);c*=1.-.45*(smoothstep(.04,.015,y)+smoothstep(.96,.985,y));
 }else if(dj<.004){ // glazed clay
  vec3 col=mix(vec3(.030,.075,.105),vec3(.05,.12,.15),n3(q*vec3(9.,30.,9.)));float yy=q.y;col=mix(col,vec3(.62,.44,.22),smoothstep(.012,.0,abs(yy-.30)-.004)*.8);c=col*light(q,n,dir)*1.6;vec3 rf=reflect(rd,n);
  vec3 tl=B+vec3(0,.03,0)-q;float a=max(dot(rf,normalize(tl)),0.);c+=W*(.55*pow(a,26.)+.05*pow(a,4.));vec3 wl=normalize(vec3(.9,.45,-.5));c+=C*.10*pow(max(dot(rf,wl),0.),24.)+W*.06*max(-n.y*.2+max(-rf.y,0.),0.)*.8;
 }else if(q.z>2.45){ // plaster wall
  float pl=fb(q.xy*vec2(3.,3.))*.6+fb(q.xy*19.)*.25;vec3 col=vec3(.34,.235,.165)*(.72+.5*pl);n=normalize(n+vec3(fb(q.xy*26.)-.5,fb(q.xy*26.+9.)-.5,0.)*.35);c=col*light(q,n,dir)*1.05;
 }else{float bm;vec3 col=wood(q.xz,gls,bm);if(q.z>1.105&&n.y<.6)col*=.5;n=normalize(n+vec3(bm,0.,bm*.2));c=col*light(q,n,dir);float s=body(q);c*=mix(.30,1.,s);
  vec3 u=q-vec3(B.x,0.,B.z);c*=1.-.62*exp(-pow(max(length(u.xz)-.10,0.)*17.,1.2));
  vec3 rf=reflect(rd,normalize(n+vec3(0.,0.,0.)));vec3 sc=vec3(B.x,.76,B.z);float k=max(dot(sc-q,rf),0.);vec3 cp=q+rf*k-sc;float g=exp(-dot(cp*vec3(1.,.72,1.),cp*vec3(1.,.72,1.))*13.);float fr=.05+.95*pow(1.-max(dot(-rd,vec3(0,1,0)),0.),5.);c+=vec3(1.,.55,.23)*g*fr*gls*1.35;c+=C*.012*fr*gls;}
 vec3 sc=vec3(B.x,.79,B.z)-E;float al=dot(sc,rd);vec3 cl=sc-rd*al;float gd=dot(cl,cl);if(al<t+1.)c+=W*(.030*exp(-gd*3.2)+.050*exp(-gd*14.));
 vec3 x=tone(c*1.55);x+=(h2(fc)-.5)/255.;o=vec4(x,1.);}`;

function studio() { // our own small GL: table once, treats and grain sprites on demand
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null; const pr = gl.createProgram();
  for (const [ty, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(ty); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.warn('siatie', gl.getShaderInfoLog(h)); return null; } }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('siatie', gl.getProgramInfoLog(pr)); return null; }
  const U = n => gl.getUniformLocation(pr, n), u = { R: U('R'), V: U('V'), F: U('F'), M: U('M'), K: U('K'), Q: U('Q'), P0: U('P0') }, vao = gl.createVertexArray();
  const go = (w, h, m) => { if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h; gl.viewport(0, 0, w, h); gl.useProgram(pr); gl.bindVertexArray(vao); gl.uniform2f(u.R, w, h); gl.uniform1i(u.M, m); };
  const fire = () => { gl.drawArrays(gl.TRIANGLES, 0, 3); return cv; };
  return {
    table(w, h, view) { go(w, h, 0); gl.uniform2f(u.V, view[0], view[1]); gl.uniform1f(u.F, focalOf(view)); return fire(); },
    treat(k, rot, pos, s) { go(s, s, 1); gl.uniform1i(u.K, k); gl.uniformMatrix3fv(u.Q, false, rot); gl.uniform3f(u.P0, ...pos); return fire(); },
    grains(s) { go(s * 8, s * 2, 2); return fire(); },
    lost: () => gl.isContextLost(), free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.width = cv.height = 1; },
  };
}
function plainTable(g, W, H, cam, k) { // phones without WebGL 2
  const y0 = H - cam.at(0, 0, 1.12)[1] * k, b = g.createLinearGradient(0, 0, 0, y0); b.addColorStop(0, '#1a110d'); b.addColorStop(1, '#3a2416'); g.fillStyle = b; g.fillRect(0, 0, W, y0); g.fillStyle = '#6b3d1d'; g.fillRect(0, y0, W, H - y0);
  const R = rng(5); for (let i = -40; i < 40; i++) { const x = i * .046, a = cam.at(x, 0, 1.12), c = cam.at(x + .02 * R(), 0, -1.2); g.strokeStyle = `rgba(40,18,6,${i % 8 ? .12 + .2 * R() : .8})`; g.lineWidth = k * .003; g.beginPath(); g.moveTo(a[0] * k, H - a[1] * k); g.lineTo(c[0] * k, H - c[1] * k); g.stroke(); }
  const l = cam.at(LAMP[0], .8, LAMP[2]), q = g.createRadialGradient(l[0] * k, H - l[1] * k, 0, l[0] * k, H - l[1] * k, H * .55); q.addColorStop(0, 'rgba(255,200,120,.85)'); q.addColorStop(.12, 'rgba(255,170,80,.4)'); q.addColorStop(.6, 'rgba(20,8,2,.35)'); q.addColorStop(1, 'rgba(10,5,2,.85)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
}

/* ───────── sprites in 2D ───────── */
function kernelSprites() { // [ripe 0..2][light 0..2][side 0..1]
  const base = [[118, 142, 62], [196, 168, 74], [236, 178, 84]], out = [];
  for (const b of base) out.push([.62, .92, 1.2].map(l => [0, 1].map(s => {
    const c = document.createElement('canvas'), w = c.width = 34, h = c.height = 74, g = c.getContext('2d'), q = k => `rgb(${b.map((v, i) => clamp(v * l * k * [1.06, .94, .74][i] + 6, 0, 255) | 0).join()})`;
    const gr = g.createLinearGradient(s ? w : 0, 0, s ? 0 : w, 0); gr.addColorStop(0, q(1.25)); gr.addColorStop(.45, q(.95)); gr.addColorStop(1, q(.42)); g.fillStyle = gr;
    g.beginPath(); g.moveTo(w / 2, 1); g.bezierCurveTo(w * .98, h * .30, w * .94, h * .82, w / 2, h - 1); g.bezierCurveTo(w * .06, h * .82, w * .02, h * .30, w / 2, 1); g.fill();
    g.strokeStyle = q(.5); g.lineWidth = 1.6; g.beginPath(); g.moveTo(w / 2, 5); g.quadraticCurveTo(w * (s ? .62 : .38), h * .5, w / 2, h - 5); g.stroke(); g.strokeStyle = q(1.6); g.lineWidth = 1.1; g.beginPath(); g.moveTo(w * (s ? .8 : .2), h * .34); g.quadraticCurveTo(w * (s ? .84 : .16), h * .52, w * (s ? .72 : .28), h * .74); g.stroke(); return c;
  })));
  return out;
}
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, mul = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };

const S = {
  sk: { title: 'Posivannja', verb: 'Zasej', line: 'Ukrajinský zvyk na 1. januára: zrno na stole, aby bolo všetkého dosť.', start: 'Rozsvietiť lampu', hint: 'Vezmi zrno prstom a hoď ho zboku na stôl.', more: 'Pridaj, koľko chceš. Potom ho pošli.', full: 'Toľko zrna stačí na celý rok.', send: 'Pošli', note: 'Kedysi zasievali ako prví chlapci. Dnes zasieva každý.', mean: 'Sejem, sejem, zasievam, šťastný nový rok vám prajem!', title2: 'Zrno je na ceste', line2: 'Kto otvorí odkaz, tomu padne na stôl presne tak, ako odletelo z tvojej ruky.', link: 'Sejem ti na šťastie. Ťukni raz a zrno padne na tvoj stôl.', tap: 'Niekto ti posiela zrno. Ťukni na stôl.', back: 'Pošli späť malý darček', apple: 'Jablko', walnut: 'Orech', sweet: 'Cukrík', title3: 'Darček je na ceste', line3: 'Za zasiate zrno sa vracia niečo dobré.', linkB: 'Ďakujem za zrno. Toto je pre teba.', got: 'Darček za tvoje zrno. Ťukni na stôl.', gotT: 'Dobrú chuť', gotL: 'Nech je v tvojom roku 2027 všetkého dosť.', own: 'Zasiať', bad: 'Tento odkaz sa nedá prečítať. Zasej si vlastné zrno.' },
  en: { title: 'Posivannia', verb: 'Sow', line: 'A Ukrainian custom for 1 January: grain on the table, so there is enough of everything.', start: 'Light the lamp', hint: 'Take some grain with a finger and throw it in from the side.', more: 'Add as much as you like. Then send it.', full: 'That is grain enough for the whole year.', send: 'Send', note: 'Boys used to be the first to sow. Today everyone does.', mean: 'I sow, I sow, I scatter grain, and wish you all a happy New Year!', title2: 'The grain is on its way', line2: 'Whoever opens the link will see it land exactly the way it left your hand.', link: 'I am sowing you good luck. Tap once and the grain lands on your table.', tap: 'Someone is sending you grain. Tap the table.', back: 'Send a small treat back', apple: 'Apple', walnut: 'Walnut', sweet: 'Sweet', title3: 'The treat is on its way', line3: 'Something good comes back for the grain.', linkB: 'Thank you for the grain. This is for you.', got: 'A treat for your grain. Tap the table.', gotT: 'Enjoy it', gotL: 'May 2027 bring you enough of everything.', own: 'Sow', bad: 'This link can’t be read. Sow some grain of your own.' },
  es: { title: 'Posivannia', verb: 'Siembra', line: 'Costumbre ucraniana del 1 de enero: grano en la mesa para que no falte de nada.', start: 'Encender la lámpara', hint: 'Coge grano con el dedo y lánzalo desde un lado.', more: 'Añade cuanto quieras. Después, envíalo.', full: 'Con este grano hay para todo el año.', send: 'Enviar', note: 'Antes los primeros en sembrar eran los chicos. Hoy siembra todo el mundo.', mean: 'Siembro, siembro y reparto grano: ¡feliz Año Nuevo!', title2: 'El grano va de camino', line2: 'Quien abra el enlace lo verá caer tal como salió de tu mano.', link: 'Te siembro buena suerte. Toca una vez y el grano caerá en tu mesa.', tap: 'Alguien te envía grano. Toca la mesa.', back: 'Devuelve un pequeño detalle', apple: 'Manzana', walnut: 'Nuez', sweet: 'Caramelo', title3: 'El detalle va de camino', line3: 'A cambio del grano vuelve algo bueno.', linkB: 'Gracias por el grano. Esto es para ti.', got: 'Un detalle por tu grano. Toca la mesa.', gotT: 'Que aproveche', gotL: 'Que en 2027 no te falte de nada.', own: 'Sembrar', bad: 'No se puede leer este enlace. Siembra tu propio grano.' },
  uk: { title: 'Посівання', verb: 'Посійте', line: 'Зерно на столі — щоб у новому році всього було вдосталь.', start: 'Засвітити лампу', hint: 'Візьміть зерно пальцем і киньте збоку на стіл.', more: 'Сійте, скільки хочете. Потім надішліть.', full: 'Цього зерна вистачить на цілий рік.', send: 'Надіслати', note: 'Колись першими засівали хлопці. Сьогодні засіває кожен.', mean: '', title2: 'Зерно вже в дорозі', line2: 'Хто відкриє посилання, побачить, як воно падає — точно так, як ви його кинули.', link: 'Сію, сію, посіваю, з Новим роком вас вітаю! Торкніться раз — і зерно впаде на ваш стіл.', tap: 'Вам надіслали зерно. Торкніться столу.', back: 'Надішліть у відповідь гостинець', apple: 'Яблуко', walnut: 'Горіх', sweet: 'Цукерка', title3: 'Гостинець уже в дорозі', line3: 'За зерно повертається щось добре.', linkB: 'Дякую за зерно. Це гостинець для вас.', got: 'Гостинець за ваше зерно. Торкніться столу.', gotT: 'Смачного', gotL: 'Нехай у 2027 році всього буде вдосталь.', own: 'Засіяти', bad: 'Це посилання не читається. Засійте власне зерно.' },
};

/* ───────── the gift: bytes ───────── */
const q8 = (v, a, b) => Math.round(clamp((v - a) / (b - a)) * 255), u8 = (v, a, b) => a + v / 255 * (b - a);
/** Everything a throw is made of; rounded to bytes at once, so both sides see the very same fall. */
const pack = o => [Math.round(clamp(o.dt * 10, 0, 255)), q8(o.fx, -1.3, 1.3), q8(o.fz, -1.1, 1), q8(o.gx, -1, 1), q8(o.gz, -.7, .6), q8(o.sp, .04, .3), clamp(Math.round(o.n), 4, 14)];
const unpack = b => ({ dt: b[0] / 10, fx: u8(b[1], -1.3, 1.3), fz: u8(b[2], -1.1, 1), gx: u8(b[3], -1, 1), gz: u8(b[4], -.7, .6), sp: u8(b[5], .04, .3), n: clamp(b[6], 4, 14) });
function read(ctx) { const r = new ctx.link.Reader(ctx.payload), kind = r.u8(); if (kind === 1) { const n = r.u8(), seed = r.u16(), T = []; if (n < 1 || n > MAX) return null; for (let i = 0; i < n; i++) T.push(unpack(r.bytes(7))); return r.ok && !r.left ? { seed, T } : null; } if (kind === 2) { const t = r.u8(), seed = r.u16(); return r.ok && !r.left && t < 3 ? { treat: t, seed } : null; } return null; }

export default {
  id: 'siatie',
  needs: { camera: null, motion: false, mic: false, body: null, seg: false },
  strings: S,
  icon(g, s, t) { // grain falls, an ear sways in lamplight
    g.save(); g.scale(s, s); g.lineCap = 'round'; const h = g.createRadialGradient(.5, .44, .02, .5, .44, .48); h.addColorStop(0, 'rgba(242,170,78,.38)'); h.addColorStop(1, 'rgba(232,112,58,0)'); g.fillStyle = h; g.fillRect(0, 0, 1, 1);
    const sw = .035 * Math.sin(t * 1.2); g.strokeStyle = '#c99a4a'; g.lineWidth = .026; g.beginPath(); g.moveTo(.6, .93); g.quadraticCurveTo(.6, .62, .6 + sw, .46); g.stroke();
    for (let i = 0; i < 9; i++) { const f = i / 8, y = .5 - .35 * f, x = .6 + sw * (1 + f * 1.4), d = i === 8 ? 0 : i % 2 ? 1 : -1; g.save(); g.translate(x + d * .045, y); g.rotate(d * .5 + sw * 2); g.fillStyle = d > 0 ? '#d79b43' : '#f4ca72'; g.beginPath(); g.ellipse(0, 0, .034, .068, 0, 0, TAU); g.fill(); g.restore(); }
    for (let i = 0; i < 6; i++) { const k = (t * .42 + i / 6) % 1, x = .04 + .46 * k + .05 * Math.sin(i * 7), y = .30 + .62 * k * k + .05 * Math.sin(i * 3); g.save(); g.globalAlpha = Math.min(1, k * 6, (1 - k) * 7); g.translate(x, y); g.rotate(i + t * 2); g.fillStyle = '#f2c98a'; g.beginPath(); g.ellipse(0, 0, .036, .018, 0, 0, TAU); g.fill(); g.restore(); }
    g.restore();
  },
  mount(ctx) {
    const { ui, scene, audio } = ctx, t = ctx.t, uk = ctx.lang === 'uk' || ctx.region.ua;
    scene.sky.stars = -1; scene.look.vignette = .18;
    let gift = ctx.payload ? read(ctx) : null; if (ctx.payload && !gift) ui.toast(t('bad'));
    let mode = gift ? (gift.treat !== undefined ? 'gotTreat' : 'gotGrain') : 'sow', seed = gift ? gift.seed : ctx.freshSeed() & 65535;
    let st = null; try { st = studio(); } catch (e) { console.warn(e); } let cam = camera(scene.view), key = '', bg = null, atlas = null, cell = 48, T = 0, dead = false;
    const kern = kernelSprites(), grains = [], ears = [], throws = [], line = { t: -1, a: 0 }, dust = new Float32Array(8 * 46), D = rng(8), motes = Array.from({ length: 46 }, () => [D() * 1.3 - .75, .05 + D() * .95, D() * 1.0 - .1, D() * 6, .5 + D()]);
    let hand = null, treat = null, lastThrow = 0, queue = [], noise = 0, wrote = false, sent = false, pend = null, tapped = false, note = null, back = false;
    // the line about the alarm: always there, never part of a clip
    if (uk) { note = document.createElement('p'); note.textContent = ALARM; note.lang = 'uk'; note.id = 'siatieNote'; note.style.cssText = 'position:absolute;left:70px;right:70px;top:calc(env(safe-area-inset-top,0px) + 13px);text-align:center;font-size:13.5px;line-height:1.35;color:#e9dcc3;text-wrap:balance;text-shadow:0 1px 4px #000'; document.getElementById('play')?.append(note); }

    function room() { // (re)draw the table; the settled grain is baked into it
      const L = scene.back, W = L.W, H = L.H, view = scene.view; cam = camera(view); key = W + 'x' + H; bg = document.createElement('canvas'); const s = Math.min(1, 860 / Math.min(W, H)); bg.width = Math.round(W * s); bg.height = Math.round(H * s); const g = bg.getContext('2d');
      if (st && !st.lost()) g.drawImage(st.table(bg.width, bg.height, view), 0, 0); else plainTable(g, bg.width, bg.height, cam, Math.min(bg.width, bg.height));
      cell = clamp(Math.round(L.k * .062), 20, 96); atlas = document.createElement('canvas'); atlas.width = cell * 8; atlas.height = cell * 2; const a = atlas.getContext('2d');
      if (st && !st.lost()) a.drawImage(st.grains(cell), 0, 0); else for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { a.save(); a.translate((i + .5) * cell, (r + .5) * cell); a.rotate(-i / 8 * Math.PI); a.fillStyle = '#c98f45'; a.beginPath(); a.ellipse(0, 0, cell * .43, cell * .18, 0, 0, TAU); a.fill(); a.fillStyle = '#efc886'; a.beginPath(); a.ellipse(0, -cell * .05, cell * .3, cell * .07, 0, 0, TAU); a.fill(); a.restore(); }
      L.g.setTransform(1, 0, 0, 1, 0, 0); L.g.globalAlpha = 1; L.g.drawImage(bg, 0, 0, W, H); for (const p of grains) if (p.done) stamp(L.g, L, p); L.touch(); scene.front.clear();
    }
    const v3 = [0, 0, 0], v4 = [0, 0, 0];
    function stamp(g, L, p) { // shadow away from the lamp, then the grain
      const k = L.k, H = L.H, lx = LAMP[0], ly = LAMP[1], lz = LAMP[2], q = ly / Math.max(.1, ly - p.y - .012), sx = lx + (p.x - lx) * q, sz = lz + (p.z - lz) * q, b = lit(p.x, p.y, p.z);
      const s = cam.at(sx, 0, sz, v4), near = 1 / (1 + p.y * 7), r = s[2] * k * (.016 + p.y * .05); g.globalAlpha = .62 * near * clamp(b * 1.5); g.fillStyle = '#120600';
      const dx = sx - lx, dz = sz - lz, an = Math.atan2(-dz * .55, dx); g.beginPath(); g.ellipse(s[0] * k, H - s[1] * k, r * (1.15 + .5 * Math.hypot(dx, dz)), r * .52, an, 0, TAU); g.fill();
      if (p.y < .05) { g.globalAlpha = .28 * near; g.beginPath(); g.ellipse(s[0] * k, H - s[1] * k, r * 1.7, r * .8, 0, 0, TAU); g.fill(); }
      const c = cam.at(p.x, p.y + .008, p.z, v3), w = c[2] * k * .037 * p.s, col = ((Math.floor(p.a / Math.PI * 8) % 8) + 8) % 8, row = p.back ? 0 : 1; g.globalAlpha = 1; g.drawImage(atlas, col * cell, row * cell, cell, cell, c[0] * k - w / 2, H - c[1] * k - w / 2, w, w);
      const dim = 1 - clamp(b * 1.45); if (dim > .05) { g.globalAlpha = dim * .8; g.fillStyle = '#1c0a02'; g.beginPath(); g.ellipse(c[0] * k, H - c[1] * k, w * .43, w * .19, -p.a, 0, TAU); g.fill(); } g.globalAlpha = 1;
    }

    /* throwing */
    function sow(raw, ix) { // raw = 7 bytes
      const o = unpack(raw), R = rng(seed * 131 + ix * 7919), [gx, gz] = onTable(o.gx, o.gz), dx = gx - o.fx, dz = gz - o.fz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let kept = 0;
      for (let i = 0; i < o.n; i++) {
        const a = (R() + R() + R() - 1.5) * o.sp * 1.9, b = (R() + R() - 1) * o.sp * .8, to = onTable(gx + ux * a - uz * b, gz + uz * a + ux * b), F = .5 + .24 * R() + .12 * a, y0 = .46 + .05 * R(), x0 = o.fx + (R() - .5) * .07, z0 = o.fz + (R() - .5) * .07;
        const p = { x: x0, y: y0, z: z0, vx: (to[0] - ux * .05 - x0) / F, vy: (GR * F * F / 2 - y0) / F, vz: (to[1] - uz * .05 - z0) / F, a: R() * TAU, w: (R() - .5) * 26, s: .86 + .3 * R(), back: R() < .5, wait: i * .021 + R() * .03, acc: 0, hits: 0, done: false, ear: null, r: R() };
        if (i % 3 === 1 && kept < 4) { p.ear = { r: R(), h: .56 + .30 * R(), lean: (R() - .5) * .22, leanz: (R() - .5) * .12, ph: R() * 6, delay: .5 + 1.6 * R(), side: R() < .5 ? 1 : -1, side2: R() }; kept++; }
        grains.push(p);
      }
      audio.rustle({ sec: .42, gain: .55, pan: clamp(o.fx, -.7, .7) }); lastThrow = T;
    }
    function settle(p) {
      p.done = true; p.y = 0; stamp(scene.back.g, scene.back, p); scene.back.touch(); const e = p.ear; if (!e) return;
      for (const q of ears) if (Math.hypot(q.x - p.x, (q.z - p.z) * .8) < .072) return; if (ears.length >= [18, 26, 32][scene.tier ?? 1]) return;
      ears.push({ x: p.x, z: p.z, t: -e.delay, ...e, rung: false }); ears.sort((a, b) => b.z - a.z);
    }
    function fall(p, dt) {
      if (p.wait > 0) { p.wait -= dt; return; } p.acc += dt;
      while (p.acc >= STEP && !p.done) {
        p.acc -= STEP; p.vy -= GR * STEP; p.x += p.vx * STEP; p.y += p.vy * STEP; p.z += p.vz * STEP; p.a += p.w * STEP;
        if (p.y <= 0 && p.vy < 0) { p.y = 0; if (!p.hits++ && T > noise) { noise = T + .035; audio.rustle({ sec: .09, gain: .22 + .25 * p.r, pan: clamp(p.x, -.8, .8) }); } p.vy *= -(.30 + .12 * p.r); p.vx *= .46; p.vz *= .46; p.w *= .5; if (p.vy < .16) p.vy = 0; }
        if (p.y <= 0 && p.vy <= 0) { p.vx *= .955; p.vz *= .955; p.w *= .95; p.vy = 0; p.y = 0; if (Math.hypot(p.vx, p.vz) < .02 && Math.abs(p.w) < .6) settle(p); }
      }
    }
    function cast(from, to, sp, n) {
      if (throws.length >= MAX || mode !== 'sow' || sent) return; const g = onTable(to[0], to[1]), raw = pack({ dt: throws.length ? Math.min(3, T - lastThrow) : 0, fx: from[0], fz: from[1], gx: g[0], gz: g[1], sp, n });
      throws.push(raw); sow(raw, throws.length - 1); ui.hint(throws.length >= MAX ? t('full') : t('more')); if (!wrote) { wrote = true; ui.actions([{ id: 'send', label: t('send'), primary: true, on: send }]); }
    }

    /* sending */
    function send() {
      if (sent || !throws.length) return; sent = true; ui.actions([]); ui.hint(null); hand = null; line.t = T; const W = new ctx.link.Writer(); W.u8(1).u8(throws.length).u16(seed); throws.forEach(b => W.bytes(b)); let link = null; try { link = ctx.link.make(LINK.SOW, W.done()); } catch (e) { console.warn(e); }
      pend = { at: T + 3.6, go() { ctx.reward({ seed, score: throws.length }); ui.result({ title: t('title2'), line: t('line2'), link, linkText: t('link'), again: true, againText: t('own') }); } };
    }
    function offer() { ui.hint(t('back')); ui.actions(TREATS.map((id, i) => ({ id, label: t(id), on: () => give(i) }))); back = true; }
    function give(i) {
      ui.actions([]); ui.hint(null); back = false; bring(i, seed); const W = new ctx.link.Writer(); W.u8(2).u8(i).u16(seed); let link = null; try { link = ctx.link.make(LINK.SOW, W.done()); } catch (e) { console.warn(e); }
      pend = { at: T + 3.4, go() { ctx.reward({ seed, score: gift?.T?.length || 1 }); ui.result({ title: t('title3'), line: t('line3'), link, linkText: t('linkB'), again: true, againText: t('own') }); } };
    }
    function bring(kind, sd) { const R = rng(sd * 17 + 3); treat = { kind, t: 0, x1: .10 + .06 * R(), z1: -.40 + .05 * R(), x0: .95, yaw: [.5, .35, -.45][kind] + .3 * (R() - .5), far: .85 }; audio.rustle({ sec: .5, gain: .3, pan: .5 }); }
    function open() { // the one tap of the receiver
      if (tapped) return; tapped = true; ui.hint(null); line.t = T;
      if (mode === 'gotTreat') { bring(gift.treat, seed); pend = { at: T + 5, go() { ctx.reward({ seed, score: 1 }); ui.result({ title: t('gotT'), line: t('gotL'), again: true, againText: t('own') }); } }; return; }
      let at = T + .35; gift.T.forEach((o, i) => { at += i ? clamp(o.dt, .5, 1.5) : 0; queue.push([at, pack(o), i]); }); pend = { at: at + 5.6, go: offer };
    }

    /* drawing */
    const curve = (e, s, sway, o) => { const q = s * s, hgt = e.h * e.g; return cam.at(e.x + (e.lean * e.g + sway) * q, hgt * s * (1 - .06 * q), e.z + e.leanz * q * e.g, o); };
    const a3 = [0, 0, 0], b3 = [0, 0, 0], c3 = [0, 0, 0];
    function shadowOf(g, L, e, sway) { // the ear between lamp and table draws a real shadow
      const k = L.k, H = L.H; g.beginPath(); let n = 0, w = 0; for (let i = 0; i <= 7; i++) { const s = i / 7, y = e.h * e.g * s * (1 - .06 * s * s), x = e.x + (e.lean * e.g + sway) * s * s, z = e.z + e.leanz * s * s * e.g; if (y > .60) break; const q = LAMP[1] / (LAMP[1] - y), X = LAMP[0] + (x - LAMP[0]) * q, Z = LAMP[2] + (z - LAMP[2]) * q; if (Z < -1.25 || Math.abs(X) > 1.6) break; const c = cam.at(X, 0, Z, a3); w = c[2]; if (n++) g.lineTo(c[0] * k, H - c[1] * k); else g.moveTo(c[0] * k, H - c[1] * k); }
      if (n > 1) { const b = lit(e.x, 0, e.z); g.strokeStyle = `rgba(16,6,0,${.26 * clamp(b * 1.5)})`; g.lineWidth = w * k * .034; g.stroke(); g.strokeStyle = `rgba(16,6,0,${.42 * clamp(b * 1.5)})`; g.lineWidth = w * k * .013; g.stroke(); }
    }
    function drawEar(g, L, e) {
      const k = L.k, H = L.H, gr = e.g, ripe = ss(2.4, 7.5, e.t), sway = .022 * Math.sin(T * .8 + e.ph + e.x * 3) + .009 * Math.sin(T * 1.9 + e.ph * 2), li = lit(e.x, e.h * gr * .7, e.z), lv = li > .50 ? 2 : li > .27 ? 1 : 0, m = clamp(.28 + li * 1.25, .42, 1.2);
      const col = (r, gg, b, q = 1) => `rgb(${clamp(r * m * q, 0, 255) | 0},${clamp(gg * m * q * .95, 0, 255) | 0},${clamp(b * m * q * .82, 0, 255) | 0})`, C = [mix(112, 214, ripe), mix(138, 164, ripe), mix(58, 78, ripe)];
      const u = curve(e, 0, sway, a3)[2] * k; g.lineCap = g.lineJoin = 'round';
      // leaves
      for (let j = 0; j < 2; j++) { const s0 = j ? .46 : .24, op = ss(.25 + .25 * j, .8 + .2 * j, gr); if (op <= 0) continue; const p = curve(e, s0, sway, b3), d = (j ? -1 : 1) * e.side, len = u * (.20 + .07 * e.side2) * op, x = p[0] * k, y = H - p[1] * k, tx = x + d * len * .95, ty = y - len * (.42 - .5 * ripe * (.5 + .5 * j)) + Math.sin(T * .9 + e.ph + j) * u * .008; g.fillStyle = col(C[0], C[1], C[2], j ? .86 : .68); g.beginPath(); g.moveTo(x, y + u * .010); g.quadraticCurveTo(x + d * len * .35, y - len * .62, tx, ty); g.quadraticCurveTo(x + d * len * .38, y - len * .44, x, y - u * .012); g.fill(); }
      // stem: dark side, then the lit side
      for (const [w, q, o] of [[.0125, .52, 0], [.0062, 1.12, -.0026]]) { g.strokeStyle = col(C[0], C[1], C[2], q); g.lineWidth = u * w; g.beginPath(); for (let i = 0; i <= 9; i++) { const p = curve(e, i / 9 * .97, sway, b3), x = p[0] * k + u * o, y = H - p[1] * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
      const f = ss(.42, 1, gr); if (f <= .01) return; const N = 9, r0 = ripe * 2, i0 = Math.min(1, Math.floor(r0)), fr = r0 - i0, S0 = kern[i0][lv], S1 = kern[i0 + 1][lv];
      // awns first, in one path
      g.strokeStyle = col(C[0] * 1.12, C[1] * 1.12, C[2] * 1.3, 1.05); g.lineWidth = Math.max(.7, u * .0024); g.beginPath();
      const seat = [], kh = u * .062 * (.35 + .65 * f), kw = kh * .48;
      for (let i = 0; i < N; i++) { const s = 1 - .30 * f * (1 - i / (N - 1)), p = curve(e, s, sway, b3), q = curve(e, Math.max(0, s - .05), sway, c3), an = Math.atan2(p[0] - q[0], p[1] - q[1]), x = p[0] * k, y = H - p[1] * k; for (const d of i === N - 1 ? [0] : [-1, 1]) { const a = an + d * (.42 - .16 * i / N), ax = x + d * Math.cos(an) * kw * .62, ay = y + d * Math.sin(an) * kw * .62; seat.push(ax, ay, a, d); const L2 = u * (.115 + .035 * Math.sin(i * 5 + d + e.ph)) * f, w = an + d * (.24 - .012 * i) + .05 * Math.sin(T * 1.3 + i + e.ph); g.moveTo(ax + Math.sin(a) * kh * .5, ay - Math.cos(a) * kh * .5); g.lineTo(ax + Math.sin(a) * kh * .5 + Math.sin(w) * L2, ay - Math.cos(a) * kh * .5 - Math.cos(w) * L2); } }
      g.stroke();
      for (let i = 0; i < seat.length; i += 4) { const a = seat[i + 2], c = Math.cos(a), s = Math.sin(a), sd = seat[i + 3] * (e.x - LAMP[0]) > 0 ? 1 : 0; g.setTransform(c, s, -s, c, seat[i], seat[i + 1]); const im = seat[i + 3] > 0 ? 1 : 0, w = kw * 1.08; if (fr < .97) g.drawImage(S0[im ^ (sd ? 0 : 1)], -w / 2, -kh / 2, w, kh); if (fr > .03) { g.globalAlpha = fr; g.drawImage(S1[im ^ (sd ? 0 : 1)], -w / 2, -kh / 2, w, kh); g.globalAlpha = 1; } }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    function drawTreat(g, L) {
      const k = L.k, H = L.H, q = treat, dur = 2.3, s = clamp(q.t / dur), e = 1 - (1 - s) ** 2.6, x = mix(q.x0, q.x1, e), z = q.z1, r = [.098, .066, .046][q.kind], bob = q.kind === 2 ? .035 * Math.abs(Math.sin(s * 15)) * (1 - s) ** 1.5 : 0, y = r - .012 + bob, roll = q.kind === 2 ? (1 - e) * 2 : (x - q.x1) / -r * -1;
      const b = lit(x, y, z), sh = cam.at(x + (x - LAMP[0]) * .10, 0, z + (z - LAMP[2]) * .09, a3), u = sh[2] * k; g.save(); g.translate(sh[0] * k, H - sh[1] * k); const an = Math.atan2((LAMP[2] - z) * .5, x - LAMP[0]); g.rotate(an); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(12,4,0,${.85 * b + .1})`); gr.addColorStop(.55, `rgba(12,4,0,${.55 * b + .08})`); gr.addColorStop(1, 'rgba(12,4,0,0)'); g.scale(u * r * 1.9, u * r * .8); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
      const c = cam.at(x, y, z, b3), S2 = Math.round(clamp(c[2] * k * .3, 64, 420)), w = c[2] * k * .30, X = c[0] * k - w / 2, Y = H - c[1] * k - w / 2;
      if (st && !st.lost()) { if (s < 1 || !q.im || q.size !== S2) { const im = st.treat(q.kind, mul(rotZ(-roll + (q.kind === 0 ? -.13 : 0)), rotY(q.yaw)), [x, y, z], S2); q.im = q.im || document.createElement('canvas'); q.size = S2; q.im.width = q.im.height = S2; q.im.getContext('2d').drawImage(im, 0, 0); } g.drawImage(q.im, X, Y, w, w); }
      else { const R2 = u * r, h = g.createRadialGradient(c[0] * k - R2 * .4, H - c[1] * k - R2 * .5, R2 * .1, c[0] * k, H - c[1] * k, R2); const [a1, a2] = [['#f08a5a', '#6a0d08'], ['#d3a066', '#4a2610'], ['#ffd58a', '#a3261a']][q.kind]; h.addColorStop(0, a1); h.addColorStop(1, a2); g.fillStyle = h; g.beginPath(); g.arc(c[0] * k, H - c[1] * k, R2, 0, TAU); g.fill(); }
    }
    function verse(g, L) { // the words, part of the picture and of every clip
      if (line.t < 0) return; const a = ss(0, 1.4, T - line.t); if (a <= 0) return; const c = clipRect(scene.view), k = L.k, H = L.H; let fs = c.w * k * .070; const tall = scene.view[1] > 1.4, y = H - (c.y + c.h * (tall ? .925 : .86)) * k, x = (c.x + c.w / 2) * k; g.save(); g.textAlign = 'center'; g.globalAlpha = a; g.fillStyle = '#f8e7c4'; g.shadowColor = 'rgba(20,8,2,.9)'; g.shadowBlur = fs * .5; g.font = `500 ${fs}px ${SERIF}`;
      const max = Math.max(...VERSE.map(v => g.measureText(v).width)); if (max > c.w * k * .86) { fs *= c.w * k * .86 / max; g.font = `500 ${fs}px ${SERIF}`; } VERSE.forEach((v, i) => { g.globalAlpha = a * ss(.5 * i, .5 * i + 1.2, T - line.t); g.fillText(v, x, y + i * fs * 1.28); });
      const m = t('mean'); if (m) { g.font = `italic ${fs * .56}px ${SERIF}`; g.fillStyle = '#e0c69a'; g.globalAlpha = a * .92 * ss(1, 2.4, T - line.t); wrap(g, m, c.w * k * .84).forEach((v, i) => g.fillText(v, x, y + fs * (2.35 + i * .74))); } g.restore();
    }
    const wrap = (g, s, w) => { const o = ['']; for (const q of s.split(' ')) { const n = o[o.length - 1]; if (n && g.measureText(n + ' ' + q).width > w) o.push(q); else o[o.length - 1] = n ? n + ' ' + q : q; } return o; };

    if (mode === 'sow') { ui.hint(t('hint')); ui.say(t('note'), { ms: 4600 }); document.getElementById('say')?.classList.remove('big'); } else ui.hint(t(mode === 'gotGrain' ? 'tap' : 'got'));

    let demoAt = .8, demoN = 0; const DEMO = [[-1.2, .1, .02, -.05], [1.2, .2, .24, -.32], [-1.2, -.3, -.22, -.40], [1.2, .5, .34, .16], [-1.2, .2, .05, -.2]];
    return {
      update(dt) {
        if (dead) return; T += dt; const L = scene.back, F = scene.front; if (key !== L.W + 'x' + L.H) room();
        while (queue.length && queue[0][0] <= T) { const q = queue.shift(); sow(q[1], q[2]); }
        const g = F.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, F.W, F.H);
        for (const p of grains) if (!p.done) fall(p, dt);
        for (const e of ears) { e.t += dt * (ctx.reduced ? 3 : 1); e.g = e.t > 0 ? 1 - Math.pow(1 - clamp(e.t / 6.2), 2.4) : 0; if (e.g > .55 && !e.rung) { e.rung = true; if (T > noise) { noise = T + .2; audio.chime([392, 440, 523.25, 587.33, 659.25, 783.99][(e.r * 6) | 0], { gain: .10, pan: clamp(e.x, -.6, .6) }); } } }
        g.lineCap = 'round'; for (const e of ears) if (e.g > .02) shadowOf(g, F, e, .022 * Math.sin(T * .8 + e.ph + e.x * 3));
        let drew = !treat; for (const e of ears) { if (!drew && e.z < treat.z1) { treat.t += dt; drawTreat(g, F); drew = true; } if (e.g > .01) drawEar(g, F, e); } if (!drew) { treat.t += dt; drawTreat(g, F); }
        for (const p of grains) if (!p.done && p.wait <= 0) stamp(g, F, p);
        if (hand) { const R = rng(3); for (let i = 0; i < 9; i++) stamp(g, F, { x: hand.x + (R() - .5) * .10, y: .42 + (R() - .5) * .05 + .006 * Math.sin(T * 5 + i), z: hand.z + (R() - .5) * .08, a: R() * 6, s: 1, back: i & 1 }); }
        verse(g, F); F.touch();
        // dust in the light of the lamp
        let n = 0; for (const m of motes) { const x = m[0] + .05 * Math.sin(T * .11 * m[4] + m[3]), y = .04 + ((m[1] + T * .010 * m[4]) % 1), z = m[2] + .04 * Math.cos(T * .13 + m[3]), b = lit(x, y, z), o = cam.at(x, y, z, a3), al = .20 * b * b * (.5 + .5 * Math.sin(T * .5 * m[4] + m[3] * 3)) * (1 - ss(.82, 1.02, y)); if (al < .01) continue; dust.set([o[0], o[1], .0030 * m[4], 1, .70, .38, al, .35], n++ * 8); } scene.fx.points(dust, n, { space: 'view' });
        if (pend && T >= pend.at) { const p = pend; pend = null; p.go(); }
      },
      pointer(type, p) {
        if (mode !== 'sow') { if (type === 'down') open(); return; } if (sent) return;
        const w = cam.down(p, .42);
        if (type === 'down') { if (throws.length >= MAX) return; hand = { x: w[0], z: w[1], p0: p, x0: w[0], z0: w[1], t0: T, path: [[T, p]] }; audio.rustle({ sec: .16, gain: .25 }); return; }
        if (!hand) return; hand.x = w[0]; hand.z = w[1]; hand.path.push([T, p]); if (hand.path.length > 24) hand.path.shift();
        if (type === 'up') {
          const h = hand; hand = null; let i = h.path.length - 1; while (i > 0 && T - h.path[i][0] < .11) i--; const a = h.path[i], dt = Math.max(.03, T - a[0]), vx = (p[0] - a[1][0]) / dt, vy = (p[1] - a[1][1]) / dt, v = Math.hypot(vx, vy), g = cam.down(p, 0);
          if (Math.hypot(p[0] - h.p0[0], p[1] - h.p0[1]) < .04) cast([g[0] < 0 ? -1.2 : 1.2, clamp(g[1] + .25, -.6, .8)], g, .13, 10);   // a tap: it comes in from the nearer side
          else { const far = Math.min(.85, .16 + v * .20); cast([w[0], w[1]], [g[0] + vx / (v || 1) * far, g[1] + vy / (v || 1) * far * 1.1], clamp(.07 + v * .055, .07, .22), 9 + Math.min(5, v * 1.6)); }
        }
      },
      demo(t2) {
        if (mode !== 'sow') { if (t2 > 1.2) open(); if (back && pend === null && t2 > 9) give(seed % 3); return; }
        if (demoN < DEMO.length && t2 > demoAt) { const d = DEMO[demoN++]; demoAt = t2 + 1.1; cast([d[0], d[1]], [d[2], d[3]], .15, 12); } if (demoN === DEMO.length && t2 > demoAt + 5.5) send();
      },
      dispose() { dead = true; note?.remove(); st?.free(); ui.hint(null); },
    };
  },
};
