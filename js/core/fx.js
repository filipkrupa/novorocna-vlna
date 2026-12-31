// fx.js — stateless GPU light. A star's place is a closed formula of (time since the burst, genome, index); nothing is simulated.
// Created by scene.js as scene.fx. Public: launch, paint, points, clear, active, lights. The rest (_…) belongs to scene.js.
import { FLASH_MAX_HZ, rng, screenOf } from '../contract.js';
import { build, bloomBuild, decode, STRIDE, sound } from './genome.js';
import { H } from './gl.js';
const SEG = 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const HILL = 'float hill(float a){return .030+.016*sin(a*3.+.6)+.011*sin(a*7.+2.1)+.006*sin(a*17.+.4)+.003*sin(a*37.);}';
const ATTR = [[0, 4, 'f', 0], [1, 4, 'f', 16], [2, 4, 'b', 32], [3, 4, 'b', 36], [4, 4, 'b', 40], [5, 4, 'b', 44]], DOT = [[0, 4, 'f', 0], [1, 4, 'f', 16]];
const VCOM = H + `layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 cA;layout(location=3)in vec4 cB;layout(location=4)in vec4 rn;layout(location=5)in vec4 ms;
uniform int uMode;uniform float uT,uPx,uUnit,uGrain;uniform vec2 uView,uBase,uRot;uniform vec4 uFly,uLook,uEx,uGnd;
${HILL}
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}
float h1(uint a,uint b){return float(pcg(a*7919u+pcg(b))>>8u)/16777216.;}
float sm(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
vec3 fly(float t){ // linear drag, second stage inherits the velocity of its carrier
 float k=uFly.x;vec3 vi=vec3(uFly.z,-uFly.y/k,0.);float tau=a1.w;bool two=tau>0.&&t>tau;float a=two?tau:t,e=exp(-k*a),s=(1.-e)/k,d=a<.05?.5*k*a*a:a-s;
 vec3 v=a0.xyz*k,p=v*s+vi*d;if(two){v=v*e+vi*(1.-e)+a1.xyz*k;a=t-tau;e=exp(-k*a);s=(1.-e)/k;d=a<.05?.5*k*a*a:a-s;p+=v*s+vi*d;}return p;}
vec3 draw(float t){ // paint(): out of the burst, then home to the picture, hold, then droop
 vec3 c=vec3(a1.zw,0.);float s=(1.-exp(-2.6*t))/2.6;vec3 f=c+a0.xyz*uEx.z*2.6*s-vec3(0.,.05*uEx.z*t*t,0.);float m=sm((t-.18-.25*rn.x)/(1.25+.35*rn.y));vec3 p=mix(f,vec3(a1.xy,0.),m);
 float d=max(0.,t-uEx.x-.7*rn.z);float g=(1.-exp(-1.3*d))/1.3;p.y-=uEx.z*.42*(d-g);p.x+=uEx.z*(.10*(rn.w-.5)*g+uFly.z*(d-g));return p;}
vec3 rocket(float t){float s=clamp(t/uEx.z,0.,1.),y=1.-pow(1.-s,1.75);vec2 p=uEx.xy*(1.-y);vec2 n=normalize(vec2(-uEx.y,uEx.x)+1e-5);
 p+=n*(uEx.w*sin(3.14159*s)+(.0035*sin(s*31.+rn.x*2.)+.002*sin(s*67.+2.))*(1.-s*.7)*step(.001,s));return vec3(p,0.);}
vec3 petal(float q,float t){ // bloom: strands of light, unit = flower radius, centre at 0
 float ty=a0.w;vec2 B=uEx.xy;
 if(ty>1.5&&ty<2.5||ty>.5&&ty<1.5){float g=ty>1.5?sm(t/1.7)*q:a1.x;vec2 n=normalize(vec2(-B.y,B.x)+1e-5);vec2 p=B*(1.-g)+n*uEx.w*sin(3.14159*g);
  if(ty>1.5){float a=a0.x+g*5.;p+=n*.022*cos(a)*(1.-.35*g);return vec3(p,.02*sin(a));}
  float o=sm((t-a1.w)/1.6),s=q*a0.z*o,w=a1.y*pow(max(0.,sin(3.14159*pow(q,.8))),.9)*o;vec2 d=normalize(vec2(-a0.x*(1.-.25*q),.75-.55*q*q));return vec3(p+d*s+vec2(-d.y,d.x)*w*a0.y,.1*s);}
 float o=sm((t-a1.w)/2.7),s=q*a0.z*mix(.12,1.,sm((t-a1.w+.5)/2.4)),phi=mix(.10,a1.x,o)*mix(.72,1.12,q),w=a1.y*pow(max(0.,sin(3.14159*pow(q*.94+.02,a1.z>.0?1./a1.z:1.))),.85)*mix(.45,1.,o);
 float th=a0.x+ms.x*2.*q*o;float r=s*sin(phi),h=s*cos(phi)-.10*a0.y*a0.y*s+.02*sin(t*.9+a0.x)*q;vec2 d=vec2(cos(th),sin(th));vec2 xz=d*r+vec2(-d.y,d.x)*a0.y*w;
 float c=.5736,v=.8192;return vec3(xz.x,h*c+xz.y*v*-1.,h*v-xz.y*-c);}
vec3 at(float t){return uMode==0?fly(t):uMode==1?draw(t):rocket(t);}
vec2 scr(vec3 p){vec2 q=p.xy/(1.-p.z*(uMode==0||uMode==3?.2:0.));q=vec2(q.x*uRot.x-q.y*uRot.y,q.x*uRot.y+q.y*uRot.x);return uBase+q*uUnit;}
float cut(vec2 v){if(uGnd.w<.5)return 1.;vec2 e=(v-uGnd.xy)/uGnd.z;float h=hill(e.x);return smoothstep(h-.002,h+.006,e.y);}
vec4 clip(vec2 v){return vec4(v/uView*2.-1.,0.,1.);}
vec3 lin(vec3 c){return c*c;}
`;
const RIB_V = VCOM + `out vec3 vC;out vec4 vP;
void main(){float q=float(gl_VertexID/2)/${SEG}.,side=float(gl_VertexID&1)*2.-1.;vec2 A,B;float I=0.,wpx=uLook.z,te=0.,lag=0.;vec3 col=lin(cA.rgb);
 if(uMode==3){vec3 p=petal(q,uT);A=scr(petal(max(q-.06,0.),uT));B=scr(p);if(q<.06)B=scr(petal(.06,uT));vec2 w=scr(p);float ty=a0.w;te=q*3.+rn.y*9.;
  float grow=ty>1.5&&ty<2.5?1.:smoothstep(0.,.5,uT-a1.w),out1=1.-smoothstep(uEx.z-2.6*q*.5,uEx.z+2.6-1.4*q,uT);col=mix(col,lin(cB.rgb),smoothstep(.15,1.,q));
  I=cA.a*2.*grow*out1*(ty<.5?.30+.70*q*q+.35*exp(-q*9.):ty<1.5?.8*(1.-.5*q):ty<2.5?.55+.45*exp(-abs(q*sm(uT/1.7)-sm(uT/1.7))*6.):1.);I*=.85+.15*sin(uT*1.3-q*5.+rn.x*6.3);
  I*=smoothstep(0.,.04,q)*(ty<.5||ty>.5&&ty<1.5?1.-smoothstep(.93,1.,q)*.6:1.);
  vec2 T=normalize(B-A+vec2(1e-6,0.));vec2 N=vec2(-T.y,T.x);float px=max(wpx*uPx*(ty>1.5&&ty<2.5?1.4:1.),1.3);I*=min(1.,wpx*uPx/1.3);w+=N*side*px/uPx;vC=col*I*uLook.x;vP=vec4(side,te,.35,0.);gl_Position=clip(w);return;}
 float t=uT,D=uFly.w,life=a0.w;if(uMode==1){t=uT-a0.w;life=uEx.x+.7*rn.z+uEx.y*(.75+.25*rn.w);}if(uMode==2){life=uEx.z;D=.42;}
 lag=q*min(D,max(t,0.));te=t-lag;float u=te/life;vec3 p=at(te),p0=at(max(te-.02,0.));if(te<.02)p0=at(0.),p=at(.02);
 A=scr(p0);B=scr(p);vec2 w=scr(at(max(te,0.)));w+=vec2(uFly.z*.4*lag,-uLook.y*lag*lag)*uUnit*(uMode==2?0.:1.);
 float al=1.-lag/D;
 if(uMode==0){float cm=smoothstep(.42,.6,u);col=mix(col,lin(cB.rgb),cm);bool two=a1.w>0.;float on=two&&te<a1.w?step(.5,ms.y):1.;float seg=two&&te>a1.w?te-a1.w:te;
  col=mix(col,vec3(1.,.44,.12),uEx.x*smoothstep(0.,.5,lag/D));col=mix(col,vec3(1.,.86,.66),.8*exp(-seg*7.));
  I=cA.a*2.*on*pow(max(al,0.),1.45)*(1.-smoothstep(.70,1.,u))*step(0.,te)*smoothstep(0.,.22,te)*(two&&te<a1.w?1.4:1.);wpx*=mix(1.,.45,q)*(1.+.6*cA.a);}
 else if(uMode==1){float fl=1.-smoothstep(.9,1.7,te);I=(.28+.9*fl)*pow(max(al,0.),1.6)*step(0.,te)*(1.-smoothstep(uEx.x,life,te));col=mix(vec3(1.,.52,.18),col,.35+.4*(1.-fl)*(1.-q));wpx*=.6;}
 else{I=pow(max(al,0.),1.8)*step(0.,te)*smoothstep(0.,.12,u)*(1.-smoothstep(.93,1.,u)*step(uEx.z,uT))*(.35+.3*rn.y);col=mix(vec3(1.,.74,.42),vec3(1.,.30,.06),q);w+=vec2(rn.z-.5,0.)*.010*lag/D;wpx*=.8+.6*rn.x;}
 vec2 T=normalize(B-A+vec2(1e-6,0.));vec2 N=vec2(-T.y,T.x);float px=wpx*uPx,m=max(px,1.15);I*=px/m;I*=cut(w);w+=N*side*m/uPx;
 vC=col*I*uLook.x;vP=vec4(side,te,rn.x+rn.y*.37,uGrain);gl_Position=clip(w);}`;
const RIB_F = H + `in vec3 vC;in vec4 vP;out vec4 o;uniform sampler2D uNoise;uniform float uT,uEnc;
void main(){float e=1.-vP.x*vP.x;float n=texture(uNoise,vec2(vP.y*.62,vP.z*7.+floor(uT*20.)*.0137)).r;float g=mix(1.,n*n*n*3.4+.12,vP.w);o=vec4(vC*e*e*g*uEnc,0.);}`;
const PT_V = VCOM + `out vec3 vC;out float vK;
void main(){int j=gl_VertexID;uint id=uint(gl_InstanceID);float t=uT,I=0.,sz=uLook.w;vec3 col=lin(cA.rgb);vec2 w;vK=5.;
 if(uMode==0){float life=a0.w,D=uFly.w;bool two=a1.w>0.;
  if(j==0){float u=t/life;w=scr(fly(t));float on=two&&t<a1.w?step(.5,ms.y):1.,seg=two&&t>a1.w?t-a1.w:t;col=mix(col,lin(cB.rgb),smoothstep(.42,.6,u));col=mix(col,vec3(1.,.9,.76),exp(-seg*5.));
   float tw=mix(1.,step(h1(id,uint(t*17.)),.55)*1.5,ms.z*smoothstep(.5,.75,u));I=on*ms.x*2.*(.55+1.1*rn.y*rn.y)*(2.9+3.*exp(-seg*6.))*tw*(1.-smoothstep(.74,1.,u))*step(u,1.);sz*=mix(1.,.62,smoothstep(.3,1.,u))*(.72+.5*rn.y);}
  else{float r=h1(id,uint(j)),ph=r*D,n=floor((t+ph)/D),te=n*D-ph+h1(id,uint(j)+uint(n)*31u)*.1,lag=t-te,u=te/life;bool cr=cB.a>.05&&t/life>.52;
   if(cr){float c=floor(t*15.+r*9.);uint q=uint(c)*131u+uint(j);float z=h1(id,q);u=t/life;w=scr(fly(t))+(vec2(h1(id,q+7u),h1(id,q+9u))-.5)*.13*uUnit;I=step(z,.20*cB.a)*7.*(1.-smoothstep(.9,1.25,u))*(two&&t<a1.w?0.:1.);col=mix(vec3(1.,.80,.50),col,.3);sz*=.75;}
   else{w=scr(fly(max(te,0.)))+vec2(uFly.z*.4*lag,-uLook.y*1.4*lag*lag)*uUnit+(vec2(h1(id,uint(j)+uint(n)*17u),h1(id,uint(j)+uint(n)*19u))-.5)*.05*uUnit*lag/D;float on=two&&te<a1.w?step(.5,ms.y):1.;
    I=on*uGrain*cA.a*2.*1.7*step(.12,te)*step(u,.92)*pow(max(1.-lag/D,0.),1.2)*step(h1(id*3u+uint(j),uint(t*18.)),.5);col=mix(mix(col,lin(cB.rgb),smoothstep(.42,.6,u)),vec3(1.,.56,.20),.35+.5*uEx.x);sz*=.55;}}
  I*=cut(w);}
 else if(uMode==1){t=uT-a0.w;w=scr(draw(t));float d=t-uEx.x-.7*rn.z,L=uEx.y*(.75+.25*rn.w),b=smoothstep(0.,.06,t)*(1.-smoothstep(.35*L,L,d));col=mix(col,vec3(1.,.88,.7),exp(-max(t,0.)*2.2));col=mix(col,vec3(1.,.42,.10),.75*smoothstep(0.,.8*L,d));
  float s=.5+.5*sin(uT*(5.+6.*rn.x)+rn.y*40.);I=b*(1.55+.35*(1.-smoothstep(.8,1.8,t))*2.)*mix(1.,.45+1.1*s*s,uFly.w);if(h1(id,uint(uT*9.))<.010*uFly.w*step(0.,t))I*=2.4;sz*=1.+.25*step(0.,d);vK=3.4;}
 else if(uMode==2){float N=uLook.y,e=(float(id)+rn.w)/N,te=pow(e,1.25)*uEx.z,lag=t-te,L=.35+.95*rn.z*rn.z;vec3 p=rocket(te);p.xy+=(rn.xy-.5)*.055*(1.-exp(-2.2*lag))+vec2(uFly.z*.02,-.055)*lag*lag;w=scr(p);
  I=step(0.,lag)*pow(max(1.-lag/L,0.),1.5)*3.*smoothstep(.0,.14,e)*(.35+.65*step(h1(id,uint(t*22.)),.6));col=mix(vec3(1.,.72,.38),vec3(1.,.24,.04),clamp(lag/L*1.4,0.,1.));sz*=.5+.4*rn.x;I*=cut(w);}
 else{float ty=a0.w;float gone=smoothstep(uEx.z-.5,uEx.z+2.3,uT);if(j==0){w=scr(petal(1.,uT));float up=max(0.,uT-uEx.z+.8);w+=vec2(.05*sin(uT*.9+rn.x*6.3)*min(up,1.),.05*up*up*(.4+rn.y))*uUnit;I=cB.a*2.4*smoothstep(.2,1.6,uT-a1.w)*(1.-gone)*(.55+.45*sin(uT*(1.5+2.*rn.z)+rn.w*6.3));col=mix(lin(cB.rgb),vec3(1.,.9,.7),.45);sz*=ty>2.5?.6:.5;}
  else{float c=uT*(.10+.06*rn.x)+rn.y+float(j)*.37,f=fract(c);uint n=uint(c);w=scr(petal(.75,uT))+vec2((h1(id,n)-.5)*.9*f+.05*sin(uT+rn.z*6.),f*(.55+.9*h1(id,n+5u)))*uUnit;I=step(ty,.5)*step(rn.w,.16)*1.3*sin(3.14159*f)*smoothstep(3.,5.,uT)*(1.-gone);col=vec3(1.,.70,.34);sz*=.34;}}
 float px=sz*uPx,m=clamp(px,2.,200.);I*=min(1.,px*px/(m*m));vC=col*I*uLook.x;gl_PointSize=m*1.6;gl_Position=I<.002?vec4(2.,2.,2.,1.):clip(w);}`;
const PT_F = H + `in vec3 vC;in float vK;out vec4 o;uniform float uEnc;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=1.-r;o=vec4(vC*(exp(-r*vK)*a*1.35)*uEnc,0.);}`;
// free dots: x,y,size,r | g,b,a,glow. Also flashes, rocket heads and the stars of the night (uTw > 0)
const DOT_V = H + `layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform vec4 uMap,uGnd;uniform vec2 uView;uniform float uPx,uTw,uT;out vec4 vC;out vec2 vG;
${HILL}
void main(){vec2 p=a0.xy;float I=1.;if(uTw>0.){float c=-uMap.x/uMap.z;p.x=mod(p.x-c+3.14159265,6.2831853)-3.14159265+c;float s=p.y*37.+a0.x*91.,air=1.-smoothstep(.05,.9,p.y);I=uTw*(1.+(.10+.38*air)*sin(uT*(3.+3.*fract(s))+s*7.)*sin(uT*1.7+s*3.))*smoothstep(-.01,.16,p.y);if(uGnd.w>.5)I*=smoothstep(.0,.004,p.y-hill(p.x)-.004);}
 p=uMap.xy+p*uMap.zw;float z=a0.z<1.?a0.z*uPx:a0.z*uPx/390.,g=a1.w,m=max(z,1.8);I*=min(1.,z*z/(m*m));float R=m*(1.7+g*7.);vG=vec2(R/m,g);vC=vec4(a0.w,a1.xy,a1.z)*vec4(vec3(I),1.);gl_PointSize=min(R,500.);gl_Position=vec4(p/uView*2.-1.,0.,1.);}`;
const DOT_F = H + `in vec4 vC;in vec2 vG;out vec4 o;uniform float uEnc,uSolid;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float c=r*vG.x,w=(1.-r)*(1.-r);float k=exp(-c*c*1.6)*(1.-r*r),h=vG.y*.30*w/(1.+c*c*.55);
 float cov=uSolid*vC.a*clamp(1.6-c*1.1,0.,1.);o=vec4(vC.rgb*vC.a*(k*2.2+h)*uEnc,cov);}`;
// smoke: soft puffs, premultiplied, lit on the CPU by the bursts around them
const SMK_V = H + `layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform vec2 uView;out vec2 vU;out vec4 vC;out float vS;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=c;vC=vec4(a1.xyz,a0.w);vS=a1.w;gl_Position=vec4((a0.xy+c*a0.z)/uView*2.-1.,0.,1.);}`;
const SMK_F = H + `in vec2 vU;in vec4 vC;in float vS;out vec4 o;uniform sampler2D uNoise;void main(){float r=dot(vU,vU);if(r>1.)discard;vec2 q=vU*.030+vec2(vS,vS*1.7);float n=texture(uNoise,q).r*.55+texture(uNoise,q*2.1+.3).g*.3+texture(uNoise,q*4.3).b*.15;float a=vC.a*(1.-r)*(1.-r)*smoothstep(.22,.75,n);o=vec4(vC.rgb*a,a);}`;

export function createFx(scene) {
  let gl = null, G = null, pr = null, seq = 1, list = [], queue = [], qn = 0, qf = null, qa = [], amb = 1, frame = null, now = 0, lastBright = -9, lit = [], user = [], store = new Map(), clock = 0;
  const E = { lo: 0, out: 0, up: false, at: [] }, puff = new Float32Array(8 * 200), dotA = new Float32Array(8 * 256); let puffN = 0;
  const rocketData = (() => { const N = 200, b = new ArrayBuffer(N * STRIDE), u = new Uint8Array(b), R = rng(99); for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) u[i * STRIDE + 40 + j] = R() * 256; return b; })();
  let vr = null, vd = null, vs = null;
  const init = (g, h) => { gl = g; G = h; pr = { rib: G.prog(RIB_V, RIB_F), pt: G.prog(PT_V, PT_F), dot: G.prog(DOT_V, DOT_F), smk: G.prog(SMK_V, SMK_F) }; vr = G.vao(rocketData, STRIDE, ATTR, 1); vd = G.vao(null, 32, DOT, 0, gl.DYNAMIC_DRAW); vs = G.vao(null, 32, DOT, 1, gl.DYNAMIC_DRAW); store.clear(); for (const e of list) e.vao = null; };
  const vaoOf = e => { if (e.vao) return e.vao; if (e.key) { let s = store.get(e.key); if (!s) { s = G.vao(e.data.buf, STRIDE, ATTR, 1); s.refs = 0; store.set(e.key, s); } s.refs++; return e.vao = s; } return e.vao = G.vao(e.data.buf, STRIDE, ATTR, 1); };
  const drop = e => { if (e.vao && gl) { if (e.key) { if (--e.vao.refs <= 0) { store.delete(e.key); G.freeVao(e.vao); } } else G.freeVao(e.vao); e.vao = null; } };
  const conv = (p, space) => space === 'world' && frame ? screenOf(p, frame) : p;
  const hex = g => Array.from(g, v => v.toString(16).padStart(2, '0')).join('');
  const fnum = (v, d) => Number.isFinite(v) ? v : d;
  function base(o, f) { // where the rocket starts: just below the horizon under the target
    if (o.from) return Array.from(o.from);
    if (o.space === 'world') return [o.at[0] + o.lean, Math.min(-.03, o.at[1] - .25)];
    const hy = scene.source ? clamp(f.horizonY, -.06, o.at[1] - .3) : Math.min(f.horizonY, o.at[1] - .3); return [o.at[0] + o.lean, o.style === 'bloom' ? Math.max(hy, -.05) : hy];
  }
  function launch(o) {
    if (!o || !o.genome || o.genome.length !== 32 || !o.at) return 0;
    const id = seq++, R = rng(id * 77 + o.genome[6]), bloom = o.style === 'bloom', size = clamp(fnum(o.size, 1), .1, 4), T = o.rise !== undefined ? o.rise : bloom ? 0 : 1.15 + .35 * R();
    const tier = scene.tier, key = (bloom ? 'b' : 'f') + tier + hex(o.genome), had = store.has(key) && list.find(e => e.key === key), data = had ? had.data : bloom ? bloomBuild(o.genome, [.6, .85, 1][tier]) : build(o.genome, Math.round([.55, .8, 1][tier] * decode(o.genome).n));
    list.push({ id, type: bloom ? 'bloom' : 'burst', key, data, s: data.spec, genome: o.genome, at: Array.from(o.at), space: o.space === 'world' ? 'world' : 'view', style: o.style, from: o.from || null, lean: (R() - .5) * .16, bow: (R() - .5) * .07, size, t: -Math.max(0, fnum(o.delay, 0)) - T, T, quiet: !!o.quiet, onBurst: o.onBurst, wind: .05 * (R() - .5), flash: 1, seed: R(), vao: null, done: false });
    if (list.length > 40) drop(list.shift()); return id;
  }
  const b0 = (e, j, f) => { if (e.from) return conv(e.from, e.space); const v = e.v[j]; return e.space === 'world' ? conv([e.C[j][0] + e.lean[j], Math.min(-.03, e.C[j][1] - .25)], 'world') : [v[0] + e.lean[j], Math.min(scene.source ? Math.max(f.horizonY, -.06) : f.horizonY, v[1] - .3)]; };
  function paint(o) {
    if (!o || !o.pts || o.pts.length < 2) return 0;
    const id = seq++, R = rng(id * 131 + 7), n = Math.min(o.pts.length >> 1, [1200, 2000, 3000][scene.tier]), P = o.pts, step = (P.length >> 1) / n, size = clamp(fnum(o.size, 1), .2, 4), world = o.space === 'world';
    const ix = i => Math.floor(i * step); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const x = P[ix(i) * 2], y = P[ix(i) * 2 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = Math.max(x1 - x0, 1e-3), h = Math.max(y1 - y0, 1e-3), m = clamp(Math.round(fnum(o.bursts, 5)), 1, 12), rad = Math.max(w, h) * .30 + Math.min(w, h) * .12;
    const near = []; for (let a = 0; a < 80 && a < n; a++) { const i = ix(Math.floor(a * n / Math.min(80, n))); let d = 1e9; for (let b = 0; b < n; b++) { const j = ix(b); if (j === i) continue; const q = (P[i * 2] - P[j * 2]) ** 2 + (P[i * 2 + 1] - P[j * 2 + 1]) ** 2; if (q > 1e-10 && q < d) d = q; } near.push(Math.sqrt(d)); } near.sort((a, b) => a - b);
    // rockets: spread along the longer side, each star belongs to the nearest one
    const C = Array.from({ length: m }, (_, i) => { const f = (i + .5) / m, z = (i % 2 ? .68 : .36) + .08 * (R() - .5); return w >= h ? [x0 + w * f, y0 + h * z] : [x0 + w * z, y0 + h * f]; }), ord = C.map((_, i) => i).sort(() => R() - .5), D = []; ord.forEach((c, i) => { D[c] = i * Math.min(.17, .9 / m); });
    const buf = new ArrayBuffer(n * STRIDE), f = new Float32Array(buf), b = new Uint8Array(buf), sum = C.map(() => [0, 0, 0, 1e-3]);
    for (let i = 0; i < n; i++) {
      const s = ix(i), x = P[s * 2], y = P[s * 2 + 1]; let c = 0, d = 1e9; for (let j = 0; j < m; j++) { const q = ((x - C[j][0]) / w) ** 2 + ((y - C[j][1]) / h) ** 2 * .3 + .01 * R(); if (q < d) { d = q; c = j; } }
      const F = i * 12, B = i * STRIDE + 32, a = R() * 6.2832, z = R() * 2 - 1, r = Math.sqrt(1 - z * z) * (.75 + .35 * R()); f[F] = Math.cos(a) * r; f[F + 1] = Math.sin(a) * r; f[F + 2] = 0; f[F + 3] = D[c] + .03 * R(); f[F + 4] = x; f[F + 5] = y; f[F + 6] = C[c][0]; f[F + 7] = C[c][1];
      const col = [0, 1, 2].map(k => o.col && o.col.length >= (s + 1) * 3 ? Math.pow(o.col[s * 3 + k] / 255, 2.2) : [1, .56, .16][k]), mx = Math.max(...col, 1e-3), up = Math.min(5, Math.max(1, .42 / mx)); // dark dots of a photo still have to glow a little
      for (let k = 0; k < 3; k++) { const v = Math.min(1, col[k] * up + (mx < .03 ? .10 : 0)); b[B + k] = b[B + 4 + k] = Math.sqrt(v) * 255; sum[c][k] += v; } sum[c][3]++; b[B + 3] = 128; for (let k = 0; k < 4; k++) b[B + 8 + k] = R() * 256; b[B + 12] = 128;
    }
    const T = 1.35, hold = clamp(fnum(o.hold, 5), .2, 600), fade = clamp(fnum(o.fade, 2.5), .4, 10);
    list.push({ id, type: 'paint', data: { buf, count: n }, space: world ? 'world' : 'view', from: o.from || null, C, D, tint: sum.map(s => { const k = 1 / Math.max(s[0], s[1], s[2], .01); return [s[0] * k, s[1] * k, s[2] * k]; }), rad, gap: near[near.length >> 1] || .02, mid: [(x0 + x1) / 2, (y0 + y1) / 2], box: [w, h], size, t: -T - Math.max(0, fnum(o.delay, 0)), T, hold: hold + 1.7, fade, twinkle: clamp(fnum(o.twinkle, .3), 0, 1), lean: C.map(() => (R() - .5) * .1), bow: C.map(() => (R() - .5) * .08), quiet: !!o.quiet, onBurst: o.onBurst, fired: 0, flash: 1, seed: R(), vao: null });
    return id;
  }
  function points(data, count, o) { const n = Math.min(count | 0, data.length >> 3); if (n <= 0) return; if (!qf || qf.length < (qn + n) * 8) { const b = new Float32Array(Math.max(8192, (qn + n) * 12)); if (qf) b.set(qf.subarray(0, qn * 8)); qf = b; } qf.set(n * 8 === data.length ? data : data.subarray(0, n * 8), qn * 8); queue.push([qn, n, !!(o && o.space === 'world'), !(o && o.additive === false)]); qn += n; }
  const guard = (raw, dt) => { // rising edges of the whole picture's light: at most FLASH_MAX_HZ in any second, slow decay so a flicker is not a new edge
    const e = E; e.at = e.at.filter(t => clock - t < 1); let o = Math.max(raw, e.out - Math.max(e.out, .05) * dt / .35);
    if (raw > e.out + .02 && !e.up) { if (raw > e.lo + .10) { if (e.at.length >= (scene.calm ? 0 : FLASH_MAX_HZ)) o = Math.min(raw, e.out + dt * .25); else { e.at.push(clock); e.up = true; } } } else if (raw < e.out - .02) { e.up = false; e.lo = o; }
    if (!e.up) e.lo = Math.min(e.lo, o); if (scene.calm) o = Math.min(o, e.out + dt * .4); e.out = o; return raw > o ? o / raw : 1;
  };
  const fire = (e, p, q) => { if (e.quiet || scene.calm) e.flash = 0; else { const g = clock - lastBright; e.flash = g < .35 ? .3 : 1; if (g >= .35) lastBright = clock; } if (e.onBurst) { try { e.onBurst({ id: e.id, x: p[0], y: p[1], index: q, genome: e.genome || null, sound: e.genome ? sound(e.genome) : { size: .5, crackle: .3, delay: 0 } }); } catch (x) { console.error(x); } } };
  const light = (x, y, c, p, r) => { if (p > .004) lit.push({ x, y, r: c[0], g: c[1], b: c[2], power: p, radius: r }); };
  function step(f, dt, view) {
    frame = f; clock += dt; lit.length = 0; puffN = 0; const P = [];
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i], t0 = e.t; e.t += dt; const t = e.t, u = e.space === 'world' ? f.focal : 1;
      if (e.type === 'paint') {
        e.o = e.space === 'world' ? screenOf([0, 0], f) : [0, 0]; e.u = u; const v = e.C.map(c => [e.o[0] + c[0] * u, e.o[1] + c[1] * u]); e.v = v;
        for (let j = 0; j < v.length; j++) { const a = t - e.D[j]; if (a >= 0 && t0 - e.D[j] < 0) { fire(e, v[j], j); e['f' + j] = e.flash; } if (a >= 0 && a < 3) light(v[j][0], v[j][1], e.tint[j], (1.5 * Math.exp(-a / .13) * (e['f' + j] || 0) + .8 * Math.exp(-a / .8)) * .8, .45); else if (a > -e.T && a < 0) { const s = 1 + a / e.T, b = b0(e, j, f); light(b[0] + (v[j][0] - b[0]) * (1 - (1 - s) ** 1.75), b[1] + (v[j][1] - b[1]) * (1 - (1 - s) ** 1.75), [1, .6, .3], .12, .2); } }
        if (t > .8) { const c = e.space === 'world' ? screenOf(e.mid, f) : e.mid, avg = [0, 1, 2].map(k => e.tint.reduce((s, q) => s + q[k], 0) / e.tint.length); light(c[0], c[1], avg, .55 * ss(.8, 2, t) * (1 - ss(e.hold, e.hold + e.fade, t)), .35 + .3 * Math.max(...e.box) * u); }
        if (t > e.hold + e.fade + 1.6) { drop(e); list.splice(i, 1); } P.push(e); continue;
      }
      e.p = conv(e.at, e.space); e.R = (e.type === 'bloom' ? .235 : .30) * e.size * (e.space === 'world' ? clamp(f.focal / 2, .7, 1.5) : 1); e.b = conv(base(e, f), e.space); if (e.b[1] > e.p[1] - .08 && !e.from) e.b[1] = e.p[1] - .08;
      if (t >= 0 && !e.done) { e.done = true; if (e.type === 'bloom') e.quiet = true; fire(e, e.p, 0); }
      if (e.type === 'bloom') { if (t > 0) light(e.p[0], e.p[1], e.data.tint, .42 * ss(1.2, 4, t) * (1 - ss(e.data.life - 2.5, e.data.life, t)), .3 * e.size); if (t > e.data.life) { drop(e); list.splice(i, 1); } continue; }
      const s = e.s, L = s.life; if (t >= 0) {
        const c = t < L * .5 || s.scheme !== 1 ? s.c1 : s.c2, two = s.kind === 7 && t > s.tau ? .8 * Math.exp(-(t - s.tau) / .5) : 0, main = Math.exp(-t / (L * .38)) * (1 - ss(L * .7, L * 1.1, t));
        light(e.p[0], e.p[1] - .12 * e.R * t, [c[0] * .8 + .2, c[1] * .8 + .16, c[2] * .8 + .12], e.size ** 1.3 * (2.4 * s.flash * e.flash * Math.exp(-t / .11) + 1.15 * Math.min(1, t * 6) * main + two), .55 * Math.sqrt(e.size));
        if (t > L + s.trail + .3 && t > 5.5) { drop(e); list.splice(i, 1); continue; }
      } else if (t > -e.T) { const q = (t + e.T) / e.T, y = 1 - (1 - q) ** 1.75; light(e.b[0] + (e.p[0] - e.b[0]) * y, e.b[1] + (e.p[1] - e.b[1]) * y, [1, .6, .3], .14 * e.size, .2); }
    }
    for (const l of user) lit.push(l); user.length = 0;
    lit.sort((a, b) => b.power - a.power); if (lit.length > 8) lit.length = 8;
    let raw = 0; for (const l of lit) raw += l.power * l.radius * (l.r * .3 + l.g * .55 + l.b * .15) * .7; amb = guard(raw, dt);
    // smoke
    const put = (x, y, r, a, k) => { if (puffN >= 200 || a < .003) return; let R = .010, Gc = .012, B = .018; for (const l of lit) { const d = (l.x - x) ** 2 + (l.y - y) ** 2, w = l.power * amb * .26 / (1 + d / (.10 * l.radius + .02)); R += l.r * w; Gc += l.g * w; B += l.b * w; } puff.set([x, y, r, a, R, Gc, B, k], puffN++ * 8); };
    for (const e of list) if (e.type === 'burst') {
      const t = e.t; if (t > .02) for (let i = 0; i < 11; i++) { const h = (i * .618 + e.seed) % 1, a = i * 2.39996 + e.seed * 6, r = e.R * (.18 + .62 * Math.sqrt((i + .5) / 11)) * (1 - Math.exp(-1.6 * t)); put(e.p[0] + Math.cos(a) * r + (.018 + e.wind * .3) * t, e.p[1] + Math.sin(a) * r * .8 - .010 * t, e.R * (.32 + .30 * h) * (.5 + .5 * Math.min(1, t * 2)) * (1 + .10 * t), .15 * e.s.smoke * ss(0, .5, t) * (1 - ss(1.5, 5.4, t)), h); }
      if (t > -e.T * .8 && t < 3 && e.T > 0) for (let i = 1; i < 7; i++) { const q = i / 7, y = 1 - (1 - q) ** 1.75, a = t + e.T - q * e.T; if (a > 0) put(e.b[0] + (e.p[0] - e.b[0]) * y + .015 * a, e.b[1] + (e.p[1] - e.b[1]) * y, .022 + .016 * a, .05 * ss(0, .4, a) * (1 - ss(1, 3.2, a)), (q + e.seed) % 1); }
    } else if (e.type === 'paint' && e.v) for (let j = 0; j < e.v.length; j++) { const t = e.t - e.D[j]; if (t > 0 && t < 4.5) for (let i = 0; i < 4; i++) { const a = i * 1.7 + j; put(e.v[j][0] + Math.cos(a) * .07 + .02 * t, e.v[j][1] + Math.sin(a) * .06, .10 + .03 * t, .09 * ss(0, .5, t) * (1 - ss(1.2, 4.5, t)), (j * .37 + i * .21) % 1); } }
  }
  const smokeOn = () => puffN > 0;
  function drawSmoke(view) { G.use(pr.smk, { uView: view, uNoise: scene._noise }); G.fill(vs, puff, puffN * 8); gl.bindVertexArray(vs.v); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, puffN); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
  function draw(f, view, px, enc, t, gnd) {
    const OFF = [0, 0, 1, 0], up = f.up || [0, 1], roll = [up[1], -up[0]], U = { uView: view, uPx: px, uNoise: scene._noise, uEnc: enc, uGrain: 0, uGnd: OFF, uRot: [1, 0] }; let dn = 0;
    const dot = (x, y, s, c, a, g) => { if (dn < 256) dotA.set([x, y, s, c[0], c[1], c[2], a, g], dn++ * 8); };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const busy = list.length > 6 ? .7 : 1;
    const ribbon = (n) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, SEG * 2 + 2, n), go = (p, v, fn) => { G.use(p, U); gl.bindVertexArray(v.v); fn(); };
    const rise = (b, p, T, time, bow, size) => { // the comet: ember trail + wavering spark ribbon + hot head
      if (time <= 0 || time > T + 1.1) return; Object.assign(U, { uMode: 2, uT: time, uUnit: 1, uBase: p, uRot: [1, 0], uFly: [1, 0, .3, .4], uEx: [b[0] - p[0], b[1] - p[1], T, bow], uGrain: .75, uGnd: gnd, uLook: [1.5, 200, .0042 * size, .0078 * size] });
      go(pr.pt, vr, () => gl.drawArraysInstanced(gl.POINTS, 0, 1, 200)); go(pr.rib, vr, () => ribbon(6)); U.uGnd = OFF;
      if (time < T) { const s = time / T, y = 1 - (1 - s) ** 1.75, dx = b[0] - p[0], dy = b[1] - p[1], l = Math.hypot(dx, dy) || 1, w = bow * Math.sin(Math.PI * s), hx = p[0] + dx * (1 - y) - dy / l * w, hy = p[1] + dy * (1 - y) + dx / l * w, k = ss(0, .16, s) * (1 - .55 * ss(.8, 1, s)); dot(hx, hy, .010 * size, [1, .74, .44], 1.5 * k, .75); }
    };
    for (const e of list) {
      if (e.type === 'paint') {
        for (let j = 0; j < e.C.length; j++) { rise(b0(e, j, f), e.v[j], e.T, e.t + e.T - e.D[j], e.bow[j], .9); const a = e.t - e.D[j]; if (a > 0 && a < .5) dot(e.v[j][0], e.v[j][1], .055, [1, .86, .66], 2.2 * Math.exp(-a / .10) * Math.max(.25, (e['f' + j] || 0)) * amb, 1); }
        if (e.t > 0) { const sz = clamp(e.gap * e.u * 1.25, .0065, .020) * e.size; Object.assign(U, { uMode: 1, uT: e.t, uUnit: e.u, uBase: e.o, uRot: [1, 0], uGrain: .8, uFly: [2.6, .1, .03, .55], uEx: [e.hold, e.fade, e.rad, 0], uLook: [1, .035 / e.u, sz * .20, sz] }); go(pr.rib, vaoOf(e), () => ribbon(e.data.count)); U.uFly = [2.6, .1, .03, e.twinkle]; go(pr.pt, vaoOf(e), () => gl.drawArraysInstanced(gl.POINTS, 0, 1, e.data.count)); }
        continue;
      }
      if (e.type === 'bloom') { if (e.t <= 0) continue; const b = [(e.b[0] - e.p[0]) / e.R, (e.b[1] - e.p[1]) / e.R]; Object.assign(U, { uMode: 3, uT: e.t, uUnit: e.R, uBase: e.p, uRot: [1, 0], uFly: [1, 0, 0, 1], uEx: [b[0], b[1], e.data.life - 2.8, e.bow * 6], uLook: [.62, 0, .0021 * Math.sqrt(e.size), .017 * Math.sqrt(e.size)] }); go(pr.rib, vaoOf(e), () => ribbon(e.data.count)); go(pr.pt, vaoOf(e), () => gl.drawArraysInstanced(gl.POINTS, 0, 2, e.data.count)); continue; }
      const s = e.s, t = e.t; if (e.T > 0) rise(e.b, e.p, e.T, t + e.T, e.bow, Math.sqrt(e.size)); if (t <= 0 || t > s.life * 1.1 + s.trail + .5) continue;
      const z = Math.sqrt(e.size), n = Math.max(1, Math.round(e.data.count * busy)), heavy = s.kind === 3 || s.kind === 12 ? 1.35 : 1;
      Object.assign(U, { uMode: 0, uT: t, uUnit: e.R * s.size, uBase: e.p, uRot: e.space === 'world' ? roll : [1, 0], uGrain: s.grain, uGnd: e.space === 'world' ? gnd : OFF, uFly: [s.drag, s.grav, e.wind, s.trail], uEx: [s.goldTrail ? .8 : .15, 0, 0, 0], uLook: [1.15, .05 + .10 * s.grav, .0021 * z * heavy, .0088 * z] });
      const v = vaoOf(e); go(pr.rib, v, () => ribbon(n)); go(pr.pt, v, () => gl.drawArraysInstanced(gl.POINTS, 0, s.grain > .4 || s.crackle ? [3, 4, 5][scene.tier] : 1, n));
      if (t < .7) dot(e.p[0], e.p[1], .075 * z, [1, .88, .70], (2.6 * s.flash * Math.max(.22, e.flash) * Math.exp(-t / .085) + .35 * Math.exp(-t / .25)) * amb, 1.1);
    }
    if (dn) dots(dotA, [[0, dn, false, true]], dn, f, view, px, enc, t);
    if (qn) dots(qf, queue, qn, f, view, px, enc, t);
    queue.length = 0; qn = 0; gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  function dots(arr, calls, n, f, view, px, enc, t) {
    G.fill(vd, arr, n * 8); gl.bindVertexArray(vd.v);
    for (const [s, c, world, add] of calls) { gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); G.use(pr.dot, { uMap: world ? [...screenOf([0, 0], f), f.focal, f.focal] : [0, 0, 1, 1], uGnd: [0, 0, 1, 0], uView: view, uPx: px, uTw: 0, uT: t, uEnc: enc, uSolid: add ? 0 : 1 }); gl.drawArrays(gl.POINTS, s, c); }
  }
  function drawStars(vao, n, a, f, view, px, enc, t, gnd) { G.use(pr.dot, { uMap: [...screenOf([0, 0], f), f.focal, f.focal], uGnd: gnd, uView: view, uPx: px, uTw: a, uT: t % 1000, uEnc: enc, uSolid: 0 }); gl.bindVertexArray(vao.v); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
  return {
    launch, paint, points, lights: () => lit.map(l => ({ ...l })), get active() { return list.length; },
    clear(id) { if (id === undefined) { list.forEach(drop); list = []; } else list = list.filter(e => e.id !== id || (drop(e), false)); },
    _init: init, _step: step, _draw: draw, _drawSmoke: drawSmoke, _drawStars: drawStars, _smokeOn: smokeOn, _light: l => user.push(l), _lit: () => lit, get _amb() { return amb; }, DOT,
  };
}
