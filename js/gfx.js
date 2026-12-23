// Resa grafica: materiali a tratto, cielo, liquidi, particelle e finitura a inchiostro.
import { THREE, TAU, clamp, damp } from './core.js';

export const U = { h: { value: 700 }, road: { value: new THREE.Color('#777') }, time: { value: 0 }, win: { value: new THREE.Color('#ffb45a') }, rim: { value: new THREE.Color('#8fb0ff') },
  // mappa del terreno (altezza, strada, distanza dal bordo, pendenza) condivisa da erba e acqua
  tm: { value: null }, tb: { value: new THREE.Vector4(0, 0, 1, 1) }, cloud: { value: 0 }, wind: { value: 1 }, sunC: { value: new THREE.Color('#fff') }, sunD: { value: new THREE.Vector3(0, 1, 0) } };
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
    Object.assign(s.uniforms, m.userData.u, { uTime: U.time, uWin: U.win, uRim: U.rim, uCloud: U.cloud });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 puv;attribute vec4 fx;varying vec2 vP;varying vec4 vFx;varying vec3 vW;`)
      .replace('#include <project_vertex>', `vP=puv;vFx=fx;vW=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP;varying vec4 vFx;varying vec3 vW;uniform float uTime,uFlash,uDis,uCloud;uniform vec3 uWin,uRoad,uRim;${NOISE}${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 glow=vec3(0.);\n${skinned ? 'if(uDis>0.){float dn=fb(vP*4.+vW.xy*2.);if(dn<uDis*.95)discard;glow+=smoothstep(.09,.0,dn-uDis*.95)*vec3(.6,.2,1.2);}' : ''}\ndiffuseColor.rgb=paint(diffuseColor.rgb,vP,vFx,vW,glow);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vColor.rgb*vFx.y+glow;`)
      .replace('#include <opaque_fragment>', `outgoingLight*=1.-uCloud*smoothstep(.46,.66,vn(vW.xz*.021+vec2(uTime*.035,uTime*.02))*.7+vn(vW.xz*.058-uTime*.03)*.3);
${skinned ? 'float rm=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRim*step(.42,rm)*.32*(.4+diffuseColor.rgb);outgoingLight=mix(outgoingLight,vec3(2.2,1.7,1.4),uFlash);' : ''}\n#include <opaque_fragment>`);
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
    fragmentShader: `varying vec3 w;varying float vFogDepth;uniform float t,fogDensity,lv;uniform vec3 a,b,fogColor,sC,sD;uniform sampler2D tm;uniform vec4 tb;${NOISE}
     void main(){vec3 c;float al=1.;vec2 p=w.xz;
     ${k === 0 ? 'float n=fb(p*.14+t*.06),q=fb(p*.31-t*.09+n);c=mix(a,b,smoothstep(.3,.75,q));float f=abs(q-.52);c+=smoothstep(.035,.0,f)*smoothstep(.45,.6,n)*.4;vec3 vd=normalize(cameraPosition-w);vec2 e=vec2(.35,0.);vec2 pp=p*.55+vec2(t*.35,-t*.22);float h0=vn(pp)+.5*vn(p*1.7-t*.6);vec3 nn=normalize(vec3(h0-vn(pp+e.xy)-.5*vn((p+e.xy)*1.7-t*.6),1.6,h0-vn(pp+e.yx)-.5*vn((p+e.yx)*1.7-t*.6)));float fr=pow(1.-max(dot(vd,nn),0.),4.);c=mix(c,fogColor*1.15,fr*.75);float sp=pow(max(dot(reflect(-vd,nn),normalize(sD)),0.),90.);c+=sC*step(.35,sp)*1.5;vec2 tu=(p-tb.xy)/tb.zw;if(tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.){float dp=lv-texture2D(tm,tu).r;float wv=sin(dp*5.-t*1.6+n*7.)*.5+.5;c=mix(c,b*1.5,smoothstep(2.6,.2,dp)*.5);c=mix(c,vec3(.95,.97,.95),smoothstep(.9,.0,dp-wv*.45)*step(-.6,dp)*(.5+.5*step(.42,vn(p*2.2+t*.3))));}'
      : k === 1 ? 'vec2 v=vor(p*.16+vec2(t*.02,t*.035)+fb(p*.3)*.6);float n=fb(p*.4+t*.05);c=mix(b*2.6,a*.35,smoothstep(.04,.34,v.y+n*.12-.04));c+=b*.55*pow(n,3.);'
      : 'float n=fb(p*.03+t*.015),q=fb(p*.09-t*.02);c=mix(a,b,smoothstep(.3,.7,n*.7+q*.35));al=.96;'}
     float fg=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor=vec4(mix(c,fogColor,fg),al);}`
  });
  m.uniforms.t = U.time; m.uniforms.tm = U.tm; m.uniforms.tb = U.tb; m.uniforms.sC = U.sunC; m.uniforms.sD = U.sunD; m.uniforms.lv = { value: 0 };
  const g = new THREE.PlaneGeometry(size, size, k === 1 ? 1 : 110, k === 1 ? 1 : 110); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, m);
}

/* ---------- Barriera d'ombra, cerchi a terra, scie ---------- */
export const veilMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.time, c: { value: new THREE.Color(c) }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,o;uniform vec3 c;${NOISE}void main(){float n=fb(u*vec2(7.,5.)+vec2(0.,-t*.5));float e=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(1.,.45,u.y);gl_FragColor=vec4(c*(smoothstep(.35,.75,n)*1.3+.18)*e*o,1.);}` });
export const ringMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { t: U.time, c: { value: new THREE.Color() }, k: { value: 0 }, mode: { value: 0 }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;m.xyz*=1.-min(.5,.55/length(m.xyz));vec4 q=projectionMatrix*m;gl_Position.z=q.z/q.w*gl_Position.w;}', fragmentShader: `varying vec2 u;uniform float t,k,o,mode;uniform vec3 c;void main(){float a;if(mode<.5){float r=length(u);if(r>1.)discard;a=smoothstep(.93,.97,r)*.95+step(r,k)*.34+.1+.1*smoothstep(.6,1.,r);}else if(mode<1.5){a=step(abs(u.y),1.)*.1+(1.-step(abs(u.x),.93))*.8+step(u.y*.5+.5,k)*.34;}else{float r=length(u);if(r>1.)discard;float g=atan(u.y,u.x);a=smoothstep(.9,.94,r)+.5*smoothstep(.02,.0,abs(r-.74))+.45*step(.5,fract(g*1.9099+t*.12))*step(abs(r-.82),.05)+.12;}gl_FragColor=vec4(c,a*o);}` });
export const slashMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform vec3 c;uniform float k;${NOISE}
  void main(){float h=k*1.75,tail=.85;float a=smoothstep(h-tail,h,u.x)*step(u.x,h);float st=vn(vec2(u.y*26.,u.x*2.5+3.));float w=pow(u.y,1.3)*(.55+.6*st);
   a*=smoothstep(.12,.5,w)*(1.-smoothstep(.55,1.,k));float core=smoothstep(.72,.98,u.y+st*.1)*a;float dark=smoothstep(.0,.35,a)*(1.-smoothstep(.35,.7,a))*.35*u.y;
   gl_FragColor=vec4(c*a*1.35+vec3(1.,.97,.9)*core*2.1,a*.35+dark);}`
});
// crepe luminose lasciate a terra dai colpi pesanti
export const crackMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 }, sd: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform vec3 c;uniform float k,sd;${NOISE}
  void main(){float r=length(u);if(r>1.)discard;vec2 v=vor(u*3.4+sd);float e=smoothstep(.13*(1.1-r),.0,v.y)*smoothstep(1.,.45,r);float heat=smoothstep(.35,.0,k);float sc=smoothstep(.75,.0,r)*.45;
   gl_FragColor=vec4(mix(vec3(.015,.01,.012),c*2.6,heat*e),max(e*.9,sc)*(1.-smoothstep(.7,1.,k)));}`
});
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export const glow = (c, s, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); m.scale.setScalar(s); return m; };

const starTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, r = i % 2 ? 11 : [62, 30, 46, 26, 56][(i / 2 | 0) % 5]; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); return new THREE.CanvasTexture(c); })();
export const star = () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); m.visible = false; m.renderOrder = 6; return m; };

/* ---------- Erba, fiori e cristalli: un tappeto che segue la telecamera e legge la mappa del terreno ---------- */
export function makeGrass(o, n) {
  const L = 46, g = new THREE.InstancedBufferGeometry(), P = [], I = [], seg = 3; for (let i = 0; i <= seg; i++) { const t = i / seg, w = (1 - t * t) * .5; if (i < seg) P.push(-w, t, 0, w, t, 0); else P.push(0, 1, 0); } for (let i = 0; i < seg - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } I.push(seg * 2 - 2, seg * 2 - 1, seg * 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
  const a = new Float32Array(n * 4), T = 9; for (let i = 0; i < n; i += T) { const x = Math.random(), z = Math.random(), fl = Math.random() < (o.fl || 0) ? 1 : 0; for (let j = i; j < Math.min(n, i + T); j++) { const r = Math.sqrt(Math.random()) * .36 / L, q = Math.random() * TAU; a.set([x + Math.cos(q) * r, z + Math.sin(q) * r, Math.random(), fl && j === i ? 1 + Math.random() * .99 : Math.random() * .99], j * 4); } } g.setAttribute('inst', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), u = m.userData.u = { uTm: U.tm, uTb: U.tb, uT: U.time, uWind: U.wind, uCloud: U.cloud, uO: { value: new THREE.Vector3() }, uPush: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uA: { value: new THREE.Color(o.a) }, uB: { value: new THREE.Color(o.b) }, uF: { value: new THREE.Color(o.f || '#fff') }, uG: { value: new THREE.Color(o.f2 || o.f || '#fff') }, uH: { value: o.h || .4 }, uE: { value: o.e || 0 }, uW: { value: o.w || .075 }, uD: { value: o.d ?? .5 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 inst;uniform sampler2D uTm;uniform vec4 uTb,uPush[8];uniform vec3 uO,uA,uB,uF,uG;uniform float uT,uWind,uH,uW,uD;varying vec3 vCol;varying float vT;varying vec2 vWp;${NOISE}`)
      .replace('#include <begin_vertex>', `
      const float L=${L.toFixed(1)};vec2 q=mod(inst.xy*L-uO.xz,L)-L*.5+uO.xz;vec4 tm=texture2D(uTm,(q-uTb.xy)/uTb.zw);float dc=length(q-uO.xz);
      float pat=vn(q*.16)*.75+vn(q*.55)*.25;float isF=step(1.,inst.w);
      float ok=smoothstep(.5,.22,tm.g+(pat-.5)*.5)*smoothstep(uD-.12,uD+.16,pat+.12*inst.z)*step(tm.b,4.)*step(tm.a,.35)*smoothstep(L*.5,L*.36,dc);
      float t=position.y,h=uH*(.55+.75*inst.z)*ok*(isF>.5?1.25:1.),yw=fract(inst.w*7.31+inst.z*3.7)*6.283;vec2 fd=vec2(cos(yw),sin(yw));
      float gu=vn(q*.09-vec2(uT*.9,uT*.35)*uWind);vec2 bend=fd*(.18+.3*inst.z)+vec2(.8,.3)*uWind*(gu*1.05-.18+.12*sin(uT*3.+q.x*2.+inst.z*6.));
      for(int i=0;i<8;i++){vec2 pd=q-uPush[i].xy;float pl=length(pd);bend+=pd/max(pl,.05)*smoothstep(uPush[i].z,uPush[i].z*.25,pl)*1.8*uPush[i].w;h*=1.-.45*smoothstep(uPush[i].z,.0,pl)*uPush[i].w;}
      float wd=uW*(isF>.5?.6:1.)*(.8+dc*.045);vec2 side=vec2(-fd.y,fd.x);vec3 transformed=vec3(q.x,tm.r-.02,q.y);
      float bl=length(bend)+.001;float k=min(bl,1.25)*t*t;transformed.xz+=bend/bl*k*h+side*position.x*wd*step(.001,ok);transformed.y+=h*t*(1.-.32*min(bl,1.25)*t);
      if(isF>.5&&t>.6){transformed.xz+=side*position.x*wd*2.5+fd*(t-.8)*.12;transformed.y-=.02;}
      if(ok<.02)transformed=vec3(0.,-9999.,0.);
      vec3 gc=mix(uA,uB,clamp(t*1.15+(pat-.5)*.8,0.,1.));vCol=isF>.5&&t>.6?mix(uF,uG,step(1.5,inst.w)):gc*(.62+.62*t);vT=isF>.5?t:t*.8;vWp=q;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCol;varying float vT;varying vec2 vWp;uniform float uE,uT,uCloud;${NOISE}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vCol;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vCol*uE*vT*vT;')
      .replace('#include <opaque_fragment>', 'outgoingLight*=1.-uCloud*smoothstep(.46,.66,vn(vWp*.021+vec2(uT*.035,uT*.02))*.7+vn(vWp*.058-uT*.03)*.3);\n#include <opaque_fragment>')
      .replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;'); // alfa 0: il tratto d'inchiostro ignora l'erba
  };
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; return M;
}

/* ---------- Particelle ---------- */
export class Particles {
  constructor(n = 900, smoke = false) {
    this.smoke = smoke;
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.s = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.m = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.z = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { h: U.h }, vertexShader: 'attribute float s;varying vec3 vc;uniform float h;void main(){vc=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=s*h/max(.1,-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 vc;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.55,r);gl_FragColor=vec4(vc*a,1.);}' }));
    this.mesh.frustumCulled = false;
    if (smoke) { const m = this.mesh.material; m.blending = THREE.NormalBlending; m.vertexShader = 'attribute float s;varying vec3 vc;varying float va;uniform float h;void main(){vc=color;vec4 m=modelViewMatrix*vec4(position,1.);va=clamp(s*1.6,0.,1.)*smoothstep(.6,2.2,-m.z);gl_PointSize=min(s*h/max(.1,-m.z),h*.4);gl_Position=projectionMatrix*m;}'; m.fragmentShader = 'varying vec3 vc;varying float va;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float a=smoothstep(1.,.8,r);float l=step(.0,-p.y-p.x*.5+.08);gl_FragColor=vec4(vc*mix(.72,1.05,l),a*va*.6);}'; }
  }
  emit(x, y, z, c, o = {}) {
    const { n = 10, sp = 4, up = 2, life = .6, size = .13, g = 9, spread = .2, dir } = o; const C = new THREE.Color(c);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, a = Math.random() * TAU, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), q = sp * (.3 + Math.random() * .7);
      this.p[i * 3] = x + (Math.random() - .5) * spread * 2; this.p[i * 3 + 1] = y + (Math.random() - .5) * spread * 2; this.p[i * 3 + 2] = z + (Math.random() - .5) * spread * 2;
      this.v[i * 3] = Math.cos(a) * r * q + (dir ? dir.x : 0); this.v[i * 3 + 1] = e * q + up; this.v[i * 3 + 2] = Math.sin(a) * r * q + (dir ? dir.z : 0);
      const b = (.7 + Math.random() * .6) * (this.smoke ? .75 : 1.6); this.c[i * 3] = C.r * b; this.c[i * 3 + 1] = C.g * b; this.c[i * 3 + 2] = C.b * b;
      this.l[i] = this.m[i] = life * (.5 + Math.random() * .7); this.g[i] = g; this.z[i] = size * (.5 + Math.random());
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.s[i] = 0; continue; } this.l[i] -= dt; const j = i * 3; this.v[j + 1] -= this.g[i] * dt; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; this.s[i] = this.smoke ? this.z[i] * (1.7 - this.l[i] / this.m[i]) * clamp(this.l[i] / this.m[i] * 2.4) : this.z[i] * clamp(this.l[i] / this.m[i] * 1.6); if (this.smoke) { const f = Math.exp(-2.6 * dt); this.v[j] *= f; this.v[j + 1] *= f; this.v[j + 2] *= f; } }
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
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', V3 = new THREE.Vector3();
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.samples = 4; this.rich = true;
    const M = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: f }), T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() }), N = v => ({ value: v });
    const LIN = 'uniform sampler2D d;uniform float n,f;float L(vec2 u){float z=texture2D(d,u).r;return n*f/(f-z*(f-n));}';
    this.down = M('varying vec2 v;uniform sampler2D a;uniform vec2 p;uniform float th;void main(){vec3 c=texture2D(a,v+p*vec2(-1,-1)).rgb+texture2D(a,v+p*vec2(1,-1)).rgb+texture2D(a,v+p*vec2(-1,1)).rgb+texture2D(a,v+p).rgb;c=min(c*.25,vec3(6.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.7,l);}gl_FragColor=vec4(c,1.);}', { a: T(), p: V2(), th: N(0) });
    this.up = M('varying vec2 v;uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=texture2D(a,v).rgb*4.;c+=(texture2D(a,v+vec2(p.x,0)).rgb+texture2D(a,v-vec2(p.x,0)).rgb+texture2D(a,v+vec2(0,p.y)).rgb+texture2D(a,v-vec2(0,p.y)).rgb)*2.;c+=texture2D(a,v+p).rgb+texture2D(a,v-p).rgb+texture2D(a,v+vec2(p.x,-p.y)).rgb+texture2D(a,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*.8+texture2D(b,v).rgb,1.);}', { a: T(), b: T(), p: V2() });
    // occlusione ambientale a mezza risoluzione, ricavata dalla sola profondita'
    this.ao = M(`varying vec2 v;${LIN}uniform vec2 tn;vec3 P(vec2 u){vec2 S=vec2(textureSize(d,0));u=(floor(u*S)+.5)/S;float z=L(u);return vec3((u*2.-1.)*tn*z,-z);}
      void main(){vec3 o=P(v);if(-o.z>70.){gl_FragColor=vec4(1.);return;}vec3 N=normalize(cross(dFdx(o),dFdy(o)));float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,s=0.;float R=.85/-o.z/tn.y*.5;
       for(int i=0;i<11;i++){float k=(float(i)+.5)/11.;float a=r+float(i)*2.4;vec2 q=v+vec2(cos(a)*tn.y/tn.x,sin(a))*R*k;vec3 e=P(q)-o;float l=dot(e,e);s+=max(0.,dot(N,e)-.03-.003*-o.z)/(l+.06)*step(l,2.);}
       gl_FragColor=vec4(vec3(clamp(1.-s*.17,0.,1.)),1.);}`, { d: T(), n: N(.1), f: N(1000), tn: V2() });
    // raggi di sole: solo il cielo scoperto, sfumato verso il sole
    this.sky = M('varying vec2 v;uniform sampler2D a,d;uniform vec2 s;uniform float as;void main(){float k=step(.99999,texture2D(d,v).r);vec3 c=texture2D(a,v).rgb;vec2 q=(v-s)*vec2(as,1.);gl_FragColor=vec4(min(c,vec3(2.5))*k*smoothstep(.75,.05,length(q)),1.);}', { a: T(), d: T(), s: V2(), as: N(1) });
    this.ray = M('varying vec2 v;uniform sampler2D a;uniform vec2 s;uniform float st;void main(){vec2 q=(v-s)*st/12.;vec2 u=v;vec3 c=vec3(0.);float w=1.,t=0.;for(int i=0;i<12;i++){c+=texture2D(a,u).rgb*w;t+=w;w*=.93;u-=q;}gl_FragColor=vec4(c/t,1.);}', { a: T(), s: V2(), st: N(.5) });
    this.fin = M(`varying vec2 v;uniform sampler2D a,b,o,g;${LIN}uniform vec2 p,tn;uniform float bl,sat,hurt,ink,fade,t,aoK,gK,mist,base,dof,foc,warp;uniform vec3 sh,hi,mc;uniform mat4 cw;${NOISE}
      void main(){vec2 v0=v;if(warp>0.){vec2 w=v-.5;v0=v-w*warp*dot(w,w)*.5;}
       vec4 A=texture2D(a,v0);vec3 c=A.rgb;float z=L(v0);
       if(dof>.01){float co=clamp((z-foc)/foc*1.1,0.,1.)*dof;if(co>.02){vec3 s=c;float w=1.;for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.),x=float(i)*2.4;vec2 q=v0+vec2(cos(x),sin(x))*r*co*p*9.;float k=smoothstep(foc*1.05,foc*1.3,L(q))+.001;s+=texture2D(a,q).rgb*k;w+=k;}c=s/w;}}
       if(aoK>0.){vec2 h=p*1.5;float s=(texture2D(o,v0+vec2(h.x,h.y)).r+texture2D(o,v0+vec2(-h.x,h.y)).r+texture2D(o,v0+vec2(h.x,-h.y)).r+texture2D(o,v0-h).r)*.25;s=mix(1.,s,aoK*mix(.45,1.,A.a)*smoothstep(70.,30.,z));c*=mix(vec3(.24,.2,.34),vec3(1.),s);}
       vec2 q=p*ink;float e=abs(L(v0+vec2(q.x,0))+L(v0-vec2(q.x,0))-2.*z)+abs(L(v0+vec2(0,q.y))+L(v0-vec2(0,q.y))-2.*z);e+=.6*(abs(L(v0+q)+L(v0-q)-2.*z));
       float k=smoothstep(.035,.11,e/z)*exp(-z*.0105)*step(.6,z)*clamp(A.a,0.,1.)*(1.-dof*.8*step(foc*1.4,z));c=mix(c,c*.1+vec3(.004,.002,.005),k*.88);
       if(mist>0.){vec3 dr=(cw*vec4((v0*2.-1.)*tn,-1.,0.)).xyz;vec3 cp=cw[3].xyz;float zz=min(z,90.);vec3 wp=cp+dr*zz;float lo=exp(-max(wp.y-base,0.)*.34);float nz=vn(wp.xz*.07+vec2(t*.12,t*.05))*.65+vn(wp.xz*.21-t*.1)*.35;float m=mist*(1.-exp(-max(z-5.,0.)*.028))*lo*(.35+1.1*nz)*step(z,600.);c=mix(c,mc,clamp(m,0.,.72));}
       if(gK>0.)c+=texture2D(g,v0).rgb*gK;
       c+=texture2D(b,v0).rgb*bl;c*=1.12;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
       float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c*sh,c*hi,smoothstep(0.,.75,l));
       vec2 w=v-.5;float r=dot(w,w);c*=1.-r*.95;c=mix(c,vec3(.45,.02,.03),hurt*smoothstep(.12,.5,r));c*=fade;
       c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(v*991.+t,vec2(12.98,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
      { a: T(), b: T(), d: T(), o: T(), g: T(), p: V2(), tn: V2(), n: N(.1), f: N(1000), bl: N(.55), sat: N(1.1), hurt: N(0), ink: N(1), fade: N(1), t: U.time, aoK: N(0), gK: N(0), mist: N(0), base: N(0), dof: N(0), foc: N(5), warp: N(0), sh: { value: new THREE.Color(1, 1, 1) }, hi: { value: new THREE.Color(1, 1, 1) }, mc: { value: new THREE.Color() }, cw: { value: new THREE.Matrix4() } });
    // bordi levigati (FXAA) e un filo di nitidezza
    this.aa = M(`varying vec2 v;uniform sampler2D a;uniform vec2 p;float l(vec3 c){return dot(c,vec3(.3,.59,.11));}
      void main(){vec3 m=texture2D(a,v).rgb;float M=l(m),A=l(texture2D(a,v+p*vec2(-1,-1)).rgb),B=l(texture2D(a,v+p*vec2(1,-1)).rgb),C=l(texture2D(a,v+p*vec2(-1,1)).rgb),D=l(texture2D(a,v+p).rgb);float lo=min(M,min(min(A,B),min(C,D))),h=max(M,max(max(A,B),max(C,D)));
       if(h-lo<max(.03,h*.1)){vec3 bl=(texture2D(a,v+vec2(p.x,0)).rgb+texture2D(a,v-vec2(p.x,0)).rgb+texture2D(a,v+vec2(0,p.y)).rgb+texture2D(a,v-vec2(0,p.y)).rgb)*.25;gl_FragColor=vec4(m+(m-bl)*.35,1.);return;}
       vec2 d=vec2(-((A+B)-(C+D)),(A+C)-(B+D));float r=max((A+B+C+D)*.03,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)*p;
       vec3 x=.5*(texture2D(a,v-d/6.).rgb+texture2D(a,v+d/6.).rgb),y=x*.5+.25*(texture2D(a,v-d*.5).rgb+texture2D(a,v+d*.5).rgb);float Y=l(y);gl_FragColor=vec4(Y<lo||Y>h?x:y,1.);}`, { a: T(), p: V2() });
  }
  size(w, h) {
    this.w = w; this.h = h; this.rt?.depthTexture.dispose(); for (const x of [this.rt, ...(this.b || []), ...(this.u || []), this.oT, this.g1, this.g2, this.ldr]) x?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, R = (a, b, q = o) => new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), q);
    this.rt = R(w, h, { ...o, depthBuffer: true, samples: this.samples }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.b = []; this.u = []; for (let i = 1; i <= 5; i++) { this.b.push(R(w >> i, h >> i)); this.u.push(R(w >> i, h >> i)); }
    this.oT = R(w >> 1, h >> 1, { ...o, type: THREE.UnsignedByteType }); this.g1 = R(w >> 2, h >> 2); this.g2 = R(w >> 2, h >> 2); this.ldr = R(w, h, { ...o, type: THREE.UnsignedByteType });
    U.h.value = h * .9; this.fin.uniforms.ink.value = clamp(h / 1000, .8, 2);
  }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); const D = this.down.uniforms, P = this.up.uniforms, F = this.fin.uniforms, dt = this.rt.depthTexture, ty = Math.tan(cam.fov * Math.PI / 360);
    let s = this.rt; for (let i = 0; i < 5; i++) { D.a.value = s.texture; D.p.value.set(.5 / s.width, .5 / s.height); D.th.value = i ? 0 : .95; this.pass(this.down, this.b[i]); s = this.b[i]; }
    for (let i = 3; i >= 0; i--) { P.a.value = s.texture; P.b.value = this.b[i].texture; P.p.value.set(1 / s.width, 1 / s.height); this.pass(this.up, this.u[i]); s = this.u[i]; }
    F.tn.value.set(ty * cam.aspect, ty); F.cw.value.copy(cam.matrixWorld); F.aoK.value = F.gK.value = 0;
    if (this.rich) {
      const A = this.ao.uniforms; A.d.value = dt; A.n.value = cam.near; A.f.value = cam.far; A.tn.value.copy(F.tn.value); this.pass(this.ao, this.oT); F.o.value = this.oT.texture; F.aoK.value = 1;
      const w = V3.copy(U.sunD.value).normalize(), fw = -(w.x * cam.matrixWorld.elements[8] + w.y * cam.matrixWorld.elements[9] + w.z * cam.matrixWorld.elements[10]);
      if (fw > .12 && this.rays > 0) { w.multiplyScalar(100).add(cam.position).project(cam); const S = this.sky.uniforms, Y = this.ray.uniforms; S.a.value = this.rt.texture; S.d.value = dt; S.s.value.set(w.x * .5 + .5, w.y * .5 + .5); S.as.value = cam.aspect; Y.s.value.copy(S.s.value); this.pass(this.sky, this.g1); Y.a.value = this.g1.texture; Y.st.value = .55; this.pass(this.ray, this.g2); Y.a.value = this.g2.texture; Y.st.value = .28; this.pass(this.ray, this.g1); F.g.value = this.g1.texture; F.gK.value = this.rays * smoothCap((fw - .12) / .5); }
    }
    F.a.value = this.rt.texture; F.b.value = s.texture; F.d.value = dt; F.p.value.set(1 / this.w, 1 / this.h); F.n.value = cam.near; F.f.value = cam.far; this.pass(this.fin, this.ldr); const Q = this.aa.uniforms; Q.a.value = this.ldr.texture; Q.p.value.set(1 / this.w, 1 / this.h); this.pass(this.aa, null);
  }
}
const smoothCap = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
