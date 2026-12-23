// Resa grafica: materiali a tratto, cielo, liquidi, particelle e finitura a inchiostro.
import { THREE, TAU, clamp, damp } from './core.js';

export const U = { h: { value: 700 }, road: { value: new THREE.Color('#777') }, time: { value: 0 }, win: { value: new THREE.Color('#ffb45a') }, rim: { value: new THREE.Color('#8fb0ff') } };
const ramp = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 118, 118, 118, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 4, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 o=vec2(h21(i+g),h21(i+g+7.7));float d=length(g+o*.8-f+.1);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}`;

const PATTERN = `
vec3 paint(vec3 c, vec2 u, vec4 fx, vec3 wp, inout vec3 glow){
  float id=floor(fx.x+.5); if(id<9.5)fx.w=floor(fx.w*256.+.5)/256.; float n=fb(u*1.7+fx.w*9.);
  float px=clamp(1.-length(fwidth(u))*2.2,0.,1.);
  if(id<.5){ c*=.93+.14*n; }
  else if(id<1.5||(id>6.5&&id<7.5)){ // conci di pietra (7: con finestre accese)
    vec2 b=u*vec2(.8,1.5); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b); vec2 k=floor(b);
    float e=min(min(f.x,1.-f.x)*1.25,min(f.y,1.-f.y)*.7); float l=mix(1.,smoothstep(.02,.075,e),px);
    c*=mix(.62,1.,l)*(.86+.24*h21(k+fx.w))*(.9+.2*n);
    if(id>6.5){ vec2 w=u*vec2(.42,.3)+vec2(.5,0.); vec2 g=fract(w)-.5; vec2 q=floor(w); float in_=step(abs(g.x),.17)*step(abs(g.y),.27-step(.0,g.y)*g.x*g.x*4.);
      float on=step(.5,h21(q+fx.w*31.)); c=mix(c,c*.25,in_); glow+=in_*on*uWin*(1.1+.5*h21(q)); } }
  else if(id<2.5){ vec2 b=u*vec2(3.1,.35); b.y+=h21(vec2(floor(b.x),1.))*3.; float f=fract(b.x); float l=mix(1.,smoothstep(.0,.1,min(f,1.-f)),px);
    c*=mix(.5,1.,l)*(.82+.3*h21(floor(b)))*(.86+.28*fb(u*vec2(9.,1.3))); }
  else if(id<3.5){ vec2 b=u*vec2(1.9,2.1); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b)-vec2(.5,1.); float r=length(f*vec2(1.05,.95)); float l=mix(1.,smoothstep(.0,.1,abs(r-.62)),px);
    c*=mix(.52,1.,l)*(r>.62?.72:1.)*(.82+.32*h21(floor(b))); }
  else if(id<4.5){ vec2 b=u*.75; vec2 f=fract(b); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float l=mix(1.,smoothstep(.0,.035,e),px);
    float rv=smoothstep(.055,.035,length(vec2(min(f.x,1.-f.x),min(f.y,1.-f.y))-.11)); c*=mix(.45,1.,l)*(.82+.3*h21(floor(b)))*(.8+.4*fb(u*vec2(.6,3.))); c+=rv*.12*px; }
  else if(id<5.5){ float v=vn(u*3.1); c*=.72+.5*smoothstep(.35,.7,v)+.2*n; }
  else if(id<6.5){ float s=fb(u*vec2(.55,1.9)+n); c*=.66+.6*smoothstep(.25,.75,s); c*=mix(1.,.72,px*smoothstep(.05,.0,abs(fract(s*5.)-.5))); }
  else if(id<8.5){ float v=abs(fb(u*.7+n*1.6)-.47); c*=.95+.08*n; c*=mix(.8,1.,smoothstep(.0,.03,v)); vec2 f=fract(u*vec2(.5,.8)); c*=mix(1.,smoothstep(.0,.02,min(f.x,f.y))*.2+.8,px); }
  else if(id<9.5){ vec2 v=vor(u*1.05); c*=mix(1.,smoothstep(.02,.12,v.y)*.42+.58,px)*(.86+.24*h21(floor(u*1.05))); }
  else { // terreno: fx.z = quanto e' strada
    vec2 v=vor(wp.xz*.95); float g=fb(wp.xz*.33); float bl=vn(wp.xz*2.7);
    if(fx.w>.45){ vec2 ru=vec2(wp.x+wp.z*.7,wp.y*1.5); float s=fb(ru*.32); vec3 rk=c*(.6+.75*smoothstep(.25,.75,s)); rk*=mix(1.,.6,smoothstep(.07,.0,abs(fract(s*4.)-.5))); return rk; }
    vec3 so=c*(.74+.42*smoothstep(.3,.7,g)); so*=.88+.24*smoothstep(.45,.6,bl);
    vec3 ro=uRoad*(.8+.3*h21(floor(wp.xz*.95)))*mix(1.,smoothstep(.02,.13,v.y)*.45+.55,clamp(px+.2,0.,1.))*(.85+.3*g);
    c=mix(so,ro,smoothstep(.38,.62,fx.z+(g-.5)*.35)); }
  return c; }`;

export function makeMat(skinned) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  m.userData.u = { uFlash: { value: 0 }, uRoad: U.road, uDis: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uTime: U.time, uWin: U.win, uRim: U.rim });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 puv;attribute vec4 fx;varying vec2 vP;varying vec4 vFx;varying vec3 vW;`)
      .replace('#include <project_vertex>', `vP=puv;vFx=fx;vW=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP;varying vec4 vFx;varying vec3 vW;uniform float uTime,uFlash,uDis;uniform vec3 uWin,uRoad,uRim;${NOISE}${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 glow=vec3(0.);\n${skinned ? 'if(uDis>0.){float dn=fb(vP*4.+vW.xy*2.);if(dn<uDis*.95)discard;glow+=smoothstep(.09,.0,dn-uDis*.95)*vec3(.6,.2,1.2);}' : ''}\ndiffuseColor.rgb=paint(diffuseColor.rgb,vP,vFx,vW,glow);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vColor.rgb*vFx.y+glow;`)
      .replace('#include <opaque_fragment>', `${skinned ? 'float rm=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRim*step(.42,rm)*.32*(.4+diffuseColor.rgb);outgoingLight=mix(outgoingLight,vec3(2.2,1.7,1.4),uFlash);' : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'uber' + !!skinned;
  return m;
}
export const envMat = makeMat(false);
export const inkMat = new THREE.MeshBasicMaterial({ color: '#0a0709', side: THREE.BackSide });
inkMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 od;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=od*.017;'); };

/* ---------- Cielo ---------- */
export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { t: U.time, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, cloud: { value: .5 }, star: { value: 0 }, disc: { value: .02 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float t,cloud,star,disc;uniform vec3 top,hor,low,sunC,cl,sun;${NOISE}
    void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.55));c=mix(c,low,smoothstep(0.,-.25,y));
     float s=dot(v,normalize(sun));c+=sunC*(pow(max(s,0.),7.)*.28+pow(max(s,0.),60.)*.45);c=mix(c,sunC*2.1,smoothstep(1.-disc,1.-disc*.86,s));
     if(star>0.&&y>0.){vec2 p=v.xz/(y+.35)*46.;vec2 i=floor(p),f=fract(p)-.5;float r=h21(i);float tw=.6+.4*sin(t*2.+r*90.);c+=star*step(.93,r)*smoothstep(.16*r,.0,length(f))*tw*vec3(.8,.9,1.3)*1.4;
       float mw=fb(vec2(v.x*2.+v.z,v.z*3.-v.x)*1.6);float band=exp(-pow((v.x*.8+v.z*.6+.1)*2.6,2.));c+=star*band*mw*mw*vec3(.35,.4,.95)*1.1;}
     if(y>-.05){vec2 q=v.xz/(y+.18);float n=fb(q*.9+t*.006);n+=.35*fb(q*3.1-t*.01);float k=smoothstep(1.02-cloud,1.12-cloud,n)*smoothstep(-.02,.16,y);float sh=smoothstep(1.12-cloud,1.42-cloud,n);
       vec3 cc=mix(cl*1.18,cl*.62,sh);cc+=sunC*pow(max(s,0.),5.)*.45*(1.-sh);c=mix(c,cc,k*.92);}
     gl_FragColor=vec4(c,1.);}`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

/* ---------- Mare, lava, mare di nuvole ---------- */
export function makeLiquid(kind, size = 900) {
  const k = { sea: 0, lava: 1, cloud: 2 }[kind];
  const m = new THREE.ShaderMaterial({
    fog: true, transparent: k === 2, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }]),
    vertexShader: `varying vec3 w;varying float vFogDepth;uniform float t;${NOISE}void main(){vec4 p=modelMatrix*vec4(position,1.);${k === 0 ? 'p.y+=sin(p.x*.12+t)*.18+sin(p.z*.17-t*1.3)*.16;' : k === 2 ? 'p.y+=(fb(p.xz*.022+t*.02)-.5)*16.;' : ''}w=p.xyz;vec4 mv=viewMatrix*p;vFogDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 w;varying float vFogDepth;uniform float t,fogDensity;uniform vec3 a,b,fogColor;${NOISE}
     void main(){vec3 c;float al=1.;vec2 p=w.xz;
     ${k === 0 ? 'float n=fb(p*.14+t*.06),q=fb(p*.31-t*.09+n);c=mix(a,b,smoothstep(.3,.75,q));float f=abs(q-.52);c+=smoothstep(.035,.0,f)*smoothstep(.45,.6,n)*.55;'
      : k === 1 ? 'vec2 v=vor(p*.16+vec2(t*.02,t*.035)+fb(p*.3)*.6);float n=fb(p*.4+t*.05);c=mix(b*2.6,a*.35,smoothstep(.04,.34,v.y+n*.12-.04));c+=b*.55*pow(n,3.);'
      : 'float n=fb(p*.03+t*.015),q=fb(p*.09-t*.02);c=mix(a,b,smoothstep(.3,.7,n*.7+q*.35));al=.96;'}
     float fg=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor=vec4(mix(c,fogColor,fg),al);}`
  });
  m.uniforms.t = U.time;
  const g = new THREE.PlaneGeometry(size, size, k === 1 ? 1 : 110, k === 1 ? 1 : 110); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, m);
}

/* ---------- Barriera d'ombra, cerchi a terra, scie ---------- */
export const veilMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.time, c: { value: new THREE.Color(c) }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,o;uniform vec3 c;${NOISE}void main(){float n=fb(u*vec2(7.,5.)+vec2(0.,-t*.5));float e=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(1.,.45,u.y);gl_FragColor=vec4(c*(smoothstep(.35,.75,n)*1.3+.18)*e*o,1.);}` });
export const ringMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { t: U.time, c: { value: new THREE.Color() }, k: { value: 0 }, mode: { value: 0 }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,k,o,mode;uniform vec3 c;void main(){float a;if(mode<.5){float r=length(u);if(r>1.)discard;a=smoothstep(.93,.97,r)*.95+step(r,k)*.34+.1+.1*smoothstep(.6,1.,r);}else if(mode<1.5){a=step(abs(u.y),1.)*.1+(1.-step(abs(u.x),.93))*.8+step(u.y*.5+.5,k)*.34;}else{float r=length(u);if(r>1.)discard;float g=atan(u.y,u.x);a=smoothstep(.9,.94,r)+.5*smoothstep(.02,.0,abs(r-.74))+.45*step(.5,fract(g*1.9099+t*.12))*step(abs(r-.82),.05)+.12;}gl_FragColor=vec4(c,a*o);}` });
export const slashMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float k;void main(){float h=k*1.7;float a=smoothstep(h-.75,h,u.x)*step(u.x,h)*pow(u.y,1.6)*(1.-smoothstep(.55,1.,k));gl_FragColor=vec4(c*a*2.2,1.);}' });
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export const glow = (c, s, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); m.scale.setScalar(s); return m; };

/* ---------- Particelle ---------- */
export class Particles {
  constructor(n = 900) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.s = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.m = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.z = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { h: U.h }, vertexShader: 'attribute float s;varying vec3 vc;uniform float h;void main(){vc=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=s*h/max(.1,-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 vc;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.55,r);gl_FragColor=vec4(vc*a,1.);}' }));
    this.mesh.frustumCulled = false;
  }
  emit(x, y, z, c, o = {}) {
    const { n = 10, sp = 4, up = 2, life = .6, size = .13, g = 9, spread = .2, dir } = o; const C = new THREE.Color(c);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, a = Math.random() * TAU, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), q = sp * (.3 + Math.random() * .7);
      this.p[i * 3] = x + (Math.random() - .5) * spread * 2; this.p[i * 3 + 1] = y + (Math.random() - .5) * spread * 2; this.p[i * 3 + 2] = z + (Math.random() - .5) * spread * 2;
      this.v[i * 3] = Math.cos(a) * r * q + (dir ? dir.x : 0); this.v[i * 3 + 1] = e * q + up; this.v[i * 3 + 2] = Math.sin(a) * r * q + (dir ? dir.z : 0);
      const b = .7 + Math.random() * .6; this.c[i * 3] = C.r * b * 1.6; this.c[i * 3 + 1] = C.g * b * 1.6; this.c[i * 3 + 2] = C.b * b * 1.6;
      this.l[i] = this.m[i] = life * (.5 + Math.random() * .7); this.g[i] = g; this.z[i] = size * (.5 + Math.random());
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.s[i] = 0; continue; } this.l[i] -= dt; const j = i * 3; this.v[j + 1] -= this.g[i] * dt; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; this.s[i] = this.z[i] * clamp(this.l[i] / this.m[i] * 1.6); }
    const a = this.mesh.geometry.attributes; a.position.needsUpdate = a.color.needsUpdate = a.s.needsUpdate = true;
  }
}
// Particelle d'atmosfera: braci, pioggia, neve, polline, vento. Si muovono nello shader attorno alla camera.
export function makeAmbient(kind) {
  const K = { ember: { n: 420, v: [.6, 1.7, .3], c: '#ff7a2a', s: .1, w: 1.2 }, rain: { n: 1500, v: [-3, -24, 1], c: '#9fc0d8', s: .16, w: 0, rain: 1 }, motes: { n: 320, v: [.3, .12, .2], c: '#ffe39a', s: .085, w: 1.5 }, star: { n: 340, v: [.1, .35, .1], c: '#8fb8ff', s: .08, w: 1 }, wind: { n: 650, v: [17, -1.6, 5], c: '#cfe2f2', s: .075, w: 1 }, ash: { n: 420, v: [.5, -.8, .3], c: '#a894c8', s: .075, w: 1.4 }, shadow: { n: 420, v: [.1, 1.1, .1], c: '#9a4dff', s: .11, w: 1.6 } }[kind];
  const g = new THREE.BufferGeometry(), p = new Float32Array(K.n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.time, h: U.h, v: { value: new THREE.Vector3(...K.v) }, c: { value: new THREE.Color(K.c) }, s: { value: K.s }, w: { value: K.w }, o: { value: new THREE.Vector3() } }, vertexShader: 'uniform float t,h,s,w;uniform vec3 v,o;varying float a;void main(){vec3 b=vec3(46.,24.,46.);vec3 q=position*b+v*t+w*vec3(sin(t*.7+position.x*40.),sin(t*.5+position.z*30.)*.5,cos(t*.6+position.y*50.));q=mod(q-o+b*.5,b)-b*.5+o;vec4 m=viewMatrix*vec4(q,1.);a=smoothstep(24.,12.,length(q-o))*(.5+.5*fract(position.x*77.));gl_PointSize=s*h/max(.6,-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: `varying float a;uniform vec3 c;void main(){vec2 u=gl_PointCoord-.5;${K.rain ? 'float r=smoothstep(.07,.0,abs(u.x-u.y*.12))*smoothstep(.5,.2,abs(u.y))*.32;' : 'float r=smoothstep(.5,.1,length(u));'}gl_FragColor=vec4(c*r*a*1.2,1.);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
}

/* ---------- Pipeline finale ---------- */
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.samples = 4;
    const M = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: f });
    this.down = M('varying vec2 v;uniform sampler2D a;uniform vec2 p;uniform float th;void main(){vec3 c=texture2D(a,v+p*vec2(-1,-1)).rgb+texture2D(a,v+p*vec2(1,-1)).rgb+texture2D(a,v+p*vec2(-1,1)).rgb+texture2D(a,v+p).rgb;c=min(c*.25,vec3(6.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.7,l);}gl_FragColor=vec4(c,1.);}', { a: { value: null }, p: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = M('varying vec2 v;uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=texture2D(a,v).rgb*4.;c+=(texture2D(a,v+vec2(p.x,0)).rgb+texture2D(a,v-vec2(p.x,0)).rgb+texture2D(a,v+vec2(0,p.y)).rgb+texture2D(a,v-vec2(0,p.y)).rgb)*2.;c+=texture2D(a,v+p).rgb+texture2D(a,v-p).rgb+texture2D(a,v+vec2(p.x,-p.y)).rgb+texture2D(a,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*.8+texture2D(b,v).rgb,1.);}', { a: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() } });
    this.fin = M(`varying vec2 v;uniform sampler2D a,b,d;uniform vec2 p;uniform float n,f,bl,sat,hurt,ink,fade,t;uniform vec3 sh,hi;
      float L(vec2 u){float z=texture2D(d,u).r;return n*f/(f-z*(f-n));}
      void main(){vec3 c=texture2D(a,v).rgb;float z=L(v);vec2 q=p*ink;
       float e=abs(L(v+vec2(q.x,0))+L(v-vec2(q.x,0))-2.*z)+abs(L(v+vec2(0,q.y))+L(v-vec2(0,q.y))-2.*z);e+=.6*(abs(L(v+q)+L(v-q)-2.*z));
       float k=smoothstep(.035,.11,e/z)*exp(-z*.0105)*step(.6,z);c=mix(c,c*.1+vec3(.004,.002,.005),k*.88);
       c+=texture2D(b,v).rgb*bl;c*=1.12;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
       float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c*sh,c*hi,smoothstep(0.,.75,l));
       vec2 w=v-.5;float r=dot(w,w);c*=1.-r*.95;c=mix(c,vec3(.45,.02,.03),hurt*smoothstep(.12,.5,r));c*=fade;
       c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(v*991.+t,vec2(12.98,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
      { a: { value: null }, b: { value: null }, d: { value: null }, p: { value: new THREE.Vector2() }, n: { value: .1 }, f: { value: 1000 }, bl: { value: .55 }, sat: { value: 1.1 }, hurt: { value: 0 }, ink: { value: 1 }, fade: { value: 1 }, t: U.time, sh: { value: new THREE.Color(1, 1, 1) }, hi: { value: new THREE.Color(1, 1, 1) } });
  }
  size(w, h) {
    this.w = w; this.h = h; this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.b?.forEach(x => x.dispose()); this.u?.forEach(x => x.dispose());
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.samples }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.b = []; this.u = []; for (let i = 1; i <= 5; i++) { const a = Math.max(2, w >> i), c = Math.max(2, h >> i); this.b.push(new THREE.WebGLRenderTarget(a, c, o)); this.u.push(new THREE.WebGLRenderTarget(a, c, o)); }
    U.h.value = h * .9; this.fin.uniforms.ink.value = clamp(h / 1000, .8, 2);
  }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); const D = this.down.uniforms, P = this.up.uniforms, F = this.fin.uniforms;
    let s = this.rt; for (let i = 0; i < 5; i++) { D.a.value = s.texture; D.p.value.set(.5 / s.width, .5 / s.height); D.th.value = i ? 0 : .95; this.pass(this.down, this.b[i]); s = this.b[i]; }
    for (let i = 3; i >= 0; i--) { P.a.value = s.texture; P.b.value = this.b[i].texture; P.p.value.set(1 / s.width, 1 / s.height); this.pass(this.up, this.u[i]); s = this.u[i]; }
    F.a.value = this.rt.texture; F.b.value = s.texture; F.d.value = this.rt.depthTexture; F.p.value.set(1 / this.w, 1 / this.h); F.n.value = cam.near; F.f.value = cam.far; this.pass(this.fin, null);
  }
}
