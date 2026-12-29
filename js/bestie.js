// Le creature scolpite: draghi, lupi, golem e tutti gli altri. La forma, i colori e le ombre arrivano da modelli/,
// le mosse restano quelle di ANIM (js/models.js, js/creature.js): cambia la pelle, non lo scheletro.
import { THREE } from './core.js';
import { U, uTile } from './gfx.js';
import { BESTIE, PERSONE } from './models.js';
import { LUCE, RUMORE, scarica } from './persona.js';

/* ---------- Archivio ---------- */
// 24 byte a vertice: posizione, motivo, luce propria, normale, colore (+ casella ricolorabile), ossa, pesi
function monta(b) {
  const d = new DataView(b),
    l = d.getUint32(4, true),
    h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 12, l))),
    o = 12 + l,
    n = h.n,
    pos = new Float32Array(n * 3),
    q = new Uint16Array(b, o, n * 12),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = h.lo[j] + (q[i * 12 + j] / 65535) * (h.hi[j] - h.lo[j]);
  const fetta = (da, w, T, norm) => {
    const a = new T(n * w),
      s = new T(b, o, n * 24);
    for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) a[i * w + j] = s[i * 24 + da + j];
    return new THREE.BufferAttribute(a, w, norm);
  };
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('dati', fetta(6, 2, Uint8Array, false));
  g.setAttribute('normal', fetta(8, 4, Int8Array, true));
  g.setAttribute('tinta', fetta(12, 4, Uint8Array, true));
  g.setAttribute('skinIndex', fetta(16, 4, Uint8Array, false));
  g.setAttribute('skinWeight', fetta(20, 4, Uint8Array, true));
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(b, o + n * 24, h.t) : new Uint32Array(b, o + n * 24, h.t), 1));
  h.geo = g;
  h.uso = 0;
  h.inv = h.ossa.map(p => new THREE.Matrix4().makeTranslation(-p[1], -p[2], -p[3]));
  return h;
}
const carica = n =>
  (BESTIE.archivio[n] ??= (() => {
    const a = { h: null };
    a.p = scarica(n + '.bin')
      .then(r => r.arrayBuffer())
      .then(b => (a.h = monta(b)))
      .catch(e => {
        console.warn('creatura', n, e);
        delete BESTIE.archivio[n];
      });
    return a;
  })());
BESTIE.carica = carica;
BESTIE.sgombera = () => {
  for (const [n, a] of Object.entries(BESTIE.archivio))
    if (a.h && !a.h.uso) {
      a.h.geo.dispose();
      delete BESTIE.archivio[n];
    }
};

/* ---------- Pelle ---------- */
// il motivo (scaglie, piume, pelo, pietra, ferro) corre dalla testa alla coda e si posa da tre lati, senza cuciture
const VERTICE = 'attribute vec2 dati;attribute vec4 tinta;varying vec3 vR,vRN,vK;varying float vM,vL;uniform vec3 uCas[4];uniform float uCasN;uniform vec4 uVern;';
const COLORE = `{float ca=floor(tinta.a*255.+.5);vec3 k=tinta.rgb;k=mix(k/12.92,pow((k+.055)/1.055,vec3(2.4)),step(.04045,k));if(ca>.5&&uCasN>.5)k*=2.*uCas[int(ca)-1];k=mix(k,uVern.rgb*(.06+1.5*dot(k,vec3(.3,.55,.15))),uVern.a*step(dati.y,25.));vK=k;vM=dati.x;vL=dati.y/50.;}`;
function pelle(fitto) {
  const m = new THREE.MeshToonMaterial();
  m.userData.u = { uFlash: { value: 0 }, uDis: { value: 0 }, uFit: { value: fitto }, uCas: { value: [1, 2, 3, 4].map(() => new THREE.Color(1, 1, 1)) }, uCasN: { value: 0 }, uVern: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uRim: U.rim, uTile, uTime: U.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERTICE).replace('#include <project_vertex>', COLORE + 'vR=position;vRN=normal;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vR,vRN,vK;varying float vM,vL;uniform float uFlash,uDis,uFit,uTime;uniform vec3 uRim;uniform highp sampler2DArray uTile;float gH=0.,gB=0.,gTr=0.;${RUMORE}
        vec4 tre(float l,float k){vec3 w=pow(abs(normalize(vRN)),vec3(5.));w/=w.x+w.y+w.z;vec3 p=vR*k*uFit;float s=sign(vRN.x);
          vec2 a=vec2(p.y*.88-p.z*.47,-p.z*.88-p.y*.47),b=vec2(p.x,-p.z),c=vec2(p.x,-p.y);return texture(uTile,vec3(a,l))*w.x+texture(uTile,vec3(b,l))*w.y+texture(uTile,vec3(c,l))*w.z;}`,
      )
      .replace('#include <lights_toon_pars_fragment>', `varying vec3 vViewPosition;\nstruct ToonMaterial{vec3 diffuseColor;};\n${LUCE}`)
      .replace(
        '#include <color_fragment>',
        `float mt=floor(vM+.5);diffuseColor.rgb=vK;vec4 tt=vec4(.5);
        if(mt>1.5&&mt<2.5){tt=tre(2.,.9);gB=.02;}else if(mt>3.5&&mt<4.5){tt=tre(4.,.55);gB=.012;gM=.8;}else if(mt>5.5&&mt<6.5){tt=tre(6.,.45);vec4 t2=tre(6.,1.5);tt.rgb*=.55+.9*t2.g;tt.a=tt.a*.7+t2.a*.3;gB=.10;}
        else if(mt>10.5&&mt<11.5){tt=tre(11.,1.9);tt.rgb=mix(vec3(.5),tt.rgb,.55);gB=.004;gS=.55;}else if(mt>13.5&&mt<14.5){tt=tre(14.,1.25);gB=.016;gL=1.;}else if(mt>15.5){tt=tre(14.,1.25);gB=.016;gM=.6;}else if(mt>14.5){tt=tre(15.,1.45);gB=.014;gL=.35;}
        else if(mt<.5){float n=v2(vR.xy*9.*uFit+vR.z*7.)*.6+v2(vR.zy*21.*uFit)*.4;tt.rgb=vec3(.46+.08*n);}
        else if(mt<1.5){gL=2.2;gT=.35;float n=v2(vR.xy*7.*uFit+vR.z*5.);tt.rgb=vec3(.45+.10*n);}
        else if(mt>2.5&&mt<3.5){gTr=1.;gL=.5;float n=v2(vR.xz*13.*uFit)*.5+v2(vR.xz*31.*uFit)*.5;tt.rgb=vec3(.43+.14*n);}
        else if(mt>4.5&&mt<5.5){gL=1.4;float n=v2(vec2(vR.y*30.,vR.x*4.+vR.z*4.)*uFit);tt.rgb=vec3(.43+.14*n);}
        gH=tt.a;diffuseColor.rgb*=tt.rgb*2.;
        vec3 orlo=vec3(0.);if(uDis>0.){float dn=v2(vR.xy*7.+vR.z*5.)*.6+v2(vR.xy*19.)*.4;if(dn<uDis*1.02)discard;orlo=smoothstep(.1,.0,dn-uDis*1.02)*vec3(.6,.25,1.3);}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `if(gB>0.){float viva=clamp(1.5-length(vViewPosition)*.035,0.,1.);if(viva>0.){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec2 dh=vec2(dFdx(gH),dFdy(gH))*gB*viva;vec3 sp=(dh.x*r1+dh.y*r2)/det;sp*=min(1.,(mt>10.5&&mt<11.5?.13:.55)/max(length(sp),1e-4));normal=normalize(normal-sp);}}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vK*vL*(.92+.08*sin(uTime*3.))+orlo+vK*gTr*.16;')
      .replace(
        '#include <opaque_fragment>',
        `{vec3 vv=normalize(vViewPosition);float f=1.-clamp(dot(normal,vv),0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        float r=smoothstep(.55,.95,f)*(.35+.65*smoothstep(-.35,.6,dot(normal,up)));outgoingLight+=uRim*r*(.10+.60*diffuseColor.rgb)*step(vL,.5);
        outgoingLight=mix(outgoingLight,vec3(2.2,1.7,1.4),uFlash);}\n#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'bestia';
  return m;
}
// contorno sottile e scuro, del colore del pezzo
const orlo = u => {
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCas: u.uCas, uCasN: u.uCasN, uVern: u.uVern });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERTICE)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${COLORE}{mvPosition.xyz+=normalize(transformedNormal)*clamp(-mvPosition.z*.0012,.0018,.02)*step(vL,.6);gl_Position=projectionMatrix*mvPosition;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vK*vK*.34+vK*.05;');
  };
  m.customProgramCacheKey = () => 'bestiaC';
  return m;
};

/* ---------- Vestizione ---------- */
// la stessa scultura con un'altra mano di colore: le parti accese restano com'erano
function vernicia(c, v) {
  if (!c) return;
  const k = new THREE.Color(c);
  v.set(k.r, k.g, k.b, 0.78);
}
function indossa(R, h) {
  R.scu = h;
  h.uso++;
  // le ossa della scultura al posto di quelle di prima; le eventuali in piu' vanno in coda
  h.ossa.forEach(([par, x, y, z], i) => {
    let b = R.b[i];
    if (!b) {
      R.b.push((b = new THREE.Bone()));
      R.b[par].add(b);
      R.T[i] = [0, 0, 0];
    }
    const p = par < 0 ? [0, 0, 0] : h.ossa[par].slice(1);
    b.position.set(x - p[0], y - p[1], z - p[2]);
    (b.userData.p ??= new THREE.Vector3()).copy(b.position);
  });
  R.mesh.geometry.dispose();
  R.mat.dispose();
  const m = pelle(h.fitto || 1),
    u = m.userData.u;
  u.uFlash.value = R.mat.userData.u.uFlash.value;
  u.uDis.value = R.mat.userData.u.uDis.value;
  if (h.caselle) {
    u.uCasN.value = 1;
    h.caselle.forEach((k, i) => u.uCas.value[i].set(R.o[k] || '#ffffff'));
  }
  vernicia(R.o.vernice, u.uVern.value);
  R.mat = R.mesh.material = m;
  R.ink.material = orlo(u);
  const sk = new THREE.Skeleton(R.b, h.inv.map(a => a.clone())),
    I = new THREE.Matrix4();
  for (const q of [R.mesh, R.ink]) {
    q.geometry = h.geo;
    q.bind(sk, I);
  }
  R.ink.visible = !PERSONE.bassa;
}
BESTIE.veste = (R, n) => {
  const a = carica(n);
  if (a.h) indossa(R, a.h);
  else a.p.then(() => a.h && !R.via && indossa(R, a.h));
};
