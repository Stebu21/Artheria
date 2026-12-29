// I personaggi modellati: corpo, vestiti e capelli arrivano da modelli/, qui prendono vita.
// Mosse registrate con dissolvenza, stoffe e capelli a molla, palpebre, parola, presa delle armi.
// Offre la stessa interfaccia di Rig (js/models.js), cosi' il gioco non si accorge della differenza.
import { THREE, TAU, clamp, damp } from './core.js';
import { U, uTile } from './gfx.js';
import { Kit, weapon, ANIM, PERSONE, BESTIE } from './models.js';
import './bestie.js';
import { lamaLuce } from './creature.js';

const S = Math.sin,
  smooth = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));

/* ---------- Archivio ---------- */
const CARTELLA = 'modelli/',
  archivio = {};
let MOSSE = null;
const testa = (b, o = 0) => {
  const n = new DataView(b).getUint32(o + 4, true);
  return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, o + 8, n))), o + 8 + n];
};
/* ---------- Stirpi ---------- */
// gli eroi sono otto modelli: elfi, tiefling, dragonidi e nani nascono cambiando pelle, occhi, orecchie e testa
const orecchieA = (h, f) =>
  ((h.geoE ??= {})[f] ??= (() => {
    const e = h.pos[h.ix.occhio_l],
      p0 = h.geo[0].attributes.position,
      dati = h.geo[0].attributes.dati,
      p = new THREE.BufferAttribute(p0.array.slice(), 3);
    for (let i = 0; i < p.count; i++) {
      if (Math.round((dati.array[i * 4 + 1] / 255) * 6.375) !== 1) continue;
      const x = Math.abs(p.getX(i)),
        y = p.getY(i) - e[1],
        z = p.getZ(i) - e[2];
      if (y < -0.075 || y > 0.03 || z > -0.075 || z < -0.16) continue;
      const w = smooth(0.074, 0.086, x) * f * 0.7,
        t = clamp((y + 0.066) / 0.075) ** 1.5 * w;
      if (t) p.setXYZ(i, p.getX(i) + Math.sign(p.getX(i)) * 0.036 * t, p.getY(i) + 0.082 * t, p.getZ(i) - 0.062 * t);
    }
    return h.geo.map(g => {
      const n = new THREE.BufferGeometry();
      for (const k in g.attributes) n.setAttribute(k, k === 'position' ? p : g.attributes[k]);
      n.setIndex(g.index);
      n.boundingSphere = g.boundingSphere;
      return n;
    });
  })());
// corna ritorte dei tiefling: seguono il cranio e tornano in avanti
function corna(k, h, c) {
  const e = h.pos[h.ix.occhio_l],
    H = h.pos[h.ix.head];
  for (const s of [-1, 1]) {
    const P = [[0.052, 0.072, -0.055], [0.078, 0.112, -0.075], [0.112, 0.135, -0.115], [0.135, 0.125, -0.165], [0.135, 0.09, -0.195], [0.122, 0.062, -0.185]].map(([x, y, z]) => new THREE.Vector3(s * x - H[0], e[1] + y - H[1], e[2] + z - H[2]));
    corno(k, P, 0.021, c);
  }
}
// un corno liscio ad anelli, lungo una curva
function corno(k, P, r, c, n = 16) {
  const L = new THREE.CatmullRomCurve3(P),
    d = new THREE.Vector3(),
    su = new THREE.Vector3(0, 1, 0),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const a = L.getPoint(i / n),
      b = L.getPoint((i + 1) / n),
      f = u => r * (1 - u ** 1.7) * (1 + 0.1 * (i % 2));
    d.subVectors(b, a);
    e.setFromQuaternion(q.setFromUnitVectors(su, d.clone().normalize()), 'YXZ');
    k.at(a.x, a.y, a.z, e.y, () => k.cyl(Math.max(0.001, r * (1 - ((i + 1) / n) ** 1.7)), Math.max(0.002, f(i / n)), d.length() * 1.12, 0, 0, 0, { c, s: 9 }), e.x, e.z);
  }
}
// dragonidi: due corna all'indietro, una cresta di scaglie, spine sulle guance
function testaDrago(k, h, c) {
  const e = h.pos[h.ix.occhio_l],
    H = h.pos[h.ix.head],
    V = (x, y, z) => new THREE.Vector3(x - H[0], e[1] + y - H[1], e[2] + z - H[2]);
  for (const s of [-1, 1]) {
    corno(k, [V(s * 0.05, 0.068, -0.06), V(s * 0.075, 0.115, -0.11), V(s * 0.095, 0.145, -0.19), V(s * 0.09, 0.2, -0.27)], 0.024, c, 14);
    corno(k, [V(s * 0.074, 0.01, -0.085), V(s * 0.11, 0.02, -0.13), V(s * 0.13, 0.05, -0.18)], 0.014, c, 8);
    corno(k, [V(s * 0.066, -0.04, -0.07), V(s * 0.095, -0.045, -0.11), V(s * 0.108, -0.03, -0.15)], 0.011, c, 7);
    for (let i = 0; i < 3; i++) corno(k, [V(s * (0.018 + i * 0.014), 0.03 + i * 0.006, -0.002 - i * 0.012), V(s * (0.026 + i * 0.018), 0.05 + i * 0.008, -0.012 - i * 0.014)], 0.006, c, 4);
  }
  for (let i = 0; i < 7; i++) {
    const a = -0.2 + i * 0.36,
      R = 0.1;
    corno(k, [V(0, 0.03 + Math.cos(a) * 0.088, -0.085 - S(a) * R), V(0, 0.03 + Math.cos(a) * 0.125, -0.1 - S(a) * (R + 0.035)), V(0, 0.03 + Math.cos(a) * 0.14, -0.125 - S(a) * (R + 0.05))], 0.015 - Math.abs(i - 2.5) * 0.0012, c, 6);
  }
}
// barba da nano: trecce folte che scendono dal mento
function barba(k, h, c) {
  const e = h.pos[h.ix.occhio_l],
    H = h.pos[h.ix.head],
    V = (x, y, z) => new THREE.Vector3(x - H[0], e[1] + y - H[1], e[2] + z - H[2]),
    scuro = '#' + new THREE.Color(c).multiplyScalar(0.72).getHexString();
  const ciuffo = (P, r, col) => {
    const L = new THREE.CatmullRomCurve3(P),
      n = 7;
    for (let i = 0; i <= n; i++) {
      const p = L.getPoint(i / n),
        u = i / n;
      k.sph(r * (0.75 + 0.5 * S(u * 2.6)) * (1 - u * u * 0.75), p.x, p.y, p.z, { c: col, ky: 1.7, kz: 0.8, s: 9 });
    }
  };
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4,
        x = u * 0.068,
        z = -0.012 - u * u * 0.062,
        l = (0.17 - r * 0.05) * (1 - 0.55 * u * u);
      ciuffo([V(x, -0.082 + u * u * 0.05, z - r * 0.01), V(x * 1.12, -0.082 - l * 0.5, z + 0.012 - r * 0.012), V(x * 0.72, -0.082 - l, z - 0.004)], 0.021, (i + r) % 2 ? c : scuro);
    }
  for (const s of [-1, 1]) ciuffo([V(s * 0.006, -0.05, 0.026), V(s * 0.034, -0.058, 0.02), V(s * 0.06, -0.092, 0)], 0.0125, c);
  k.cyl(0.013, 0.015, 0.02, -H[0], e[1] - 0.245 - H[1], e[2] - 0.012 - H[2], { c: '#e0b050', p: 4, s: 12 });
}

// una rete ballerina non deve far sparire nessuno: tre tentativi
export const scarica = async (f, n = 0) => {
  try {
    const r = await fetch(CARTELLA + f);
    if (!r.ok) throw new Error(f + ' ' + r.status);
    return r;
  } catch (e) {
    if (n > 1) throw e;
    await new Promise(k => setTimeout(k, 500 + n * 1500));
    return scarica(f, n + 1);
  }
};
let inMosse;
const caricaMosse = () =>
  (inMosse ??= scarica('mosse.bin')
    .then(r => r.arrayBuffer())
    .then(b => {
      const [h, o] = testa(b);
      h.d = new Int16Array(b, o);
      h.na = h.ossa.length;
      h.w = h.na * 3 + 3;
      for (const [n, c] of Object.entries(h.clip)) ((c.nome = n), (c.T = (c.n - 1) / c.f));
      MOSSE = h;
    })
    .catch(e => {
      inMosse = null;
      throw e;
    }));
function monta(b) {
  const [h, o] = testa(b),
    n = h.nv,
    dv = new DataView(b, o),
    P = new Float32Array(n * 3),
    N = new Int8Array(n * 4),
    A = new Uint8Array(n * 4),
    T = new Uint16Array(n * 2),
    I = new Uint8Array(n * 4),
    W = new Uint8Array(n * 4),
    s = h.s / 32767;
  for (let i = 0, p = 0; i < n; i++, p += 24) {
    for (let j = 0; j < 3; j++) {
      P[i * 3 + j] = dv.getInt16(p + j * 2, true) * s;
      N[i * 4 + j] = dv.getInt8(p + 8 + j);
    }
    A[i * 4] = dv.getUint8(p + 11); // ombra di contatto
    A[i * 4 + 1] = dv.getUint8(p + 6); // materiale
    A[i * 4 + 2] = dv.getUint8(p + 7); // luce propria
    T[i * 2] = dv.getUint16(p + 12, true);
    T[i * 2 + 1] = dv.getUint16(p + 14, true);
    for (let j = 0; j < 4; j++) {
      I[i * 4 + j] = dv.getUint8(p + 16 + j);
      W[i * 4 + j] = dv.getUint8(p + 20 + j);
    }
  }
  const idx = new Uint16Array(b.slice(o + n * 24, o + n * 24 + h.ni * 2)),
    att = {
      position: new THREE.BufferAttribute(P, 3),
      normal: new THREE.BufferAttribute(N, 4, true),
      dati: new THREE.BufferAttribute(A, 4, true),
      uv: new THREE.BufferAttribute(T, 2, true),
      skinIndex: new THREE.BufferAttribute(I, 4),
      skinWeight: new THREE.BufferAttribute(W, 4, true),
    },
    sfera = new THREE.Sphere(new THREE.Vector3(0, h.alt * 0.55, 0), h.alt * 1.1);
  let k = 0;
  h.geo = h.lod.map(m => {
    const g = new THREE.BufferGeometry();
    for (const a in att) g.setAttribute(a, att[a]);
    g.setIndex(new THREE.BufferAttribute(idx.subarray(k, k + m), 1));
    g.boundingSphere = sfera;
    k += m;
    return g;
  });
  // quanto sporgono il fianco e la schiena, per appoggiarci le armi
  h.ix = Object.fromEntries(h.ossa.map((x, i) => [x, i]));
  const cy = h.pos[h.ix.spine_01][1] + 0.04,
    dy = h.pos[h.ix.spine_03][1] + 0.05;
  h.lati = [0.1, -0.1];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3],
      y = P[i * 3 + 1],
      z = P[i * 3 + 2];
    if (Math.abs(y - cy) < 0.05 && Math.abs(x) < 0.32) h.lati[0] = Math.max(h.lati[0], x);
    if (Math.abs(y - dy) < 0.1 && Math.abs(x) < 0.1 && A[i * 4 + 1] < 50) h.lati[1] = Math.min(h.lati[1], z);
  }
  h.inv = h.pos.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  h.off = h.pos.map((p, i) => (h.par[i] < 0 ? [...p] : p.map((v, j) => v - h.pos[h.par[i]][j])));
  return h;
}
// carica (una volta sola) un personaggio: si puo' chiamare in anticipo
export const carica = n =>
  (archivio[n] ??= (() => {
    const a = { h: null };
    a.p = Promise.all([
      scarica(n + '.bin').then(r => r.arrayBuffer()).then(monta),
      scarica(n + '.webp').then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })),
      caricaMosse(),
    ]).then(
      ([h, im]) => {
        const t = new THREE.Texture(im);
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = false;
        t.anisotropy = 4;
        t.needsUpdate = true;
        h.tex = t;
        a.h = h;
      },
      e => {
        console.warn('modello', n, e);
        delete archivio[n];
      },
    );
    return a;
  })());
// aspetta tutti: serve a non mostrare mai un personaggio che compare in ritardo
export const pronti = L => Promise.all([...new Set(L)].filter(Boolean).map(n => carica(n).p));

PERSONE.pronti = pronti;
// tutto quello che e' stato chiesto finora (con un limite: una rete lenta non blocca il gioco)
PERSONE.attesa = (max = 15000) => Promise.race([Promise.all([...Object.values(archivio), ...Object.values(BESTIE.archivio)].map(a => a.p)), new Promise(r => setTimeout(r, max))]);
// la memoria dei telefoni e' poca: si tengono solo i modelli della zona e gli eroi
PERSONE.sgombera = tieni => {
  for (const [n, a] of Object.entries(archivio))
    if (a.h && !a.h.uso && !tieni.includes(n)) {
      for (const g of [...a.h.geo, ...Object.values(a.h.geoE || {}).flat()]) g.dispose();
      a.h.tex.dispose();
      delete archivio[n];
    }
  BESTIE.sgombera();
};

/* ---------- Materiali ---------- */
// testa senza capelli: i loro vertici spariscono
const RASA = '\n#ifdef CALVO\n{float cm=floor(dati.y*6.375+.5);if(cm>1.5&&cm<2.5)gl_Position=vec4(2.,2.,2.,1.);}\n#endif\n';
export const RUMORE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float v2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
// luce morbida a due toni, bordo d'ombra caldo sulla pelle, riflesso a banda sui capelli, lampi sul metallo
export const LUCE = `
float gT,gS,gM,gL,gC;
void RE_Direct_Toon(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in ToonMaterial material,inout ReflectedLight reflectedLight){
  float d=dot(geometryNormal,directLight.direction);
  float l=mix(smoothstep(-.10,.34,d),smoothstep(-.35,.95,d),.38);l=mix(l,.30+.70*smoothstep(-.6,.55,d),gT*.8);
  float b=exp(-pow((d-.06)/.2,2.));
  vec3 irr=directLight.color*(l+b*(gT*vec3(.20,.035,.015)+(1.-gT)*vec3(.03,.02,.045)));
  reflectedLight.directDiffuse+=irr*BRDF_Lambert(material.diffuseColor);
  vec3 H=normalize(directLight.direction+geometryViewDir);float n=max(dot(geometryNormal,H),0.);
  float s=gM*(smoothstep(.955,.985,n)*.9+pow(n,18.)*.5)+gL*pow(n,26.)*.22+gT*pow(n,14.)*.05+gC*smoothstep(.965,.99,n)*.8;
  reflectedLight.directDiffuse+=directLight.color*l*s*mix(vec3(.32),material.diffuseColor*1.6,gM*.55);
  // capelli: la luce corre in una banda lungo la testa
  vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float th=dot(normalize(up-geometryNormal*dot(up,geometryNormal)*.0),H);float an=sqrt(max(0.,1.-th*th));
  reflectedLight.directDiffuse+=directLight.color*l*gS*(pow(an,42.)*.16+pow(an,9.)*.05)*(material.diffuseColor*2.4+.05);
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in ToonMaterial material,inout ReflectedLight reflectedLight){
  reflectedLight.indirectDiffuse+=irradiance*BRDF_Lambert(material.diffuseColor)*mix(vec3(1.),vec3(1.30,1.10,1.02),gT);
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;
function pelle(map, squame, calvo) {
  const m = new THREE.MeshToonMaterial({ map });
  m.defines = { ...(squame && { SQUAME: 1 }), ...(calvo && { CALVO: 1 }) };
  m.userData.u = { uFlash: { value: 0 }, uDis: { value: 0 }, uVelo: { value: new THREE.Vector4(0, 0, 0, 0) }, uT1: { value: new THREE.Vector4(0, 0, 0, 0) }, uT2: { value: new THREE.Vector4(0, 0, 0, 0) }, uT3: { value: new THREE.Vector4(1, 1, 1, 0) }, uT4: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uRim: U.rim, uTile });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 dati;varying vec4 vD;varying vec3 vW;\n#ifdef SQUAME\nvarying vec3 vR,vRN;\n#endif')
      .replace('#include <project_vertex>', `vD=dati;vW=(modelMatrix*vec4(transformed,1.)).xyz;\n#ifdef SQUAME\nvR=position;vRN=normal;\n#endif\n#include <project_vertex>\n${RASA}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vD;varying vec3 vW;uniform float uFlash,uDis;uniform vec3 uRim;uniform vec4 uVelo,uT1,uT2,uT3,uT4;\n#ifdef SQUAME\nvarying vec3 vR,vRN;uniform highp sampler2DArray uTile;\n#endif\n${RUMORE}`)
      .replace('#include <lights_toon_pars_fragment>', `varying vec3 vViewPosition;\nstruct ToonMaterial{vec3 diffuseColor;};\n${LUCE}`)
      .replace(
        '#include <color_fragment>',
        `float mt=floor(vD.y*6.375+.5);gT=step(.5,mt)*step(mt,1.5);gS=step(1.5,mt)*step(mt,2.5);gL=step(2.5,mt)*step(mt,3.5);gM=step(3.5,mt)*step(mt,4.5);gC=step(4.5,mt)*step(mt,5.5);float gV=step(5.5,mt);diffuseColor.rgb=mix(diffuseColor.rgb,uT1.rgb*min(dot(diffuseColor.rgb,vec3(.3,.55,.15))*uT1.a,2.4),gV*step(.001,uT1.a));diffuseColor.rgb=mix(diffuseColor.rgb,uT2.rgb*min(dot(diffuseColor.rgb,vec3(.3,.55,.15))*uT2.a,2.6),gS*step(.001,uT2.a));
        diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*uT3.rgb,vec3(1.)),gT*uT3.a);
        {float mx=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),mn=min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);diffuseColor.rgb=mix(diffuseColor.rgb,uT4.rgb*(mx*1.9+.03),gC*uT4.a*smoothstep(.22,.42,(mx-mn)/(mx+.01)));}
        #ifdef SQUAME
        {vec3 w=pow(abs(normalize(vRN)),vec3(5.));w/=w.x+w.y+w.z;vec3 q=vR*3.4;vec4 t=texture(uTile,vec3(q.zy*vec2(1.,-1.),14.))*w.x+texture(uTile,vec3(q.xz,14.))*w.y+texture(uTile,vec3(q.xy*vec2(1.,-1.),14.))*w.z;diffuseColor.rgb*=mix(vec3(1.),t.rgb*2.,gT*.8);gL=max(gL,gT*.8);}
        #endif
        vec3 orlo=vec3(0.);if(uDis>0.){float dn=v2(vW.xy*7.+vW.z*5.)*.6+v2(vW.xy*19.)*.4;if(dn<uDis*1.02)discard;orlo=smoothstep(.1,.0,dn-uDis*1.02)*vec3(.6,.25,1.3);}
        float ao=vD.x;vec3 base=diffuseColor.rgb;diffuseColor.rgb*=mix(mix(vec3(.42,.36,.46),vec3(.80,.52,.45),gT),vec3(1.),smoothstep(.1,.95,ao));
        diffuseColor.rgb=mix(diffuseColor.rgb,uVelo.rgb*(.35+dot(base,vec3(.4))),uVelo.a);`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=base*vD.z*2.1+orlo;')
      .replace(
        '#include <opaque_fragment>',
        `{vec3 vv=normalize(vViewPosition);float f=1.-clamp(dot(normal,vv),0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        float r=smoothstep(.55,.95,f)*(.35+.65*smoothstep(-.35,.6,dot(normal,up)));outgoingLight+=uRim*r*(.10+.55*diffuseColor.rgb)*(1.-gC);
        outgoingLight=mix(outgoingLight,vec3(2.2,1.7,1.4),uFlash);}\n#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'persona' + (squame ? 's' : '') + (calvo ? 'c' : '');
  return m;
}
// contorno sottile, del colore del pezzo che contorna: niente inchiostro nero
function contorno(map, calvo) {
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide });
  if (calvo) m.defines = { CALVO: 1 };
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 dati;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{float mt=floor(dati.y*6.375+.5);float w=mt>1.5&&mt<2.5?.55:mt>4.5&&mt<5.5?0.:mt>.5&&mt<1.5?.75:1.;mvPosition.xyz+=normalize(transformedNormal)*w*clamp(-mvPosition.z*.0011,.0016,.011);gl_Position=projectionMatrix*mvPosition;}' + RASA);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=diffuseColor.rgb*diffuseColor.rgb*.34+diffuseColor.rgb*.05;');
  };
  m.customProgramCacheKey = () => 'personaC' + (calvo ? 'c' : '');
  return m;
}

/* ---------- Armi ---------- */
const PELLE = '#dfb091',
  DUE = ['martello', 'alabarda', 'lancia', 'bastone', 'falce', 'ascia', 'spadone', 'pastorale', 'verga', 'clessidra', 'asta', 'antico'];
// come si muove chi la impugna
const FAMIGLIA = {
  katana: 'lama', spada: 'lama', sciabola: 'lama', stocco: 'lama', spadone: 'lama', ascia: 'pesante', martello: 'pesante', alabarda: 'pesante', falce: 'pesante', mazza: 'uno', pugnale: 'uno', falcetto: 'uno', inglese: 'uno', bacchetta: 'uno',
  asta: 'asta', lancia: 'asta', bastone: 'asta', antico: 'asta', verga: 'asta', pastorale: 'asta', clessidra: 'asta',
};
const ATTACCHI = { lama: ['a0', 'a1', 'a2'], pesante: ['fendente', 'mazza', 'mazza'], uno: ['u0', 'fendente', 'mazza'], asta: ['asta', 'affondo', 'fendente'], arco: ['arco', 'arco', 'arco'], mani: ['pugno', 'pugno1', 'raffica'] };
const GUARDIA = { lama: 'attesa', pesante: 'attesaA', uno: 'attesaU', asta: 'attesaA', arco: 'attesaU', mani: 'attesaM' };

/* ---------- Conti in terna ---------- */
const q0 = new THREE.Quaternion(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  q3 = new THREE.Quaternion(),
  e0 = new THREE.Euler(),
  v0 = new THREE.Vector3(),
  v1 = new THREE.Vector3(),
  v2 = new THREE.Vector3(),
  v3 = new THREE.Vector3(),
  v4 = new THREE.Vector3(),
  m0 = new THREE.Matrix4(),
  m1 = new THREE.Matrix4();
const eul = (x, y, z, q) => q.setFromEuler(e0.set(x, y, z, 'XYZ'));

// un finto Rig: riceve le pose scritte a mano (js/models.js) e le passa allo scheletro nuovo
class Ombra {
  constructor(p) {
    this.o = p.o;
    this.T = Array.from({ length: 17 }, () => [0, 0, 0]);
    this.inner = { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0, set(x, y, z) { ((this.x = x), (this.y = y), (this.z = z)); } } };
    this.b = [0, { position: { y: 0 }, userData: { p: { y: 0 } } }];
    this.group = { scale: { x: 1 } };
    this.ph = 0;
    this.lift = 0;
  }
  set(i, x = 0, y = 0, z = 0) {
    const t = this.T[i];
    ((t[0] = x), (t[1] = y), (t[2] = z));
  }
  apply(k) {
    this.K = k;
  }
}

export class Persona {
  constructor(o) {
    this.o = o;
    this.kind = 'human';
    this.group = new THREE.Group();
    this.inner = new THREE.Group();
    this.group.add(this.inner);
    this.group.scale.setScalar(o.scale || 1);
    if (o.eroe && o.bulk) this.inner.scale.set(1 + (o.bulk - 1) * 0.55, 1, 1 + (o.bulk - 1) * 0.55);
    this.t = Math.random() * 9;
    this.ph = Math.random() * TAU;
    this.fase = Math.random();
    this.lift = 0;
    this.b = Array.from({ length: 17 }, () => new THREE.Object3D());
    this.inner.add(...this.b);
    this.b[12].position.set(-0.25, 0.86, 0.02);
    this.mat = pelle(null, o.scaly, o.scaly || (o.eroe && o.hs === 'calvo'));
    this.bordo = contorno(null, o.scaly || (o.eroe && o.hs === 'calvo'));
    this.fam = o.off === 'arco' ? 'arco' : o.weapon ? FAMIGLIA[o.weapon] || 'uno' : 'mani';
    this.battito = 1 + Math.random() * 3;
    this.umore = o.umore ?? 0.6;
    this.st0 = '';
    const a = carica(o.mod);
    if (a.h && MOSSE) this.vesti(a.h);
    else a.p.then(() => a.h && !this.via && this.vesti(a.h));
  }
  vesti(h) {
    this.h = h;
    this.o.h = (h.alt / 1.76) * (this.o.scala || 1); // statura vera: serve a telecamera, etichette e colpi
    h.uso = (h.uso || 0) + 1;
    const n = (this.n = h.ossa.length);
    const nate = [];
    this.ossa = h.ossa.map((nome, i) => {
      const b = new THREE.Bone();
      b.position.fromArray(h.off[i]);
      if (h.par[i] >= 0) nate[h.par[i]].add(b);
      nate[i] = b;
      return b;
    });
    this.geo = this.o.elf && this.o.eroe ? orecchieA(h, this.o.elf) : h.geo;
    this.sk = new THREE.Skeleton(this.ossa, h.inv);
    this.mat.map = this.bordo.map = h.tex;
    this.tingi(h);
    const lod = this.passoLod();
    this.mesh = new THREE.SkinnedMesh(this.geo[lod], this.mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.ink = new THREE.SkinnedMesh(this.geo[Math.min(2, lod + 1)], this.bordo);
    for (const m of [this.mesh, this.ink]) {
      m.boundingSphere = h.geo[0].boundingSphere;
      m.bind(this.sk, new THREE.Matrix4());
    }
    this.ink.visible = !PERSONE.bassa;
    this.inner.add(this.ossa[0], this.mesh, this.ink);
    // posa: quaternioni locali del corpo, mondo (nello spazio del modello) di tutte le ossa
    const na = MOSSE.na;
    this.q = new Float32Array(na * 4);
    this.qa = new Float32Array(na * 4);
    this.qb = new Float32Array(na * 4);
    this.qd = new Float32Array(na * 4);
    for (const a of [this.q, this.qa, this.qb, this.qd]) for (let i = 0; i < na; i++) a[i * 4 + 3] = 1;
    this.p = [0, 0, 0];
    this.pa = [0, 0, 0];
    this.pd = [0, 0, 0];
    this.mia = MOSSE.ossa.map(x => h.ix[x]);
    this.W = Array.from({ length: n }, () => new THREE.Quaternion());
    this.X = Array.from({ length: n }, () => new THREE.Vector3());
    const I = h.ix;
    this.gamba = (h.pos[I.pelvis][1] - h.pos[I.foot_l][1]) / MOSSE.bacino;
    // dalla posa di riposo (braccia aperte) alle braccia lungo i fianchi, per le pose scritte a mano
    this.giu = {};
    for (const s of 'lr')
      for (const [a, b, c] of [['upperarm', 'lowerarm', 0.13], ['lowerarm', 'hand', 0.06]]) {
        v0.fromArray(h.pos[I[`${b}_${s}`]]).sub(v1.fromArray(h.pos[I[`${a}_${s}`]])).normalize();
        this.giu[`${a}_${s}`] = new THREE.Quaternion().setFromUnitVectors(v0.clone(), v1.set(0, -1, 0));
        void c;
      }
    this.ombra = new Ombra(this);
    // catene di stoffa e capelli
    this.cat = h.cat.map(c => ({ ...c, P: c.o.concat(0).map(() => new THREE.Vector3()), V: c.o.concat(0).map(() => new THREE.Vector3()), L: c.o.map((x, i) => (i + 1 < c.o.length ? Math.hypot(...h.off[c.o[i + 1]]) : Math.hypot(...c.fine))), D: c.o.map((x, i) => new THREE.Vector3(...(i + 1 < c.o.length ? h.off[c.o[i + 1]] : c.fine)).normalize()) }));
    this.nuova = 1;
    this.arma();
    for (const f of this.dopo || []) f(this);
    this.dopo = null;
    this.mat.needsUpdate = this.bordo.needsUpdate = true;
  }
  // quanti triangoli: secondo la qualita', la distanza e quanto e' gia' leggero il modello
  passoLod(d = 0) {
    const eroe = this.h.lod[0] > 60000 ? 0 : 1;
    return clamp((PERSONE.bassa || 0) - eroe + (d > 13) + (d > 26) + (this.o.lod || 0), 0, 2);
  }
  lontano(dt) {
    if ((this.tl = (this.tl || 0) - dt) > 0 || !PERSONE.cam) return;
    this.tl = 0.4 + Math.random() * 0.2;
    this.dist = PERSONE.cam.position.distanceTo(this.group.getWorldPosition(v0));
    const l = this.passoLod(this.dist),
      g = this.geo[l];
    if (this.mesh.geometry === g) return;
    this.mesh.geometry = g;
    this.ink.geometry = this.geo[Math.min(2, l + 1)];
  }
  // stesso taglio, altri colori: la stoffa principale e i capelli si ritingono al volo
  tingi(h) {
    const u = this.mat.userData.u;
    if (this.o.vernice) {
      const c = new THREE.Color(this.o.vernice);
      u.uVelo.value.set(c.r, c.g, c.b, 0.7);
    }
    if (!h.tinta) return;
    for (const [k, nuovo, base] of [['uT1', this.o.coat, h.tinta[0]], ['uT2', this.o.hair, h.tinta[1]]]) {
      if (!nuovo || !base || nuovo === base) continue;
      const a = new THREE.Color(nuovo),
        b = new THREE.Color(base);
      u[k].value.set(a.r, a.g, a.b, 1 / Math.max(0.006, b.r * 0.3 + b.g * 0.55 + b.b * 0.15));
    }
    if (this.o.skin && this.o.eroe) {
      const a = new THREE.Color(this.o.skin),
        b = new THREE.Color(PELLE);
      u.uT3.value.set(a.r / b.r, a.g / b.g, a.b / b.b, 1);
    }
    if (this.o.eyes) {
      const a = new THREE.Color(this.o.eyes);
      u.uT4.value.set(a.r, a.g, a.b, 1);
    }
  }
  // l'arma in mano: segue la presa del pugno
  arma() {
    const o = this.o,
      I = this.h.ix;
    this.armi = [];
    const metti = (nome, s, scudo) => {
      const k = new Kit(),
        pr = this.h.presa[s];
      if (scudo)
        k.cyl(0.3, 0.3, 0.04, 0, 0, 0, { c: o.sc || '#8e1b24', rx: 1.57, mid: 1, s: 6 }).cyl(0.25, 0.25, 0.05, 0, 0, 0.004, { c: o.metal || '#9aa4b0', rx: 1.57, mid: 1, s: 6 }).sph(0.08, 0, 0, 0.03, { c: o.trim, kz: 0.5 });
      else {
        k.spenta = 1;
        weapon(k, nome, o.wc, o.wg);
      }
      const m = k.mesh();
      const nodo = new THREE.Group(),
        lama = nome === 'luce' ? lamaLuce(o.wg) : null;
      nodo.add(m);
      if (lama) nodo.add(lama);
      nodo.position.fromArray(pr.p);
      nodo.quaternion.setFromRotationMatrix(m0.set(pr.m[0], pr.m[3], pr.m[6], 0, pr.m[1], pr.m[4], pr.m[7], 0, pr.m[2], pr.m[5], pr.m[8], 0, 0, 0, 0, 1));
      this.ossa[I['hand_' + s]].add(nodo);
      this.armi.push({ nodo, m, lama, s, nome, scudo, mano: this.ossa[I['hand_' + s]], p0: nodo.position.clone(), q0: nodo.quaternion.clone() });
    };
    if (o.weapon) metti(o.fin || o.weapon, 'r');
    if (o.off) metti(o.fin || o.off, 'l', o.off === 'scudo');
    this.pronta = 1;
    this.armata = 3;
    this.corredo();
  }
  // tutto quello che non e' cucito addosso: calice, mazzo di fiori, lanterna, bracciali, ali, un bimbo in braccio
  corredo() {
    const { o, h, ossa: O } = this,
      I = h.ix;
    this.acc = [];
    const appendi = (b, f, p, extra) => {
      const k = new Kit();
      f(k);
      const m = k.mesh(),
        nodo = new THREE.Group();
      nodo.add(m);
      nodo.position.fromArray(p);
      O[I[b]].add(nodo);
      const a = { nodo, m, ...extra };
      this.acc.push(a);
      return a;
    };
    const inMano = (s, f, extra) => appendi('hand_' + s, f, h.presa[s].p, { s, su: 1, mano: O[I['hand_' + s]], ...extra });
    if (o.calice)
      inMano('r', k => {
        k.cyl(0.03, 0.03, 0.006, 0, -0.075, 0, { c: '#f4f8fa', s: 14 }).cyl(0.0045, 0.0045, 0.085, 0, -0.075, 0, { c: '#f4f8fa', s: 6 });
        k.sph(0.031, 0, 0.045, 0, { c: '#f7d878', e: 0.45, ky: 1.15, s: 14 }).cyl(0.033, 0.031, 0.05, 0, 0.045, 0, { c: '#f4f8fa', s: 16, open: 1 });
      }, { punto: [-0.2, -0.1, 0.27] });
    if (o.lanterna)
      inMano('l', k => {
        k.tor(0.03, 0.004, 0, -0.03, 0, { c: '#2a2420', s: 14 }).cyl(0.012, 0.07, 0.05, 0, -0.1, 0, { c: '#2a2420', s: 8 }).cyl(0.052, 0.052, 0.13, 0, -0.23, 0, { c: '#ffd07a', e: 2.2, s: 8 }).cyl(0.066, 0.066, 0.02, 0, -0.25, 0, { c: '#2a2420', s: 8 });
        for (let i = 0; i < 4; i++) k.cyl(0.005, 0.005, 0.15, S(i * 1.57) * 0.058, -0.24, Math.cos(i * 1.57) * 0.058, { c: '#2a2420', s: 5 });
      });
    if (o.horns) appendi('head', k => corna(k, h, o.horns), [0, 0, 0]);
    if (o.scaly) appendi('head', k => testaDrago(k, h, o.scaly), [0, 0, 0]);
    if (o.barbona) appendi('head', k => barba(k, h, o.barbona), [0, 0, 0]);
    if (o.rings) for (let i = 0; i < 3; i++) appendi('spine_02', k => k.tor(0.7 + i * 0.12, 0.012, 0, 0, 0, { c: o.trim || '#d9a83c', e: 1.1, s: 60 }).tor(0.7 + i * 0.12, 0.02, 0, 0, 0, { c: '#fff0c0', e: 1.6, s: 10, arc: 0.5 }), [0, 0.05, 0], { gira: [0.5 + i * 0.35, 0.8 - i * 0.5, 0.3 * i], giro: i * 1.1 });
    for (const a of this.acc) if (a.giro) a.nodo.rotation.set(a.giro, a.giro * 0.7, 0);
    if (o.ali && !o.golem) this.mettiAli(o.ali);
  }
  // ali di vetro: due vele per lato, con le nervature che brillano
  mettiAli(c) {
    const g = (o => {
      const x = o.getContext('2d'),
        k = new THREE.Color(c),
        rgb = (a, l = 0) => `rgba(${[k.r, k.g, k.b].map(v => Math.round(255 * Math.min(1, Math.sqrt(v) * (1 - l) + l))).join()},${a})`;
      o.width = o.height = 256;
      const ala = () => {
        x.beginPath();
        x.moveTo(4, 150);
        x.bezierCurveTo(40, 40, 150, -6, 246, 18);
        x.bezierCurveTo(262, 60, 214, 128, 150, 138);
        x.bezierCurveTo(196, 160, 190, 226, 138, 250);
        x.bezierCurveTo(96, 244, 40, 200, 4, 150);
      };
      ala();
      const s = x.createRadialGradient(4, 150, 10, 60, 130, 230);
      s.addColorStop(0, rgb(0.55, 0.5));
      s.addColorStop(0.45, rgb(0.3, 0.1));
      s.addColorStop(1, rgb(0.62, 0));
      x.fillStyle = s;
      x.fill();
      x.save();
      x.clip();
      x.lineCap = 'round';
      for (const [a, b, p, q] of [[246, 18, 90, 60], [232, 70, 100, 90], [200, 112, 100, 118], [160, 136, 90, 138], [184, 176, 100, 160], [170, 222, 90, 180], [138, 250, 60, 190]]) {
        x.strokeStyle = rgb(0.95, 0.65);
        x.lineWidth = 2.2;
        x.beginPath();
        x.moveTo(4, 150);
        x.quadraticCurveTo(p, q, a, b);
        x.stroke();
      }
      x.restore();
      ala();
      x.strokeStyle = rgb(1, 0.8);
      x.lineWidth = 4;
      x.stroke();
      const t = new THREE.CanvasTexture(o);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })(document.createElement('canvas'));
    this.ali = [];
    this.extra = [];
    for (const s of [-1, 1]) {
      const q = new THREE.PlaneGeometry(0.62, 0.62, 6, 1);
      q.translate(0.31, 0.06, 0);
      for (let i = 0; i < q.attributes.position.count; i++) q.attributes.position.setZ(i, -0.35 * q.attributes.position.getX(i) ** 2);
      const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: g, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(1.25, 1.25, 1.25) }));
      m.scale.x = s;
      m.position.set(s * 0.03, 0.03, this.h.lati[1] - this.h.pos[this.h.ix.spine_03][2] + 0.01);
      this.ossa[this.h.ix.spine_03].add(m);
      this.ali.push(m);
      this.extra.push(m);
    }
  }
  // dopo la posa: mani che reggono, oggetti sempre dritti, ali che respirano
  reggi(s, dt) {
    const { W, X, h } = this,
      I = h.ix,
      st = s.st || 'idle',
      calma = !this.sciolto && ['idle', 'hold', 'walk', 'passo'].includes(st);
    for (const a of this.acc || []) {
      if (a.gira) {
        a.nodo.rotation.x += a.gira[0] * dt;
        a.nodo.rotation.y += a.gira[1] * dt;
        a.nodo.rotation.z += a.gira[2] * dt;
        continue;
      }
      if (!a.su) continue;
      if (a.punto && calma) {
        const p = v3.fromArray(a.punto).applyQuaternion(W[I.spine_03]).add(X[I.spine_03]);
        this.tendi(a.s, p.clone());
        if (a.due) this.tendi('l', p.add(v4.set(0.09, -0.03, 0.01)).clone());
      }
      a.nodo.quaternion.copy(W[I['hand_' + a.s]]).invert();
      if (this.inner.rotation.x) continue;
      if (st === 'brinda' || a.punto) a.nodo.quaternion.multiply(q0.setFromAxisAngle(v0.set(0, 0, 1), S(this.t * 1.3) * 0.05));
    }
    if (this.ali) {
      const f = st === 'cast' || st === 'atk' || st === 'spin' ? 16 : 2.4;
      this.battiti = (this.battiti || 0) + dt * f;
      for (const m of this.ali) m.rotation.y = (m.scale.x > 0 ? 1 : -1) * (0.62 + 0.3 * S(this.battiti));
    }
  }
  // porta il polso in un punto (spazio del modello), piegando il gomito
  tendi(s, meta) {
    const { ossa: O, W, X, h } = this,
      I = h.ix,
      u = I['upperarm_' + s],
      f = I['lowerarm_' + s],
      m = I['hand_' + s],
      L1 = X[u].distanceTo(X[f]),
      L2 = X[f].distanceTo(X[m]);
    v2.copy(meta).sub(X[u]);
    const D = Math.min(v2.length(), (L1 + L2) * 0.99);
    v2.setLength(D);
    // il gomito sta in basso e un poco in fuori
    const piano = v4.set(s === 'l' ? 0.45 : -0.45, -1, -0.35).applyQuaternion(W[I.spine_03]);
    piano.addScaledVector(v2, -piano.dot(v2) / (D * D)).normalize();
    const x = (L1 * L1 + D * D - L2 * L2) / (2 * D),
      gom = v2.clone().multiplyScalar(x / D).addScaledVector(piano, Math.sqrt(Math.max(0, L1 * L1 - x * x))).add(X[u]);
    const ruota = (i, da, a_) => {
      W[i].premultiply(q0.setFromUnitVectors(da.normalize(), a_.normalize()));
      O[i].quaternion.copy(W[h.par[i]]).invert().multiply(W[i]);
    };
    ruota(u, X[f].clone().sub(X[u]), gom.clone().sub(X[u]));
    W[f].multiplyQuaternions(W[u], O[f].quaternion);
    ruota(f, new THREE.Vector3().fromArray(h.off[m]).applyQuaternion(W[f]), v2.add(X[u]).clone().sub(gom));
    for (const n of ['index', 'dita']) {
      O[I[`${n}_a_${s}`]].quaternion.copy(this.pugno(s, 0.9));
      O[I[`${n}_b_${s}`]].quaternion.copy(this.pugno(s, 1.1));
    }
    this.giro(u, this.n);
  }
  // chi non combatte porta l'arma sulla schiena (la katana al fianco)
  riponi(s, dt) {
    if (!this.armi.length || this.o.inMano) return;
    const uso = s.guardia || ['atk', 'cast', 'wind', 'block', 'spin'].includes(s.st);
    this.armata = uso ? 2.2 : (this.armata || 0) - (s.st === 'die' ? 0 : dt);
    const su = this.armata > 0 || s.st === 'die' ? 1 : 0;
    // la lama di luce esce dall'elsa solo quando si combatte
    for (const a of this.armi)
      if (a.lama) {
        const v = su && s.st !== 'die' ? 1 : 0;
        if (v && !a.q) PERSONE.suona?.('accendi', this);
        a.q = clamp((a.q || 0) + (v ? 1 : -1) * dt * 3.6 || 0);
        a.lama.accesa(a.q ** 0.7, this.t);
      }
    if (su === this.pronta) return;
    this.pronta = su;
    const I = this.h.ix,
      h = this.h;
    for (const a of this.armi) {
      if (su) {
        a.mano.add(a.nodo);
        a.nodo.position.copy(a.p0);
        a.nodo.quaternion.copy(a.q0);
        continue;
      }
      const fianco = a.nome === 'katana' || a.nome === 'luce' || a.nome === 'spada' || a.nome === 'pugnale' || a.nome === 'sciabola',
        b = fianco ? I.pelvis : I.spine_03,
        o = h.pos[b];
      this.ossa[b].add(a.nodo);
      if (fianco) {
        // il manico spunta davanti, la lama va indietro
        a.nodo.position.set(h.lati[0] + 0.035 - o[0], h.pos[I.spine_01][1] + 0.02 - o[1], 0.1);
        a.nodo.quaternion.setFromEuler(e0.set(-2.05, 0, 0.12, 'YXZ'));
      } else {
        const lunga = DUE.includes(this.o.weapon) || this.o.off === 'arco',
          alto = this.o.off === 'arco' ? 0.02 : lunga ? -0.12 : -0.16;
        a.nodo.position.set(this.o.off === 'arco' ? 0.02 : -0.02, alto, h.lati[1] - (a.scudo ? 0.05 : 0.045) - o[2]);
        a.nodo.quaternion.setFromEuler(e0.set(0.06, 0, a.scudo ? 0 : -0.5, 'YXZ'));
      }
    }
  }
  flash(v) {
    this.mat.userData.u.uFlash.value = v;
  }
  dissolve(v) {
    this.mat.userData.u.uDis.value = v;
    if (this.ink) this.ink.visible = v < 0.02 && !PERSONE.bassa;
    for (const a of [...(this.armi || []), ...(this.acc || [])]) a.nodo.visible = v < 0.4;
  }
  dispose() {
    if (this.h && !this.via) this.h.uso--;
    this.via = 1;
    for (const m of this.extra || []) (m.geometry.dispose(), m.material.dispose?.());
    this.mat.dispose();
    this.bordo.dispose();
    this.sk?.dispose();
    for (const a of this.armi || []) (a.m.geometry.dispose(), a.lama?.butta());
    for (const a of this.acc || []) a.m.geometry.dispose();
  }
  hand(out) {
    if (this.armi?.[0]) return this.armi[0].nodo.getWorldPosition(out);
    return (this.h ? this.ossa[this.h.ix.hand_r] : this.b[12]).getWorldPosition(out);
  }

  /* ---------- Che cosa fare ---------- */
  // [mossa, tempo 0..1 (null: scorre da sola), dissolvenza, velocita']
  scegli(s) {
    const { st = 'idle', k = 0, sp = 0, v = 0 } = s,
      f = this.fam,
      fem = this.o.fem;
    switch (st) {
      case 'atk': {
        const n = this.o.atk?.[v] || ATTACCHI[f][v % 3],
          c = MOSSE.clip[n].c ?? 0.4,
          i = 0.42;
        return [n, k < i ? (k / i) * c : c + ((k - i) / (1 - i)) * (1 - c) * 0.85, 0.09];
      }
      case 'cast':
        return f === 'mani' ? ['lancio', clamp(k * 1.1), 0.12] : k < 0.35 ? ['incanto', null, 0.14] : ['lancio', (k - 0.35) / 0.65, 0.1];
      case 'wind':
        return ['potere', null, 0.18];
      case 'block':
        return [f === 'mani' ? 'difesa' : 'para', f === 'mani' ? null : 0.45 + 0.05 * S(this.t * 3), 0.1];
      case 'hit':
        return [v & 1 ? 'colpito1' : 'colpito', k, 0.05];
      case 'stun':
        return ['stordito', null, 0.2];
      case 'die':
        return [fem ? 'morto1' : 'morto', clamp(k * 1.25), 0.1];
      case 'kneel':
        return ['ginocchio', damp1(this, 0.62), 0.25];
      case 'dash':
        return ['sprint', null, 0.08, 1.5];
      case 'ride':
        return ['sella', null, 0.2];
      case 'sit':
        return [s.talk ? 'siedeP' : 'siede', null, 0.25];
      case 'cheer':
        return ['esulta', null, 0.2];
      case 'dance':
        return [['balla1', 'balla2', 'balla'][Math.floor(this.fase * 3)], null, 0.3];
      case 'play':
        return ['chitarra', null, 0.3];
      case 'canta':
        return ['canta', null, 0.3];
      case 'idle':
        if (sp > 0.12) return ['passo', null, 0.16];
        if (s.talk) return ['parla', null, 0.3];
        if (s.guardia) return [this.o.fiacco ? 'fiacco' : GUARDIA[f], null, 0.25];
        return [fem ? 'idleF' : 'idle', null, 0.3];
    }
    return MOSSE.clip[st] ? [st, MOSSE.clip[st].l ? null : k, 0.2] : null;
  }
  // legge una mossa al tempo u (in cicli) e la mette in q, p
  leggi(nome, u, Q, P) {
    const M = MOSSE,
      c = M.clip[nome],
      D = M.d,
      w = M.w,
      x = clamp(c.l ? u - Math.floor(u) : u) * (c.n - 1),
      i = Math.min(c.n - 2, Math.floor(x)),
      f = x - i;
    let a = (c.o + i) * w,
      b = a + w;
    for (let j = 0, o = 0; j < M.na; j++, o += 4, a += 3, b += 3) {
      const ax = D[a] / 32767, ay = D[a + 1] / 32767, az = D[a + 2] / 32767, aw = Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay - az * az));
      let bx = D[b] / 32767, by = D[b + 1] / 32767, bz = D[b + 2] / 32767, bw = Math.sqrt(Math.max(0, 1 - bx * bx - by * by - bz * bz));
      const g = ax * bx + ay * by + az * bz + aw * bw < 0 ? -f : f,
        e = 1 - f;
      bx = ax * e + bx * g;
      by = ay * e + by * g;
      bz = az * e + bz * g;
      bw = aw * e + bw * g;
      const l = 1 / Math.hypot(bx, by, bz, bw);
      Q[o] = bx * l;
      Q[o + 1] = by * l;
      Q[o + 2] = bz * l;
      Q[o + 3] = bw * l;
    }
    for (let j = 0; j < 3; j++) P[j] = ((D[a + j] * (1 - f) + D[b + j] * f) / 8192) * this.gamba;
  }
  // le pose scritte a mano, tradotte
  traduci(s) {
    const g = this.ombra,
      Q = this.q,
      ix = (this.ixm ??= Object.fromEntries(MOSSE.ossa.map((x, i) => [x, i]))),
      met = (n, q) => q.toArray(Q, ix[n] * 4);
    g.o = this.o;
    g.t = this.t;
    ANIM.human(g, s);
    for (let i = 0; i < MOSSE.na; i++) Q.set([0, 0, 0, 1], i * 4);
    const T = g.T,
      R = (i, q, f = 1) => eul(T[i][0] * f, T[i][1] * f, T[i][2] * f, q);
    met('pelvis', R(1, q0));
    for (const n of ['spine_01', 'spine_02', 'spine_03']) met(n, R(2, q0, 1 / 3));
    met('neck_01', R(3, q0, 0.4));
    met('head', R(3, q0, 0.6));
    for (const [s_, u, f, k] of [['l', 4, 5, 1], ['r', 6, 7, -1]]) {
      const a = this.giu['upperarm_' + s_],
        b = this.giu['lowerarm_' + s_];
      met('upperarm_' + s_, R(u, q0).multiply(a));
      met('lowerarm_' + s_, q1.copy(a).invert().multiply(R(f, q0)).multiply(b));
      void k;
      met(`index_a_${s_}`, eul(0, 0, 0, q0));
    }
    for (const [s_, u, f] of [['l', 8, 9], ['r', 10, 11]]) {
      met('thigh_' + s_, R(u, q0));
      met('calf_' + s_, R(f, q0));
      const piega = T[u][0] + T[f][0];
      met('foot_' + s_, eul(-clamp(piega, -0.9, 0.9), 0, 0, q0));
    }
    this.p[0] = this.p[2] = 0;
    this.p[1] = g.b[1].position.y * this.gamba;
  }

  /* ---------- Ogni fotogramma ---------- */
  anim(s) {
    let dt = s.dt;
    this.t += dt;
    this.s = s;
    if (!this.h) return;
    this.lontano(dt);
    // chi e' lontano si muove a scatti piu' radi: non si nota e il telefono ringrazia
    if (this.dist > 24 && dt < 0.1) {
      if ((this.salta = !this.salta)) return void (this.resto = (this.resto || 0) + dt);
    }
    dt += this.resto || 0;
    this.resto = 0;
    const M = MOSSE,
      Q = this.q,
      na = M.na,
      sp = s.sp || 0;
    let sc = s.st === 'spin' || s.st === 'roll' ? null : this.scegli(s);
    const nome = sc ? sc[0] : 'mano_' + s.st;
    if (nome !== this.nome) {
      // si riparte da dove si era: la posa vecchia sfuma nella nuova
      this.da = this.nome;
      this.nome = nome;
      this.qa.set(this.qd);
      this.pa = [...this.pd];
      this.fd = 0;
      this.fT = this.da ? sc?.[2] ?? 0.12 : 0;
      this.u = M.clip[nome]?.l ? this.fase : 0;
    }
    this.fd += dt;
    let terra = 1;
    if (!sc) {
      this.traduci(s);
      terra = 0;
    } else if (nome === 'passo') {
      const fem = this.o.fem,
        a = fem ? 'walkF' : this.o.passo || 'walk',
        b = fem ? 'runF' : this.fam === 'asta' && s.guardia ? 'runA' : 'jog',
        w = smooth(1.9, 3.6, sp),
        A = M.clip[a],
        B = M.clip[b],
        g = this.gamba * this.group.scale.x;
      this.ph = (this.ph + dt * ((sp / (A.v * g * A.T)) * (1 - w) + (sp / (B.v * g * B.T)) * w)) % 1;
      this.leggi(a, this.ph, Q, this.p);
      if (w > 0.001) {
        const p = [...this.p];
        this.leggi(b, this.ph, this.qb, this.p);
        mescola(Q, this.qb, w, Q);
        for (let i = 0; i < 3; i++) this.p[i] = p[i] * (1 - w) + this.p[i] * w;
      }
      terra = 0;
    } else {
      const c = M.clip[nome];
      if (sc[1] == null) this.u += (dt / c.T) * (sc[3] || 1);
      this.leggi(nome, sc[1] ?? this.u, Q, this.p);
      if (nome === 'leva' || nome === 'vittoria' || nome === 'salto' || nome === 'vola' || nome.startsWith('morto') || nome === 'terra') terra = 0;
    }
    // giravolte e capriole muovono tutto il corpo
    const I = this.inner,
      G = this.ombra.inner;
    if (!sc) {
      I.rotation.set(G.rotation.x, G.rotation.y, 0);
      I.position.set(G.position.x, G.position.y, G.position.z);
    } else I.rotation.x || I.rotation.y || I.position.y || I.position.z ? (I.rotation.set(0, 0, 0), I.position.set(0, 0, 0)) : 0;
    if (this.fd < this.fT) {
      const f = smooth(0, 1, this.fd / this.fT);
      mescola(this.qa, Q, f, Q);
      for (let i = 0; i < 3; i++) this.p[i] = this.pa[i] * (1 - f) + this.p[i] * f;
    }
    this.qd.set(Q);
    for (let i = 0; i < 3; i++) this.pd[i] = this.p[i];
    this.riponi(s, dt);
    this.ritocchi(s);
    this.catenaCorpo(terra);
    if (this.pronta && this.o.weapon && DUE.includes(this.o.weapon) && sc && nome !== 'lancio' && nome !== 'incanto' && nome !== 'parla' && nome !== 'esulta1' && !nome.startsWith('morto') && nome !== 'ginocchio') this.dueMani();
    if (this.acc) this.reggi(s, dt);
    this.viso(s, dt);
    this.molle(dt);
  }
  // dita chiuse sull'arma, sguardo, respiro
  ritocchi(s) {
    const O = this.ossa,
      Q = this.q,
      m = this.mia,
      t = this.t;
    for (let i = 0; i < m.length; i++) O[m[i]].quaternion.fromArray(Q, i * 4);
    const I = this.h.ix;
    const b = O[I.pelvis],
      p0 = this.h.off[I.pelvis];
    b.position.set(p0[0] + this.p[0], p0[1] + this.p[1], p0[2] + this.p[2]);
    if (this.pronta) for (const a of this.armi) {
      const d = a.s === 'r' ? 1 : -1;
      for (const n of ['index', 'dita']) {
        O[I[`${n}_a_${a.s}`]].quaternion.copy(this.pugno(a.s, 1.25));
        O[I[`${n}_b_${a.s}`]].quaternion.copy(this.pugno(a.s, 1.5));
      }
      void d;
    }
    const r = S(t * 1.6) * 0.012;
    q0.setFromAxisAngle(v0.set(1, 0, 0), r);
    O[I.spine_02].quaternion.multiply(q0);
    // curvo: la schiena in avanti, il collo che risale per guardare chi ha davanti
    if (this.o.gobbo) {
      for (const [n, a] of [['spine_02', 0.16], ['spine_03', 0.24], ['neck_01', 0.14], ['head', -0.46]]) O[I[n]].quaternion.multiply(q0.setFromAxisAngle(v0.set(1, 0, 0), a * this.o.gobbo * (s.st === 'sit' && n !== 'head' ? 0.4 : 1)));
    }
    if (this.guarda != null) {
      q0.setFromEuler(e0.set(this.guardaX || 0, this.guarda * 0.6, 0));
      O[I.head].quaternion.premultiply(q0);
    }
  }
  // chiude le dita attorno all'asse che va dal mignolo all'indice
  pugno(s, a) {
    const p = this.h.presa[s];
    return q3.setFromAxisAngle(v4.set(p.m[3], p.m[4], p.m[5]), a * (p.pa > 0 ? -1 : 1));
  }
  // posizioni e rotazioni di tutte le ossa, nello spazio del modello; i piedi restano a terra
  catenaCorpo(terra) {
    const { ossa: O, W, X, h } = this,
      I = h.ix;
    const giro = (da, a) => {
      for (let i = da; i < a; i++) {
        const p = h.par[i];
        if (p < 0) {
          W[i].copy(O[i].quaternion);
          X[i].copy(O[i].position);
        } else {
          W[i].multiplyQuaternions(W[p], O[i].quaternion);
          X[i].copy(O[i].position).applyQuaternion(W[p]).add(X[p]);
        }
      }
    };
    this.giro = giro;
    giro(0, this.n);
    if (terra) {
      const d = i => X[i].y - h.pos[i][1];
      let y = Math.min(d(I.ball_l), d(I.ball_r), d(I.foot_l), d(I.foot_r));
      y = clamp(y, -0.12, 0.12);
      this.suolo = this.suolo == null ? y : y;
      O[I.pelvis].position.y -= y;
      for (let i = 1; i < this.n; i++) X[i].y -= y;
    }
  }
  // la mano sinistra va a cercare il manico dell'arma lunga
  dueMani() {
    const a = this.armi[0],
      { ossa: O, W, X, h } = this,
      I = h.ix,
      u = I.upperarm_l,
      f = I.lowerarm_l,
      m = I.hand_l,
      hr = I.hand_r;
    const asse = v0.set(0, 1, 0).applyQuaternion(a.nodo.quaternion).applyQuaternion(W[hr]),
      base = v1.copy(a.nodo.position).applyQuaternion(W[hr]).add(X[hr]);
    const k = clamp(v2.copy(X[m]).sub(base).dot(asse), -0.62, 0.5);
    const meta = v3.copy(asse).multiplyScalar(Math.abs(k) < 0.14 ? (k < 0 ? -0.14 : 0.14) : k).add(base);
    // il palmo, non il polso, tocca il manico
    v2.fromArray(h.presa.l.p).applyQuaternion(W[m]);
    meta.sub(v2);
    const d = meta.distanceTo(X[m]);
    if (d > 0.42) return;
    const forza = 1 - smooth(0.2, 0.42, d);
    meta.lerp(X[m], 1 - forza);
    const L1 = X[u].distanceTo(X[f]),
      L2 = X[f].distanceTo(X[m]);
    v2.copy(meta).sub(X[u]);
    const D = Math.min(v2.length(), (L1 + L2) * 0.998);
    v2.setLength(D);
    const piano = v4.copy(X[f]).sub(X[u]);
    piano.addScaledVector(v2, -piano.dot(v2) / (D * D)).normalize();
    const x = (L1 * L1 + D * D - L2 * L2) / (2 * D),
      y = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    const gom = v2.clone().multiplyScalar(x / D).addScaledVector(piano, y).add(X[u]);
    const ruota = (i, da, a_) => {
      q0.setFromUnitVectors(da.normalize(), a_.normalize());
      W[i].premultiply(q0);
      O[i].quaternion.copy(W[h.par[i]]).invert().multiply(W[i]);
    };
    const mano = q2.copy(W[m]);
    ruota(u, X[f].clone().sub(X[u]), gom.clone().sub(X[u]));
    W[f].multiplyQuaternions(W[u], O[f].quaternion);
    ruota(f, v0.copy(h.off[m] ? v1.fromArray(h.off[m]) : v1).applyQuaternion(W[f]).clone(), meta.clone().sub(gom));
    O[m].quaternion.copy(W[f]).invert().multiply(mano);
    for (const n of ['index', 'dita']) {
      O[I[n + '_a_l']].quaternion.slerp(this.pugno('l', 1.2), forza);
      O[I[n + '_b_l']].quaternion.slerp(this.pugno('l', 1.4), forza);
    }
    this.giro(I.upperarm_l, this.n);
  }

  /* ---------- Volto ---------- */
  viso(s, dt) {
    const O = this.ossa,
      I = this.h.ix,
      t = this.t,
      st = s.st;
    if (I.lid_l == null) return;
    // battito di ciglia, ogni tanto doppio
    this.battito -= dt;
    if (this.battito < -0.16) this.battito = Math.random() < 0.18 ? 0.09 : 1.6 + Math.random() * 3.4;
    let c = this.battito < 0 ? S((-this.battito / 0.16) * Math.PI) : 0;
    const dolore = st === 'hit' ? 1 - (s.k || 0) * 0.6 : 0,
      giu = st === 'die' || this.o.dorme ? 1 : 0;
    c = Math.max(c, giu, dolore * 0.85, st === 'stun' ? 0.45 : 0);
    const gioia = st === 'cheer' || st === 'dance' || this.felice ? 1 : 0,
      grinta = s.guardia || st === 'atk' || st === 'cast' || st === 'wind' ? 1 : 0;
    this.f1 = damp(this.f1 || 0, gioia, 8, dt);
    this.f2 = damp(this.f2 || 0, grinta, 8, dt);
    c = Math.max(c, this.f1 * 0.25, this.f2 * 0.12);
    // a riposo le palpebre stanno un filo piu' su che nel modello: sguardo sveglio
    c = c * 1.3 - 0.3;
    O[I.lid_l].rotation.x = this.h.lid[0] * c;
    O[I.lid_r].rotation.x = this.h.lid[1] * c;
    const parla = s.talk ? 1 : 0;
    this.f3 = damp(this.f3 || 0, parla, 14, dt);
    const boc = this.f3 * (0.35 + 0.65 * Math.abs(S(t * 8.3) * S(t * 5.1 + 1))) * 0.15 + (st === 'cast' || (st === 'atk' && s.k > 0.2 && s.k < 0.7) ? 0.1 : 0) + dolore * 0.08 + this.f1 * 0.07;
    this.boc = damp(this.boc || 0, boc, 22, dt);
    O[I.jaw].rotation.x = this.boc;
    const riso = this.umore + this.f1 * 0.6 - this.f2 * 0.25 - dolore * 0.5,
      B = this.h.off;
    for (const [n, k] of [['l', 1], ['r', -1]]) {
      const j = I['bocca_' + n],
        b = I['brow_' + n];
      O[j].position.set(B[j][0] + k * 0.0028 * riso, B[j][1] + 0.0042 * riso, B[j][2] - 0.0014 * riso);
      O[b].position.set(B[b][0] - k * 0.002 * this.f2, B[b][1] + this.f3 * S(t * 1.9) * 0.0025 + this.f1 * 0.003 + this.umore * 0.0018 - this.f2 * 0.0045 - dolore * 0.003, B[b][2]);
      O[b].rotation.z = k * (this.f2 * 0.12 + dolore * -0.1 - 0.13 * Math.max(0, 1 - this.f2) * (0.4 + this.umore));
    }
    // piccoli movimenti degli occhi
    if ((this.sgT = (this.sgT || 0) - dt) < 0) {
      this.sgT = 0.8 + Math.random() * 2.4;
      this.sgX = (Math.random() - 0.5) * 0.16;
      this.sgY = (Math.random() - 0.5) * 0.06;
    }
    this.ox = damp(this.ox || 0, this.sgX, 30, dt);
    this.oy = damp(this.oy || 0, this.sgY, 30, dt);
    for (const n of ['l', 'r']) O[I['occhio_' + n]].rotation.set(this.oy, this.ox, 0);
  }

  /* ---------- Stoffe e capelli ---------- */
  molle(dt) {
    if (!this.cat.length || !dt) return;
    const { ossa: O, W, X, h } = this,
      I = h.ix,
      In = this.inner;
    In.updateWorldMatrix(true, false);
    const M = In.matrixWorld,
      inv = m1.copy(M).invert(),
      sc = this.group.scale.x;
    const qM = q2.setFromRotationMatrix(m0.extractRotation(M));
    const qMi = qM.clone().invert();
    // se il personaggio salta da un'altra parte, le molle ripartono da ferme
    const qui = v0.setFromMatrixPosition(M);
    this.qui ??= qui.clone();
    if (qui.distanceTo(this.qui) > 1.4) this.nuova = 1;
    this.qui.copy(qui);
    const n = this.nuova ? 1 : Math.min(3, Math.max(1, Math.round(dt * 60))),
      h1 = Math.min(1.6, (dt * 60) / n);
    // capsule delle gambe e del busto, nel mondo
    const cap = [];
    for (const s of 'lr') cap.push([X[I['thigh_' + s]], X[I['calf_' + s]], 0.088], [X[I['calf_' + s]], X[I['foot_' + s]], 0.07]);
    const busto = [[X[I.pelvis], X[I.spine_03], 0.13]];
    const inW = (L) => L.map(([a, b, r]) => [a.clone().applyMatrix4(M), b.clone().applyMatrix4(M), r * sc * (this.o.bulk || 1)]);
    const gambe = inW(cap),
      torso = inW(busto);
    const wl = new THREE.Quaternion(),
      par = new THREE.Quaternion(),
      dir = new THREE.Vector3(),
      cur = new THREE.Vector3(),
      tgt = new THREE.Vector3();
    const tl = O[I.thigh_l].quaternion,
      tr = O[I.thigh_r].quaternion;
    for (const c of this.cat) {
      const cap_ = c.t === 'c',
        rad = h.par[c.o[0]],
        capo = c.t === 'm',
        molle = cap_ ? 0.16 : capo ? 0.035 : 0.075,
        att = cap_ ? 0.86 : 0.9,
        peso = cap_ ? 0.0016 : 0.0022;
      // la stoffa delle gonne segue un poco la coscia piu' vicina
      if (!cap_ && !capo) {
        const k = clamp(0.5 + c.lato * 1.1);
        wl.copy(tr).slerp(tl, k);
        q0.identity().slerp(wl, c.fr > 0 ? 0.55 : 0.4);
        par.multiplyQuaternions(W[rad], q0);
        if (c.fr > 0 === par.clone().multiply(W[rad].clone().invert()).x > 0) par.slerp(W[rad], 0.7);
      } else par.copy(W[rad]);
      const P = c.P,
        V = c.V;
      P[0].fromArray(h.off[c.o[0]]).applyQuaternion(W[rad]).add(X[rad]).applyMatrix4(M);
      const pw = qM.clone().multiply(par);
      for (let j = 0; j < c.o.length; j++) {
        const L = c.L[j] * sc,
          p = P[j + 1],
          v = V[j + 1];
        dir.copy(c.D[j]).applyQuaternion(pw);
        tgt.copy(P[j]).addScaledVector(dir, L);
        if (this.nuova) {
          p.copy(tgt);
          v.set(0, 0, 0);
        } else
          for (let i = 0; i < n; i++) {
            v.y -= peso * h1;
            if (this.vento) v.addScaledVector(this.vento, h1 * (0.6 + 0.4 * S(this.t * 5 + c.lato * 3 + j)));
            cur.copy(p);
            p.addScaledVector(v, h1);
            p.lerp(tgt, 1 - Math.pow(1 - molle / (1 + j * 0.45), h1));
            if (!cap_) for (const g of gambe) spingi(p, g, capo ? 0.02 : 0.015);
            if (cap_ || capo) for (const g of torso) spingi(p, g, 0.03);
            p.sub(P[j]).setLength(L).add(P[j]);
            v.copy(p).sub(cur).multiplyScalar(Math.pow(att, h1) / h1);
            if (v.lengthSq() > 0.04) v.setLength(0.2);
          }
        cur.copy(p).sub(P[j]).normalize();
        q0.setFromUnitVectors(dir, cur);
        const w = pw.clone().premultiply(q0);
        // dal mondo al padre
        const mod = qMi.clone().multiply(w),
          b = c.o[j],
          pa = h.par[b];
        O[b].quaternion.copy(W[pa]).invert().multiply(mod);
        W[b].copy(mod);
        pw.copy(w);
      }
    }
    void inv;
    this.nuova = 0;
  }
}
const damp1 = (p, m) => (p.gin = p.nome === 'ginocchio' ? Math.min(m, (p.gin || 0) + (p.s.dt || 0) * 0.9) : 0);
const spA = new THREE.Vector3(),
  spB = new THREE.Vector3();
function spingi(p, [a, b, r], x) {
  spA.copy(b).sub(a);
  const t = clamp(spB.copy(p).sub(a).dot(spA) / spA.lengthSq());
  spA.multiplyScalar(t).add(a);
  spB.copy(p).sub(spA);
  const d = spB.length();
  r += x;
  if (d < r && d > 1e-5) p.addScaledVector(spB, (r - d) / d);
}
function mescola(A, B, f, out) {
  for (let o = 0; o < A.length; o += 4) {
    const g = A[o] * B[o] + A[o + 1] * B[o + 1] + A[o + 2] * B[o + 2] + A[o + 3] * B[o + 3] < 0 ? -f : f,
      e = 1 - f;
    const x = A[o] * e + B[o] * g, y = A[o + 1] * e + B[o + 1] * g, z = A[o + 2] * e + B[o + 2] * g, w = A[o + 3] * e + B[o + 3] * g, l = 1 / (Math.hypot(x, y, z, w) || 1);
    out[o] = x * l;
    out[o + 1] = y * l;
    out[o + 2] = z * l;
    out[o + 3] = w * l;
  }
}
PERSONE.crea = o => new Persona({ ...o, scale: o.scala || 1 });
