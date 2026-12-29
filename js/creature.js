// L'arco, la lama di luce e i gatti di città.
import * as THREE from 'three';
import { TAU, clamp, damp } from './core.js';
import { ANIM, ARMI, Kit, MODELS, Rig } from './models.js';

const S = Math.sin,
  eo = t => 1 - (1 - t) ** 3,
  gold = '#c99a3a',
  wood = '#5b3a24';

/* ---------- La lama di luce ---------- */
// un'anima bianca e un alone che trema; accesa: 0 rientrata nell'elsa, 1 tutta fuori
export function lamaLuce(gl) {
  const g = new THREE.Group(),
    c = new THREE.Color(gl),
    anima = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 1.08, 6, 12).translate(0, 0.552, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.7).lerp(c, 0.12) })),
    alone = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062, 1.1, 8, 18).translate(0, 0.552, 0),
      new THREE.ShaderMaterial({
        uniforms: { c: { value: c }, k: { value: 1 } },
        vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
        fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 n,v;void main(){float d=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*(pow(d,3.)*.85+pow(d,9.)*1.5)*k,1.);}',
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
  g.add(anima, alone);
  g.position.y = 0.2;
  g.accesa = (q, t) => {
    g.visible = q > 0.01;
    g.scale.set(1, Math.max(0.01, q), 1);
    alone.material.uniforms.k.value = 1 + 0.09 * S(t * 31) + 0.06 * S(t * 47);
  };
  g.butta = () => [anima, alone].forEach(m => (m.geometry.dispose(), m.material.dispose()));
  return g;
}

Object.assign(ARMI, {
  arco(k, wc, gl) {
    const L = gl || '#4dffa6',
      N = 12,
      P = i => {
        const u = i / N;
        return [u * 0.72, 0.1 + 0.07 * S(u * 3.6) - 0.34 * u * u + (u > 0.78 ? (u - 0.78) * 0.95 : 0)];
      };
    k.box(0.034, 0.2, 0.05, 0, -0.1, 0.1, { c: '#2a211d' });
    for (let i = 0; i < 4; i++) k.tor(0.028, 0.007, 0, -0.05 + i * 0.033, 0.1, { c: '#6a4326', rx: 1.57, s: 12 });
    k.rock(0.026, 0, 0, 0.135, { c: L, p: 0, e: 1.8 });
    for (const s of [-1, 1]) {
      k.box(0.046, 0.028, 0.06, 0, s * 0.105 - 0.014, 0.1, { c: '#aab4bc' });
      for (let i = 0; i < N; i++) {
        const [a, b] = P(i),
          [c, d] = P(i + 1),
          q = { rx: Math.atan2(d - b, s * (c - a)), mid: 1 },
          l = Math.hypot(c - a, d - b) + 0.012,
          r = 0.036 - i * 0.0018;
        k.box(r, l, r * 0.86, 0, (s * (a + c)) / 2, (b + d) / 2, { c: '#24262c', ...q });
        if (i > 1 && i < N - 1) k.box(r * 0.3, l, r * 0.3, 0, (s * (a + c)) / 2, (b + d) / 2 + r * 0.42, { c: L, e: 1.5, ...q });
      }
      // due lame sulla schiena dell'arco, e la punta
      for (const i of [3, 6]) k.cyl(0, 0.017, 0.1, 0, s * P(i)[0], P(i)[1] + 0.03, { c: '#aab4bc', rx: s * 0.75 + (s < 0 ? 3.14 : 0), s: 4, fz: 1.6 });
      k.cyl(0, 0.014, 0.06, 0, s * (P(N)[0] + 0.02), P(N)[1] + 0.004, { c: '#aab4bc', rx: s > 0 ? 0.5 : 2.64, mid: 1, s: 5 });
    }
    const [y, z] = P(N);
    k.box(0.005, y * 2, 0.005, 0, -y, z, { c: '#eafff4', e: 0.7 });
  },
});

const reg = (id, make, anim) => {
  MODELS[id] = make;
  ANIM[id] = anim;
};
reg(
  'gatto',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.26, 0],
        [1, 0, 0.34, 0.2],
        [1, 0, 0.31, -0.23],
        [3, 0, 0.31, -0.38],
        [4, 0, 0.31, -0.52],
        [1, 0.072, 0.24, 0.14],
        [1, -0.072, 0.24, 0.14],
        [1, 0.075, 0.24, -0.15],
        [1, -0.075, 0.24, -0.15],
      ];
    k.b(1, () => {
      k.sph(0.122, 0, 0.29, 0.09, { c, ky: 0.98, kz: 1.35, s: 14 }).sph(0.128, 0, 0.275, -0.1, { c, kz: 1.25, s: 14 });
      k.sph(0.085, 0, 0.255, 0.175, { c: o.petto, ky: 1.05, kz: 0.95, s: 12 });
      // il tigrato
      if (o.tigre) for (let i = 0; i < 5; i++) k.tor(0.123 - Math.abs(i - 2) * 0.004, 0.013, 0, 0.288, 0.12 - i * 0.075, { c: d, arc: 2.3, rz: 0.42, s: 14 });
    });
    k.b(2, () => {
      k.cyl(0.07, 0.085, 0.12, 0, 0.35, 0.19, { c, rx: 0.75, mid: 1, s: 12 });
      k.tor(0.084, 0.016, 0, 0.352, 0.205, { c: o.collare, rx: -0.72, s: 18 }).sph(0.024, 0, 0.292, 0.268, { c: '#f0c850', s: 8, e: 0.4 });
      k.sph(0.13, 0, 0.46, 0.26, { c, ky: 0.92, kz: 0.95, s: 16 }).sph(0.052, 0.03, 0.42, 0.365, { c: o.petto, ky: 0.75, s: 10 }).sph(0.052, -0.03, 0.42, 0.365, { c: o.petto, ky: 0.75, s: 10 });
      k.sph(0.016, 0, 0.445, 0.41, { c: '#e0909a', kx: 1.3, s: 7, ni: 1 });
      for (const s of [-1, 1]) {
        k.cyl(0.004, 0.056, 0.125, s * 0.078, 0.54, 0.24, { c, rz: s * -0.24, s: 5 }).cyl(0.002, 0.034, 0.09, s * 0.078, 0.548, 0.262, { c: '#d99aa0', rz: s * -0.24, s: 4 });
        k.sph(0.034, s * 0.055, 0.482, 0.352, { c: o.occhi, kz: 0.55, e: 0.7, s: 12, ni: 1 }).box(0.009, 0.042, 0.012, s * 0.056, 0.461, 0.368, { c: '#0c0e12', ni: 1 });
        for (const q of [-1, 1]) k.box(0.13, 0.004, 0.004, s * 0.115, 0.42 + q * 0.012, 0.375, { c: '#f4f6f8', rz: s * q * 0.14, ry: s * 0.35, ni: 1 });
      }
      if (o.tigre) for (let i = -1; i < 2; i++) k.box(0.014, 0.075, 0.016, i * 0.034, 0.532, 0.335 - Math.abs(i) * 0.006, { c: d, rx: -0.75, rz: i * -0.2 });
    });
    for (const [b, z, r, q] of [
      [3, -0.3, 0.034, c],
      [4, -0.45, 0.031, o.tigre ? d : c],
      [5, -0.59, 0.029, o.tigre ? c : d],
    ])
      k.b(b, () => k.cyl(r * 0.92, r, 0.17, 0, 0.31, z, { c: q, rx: -1.57, mid: 1, s: 9 }).sph(r, 0, 0.31, z + 0.075, { c: q, s: 9 }));
    k.b(5, () => k.sph(0.03, 0, 0.31, -0.675, { c: d, s: 9 }));
    for (const [b, x, z] of [
      [6, 0.072, 0.14],
      [7, -0.072, 0.14],
      [8, 0.075, -0.15],
      [9, -0.075, -0.15],
    ])
      k.b(b, () => {
        if (z < 0) k.sph(0.06, x, 0.22, z, { c, ky: 1.25, s: 10 });
        k.cyl(0.042, 0.031, 0.21, x, 0.035, z, { c, s: 8 }).sph(0.041, x, 0.03, z + 0.016, { c: o.zampe || c, ky: 0.7, kz: 1.35, s: 9 });
      });
    return new Rig(k, B, 'gatto', { ...o, handBone: 2, scale: o.h || 1, bound: 1.2 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      mv = clamp(sp / 0.8),
      run = clamp((sp - 2.6) / 2.5);
    r.ph += dt * (sp > 0.1 ? 3 + sp * 2.3 : 0);
    const p = r.ph,
      a = mv * (0.45 + run * 0.45);
    let K = 14,
      y = 0;
    // al passo le zampe vanno in diagonale, al galoppo a coppie
    const q = (1 - run) * Math.PI;
    r.set(1, S(p * 2) * 0.05 * a + run * S(p) * 0.14);
    r.set(6, S(p) * a);
    r.set(7, S(p + q + run * 0.5) * a);
    r.set(8, S(p + q + run * 2.6) * a);
    r.set(9, S(p + run * 3) * a);
    r.set(2, S(t * 0.9) * 0.05 - run * 0.1, S(t * 0.55 + r.o.fase) * 0.3 * (1 - mv));
    r.set(3, 0.75 - run * 0.5 + S(t * 1.3) * 0.08, S(t * 1.6) * 0.3);
    r.set(4, 0.45 - run * 0.25, S(t * 1.6 - 0.7) * 0.35);
    r.set(5, 0.1 + S(t * 1.1) * 0.35, S(t * 1.6 - 1.4) * 0.4);
    y = Math.abs(S(p)) * 0.035 * run;
    if (st === 'sit') {
      K = 8;
      r.set(1, -0.72);
      r.set(6, 0.7);
      r.set(7, 0.7);
      r.set(8, -0.78, 0.25);
      r.set(9, -0.78, -0.25);
      r.set(2, 0.66 + S(t * 0.9) * 0.05, S(t * 0.55 + r.o.fase) * 0.45);
      r.set(3, 0.62, 0.55);
      r.set(4, 0.05, 0.75 + S(t * 1.4) * 0.2);
      r.set(5, 0, 0.6 + S(t * 1.4 - 0.8) * 0.4);
      y = -0.062;
    } else if (st === 'nanna') {
      K = 6;
      r.set(1, 0.02 + S(t * 1.4) * 0.015);
      r.set(6, -1.5, 0, 0.25);
      r.set(7, -1.5, 0, -0.25);
      r.set(8, -1.35, 0.3);
      r.set(9, -1.35, -0.3);
      r.set(2, 0.32, 0.35);
      r.set(3, -0.1, 0.8);
      r.set(4, 0, 0.95);
      r.set(5, 0, 0.9 + S(t * 0.9) * 0.15);
      y = -0.155;
    } else if (st === 'salto') {
      K = 30;
      r.set(1, k < 0.55 ? -0.5 : 0.3);
      r.set(6, -1.5);
      r.set(7, -1.4);
      r.set(8, k < 0.6 ? 1.2 : -0.4);
      r.set(9, k < 0.6 ? 1.1 : -0.5);
      r.set(2, k < 0.55 ? 0.3 : -0.2);
      r.set(3, 0.2);
      r.set(4, 0.1);
    }
    r.apply(K, dt);
    r.inner.position.y = damp(r.inner.position.y, y, 10, dt);
  },
);
