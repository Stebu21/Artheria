// Aggiunte per Eterna: armi, cappelli, abiti e bestiario della provincia.
import * as THREE from 'three';
import { TAU, clamp, damp } from './core.js';
import { ANIM, ARMI, EXTRA, HATS, Kit, MODELS, Rig, VISO, ciocca, modella, sfuma } from './models.js';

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

/* ---------- Armi ---------- */
Object.assign(ARMI, {
  katana(k, wc) {
    k.cyl(0.0185, 0.0175, 0.3, 0, -0.16, 0, { c: '#1c1c24', s: 12, fz: 1.25 }).cyl(0.0205, 0.019, 0.022, 0, -0.17, 0, { c: gold, s: 12, fz: 1.25 }).cyl(0.021, 0.021, 0.02, 0, 0.118, 0, { c: gold, s: 12, fz: 1.25 });
    // l'intreccio dell'impugnatura
    for (let i = 0; i < 7; i++) for (const d of [-1, 1]) k.tor(0.0205, 0.0042, 0, -0.13 + i * 0.037, 0, { c: '#a02c30', rx: 1.57 + d * 0.42, s: 12 });
    k.giro([[0.022, 0], [0.066, 0.002], [0.07, 0.008], [0.066, 0.014], [0.022, 0.016]], 0, 0.138, 0, { c: '#2a2a32', s: 24 }).tor(0.067, 0.005, 0, 0.146, 0, { c: gold, rx: 1.57, s: 24 }).box(0.034, 0.045, 0.02, 0, 0.15, 0, { c: gold });
    k.lama(Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      return [-0.13 * u * u, 0.165 + u * 1.02, i === 12 ? 0.001 : 0.013, i === 12 ? 0.001 : 0.021 * (u > 0.92 ? 0.75 : 1), i === 12 ? 0.001 : 0.013 * (1 - u * 0.35)];
    }), 0, 0, 0, { c: wc, f: '#f7fbff', e: 0.12 });
  },
  ascia(k, wc) {
    k.giro([[0, -0.44], [0.034, -0.43], [0.036, -0.4], [0.026, -0.37], [0.022, 0], [0.024, 0.8], [0, 0.82]], 0, 0, 0, { c: wood, s: 12 }).giro([[0.034, 0], [0.04, 0.02], [0.034, 0.12], [0.04, 0.22], [0.02, 0.27], [0, 0.34]], 0, 0.56, 0, { c: '#3a3634', s: 12 });
    k.lama([[-0.16, 0.68, 0.09, 0.09, 0.03], [-0.07, 0.68, 0.045, 0.045, 0.05], [0.07, 0.68, 0.045, 0.045, 0.05], [0.16, 0.68, 0.09, 0.09, 0.03]], 0, 0, 0, { c: '#6a6660' });
    for (const s of [-1, 1]) k.lama([[s * 0.24, 0.42, s > 0 ? 0.03 : 0.002, s > 0 ? 0.002 : 0.03, 0.004], [s * 0.21, 0.54, s > 0 ? 0.14 : 0.08, s > 0 ? 0.08 : 0.14, 0.026], [s * 0.2, 0.68, s > 0 ? 0.17 : 0.1, s > 0 ? 0.1 : 0.17, 0.034], [s * 0.21, 0.82, s > 0 ? 0.14 : 0.08, s > 0 ? 0.08 : 0.14, 0.026], [s * 0.24, 0.94, s > 0 ? 0.03 : 0.002, s > 0 ? 0.002 : 0.03, 0.004]], 0, 0, 0, { c: wc, f: '#f2f7fb' });
  },
  // l'arco del ranger: legno nero, flettenti a doppia curva con una vena di luce, punte d'acciaio e corda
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
  // la verga di Elly: betulla chiara, un tralcio che sale e una goccia di luce tra due foglie d'oro
  verga(k, wc, gl) {
    const L = gl || '#a8ffc0',
      oro = { c: '#e8c46a', e: 0.25 };
    k.cyl(0.0165, 0.02, 1.4, 0, -0.66, 0, { c: '#eadfc8', s: 10 });
    for (let i = 0; i < 7; i++) k.box(0.016, 0.005, 0.036, 0.006 * S(i * 2), -0.52 + i * 0.17, 0, { c: '#a89878', ry: i * 1.3, ni: 1 });
    const T = [];
    for (let i = 0; i < 12; i++) T.push([S(i * 0.95) * 0.025, 0.02 + i * 0.062, Math.cos(i * 0.95) * 0.025]);
    ciocca(k, T, 0.0085, { c: '#2f8a58', onda: 0, n: 34 });
    for (let i = 0; i < 8; i++) k.at(0, 0.09 + i * 0.08, 0, i * 2.1, () => k.sph(0.027, 0, 0, 0.046, { c: i % 2 ? '#4fbf7e' : '#36a066', kx: 0.55, ky: 0.24, kz: 1, rx: -0.55, s: 9 }));
    k.tor(0.0205, 0.0065, 0, 0.72, 0, { ...oro, rx: 1.57, s: 14 });
    for (const s of [-1, 1]) {
      ciocca(k, [[0, 0.72, 0], [s * 0.07, 0.775, 0], [s * 0.086, 0.87, 0], [s * 0.03, 0.985, 0]], 0.021, { ...oro, onda: 0, n: 12 });
      ciocca(k, [[0, 0.73, 0], [s * 0.1, 0.76, 0], [s * 0.165, 0.84, 0]], 0.018, { ...oro, onda: 0, n: 9 });
    }
    k.sph(0.036, 0, 0.845, 0, { c: L, e: 1.7, s: 16 }).cyl(0, 0.0335, 0.062, 0, 0.862, 0, { c: L, e: 1.7, s: 16 });
  },
  falcetto(k, wc) {
    k.cyl(0.019, 0.024, 0.7, 0, -0.3, 0, { c: wood, s: 10 }).giro([[0.024, 0], [0.032, 0.03], [0.024, 0.09], [0, 0.11]], 0, 0.36, 0, { c: '#4d7a30', s: 10 });
    k.lama(Array.from({ length: 11 }, (_, i) => {
      const u = i / 10,
        a = 3.3 - u * 3.5;
      return [0.24 + Math.cos(a) * 0.25, 0.5 + S(a) * 0.25, 0.012 * (1 - u) + 0.001, 0.055 * (1 - u) ** 0.6 + 0.001, 0.018 * (1 - u) + 0.001];
    }), 0, 0, 0, { c: '#98a494', f: '#eef4ea' });
  },
  bacchetta(k, wc, gl) {
    k.cyl(0.012, 0.018, 0.5, 0, -0.12, 0, { c: '#f0e6d0', s: 6 });
    for (let i = 0; i < 5; i++) k.at(0, 0.48, 0, 0, () => k.cyl(0, 0.036, 0.13, 0, 0.02, 0, { c: gl, e: 1.8, s: 4 }), 0, (i * TAU) / 5);
    k.sph(0.04, 0, 0.48, 0, { c: '#fff', e: 2.2, s: 8 });
  },
  pastorale(k, wc, gl) {
    k.cyl(0.024, 0.026, 2, 0, -0.9, 0, { c: gold, s: 7 }).tor(0.17, 0.024, 0.14, 1.12, 0, { c: gold, arc: 4.6, rz: -1.2, s: 20 }).rock(0.07, 0.14, 1.12, 0, { c: gl, p: 0, e: 2.4 });
  },
  clessidra(k, wc, gl) {
    k.cyl(0.02, 0.026, 1.5, 0, -0.75, 0, { c: '#3a2450', s: 7 }).cyl(0.13, 0.13, 0.03, 0, 0.74, 0, { c: gold, s: 12 }).cyl(0.13, 0.13, 0.03, 0, 1.1, 0, { c: gold, s: 12 });
    k.cyl(0.02, 0.1, 0.165, 0, 0.77, 0, { c: gl, e: 1.8, s: 12 }).cyl(0.1, 0.02, 0.165, 0, 0.935, 0, { c: '#cbb8ff', e: 0.7, s: 12 });
    for (let i = 0; i < 3; i++) k.at(0, 0, 0, (i * TAU) / 3, () => k.cyl(0.01, 0.01, 0.34, 0, 0.76, 0.115, { c: gold, s: 5 }));
  },
  spadone(k, wc, gl, e) {
    k.giro([[0, -0.27], [0.03, -0.25], [0.036, -0.215], [0.022, -0.19], [0.02, -0.02], [0.022, 0.15], [0, 0.15]], 0, 0, 0, { c: '#2a2030', s: 12 });
    for (let i = 0; i < 7; i++) k.tor(0.0225, 0.0045, 0, -0.16 + i * 0.044, 0, { c: '#7a6a96', rx: 1.75, s: 12 });
    k.lama([[-0.25, 0.27, 0.002, 0.002, 0.01], [-0.17, 0.2, 0.024, 0.024, 0.04], [0, 0.17, 0.045, 0.045, 0.07], [0.17, 0.2, 0.024, 0.024, 0.04], [0.25, 0.27, 0.002, 0.002, 0.01]], 0, 0, 0, { c: '#5a5272', f: '#9a8ac0' }).rock(0.042, 0, 0.18, 0.03, { c: gl, p: 0, e: 2 }).rock(0.042, 0, 0.18, -0.03, { c: gl, p: 0, e: 2 });
    k.lama([[0, 0.2, 0.06, 0.06, 0.03], [0, 0.3, 0.1, 0.1, 0.03], [0, 0.36, 0.062, 0.062, 0.03], [0, 0.9, 0.07, 0.07, 0.028], [0, 1.24, 0.078, 0.078, 0.022], [0, 1.52, 0.001, 0.001, 0.002]], 0, 0, 0, { c: wc, f: '#f0e8ff', e: e * 0.25 });
    k.lama([[0, 0.24, 0.01, 0.01, 0.036], [0, 1.1, 0.012, 0.012, 0.036], [0, 1.3, 0.001, 0.001, 0.03]], 0, 0, 0, { c: gl, e: 1.7 });
  },
  // per i musicanti della festa: fisarmonica e tamburello
  fisa(k) {
    for (let i = 0; i < 7; i++) k.box(0.2, 0.3, 0.035, 0, -0.15, -0.14 + i * 0.045, { c: i % 2 ? '#f4ead0' : '#a01f2a' });
    for (const s of [-1, 1]) k.box(0.22, 0.34, 0.09, 0, -0.17, s * 0.2, { c: '#8a1a24', p: 4 }).box(0.225, 0.26, 0.03, 0, -0.13, s * 0.25, { c: s > 0 ? '#fbf6ea' : '#2a2226' });
  },
  tamburo(k) {
    k.cyl(0.21, 0.21, 0.07, 0, 0, 0.12, { c: '#a8643a', p: 2, rx: 1.57, mid: 1, s: 20 }).cyl(0.19, 0.19, 0.075, 0, 0, 0.12, { c: '#f8ecd4', rx: 1.57, mid: 1, s: 20 });
    for (let i = 0; i < 6; i++) k.cyl(0.03, 0.03, 0.02, S(i * 1.047) * 0.21, Math.cos(i * 1.047) * 0.21, 0.12, { c: '#e6c15a', rx: 1.57, mid: 1, s: 8, p: 4 });
  },
  // l'asta da rilievo di Mirk: graduata come una palina, con un distanziometro laser in cima
  asta(k, wc, gl) {
    for (let i = 0; i < 7; i++) k.cyl(0.021, 0.021, 0.2, 0, -0.75 + i * 0.2, 0, { c: i % 2 ? '#ff8a2a' : '#f2f5f8', s: 8, p: 4 });
    k.cyl(0.03, 0.026, 0.09, 0, 0.6, 0, { c: '#2a3038', s: 10 }).box(0.17, 0.2, 0.12, 0, 0.68, 0, { c: '#e9eef2', p: 4 }).box(0.182, 0.05, 0.132, 0, 0.75, 0, { c: '#2a3038' });
    k.cyl(0.045, 0.05, 0.06, 0, 0.8, 0.07, { c: '#2a3038', rx: 1.57, mid: 1, s: 14 }).cyl(0.034, 0.034, 0.02, 0, 0.8, 0.105, { c: gl || '#5ae0ff', rx: 1.57, mid: 1, s: 14, e: 1.4 });
    for (const s of [-1, 1]) k.box(0.03, 0.26, 0.05, s * 0.1, 0.84, 0, { c: '#2a3038', rz: s * -0.22 });
    k.box(0.1, 0.36, 0.014, 0, 0.88, 0, { c: '#ffb04a', e: 1.7 }).cyl(0, 0.052, 0.12, 0, 1.24, 0, { c: '#ffb04a', s: 4, fz: 0.2, e: 1.7 });
  },
  // la chiave inglese di Vero, con la polvere di fata tra le ganasce
  inglese(k, wc, gl) {
    k.box(0.05, 0.62, 0.028, 0, -0.2, 0, { c: '#b4bcc6', p: 4 }).box(0.056, 0.2, 0.034, 0, -0.18, 0, { c: '#8a4ab8' }).tor(0.04, 0.016, 0, -0.25, 0, { c: '#b4bcc6', s: 12 });
    k.cyl(0.085, 0.085, 0.036, 0, 0.44, 0, { c: '#b4bcc6', rx: 1.57, mid: 1, s: 16, p: 4 });
    for (const s of [-1, 1]) k.box(0.05, 0.15, 0.036, s * 0.062, 0.48, 0, { c: '#cdd4dc', rz: s * -0.12, p: 4 });
    k.sph(0.045, 0, 0.6, 0, { c: '#fff', e: 2.2, s: 8 });
    for (let i = 0; i < 4; i++) k.at(0, 0.6, 0, 0, () => k.cyl(0, 0.026, 0.13, 0, 0.02, 0, { c: gl, e: 1.8, s: 4 }), 0, (i * TAU) / 4 + 0.4);
  },
  // il bastone antico di Sofia: radice nodosa più alta di lei, che in cima si attorciglia intorno a un cristallo
  antico(k, wc, gl) {
    const L = ['#6a4a32', '#7d5a3e', '#58402c'],
      P = i => [0.022 * S(i * 1.7) + 0.008 * S(i * 3.1), -0.78 + i * 0.158, 0.02 * S(i * 1.2 + 1)];
    for (let i = 0; i < 10; i++) {
      const [x, y, z] = P(i),
        [X, Y, Z] = P(i + 1),
        r = 0.02 + i * 0.0014;
      k.cyl(r + 0.001, r, 0.166, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, { c: L[i % 3], s: 9, mid: 1, rz: -Math.atan2(X - x, 0.158), rx: Math.atan2(Z - z, 0.158) });
      if (i % 3 === 1) k.sph(r * 1.35, X, Y, Z, { c: L[(i + 1) % 3], ky: 0.8, s: 9 }).sph(r * 0.8, X + 0.018, Y + 0.02, Z + 0.012, { c: L[2], s: 7 });
    }
    // la punta consumata dalla strada, e l'impugnatura di cuoio
    k.cyl(0.021, 0.012, 0.07, 0, -0.84, 0.016, { c: '#3e2c20', s: 9 });
    for (let i = 0; i < 6; i++) k.tor(0.027, 0.0075, 0.012, -0.12 + i * 0.04, 0.004, { c: i % 2 ? '#8a5a34' : '#74482a', rx: 1.5, s: 14 });
    // le radici in cima: salgono, si aprono e si richiudono sopra la luce
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5,
        Q = (u, R) => [Math.cos(a + u * 2.1) * R, 0.78 + u * 0.4, S(a + u * 2.1) * R],
        T = [Q(0, 0.016), Q(0.2, 0.07), Q(0.44, 0.112), Q(0.7, 0.104), Q(0.9, 0.058), Q(1.02 + (i % 2) * 0.12, 0.012 + i * 0.006)];
      ciocca(k, T, 0.023, { c: L[i % 3], onda: 0, n: 12 });
    }
    k.rock(0.066, 0, 0.985, 0, { c: gl || '#5affc8', p: 0, e: 2.4 }).rock(0.022, 0.03, 0.915, 0.02, { c: gl || '#5affc8', p: 0, e: 1.7 });
    // un laccio col rame e due foglie che non seccano
    k.tor(0.03, 0.006, 0.006, 0.735, 0.01, { c: '#e09a60', rx: 1.5, s: 16, e: 0.2 }).sph(0.026, 0.05, 0.7, 0.02, { c: '#5a9a4a', ky: 0.35, kx: 1.3, s: 8 }).sph(0.022, -0.035, 0.76, 0.045, { c: '#78b85a', ky: 0.35, kz: 1.3, s: 8 });
  },
  // la scopa volante di Sofia: manico storto di nocciolo, saggina legata col rame e una lanterna a mezzaluna
  scopa(k, wc, gl) {
    const c = '#7a5434',
      r = '#e09a60';
    for (let i = 0; i < 8; i++) k.cyl(0.0175 - i * 0.0006, 0.018 - i * 0.0006, 0.17, 0.013 * S(i * 1.2), -0.42 + i * 0.162, 0.008 * S(i * 0.9 + 1), { c, s: 8, rz: -0.09 * Math.cos(i * 1.2) });
    // la saggina, in basso
    k.cyl(0.026, 0.05, 0.1, 0, -0.5, 0, { c: '#9a6a3c', s: 10 }).tor(0.034, 0.008, 0, -0.42, 0, { c: r, rx: 1.57, s: 14, e: 0.2 }).tor(0.052, 0.008, 0, -0.5, 0, { c: r, rx: 1.57, s: 14, e: 0.2 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8; i++) k.at(0, -0.47, 0, (i * TAU) / 8 + j * 0.4, () => k.cyl(0.018, 0.005, 0.36 - j * 0.03, 0, -0.36 + j * 0.03, 0.02, { c: ['#c89a52', '#e6c074', '#a87c3e'][(i + j) % 3], s: 5 }), -0.1 - j * 0.09);
    // in cima una luna d'argento, con la sua lanterna accesa
    k.tor(0.062, 0.0105, 0, 0.94, 0, { c: '#ffe8c4', arc: 4.1, rz: 2.7, s: 26, e: 0.7 }).cyl(0.012, 0.02, 0.07, 0, 0.84, 0, { c: r, s: 9 }).rock(0.024, 0, 0.945, 0, { c: gl || '#5affc8', p: 0, e: 2 });
  },
  /* ---------- Le armi finali: una per ognuno (js/armi.js) ---------- */
  // Raggio Shura: un'elsa d'acciaio brunito fasciata come quella di una katana. La lama e' di luce (lamaLuce, sotto) e si accende quando serve
  luce(k, wc, gl) {
    const ac = { c: '#c4ccd6', p: 4 },
      nero = { c: '#17181f' };
    k.cyl(0.0245, 0.0245, 0.27, 0, -0.15, 0, { ...nero, s: 14 });
    // la fasciatura a rombi, rossa come la sua giacca
    for (let i = 0; i < 6; i++) k.tor(0.0255, 0.0052, 0, -0.125 + i * 0.036, 0, { c: '#9c2430', rx: 1.57 + (i % 2 ? 0.34 : -0.34), s: 16 });
    // pomolo, anello e gancio da cintura
    k.cyl(0.031, 0.027, 0.03, 0, -0.18, 0, { ...ac, s: 14 }).sph(0.027, 0, -0.18, 0, { ...ac, ky: 0.55, s: 12 }).tor(0.017, 0.004, 0, -0.208, 0, { c: gold, s: 14, p: 4 });
    // il collo con le alette, il cristallo a vista e il pulsante
    k.cyl(0.03, 0.026, 0.03, 0, 0.095, 0, { c: gold, s: 14, p: 4 }).cyl(0.021, 0.021, 0.035, 0, 0.122, 0, { c: gl, e: 1.7, s: 12 });
    for (let i = 0; i < 4; i++) k.at(0, 0.12, 0, (i * TAU) / 4 + 0.4, () => k.box(0.009, 0.04, 0.008, 0.026, 0, 0, ac));
    k.cyl(0.034, 0.03, 0.022, 0, 0.156, 0, { ...ac, s: 16 }).cyl(0.027, 0.034, 0.03, 0, 0.178, 0, { ...ac, s: 16 }).cyl(0.02, 0.02, 0.006, 0, 0.206, 0, { ...nero, s: 12 });
    k.box(0.012, 0.03, 0.012, 0, 0.055, 0.0265, { c: gold }).sph(0.0065, 0, 0.082, 0.029, { c: gl, e: 2, s: 8 });
    if (!k.spenta) k.cyl(0.014, 0.017, 1.08, 0, 0.2, 0, { c: '#eefaff', e: 1.6, s: 10 }).sph(0.014, 0, 1.28, 0, { c: '#eefaff', e: 1.6, s: 10 });
  },
  // Prima Fiamma: bipenne d'oro con una brace viva in mezzo
  fiamma(k, wc, gl) {
    const oro = { c: '#e6b65a', e: 0.2 };
    k.cyl(0.025, 0.03, 1.4, 0, -0.5, 0, { c: '#2c1f1a', s: 10 }).cyl(0, 0.034, 0.1, 0, -0.55, 0, { ...oro, rx: 3.14, mid: 1, s: 8 });
    for (let i = 0; i < 5; i++) k.tor(0.031, 0.007, 0, -0.3 + i * 0.11, 0, { ...oro, rx: 1.57, s: 14 });
    k.cyl(0.05, 0.05, 0.2, 0, 0.58, 0, { c: '#3a3230', s: 10 });
    for (const s of [-1, 1]) {
      k.cyl(0.3, 0.3, 0.026, s * 0.2, 0.69, 0, { c: '#ffd9a0', rx: 1.57, mid: 1, s: 28, e: 0.8 }).cyl(0.268, 0.268, 0.046, s * 0.188, 0.69, 0, { ...oro, rx: 1.57, mid: 1, s: 26, p: 4 });
      k.cyl(0.13, 0.13, 0.056, s * 0.2, 0.69, 0, { c: gl, rx: 1.57, mid: 1, s: 18, e: 1.9 }).cyl(0.1, 0.1, 0.062, s * 0.2, 0.69, 0, { c: '#4a2418', rx: 1.57, mid: 1, s: 16 });
      for (const v of [-1, 1]) k.cyl(0, 0.03, 0.15, s * 0.34, 0.69 + v * 0.25, 0, { ...oro, rz: s * -0.5 + (v < 0 ? 3.14 + s : 0), mid: 1, s: 5, fz: 0.6 });
    }
    k.sph(0.075, 0, 0.69, 0, { c: gl, e: 2.4, s: 14 });
    // le lingue di fuoco in cima
    for (let i = 0; i < 3; i++) k.cyl(0, 0.036 - i * 0.006, 0.2 - i * 0.03, (i - 1) * 0.045, 0.82 + (i === 1 ? 0.03 : 0), 0, { c: i === 1 ? '#fff0b0' : gl, s: 6, rz: (1 - i) * 0.25, e: 2 });
  },
  // l'ascia dell'artista: manico di noce intagliato a spirale, lama a barba con due gatti d'ottone e un tralcio dipinto di verde pistacchio
  intarsio(k, wc, gl) {
    const noce = '#6a3f24',
      chiaro = '#c08a4e',
      ottone = { c: '#e2b04a', p: 4, e: 0.12 },
      verde = '#a9cc86';
    k.giro([[0, -0.52], [0.036, -0.51], [0.044, -0.47], [0.034, -0.42], [0.022, -0.36], [0.024, 0], [0.021, 0.4], [0.026, 0.86], [0, 0.88]], 0, 0, 0, { c: noce, s: 14 });
    // il tralcio che sale lungo il manico, con le foglie
    for (let i = 0; i < 34; i++) {
      const a = i * 0.62,
        y = -0.32 + i * 0.026;
      k.sph(0.0085, S(a) * 0.024, y, Math.cos(a) * 0.024, { c: chiaro, s: 6 });
      if (i % 4 === 0) k.sph(0.018, S(a) * 0.034, y + 0.01, Math.cos(a) * 0.034, { c: verde, ky: 1.5, kx: 0.55, kz: 0.55, s: 7, e: 0.1 });
    }
    for (const y of [-0.36, 0.5, 0.86]) k.tor(0.027, 0.007, 0, y, 0, { ...ottone, rx: 1.57, s: 16 });
    // la testa: occhio, lama larga con la barba, e dietro un martello da fabbro
    k.box(0.11, 0.2, 0.075, 0, 0.58, 0, { c: '#4a4c52', p: 4 }).cyl(0.045, 0.052, 0.14, -0.12, 0.68, 0, { c: '#5a5e66', rz: 1.57, mid: 1, s: 8, p: 4 }).cyl(0.058, 0.058, 0.03, -0.2, 0.68, 0, { ...ottone, rz: 1.57, mid: 1, s: 8 });
    const L = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10,
        y = 0.3 + u * 0.66,
        fuori = 0.33 + 0.075 * S(u * 3.14) - 0.05 * u,
        dentro = u < 0.42 ? 0.3 - 0.24 * Math.sqrt(u / 0.42) : 0.06 + Math.max(0, u - 0.72) * 0.75;
      L.push([0.2, y, 0.2 - dentro, fuori - 0.2, i && i < 10 ? 0.026 : 0.005]);
    }
    k.lama(L, 0, 0, 0, { c: '#b9c4cc', f: '#f6fbff', e: 0.08 });
    // da una parte e dall'altra: il filo d'ottone, i due gatti, una gemma verde
    for (const z of [-1, 1]) {
      const q = z * 0.021;
      for (const [x, y, s] of [[0.205, 0.6, 1], [0.205, 0.76, 0.85]]) {
        k.sph(0.034 * s, x, y, q, { ...ottone, kz: 0.25, ky: 1.2, s: 10 }).sph(0.024 * s, x + 0.004, y + 0.052 * s, q, { ...ottone, kz: 0.3, s: 10 }).tor(0.026 * s, 0.006 * s, x - 0.042 * s, y - 0.012, q, { ...ottone, arc: 4, s: 12 });
        for (const e of [-1, 1]) k.cyl(0, 0.009 * s, 0.024 * s, x + 0.004 + e * 0.014 * s, y + 0.066 * s, q, { ...ottone, s: 4, fz: 0.5 });
      }
      k.sph(0.026, 0, 0.68, z * 0.04, { c: gl || '#8fd08a', e: 1.5, kz: 0.5, s: 12 }).tor(0.03, 0.006, 0, 0.68, z * 0.039, { ...ottone, s: 16 });
    }
  },
  // Nona Vita: arco chiaro come un osso di luna, inciso dagli artigli, con due orecchie da gatto sull'impugnatura
  nona(k, wc, gl) {
    const N = 12,
      P = i => {
        const u = i / N;
        return [u * 0.86, 0.1 + 0.09 * S(u * 3.5) - 0.38 * u * u + (u > 0.76 ? (u - 0.76) * 1.15 : 0)];
      };
    k.box(0.038, 0.22, 0.055, 0, -0.11, 0.1, { c: '#3a3f46' });
    for (let i = 0; i < 5; i++) k.tor(0.03, 0.006, 0, -0.07 + i * 0.033, 0.1, { c: '#8a8d92', rx: 1.57, s: 12 });
    k.sph(0.044, 0, 0.0, 0.142, { c: '#5a5d63', s: 14, ky: 0.9 });
    for (const s of [-1, 1]) k.cyl(0, 0.019, 0.05, s * 0.024, 0.028, 0.146, { c: '#5a5d63', s: 4, rz: s * -0.2 }).sph(0.0085, s * 0.018, 0.004, 0.182, { c: s > 0 ? '#ffb43a' : '#8ae08a', s: 8, e: 2.6 });
    for (const s of [-1, 1])
      for (let i = 0; i < N; i++) {
        const [a, b] = P(i),
          [c, d] = P(i + 1),
          q = { rx: Math.atan2(d - b, s * (c - a)), mid: 1 },
          l = Math.hypot(c - a, d - b) + 0.012,
          r = 0.04 - i * 0.0019;
        k.box(r, l, r * 0.9, 0, (s * (a + c)) / 2, (b + d) / 2, { c: '#e6e9ee', ...q });
        k.box(r * 0.34, l, r * 0.34, 0, (s * (a + c)) / 2, (b + d) / 2 + r * 0.45, { c: gl, e: 1.9, ...q });
        // tre graffi per parte
        if (i > 2 && i < 6) k.box(r * 1.12, 0.008, r * 0.95, 0, (s * (a + c)) / 2, (b + d) / 2, { c: '#3a3f46', rx: q.rx + 0.5, mid: 1 });
        if (i === 4 || i === 7) k.cyl(0, 0.019, 0.13, 0, s * a, b + 0.04, { c: '#8a8d92', rx: s * 0.75 + (s < 0 ? 3.14 : 0), s: 5, fz: 1.6 });
      }
    const [y, z] = P(N);
    for (const s of [-1, 1]) k.rock(0.02, 0, s * y, z, { c: gl, p: 0, e: 2 });
    k.box(0.0055, y * 2, 0.0055, 0, -y, z, { c: '#f4fff8', e: 1.6 });
  },
  // Primo Mattino: betulla bianca e oro, con un piccolo sole tra le foglie
  mattino(k, wc, gl) {
    const oro = { c: '#f0c85a', e: 0.35 };
    k.cyl(0.0175, 0.02, 1.46, 0, -0.68, 0, { c: '#fbf4e4', s: 10 }).cyl(0, 0.022, 0.09, 0, -0.76, 0, { ...oro, rx: 3.14, mid: 1, s: 8 });
    const T = [];
    for (let i = 0; i < 16; i++) T.push([S(i * 0.95) * 0.026, -0.12 + i * 0.054, Math.cos(i * 0.95) * 0.026]);
    ciocca(k, T, 0.0085, { ...oro, onda: 0, n: 44 });
    for (let i = 0; i < 9; i++) k.at(0, -0.04 + i * 0.085, 0, i * 2.1, () => k.sph(0.029, 0, 0, 0.048, { c: i % 2 ? '#ffe9a8' : '#8fd08a', kx: 0.55, ky: 0.24, kz: 1, rx: -0.55, s: 9 }));
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6,
        q = (r, y) => [S(a) * r, y, Math.cos(a) * r];
      ciocca(k, [q(0.012, 0.76), q(0.1, 0.8), q(0.15, 0.89), q(0.115, 1)], 0.022, { ...oro, onda: 0, n: 12 });
    }
    k.sph(0.075, 0, 0.93, 0, { c: '#fff3c0', e: 2.4, s: 18 });
    k.tor(0.19, 0.008, 0, 0.93, 0, { ...oro, s: 34, e: 1.1 });
    for (let i = 0; i < 12; i++) k.at(0, 0.93, 0, 0, () => k.cyl(0, 0.014, i % 2 ? 0.07 : 0.12, 0, 0.19, 0, { c: gl, e: 1.8, s: 5 }), 0, (i * TAU) / 12);
  },
  // Stazione Totale: asta bianca, giroscopio che tiene il cannocchiale, e il suo satellite
  totale(k, wc, gl) {
    for (let i = 0; i < 8; i++) k.cyl(0.023, 0.023, 0.18, 0, -0.78 + i * 0.18, 0, { c: i % 2 ? '#20262e' : '#f6f9fb', s: 10, p: 4 }).tor(0.0245, 0.0045, 0, -0.78 + i * 0.18, 0, { c: gl, rx: 1.57, s: 14, e: 1.8 });
    k.cyl(0, 0.024, 0.1, 0, -0.84, 0, { c: '#c8d0d8', rx: 3.14, mid: 1, s: 8 });
    k.box(0.12, 0.05, 0.12, 0, 0.66, 0, { c: '#20262e', p: 4 });
    for (const s of [-1, 1]) k.box(0.03, 0.26, 0.09, s * 0.115, 0.7, 0, { c: '#f6f9fb', p: 4 });
    k.cyl(0.066, 0.075, 0.24, 0, 0.87, 0, { c: '#f6f9fb', rx: 1.57, mid: 1, s: 18, p: 4 }).cyl(0.056, 0.056, 0.03, 0, 0.87, 0.125, { c: gl, rx: 1.57, mid: 1, s: 18, e: 2.2 }).cyl(0.05, 0.05, 0.03, 0, 0.87, -0.125, { c: '#ff9a3a', rx: 1.57, mid: 1, s: 16, e: 1.4 });
    k.tor(0.2, 0.009, 0, 0.87, 0, { c: gl, s: 36, e: 1.8 }).tor(0.23, 0.007, 0, 0.87, 0, { c: '#ffb04a', rx: 1.2, s: 36, e: 1.6 });
    k.box(0.06, 0.05, 0.06, 0, 1.2, 0, { c: '#f6f9fb' }).sph(0.018, 0, 1.18, 0, { c: '#ff4a3a', e: 2.6, s: 8 });
    for (const s of [-1, 1]) k.box(0.15, 0.008, 0.07, s * 0.115, 1.225, 0, { c: '#2f5fb0', p: 4, e: 0.5 });
  },
  // Chiave di Volta: grande, cromata, con ali di fata e un ingranaggio che fa da cuore
  volta(k, wc, gl) {
    const cr = { c: '#eef0f6', p: 4, e: 0.12 };
    k.box(0.06, 0.78, 0.034, 0, -0.28, 0, cr).box(0.026, 0.7, 0.042, 0, -0.24, 0, { c: gl, e: 1.3 }).box(0.066, 0.24, 0.042, 0, -0.24, 0, { c: '#7a3aa8' }).tor(0.055, 0.02, 0, -0.34, 0, { ...cr, s: 16 });
    k.cyl(0.13, 0.13, 0.044, 0, 0.58, 0, { ...cr, rx: 1.57, mid: 1, s: 22 }).cyl(0.075, 0.075, 0.054, 0, 0.56, 0, { c: '#e6b65a', rx: 1.57, mid: 1, s: 16, e: 0.3 }).cyl(0.04, 0.04, 0.06, 0, 0.56, 0, { c: gl, rx: 1.57, mid: 1, s: 12, e: 2 });
    for (let i = 0; i < 8; i++) k.at(0, 0.56, 0, 0, () => k.box(0.026, 0.028, 0.05, 0, 0.068, 0, { c: '#e6b65a', e: 0.3 }), 0, (i * TAU) / 8);
    for (const s of [-1, 1]) {
      k.box(0.075, 0.22, 0.044, s * 0.092, 0.64, 0, { ...cr, rz: s * -0.14 }).box(0.05, 0.07, 0.044, s * 0.086, 0.84, 0, { ...cr, rz: s * 0.5 });
      for (const [y, l, r] of [[0.52, 0.34, 0.5], [0.44, 0.24, 1.05]]) k.at(s * 0.1, y, -0.012, 0, () => k.sph(0.1, 0, l * 0.62, 0, { c: '#e8c8ff', kx: 0.62, ky: l * 7, kz: 0.06, e: 0.9, s: 14 }), 0, s * -r - s * 0.35);
    }
    k.sph(0.052, 0, 0.82, 0, { c: '#fff', e: 2.4, s: 12 });
    for (let i = 0; i < 5; i++) k.at(0, 0.82, 0, 0, () => k.cyl(0, 0.03, 0.15, 0, 0.02, 0, { c: gl, e: 2, s: 4 }), 0, (i * TAU) / 5 + 0.3);
  },
  // Radice di Luna: legno d'argento che in cima regge uno spicchio di luna, col cristallo sospeso
  radice(k, wc, gl) {
    const L = ['#b9bfd0', '#d5dae8', '#949cb4'],
      P = i => [0.024 * S(i * 1.7) + 0.008 * S(i * 3.1), -0.8 + i * 0.158, 0.022 * S(i * 1.2 + 1)];
    for (let i = 0; i < 10; i++) {
      const [x, y, z] = P(i),
        [X, Y, Z] = P(i + 1),
        r = 0.021 + i * 0.0015;
      k.cyl(r + 0.001, r, 0.166, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, { c: L[i % 3], s: 9, mid: 1, rz: -Math.atan2(X - x, 0.158), rx: Math.atan2(Z - z, 0.158) });
      if (i % 3 === 1) k.sph(r * 1.4, X, Y, Z, { c: L[(i + 1) % 3], ky: 0.8, s: 9 }).rock(0.013, X + 0.022, Y + 0.02, Z + 0.016, { c: gl, p: 0, e: 2 });
    }
    k.cyl(0.021, 0.01, 0.08, 0, -0.87, 0.016, { c: L[2], s: 9 });
    for (let i = 0; i < 6; i++) k.tor(0.028, 0.0075, 0.012, -0.12 + i * 0.04, 0.004, { c: i % 2 ? '#2f7a68' : '#256a5a', rx: 1.5, s: 14 });
    // la falce: tante perle di luce, grosse in mezzo e sottili alle punte
    for (let i = 0; i <= 26; i++) {
      const u = i / 26,
        a = 3.6 + u * 4.3;
      k.sph(0.014 + 0.036 * S(u * Math.PI), Math.cos(a) * 0.2 - 0.0, 1.06 + S(a) * 0.2, 0, { c: '#f2f6ff', e: 1.1, s: 10, kz: 0.8 });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.5,
        q = (r, y) => [Math.cos(a) * r, y, S(a) * r];
      ciocca(k, [q(0.014, 0.76), q(0.06, 0.8), q(0.05, 0.86), q(0.012, 0.9 + i * 0.01)], 0.019, { c: L[i % 3], onda: 0, n: 10 });
    }
    k.rock(0.075, 0, 1.06, 0, { c: gl, p: 0, e: 2.5 });
    for (let i = 0; i < 5; i++) k.rock(0.014, S(i * 2.2) * 0.27, 1.02 + 0.055 * i, Math.cos(i * 2.2) * 0.1, { c: i % 2 ? '#5affc8' : '#fff6d8', p: 0, e: 2.4 });
  },
  // chiave combinata: stelo sottile, occhio in fondo e forchetta in cima, d'acciaio cromato
  chiave(k, wc) {
    const c = { c: wc || '#c2cad2', p: 4 };
    k.cyl(0.019, 0.019, 0.5, 0, -0.16, 0, { ...c, s: 14, fz: 0.62 }).tor(0.036, 0.0125, 0, -0.195, 0, { ...c, s: 24 });
    k.cyl(0.033, 0.019, 0.07, 0, 0.32, 0, { ...c, s: 14, fz: 0.5 });
    for (const s of [-1, 1]) k.cyl(0.014, 0.022, 0.075, s * 0.038, 0.4, 0, { ...c, s: 12, rz: s * -0.12, fz: 0.75 }).sph(0.014, s * 0.0335, 0.476, 0, { ...c, s: 10, kz: 0.75 });
    k.tor(0.044, 0.0165, 0, 0.408, 0, { ...c, arc: Math.PI, rz: Math.PI, s: 22 });
  },
});

/* ---------- Cappelli ---------- */
const falda = (k, R, y, c, r = 0.165, h = 0.13, q = {}) => k.cyl(R, R * 0.985, 0.022, 0, y, 0, { c, s: 22, ...q }).cyl(r * 0.88, r, h, 0, y + 0.02, 0, { c, s: 16, ...q });
Object.assign(HATS, {
  paglia(k) {
    falda(k, 0.33, 1.785, '#d9b862', 0.165, 0.12);
    k.cyl(0.168, 0.17, 0.035, 0, 1.808, 0, { c: '#7f3a24', s: 16 }).tor(0.25, 0.008, 0, 1.808, 0, { c: '#b8964a', rx: 1.57 }).tor(0.32, 0.012, 0, 1.8, 0, { c: '#b8964a', rx: 1.57 });
  },
  // il visore di Mirk: tirato su sulla fronte, sempre acceso
  visore(k) {
    k.cyl(0.158, 0.158, 0.034, 0, 1.752, -0.012, { c: '#20262e', s: 22 }).box(0.25, 0.082, 0.05, 0, 1.742, 0.128, { c: '#e9eef2', p: 4 }).box(0.222, 0.05, 0.02, 0, 1.758, 0.155, { c: '#5ae0ff', e: 0.9 });
    k.box(0.05, 0.06, 0.09, 0.156, 1.735, 0.02, { c: '#e9eef2' }).cyl(0.01, 0.012, 0.13, 0.168, 1.78, -0.01, { c: '#20262e', s: 6 }).sph(0.018, 0.168, 1.92, -0.01, { c: '#ff9a3a', e: 2.6, s: 8 });
  },
  diadema(k, o) {
    k.tor(0.152, 0.01, 0, 1.775, -0.005, { c: '#f0d890', rx: 1.38, e: 0.3 });
    for (let i = -2; i < 3; i++) k.at(0, 1.775, 0, i * 0.24, () => k.cyl(0, 0.014, 0.075 - Math.abs(i) * 0.018, 0, 0.0, 0.152, { c: '#f0d890', s: 4, e: 0.4 }));
    k.rock(0.02, 0, 1.79, 0.155, { c: o.wg || '#fff', p: 0, e: 2 });
  },
  // il cerchietto della strega: rame sottile, una luna sulla fronte e uno smeraldo
  luna(k, o) {
    k.tor(0.1535, 0.0055, 0, 1.772, -0.006, { c: '#e09a60', rx: 1.36, s: 40, e: 0.25 });
    k.tor(0.026, 0.0062, 0, 1.832, 0.142, { c: '#ffe2b8', arc: 3.7, rz: 2.86, s: 20, e: 0.9 }).rock(0.0115, 0, 1.797, 0.152, { c: o.wg || '#5affc8', p: 0, e: 1.8 });
    for (const s of [-1, 1]) k.sph(0.0055, s * 0.05, 1.806, 0.142, { c: '#ffe2b8', s: 6, e: 0.7 }).sph(0.0045, s * 0.075, 1.803, 0.13, { c: o.wg || '#5affc8', s: 6, e: 1.2 });
  },
  cardinale(k, o) {
    if (o.ghost) {
      k.sph(0.165, 0, 1.68, -0.02, { c: '#7a1418', ky: 1.15 }).sph(0.135, 0, 1.67, 0.05, { c: '#0a070c' }).cyl(0.12, 0.3, 0.2, 0, 1.38, 0, { c: '#e8dcc8', s: 14 });
      for (const s of [-1, 1]) k.sph(0.022, s * 0.05, 1.69, 0.175, { c: o.eyes, e: 3, s: 6 });
    }
    falda(k, 0.42, 1.86, '#b02226', 0.17, 0.12);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.sph(0.03, s * 0.34, 1.8 - i * 0.11, 0.05, { c: '#f1c40f', s: 6 });
  },
  strega(k, o) {
    falda(k, 0.4, 1.8, '#2a1240', 0.165, 0.16);
    k.cyl(0.17, 0.172, 0.04, 0, 1.825, 0, { c: '#f1c40f', s: 16, e: 0.3 }).cyl(0.07, 0.145, 0.24, 0, 1.97, -0.02, { c: '#2a1240', rx: -0.18, s: 12 }).cyl(0.01, 0.07, 0.26, 0.02, 2.18, -0.09, { c: '#2a1240', rx: -0.75, s: 9 });
    k.cyl(0.05, 0.05, 0.02, 0, 1.9, 0.16, { c: '#ffd86a', rx: 1.4, mid: 1, e: 1.5, s: 14 });
  },
  bandana(k, o) {
    k.sph(0.158, 0, 1.73, -0.015, { c: '#8e2b24', ky: 0.95, kz: 1.03 }).tor(0.15, 0.022, 0, 1.755, 0, { c: '#a83a30', rx: 1.45 }).box(0.05, 0.16, 0.02, 0.05, 1.6, -0.17, { c: '#8e2b24', rz: 0.2 });
  },
  berretto(k, o) {
    k.sph(0.168, 0, 1.77, -0.015, { c: '#5a5248', ky: 0.6, kz: 1.05 }).box(0.2, 0.02, 0.12, 0, 1.765, 0.17, { c: '#453e36', rx: 0.15 });
  },
  basco(k) {
    k.cyl(0.2, 0.15, 0.075, 0.03, 1.8, -0.01, { c: '#7a2438', rz: -0.16, s: 18 }).sph(0.18, 0.04, 1.86, -0.01, { c: '#7a2438', ky: 0.28 }).cyl(0.01, 0.01, 0.05, 0.05, 1.9, 0, { c: '#7a2438', s: 5 });
  },
  // occhiali tondi, con le stanghette
  tondi(k) {
    for (const s of [-1, 1]) k.tor(0.041, 0.0052, s * 0.053, 1.684, 0.152, { c: '#4a2a1c', s: 24, ni: 1 }).box(0.006, 0.007, 0.15, s * 0.114, 1.692, 0.078, { c: '#4a2a1c', ry: s * -0.3, ni: 1 });
    k.box(0.024, 0.006, 0.006, 0, 1.69, 0.156, { c: '#4a2a1c', ni: 1 });
  },
  occhialini(k) {
    for (const s of [-1, 1]) k.tor(0.036, 0.006, s * 0.052, 1.687, 0.152, { c: '#c9a24a', s: 14 });
    k.box(0.03, 0.007, 0.007, 0, 1.69, 0.155, { c: '#c9a24a' });
  },
});

/* ---------- Sofia ---------- */
const BIANCO = { c: '#fbf6ee', ni: 1 };
// un viso dolce: ovale, occhi grandi con le ciglia, guance e labbra morbide
VISO.dolce = function (k, o, sk) {
  const da = k.C.length,
    G = (d, r) => Math.exp(-(d * d) / (r * r));
  modella(k, 0, 1.672, 0, 40, 34, v => {
    const { x, y, z } = v,
      g = clamp(-y - 0.08),
      av = clamp(z * 1.5);
    // si stringe piano verso il mento; dietro resta tondo
    let X = x * 0.1365 * (1 - g ** 1.7 * 0.42),
      Y = y * (y > 0 ? 0.166 : 0.147),
      Z = z * (z > 0 ? 0.1345 : 0.142) * (1 - g ** 2 * 0.2 * av) + g * av * 0.004;
    // orbite, zigomi, naso all'insu', labbra e mento
    Z -= 0.0065 * G(Math.abs(X) - 0.05, 0.03) * G(Y - 0.012, 0.022) * av;
    Z += 0.0045 * G(Math.abs(X) - 0.068, 0.03) * G(Y + 0.036, 0.024) * av;
    Z += av * (0.0155 * G(X, 0.0115) * G(Y + 0.0335, 0.0125) + 0.0075 * G(X, 0.0095) * G(Y + 0.008, 0.022));
    Z += av * (0.0062 * G(X, 0.021) * G(Y + 0.0815, 0.0125) + 0.0075 * G(X, 0.026) * G(Y + 0.124, 0.017));
    v.set(X, Y, Z);
  }, { c: sk });
  // guance e punta del naso appena rosate
  sfuma(k, da, (x, y, z) => z > 0.03 && ['#ee8478', 0.5 * G(Math.abs(x) - 0.072, 0.026) * G(y - 1.634, 0.017) + 0.16 * G(x, 0.012) * G(y - 1.638, 0.01)]);
  for (const s of [-1, 1]) {
    k.at(s * 0.0495, 1.679, 0.1185, s * 0.27, () => {
      k.sph(0.0315, 0, 0, 0, { ...BIANCO, ky: 0.8, kz: 0.36, s: 20 });
      // iride: bordo scuro, verde, luce in basso; poi pupilla e due riflessi
      const x = s * -0.0015;
      k.sph(0.0242, x, 0, 0.0048, { c: o.iride?.[0] || '#0f3a24', ky: 1.02, kz: 0.36, s: 18, ni: 1 }).sph(0.021, x, -0.0008, 0.0072, { c: o.eyes, ky: 1.02, kz: 0.36, s: 18, ni: 1, e: 0.12 }).sph(0.0136, x, -0.0085, 0.0098, { c: o.iride?.[1] || '#86eaa0', ky: 0.58, kz: 0.36, s: 14, ni: 1, e: 0.18 });
      k.sph(0.0102, x, 0.001, 0.0116, { c: '#0b1410', kz: 0.4, s: 12, ni: 1 }).sph(0.006, x + 0.0078, 0.0085, 0.0148, { c: '#ffffff', kz: 0.5, e: 0.9, s: 9, ni: 1 }).sph(0.003, x - 0.0072, -0.008, 0.0142, { c: '#ffffff', kz: 0.5, e: 0.6, s: 7, ni: 1 });
      // la palpebra scende un poco: sguardo morbido
      k.sph(0.0335, 0, 0.0115, -0.0012, { c: '#e8b094', ky: 0.5, kz: 0.42, s: 18, ni: 1 });
      // riga di ciglia, piu' spessa e all'insu' verso l'esterno
      for (let i = -4; i < 5; i++) {
        const u = i / 4;
        k.box(0.0098, 0.0042 + (u * s + 1) * 0.0016, 0.007, u * 0.0305, 0.0178 - u * u * 0.0088 + (u * s > 0.6 ? 0.0015 : 0), 0.0112 - u * u * 0.0055, { c: '#34130c', rz: -u * 0.58, mid: 1, ni: 1 });
      }
      for (const [x, y, r, l] of [[0.0315, 0.0105, -1.12, 0.0165], [0.0285, 0.0148, -0.86, 0.0145], [0.0235, 0.0185, -0.6, 0.0115], [0.0165, 0.0208, -0.35, 0.0085]]) k.cyl(0, 0.0028, l, s * x, y, 0.008, { c: '#34130c', rz: s * r, s: 5, ni: 1 });
    });
    // sopracciglia sottili ad arco
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      k.box(0.0112, 0.0056 - u * 0.003, 0.006, s * (0.026 + u * 0.047), 1.7205 + S(u * 2.5) * 0.0065 - u * 0.002, 0.1312 - u * u * 0.022, { c: o.ciglia || '#8c3a1c', rz: s * (0.32 - u * 0.85), ry: s * (0.12 + u * 0.6), mid: 1, ni: 1 });
    }
    k.sph(0.025, s * 0.132, 1.655, -0.008, { c: sk, kx: 0.45, s: 12 }).sph(0.007, s * 0.137, 1.624, 0.002, { c: o.wg || '#5affc8', s: 9, e: 1.2 });
    // labbra: l'arco di sopra, il sorriso agli angoli
    if (!o.sorriso) k.sph(0.0118, s * 0.0085, 1.5945, 0.1258, { c: '#c6444f', ky: 0.4, kz: 0.42, rz: s * -0.2, ry: s * 0.25, s: 14, ni: 1 }).sph(0.004, s * 0.0205, 1.5945, 0.121, { c: '#b23c48', ky: 0.55, kz: 0.5, rz: s * 0.6, s: 8, ni: 1 });
  }
  if (o.sorriso) {
    // un sorriso aperto, coi denti
    const N = 14,
      X = u => u * 0.0268,
      su = u => 1.5945 + u * u * 0.0062 - 0.0008 * G(u, 0.2),
      giu = u => 1.5945 + u * u * 0.0062 - 0.0135 * (1 - u * u) ** 0.8,
      Z = u => 0.1296 - u * u * 0.0105;
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 - 1,
        q = { rz: Math.atan(u * 0.46), ry: u * 0.7, mid: 1, ni: 1 },
        h = su(u) - giu(u);
      k.box(0.0046, h + 0.001, 0.003, X(u), (su(u) + giu(u)) / 2, Z(u) - 0.0014, { c: '#6a1f28', ry: u * 0.7, mid: 1, ni: 1 }).box(0.0046, h * 0.72, 0.003, X(u), su(u) - h * 0.38, Z(u) - 0.0004, { c: '#fffaf2', ry: u * 0.7, mid: 1, ni: 1, e: 0.12 });
      k.box(0.005, 0.0046 - u * u * 0.0022, 0.0048, X(u), su(u) + 0.0018, Z(u), { c: '#b8474f', ...q }).box(0.005, 0.0054 - u * u * 0.003, 0.0052, X(u), giu(u) - 0.0016, Z(u), { c: '#d4636a', ...q, rz: Math.atan(u * 1.3) });
    }
    return;
  }
  k.sph(0.0158, 0, 1.5868, 0.1246, { c: '#dd646b', ky: 0.42, kz: 0.42, s: 16, ni: 1 }).box(0.034, 0.0016, 0.004, 0, 1.591, 0.1292, { c: '#8a2a36', mid: 1, ni: 1 }).sph(0.004, 0.004, 1.5875, 0.1308, { c: '#f8b0ae', ky: 0.35, kz: 0.3, s: 8, ni: 1 });
};
// capelli lisci e lunghi fino in vita, con la riga in mezzo
function lisci(k, o) {
  const L = [o.hair, o.ciocche || o.hair],
    g = o.bulk;
  for (const s of [-1, 1]) {
    // dalla riga alle tempie
    for (let i = 0; i < 5; i++) {
      const z = 0.082 - i * 0.036,
        h = Math.sqrt(Math.max(0.002, 0.0252 - (z + 0.026) ** 2));
      ciocca(k, [[0.004 * s, 1.722 + h * 1.04, z], [s * h * 0.55, 1.722 + h * 0.93, z], [s * h * 0.96, 1.722 + h * 0.36, z - 0.006], [s * (h + 0.006), 1.64, z - 0.014], [s * (h + 0.004), 1.54, z - 0.02]], 0.036, { c: L[i % 2], onda: 0, n: 10 });
    }
    // davanti alle spalle: due ciocche dritte per lato
    for (let i = 0; i < 2; i++) ciocca(k, [[s * (0.142 - i * 0.004), 1.7, 0.04 - i * 0.045], [s * (0.15 + i * 0.004), 1.56, 0.044 - i * 0.04], [s * (0.15 * (0.4 + g * 0.6)), 1.4, 0.1 - i * 0.03], [s * (0.128 - i * 0.012), 1.14 - i * 0.03, 0.125 - i * 0.012]], 0.034, { c: L[i], onda: 0.002, n: 11 });
  }
  // la cascata sulla schiena: dritta, compatta, finita in punta
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.35,
      x = S(a),
      z = -Math.cos(a);
    ciocca(k, [[x * 0.12, 1.79, -0.026 + z * 0.11], [x * 0.15, 1.62, -0.03 + z * 0.128], [x * 0.165, 1.4, -0.05 + z * 0.13], [x * 0.155, 1.18, -0.06 + z * 0.125], [x * 0.14, 1.0 - 0.02 * (i % 2), -0.062 + z * 0.115]], 0.052, { c: L[i % 2], onda: 0.003, n: 11 });
  }
}
// capelli lunghi e mossi: calotta, riga di lato, ciocche fino alla vita e due che scendono davanti
function mossi(k, o) {
  const L = [o.hair, o.ciocche || o.hair, o.ombra || o.hair],
    g = o.bulk,
    lerpP = y => Math.max(0, Math.min(1, (1.6 - y) / 0.3)),
    dietro = y => {
      const t = lerpP(y);
      return [[3, 1 - t], [2, t * 0.55], [14, t * 0.45]];
    },
    davanti = y => {
      const t = lerpP(y);
      return [[3, 1 - t], [2, t]];
    };
  k.sph(0.15, 0, 1.722, -0.026, { c: L[2], ky: 1.02, kz: 1.0, s: 22 });
  // dalla riga verso i lati, sopra la calotta
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = 0.088 - i * 0.034,
        h = Math.sqrt(Math.max(0.002, 0.0246 - (z + 0.026) ** 2));
      ciocca(k, [[0.026, 1.722 + h * 1.03, z], [0.026 + s * h * 0.55, 1.722 + h * 0.93, z - 0.004], [0.004 + s * h * 0.97, 1.722 + h * 0.42, z - 0.012], [s * (h + 0.006), 1.7 - (i < 2 ? 0.03 : 0.05), z - 0.022 - i * 0.004]], 0.031, { c: L[(i + (s > 0)) % 2], onda: 0.003, n: 8 });
    }
  // la cascata sulla schiena
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < (j ? 8 : 9); i++) {
      const a = ((i - (j ? 3.5 : 4)) / 4) * (j ? 1.22 : 1.5),
        x = Math.sin(a),
        z = -Math.cos(a),
        R = 0.128 - j * 0.014,
        fondo = 1.0 + Math.abs(a) * 0.05 + ((i * 7 + j * 3) % 4) * 0.024 - j * 0.03,
        m = 0.165 * g + j * 0.018;
      ciocca(k, [[x * R, 1.775 - j * 0.03, z * R - 0.02], [x * (R + 0.026), 1.6, z * (R + 0.02) - 0.022], [x * (m + 0.03), 1.42, z * (m - 0.012) - 0.03], [x * (m + 0.025), 1.2, z * (m + 0.012) - 0.028], [x * (m - 0.01), fondo, z * (m + 0.004) - 0.024]], 0.041 - j * 0.004, { c: L[(i * 2 + j) % 3], onda: 0.02, giri: 2.5 + (i % 3) * 0.3, fase: i * 1.7 + j, pesi: dietro });
    }
  // davanti: incorniciano il viso e scendono sul petto
  for (const s of [-1, 1]) {
    const d = s > 0 ? 0 : 0.035;
    ciocca(k, [[s * 0.108, 1.79, 0.07], [s * 0.15, 1.67, 0.062], [s * 0.156, 1.53, 0.058], [s * 0.14, 1.4, 0.112 * g + 0.022], [s * 0.114, 1.24, 0.182 * g], [s * 0.12, 1.03 + d, 0.176 * g]], 0.04, { c: L[1], onda: 0.026, giri: 2.9, fase: s, pesi: davanti, n: 20 });
    ciocca(k, [[s * 0.124, 1.78, 0.035], [s * 0.166, 1.63, 0.03], [s * 0.182, 1.48, 0.036], [s * 0.186, 1.38, 0.09 * g], [s * 0.164, 1.24, 0.145 * g], [s * 0.158, 1.08 - d, 0.14 * g]], 0.042, { c: L[0], onda: 0.026, giri: 2.6, fase: s * 2, pesi: davanti, n: 20 });
    ciocca(k, [[s * 0.122, 1.76, 0.0], [s * 0.172, 1.6, -0.005], [s * 0.198, 1.45, -0.01], [s * 0.212, 1.32, 0.03], [s * 0.2, 1.17 + d, 0.05]], 0.04, { c: L[2], onda: 0.024, giri: 2.3, fase: s * 3, pesi: davanti, n: 18 });
  }
  // la frangia parte dalla riga e scivola di lato, piu' piena a destra
  for (const [s, L2] of [[1, [[0.05, 1.835, 0.128], [0.098, 1.776, 0.128], [0.138, 1.69, 0.092], [0.146, 1.6, 0.082], [0.136, 1.52, 0.096]]], [-1, [[-0.03, 1.846, 0.124], [-0.088, 1.796, 0.128], [-0.134, 1.7, 0.094], [-0.146, 1.6, 0.082], [-0.134, 1.5, 0.1]]]]) {
    ciocca(k, [[0.026, 1.872, 0.06], ...L2], 0.03, { c: L[1], onda: 0.009, giri: 1.7, fase: s, n: 16 });
    ciocca(k, [[0.026, 1.868, 0.045], ...L2.map(([x, y, z]) => [x * 1.05, y + 0.02, z - 0.02])], 0.032, { c: L[0], onda: 0.008, giri: 1.6, fase: s + 1, n: 16 });
  }
}
// l'abito: corpetto con i lacci di rame, maniche ampie, orlo di stelle, boccette alla cintura
function strega(k, o, g) {
  const rame = '#e09a60',
    L = o.skirt || 0.7,
    R = y => 0.17 * g + ((0.98 - y) / L) * L * 0.22 * (o.gonna || 1) * g;
  k.b(2, () => {
    k.cyl(0.196 * g, 0.163 * g, 0.21, 0, 1.03, 0.002, { c: o.corpetto, fz: 0.7, s: 20 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.05, 0.006, 0.006, 0, 1.065 + i * 0.043, 0.131 * g + i * 0.0035, { c: rame, rz: s * 0.62, mid: 1, e: 0.2 });
    // scollo e spilla
    k.sph(0.1 * g, 0, 1.43, 0.05 * g, { c: o.skin, ky: 0.62, kz: 0.92, s: 20 });
    k.tor(0.066, 0.003, 0, 1.462, 0.09 * g, { c: rame, rx: 0.55, s: 28, arc: 3.14, rz: 3.14, e: 0.3 }).rock(0.013, 0, 1.4, 0.15 * g, { c: o.wg || '#5affc8', p: 0, e: 1.6 });
  });
  k.b(1, () => {
    k.tor(0.176 * g, 0.012, 0, 0.965, 0, { c: rame, rx: 1.5, fz: 1, s: 28 });
    // boccette
    for (const [a, c] of [[0.75, '#5affc8'], [1.12, '#c88aff'], [-0.95, '#ff9a5a']]) k.at(S(a) * 0.178 * g, 0.835, Math.cos(a) * 0.15 * g, a, () => k.sph(0.026, 0, 0.026, 0.012, { c, e: 0.9, s: 10 }).cyl(0.009, 0.012, 0.03, 0, 0.046, 0.012, { c: '#dcefe8', s: 7 }).cyl(0.011, 0.011, 0.014, 0, 0.074, 0.012, { c: '#8a5a34', s: 7 }));
    // stelline ricamate sulla gonna
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        y = 0.98 - L * (0.42 + 0.53 * ((i * 0.618) % 1)),
        r = R(y) + 0.004;
      if (Math.abs(S(a / 2)) < 0.05) continue;
      k.at(S(a) * r, y, Math.cos(a) * r * 0.82, a, () => k.box(0.016, 0.0035, 0.003, 0, 0, 0, { c: '#ffe2b8', mid: 1, e: 0.9 }).box(0.0035, 0.016, 0.003, 0, 0, 0, { c: '#ffe2b8', mid: 1, e: 0.9 }));
    }
  });
  for (const s of [-1, 1])
    k.b(s > 0 ? 5 : 7, () => k.cyl(0.056 * g, 0.108 * g, 0.2, s * 0.25, 0.915, -0.006, { c: o.coat, s: 14, open: 1 }).cyl(0.052 * g, 0.1 * g, 0.19, s * 0.25, 0.922, -0.006, { c: o.corpetto, s: 14, open: 1 }).tor(0.107 * g, 0.005, s * 0.25, 0.917, -0.006, { c: rame, rx: 1.57, s: 20, e: 0.25 }));
}

// l'abito da sposa: corpetto di raso, orlo di pizzo, ricami d'oro e un filo di perle
function abito(k, o, g) {
  const raso = '#fffaf2',
    pizzo = { c: '#f4e8d2', ni: 1 },
    oro = { c: '#e8c884', ni: 1, e: 0.35, mid: 1 },
    L = o.skirt,
    R = y => 0.17 * g + (0.98 - y) * 0.22 * o.gonna * g;
  k.b(2, () => {
    k.cyl(0.2 * g, 0.163 * g, 0.24, 0, 1.03, 0.004, { c: raso, fz: 0.72, s: 22 }).sph(0.196 * g, 0, 1.285, 0.022, { c: raso, ky: 0.5, kz: 0.74, s: 24 });
    // orlo a smerli sullo scollo, tutt'intorno
    for (let i = 0; i < 30; i++) {
      const a = (i * TAU) / 30,
        av = Math.max(0, Math.cos(a));
      k.sph(0.0165, S(a) * 0.192 * g, 1.352 + av * (0.012 - 0.02 * Math.exp(-((a > 3.14 ? a - TAU : a) ** 2) / 0.03)), 0.012 + Math.cos(a) * 0.142 * g, { ...pizzo, ky: 0.8, s: 8 });
    }
    // bottoncini di perla e due rami ricamati
    for (let i = 0; i < 6; i++) k.sph(0.0075, 0, 1.06 + i * 0.042, 0.128 * g + i * 0.0052, { c: '#fff6e6', e: 0.25, s: 8, ni: 1 });
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const y = 1.05 + i * 0.036,
          a = s * (0.3 + 0.09 * i);
        k.at(S(a) * (0.168 + i * 0.005) * g, y, 0.004 + Math.cos(a) * (0.126 + i * 0.0035) * g, a, () => k.box(0.03, 0.005, 0.004, 0, 0, 0, { ...oro, rz: s * 0.9 }).box(0.018, 0.005, 0.004, s * 0.008, 0.014, 0, { ...oro, rz: s * -0.3 }));
      }
    // filo di perle
    for (let i = -6; i < 7; i++) k.sph(0.0085, S(i * 0.2) * 0.083, 1.487 - Math.cos(i * 0.2) * 0.022, 0.012 + Math.cos(i * 0.2) * 0.082, { c: '#fff8ee', e: 0.25, s: 8, ni: 1 });
  });
  k.b(1, () => {
    // fascia in vita, stelle sulla gonna e pizzo sull'orlo
    k.tor(0.174 * g, 0.011, 0, 1, 0, { c: '#e8c884', rx: 1.57, fz: 1, s: 28, e: 0.2 });
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4,
        y = 0.98 - L * (0.3 + 0.64 * ((i * 0.618) % 1)),
        r = R(y) + 0.005;
      k.at(S(a) * r, y, Math.cos(a) * r * 0.82, a, () => k.box(0.017, 0.0036, 0.003, 0, 0, 0, oro).box(0.0036, 0.017, 0.003, 0, 0, 0, oro));
    }
    const yo = 0.98 - L + 0.012,
      ro = R(yo);
    for (let i = 0; i < 44; i++) k.sph(0.021, S((i * TAU) / 44) * ro, yo, Math.cos((i * TAU) / 44) * ro * 0.82, { ...pizzo, ky: 0.7, s: 7 });
  });
}

/* ---------- Fabri ---------- */
// un viso deciso: mascella squadrata, naso dritto, barba corta e curata
VISO.fiero = function (k, o, sk) {
  const da = k.C.length,
    G = (d, r) => Math.exp(-(d * d) / (r * r)),
    liscio = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    // dove cresce la barba: basette, mascella, mento e baffi; libere le guance e la bocca
    barba = (x, y, z) => {
      const X = Math.abs(x),
        orlo = 1.578 + liscio(0.045, 0.118, X) * 0.066;
      let b = liscio(orlo + 0.007, orlo - 0.007, y) * liscio(-0.055, -0.02, z);
      if (z > 0.08) b = Math.max(b, liscio(0.041, 0.031, X) * liscio(1.6225, 1.6165, y) * liscio(1.603, 1.609, y), liscio(0.0095, 0.004, Math.abs(X - 0.0385)) * liscio(1.619, 1.61, y));
      // il labbro resta scoperto
      return b * (1 - G(X, 0.0245) * G(y - 1.593, 0.0115) * (z > 0.08 ? 1 : 0));
    };
  modella(k, 0, 1.672, 0, 56, 48, v => {
    const { x, y, z } = v,
      g = clamp(-y - 0.12),
      av = clamp(z * 1.5);
    let X = x * 0.139 * (1 - g ** 2.1 * 0.4),
      Y = y * (y > 0 ? 0.168 : 0.155),
      Z = z * (z > 0 ? 0.134 : 0.145) * (1 - g ** 2 * 0.16 * av) + g * av * 0.008;
    // l'angolo della mascella, le arcate, gli zigomi
    X += Math.sign(X) * 0.0085 * G(Y + 0.083, 0.034) * G(Z - 0.03, 0.05);
    Z += 0.0055 * G(Math.abs(X) - 0.047, 0.032) * G(Y - 0.047, 0.013) * av;
    Z -= 0.0105 * G(Math.abs(X) - 0.049, 0.028) * G(Y - 0.012, 0.02) * av;
    Z += 0.0045 * G(Math.abs(X) - 0.074, 0.026) * G(Y + 0.026, 0.02) * av;
    // naso dritto, bocca, mento
    Z += av * (0.0205 * G(X, 0.0135) * G(Y + 0.0335, 0.0145) + 0.0135 * G(X, 0.0105) * G(Y + 0.004, 0.028) + 0.006 * G(Math.abs(X) - 0.0135, 0.007) * G(Y + 0.038, 0.009));
    Z += av * (0.005 * G(X, 0.026) * G(Y + 0.081, 0.013) + 0.0125 * G(X, 0.031) * G(Y + 0.131, 0.022));
    const b = barba(X, Y + 1.672, Z) * 0.0032 * (o.folta || 1);
    v.set(X * (1 + b * 8), Y - b * 0.6, Z + (Z > 0 ? b : 0));
  }, { c: sk });
  // barba, rasatura sfumata ai lati e un po' di sole sulle guance
  const H = o.barba || o.hair;
  sfuma(k, da, (x, y, z) => {
    const b = Math.min(1, barba(x, y, z) * (o.folta ? 2 : 1));
    if (b > 0.02) return [H, b * 0.95];
    if (o.hs === 'calvo') return z > 0.05 && ['#c8674e', 0.26 * G(Math.abs(x) - 0.078, 0.024) * G(y - 1.642, 0.016) + 0.16 * G(x, 0.013) * G(y - 1.638, 0.012)];
    // la sfumatura: bassa sulla nuca, davanti alle orecchie, alta sulla fronte
    const linea = 1.55 + liscio(-0.09, 0, z) * 0.092 + liscio(0.04, 0.082, z) * 0.13 - 0.012 * G(Math.abs(x) - 0.075, 0.02) * (z > 0.05 ? 1 : 0),
      t = liscio(linea - 0.012, linea + (z > 0.06 ? 0.006 : 0.05), y);
    if (t > 0.02) return [o.hair, t * 0.96];
    return z > 0.05 && ['#c8674e', 0.26 * G(Math.abs(x) - 0.078, 0.024) * G(y - 1.642, 0.016) + 0.16 * G(x, 0.013) * G(y - 1.638, 0.012)];
  });
  for (const s of [-1, 1]) {
    k.at(s * 0.0495, 1.682, 0.1165, s * 0.27, () => {
      k.sph(0.0262, 0, 0, 0, { ...BIANCO, ky: 0.62, kz: 0.38, s: 20 });
      const x = s * -0.001;
      k.sph(0.0168, x, 0.0006, 0.0052, { c: o.iride?.[0] || '#1c0e08', kz: 0.36, ky: 0.96, s: 16, ni: 1 }).sph(0.0146, x, 0, 0.0068, { c: o.eyes || '#54300f', kz: 0.36, ky: 0.96, s: 16, ni: 1, e: 0.1 }).sph(0.009, x, -0.0058, 0.0088, { c: o.iride?.[1] || '#7d4a24', ky: 0.5, kz: 0.36, s: 12, ni: 1, e: 0.15 });
      k.sph(0.0074, x, 0.0008, 0.0098, { c: '#0c0806', kz: 0.4, s: 11, ni: 1 }).sph(0.004, x + 0.0052, 0.0055, 0.0122, { c: '#ffffff', kz: 0.5, e: 0.9, s: 8, ni: 1 });
      // palpebra bassa, sguardo sicuro
      k.sph(0.0285, 0, 0.0118, -0.0012, { c: sk, ky: 0.48, kz: 0.44, s: 18, ni: 1 }).sph(0.0275, 0, -0.0155, -0.002, { c: sk, ky: 0.36, kz: 0.4, s: 16, ni: 1 });
      for (let i = -3; i < 4; i++) {
        const u = i / 3;
        k.box(0.0098, 0.0036, 0.006, u * 0.0235, 0.0098 - u * u * 0.0052, 0.0108 - u * u * 0.005, { c: '#1a0f0a', rz: -u * 0.42, mid: 1, ni: 1 });
      }
    });
    // sopracciglia folte e dritte, più alte verso le tempie
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      k.box(0.0125, 0.0135 - u * 0.0075, 0.009, s * (0.021 + u * 0.058), 1.712 + u * 0.0135 - Math.max(0, u - 0.7) * 0.035, 0.1345 - u * u * 0.029, { c: H, rz: s * (0.24 - Math.max(0, u - 0.6) * 1.5), ry: s * (0.1 + u * 0.62), mid: 1, ni: 1 });
    }
    k.sph(0.029, s * 0.139, 1.662, -0.008, { c: sk, kx: 0.42, ky: 1.2, kz: 0.85, rx: -0.15, s: 14 }).sph(0.019, s * 0.1465, 1.665, -0.004, { c: '#a8674a', kx: 0.36, ky: 1.2, kz: 0.8, rx: -0.15, s: 12, ni: 1 }).sph(0.0095, s * 0.1495, 1.6565, -0.001, { c: sk, kx: 0.4, s: 9, ni: 1 });
  }
  // labbra chiuse, con mezzo sorriso da una parte
  k.sph(0.0185, 0, 1.5895, 0.1245, { c: '#b4644f', ky: 0.3, kz: 0.42, s: 16, ni: 1 }).sph(0.018, 0, 1.5965, 0.1245, { c: '#9c5040', ky: 0.22, kz: 0.42, s: 16, ni: 1 });
  for (let i = -3; i < 4; i++) k.box(0.0088, 0.0021, 0.004, i * 0.0072, 1.5935 + (i > 0 ? i * i * 0.0006 : i * i * 0.0001), 0.1318 - i * i * 0.0007, { c: '#4a2018', rz: i > 0 ? i * 0.15 : 0, mid: 1, ni: 1 });
};
// capelli corti ai lati e più lunghi sopra, portati indietro
function sfumati(k, o) {
  const L = [o.hair, o.ciocche || o.hair];
  k.sph(0.134, 0, 1.733, -0.024, { c: o.hair, ky: 0.96, kz: 1.0, s: 26 });
  for (let r = 0; r < 4; r++)
    for (let i = -3; i <= 3; i++) {
      const u = i / 3,
        x = u * (0.098 - r * 0.006) + (r % 2 ? 0.012 : 0),
        z = 0.098 - r * 0.052 - u * u * 0.034,
        y = 1.808 + r * 0.02 - u * u * (0.026 + r * 0.008) - Math.max(0, r - 2) * 0.022,
        su = (0.05 - r * 0.009) * (1 - u * u * 0.45);
      ciocca(k, [[x, y - 0.012, z], [x * 1.02 + 0.006, y + su * 0.8, z + 0.006 - r * 0.004], [x * 1.0 + 0.014, y + su, z - 0.035], [x * 0.94 + 0.02, y + su * 0.55 - r * 0.012, z - 0.085]], 0.029, { c: L[(i + r + 8) % 2], onda: 0.002, n: 9 });
    }
}
// il giaccone da caccia: code aperte, collo di pelliccia grigia, spallaccio, cinghie e frecce che brillano
function caccia(k, o, g) {
  const cuoio = '#5b3a26',
    luce = o.wg || '#4dffa6',
    ferro = '#7c8892',
    pelo = ['#6f757e', '#585d66', '#878d96'],
    pesi = v => {
      const t = clamp(-v.y / 0.62 + 0.5) * 0.62,
        r = clamp(0.5 + v.x / 0.3);
      return [[1, 1 - t], [8, t * r], [10, t * (1 - r)]];
    };
  // le code: aperte davanti, foderate
  k.b(1, () => {
    for (const [d, c] of [[0, o.coat], [-0.008, o.fodera]]) {
      const q = new THREE.CylinderGeometry(0.178 * g + d, 0.285 * g + d, 0.62, 22, 5, true, 0.62, TAU - 1.24);
      if (d) q.scale(-1, 1, 1);
      k.add(q.toNonIndexed(), 1, 1, 0.84, 0, 0.67, 0, { c, w: pesi, ni: d ? 1 : 0 });
    }
    k.cyl(0.18 * g, 0.182 * g, 0.05, 0, 0.955, 0, { c: cuoio, fz: 0.8, s: 20 }).box(0.06, 0.056, 0.02, 0, 0.952, 0.147 * g, { c: ferro });
    // coltello e borsellino
    k.box(0.05, 0.1, 0.075, -0.176 * g, 0.85, 0.055, { c: cuoio, ry: -0.6 }).box(0.03, 0.19, 0.02, 0.178 * g, 0.78, 0.07, { c: '#2a211d', ry: 0.9, rz: 0.12 }).cyl(0.012, 0.012, 0.08, 0.172 * g, 0.965, 0.075, { c: ferro, s: 7, rz: 0.12 });
  });
  k.b(2, () => {
    // maglia sotto, giacca incrociata sopra, bordi d'acciaio
    k.box(0.15 * g, 0.4, 0.02, 0, 1.03, 0.139 * g, { c: '#1c2022', rx: 0.06 });
    for (const s of [-1, 1]) k.box(0.085 * g, 0.43, 0.026, s * 0.094 * g, 1.01, 0.139 * g, { c: o.coat, rx: 0.07, rz: s * -0.1 }).box(0.01, 0.43, 0.03, s * 0.052 * g, 1.01, 0.142 * g, { c: ferro, rx: 0.07, rz: s * -0.1 });
    // bandoliera di traverso, con la spilla a testa di gatto
    k.box(0.042, 0.56, 0.018, 0, 0.995, 0.163 * g, { c: cuoio, rz: 0.62, rx: 0.03 }).box(0.042, 0.56, 0.018, 0, 0.995, -0.157 * g, { c: cuoio, rz: -0.62 });
    k.at(0.02, 1.235, 0.176 * g, 0, () => {
      k.sph(0.024, 0, 0, 0, { c: '#c3ccd3', ky: 0.86, kz: 0.42, s: 14 });
      for (const s of [-1, 1]) k.cyl(0, 0.0105, 0.022, s * 0.0145, 0.012, 0, { c: '#c3ccd3', rz: s * -0.25, s: 4, fz: 0.5 }).sph(0.0042, s * 0.009, 0.002, 0.0095, { c: luce, e: 1.8, s: 7, ni: 1 });
    });
    // sciarpa smeraldo e collo di pelliccia
    k.tor(0.094, 0.031, 0, 1.472, 0.004, { c: o.fodera, rx: 1.45, s: 24 }).tor(0.088, 0.024, 0, 1.503, -0.004, { c: o.sciarpa, rx: 1.7, s: 24 });
    for (let i = 0; i < 15; i++) {
      const a = 0.66 + (i / 14) * (TAU - 1.32);
      k.sph(0.05, S(a) * 0.142 * (0.6 + g * 0.4), 1.458, Math.cos(a) * 0.118 - 0.004, { c: pelo[1], ky: 0.86, s: 10 });
    }
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 20; i++) {
        const a = 0.6 + ((i + (j % 2) * 0.5) / 20) * (TAU - 1.2),
          R = 0.13 + j * 0.02,
          y = 1.5 - j * 0.022 + 0.004 * S(i * 2.3),
          s = S(a),
          z = Math.cos(a) * 0.84;
        ciocca(k, [[s * R, y, z * R - 0.004], [s * (R + 0.034), y + 0.002, z * (R + 0.034) - 0.004], [s * (R + 0.056), y - 0.034 - 0.008 * S(i * 1.7 + j), z * (R + 0.054) - 0.004]], 0.024, { c: pelo[(i * 2 + j) % 3], onda: 0, n: 3, ni: j < 3 || i % 2 });
      }
    // faretra
    k.at(-0.045, 1.22, -0.215 * g, 0, () => {
      k.cyl(0.066, 0.052, 0.5, 0, -0.27, 0, { c: '#2a211d', s: 12 }).tor(0.066, 0.009, 0, 0.225, 0, { c: ferro, rx: 1.57, s: 18 }).tor(0.06, 0.007, 0, 0, 0, { c: ferro, rx: 1.57, s: 18 });
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6,
          x = S(a) * 0.034,
          z = Math.cos(a) * 0.034;
        k.cyl(0.0045, 0.0045, 0.2, x, 0.18, z, { c: '#2a2c30', s: 5 }).at(x, 0.315 + (i % 2) * 0.025, z, a, () => k.box(0.034, 0.075, 0.004, 0, 0, 0, { c: i % 3 ? luce : '#eef4f0', mid: 1, e: i % 3 ? 0.9 : 0.1 }).box(0.004, 0.075, 0.034, 0, 0, 0, { c: i % 3 ? luce : '#eef4f0', mid: 1, e: i % 3 ? 0.9 : 0.1 }));
      }
    }, 0, 0.42);
  });
  // spallaccio a piastre sul braccio dell'arco, bracciali di cuoio
  k.b(4, () => {
    for (let i = 0; i < 3; i++) k.sph((0.1 - i * 0.008) * g, 0.247 + i * 0.012, 1.432 - i * 0.052, 0, { c: i % 2 ? '#3d444a' : '#2a2f34', ky: 0.62, s: 16 }).tor((0.0975 - i * 0.008) * g, 0.0055, 0.248 + i * 0.012, 1.416 - i * 0.052, 0, { c: ferro, rx: 1.57, s: 20 });
  });
  for (const s of [-1, 1])
    k.b(s > 0 ? 5 : 7, () => {
      k.cyl(0.063 * g, 0.054 * g, 0.17, s * 0.25, 0.925, 0, { c: cuoio, s: 12 });
      for (let i = 0; i < 2; i++) k.tor((0.0585 + i * 0.0035) * g, 0.006, s * 0.25, 0.955 + i * 0.09, 0, { c: ferro, rx: 1.57, s: 16 });
      if (s > 0) k.box(0.012, 0.11, 0.012, 0.25 + 0.057 * g, 0.955, 0, { c: luce, e: 1.4 });
    });
  // stivali alti con le fibbie
  for (const [b, s] of [[9, 1], [11, -1]]) k.b(b, () => { for (let i = 0; i < 3; i++) k.tor((0.0625 + i * 0.004) * g, 0.006, s * 0.105, 0.17 + i * 0.09, 0, { c: i === 1 ? ferro : cuoio, rx: 1.57, s: 14 }); });
}

/* ---------- Elly ---------- */
// capelli castani lunghissimi: riga in mezzo, radici lisce, onde larghe e punte schiarite dal sole
function chioma(k, o) {
  const da = k.C.length,
    L = [o.hair, o.ciocche || o.hair, o.ombra || o.hair],
    g = o.bulk,
    P = [[2, 14], [2]],
    pesi = q => y => {
      const t = clamp((1.6 - y) / 0.3);
      return q.length > 1 ? [[3, 1 - t], [2, t * 0.55], [14, t * 0.45]] : [[3, 1 - t], [2, t]];
    };
  k.sph(0.1435, 0, 1.732, -0.04, { c: L[2], ky: 0.97, kz: 0.98, s: 24 });
  for (const s of [-1, 1]) {
    // dalla riga alle tempie, lisci sulla calotta
    for (let i = 0; i < 6; i++) {
      const z = 0.086 - i * 0.034,
        h = Math.sqrt(Math.max(0.002, 0.0246 - (z + 0.026) ** 2));
      ciocca(k, [[0.003 * s, 1.722 + h * 1.0, z], [s * h * 0.52, 1.722 + h * 0.92, z], [s * h * 0.95, 1.722 + h * 0.38, z - 0.01], [s * (h + 0.006), 1.65, z - 0.02], [s * (h + 0.004), 1.57, z - 0.026]], 0.034, { c: L[i % 2], onda: 0.001, n: 7 });
    }
    // incorniciano il viso, scoprendo la fronte
    ciocca(k, [[0.004 * s, 1.874, 0.052], [s * 0.052, 1.852, 0.106], [s * 0.112, 1.777, 0.108], [s * 0.142, 1.68, 0.066], [s * 0.147, 1.58, 0.05]], 0.03, { c: L[1], onda: 0.002, n: 15 });
    ciocca(k, [[0.004 * s, 1.872, 0.04], [s * 0.06, 1.856, 0.088], [s * 0.121, 1.782, 0.086], [s * 0.148, 1.68, 0.044], [s * 0.151, 1.57, 0.03]], 0.031, { c: L[0], onda: 0.002, n: 15 });
    // le onde davanti alle spalle: piene da una parte, leggere dall'altra
    const N = s > 0 ? 5 : 3;
    for (let i = 0; i < N; i++) {
      const u = i / 4,
        fondo = (s > 0 ? 0.98 : 1.1) + ((i * 3) % 4) * 0.022;
      ciocca(k, [[s * 0.128, 1.77 - u * 0.02, 0.05 - u * 0.05], [s * (0.15 + u * 0.012), 1.62, 0.052 - u * 0.05], [s * (0.152 + u * 0.03), 1.48, 0.06 - u * 0.035], [s * (0.136 + u * 0.055) * (0.5 + g * 0.5), 1.36, (0.15 - u * 0.05) * g + 0.012], [s * (0.112 + u * 0.075) * g, 1.19, (0.196 - u * 0.06) * g], [s * (0.1 + u * 0.075) * g, fondo, (0.19 - u * 0.055) * g]], 0.041, { c: L[(i + (s > 0)) % 3], onda: 0.019, giri: 2.3 + (i % 2) * 0.35, fase: s * (1 + i * 0.5), pesi: pesi(P[1]), n: 16 });
    }
  }
  // la cascata sulla schiena
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 9 - j; i++) {
      const a = ((i - (4 - j / 2)) / 4) * (1.45 - j * 0.25),
        x = S(a),
        z = -Math.cos(a),
        R = 0.13 - j * 0.014,
        m = 0.162 * g + j * 0.018,
        fondo = 0.97 + Math.abs(a) * 0.05 + ((i * 7 + j * 3) % 4) * 0.022;
      ciocca(k, [[x * R, 1.775 - j * 0.03, z * R - 0.02], [x * (R + 0.02), 1.6, z * (R + 0.016) - 0.022], [x * (m + 0.024), 1.42, z * (m - 0.012) - 0.034], [x * (m + 0.02), 1.2, z * (m + 0.01) - 0.034], [x * (m - 0.012), fondo, z * (m + 0.002) - 0.03]], 0.043 - j * 0.004, { c: L[(i * 2 + j) % 3], onda: 0.015, giri: 2.1 + (i % 3) * 0.25, fase: i * 1.7 + j, pesi: pesi(P[0]), n: 13 });
    }
  sfuma(k, da, (x, y) => y < 1.42 && [o.punte, 0.78 * clamp((1.42 - y) / 0.4)]);
  // un fermaglio di fiorellini bianchi sopra l'orecchio
  for (const [x, y, z, r] of [[-0.138, 1.752, 0.062, 1], [-0.152, 1.722, 0.046, 0.8], [-0.128, 1.782, 0.068, 0.75]])
    k.at(x, y, z, -1.05, () => {
      for (let p = 0; p < 5; p++) k.sph(0.0112, S((p * TAU) / 5) * 0.0125, Math.cos((p * TAU) / 5) * 0.0125, 0.004, { c: '#fffaf0', kz: 0.5, s: 8, ni: 1, e: 0.15 });
      k.sph(0.0068, 0, 0, 0.0095, { c: '#f0c050', s: 7, ni: 1, e: 0.3 });
    }, 0, 0, r);
}
// l'abito della curatrice: corpetto coi lacci d'oro, spalline arricciate, rami ricamati sull'orlo
function cura(k, o, g) {
  const oro = { c: '#e8c46a', e: 0.25 },
    L = o.skirt || 0.7,
    R = y => 0.17 * g + (0.98 - y) * 0.22 * (o.gonna || 1) * g;
  k.b(2, () => {
    k.cyl(0.199 * g, 0.165 * g, 0.215, 0, 1.025, 0.002, { c: o.corpetto, fz: 0.7, s: 22 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.046, 0.0055, 0.006, 0, 1.062 + i * 0.043, 0.134 * g + i * 0.0036, { ...oro, rz: s * 0.6, mid: 1 });
    // scollo tondo, pelle, e un filo d'oro con la goccia
    k.sph(0.105 * g, 0, 1.437, 0.06 * g, { c: o.skin, ky: 0.6, kz: 0.98, s: 30, ni: 1 });
    for (const s of [-1, 1]) ciocca(k, [[0, 1.378, 0.163 * g], [s * 0.04 * g, 1.386, 0.16 * g], [s * 0.077 * g, 1.413, 0.143 * g], [s * 0.098 * g, 1.448, 0.112 * g], [s * 0.104 * g, 1.478, 0.06 * g], [s * 0.1 * g, 1.492, 0]], 0.017, { c: o.coat, onda: 0, n: 16, ni: 1 });
    k.tor(0.064, 0.0028, 0, 1.463, 0.088 * g, { ...oro, rx: 0.55, rz: 3.14, arc: 3.14, s: 28 }).sph(0.0095, 0, 1.408, 0.161 * g, { c: o.wg || '#6affb0', ky: 1.35, s: 10, e: 1 });
  });
  k.b(1, () => {
    k.tor(0.177 * g, 0.0115, 0, 0.965, 0, { ...oro, rx: 1.5, s: 28 });
    // rami: uno stelo che gira sull'orlo, con le foglie ai lati
    for (let i = 0; i < 40; i++) {
      const a = (i * TAU) / 40,
        y = 0.98 - L + 0.085 + S(i * 0.94) * 0.018,
        r = R(y) + 0.005;
      k.at(S(a) * r, y, Math.cos(a) * r * 0.82, a, () => k.sph(0.0165, 0, i % 2 ? 0.02 : -0.02, 0, { c: i % 2 ? '#3fae6a' : '#6fce92', kx: 0.5, kz: 0.2, rz: i % 2 ? -0.5 : 3.6, s: 9, ni: 1 }).box(0.03, 0.004, 0.004, 0, 0, 0, { ...oro, mid: 1, ni: 1 }));
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        y = 0.98 - L * (0.25 + 0.5 * ((i * 0.618) % 1)),
        r = R(y) + 0.004;
      k.at(S(a) * r, y, Math.cos(a) * r * 0.82, a, () => k.sph(0.0085, 0, 0, 0, { ...oro, kz: 0.4, s: 7, ni: 1 }));
    }
  });
  for (const s of [-1, 1]) {
    // la spallina a sbuffo: pieghe di raso raccolte in un nastro
    k.b(s > 0 ? 4 : 6, () => {
      const x = s * 0.244 * (g * 0.5 + 0.5);
      for (let i = 0; i < 9; i++) {
        const a = (i * TAU) / 9;
        k.sph(0.047, x + S(a) * 0.04, 1.414, Math.cos(a) * 0.044, { c: o.coat, ky: 1.28, rz: S(a) * -0.25, s: 11 });
      }
      k.sph(0.07, x - s * 0.012, 1.452, 0, { c: o.coat, ky: 0.62, s: 14 }).tor(0.066, 0.0085, x + s * 0.002, 1.353, 0, { ...oro, rx: 1.57, s: 20 });
    });
    k.b(s > 0 ? 5 : 7, () => k.tor(0.0475 * g, 0.005, s * 0.25, 0.945, 0, { ...oro, rx: 1.57, s: 16 }));
  }
  // la borsa dei rimedi, alla cintura, con due boccette
  if (o.rimedi)
    k.b(1, () =>
      k.at(0.196 * g, 0.83, 0.05, 1.25, () => {
        k.box(0.15, 0.12, 0.06, 0, -0.03, 0.02, { c: '#7a4e30' }).box(0.155, 0.055, 0.066, 0, 0.045, 0.02, { c: '#5a3722' }).sph(0.011, 0, 0.055, 0.055, { ...oro, s: 8 });
        for (const [x, q] of [[-0.036, '#6affb0'], [0.036, '#ffb070']]) k.cyl(0.0125, 0.0125, 0.05, x, 0.09, 0.02, { c: q, e: 0.9, s: 8 }).cyl(0.008, 0.008, 0.014, x, 0.14, 0.02, { c: '#c89a62', s: 7 });
      }),
    );
}

/* ---------- Dettagli del corpo e degli abiti ---------- */
EXTRA.push((k, o, g, sk) => {
  const H = { c: o.hair };
  if (o.fem && !o.sposa)
    k.b(2, () => {
      for (const s of [-1, 1]) k.sph(0.082 * g, s * 0.068 * g, 1.3, 0.085 * g, { c: o.coat, ky: 0.95, kz: 0.8, s: 12 });
    });
  if (o.bareSh)
    k.b(2, () => {
      k.sph(0.212 * g, 0, 1.425, 0, { c: sk, ky: 0.42, kz: 0.68 });
      if (!o.sposa) k.tor(0.19 * g, 0.018, 0, 1.395, 0, { c: o.trim, rx: 1.57, fz: 1 });
    });
  if (o.hs === 'mossi') k.b(3, () => mossi(k, o));
  if (o.hs === 'lisci') k.b(3, () => lisci(k, o));
  if (o.hs === 'sfumati') k.b(3, () => sfumati(k, o));
  if (o.hs === 'chioma') k.b(3, () => chioma(k, o));
  if (o.caccia) caccia(k, o, g);
  if (o.cura) cura(k, o, g);
  if (o.strega) strega(k, o, g);
  if (o.sposa) abito(k, o, g);
  k.b(3, () => {
    if (o.hs === 'ciuffo') for (let i = 0; i < 5; i++) k.sph(0.062, -0.07 + i * 0.036, 1.83 + 0.012 * S(i * 1.6), 0.085 - i * 0.012, { ...H, ky: 0.8, kz: 1.2, s: 9 });
    if (o.hs === 'coda') {
      k.sph(0.06, 0, 1.82, -0.12, H).tor(0.04, 0.014, 0, 1.8, -0.165, { c: '#c0392b', rx: 0.4, s: 12 });
      for (let i = 0; i < 7; i++) k.sph(0.056 - i * 0.005, 0, 1.77 - i * 0.075, -0.2 - 0.03 * S(i * 0.55), { ...H, s: 8, ky: 1.3 });
    }
    if (o.hs === 'chignon') {
      k.sph(0.088, 0, 1.79, -0.155, { ...H, ky: 0.95 }).tor(0.062, 0.012, 0, 1.775, -0.11, { c: '#3fae6a', rx: 0.3, s: 14 });
      for (const s of [-1, 1]) k.cyl(0.02, 0.008, 0.2, s * 0.132, 1.5, 0.06, { ...H, s: 6 });
    }
    if (o.fem && !o.bella) for (const s of [-1, 1]) k.box(0.06, 0.009, 0.016, s * 0.055, 1.709, 0.134, { c: '#160f0c', rz: s * -0.06, ni: 1 });
    if (o.velo) {
      k.tor(0.15, 0.024, 0, 1.79, -0.01, { c: '#fff', rx: 1.35 });
      for (let i = -3; i < 4; i++) {
        k.sph(0.03, i * 0.045, 1.83 - Math.abs(i) * 0.012, 0.12 - Math.abs(i) * 0.02, { c: i % 2 ? '#ffe9f0' : '#ffffff', s: 7 });
        k.box(0.07, 0.85, 0.012, i * 0.062, 0.98, -0.2 - (3 - Math.abs(i)) * 0.012, { c: '#fdfaf4', ry: i * 0.12, rz: i * 0.05, e: 0.12 });
      }
    }
  });
  if (o.croce)
    k.b(2, () => k.box(0.06, 0.32, 0.016, 0, 1.08, 0.158 * g, { c: '#c0262a' }).box(0.2, 0.06, 0.016, 0, 1.24, 0.162 * g, { c: '#c0262a' }).box(0.07, 0.36, 0.016, 0, 1.06, -0.158 * g, { c: '#c0262a' }).box(0.24, 0.07, 0.016, 0, 1.24, -0.158 * g, { c: '#c0262a' }));
  if (o.tattoo)
    for (const [b, s] of [
      [4, 1],
      [6, -1],
    ])
      k.b(b, () => {
        for (let i = 0; i < 4; i++) k.tor(0.0615 * g, 0.009, s * 0.245 * (g * 0.5 + 0.5), 1.18 + i * 0.058, 0, { c: o.tattoo, rx: 1.57 + (i % 2 ? 0.4 : -0.4), s: 14 });
        k.sph(0.042, s * (0.245 * (g * 0.5 + 0.5) + 0.045), 1.36, 0.02, { c: o.tattoo, kx: 0.5, s: 8 });
      });
  if (o.ali)
    for (const s of [-1, 1])
      k.b(s > 0 ? 15 : 16, () => {
        k.sph(0.34, s * 0.32, 1.58, -0.19, { c: o.ali, kx: 0.62, kz: 0.035, rz: s * -0.75, e: 0.85, s: 14 })
          .sph(0.24, s * 0.26, 1.14, -0.19, { c: o.ali, kx: 0.6, kz: 0.04, rz: s * -2.1, e: 0.6, s: 12 })
          .sph(0.13, s * 0.4, 1.66, -0.185, { c: '#ffffff', kx: 0.5, kz: 0.12, rz: s * -0.75, e: 1.1, s: 10 })
          .cyl(0.006, 0.014, 0.6, s * 0.26, 1.5, -0.18, { c: '#fff', rz: s * -0.8, mid: 1, e: 1, s: 5 });
      });
  if (o.frac) {
    k.b(2, () =>
      k
        .box(0.13, 0.34, 0.02, 0, 1.08, 0.142 * g, { c: '#fbf7ee' })
        .box(0.05, 0.3, 0.024, 0.075, 1.12, 0.143 * g, { c: o.coat, rz: -0.24 })
        .box(0.05, 0.3, 0.024, -0.075, 1.12, 0.143 * g, { c: o.coat, rz: 0.24 })
        .box(0.12, 0.05, 0.03, 0, 1.43, 0.12 * g, { c: o.trim })
        .sph(0.02, 0, 1.455, 0.135 * g, { c: o.trim, s: 6 }),
    );
    k.b(1, () => {
      for (const s of [-1, 1]) k.box(0.13, 0.5, 0.02, s * 0.075 * g, 0.5, -0.13 * g, { c: o.coat, rz: s * 0.06 });
    });
  }
  if (o.fiore) k.b(2, () => k.sph(0.032, 0.115 * g, 1.36, 0.14 * g, { c: o.fiore, s: 8 }).box(0.012, 0.06, 0.012, 0.115 * g, 1.29, 0.145 * g, { c: '#3f8a3a' }));
  if (o.bouquet)
    k.b(12, () => {
      k.cyl(0.03, 0.02, 0.16, -0.22, 0.78, 0.06, { c: '#4f8a44', s: 7 });
      for (let i = 0; i < 12; i++) k.sph(0.036, -0.22 + 0.07 * S(i * 2.4) * Math.sqrt(i / 12), 0.97 + 0.02 * S(i), 0.06 + 0.07 * Math.cos(i * 2.4) * Math.sqrt(i / 12), { c: ['#ff9a3a', '#7a9aff', '#ffb0a0', '#ff8a2a', '#5a4ad8', '#fff2e0'][i % 6], s: 7 });
    });
  if (o.calice) k.b(12, () => k.cyl(0.028, 0.028, 0.008, -0.215, 0.8, 0.07, { c: '#eaf4f8', s: 10 }).cyl(0.006, 0.006, 0.09, -0.215, 0.8, 0.07, { c: '#eaf4f8', s: 5 }).cyl(0.026, 0.014, 0.11, -0.215, 0.89, 0.07, { c: '#ffe08a', e: 0.5, s: 10 }));
  if (o.apron) k.b(1, () => k.box(0.26 * g, 0.42, 0.018, 0, 0.56, (o.skirt ? 0.155 : 0.125) * g + (o.skirt || 0) * 0.085, { c: o.apron, rx: (o.skirt || 0) * -0.22 }));
  if (o.apron) k.b(2, () => k.box(0.2 * g, 0.26, 0.018, 0, 1.02, 0.142 * g, { c: o.apron }).box(0.02, 0.18, 0.018, 0.08, 1.27, 0.136 * g, { c: o.apron, rx: -0.14 }).box(0.02, 0.18, 0.018, -0.08, 1.27, 0.136 * g, { c: o.apron, rx: -0.14 }));
  if (o.borsa) {
    k.b(2, () => k.box(0.035, 0.62, 0.018, 0.0, 0.96, 0.152 * g, { c: '#5a3a22', rz: -0.62 }).box(0.035, 0.62, 0.018, 0.0, 0.96, -0.15 * g, { c: '#5a3a22', rz: 0.62 }));
    k.b(1, () => k.box(0.08, 0.19, 0.22, 0.245 * g, 0.74, 0, { c: o.borsa }).box(0.085, 0.09, 0.23, 0.25 * g, 0.85, 0, { c: '#5a3a22' }));
  }
  // la divisa dello stregone: colletto alto, chiusura di traverso, il quadrante delle Ore sulla schiena
  if (o.divisa) {
    k.b(2, () => {
      k.cyl(0.126, 0.142, 0.08, 0, 1.45, -0.004, { c: o.coat, s: 18, open: 1 }).cyl(0.129, 0.129, 0.012, 0, 1.524, -0.004, { c: o.trim, s: 18, open: 1 });
      k.box(0.045, 0.42, 0.016, 0.052 * g, 1.03, 0.148 * g, { c: o.divisa, rz: -0.12, rx: 0.1, e: 0.9 }).box(0.13, 0.4, 0.012, -0.012, 1.04, 0.144 * g, { c: o.coat, rx: 0.1 });
      for (let i = 0; i < 3; i++) k.sph(0.013, 0.012 + i * 0.012, 1.12 + i * 0.1, 0.162 * g + i * 0.004, { c: '#d9b45a', s: 7 });
      k.at(0, 1.24, -0.158 * g, 0, () => {
        k.tor(0.115, 0.009, 0, 0, 0, { c: o.divisa, s: 28, e: 1.6 });
        for (let i = 0; i < 12; i++) k.at(0, 0, 0, 0, () => k.box(0.01, i % 3 ? 0.018 : 0.032, 0.01, 0, 0.074, 0, { c: '#c08aff', e: 1.6 }), 0, (i * TAU) / 12);
        k.box(0.01, 0.075, 0.012, 0, 0, 0, { c: '#e8ecff', e: 1.6 }).box(0.055, 0.01, 0.012, -0.026, 0, 0, { c: '#e8ecff', e: 1.6 });
      });
    });
    for (const s of [-1, 1]) k.b(s > 0 ? 5 : 7, () => k.tor(0.058 * g, 0.008, s * 0.25, 0.935, 0, { c: s > 0 ? '#5aa8ff' : '#ff5a72', rx: 1.57, s: 16, e: 1.8 }));
  }
  // il camice tecnico di Mirk: aperto davanti, profili luminosi, zaino con le bobine, computer al polso
  if (o.tech) {
    k.b(2, () => {
      k.box(0.17 * g, 0.42, 0.02, 0, 1.0, 0.142 * g, { c: '#20262e', rx: 0.08 }).box(0.09, 0.02, 0.012, 0, 1.3, 0.16 * g, { c: '#20262e' });
      for (const s of [-1, 1]) {
        k.box(0.011, 0.42, 0.024, s * 0.09 * g, 1.0, 0.146 * g, { c: o.tech, rx: 0.08, e: 0.5 });
        k.box(0.07, 0.17, 0.026, s * 0.105 * g, 1.29, 0.132 * g, { c: '#ffffff', rz: s * -0.42, rx: 0.12 });
      }
      // tesserino, penne e un piccolo schermo sul petto
      k.box(0.066, 0.05, 0.014, 0, 1.2, 0.166 * g, { c: '#0f1720' }).box(0.054, 0.036, 0.016, 0, 1.207, 0.168 * g, { c: o.tech, e: 1.3 });
      k.box(0.075, 0.09, 0.014, 0.145 * g, 1.13, 0.13 * g, { c: '#d6dde3', ry: 0.35 });
      for (let i = 0; i < 3; i++) k.cyl(0.007, 0.007, 0.06, (0.126 + i * 0.016) * g, 1.2, 0.137 * g, { c: ['#ff8a2a', '#2a5ad0', '#20262e'][i], s: 5 });
      // zaino
      k.box(0.27, 0.32, 0.12, 0, 1.08, -0.2 * g, { c: '#2a3038', p: 4 }).box(0.2, 0.05, 0.13, 0, 1.3, -0.202 * g, { c: '#ff8a2a' });
      for (const s of [-1, 1]) {
        k.cyl(0.032, 0.032, 0.2, s * 0.075, 1.09, -0.262 * g, { c: o.tech, s: 10, e: 1.4 });
        for (let i = 0; i < 4; i++) k.tor(0.036, 0.007, s * 0.075, 1.11 + i * 0.053, -0.262 * g, { c: '#c9d2da', rx: 1.57, s: 12 });
        k.box(0.035, 0.36, 0.016, s * 0.13 * g, 1.1, 0.127 * g, { c: '#2a3038', rx: 0.1 });
      }
      k.cyl(0.006, 0.009, 0.34, -0.11, 1.36, -0.2 * g, { c: '#c9d2da', s: 5 }).sph(0.018, -0.11, 1.72, -0.2 * g, { c: '#ff5a3a', e: 2.6, s: 8 });
    });
    k.b(5, () => k.box(0.1, 0.15, 0.11, 0.255, 0.92, 0.012, { c: '#2a3038', p: 4 }).box(0.075, 0.1, 0.02, 0.255, 0.945, 0.068, { c: o.tech, e: 0.9 }));
  }
  // cintura degli attrezzi
  if (o.cintura)
    k.b(1, () => {
      k.cyl(0.196 * g, 0.2 * g, 0.06, 0, 0.94, 0, { c: o.cintura, fz: 0.8, s: 18 }).box(0.06, 0.055, 0.02, 0, 0.942, 0.165 * g, { c: '#d9c07a' });
      for (const s of [-1, 1]) k.box(0.1, 0.13, 0.06, s * 0.17 * g, 0.83, 0.07, { c: o.cintura, ry: s * 0.9 });
      k.box(0.022, 0.2, 0.012, 0.2 * g, 0.86, 0.085, { c: '#b8c0c8', ry: 0.9, rz: 0.12 }).cyl(0.014, 0.014, 0.1, -0.2 * g, 0.93, 0.08, { c: '#d8402a', s: 7 }).cyl(0.014, 0.014, 0.09, -0.185 * g, 0.93, 0.115, { c: '#e8b030', s: 7 });
    });
  if (o.lanterna) k.b(13, () => k.cyl(0.004, 0.004, 0.14, 0.25, 0.68, 0.05, { c: '#222', s: 4 }).cyl(0.05, 0.05, 0.14, 0.25, 0.54, 0.05, { c: '#ffd07a', e: 2.4, s: 8 }).cyl(0.01, 0.07, 0.05, 0.25, 0.68, 0.05, { c: '#2a2420', s: 8 }));
  if (o.drago)
    k.b(13, () =>
      k.at(0.25, 0.8, 0.1, 0.5, () => {
        const c = '#3a86d8';
        k.sph(0.12, 0, 0, 0, { c, ky: 1.2 }).sph(0.1, 0, 0.18, 0.05, { c }).sph(0.055, 0, 0.16, 0.14, { c: '#8fc4f0' }).sph(0.08, 0, -0.01, 0.07, { c: '#d8ecff', ky: 1.2 });
        for (const s of [-1, 1]) k.sph(0.018, s * 0.05, 0.22, 0.12, { c: '#111', s: 6 }).cyl(0, 0.03, 0.09, s * 0.05, 0.25, 0.02, { c: '#f0c850', s: 5 }).box(0.13, 0.12, 0.015, s * 0.14, 0.02, -0.07, { c: '#8fc4f0', rz: s * 0.4 }).sph(0.045, s * 0.08, -0.13, 0.07, { c, s: 8 });
        k.cyl(0.05, 0.005, 0.2, 0, -0.1, -0.16, { c, rx: 1.9, mid: 1, s: 7 });
      }),
    );
  if (o.bimboInBraccio)
    k.b(2, () =>
      k.at(0.22, 1.2, 0.17, -0.7, () => {
        k.sph(0.105, 0, 0.2, 0, { c: '#edbf9f', ky: 1.05 }).sph(0.11, 0, 0.235, -0.02, { c: '#5a3a22', ky: 0.85 }).cyl(0.07, 0.1, 0.26, 0, -0.12, 0, { c: '#7fc0e8', s: 10 }).sph(0.08, 0.05, 0.02, 0.11, { c: '#3a86d8' }).sph(0.055, 0.05, 0.1, 0.14, { c: '#3a86d8' });
        for (const s of [-1, 1]) k.sph(0.013, s * 0.036, 0.2, 0.098, { c: '#2a1a12', s: 6 }).cyl(0.03, 0.03, 0.17, s * 0.05, -0.24, 0.05, { c: '#3f5a8a', rx: -0.7, s: 7 }).cyl(0.026, 0.026, 0.16, s * 0.08, -0.02, 0.07, { c: '#7fc0e8', rx: 1.1, s: 7 });
      }),
    );
  // i bracciali di Ste; con l'arma finale ci girano attorno due lancette
  if (o.bracciali)
    for (const [b, s] of [[5, 1], [7, -1]])
      k.b(b, () => {
        const oro = o.lancette ? '#e8c46a' : '#c8ced8';
        k.cyl(0.063 * g, 0.057 * g, 0.12, s * 0.25, 0.935, 0, { c: oro, s: 14, p: 4 }).tor(0.0655 * g, 0.009, s * 0.25, 1.052, 0, { c: o.bracciali, rx: 1.57, s: 20, e: 1.7 }).tor(0.0605 * g, 0.008, s * 0.25, 0.94, 0, { c: o.bracciali, rx: 1.57, s: 20, e: 1.7 });
        k.cyl(0.03, 0.03, 0.014, s * (0.25 + 0.066 * g), 0.995, 0, { c: '#14162a', rz: 1.57, mid: 1, s: 16 }).tor(0.03, 0.005, s * (0.25 + 0.068 * g), 0.995, 0, { c: oro, ry: 1.57, s: 18 });
        if (!o.lancette) return;
        // la lunga a destra, la corta a sinistra
        const l = s > 0 ? 0.4 : 0.28;
        k.tor(0.145, 0.0065, s * 0.25, 0.99, 0, { c: '#cbb4ff', rx: 1.57 + s * 0.35, s: 34, e: 2 });
        k.at(s * 0.25, 0.99, 0, s * 0.7, () => k.cyl(0, 0.021, l, 0, 0.12, 0, { c: '#efe6ff', s: 4, e: 1.9, fz: 0.35 }).cyl(0, 0.021, 0.09, 0, 0.12, 0, { c: '#efe6ff', s: 4, e: 1.9, fz: 0.35, rx: 3.14 }), 1.35);
        for (let i = 0; i < 4; i++) k.at(s * 0.25, 0.99, 0, (i * TAU) / 4, () => k.box(0.012, 0.012, 0.035, 0, 0, 0.145, { c: '#ffe07a', e: 2 }));
      });
  if (o.orologio)
    k.b(2, () =>
      k.at(0, 1.62, -0.32, 0, () => {
        k.tor(0.52, 0.024, 0, 0, 0, { c: '#d9a83c', s: 40, e: 0.5 }).tor(0.4, 0.01, 0, 0, 0, { c: '#ffd86a', s: 36, e: 1.2 });
        for (let i = 0; i < 12; i++) k.at(0, 0, 0, 0, () => k.box(i % 3 ? 0.018 : 0.036, i % 3 ? 0.07 : 0.11, 0.02, 0, 0.4, 0, { c: '#ffe9a0', e: 1.6 }), 0, (i * TAU) / 12);
        k.cyl(0, 0.03, 0.36, 0, 0, 0.01, { c: '#ffe9a0', e: 1.4, s: 4 }).cyl(0, 0.03, 0.27, 0, -0.27, 0.01, { c: '#ffe9a0', e: 1.4, s: 4, rz: 0 });
      }),
    );
});

// una freccia, punta verso +z
export const freccia = (k, c = '#c8ffb0') => {
  k.cyl(0.011, 0.011, 0.72, 0, 0, 0, { c: '#d8b888', rx: 1.57, mid: 1, s: 5 }).cyl(0, 0.036, 0.13, 0, 0, 0.4, { c, rx: 1.57, mid: 1, s: 4, e: 1.8 });
  for (let i = 0; i < 3; i++) k.at(0, 0, -0.3, 0, () => k.box(0.007, 0.07, 0.15, 0, 0.008, 0, { c: i ? '#3f8a44' : '#f0e6c8' }), 0, (i * TAU) / 3);
};

/* ---------- Bestiario ---------- */
const reg = (id, make, anim) => {
  MODELS[id] = make;
  ANIM[id] = anim;
};
const morto = (r, st, k, z = 1.5) => (r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * z : damp(r.inner.rotation.z, 0, 12, 0.03));

// un nemico trasformato da Sofia: rospo, con gli occhi sorpresi
reg(
  'rospo',
  o => {
    const k = new Kit(),
      c = '#6fae3c',
      d = '#4f8a2c',
      p = '#e4eaa0',
      B = [[-1, 0, 0, 0], [0, 0, 0.2, 0], [1, 0, 0.42, 0.18], [1, 0.3, 0.2, -0.12], [1, -0.3, 0.2, -0.12]];
    k.b(1, () => {
      k.sph(0.4, 0, 0.36, -0.04, { c, ky: 0.82, kz: 1.05, s: 20 }).sph(0.35, 0, 0.29, 0.1, { c: p, ky: 0.8, s: 18 });
      for (let i = 0; i < 9; i++) k.sph(0.036 + (i % 3) * 0.012, 0.27 * S(i * 2.3), 0.6 - 0.05 * (i % 4), -0.16 + 0.17 * Math.cos(i * 1.9), { c: d, s: 8 });
      for (const s of [-1, 1]) k.cyl(0.06, 0.05, 0.3, s * 0.25, 0.0, 0.26, { c, s: 9 }).sph(0.085, s * 0.27, 0.035, 0.33, { c, ky: 0.4, kz: 1.3, s: 10 });
    });
    k.b(2, () => {
      k.sph(0.33, 0, 0.52, 0.2, { c, ky: 0.66, kz: 0.94, s: 20 }).sph(0.3, 0, 0.46, 0.22, { c: p, ky: 0.52, kz: 0.96, s: 18 }).tor(0.27, 0.014, 0, 0.49, 0.235, { c: '#3a5a1c', rx: 1.42, s: 26 });
      for (const s of [-1, 1]) k.sph(0.115, s * 0.17, 0.72, 0.22, { c, s: 14 }).sph(0.088, s * 0.18, 0.735, 0.27, { c: '#ffe680', s: 14 }).sph(0.044, s * 0.183, 0.735, 0.335, { c: '#161a10', ky: 1.2, s: 10 }).sph(0.014, s * 0.183 + 0.018, 0.76, 0.37, { c: '#ffffff', e: 0.8, s: 6 }).sph(0.012, s * 0.05, 0.58, 0.5, { c: '#3a5a1c', s: 6 });
    });
    for (const [b, s] of [[3, 1], [4, -1]]) k.b(b, () => k.sph(0.17, s * 0.36, 0.2, -0.14, { c, ky: 0.95, kz: 1.35, s: 14 }).sph(0.12, s * 0.42, 0.045, 0.06, { c: d, ky: 0.36, kz: 1.7, s: 10 }));
    return new Rig(k, B, 'rospo', { ...o, handBone: 2, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      salto = sp > 0.6 ? Math.abs(S(t * 8)) : 0,
      gola = 0.03 * Math.max(0, S(t * 5));
    r.set(2, st === 'atk' ? (k < 0.5 ? -0.5 : 0.25) : st === 'wind' ? -0.45 : S(t * 1.1) * 0.06, S(t * 0.7) * 0.22);
    r.set(3, salto * 0.9);
    r.set(4, salto * 0.9);
    r.apply(st === 'atk' ? 24 : 12, dt);
    r.inner.position.y = salto * 0.5;
    r.inner.scale.set(1 + gola - salto * 0.08, 1 - gola + salto * 0.14, 1 + gola);
    morto(r, st, k, 3);
  },
);

reg(
  'slug',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.25, 0],
        [1, 0, 0.45, 0.42],
        [1, 0, 0.22, -0.45],
      ];
    k.b(1, () => {
      k.sph(0.36, 0, 0.26, 0.05, { c, ky: 0.7, kz: 1.35 }).sph(0.4, 0, 0.12, 0, { c: '#bfe6f2', ky: 0.28, kz: 1.5 });
      k.sph(0.36, 0, 0.55, -0.14, { c: d, ky: 0.95, kz: 0.95 });
      for (let i = 0; i < 4; i++) k.tor(0.3 - i * 0.07, 0.045, 0.02, 0.58 + i * 0.03, -0.16, { c: i % 2 ? '#8fd0f0' : d, ry: 1.57, s: 18 });
      for (let i = 0; i < 6; i++) k.sph(0.05, 0.28 * S(i * 2.1), 0.7 + 0.12 * Math.cos(i * 1.7), -0.14 + 0.2 * Math.cos(i * 2.1), { c: '#c8f4ff', e: 0.7, s: 7 });
    });
    k.b(2, () => {
      k.cyl(0.17, 0.25, 0.34, 0, 0.36, 0.42, { c, rx: 0.5 }).sph(0.2, 0, 0.72, 0.56, { c, ky: 0.95 });
      for (const s of [-1, 1]) k.cyl(0.022, 0.032, 0.26, s * 0.1, 0.83, 0.58, { c, rz: s * -0.3, s: 6 }).sph(0.062, s * 0.18, 1.1, 0.58, { c: '#fff', s: 10 }).sph(0.03, s * 0.18, 1.1, 0.63, { c: '#1a2030', s: 7 });
      k.box(0.17, 0.02, 0.02, 0, 0.66, 0.75, { c: '#1d3c55' });
    });
    k.b(3, () => k.cyl(0.24, 0.02, 0.6, 0, 0.2, -0.62, { c, rx: 1.65 + Math.PI, mid: 1, fz: 0.7 }));
    return new Rig(k, B, 'slug', { ...o, handBone: 2, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      q = S(t * (3 + sp * 2)) * (0.04 + clamp(sp / 2) * 0.06);
    r.set(2, S(t * 1.3) * 0.1, S(t * 0.8) * 0.2);
    r.set(3, 0, S(t * 1.8) * 0.25);
    if (st === 'wind') r.set(2, -0.6);
    else if (st === 'atk') r.set(2, k < 0.5 ? 0.75 : 0.1);
    else if (st === 'hit') r.set(2, -0.5 * (1 - k));
    else if (st === 'stun') r.set(2, 0.6);
    r.apply(st === 'atk' ? 26 : 10, dt);
    const f = st === 'die' ? 1 - 0.75 * clamp(k * 2) : 1;
    r.inner.scale.set(1 + (1 - f) * 0.4 - q, f * (1 - q), 1 + q * 2);
  },
);

reg(
  'bird',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      st = o.acciaio,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 1.5, 0],
        [1, 0, 1.68, 0.35],
        [1, 0.15, 1.6, 0.05],
        [3, 0.8, 1.65, 0.05],
        [1, -0.15, 1.6, 0.05],
        [5, -0.8, 1.65, 0.05],
        [1, 0, 1.45, -0.4],
        [1, 0, 1.3, -0.05],
      ];
    k.b(1, () => {
      k.sph(0.26, 0, 1.5, 0, { c, kz: 1.55, p: st ? 4 : 0 }).sph(0.2, 0, 1.43, 0.12, { c: st ? '#d8e4e6' : d, kz: 1.3 });
      if (st) k.cyl(0.09, 0.09, 0.3, 0, 1.74, -0.15, { c: '#3a464e', rx: 1.57, mid: 1 }).cyl(0.07, 0.07, 0.31, 0, 1.74, -0.16, { c: '#ff8a3a', rx: 1.57, mid: 1, e: 2 });
    });
    k.b(2, () => {
      k.sph(0.17, 0, 1.76, 0.42, { c }).cyl(0.01, 0.075, 0.27, 0, 1.73, 0.66, { c: st ? '#e8b84a' : '#e0a83a', rx: 1.75, mid: 1, s: 5 });
      for (const s of [-1, 1]) k.sph(0.035, s * 0.1, 1.81, 0.53, { c: o.eyes, e: 2.8, s: 7 });
      for (let i = 0; i < 3; i++) k.cyl(0, 0.03, 0.2, (i - 1) * 0.05, 1.88, 0.34, { c: d, rx: -0.9, s: 4 });
    });
    for (const [a, b, s] of [
      [3, 4, 1],
      [5, 6, -1],
    ]) {
      k.b(a, () => {
        k.cyl(0.035, 0.06, 0.68, s * 0.47, 1.64, 0.1, { c, rz: s * -1.52, mid: 1, s: 7 });
        for (let i = 0; i < 4; i++) k.box(0.19, 0.022, 0.52, s * (0.24 + i * 0.17), 1.62, -0.16, { c: i % 2 ? c : d, ry: s * -0.06 });
      });
      k.b(b, () => {
        k.cyl(0.01, 0.035, 0.7, s * 1.14, 1.66, 0.08, { c, rz: s * -1.52, mid: 1, s: 6 });
        for (let i = 0; i < 6; i++) k.box(0.13, 0.018, 0.62 - i * 0.07, s * (0.86 + i * 0.13), 1.64, -0.18 + i * 0.02, { c: i % 2 ? d : c, ry: s * -0.14 * i });
      });
    }
    k.b(7, () => {
      for (const s of [-1, 0, 1]) k.box(0.12, 0.018, 0.5, s * 0.1, 1.46, -0.6, { c: s ? d : c, ry: s * -0.28 });
    });
    k.b(8, () => {
      for (const s of [-1, 1]) {
        k.cyl(0.04, 0.02, 0.24, s * 0.1, 1.08, 0, { c: '#d9a04a', s: 6 });
        for (const q of [-0.35, 0, 0.35]) k.cyl(0, 0.017, 0.14, s * 0.1 + q * 0.12, 1.06, 0.05, { c: '#1a1a1a', rx: 2, rz: q, s: 4 });
      }
    });
    return new Rig(k, B, 'bird', { ...o, handBone: 2, scale: o.h || 1, bound: 4 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      w = st === 'dash' ? 0 : S(t * 10),
      w2 = st === 'dash' ? 0 : S(t * 10 - 0.9);
    r.set(1, clamp(sp / 6) * 0.25 + (st === 'dash' ? 0.5 : 0));
    r.set(2, S(t * 1.6) * 0.1, S(t * 1.1) * 0.25);
    r.set(3, 0, st === 'dash' ? -0.7 : 0, w * 0.75 + 0.1);
    r.set(4, 0, 0, w2 * 0.6);
    r.set(5, 0, st === 'dash' ? 0.7 : 0, -w * 0.75 - 0.1);
    r.set(6, 0, 0, -w2 * 0.6);
    r.set(7, S(t * 2) * 0.15);
    r.set(8, 0.5);
    if (st === 'wind') {
      r.set(1, -0.6);
      r.set(8, -0.6);
    } else if (st === 'atk' || st === 'cast') {
      r.set(2, 0.5);
      r.set(8, -1);
    } else if (st === 'stun') r.set(1, 0.5);
    r.apply(24, dt);
    const y = st === 'die' ? -1.15 * eo(clamp(k * 2)) : st === 'stun' ? -0.8 : S(t * 2.2) * 0.12 - (st === 'dash' || st === 'atk' ? 0.55 : 0);
    r.inner.position.y = damp(r.inner.position.y, y, 9, dt);
    morto(r, st, k);
  },
);

reg(
  'fungo',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.3, 0],
        [1, 0, 0.75, 0],
        [1, 0.16, 0.22, 0],
        [1, -0.16, 0.22, 0],
        [1, 0.28, 0.6, 0.05],
        [1, -0.28, 0.6, 0.05],
      ];
    k.b(1, () => {
      k.cyl(0.21, 0.3, 0.62, 0, 0.18, 0, { c: d, s: 14 }).tor(0.25, 0.05, 0, 0.74, 0, { c: '#e0d0b8', rx: 1.57 });
      for (const s of [-1, 1]) k.sph(0.05, s * 0.1, 0.54, 0.235, { c: '#ffe08a', e: 2.2, s: 8 }).box(0.1, 0.025, 0.03, s * 0.1, 0.61, 0.24, { c: '#5a2a60', rz: s * -0.4 });
      k.box(0.16, 0.05, 0.03, 0, 0.4, 0.27, { c: '#3a1a40' });
      for (const s of [-1, 1]) k.cyl(0.018, 0, 0.05, s * 0.045, 0.395, 0.285, { c: '#fff', s: 4 });
    });
    k.b(2, () => {
      k.dome(0.52, 0, 0.76, 0, { c, ky: 0.85 }).cyl(0.52, 0.24, 0.1, 0, 0.67, 0, { c: '#d8b8d0', s: 18 });
      for (let i = 0; i < 9; i++) k.sph(0.06 + 0.03 * (i % 3), 0.36 * S(i * 2.4) * (0.4 + (i / 9) * 0.75), 1.17 - (i / 9) * 0.27, 0.36 * Math.cos(i * 2.4) * (0.4 + (i / 9) * 0.75), { c: '#f8f0ff', ky: 0.6, e: 0.35, s: 8 });
    });
    for (const [b, s] of [
      [3, 1],
      [4, -1],
    ])
      k.b(b, () => k.sph(0.12, s * 0.17, 0.09, 0.05, { c: '#c8b498', ky: 0.75, kz: 1.4 }));
    for (const [b, s] of [
      [5, 1],
      [6, -1],
    ])
      k.b(b, () => k.cyl(0.05, 0.06, 0.24, s * 0.36, 0.5, 0.06, { c: d, rz: s * 1.1, mid: 1, s: 8 }).sph(0.08, s * 0.47, 0.44, 0.08, { c: d, s: 9 }));
    return new Rig(k, B, 'fungo', { ...o, handBone: 2, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.ph += dt * (sp * 3.4 + 0.01);
    const a = clamp(sp) * 0.7,
      p = r.ph;
    r.set(1, 0, 0, S(p) * 0.13 * clamp(sp));
    r.set(2, S(t * 1.8) * 0.05, 0, -S(p) * 0.1 * clamp(sp));
    r.set(3, S(p) * a);
    r.set(4, -S(p) * a);
    r.set(5, S(t * 2) * 0.2, 0, 0.1);
    r.set(6, -S(t * 2) * 0.2, 0, -0.1);
    if (st === 'wind') {
      r.set(1, 0.3);
      r.set(2, 0.35);
      r.set(5, -0.8);
      r.set(6, -0.8);
    } else if (st === 'atk' || st === 'cast') {
      r.set(1, -0.3);
      r.set(2, -0.3);
      r.set(5, -2, 0, 0.8);
      r.set(6, -2, 0, -0.8);
    } else if (st === 'hit') r.set(1, -0.4 * (1 - k));
    else if (st === 'stun') r.set(2, 0.4, t * 0.0);
    r.apply(16, dt);
    r.inner.position.y = Math.abs(S(p)) * 0.08 * clamp(sp);
    morto(r, st, k);
  },
);

reg(
  'snake',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.16, 0.3],
        [1, 0, 0.5, 0.42],
        [2, 0, 0.88, 0.5],
        [3, 0, 1.18, 0.6],
        [4, 0, 1.16, 0.7],
        [0, 0, 0.16, 0.1],
        [6, 0, 0.16, -0.28],
        [7, 0, 0.16, -0.66],
        [8, 0, 0.14, -1.04],
        [9, 0, 0.12, -1.42],
      ];
    const seg = (b, r0, r1, y0, z0, y1, z1) =>
      k.b(b, () => {
        const L = Math.hypot(y1 - y0, z1 - z0),
          a = Math.atan2(z1 - z0, y1 - y0);
        k.cyl(r1, r0, L * 1.1, 0, (y0 + y1) / 2, (z0 + z1) / 2, { c, rx: a, mid: 1, s: 12 }).sph(r1, 0, y1, z1, { c, s: 12 });
      });
    seg(1, 0.17, 0.165, 0.16, 0.22, 0.5, 0.42);
    seg(2, 0.165, 0.15, 0.5, 0.42, 0.88, 0.5);
    seg(3, 0.15, 0.13, 0.88, 0.5, 1.18, 0.6);
    k.b(2, () => k.sph(0.2, 0, 0.72, 0.47, { c: d, ky: 1.2, kz: 0.8 }));
    k.b(3, () => k.box(0.42, 0.34, 0.06, 0, 0.86, 0.46, { c, rx: 0.2 }).box(0.3, 0.3, 0.03, 0, 0.88, 0.52, { c: d, rx: 0.2 }));
    k.b(4, () => {
      k.sph(0.17, 0, 1.24, 0.68, { c, ky: 0.7, kz: 1.35 }).cyl(0.06, 0.13, 0.22, 0, 1.23, 0.88, { c, rx: 1.57, mid: 1, fz: 0.7, s: 8 });
      for (const s of [-1, 1]) k.sph(0.035, s * 0.12, 1.29, 0.8, { c: '#ffd23a', e: 2.4, s: 7 }).cyl(0.014, 0, 0.1, s * 0.05, 1.1, 0.92, { c: '#fff', s: 5 });
    });
    k.b(5, () => k.box(0.15, 0.04, 0.26, 0, 1.13, 0.8, { c: d }).box(0.02, 0.01, 0.2, 0, 1.16, 1.0, { c: '#e0304a' }));
    [
      [6, 0.17, 0.18, 0.2, -0.28],
      [7, 0.18, 0.16, -0.28, -0.66],
      [8, 0.16, 0.12, -0.66, -1.04],
      [9, 0.12, 0.08, -1.04, -1.42],
      [10, 0.08, 0.01, -1.42, -1.9],
    ].forEach(([b, a, e, z0, z1], i) => {
      seg(b, a, e, 0.16, z0, 0.15, z1);
      k.b(b, () => k.box(a, 0.03, 0.12, 0, 0.15 + a * 0.93, (z0 + z1) / 2, { c: i % 2 ? '#1f6a38' : d }));
    });
    return new Rig(k, B, 'snake', { ...o, handBone: 4, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.ph += dt * (2 + sp * 2.2);
    const p = r.ph,
      m = 0.3 + clamp(sp / 4) * 0.35;
    r.set(1, S(t * 1.3) * 0.05, S(p) * 0.15);
    r.set(2, 0, S(p + 0.6) * 0.14);
    r.set(3, 0, S(p + 1.2) * 0.1);
    r.set(4, 0.05, -S(p + 0.6) * 0.3);
    r.set(5, 0.1 + Math.max(0, S(t * 2.3)) * 0.15);
    for (let i = 6; i < 11; i++) r.set(i, 0, S(p - (i - 6) * 1.1) * m * (i === 6 ? 0.5 : 1));
    if (st === 'wind') {
      r.set(1, -0.35);
      r.set(3, -0.3);
      r.set(4, 0.6);
      r.set(5, 0.6);
    } else if (st === 'atk' || st === 'dash') {
      r.set(1, 0.5);
      r.set(2, 0.6);
      r.set(3, 0.1);
      r.set(4, -0.7);
      r.set(5, 0.8);
    } else if (st === 'hit') r.set(2, -0.4 * (1 - k), 0.3);
    else if (st === 'stun') r.set(2, 0.8);
    r.apply(st === 'atk' || st === 'dash' ? 28 : 12, dt);
    morto(r, st, k, 1.4);
  },
);

reg(
  'wasp',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 1.3, 0],
        [1, 0, 1.36, 0.22],
        [1, 0, 1.3, -0.2],
        [1, 0.1, 1.48, 0],
        [1, -0.1, 1.48, 0],
      ];
    k.b(1, () => {
      k.sph(0.2, 0, 1.32, 0, { c: d, kz: 1.1 }).sph(0.15, 0, 1.42, 0.02, { c, ky: 0.7 });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(0.014, 0.02, 0.24, s * 0.17, 1.14, 0.12 - i * 0.12, { c: d, rz: s * 0.7, mid: 1, s: 5 }).cyl(0.004, 0.014, 0.26, s * 0.2, 0.94, 0.12 - i * 0.12, { c: d, rz: s * -0.35, mid: 1, s: 5 });
    });
    k.b(2, () => {
      k.sph(0.16, 0, 1.38, 0.3, { c, ky: 1.05 });
      for (const s of [-1, 1]) k.sph(0.075, s * 0.1, 1.42, 0.38, { c: '#d02a2a', ky: 1.4, e: 0.9, s: 10 }).cyl(0.005, 0.012, 0.26, s * 0.07, 1.5, 0.36, { c: d, rx: 0.6, rz: s * -0.4, s: 5 }).cyl(0, 0.025, 0.12, s * 0.04, 1.23, 0.42, { c: d, rx: 1.9, rz: s * 0.4, s: 4 });
    });
    k.b(3, () => {
      for (let i = 0; i < 6; i++) k.sph(0.21 - Math.abs(i - 1.6) * 0.035, 0, 1.27 - i * 0.045, -0.26 - i * 0.105, { c: i % 2 ? c : d, kz: 0.6, s: 14 });
      k.cyl(0, 0.03, 0.26, 0, 0.98, -0.93, { c: '#f4f0e0', rx: -2.2, s: 6 });
    });
    for (const [b, s] of [
      [4, 1],
      [5, -1],
    ])
      k.b(b, () => k.sph(0.36, s * 0.42, 1.52, -0.08, { c: '#dff2ff', kx: 1, ky: 0.03, kz: 0.36, ry: s * 0.3, e: 0.4 }).sph(0.26, s * 0.32, 1.5, -0.24, { c: '#dff2ff', ky: 0.03, kz: 0.36, ry: s * 0.7, e: 0.4 }));
    return new Rig(k, B, 'wasp', { ...o, handBone: 3, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      w = S(t * 46) * 0.6;
    r.set(1, clamp(sp / 5) * 0.3, S(t * 1.4) * 0.12);
    r.set(2, S(t * 2) * 0.12, S(t * 1.2) * 0.2);
    r.set(3, 0.2 + S(t * 3) * 0.12);
    r.set(4, 0, 0, w + 0.3);
    r.set(5, 0, 0, -w - 0.3);
    if (st === 'wind') {
      r.set(1, -0.4);
      r.set(3, -0.6);
    } else if (st === 'atk' || st === 'dash') {
      r.set(1, -0.6);
      r.set(3, -1.5);
    } else if (st === 'stun') r.set(1, 0.5);
    r.apply(40, dt);
    const y = st === 'die' ? -1.05 * eo(clamp(k * 2)) : st === 'stun' ? -0.7 : S(t * 3) * 0.12;
    r.inner.position.y = damp(r.inner.position.y, y, 9, dt);
    morto(r, st, k);
  },
);

// tarma delle stoffe: ali larghe con gli occhi disegnati, corpo peloso e antenne a pettine
reg(
  'moth',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 1.35, 0],
        [1, 0, 1.42, 0.24],
        [1, 0, 1.32, -0.18],
        [1, 0.1, 1.48, 0.05],
        [1, -0.1, 1.48, 0.05],
        [1, 0.1, 1.42, -0.12],
        [1, -0.1, 1.42, -0.12],
      ];
    k.b(1, () => {
      k.sph(0.21, 0, 1.38, 0.02, { c, kz: 1.1 });
      for (let i = 0; i < 9; i++) k.sph(0.075, 0.15 * S(i * 0.7), 1.4 + 0.11 * Math.cos(i * 0.7), 0.14, { c: i % 2 ? '#efe0bc' : c, s: 8 });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(0.018, 0.012, 0.26, s * 0.14, 1.1, 0.12 - i * 0.12, { c: d, rz: s * 0.5, mid: 1, s: 5 });
    });
    k.b(2, () => {
      k.sph(0.15, 0, 1.44, 0.32, { c }).cyl(0.008, 0.02, 0.2, 0, 1.2, 0.42, { c: d, rx: 0.3, s: 6 });
      for (const s of [-1, 1]) {
        k.sph(0.068, s * 0.1, 1.47, 0.4, { c: o.eyes, e: 1.6, s: 10 });
        for (let i = 0; i < 6; i++) k.sph(0.018, s * (0.06 + i * 0.045), 1.57 + i * 0.045, 0.36 + i * 0.03, { c: d, s: 6 }).box(0.1 - i * 0.012, 0.008, 0.014, s * (0.09 + i * 0.045), 1.57 + i * 0.045, 0.36 + i * 0.03, { c: '#efe0bc', rz: s * -0.4 });
      }
    });
    k.b(3, () => {
      for (let i = 0; i < 6; i++) k.sph(0.18 - i * 0.02, 0, 1.3 - i * 0.05, -0.2 - i * 0.1, { c: i % 2 ? d : c, kz: 0.7, s: 13 });
    });
    for (const [b, s] of [[4, 1], [5, -1]])
      k.b(b, () => {
        k.sph(0.52, s * 0.54, 1.5, 0.06, { c, ky: 0.025, kz: 0.62, ry: s * -0.28, s: 16 }).sph(0.49, s * 0.6, 1.503, 0.06, { c: d, ky: 0.026, kz: 0.5, kx: 0.9, ry: s * -0.28 });
        k.sph(0.13, s * 0.66, 1.505, 0.08, { c: '#f4e8c8', ky: 0.13 }).sph(0.085, s * 0.66, 1.508, 0.08, { c: '#2a1a14', ky: 0.23 }).sph(0.035, s * 0.68, 1.512, 0.1, { c: o.eyes, ky: 0.6, e: 1.6, s: 8 });
        for (let i = 0; i < 4; i++) k.cyl(0.004, 0.014, 0.85, s * 0.5, 1.51, 0.22 - i * 0.12, { c: '#efe0bc', rz: s * -1.57, ry: s * (0.3 - i * 0.2), mid: 1, s: 4 });
      });
    for (const [b, s] of [[6, 1], [7, -1]]) k.b(b, () => k.sph(0.36, s * 0.38, 1.44, -0.28, { c, ky: 0.03, kz: 0.8, ry: s * 0.5 }).sph(0.27, s * 0.42, 1.443, -0.3, { c: '#efe0bc', ky: 0.04, kz: 0.7, ry: s * 0.5 }));
    return new Rig(k, B, 'moth', { ...o, handBone: 2, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      w = st === 'dash' ? 0.9 : S(t * 15) * 0.85;
    r.set(1, clamp(sp / 5) * 0.3, S(t * 1.1) * 0.15, S(t * 1.7) * 0.08);
    r.set(2, S(t * 1.8) * 0.12, S(t * 1.3) * 0.25);
    r.set(3, 0.25 + S(t * 2.4) * 0.12);
    r.set(4, 0, 0, w + 0.15);
    r.set(5, 0, 0, -w - 0.15);
    r.set(6, 0, 0, S(t * 15 - 0.7) * 0.65);
    r.set(7, 0, 0, -S(t * 15 - 0.7) * 0.65);
    if (st === 'wind' || st === 'cast') r.set(1, -0.55);
    else if (st === 'atk' || st === 'dash') r.set(1, 0.45);
    else if (st === 'stun') r.set(1, 0.6);
    r.apply(30, dt);
    const y = st === 'die' ? -1.1 * eo(clamp(k * 2)) : st === 'stun' ? -0.75 : S(t * 2.3) * 0.2;
    r.inner.position.y = damp(r.inner.position.y, y, 8, dt);
    morto(r, st, k);
  },
);

// spoletta del cotonificio: un rocchetto di filo che rotola, con l'ago infilato di traverso
reg(
  'spool',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.62, 0],
        [0, 0, 0.62, 0],
        [2, 0.55, 0.62, 0],
      ];
    k.b(1, () => {
      k.cyl(0.36, 0.36, 0.76, 0, 0.62, 0, { c, rz: 1.57, mid: 1, s: 18 });
      for (let i = 0; i < 11; i++) k.tor(0.4 + 0.045 * S(i * 0.62), 0.045, -0.35 + i * 0.07, 0.62, 0, { c: i % 3 ? c : '#d86a58', ry: 1.57, s: 22 });
      for (const s of [-1, 1]) {
        k.cyl(0.6, 0.6, 0.1, s * 0.47, 0.62, 0, { c: d, rz: 1.57, mid: 1, s: 22, p: 2 }).tor(0.58, 0.035, s * 0.47, 0.62, 0, { c: '#5a3a20', ry: 1.57, s: 26 });
        for (let i = 0; i < 6; i++) k.at(s * 0.53, 0.62, 0, 0, () => k.sph(0.06, 0, 0.4, 0, { c: '#5a3a20', s: 7 }), (i * TAU) / 6);
      }
    });
    k.b(2, () => {
      for (const s of [-1, 1]) k.sph(0.12, s * 0.17, 0.76, 0.43, { c: '#fff4d8', kz: 0.7, s: 12 }).sph(0.06, s * 0.16, 0.75, 0.52, { c: o.eyes, e: 2.4, s: 8 }).box(0.24, 0.05, 0.06, s * 0.17, 0.87, 0.47, { c: '#5a1c16', rz: s * -0.4 });
      k.box(0.3, 0.05, 0.05, 0, 0.5, 0.47, { c: '#3a1410' });
      for (let i = 0; i < 4; i++) k.cyl(0.03, 0, 0.07, -0.1 + i * 0.066, 0.46, 0.49, { c: '#fff4e0', s: 4 });
    });
    k.b(3, () => k.cyl(0.012, 0.035, 1.5, 0.62, 0.62, 0.2, { c: '#dfe6ea', rx: 1.57, mid: 1, s: 8, p: 4 }).tor(0.05, 0.016, 0.62, 0.62, -0.58, { c: '#dfe6ea', ry: 1.57, s: 12 }).cyl(0.012, 0.012, 0.5, 0.62, 0.5, -0.72, { c, rx: 0.7, s: 5 }));
    return new Rig(k, B, 'spool', { ...o, handBone: 3, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.ph += dt * (st === 'dash' ? 16 : st === 'stun' || st === 'die' ? 0 : sp * 1.7 + (st === 'wind' ? 14 : 0));
    r.set(1, r.ph);
    r.set(2, S(t * 2) * 0.05, 0, S(t * 3) * 0.05 * (1 + sp));
    r.set(3, S(t * 1.5) * 0.12);
    if (st === 'wind') r.set(3, -0.9);
    else if (st === 'atk') r.set(3, k < 0.5 ? 0.9 : 0.1);
    else if (st === 'stun') r.set(2, 0.35, 0, S(t * 5) * 0.15);
    r.apply(st === 'atk' ? 28 : 18, dt);
    r.inner.position.y = Math.abs(S(r.ph * 0.5)) * 0.05 * clamp(sp);
    morto(r, st, k, 1.35);
  },
);

// lo Spirito di Vino: un'ombra color rosso rubino che esce dalla sua botte, col calice in mano
reg(
  'spirito',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      vino = { c, e: 0.22 },
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.1, 0],
        [1, 0, 1.15, 0],
        [2, 0, 2.02, 0.04],
        [2, 0.44, 1.86, 0],
        [4, 0.84, 1.6, 0.16],
        [2, -0.44, 1.86, 0],
        [6, -0.84, 1.6, 0.16],
      ];
    // la botte, con le doghe panciute e la spina d'ottone
    k.b(1, () => {
      k.cyl(0.86, 0.7, 0.62, 0, 0, 0, { c: '#8a5434', p: 2, s: 24 }).cyl(0.72, 0.86, 0.62, 0, 0.62, 0, { c: '#8a5434', p: 2, s: 24 });
      for (const [y, r] of [[0.08, 0.74], [0.4, 0.83], [0.78, 0.84], [1.1, 0.76]]) k.cyl(r + 0.012, r + 0.012, 0.075, 0, y, 0, { c: '#4a4a54', p: 4, s: 24 });
      k.tor(0.7, 0.05, 0, 1.24, 0, { c: '#6a3c22', rx: 1.57, s: 26 }).cyl(0.66, 0.66, 0.02, 0, 1.2, 0, { c, e: 1.2, s: 24 });
      k.cyl(0.05, 0.05, 0.2, 0, 0.3, 0.88, { c: d, rx: 1.57, mid: 1, s: 10, p: 4 }).box(0.2, 0.045, 0.045, 0, 0.36, 0.93, { c: d, p: 4 }).sph(0.045, 0, 0.17, 0.96, { c, e: 1.2, ky: 1.4, s: 8 });
      for (const s of [-1, 1]) k.box(0.1, 0.3, 0.2, s * 0.5, -0.1, 0.45, { c: '#5a3420', p: 2 }).box(0.1, 0.3, 0.2, s * 0.5, -0.1, -0.45, { c: '#5a3420', p: 2 });
    });
    // il corpo di vino: gonfio, col panciotto dell'oste e le bolle
    k.b(2, () => {
      k.cyl(0.5, 0.64, 0.4, 0, 1.12, 0, { ...vino, s: 22 }).sph(0.56, 0, 1.62, 0, { ...vino, ky: 0.8, s: 22 });
      for (const s of [-1, 1]) k.sph(0.2, s * 0.43, 1.86, 0, { ...vino, s: 14 }).box(0.24, 0.5, 0.05, s * 0.2, 1.42, 0.5, { c: '#241018', rz: s * 0.16, rx: -0.12 });
      for (let i = 0; i < 3; i++) k.sph(0.045, 0, 1.44 + i * 0.16, 0.58 - Math.abs(i - 1) * 0.02, { c: d, e: 0.4, s: 8 });
      for (let i = 0; i < 9; i++) k.sph(0.045 + (i % 3) * 0.02, S(i * 2.4) * 0.6, 1.25 + (i % 4) * 0.11, Math.cos(i * 2.4) * 0.6, { c: '#ff9ab8', e: 0.8, s: 8 });
    });
    k.b(3, () => {
      k.sph(0.38, 0, 2.32, 0.04, { ...vino, ky: 0.96, s: 24 }).sph(0.12, 0, 2.26, 0.43, { c: '#ff6a7a', e: 0.35, s: 12 });
      for (const s of [-1, 1]) {
        k.sph(0.095, s * 0.15, 2.4, 0.35, { c: '#2a0a30', ky: 1.15, kz: 0.5, s: 14 }).sph(0.058, s * 0.15, 2.39, 0.39, { c: o.eyes, e: 2.6, ky: 1.1, kz: 0.6, s: 12 }).box(0.2, 0.045, 0.06, s * 0.17, 2.54, 0.36, { c: '#241018', rz: s * -0.28 });
        // i baffi arricciati
        for (let i = 0; i < 5; i++) k.sph(0.075 - i * 0.011, s * (0.07 + i * 0.075), 2.15 + (i > 2 ? (i - 2) * 0.05 : -i * 0.012), 0.4 - i * 0.03, { c: '#241018', s: 10 });
      }
      k.sph(0.15, 0, 2.05, 0.33, { c: '#2a0a30', ky: 0.42, kz: 0.45, s: 14 });
      // corona di pampini e due grappoli
      for (let i = 0; i < 12; i++) k.at(0, 2.56, 0.02, (i * TAU) / 12, () => k.box(0.17, 0.035, 0.15, 0, 0, 0.33, { c: i % 2 ? '#5a9a3a' : '#7ab84a', rx: -0.7 }));
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.sph(0.05, s * (0.38 + S(i * 2.1) * 0.05), 2.5 - i * 0.034, 0.06 + Math.cos(i * 2.1) * 0.055, { c: i % 2 ? '#6a2a88' : '#8a3ab0', e: 0.3, s: 8 });
    });
    for (const [a, s] of [[4, 1], [6, -1]]) {
      k.b(a, () => k.cyl(0.11, 0.15, 0.5, s * 0.64, 1.73, 0.08, { ...vino, rz: s * 0.98, mid: 1, s: 12 }));
      k.b(a + 1, () => {
        k.cyl(0.13, 0.1, 0.42, s * 0.9, 1.46, 0.32, { ...vino, rx: 1.1, rz: s * 0.2, mid: 1, s: 12 }).cyl(0.16, 0.16, 0.09, s * 0.93, 1.4, 0.46, { c: '#f4e8d8', rx: 1.1, mid: 1, s: 14 }).sph(0.15, s * 0.95, 1.36, 0.58, { ...vino, s: 14 });
        for (let i = 0; i < 3; i++) k.sph(0.06, s * 0.95 + (i - 1) * 0.09, 1.33, 0.71, { ...vino, s: 8 });
      });
    }
    // il calice, grande come un secchio
    k.b(7, () => k.cyl(0.13, 0.13, 0.025, -0.95, 1.36, 0.74, { c: d, p: 4, s: 18 }).cyl(0.03, 0.03, 0.24, -0.95, 1.38, 0.74, { c: d, p: 4, s: 10 }).cyl(0.22, 0.09, 0.26, -0.95, 1.6, 0.74, { c: d, p: 4, s: 20 }).cyl(0.2, 0.2, 0.02, -0.95, 1.85, 0.74, { c: '#c0205a', e: 1.1, s: 20 }));
    return new Rig(k, B, 'spirito', { ...o, handBone: 7, scale: o.h || 1 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    let K = 9;
    r.set(1, 0, 0, S(t * 2.1) * 0.025 + S(t * 7) * 0.05 * clamp(sp));
    r.set(2, 0.05 + S(t * 1.3) * 0.06, S(t * 0.7) * 0.14, S(t * 1.1) * 0.09);
    r.set(3, S(t * 1.7) * 0.08, S(t * 0.9) * 0.22, S(t * 1.3 + 1) * 0.12);
    r.set(4, 0.1, 0, 0.1 + S(t * 1.5) * 0.14);
    r.set(5, -0.2 + S(t * 1.9) * 0.15);
    r.set(6, -0.1, 0, -0.15 - S(t * 1.2) * 0.12);
    r.set(7, -0.25 + S(t * 1.2) * 0.1);
    if (st === 'wind') {
      // si scola il calice
      K = 8;
      r.set(2, -0.28);
      r.set(3, -0.4);
      r.set(6, -0.7, 0.5, 0.5);
      r.set(7, -1.1);
      r.set(4, 0, 0, 0.9);
    } else if (st === 'atk' || st === 'dash') {
      K = 24;
      r.set(2, k < 0.5 ? 0.5 : 0.15, k < 0.5 ? 0.6 : -0.3);
      r.set(6, k < 0.5 ? -1.4 : 0.2, 0, -0.5);
      r.set(4, k < 0.5 ? -1.2 : 0, 0, 0.6);
    } else if (st === 'cast') {
      r.set(4, -0.6, 0, 1.2);
      r.set(6, -0.6, 0, -1.2);
      r.set(3, -0.35);
    } else if (st === 'stun') {
      r.set(2, 0.35, 0, S(t * 5) * 0.2);
      r.set(3, 0.3, 0, S(t * 5 + 1) * 0.3);
    } else if (st === 'die') {
      K = 5;
      r.set(2, 0.9);
      r.set(3, 0.6);
    }
    r.apply(K, dt);
    r.inner.rotation.y = st === 'spin' ? r.inner.rotation.y + dt * 14 : 0;
    r.inner.position.y = Math.abs(S(t * 7)) * 0.08 * clamp(sp);
    const g = st === 'die' ? 1 - eo(clamp(k * 1.2)) * 0.96 : 1;
    r.b[2].scale.setScalar(g);
  },
);

// il Bisonte, carro attrezzi di Vero: cabina, corna sul paraurti, gru e gancio
reg(
  'truck',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      P = { p: 4 },
      B = [
        [-1, 0, 0, 0],
        [0, 0, 0.5, 0],
        [1, 0, 0.98, -0.45],
        [2, 0, 2.02, -1.62],
        [0, 0.68, 0.38, 1.12],
        [0, -0.68, 0.38, 1.12],
        [0, 0.68, 0.38, -1.02],
        [0, -0.68, 0.38, -1.02],
        [1, 0, 0.98, 0.86],
      ];
    k.b(1, () => {
      k.box(1.05, 0.2, 3.3, 0, 0.44, 0, { c: d, ...P });
      // cabina con i vetri inclinati
      k.box(1.42, 0.5, 1.12, 0, 0.6, 0.42, { c, ...P }).box(1.3, 0.5, 0.96, 0, 1.08, 0.36, { c, ...P }).box(1.36, 0.09, 1.06, 0, 1.56, 0.36, { c: '#c88a14', ...P });
      k.box(1.14, 0.38, 0.05, 0, 1.13, 0.845, { c: '#5fa8c8', e: 0.35, rx: -0.12 });
      for (const s of [-1, 1]) {
        k.box(0.04, 0.34, 0.6, s * 0.655, 1.14, 0.38, { c: '#5fa8c8', e: 0.3 }).box(0.05, 0.03, 0.18, s * 0.72, 0.92, 0.2, { c: '#e8e4d8' }).box(0.12, 0.2, 0.05, s * 0.83, 1.12, 0.82, { c: d });
        k.box(0.42, 0.12, 0.9, s * 0.56, 0.72, 1.12, { c, ...P }).box(0.4, 0.12, 0.94, s * 0.56, 0.72, -1.02, { c, ...P });
        for (let i = 0; i < 5; i++) k.box(0.02, 0.13, 0.17, s * 0.715, 0.66, -0.15 + i * 0.22, { c: i % 2 ? '#1c1c1e' : '#f2e6c8' });
      }
      // lampeggianti
      k.box(0.7, 0.05, 0.16, 0, 1.64, 0.3, { c: d });
      for (const s of [-1, 1]) k.cyl(0.07, 0.08, 0.13, s * 0.25, 1.68, 0.3, { c: '#ff9a2a', e: 2, s: 12 });
      // scarico
      k.cyl(0.055, 0.055, 1.05, 0.62, 0.95, -0.22, { c: '#a8b0b4', ...P }).cyl(0.075, 0.055, 0.1, 0.62, 1.98, -0.22, { c: '#6a7074' });
      // pianale, cassette e gruppo elettrogeno
      k.box(1.4, 0.1, 1.75, 0, 0.8, -1, { c: '#3a3e44', ...P }).box(0.5, 0.36, 0.55, -0.42, 0.9, -0.55, { c: '#b83a2c', ...P }).box(0.42, 0.06, 0.4, -0.42, 1.26, -0.55, { c: '#e8e4d8' }).box(0.3, 0.26, 0.7, 0.5, 0.9, -1.1, { c: '#7a5230' });
      k.tor(0.2, 0.07, -0.45, 1.0, -1.35, { c: '#1c1c1e', rx: 1.4, s: 18 });
      for (const s of [-1, 1]) k.box(0.14, 0.12, 0.04, s * 0.56, 0.62, -1.68, { c: '#e0301c', e: 1.4 });
    });
    // cofano, griglia, fari e corna
    k.b(8, () => {
      k.box(1.12, 0.42, 0.86, 0, 0.62, 1.3, { c, ...P }).box(1.0, 0.07, 0.8, 0, 1.04, 1.28, { c: '#c88a14', ...P });
      k.box(0.72, 0.32, 0.05, 0, 0.66, 1.75, { c: '#16181c' });
      for (let i = 0; i < 6; i++) k.box(0.05, 0.3, 0.05, -0.28 + i * 0.112, 0.67, 1.775, { c: '#c4ccd0', ...P });
      for (const s of [-1, 1]) {
        k.cyl(0.13, 0.14, 0.1, s * 0.47, 0.9, 1.74, { c: '#c4ccd0', rx: 1.57, mid: 1, s: 16, ...P }).cyl(0.1, 0.1, 0.04, s * 0.47, 0.9, 1.8, { c: o.eyes, rx: 1.57, mid: 1, s: 16, e: 3 }).box(0.3, 0.06, 0.12, s * 0.46, 1.03, 1.76, { c: d, rz: s * 0.28 });
        k.cyl(0.05, 0.09, 0.42, s * 0.78, 0.6, 1.86, { c: '#efe4c8', rz: s * -1.35, mid: 1, s: 9 }).cyl(0, 0.052, 0.4, s * 1.03, 0.76, 1.9, { c: '#efe4c8', rz: s * -0.18, mid: 1, s: 9 });
      }
      k.box(1.5, 0.2, 0.16, 0, 0.42, 1.84, { c: d, ...P }).box(0.4, 0.11, 0.02, 0, 0.46, 1.93, { c: '#f4f0e0' });
    });
    k.b(2, () => {
      k.cyl(0.16, 0.2, 0.2, 0, 0.88, -0.45, { c: d, s: 14, ...P });
      for (const s of [-1, 1]) k.box(0.09, 0.14, 1.62, s * 0.13, 1.42, -1.04, { c, rx: 0.73, ...P }).cyl(0.04, 0.04, 0.95, s * 0.13, 1.12, -0.94, { c: '#c4ccd0', rx: -0.95, mid: 1, s: 8, ...P });
      k.cyl(0.11, 0.11, 0.34, 0, 2.02, -1.6, { c: d, rz: 1.57, mid: 1, s: 14, ...P });
      for (let i = 0; i < 4; i++) k.box(0.36, 0.05, 0.12, 0, 1.12 + i * 0.27, -0.66 - i * 0.3, { c: i % 2 ? '#1c1c1e' : '#f2e6c8', rx: 0.73 });
    });
    k.b(3, () => k.cyl(0.018, 0.018, 0.7, 0, 1.3, -1.7, { c: '#2a2c30', s: 5 }).box(0.13, 0.16, 0.1, 0, 1.18, -1.7, { c: '#d83a28', ...P }).tor(0.11, 0.032, 0, 1.06, -1.7, { c: '#c4ccd0', arc: 4.2, rz: 2.2, s: 14, ry: 1.57 }));
    for (const [b, x, z] of [[4, 0.68, 1.12], [5, -0.68, 1.12], [6, 0.68, -1.02], [7, -0.68, -1.02]])
      k.b(b, () => {
        k.cyl(0.38, 0.38, 0.28, x, 0.38, z, { c: '#1c1c1e', rz: 1.57, mid: 1, s: 20 }).cyl(0.2, 0.2, 0.3, x, 0.38, z, { c: '#c4ccd0', rz: 1.57, mid: 1, s: 14, ...P }).cyl(0.07, 0.07, 0.33, x, 0.38, z, { c, rz: 1.57, mid: 1, s: 8 });
        for (let i = 0; i < 8; i++) k.at(x, 0.38, z, 0, () => k.box(0.27, 0.05, 0.09, 0, 0.35, 0, { c: '#2c2c30' }), (i * TAU) / 8);
      });
    // lucidato per le nozze: nastri bianchi e fiocchi
    if (o.nozze) {
      k.b(8, () => {
        for (const s of [-1, 1]) k.box(0.04, 0.02, 1.05, s * 0.27, 1.12, 1.3, { c: '#fffaf0', ry: s * -0.5, e: 0.25 }).sph(0.11, s * 0.12, 1.2, 1.72, { c: '#fffaf0', kx: 1.25, ky: 0.8, kz: 0.6, rz: s * 0.4, e: 0.25 });
        k.sph(0.06, 0, 1.2, 1.76, { c: '#ffe0ea', s: 8, e: 0.25 });
      });
      k.b(2, () => {
        for (let i = 0; i < 9; i++) k.sph(0.075, 0.2 * S(i * 1.9), 1.0 + i * 0.12, -0.55 - i * 0.125, { c: ['#ffffff', '#ffd6e0', '#f6e2a0'][i % 3], s: 8, e: 0.2 });
        for (const s of [-1, 1]) k.box(0.05, 0.75, 0.015, s * 0.12, 1.2, -1.72, { c: '#fffaf0', rz: s * 0.12, e: 0.25 });
      });
    }
    return new Rig(k, B, 'truck', { ...o, handBone: 3, scale: o.h || 1, bound: 4 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t,
      acceso = st !== 'die' && st !== 'stun';
    r.ph += dt * (st === 'dash' ? 26 : st === 'wind' ? 12 : acceso ? sp * 2 : 0);
    const v = acceso ? 1 : 0.1;
    r.set(1, S(t * 31) * 0.006 * v + clamp(sp / 5) * -0.03, 0, S(t * 27) * 0.008 * v);
    r.set(2, S(t * 0.9) * 0.05, S(t * 0.6) * 0.08);
    r.set(3, S(t * 1.8) * 0.16 - clamp(sp / 5) * 0.25, 0, S(t * 1.3) * 0.12);
    r.set(8, acceso ? Math.max(0, S(t * 1.6)) * -0.04 : 0);
    for (let i = 4; i < 8; i++) r.set(i, r.ph);
    let K = 12;
    if (st === 'wind') {
      r.set(1, -0.2 + S(t * 42) * 0.02, 0, S(t * 37) * 0.02);
      r.set(8, -0.32);
      r.set(2, -0.35);
    } else if (st === 'atk') {
      K = 20;
      r.set(1, k < 0.5 ? 0.16 : 0.02);
      r.set(2, k < 0.5 ? 0.9 : 0.2, S(k * 6) * 0.4);
      r.set(8, -0.45);
    } else if (st === 'cast') {
      r.set(2, 0.3 + S(t * 5) * 0.2, t % 1 > 0.5 ? 0.5 : -0.5);
      r.set(8, -0.55 + S(t * 9) * 0.1);
    } else if (st === 'dash') {
      K = 18;
      r.set(1, 0.07);
      r.set(8, 0.03);
      r.set(3, -0.8);
    } else if (st === 'hit') r.set(1, -0.06, 0, 0.05);
    else if (st === 'stun') {
      r.set(1, 0.08, 0, 0.07);
      r.set(8, -0.7);
    } else if (st === 'die') {
      r.set(1, 0.1, 0, 0.1);
      r.set(8, -0.9);
      r.set(2, 0.25);
    }
    r.inner.rotation.y = st === 'spin' ? -k * TAU * 2 : 0;
    r.apply(K, dt);
    r.inner.position.y = damp(r.inner.position.y, st === 'die' ? -0.12 : 0, 8, dt);
  },
);

reg(
  'dragon',
  o => {
    const k = new Kit(),
      c = o.coat,
      d = o.trim,
      hot = o.luce || '#ff7a2a',
      P = { p: 4 },
      B = [
        [-1, 0, 0, 0],
        [0, 0, 1, 0],
        [1, 0, 1.18, 0.5],
        [2, 0, 1.52, 0.82],
        [3, 0, 1.86, 1.02],
        [4, 0, 1.82, 1.12],
        [1, 0.26, 1.32, 0.12],
        [6, 1.1, 1.75, 0],
        [1, -0.26, 1.32, 0.12],
        [8, -1.1, 1.75, 0],
        [1, 0.3, 0.85, 0.42],
        [1, -0.3, 0.85, 0.42],
        [1, 0.3, 0.85, -0.42],
        [1, -0.3, 0.85, -0.42],
        [1, 0, 1, -0.6],
        [14, 0, 0.92, -1.15],
        [15, 0, 0.86, -1.7],
      ];
    k.b(1, () => {
      k.sph(0.42, 0, 1.02, 0.18, { c, ky: 0.95, kz: 1.35, ...P }).sph(0.36, 0, 0.98, -0.35, { c, kz: 1.25, ...P }).sph(0.32, 0, 0.82, 0.05, { c: d, kz: 1.9, ky: 0.8 });
      k.cyl(0.13, 0.13, 0.1, 0, 1.0, 0.72, { c: '#3a3634', rx: 1.4, mid: 1 }).sph(0.11, 0, 1.0, 0.74, { c: hot, e: 2.6 });
      if (o.sella) {
        // quattro posti di cuoio al posto delle creste, col maniglione
        k.box(0.3, 0.07, 1.5, 0, 1.34, -0.24, { c: '#5a3222', p: 2 }).box(0.62, 0.03, 0.12, 0, 1.3, 0.3, { c: '#3a2418' }).box(0.6, 0.03, 0.12, 0, 1.28, -0.55, { c: '#3a2418' });
        for (let i = 0; i < 4; i++) k.sph(0.15, 0, 1.4, 0.34 - i * 0.38, { c: '#7a4830', ky: 0.36, kz: 1.05, s: 12 }).cyl(0.016, 0.016, 0.2, 0, 1.5, 0.5 - i * 0.38, { c: '#c4ccd0', rz: 1.57, mid: 1, s: 6 });
      } else for (let i = 0; i < 6; i++) k.cyl(0, 0.075, 0.28, 0, 1.34 - Math.abs(i - 2) * 0.03, 0.42 - i * 0.2, { c: d, rx: -0.6, s: 4 });
      if (!o.sella) for (const s of [-1, 1]) k.cyl(0.05, 0.06, 0.34, s * 0.16, 1.28, -0.5, { c: '#4a4f52', rx: -0.8 }).cyl(0.045, 0.045, 0.03, s * 0.16, 1.5, -0.74, { c: hot, rx: -0.8, e: 2 });
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.sph(0.022, s * 0.4, 1.08, 0.5 - i * 0.15, { c: '#d0d8da', s: 6 });
    });
    k.b(2, () => {
      k.cyl(0.19, 0.27, 0.5, 0, 1.32, 0.66, { c, rx: 0.75, mid: 1, ...P }).tor(0.2, 0.03, 0, 1.36, 0.68, { c: d, rx: -0.8 });
      k.cyl(0, 0.06, 0.2, 0, 1.52, 0.55, { c: d, rx: -0.7, s: 4 });
    });
    k.b(3, () => k.cyl(0.15, 0.19, 0.42, 0, 1.68, 0.9, { c, rx: 0.55, mid: 1, ...P }).tor(0.16, 0.026, 0, 1.7, 0.92, { c: d, rx: -1 }).cyl(0, 0.05, 0.18, 0, 1.84, 0.76, { c: d, rx: -0.7, s: 4 }));
    k.b(4, () => {
      k.sph(0.21, 0, 1.93, 1.08, { c, kz: 1.1, ...P }).box(0.24, 0.13, 0.42, 0, 1.86, 1.32, { c, p: 4 }).box(0.17, 0.05, 0.36, 0, 1.98, 1.32, { c: d });
      for (const s of [-1, 1]) {
        k.sph(0.045, s * 0.15, 1.98, 1.22, { c: hot, e: 3, s: 8 }).cyl(0, 0.055, 0.46, s * 0.14, 2.05, 0.96, { c: d, rx: -1.05, rz: s * -0.3, s: 6 }).sph(0.024, s * 0.07, 1.96, 1.52, { c: hot, e: 1.6, s: 6 });
        for (let i = 0; i < 4; i++) k.cyl(0.018, 0, 0.08, s * 0.1, 1.79, 1.24 + i * 0.09, { c: '#f0f0e8', s: 4 });
      }
    });
    k.b(5, () => {
      k.box(0.2, 0.06, 0.38, 0, 1.75, 1.3, { c: d }).box(0.12, 0.03, 0.3, 0, 1.815, 1.3, { c: hot, e: 1.3 });
    });
    for (const [a, b, s] of [
      [6, 7, 1],
      [8, 9, -1],
    ]) {
      k.b(a, () => {
        k.cyl(0.06, 0.09, 1, s * 0.68, 1.55, 0.1, { c: d, rz: s * -1.12, mid: 1, s: 8 });
        for (let i = 0; i < 5; i++) k.box(0.2, 0.022, 1.0, s * (0.36 + i * 0.17), 1.42 + i * 0.085, -0.42, { c: i % 2 ? '#a8b4b8' : '#8f9ca2', rz: s * 0.45, p: 4 });
        k.cyl(0.2, 0.2, 0.34, s * 0.72, 1.36, -0.05, { c: '#59646a', rx: 1.57, mid: 1, s: 16 }).cyl(0.16, 0.16, 0.36, s * 0.72, 1.36, -0.05, { c: hot, rx: 1.57, mid: 1, e: 1.8, s: 16 });
        for (let i = 0; i < 6; i++) k.at(s * 0.72, 1.36, 0.14, 0, () => k.box(0.05, 0.16, 0.02, 0, 0, 0, { c: '#2a3034' }), 0, (i * TAU) / 6);
      });
      k.b(b, () => {
        k.cyl(0.02, 0.06, 1.35, s * 1.76, 1.88, 0.02, { c: d, rz: s * -1.4, mid: 1, s: 7 });
        for (let i = 0; i < 7; i++) k.box(0.2, 0.02, 1.08 - i * 0.12, s * (1.2 + i * 0.18), 1.8 + i * 0.025, -0.46 + i * 0.05, { c: i % 2 ? '#a8b4b8' : '#8f9ca2', ry: s * -0.08 * i, p: 4 });
      });
    }
    for (const [b, s, z] of [
      [10, 1, 0.42],
      [11, -1, 0.42],
      [12, 1, -0.42],
      [13, -1, -0.42],
    ])
      k.b(b, () => {
        k.sph(0.17, s * 0.32, 0.84, z, { c, ky: 1.3, ...P }).cyl(0.12, 0.08, 0.44, s * 0.34, 0.34, z - 0.04, { c: d, s: 9 }).cyl(0.075, 0.09, 0.32, s * 0.34, 0.06, z, { c, s: 9, ...P }).sph(0.13, s * 0.34, 0.07, z + 0.07, { c: d, ky: 0.5, kz: 1.3 });
        for (const q of [-1, 0, 1]) k.cyl(0, 0.03, 0.14, s * 0.34 + q * 0.07, 0.04, z + 0.2, { c: '#e8e4d8', rx: 1.7, s: 4 });
      });
    [
      [14, 0.27, 0.2, 1, -0.55, 0.92, -1.15],
      [15, 0.2, 0.13, 0.92, -1.15, 0.86, -1.7],
      [16, 0.13, 0.05, 0.86, -1.7, 0.84, -2.3],
    ].forEach(([b, a, e, y0, z0, y1, z1]) =>
      k.b(b, () => {
        k.cyl(a, e, Math.hypot(y1 - y0, z1 - z0) * 1.08, 0, (y0 + y1) / 2, (z0 + z1) / 2, { c, rx: 1.57 + Math.atan2(y0 - y1, z0 - z1), mid: 1, ...P }).tor(a, 0.03, 0, y0, z0 - 0.06, { c: d });
        k.cyl(0, 0.06, 0.2, 0, (y0 + y1) / 2 + a * 0.75, (z0 + z1) / 2, { c: d, rx: -0.7, s: 4 });
      }),
    );
    k.b(16, () => k.cyl(0, 0.17, 0.5, 0, 0.84, -2.45, { c: '#c8d2d6', rx: -1.57, mid: 1, s: 4, fz: 0.35 }));
    return new Rig(k, B, 'dragon', { ...o, handBone: 4, scale: o.h || 1, bound: 4 });
  },
  (r, s) => {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.ph += dt * (sp * 0.9 + 0.01);
    const a = clamp(sp / 2) * 0.5,
      p = r.ph,
      f = S(t * 1.6);
    r.set(1, S(t * 1.2) * 0.02);
    r.set(2, S(t * 1.2) * 0.05, S(t * 0.7) * 0.12);
    r.set(3, S(t * 1.2 + 0.6) * 0.06, S(t * 0.7 + 0.5) * 0.12);
    r.set(4, 0.05, S(t * 0.7 + 1) * 0.12);
    r.set(5, 0.08 + Math.max(0, S(t * 1.1)) * 0.1);
    r.set(6, 0, 0, f * 0.12 + 0.12);
    r.set(7, 0, 0, f * 0.16 - 0.55);
    r.set(8, 0, 0, -f * 0.12 - 0.12);
    r.set(9, 0, 0, -f * 0.16 + 0.55);
    r.set(10, S(p) * a);
    r.set(11, S(p + Math.PI) * a);
    r.set(12, S(p + Math.PI) * a);
    r.set(13, S(p) * a);
    for (let i = 0; i < 3; i++) r.set(14 + i, S(t * 0.9 + i) * 0.06, S(t * 1.1 - i * 0.8) * 0.28);
    let K = 8;
    if (s.vola > 0.15) {
      // in volo: ali larghe che battono lente, zampe raccolte, coda distesa
      const v = clamp(s.vola),
        b = S(t * 5.2);
      K = 12;
      for (const [i, q] of [[6, 1], [8, -1]]) {
        r.set(i, 0, 0, q * (0.12 + b * 0.42 * v));
        r.set(i + 1, 0, 0, q * (-0.28 + S(t * 5.2 - 0.9) * 0.4 * v));
      }
      r.set(2, 0.28 * v, S(t * 0.7) * 0.06);
      r.set(3, 0.16 * v);
      r.set(4, -0.3 * v);
      for (const i of [10, 11]) r.set(i, 0.95 * v);
      for (const i of [12, 13]) r.set(i, 1.15 * v);
      for (let i = 0; i < 3; i++) r.set(14 + i, 0.05 + b * 0.05, S(t * 1.4 - i * 0.8) * 0.12);
    }
    if (st === 'wind') {
      r.set(1, -0.22);
      r.set(2, -0.45);
      r.set(4, 0.5);
      r.set(5, 0.7);
      r.set(6, 0, 0, 0.75);
      r.set(8, 0, 0, -0.75);
      r.set(7, 0, 0, 0.1);
      r.set(9, 0, 0, -0.1);
      r.set(10, -0.7);
      r.set(11, -0.7);
    } else if (st === 'atk') {
      K = 20;
      r.set(1, 0.1);
      r.set(2, k < 0.5 ? 0.65 : 0.2);
      r.set(3, 0.2);
      r.set(5, 0.5);
      r.set(6, 0, 0, -0.35);
      r.set(8, 0, 0, 0.35);
    } else if (st === 'cast') {
      r.set(2, 0.3, S(t * 2.4) * 0.45);
      r.set(3, 0.1);
      r.set(4, -0.2);
      r.set(5, 0.75);
      r.set(6, 0, 0, 0.5);
      r.set(8, 0, 0, -0.5);
    } else if (st === 'spin') {
      K = 18;
      r.set(14, 0, 0.6);
      r.set(15, 0, 0.5);
      r.set(16, 0, 0.4);
    } else if (st === 'dash') {
      K = 18;
      r.set(1, 0.12);
      r.set(2, 0.5);
      r.set(6, 0, -0.6, 0.3);
      r.set(8, 0, 0.6, -0.3);
    } else if (st === 'stun') {
      r.set(2, 0.7);
      r.set(3, 0.4);
      r.set(6, 0, 0, -0.5);
      r.set(8, 0, 0, 0.5);
    }
    if (st === 'dorme') {
      // accucciato, il collo a terra girato verso la coda
      K = 3;
      const q = S(t * 0.8) * 0.03;
      r.set(1, q);
      r.set(2, 0.95 + q, 0.35);
      r.set(3, 0.35, 0.4);
      r.set(4, -0.75, 0.25);
      r.set(5, 0);
      for (const i of [10, 11, 12, 13]) r.set(i, i < 12 ? -1.3 : 1.3);
      r.set(6, 0, 0.5, -0.45 + q);
      r.set(8, 0, -0.5, 0.45 - q);
      for (let i = 0; i < 3; i++) r.set(14 + i, 0.02, 0.5);
    }
    r.inner.rotation.y = st === 'spin' ? -k * TAU * 2 : 0;
    if (st === 'die') {
      r.set(2, 0.9);
      r.set(3, 0.3);
      for (const i of [10, 11, 12, 13]) r.set(i, i < 12 ? -1.3 : 1.3);
      r.set(6, 0, 0, -0.6);
      r.set(8, 0, 0, 0.6);
    }
    r.apply(K, dt);
    r.inner.position.y = damp(r.inner.position.y, st === 'dorme' ? -0.6 : st === 'die' ? -0.62 * clamp(k * 2) : 0, 8, dt);
  },
);

/* ---------- I gatti di Fabri ---------- */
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
