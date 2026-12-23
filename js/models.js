// Modelli procedurali: costruttore di geometrie, personaggi, creature e animazioni.
import { THREE, TAU, clamp, lerp, smooth, damp, rng } from './core.js';
import { envMat, inkMat, makeMat } from './gfx.js';

const V = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), NM = new THREE.Matrix3(), M1 = new THREE.Matrix4();
const cache = new Map();
const geo = (k, f) => { let g = cache.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); cache.set(k, g); } return g; };

export class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.F = []; this.O = []; this.I = []; this.W = []; this.m = new THREE.Matrix4(); this.st = []; this.bone = 0; this.seed = 1; this.r = rng(7); }
  at(x, y, z, ry = 0, f, rx = 0, rz = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(M1.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), N.set(s, s, s))); f(this); this.m = this.st.pop(); return this; }
  b(i, f) { const o = this.bone; this.bone = i; f(this); this.bone = o; return this; }
  // o: c colore, p motivo, e emissione, ao ombra alla base, rx ry rz, w pesi(x,y,z)->[[osso,peso],...]
  add(g, sx, sy, sz, x, y, z, o = {}, cyl = false) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; C.set(o.c ?? '#888'); const { r, g: gg, b } = C;
    const loc = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    const w = this.m.clone().multiply(loc); NM.setFromMatrix4(w); const sd = this.r(), ao = o.ao ?? (sy > 2.2 ? .34 : 0), rad = Math.max(sx, sz);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * sx, ly = p.getY(i) * sy, lz = p.getZ(i) * sz; N.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize(); const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
      let u, v; if (cyl && ay < .75) { u = uv.getX(i) * TAU * rad * .5; v = ly * Math.hypot(1, ay); } else if (ay > ax && ay > az) { u = lx; v = lz; } else if (ax > az) { u = lz; v = ly; } else { u = lx; v = ly; }
      this.U.push(u + x * .37, v); const l = Math.hypot(lx, ly, lz) || 1; V.set(lerp(lx / l, N.x, .5), lerp(ly / l, N.y, .5), lerp(lz / l, N.z, .5)).applyMatrix3(NM).normalize(); this.O.push(V.x, V.y, V.z);
      const wts = o.w ? o.w(V.set(lx, ly, lz)) : null; V.set(lx, ly, lz).applyMatrix4(w); this.P.push(V.x, V.y, V.z); N.applyMatrix3(NM).normalize(); this.N.push(N.x, N.y, N.z);
      const k = ao ? 1 - ao * (1 - clamp((p.getY(i) + .5) * 1.15)) : 1; this.C.push(r * k, gg * k, b * k); this.F.push(o.p || 0, o.e || 0, o.mix || 0, sd);
      const q = wts || [[this.bone, 1]]; for (let j = 0; j < 4; j++) { this.I.push(q[j]?.[0] ?? 0); this.W.push(q[j]?.[1] ?? 0); }
    } return this;
  }
  box(w, h, d, x = 0, y = 0, z = 0, o) { return this.add(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), w, h, d, x, y + (o?.mid ? 0 : h / 2), z, o); }
  // tronco: raggio sopra rt, sotto rb
  cyl(rt, rb, h, x = 0, y = 0, z = 0, o = {}) { const s = o.s || 12, k = Math.max(rt, rb) || 1, a = +(rt / k).toFixed(2), b = +(rb / k).toFixed(2), op = !!o.open; return this.add(geo(`c${a},${b},${s},${op}`, () => new THREE.CylinderGeometry(a, b, 1, s, o.hs || 1, op)), k, h, k * (o.fz || 1), x, y + (o.mid ? 0 : h / 2), z, o, true); }
  sph(r, x = 0, y = 0, z = 0, o = {}) { const s = o.s || 14; return this.add(geo('s' + s, () => new THREE.SphereGeometry(1, s, Math.max(6, s * .7 | 0))), r * (o.kx || 1), r * (o.ky || 1), r * (o.kz || 1), x, y, z, o, true); }
  dome(r, x, y, z, o = {}) { return this.add(geo('d', () => new THREE.SphereGeometry(1, 22, 9, 0, TAU, 0, Math.PI / 2)), r, r * (o.ky || 1), r, x, y, z, o, true); }
  rock(r, x, y, z, o = {}) { return this.add(geo('r' + (o.d || 0), () => new THREE.IcosahedronGeometry(1, o.d || 0)), r * (o.kx || 1), r * (o.ky || 1), r * (o.kz || 1), x, y, z, { p: 6, ...o }); }
  peak(R, h, x, y, z, o = {}) { const v = this.r() * 4 | 0; return this.add(geo('pk' + v, () => { const g = new THREE.ConeGeometry(1, 1, 15, 7).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(X, Z), q = Math.round(a / TAU * 15 + 15) % 15, l = Math.round((Y + .5) * 7), n = Math.sin(q * 2.4 + v * 7 + l * .5) * .16 + Math.sin(q * 5.1 + l * 1.9 + v) * .14; if (l < 7) p.setXYZ(i, X * (1 + n) , Y + Math.sin(q * 3.7 + l * 2.3 + v) * .035, Z * (1 + n)); } g.computeVertexNormals(); return g; }), R, h, R, x, y + h / 2, z, { p: 6, ao: .2, ...o }); }
  tor(R, t, x, y, z, o = {}) { const q = +(t / R).toFixed(3), s = o.s || 28, a = o.arc || TAU; return this.add(geo(`t${q},${s},${a}`, () => new THREE.TorusGeometry(1, q, 6, s, a)), R, R, R, x, y, z, o); }
  roof(w, h, d, x, y, z, o) { return this.add(geo('g', () => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; }), w, h, d, x, y, z, { p: 3, ...o }); }
  geometry(skin) { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('puv', this.U, 2); f('fx', this.F, 4); if (skin) { f('od', this.O, 3); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.I, 4)); f('skinWeight', this.W, 4); } return g; }
  mesh(shadow = true) { const m = new THREE.Mesh(this.geometry(), envMat); m.castShadow = m.receiveShadow = shadow; return m; }
}

/* ---------- Ossatura ---------- */
export class Rig {
  constructor(kit, bones, kind, o = {}) {
    this.kind = kind; this.o = o; this.group = new THREE.Group(); this.inner = new THREE.Group(); this.group.add(this.inner); this.b = [];
    bones.forEach(([par, x, y, z]) => { const b = new THREE.Bone(); const p = par < 0 ? [0, 0, 0] : bones[par].slice(1); b.position.set(x - p[0], y - p[1], z - p[2]); b.userData.p = b.position.clone(); if (par >= 0) this.b[par].add(b); this.b.push(b); });
    const g = kit.geometry(true); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), o.bound || 3); this.mat = makeMat(true); this.mesh = new THREE.SkinnedMesh(g, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.ink = new THREE.SkinnedMesh(g, inkMat);
    for (const m of [this.mesh, this.ink]) m.boundingSphere = g.boundingSphere; this.inner.add(this.b[0]); this.inner.updateMatrixWorld(true); const sk = new THREE.Skeleton(this.b); this.inner.add(this.mesh, this.ink); this.mesh.bind(sk); this.ink.bind(sk);
    this.t = Math.random() * 9; this.ph = Math.random() * 6; this.T = bones.map(() => [0, 0, 0]); this.lift = 0; this.group.scale.setScalar(o.scale || 1);
  }
  set(i, x = 0, y = 0, z = 0) { const t = this.T[i]; t[0] = x; t[1] = y; t[2] = z; }
  apply(k, dt) { const f = 1 - Math.exp(-k * dt); for (let i = 0; i < this.b.length; i++) { const r = this.b[i].rotation, t = this.T[i]; r.x += (t[0] - r.x) * f; r.y += (t[1] - r.y) * f; r.z += (t[2] - r.z) * f; } }
  flash(v) { this.mat.userData.u.uFlash.value = v; }
  dissolve(v) { this.mat.userData.u.uDis.value = v; this.ink.visible = v < .02; }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); }
  hand(out) { return this.b[this.o.handBone ?? 12].getWorldPosition(out); }
  // s: {st stato, k avanzamento 0..1, sp velocita', v variante, dt, talk}
  anim(s) { this.t += s.dt; ANIM[this.kind](this, s); }
}

/* ---------- Umanoidi ---------- */
const HB = [[-1, 0, 0, 0], [0, 0, .94, 0], [1, 0, 1.08, 0], [2, 0, 1.52, 0], [2, .235, 1.43, 0], [4, .25, 1.15, 0], [2, -.235, 1.43, 0], [6, -.25, 1.15, 0], [1, .1, .92, 0], [8, .105, .5, 0], [1, -.1, .92, 0], [10, -.105, .5, 0], [7, -.25, .86, .02], [5, .25, .86, .02], [2, 0, 1.45, -.13]];
export function weapon(k, w, wc = '#c9d2dc', gl) {
  const gold = '#c99a3a', wood = '#5b3a24', e = gl ? .9 : 0;
  const W = {
    spada() { k.cyl(.02, .02, .2, 0, -.1, 0, { c: wood, s: 6 }).box(.24, .035, .05, 0, .1, 0, { c: gold }).box(.07, .82, .018, 0, .13, 0, { c: wc, e }).cyl(0, .036, .12, 0, .95, 0, { c: wc, s: 4, fz: .35, e }); },
    pugnale() { k.cyl(.017, .017, .14, 0, -.07, 0, { c: wood, s: 6 }).box(.12, .025, .04, 0, .07, 0, { c: gold }).box(.05, .3, .014, 0, .09, 0, { c: wc, e }).cyl(0, .026, .1, 0, .39, 0, { c: wc, s: 4, fz: .3, e }); },
    martello() { k.cyl(.026, .026, 1.15, 0, -.35, 0, { c: wood, s: 8 }).box(.42, .22, .22, 0, .74, 0, { c: wc, p: 4 }).box(.05, .26, .26, .2, .72, 0, { c: '#3a3634' }).box(.05, .26, .26, -.2, .72, 0, { c: '#3a3634' }); if (gl) k.box(.3, .1, .235, 0, .8, 0, { c: gl, e: 2 }); },
    mazza() { k.cyl(.02, .022, .55, 0, -.12, 0, { c: wood, s: 6 }).sph(.1, 0, .5, 0, { c: wc, s: 10 }); for (let i = 0; i < 6; i++) k.at(0, .5, 0, i * TAU / 6, () => k.box(.02, .2, .07, 0, -.1, .1, { c: gold })); if (gl) k.sph(.05, 0, .64, 0, { c: gl, e: 2 }); },
    alabarda() { k.cyl(.022, .022, 2.1, 0, -.85, 0, { c: wood, s: 6 }).cyl(0, .05, .4, 0, 1.25, 0, { c: wc, s: 4, fz: .4 }).box(.3, .3, .02, .16, 1.0, 0, { c: wc }).cyl(0, .05, .22, -.12, 1.12, 0, { c: gold, s: 4, rz: 1.5, mid: 1 }); },
    lancia() { k.cyl(.018, .018, 1.9, 0, -.75, 0, { c: wood, s: 6 }).cyl(0, .055, .36, 0, 1.15, 0, { c: wc, s: 4, fz: .35 }).box(.16, .05, .02, 0, 1.08, 0, { c: '#5f93b8' }); },
    bastone() { k.cyl(.02, .028, 1.55, 0, -.7, 0, { c: wood, s: 7 }).tor(.12, .02, 0, 1, 0, { c: gold, s: 16 }).tor(.12, .016, 0, 1, 0, { c: gold, s: 16, ry: 1.57 }).rock(.075, 0, 1, 0, { c: gl || '#79b8ff', p: 0, e: 2.2 }); },
    arco() { k.tor(.55, .02, -.32, 0, 0, { c: wood, arc: 2, rz: -1 }).box(.006, .95, .006, -.02, -.47, 0, { c: '#ddd' }); },
    stocco() { k.cyl(.016, .016, .16, 0, -.08, 0, { c: '#222', s: 6 }).tor(.06, .012, 0, .06, 0, { c: gold, s: 12, rx: 1.57 }).cyl(.004, .016, 1, 0, .08, 0, { c: '#2b2733', s: 5 }); },
    falce() { k.cyl(.03, .03, 2, 0, -.9, 0, { c: '#2a2530', s: 6 }).tor(.62, .045, .3, .62, 0, { c: wc, arc: 1.9, rz: .6 }); },
    sciabola() { k.cyl(.018, .018, .16, 0, -.08, 0, { c: wood, s: 6 }).tor(.07, .012, .03, 0, 0, { c: gold, s: 10, arc: 3.1, rz: -1.57 }).at(0, .08, 0, 0, () => { for (let i = 0; i < 6; i++) k.box(.055, .15, .015, -.012 * i * i * .35, i * .125, 0, { c: wc, rz: .035 * i }); }); }
  }; W[w]?.();
}
const HATS = {
  elmo(k, o) { k.sph(.162, 0, 1.7, -.005, { c: o.metal, ky: 1.12, s: 14 }).box(.03, .1, .33, 0, 1.84, -.02, { c: o.trim }).box(.26, .035, .03, 0, 1.7, .15, { c: o.trim }).box(.03, .16, .03, 0, 1.58, .16, { c: o.metal }); },
  cimiero(k, o) { HATS.elmo(k, o); k.tor(.17, .035, 0, 1.74, -.01, { c: o.cape || '#8e1b24', arc: 3.1, ry: 1.57 }); },
  cappuccio(k, o) { k.sph(.185, 0, 1.68, -.035, { c: o.coat, ky: 1.12, kz: 1.02 }).cyl(.05, .17, .14, 0, 1.79, -.06, { c: o.coat, rx: -.55 }).sph(.14, 0, 1.665, .062, { c: '#0a070c' }).cyl(.15, .24, .14, 0, 1.44, 0, { c: o.coat }); if (o.eyes) for (const s of [-1, 1]) k.sph(.017, s * .05, 1.68, .195, { c: o.eyes, e: 3, s: 6 }); },
  tricorno(k, o) { k.cyl(.1, .15, .1, 0, 1.76, 0, { c: o.trim }).cyl(.27, .24, .035, 0, 1.755, 0, { c: o.coat, s: 3, ry: Math.PI }).tor(.2, .012, 0, 1.79, 0, { c: '#c99a3a', rx: 1.57, s: 3 }); },
  maschera(k, o) { k.box(.2, .13, .06, 0, 1.52, .12, { c: '#2b2a2c' }).cyl(.035, .035, .07, .07, 1.54, .17, { c: o.metal, rx: 1.57, s: 8, mid: 1 }).cyl(.035, .035, .07, -.07, 1.54, .17, { c: o.metal, rx: 1.57, s: 8, mid: 1 }); },
  occhiali(k, o) { k.cyl(.158, .158, .035, 0, 1.75, 0, { c: '#3a2a20', open: 1 }); for (const s of [-1, 1]) k.cyl(.047, .047, .05, s * .06, 1.765, .15, { c: '#c0813c', rx: 1.57, mid: 1, s: 10 }).cyl(.034, .034, .056, s * .06, 1.765, .15, { c: '#8fc3e0', rx: 1.57, mid: 1, s: 10, e: .4 }); },
  corona(k, o) { k.tor(.15, .018, 0, 1.77, 0, { c: '#e3b448', rx: 1.4 }); for (let i = -3; i < 4; i++) k.at(0, 1.77, 0, i * .32, () => k.cyl(0, .018, .13 + .06 * (3 - Math.abs(i)) / 3, 0, .0, .15, { c: '#e3b448', s: 4, e: .3 })); },
  mitra(k, o) { k.cyl(.02, .16, .34, 0, 1.76, -.01, { c: '#efe6d2', s: 8 }).box(.045, .28, .02, 0, 1.77, .11, { c: '#d9a83c', rx: -.38 }).tor(.155, .018, 0, 1.77, 0, { c: '#d9a83c', rx: 1.57 }); }
};
export function humanoid(o) {
  o = { skin: '#d9a07a', hair: '#3a2418', coat: '#6a4a3a', trim: '#caa15a', pants: '#3a322e', boots: '#2b211c', metal: '#9aa4b0', h: 1, bulk: 1, ...o };
  const k = new Kit(), g = o.bulk, sk = o.skin, bones = HB;
  if (o.golem) return golem(o);
  const cloth = { c: o.coat }, pat = o.plate ? 4 : 0;
  // busto
  k.b(1, () => { k.cyl(.165 * g, .15 * g, .16, 0, .86, 0, { c: o.pants, fz: .74 }); k.cyl(.172 * g, .172 * g, .055, 0, .985, 0, { c: '#3b2517', fz: .78 }).box(.07, .07, .03, 0, .98, .135 * g, { c: o.trim }); });
  k.b(2, () => {
    k.cyl(.225 * g, .16 * g, .42, 0, 1.03, 0, { c: o.plate ? o.metal : o.coat, fz: .66, p: 0 }).sph(.21 * g, 0, 1.41, 0, { c: o.plate ? o.metal : o.coat, ky: .52, kz: .7 }).cyl(.06, .075, .12, 0, 1.45, 0, { c: sk });
    if (o.plate) k.sph(.19 * g, 0, 1.29, .035, { c: o.metal, ky: .85, kz: .78 }).box(.03, .22, .02, 0, 1.18, .165 * g, { c: o.trim }).rock(.055, 0, 1.33, .175 * g, { c: o.trim, p: 0, e: o.glowT ? 2 : 0 });
    else k.box(.035, .38, .02, 0, 1.05, .138 * g, { c: o.trim }).cyl(.1, .14, .08, 0, 1.45, -.01, { c: o.trim, open: 0 });
    if (o.strap) k.box(.05, .55, .02, .01, 1.02, .147 * g, { c: '#4a2f1d', rz: .62 }).box(.05, .55, .02, .01, 1.02, -.147 * g, { c: '#4a2f1d', rz: -.62 });
    if (o.quiver) k.cyl(.055, .045, .5, .06, 1.05, -.2, { c: '#4a2f1d', rz: .35 }).cyl(.05, .05, .08, -.1, 1.52, -.2, { c: '#cfd8df', rz: .35, s: 5 });
    if (o.medal) k.sph(.04, 0, 1.27, .165 * g, { c: o.medal, e: 1.4, s: 8 });
  });
  if (!o.ghost && o.skirt !== 0) { const L = o.skirt || .38; k.b(1, () => k.cyl(.17 * g, (.17 + L * .22) * g, L, 0, .98 - L, 0, { c: o.coat, fz: .82, open: 1, s: 16, hs: 3, w: v => { const t = clamp(.5 - v.y / L) * .72, r = clamp(.5 + v.x / (.18 * g)); return [[1, 1 - t], [8, t * r], [10, t * (1 - r)]]; } }).cyl((.17 + L * .22) * g + .004, (.17 + L * .22) * g + .012, .04, 0, .975 - L, 0, { c: o.trim, fz: .82, open: 1, s: 16, w: v => { const r = clamp(.5 + v.x / (.18 * g)); return [[1, .3], [8, .7 * r], [10, .7 * (1 - r)]]; } })); }
  if (o.ghost) k.b(1, () => { for (let i = 0; i < 11; i++) k.at(0, .98, 0, i * TAU / 11, () => k.cyl(.075, .012, .7 + .3 * k.r(), 0, -.86, .13, { c: o.coat, s: 4, rx: -.13, fz: .4 })); k.cyl(.17 * g, .2 * g, .5, 0, .5, 0, { c: o.coat }); });
  // testa
  k.b(3, () => {
    const dw = o.dwarf ? 1.12 : 1;
    if (!o.ghost) {
      k.sph(.138 * dw, 0, 1.69, 0, { c: sk, ky: 1.1, kz: 1.02, s: 18 }).sph(.107 * dw, 0, 1.605, .028, { c: sk, ky: .85 }).cyl(.008, .023, .06, 0, 1.635, .145, { c: sk, rx: .3, s: 6 });
      for (const s of [-1, 1]) { k.sph(.026, s * .052, 1.687, .12, { c: '#ece4d6', ky: .6, kz: .6, s: 10 }).sph(.0165, s * .05, 1.687, .131, { c: o.eyes || '#2a3440', ky: .82, kz: .5, s: 8, e: o.eyes ? 1.1 : 0 }).box(.064, .018, .024, s * .054, 1.714, .131, { c: o.hair, rz: s * -.16 }); if (o.elf) k.cyl(0, .032, .17, s * .155, 1.7, -.03, { c: sk, rz: s * -1.05, rx: -.35, s: 5, mid: 1, fz: .5 }); else k.sph(.03, s * .138 * dw, 1.67, -.005, { c: sk, kx: .5, s: 8 }); }
      k.box(.055, .01, .012, 0, 1.578, .129, { c: '#7a3f35' });
      if (o.scaly) { for (let i = 0; i < 4; i++) k.cyl(0, .03, .12, 0, 1.8 - i * .07, -.08 - i * .025, { c: o.scaly, s: 4, rx: -.8 }); k.box(.12, .07, .1, 0, 1.6, .13, { c: sk }); for (const s of [-1, 1]) k.cyl(0, .025, .16, s * .09, 1.79, -.06, { c: o.scaly, rx: -.9, s: 5 }); }
      if (o.horns) for (const s of [-1, 1]) { k.cyl(.02, .032, .1, s * .085, 1.78, .05, { c: o.horns, rx: -.5, rz: s * -.35, s: 6 }).cyl(0, .021, .14, s * .115, 1.86, .0, { c: o.horns, rx: -1.15, rz: s * -.1, s: 6 }); }
      const H = { c: o.hair }, hs = o.hat && !['occhiali', 'corona', 'maschera'].includes(o.hat) ? 'n' : o.hs || 'corti';
      if (hs !== 'n' && hs !== 'calvo') { k.sph(.151 * dw, 0, 1.722, -.022, { ...H, ky: 1.0, kz: 1.03 }).sph(.075, .06, 1.8, .07, { ...H, ky: .6 }).sph(.075, -.05, 1.805, .075, { ...H, ky: .55 }); if (!o.scaly) k.box(.03, .1, .07, .135, 1.64, .03, H).box(.03, .1, .07, -.135, 1.64, .03, H); }
      if (hs === 'lunghi') k.cyl(.13, .1, .4, 0, 1.33, -.085, { ...H, fz: .5 }).cyl(.045, .02, .3, .12, 1.4, .045, { ...H, s: 6 }).cyl(.045, .02, .3, -.12, 1.4, .045, { ...H, s: 6 });
      if (hs === 'raccolti') k.sph(.085, 0, 1.85, -.09, H).sph(.05, 0, 1.92, -.1, H);
      if (hs === 'cresta') for (let i = 0; i < 5; i++) k.cyl(0, .045, .17, 0, 1.8 + .03 * Math.sin(i * .8), .09 - i * .055, { ...H, rx: .35 - i * .32, s: 5, fz: 1.4 });
      if (hs === 'treccia') { for (let i = 0; i < 6; i++) k.sph(.048 - i * .003, .02 * (i % 2), 1.62 - i * .075, -.145 - .012 * i, { ...H, s: 8 }); }
      if (o.beard) { const B = { c: o.beard === 1 ? o.hair : o.beard }; k.sph(.105 * dw, 0, 1.575, .045, { ...B, ky: .8 }).cyl(.085 * dw, .02, .1 + .16 * (o.dwarf ? 1 : .3), 0, 1.38 + (o.dwarf ? 0 : .1), .085, { ...B, s: 8, fz: .7 }).box(.1, .025, .03, 0, 1.6, .135, B); }
    }
    HATS[o.hat]?.(k, o); if (o.hat2) HATS[o.hat2](k, o);
    if (o.ghost) for (const s of [-1, 1]) if (o.crown) k.cyl(0, .035, .5, s * .13, 1.78, -.04, { c: '#1a1024', rz: s * -.35, rx: -.25, s: 5 }).cyl(0, .028, .34, s * .07, 1.84, -.02, { c: '#1a1024', rz: s * -.15, s: 5 });
  });
  // braccia
  for (const [u, f, s] of [[4, 5, 1], [6, 7, -1]]) {
    const sl = o.bare ? sk : o.sleeve || o.coat;
    k.b(u, () => { k.cyl(.062 * g, .052 * g, .29, s * .243 * (g * .5 + .5), 1.14, 0, { c: sl, s: 9 }).sph(.068 * g, s * .238 * (g * .5 + .5), 1.42, 0, { c: sl, s: 10 }).sph(.052 * g, s * .25, 1.15, 0, { c: sl, s: 8 }); if (o.pauldron) k.sph(.108 * g, s * .26 * (g * .4 + .6), 1.445, 0, { c: o.metal, ky: .8 }).tor(.095 * g, .013, s * .262 * (g * .4 + .6), 1.42, 0, { c: o.trim, rx: 1.57 }); });
    k.b(f, () => { const gl = o.glove || '#4a3223'; k.cyl(.052 * g, .044 * g, .25, s * .25, .9, 0, { c: o.prosth && s === 1 ? '#2b2b30' : gl, s: 9 }).cyl(.06 * g, .054 * g, .05, s * .25, 1.08, 0, { c: o.trim, s: 9 }).sph(.055 * g, s * .25, .86, .012, { c: o.gloved ? gl : sk, s: 9, ky: 1.15 }); if (o.prosth && s === 1) k.box(.11, .22, .12, .25, .92, 0, { c: '#34343c', p: 4 }).sph(.075, .25, 1.15, 0, { c: '#8a5a34' }).sph(.075, .25, .85, .01, { c: '#26262b' }); });
  }
  // gambe
  if (!o.ghost) for (const [u, f, s] of [[8, 9, 1], [10, 11, -1]]) {
    k.b(u, () => k.cyl(.088 * g, .066 * g, .44, s * .1, .48, 0, { c: o.pants, s: 9 }));
    k.b(f, () => { k.sph(.066 * g, s * .105, .5, 0, { c: o.pants, s: 9 }).cyl(.066 * g, .054 * g, .4, s * .105, .09, 0, { c: o.boots, s: 9 }).cyl(.074 * g, .072 * g, .05, s * .105, .43, 0, { c: o.trim, s: 9 }).sph(.075 * g, s * .105, .05, .045, { c: o.boots, ky: .68, kz: 1.65, s: 10 }); if (o.plate) k.box(.1, .28, .04, s * .105, .14, .055, { c: o.metal }); });
  }
  if (o.weapon) k.b(12, () => k.at(-.25, .845, .03, 0, () => weapon(k, o.weapon, o.wc, o.wg), Math.PI / 2));
  if (o.off === 'scudo') k.b(13, () => k.at(.32, .95, .03, Math.PI / 2, () => k.cyl(.3, .3, .04, 0, 0, 0, { c: o.sc || '#8e1b24', rx: 1.57, mid: 1, s: 6 }).cyl(.25, .25, .05, 0, 0, .004, { c: o.metal, rx: 1.57, mid: 1, s: 6 }).sph(.08, 0, 0, .03, { c: o.trim, kz: .5 }))); else if (o.off) k.b(13, () => k.at(.25, .845, .03, 0, () => weapon(k, o.off, o.wc, o.wg), Math.PI / 2));
  if (o.cape) k.b(14, () => { for (let i = -3; i < 4; i++) k.box(.082, .92 * (o.capeL || 1), .018, i * .075, 1.47 - .92 * (o.capeL || 1), -.17 + Math.abs(i) * .017, { c: o.cape, ry: i * .13, rz: i * .035 }); k.box(.4, .06, .1, 0, 1.44, -.13, { c: o.trim }); });
  if (o.clock) { k.b(2, () => { k.cyl(.17, .17, .06, 0, 1.26, .16, { c: '#d9a83c', rx: 1.57, mid: 1, s: 20 }).cyl(.145, .145, .07, 0, 1.26, .162, { c: '#ffd58a', rx: 1.57, mid: 1, s: 20, e: 1.3 }).box(.014, .11, .02, 0, 1.26, .2, { c: '#1a1412' }).box(.09, .014, .02, .04, 1.255, .2, { c: '#1a1412' }); k.tor(.3, .04, 0, 1.4, -.2, { c: '#8a6a32', s: 12 }); for (let i = 0; i < 12; i++) k.at(0, 1.4, -.2, 0, () => k.box(.07, .08, .05, 0, .3, 0, { c: '#8a6a32' }), 0, i * TAU / 12); }); }
  if (o.wings) k.b(14, () => { for (const s of [-1, 1]) k.box(.5, .5, .015, s * .3, 1.0, -.2, { c: o.wings, rz: s * .5, ry: s * .35 }); });
  if (o.rings) k.b(2, () => { for (let i = 0; i < 3; i++) k.tor(.62 + i * .1, .016, 0, 1.35, 0, { c: '#d9a83c', rx: 1 + i * .8, ry: i, e: .5, s: 40 }); });
  return new Rig(k, bones, o.ghost ? 'ghost' : 'human', { ...o, scale: o.h });
}
function golem(o) {
  const k = new Kit(), R = (b, r, x, y, z, q = {}) => k.b(b, () => k.rock(r, x, y, z, { c: o.coat, ...q })), G = (b, r, x, y, z) => k.b(b, () => k.sph(r, x, y, z, { c: o.glowC || '#ff6a1a', e: 2.6, s: 8 })), m = o.clock ? 4 : 6, f = { p: m };
  R(1, .24, 0, .92, 0, f); G(2, .2, 0, 1.12, 0); R(2, .4, 0, 1.36, -.02, { ...f, kz: .8, ky: .85, d: 1 }); R(2, .2, .2, 1.55, -.08, f); R(2, .2, -.2, 1.55, -.08, f); R(3, .17, 0, 1.72, .12, { ...f, d: 1 }); for (const s of [-1, 1]) G(3, .03, s * .06, 1.73, .27);
  for (const [u, l, s] of [[4, 5, 1], [6, 7, -1]]) { R(u, .2, s * .42, 1.45, 0, f); R(u, .13, s * .43, 1.25, 0, f); G(l, .09, s * .44, 1.13, 0); R(l, .19, s * .45, .95, .03, { ...f, ky: 1.35 }); R(l, .21, s * .45, .72, .05, { ...f, d: 1 }); }
  for (const [u, l, s] of [[8, 9, 1], [10, 11, -1]]) { R(u, .17, s * .17, .72, 0, { ...f, ky: 1.4 }); G(l, .08, s * .18, .48, 0); R(l, .18, s * .19, .25, 0, { ...f, ky: 1.4 }); R(l, .17, s * .19, .08, .07, { ...f, ky: .55, kz: 1.4 }); }
  if (o.clock) k.b(2, () => { k.cyl(.23, .23, .08, 0, 1.36, .29, { c: '#d9a83c', rx: 1.57, mid: 1, s: 24 }).cyl(.2, .2, .09, 0, 1.36, .295, { c: '#ffd58a', rx: 1.57, mid: 1, s: 24, e: 1.5 }).box(.02, .16, .02, 0, 1.36, .35, { c: '#1a1412' }).box(.12, .02, .02, .05, 1.35, .35, { c: '#1a1412' }).tor(.42, .06, 0, 1.55, -.3, { c: '#8a6a32', s: 14 }); for (let i = 0; i < 14; i++) k.at(0, 1.55, -.3, 0, () => k.box(.09, .1, .07, 0, .42, 0, { c: '#8a6a32' }), 0, i * TAU / 14); });
  else { R(2, .1, .1, 1.7, -.25, { ...f, ky: 2 }); R(2, .12, -.12, 1.68, -.25, { ...f, ky: 2.4 }); }
  if (o.weapon) k.b(12, () => k.at(-.45, .7, .1, 0, () => weapon(k, o.weapon, o.wc, o.wg), Math.PI / 2, 0, 1.15));
  const B = HB.map(b => b.slice()); B[4][1] = .4; B[6][1] = -.4; B[5][1] = .44; B[7][1] = -.44; B[12] = [7, -.45, .7, .1]; B[8][1] = .16; B[10][1] = -.16;
  return new Rig(k, B, 'human', { ...o, heavy: 1, scale: o.h, bound: 3.4 });
}

/* ---------- Bestie ---------- */
export function wolf(o) {
  const k = new Kit(), c = o.coat || '#4a4650', d = o.trim || '#2a2630', B = [[-1, 0, 0, 0], [0, 0, .72, 0], [1, 0, .86, .42], [1, 0, .82, -.45], [1, .14, .66, .32], [1, -.14, .66, .32], [1, .14, .66, -.34], [1, -.14, .66, -.34], [2, 0, .78, .62]];
  k.b(1, () => { k.sph(.25, 0, .74, .2, { c, ky: 1, kz: 1.35 }).sph(.21, 0, .74, -.25, { c, kz: 1.4 }); for (let i = o.saddle ? 5 : 0; i < 8; i++) k.cyl(0, .06, .26, 0, .88 - i * .012, .34 - i * .11, { c: o.spike || d, rx: -.7, s: 4, e: o.spike ? .8 : 0 }); });
  k.b(2, () => { k.sph(.19, 0, .9, .46, { c, ky: .95 }).sph(.15, 0, .96, .62, { c }).box(.13, .09, .26, 0, .9, .74, { c }).box(.05, .035, .05, 0, .97, .87, { c: '#111' }); for (const s of [-1, 1]) k.cyl(0, .055, .17, s * .09, 1.05, .56, { c: d, s: 4, rz: s * -.2 }).sph(.024, s * .075, .99, .735, { c: o.eyes || '#ff5a2a', e: 3, s: 6 }); });
  if (o.saddle) k.b(1, () => { k.box(.36, .07, .5, 0, .93, .02, { c: o.saddle }).box(.4, .16, .4, 0, .82, .02, { c: o.saddle }).cyl(.05, .08, .1, 0, .98, .24, { c: '#d9a83c', s: 8 }).tor(.27, .02, 0, .76, .28, { c: '#4a2f1d', s: 18 }); });
  k.b(8, () => { k.box(.1, .04, .22, 0, .84, .73, { c: d }); for (const s of [-1, 1]) k.cyl(0, .012, .06, s * .035, .87, .82, { c: '#eee', s: 4 }); });
  k.b(3, () => k.cyl(.05, .09, .3, 0, .76, -.6, { c, rx: -1.9, mid: 1 }).cyl(.08, .02, .34, 0, .7, -.86, { c: d, rx: -1.8 + Math.PI, mid: 1, s: 8 }));
  for (const [b, x, z] of [[4, .14, .32], [5, -.14, .32], [6, .14, -.34], [7, -.14, -.34]]) k.b(b, () => k.cyl(.085, .05, .36, x, .34, z, { c, s: 8 }).cyl(.045, .035, .32, x, .04, z + (z < 0 ? -.05 : .02), { c: d, s: 7 }).sph(.06, x, .045, z + .04, { c: d, ky: .7, kz: 1.4, s: 8 }));
  return new Rig(k, B, 'wolf', { ...o, handBone: 2, scale: o.h || 1 });
}
export function crab(o) {
  const k = new Kit(), c = o.coat || '#b5533c', d = '#3f6f6a', B = [[-1, 0, 0, 0], [0, 0, .42, 0], [1, .42, .45, .28], [1, -.42, .45, .28], [1, .3, .42, 0], [1, -.3, .42, 0], [1, .3, .42, -.2], [1, -.3, .42, -.2]];
  k.b(1, () => { k.sph(.46, 0, .48, 0, { c, ky: .5, kz: .82 }); for (let i = 0; i < 7; i++) k.cyl(0, .06, .24, (k.r() - .5) * .6, .62, (k.r() - .6) * .5, { c: d, s: 5, rx: (k.r() - .5), rz: (k.r() - .5) }); for (const s of [-1, 1]) k.cyl(.018, .018, .17, s * .13, .6, .3, { c, s: 5 }).sph(.045, s * .13, .79, .3, { c: '#8fffe0', e: 2.2, s: 8 }); });
  for (const [b, s] of [[2, 1], [3, -1]]) k.b(b, () => { const q = s > 0 ? 1.25 : .9; k.cyl(.06, .07, .3, s * .46, .45, .38, { c, rx: 1.2, mid: 1 }).sph(.17 * q, s * .5, .48, .62, { c, ky: .7, kz: 1.4 }).cyl(0, .09 * q, .34 * q, s * .44, .52, .86, { c, rx: 1.45, s: 5, mid: 1 }).cyl(0, .06 * q, .28 * q, s * .57, .47, .84, { c: '#e9d6b8', rx: 1.5, s: 5, mid: 1 }); });
  for (const [b, z] of [[4, .1], [5, .1], [6, -.18], [7, -.18]]) k.b(b, () => { const s = b % 2 ? -1 : 1; for (const q of [0, -.13]) k.cyl(.045, .03, .4, s * .5, .47, z + q, { c, rz: s * -1.15, mid: 1, s: 6 }).cyl(.035, .004, .48, s * .74, .27, z + q, { c: '#7d3527', rz: s * -.28, mid: 1, s: 6 }); });
  return new Rig(k, B, 'crab', { ...o, handBone: 2, scale: o.h || 1 });
}
export function wyvern(o) {
  const k = new Kit(), c = o.coat || '#566878', d = o.trim || '#2c3844', B = [[-1, 0, 0, 0], [0, 0, 1.5, 0], [1, 0, 1.62, .55], [1, .2, 1.66, .1], [3, 1.05, 1.72, .1], [1, -.2, 1.66, .1], [5, -1.05, 1.72, .1], [1, 0, 1.45, -.5], [1, 0, 1.3, -.1]];
  k.b(1, () => { k.sph(.3, 0, 1.5, .1, { c, kz: 1.75 }).sph(.24, 0, 1.42, .16, { c: '#b9c8d2', kz: 1.6 }); for (let i = 0; i < 6; i++) k.cyl(0, .06, .24, 0, 1.72 - Math.abs(i - 2) * .03, .45 - i * .19, { c: d, rx: -.7, s: 4 }); });
  k.b(2, () => { k.cyl(.12, .19, .5, 0, 1.66, .68, { c, rx: .95, mid: 1 }).sph(.17, 0, 1.86, .94, { c }).cyl(.03, .12, .36, 0, 1.82, 1.18, { c: '#d9c08a', rx: 1.6, mid: 1, s: 6 }); for (const s of [-1, 1]) k.sph(.032, s * .1, 1.92, 1.04, { c: o.eyes || '#9fe6ff', e: 3, s: 6 }).cyl(0, .05, .4, s * .1, 2.02, .8, { c: d, rx: -1.0, rz: s * -.3, s: 5 }); });
  for (const [a, b, s] of [[3, 4, 1], [5, 6, -1]]) { k.b(a, () => { k.cyl(.04, .07, .88, s * .62, 1.7, .12, { c, rz: s * -1.5, mid: 1, s: 7 }); for (let i = 0; i < 5; i++) k.box(.21, .02, .8 - i * .02, s * (.3 + i * .18), 1.67, -.3 - i * .02, { c: i % 2 ? '#7d93a5' : '#6b8194', ry: s * -.06 }); }); k.b(b, () => { k.cyl(.012, .045, 1.05, s * 1.55, 1.76, .1, { c, rz: s * -1.5, mid: 1, s: 6 }); for (let i = 0; i < 6; i++) k.box(.22, .018, .86 - i * .11, s * (1.12 + i * .18), 1.7, -.3 + i * .035, { c: i % 2 ? '#8ba2b4' : '#73899b', ry: s * -.12 * i * .5 }); }); }
  k.b(7, () => { k.cyl(.12, .03, 1, 0, 1.4, -.95, { c, rx: -1.6 + Math.PI, mid: 1 }); for (const s of [-1, 0, 1]) k.box(.14, .015, .55, s * .13, 1.38, -1.6, { c: d, ry: s * -.35 }); });
  k.b(8, () => { for (const s of [-1, 1]) k.cyl(.07, .035, .42, s * .14, 1, -.05, { c: '#d9c08a', s: 6 }).cyl(0, .025, .16, s * .14, .9, .04, { c: '#1a1a1a', rx: 2.2, s: 4 }).cyl(0, .025, .16, s * .19, .9, -.03, { c: '#1a1a1a', rx: 2.8, s: 4 }); });
  return new Rig(k, B, 'wyvern', { ...o, handBone: 2, scale: o.h || 1, bound: 4 });
}
export function kraken(o) {
  const k = new Kit(), c = o.coat || '#2c5b63', B = [[-1, 0, 0, 0], [0, 0, .6, 0]], T = 8; for (let t = 0; t < T; t++) { const a = t * TAU / T + .2; for (let j = 0; j < 5; j++) { B.push([j ? B.length - 1 : 1, Math.sin(a) * (.5 + j * .5), .35, Math.cos(a) * (.5 + j * .5)]); } }
  k.b(1, () => { k.sph(.72, 0, 1.5, -.12, { c, ky: 1.35, s: 20 }).sph(.62, 0, .72, 0, { c: '#38737a', ky: .75, s: 18 }); for (let i = 0; i < 14; i++) k.sph(.05 + .06 * k.r(), (k.r() - .5) * 1.1, 1.3 + k.r() * .9, .35 + .2 * k.r(), { c: '#9adfcf', e: .7, s: 7 }); for (const s of [-1, 1]) k.sph(.17, s * .36, .92, .42, { c: '#ffd56a', e: 1.9, s: 12 }).sph(.07, s * .39, .92, .55, { c: '#120d10', ky: 1.7, s: 8 }); k.cyl(0, .16, .3, 0, .55, .62, { c: '#15100f', rx: 1.7, s: 6, mid: 1 }); });
  for (let t = 0; t < T; t++) { const a = t * TAU / T + .2; for (let j = 0; j < 5; j++) k.b(2 + t * 5 + j, () => k.at(Math.sin(a) * (.5 + j * .5), .35, Math.cos(a) * (.5 + j * .5), a, () => { const r = .17 - j * .029; k.cyl(j === 4 ? .01 : r * .82, r, .54, 0, 0, .25, { c, rx: 1.57, mid: 1, s: 9 }).sph(r, 0, 0, 0, { c, s: 9 }); for (const q of [.1, .3]) k.sph(r * .42, 0, -r * .75, q, { c: '#e2b9a2', s: 6 }); })); }
  return new Rig(k, B, 'kraken', { ...o, handBone: 1, scale: o.h || 1, bound: 4.5 });
}

/* ---------- Animazioni ---------- */
const S = Math.sin, eo = t => 1 - (1 - t) ** 3;
const swing = (k, a, b) => k < .38 ? lerp(0, 1, eo(k / .38)) * a : k < .58 ? lerp(a, b, eo((k - .38) / .2)) : lerp(b, b * .5, (k - .58) / .42);
const ANIM = {
  human(r, s) {
    const { dt, st, sp = 0, k = 0, v = 0 } = s, t = r.t, hv = r.o.heavy; const run = clamp(sp / 5.5), mv = clamp(sp / 1.2); r.ph += dt * (hv ? sp * 1.5 / r.group.scale.x : 2.2 + sp * 1.55) * (sp > .1 ? 1 : 0);
    const p = r.ph, a = mv * (.42 + .5 * run), sw = S(p) * a; let K = 14, y = 0, rx = 0, rz = 0;
    r.set(1, 0, sw * .16); r.set(2, .04 + run * .2 + S(t * 1.7) * .018, -sw * .3); r.set(3, -run * .12 + S(t * .7) * .03, S(t * .43) * .12 * (1 - mv)); r.set(8, -sw - .05 * mv); r.set(10, sw - .05 * mv); r.set(9, clamp(S(p + 1.9)) * a * 1.5 + .06); r.set(11, clamp(S(p + 1.9 + Math.PI)) * a * 1.5 + .06);
    const two = ['martello', 'alabarda', 'lancia', 'bastone', 'falce'].includes(r.o.weapon);
    r.set(4, sw * .85 + S(t * 1.7) * .02, 0, .13); r.set(5, -.25 - run * .8); r.set(6, -sw * (two ? .4 : .85) - (r.o.weapon ? .22 : 0), 0, -.13); r.set(7, -.3 - run * .5); r.set(12, r.o.weapon ? (two ? -1.2 : -.5) : 0); r.set(13, r.o.off === 'scudo' ? 0 : -.5); r.set(14, .06 + run * .75 + S(t * 3 + p) * (.03 + .09 * run)); y = Math.abs(S(p)) * .055 * mv * (.4 + run); if (r.o.off === 'scudo') { r.set(5, -.9); }
    if (st === 'atk') {
      K = 34; if (v === 0) { r.set(6, swing(k, -2.7, -.35), 0, swing(k, -.7, .55)); r.set(7, -.35); r.set(2, .1 + swing(k, -.2, .3), swing(k, -.75, .7)); r.set(12, .2); } else if (v === 1) { r.set(6, swing(k, -1.35, -1.45), swing(k, 1.1, -.9), swing(k, .5, -1.1)); r.set(7, swing(k, -1.1, -.1)); r.set(2, .12, swing(k, .85, -.65)); r.set(12, .3); } else { r.set(6, swing(k, -3.1, -.5)); r.set(4, swing(k, -2.9, -.6), 0, -.1); r.set(7, swing(k, -.9, -.15)); r.set(5, swing(k, -.9, -.2)); r.set(2, swing(k, -.35, .6)); r.set(12, .15); y += k < .4 ? k * .5 : Math.max(0, .2 - (k - .4) * 1.4); }
      if (r.o.off && r.o.off !== 'scudo') r.set(4, swing(k, -.6, v === 1 ? -2.2 : -1.2), 0, .4); r.set(8, swing(k, .25, -.55)); r.set(10, swing(k, -.3, .4)); r.set(9, .3); r.set(11, .35);
    } else if (st === 'cast') { K = 22; const u = S(clamp(k * 1.25) * Math.PI); r.set(4, -.3 - u * 1.5, 0, .3); r.set(5, -.35); r.set(6, -.4 - u * 1.9, 0, -.25); r.set(7, -.3); r.set(2, -.16 * u, .15 * u); r.set(12, .6 - u * .3); }
    else if (st === 'ride') { K = 16; r.set(8, -1.25, 0, .5); r.set(10, -1.25, 0, -.5); r.set(9, 1.35); r.set(11, 1.35); r.set(2, .28 + S(t * 6) * .03); r.set(3, -.15); r.set(4, -.75, 0, -.1); r.set(5, -.7); r.set(6, -.75, 0, .1); r.set(7, -.7); r.set(14, .7 + S(t * 7) * .12); y = 0; }
    else if (st === 'charge') { K = 11; const u = clamp(k * 1.6), j = k >= 1 ? S(t * 46) * .02 : 0; r.set(6, -2.35 * u - .3 + j, 0, -.55 * u); r.set(7, -.75); r.set(4, -1.1 * u, 0, .35); r.set(5, -.6); r.set(2, -.12 * u + j, -.6 * u); r.set(12, .25); r.set(8, -.55 * u); r.set(9, .75 * u); r.set(10, .35 * u); r.set(11, .55 * u); y = -.1 * u; }
    else if (st === 'wind') { K = 9; r.set(6, -2.7, 0, -.3); r.set(7, -.5); r.set(4, -.9, 0, .4); r.set(2, -.22, -.35); r.set(12, .1); if (r.o.heavy) r.set(4, -2.7, 0, .3); }
    else if (st === 'spin') { K = 30; r.set(6, -1.35, 0, -1.2); r.set(4, -1.2, 0, 1.2); r.set(7, 0); r.set(5, 0); r.inner.rotation.y = -k * TAU * 2; }
    else if (st === 'dash') { K = 30; r.set(2, .65); r.set(6, .9, 0, -.4); r.set(4, .7, 0, .4); r.set(8, -.9); r.set(10, .7); r.set(11, .8); r.set(14, 1.3); }
    else if (st === 'roll') { K = 30; r.set(2, .9); r.set(3, .6); r.set(8, -1.7); r.set(10, -1.7); r.set(9, 1.9); r.set(11, 1.9); r.set(4, -1.2); r.set(6, -1.2); r.set(5, -1.4); r.set(7, -1.4); rx = eo(k) * TAU; y = -.12 + S(k * Math.PI) * .25; }
    else if (st === 'block') { K = 24; r.set(4, -1.35, 0, -.35); r.set(5, -.7); r.set(6, -1.2, 0, .35); r.set(7, -.9); r.set(2, .12, .25); r.set(12, r.o.off === 'scudo' ? .5 : -.9, .7); }
    else if (st === 'hit') { K = 26; const u = 1 - k; r.set(2, -.45 * u, .4 * u); r.set(3, -.35 * u); r.set(4, -.5, 0, .5); r.set(6, -.4, 0, -.5); }
    else if (st === 'stun') { K = 8; r.set(2, .5, S(t * 2) * .2); r.set(3, .5); r.set(4, 0, 0, .1); r.set(6, 0, 0, -.1); }
    else if (st === 'die') { K = 12; const u = eo(clamp(k * 1.6)); rx = -u * 1.5; y = u * .12; r.set(4, -.4, 0, 1.2); r.set(6, -.2, 0, -1.3); r.set(9, .5); r.set(3, -.3); }
    else if (st === 'kneel') { K = 8; r.set(8, -1.5); r.set(9, 1.6); r.set(10, .1); r.set(11, 1.6); r.set(2, .3); r.set(3, .35); y = -.4; }
    else if (s.talk) { r.set(4, -.5 + S(t * 2.3) * .25, 0, .25 + S(t * 1.9) * .12); r.set(5, -.9 + S(t * 2.9) * .3); r.set(3, S(t * 2.1) * .07, S(t * 1.1) * .1); }
    if (st !== 'spin') r.inner.rotation.y = 0; r.apply(K, dt); const L = 1 - Math.exp(-(st === 'roll' ? 60 : 16) * dt); r.lift += (y - r.lift) * L; r.b[1].position.y = r.b[1].userData.p.y + r.lift;
    if (st === 'roll') { r.inner.rotation.x = 0; r.inner.position.set(0, .75 - .75 * Math.cos(rx), -.75 * S(rx)); r.inner.rotation.x = rx; } else { r.inner.rotation.x = st === 'die' ? rx : damp(r.inner.rotation.x > 3 ? r.inner.rotation.x - TAU : r.inner.rotation.x, 0, 20, dt); r.inner.position.set(0, st === 'die' ? y : 0, 0); }
  },
  ghost(r, s) {
    const { dt, st, k = 0, sp = 0 } = s, t = r.t; r.set(1, sp * .06, 0); r.set(2, .1 + sp * .05, S(t * .8) * .1); r.set(3, .05, S(t * .6) * .15); r.set(4, -.5 + S(t * 1.4) * .15, 0, .35); r.set(5, -.6); r.set(6, -.5 + S(t * 1.4 + 1) * .15, 0, -.35); r.set(7, -.6); r.set(12, .8); r.set(14, .3 + S(t * 2) * .1); let K = 9;
    if (st === 'wind') { r.set(4, -2.6, 0, .6); r.set(6, -2.6, 0, -.6); r.set(2, -.3); } else if (st === 'atk') { K = 26; r.set(4, swing(k, -2.7, -.9), 0, .1); r.set(6, swing(k, -2.7, -.7), 0, -.1); r.set(2, swing(k, -.35, .5)); } else if (st === 'cast') { r.set(4, -1.7, 0, .5); r.set(6, -1.7, 0, -.5); r.set(2, -.2); } else if (st === 'hit') r.set(2, -.5 * (1 - k)); else if (st === 'stun') r.set(2, .7);
    if (st === 'spin') { r.set(4, -1.4, 0, 1.3); r.set(6, -1.4, 0, -1.3); r.inner.rotation.y = -k * TAU * 2; } else r.inner.rotation.y = 0; r.apply(K, dt); r.inner.position.y = .18 + S(t * 1.8) * .09 - (st === 'die' ? k * .5 : 0);
  },
  wolf(r, s) {
    const { dt, st, k = 0, sp = 0 } = s, t = r.t; r.ph += dt * (sp * 2.1 + .01); const a = clamp(sp / 4) * .85, p = r.ph; r.set(1, S(p * 2) * .06 * a); r.set(2, S(t * 1.3) * .06, S(t * .7) * .14); r.set(3, .2 + S(t * 3) * .1, S(t * 4) * .3); r.set(4, S(p) * a); r.set(5, S(p + .6) * a); r.set(6, S(p + 3.3) * a); r.set(7, S(p + 3.9) * a); r.set(8, .12); let K = 16;
    if (st === 'wind') { r.set(1, .18); r.set(2, -.35); r.set(8, .5); r.set(4, -.6); r.set(5, -.6); r.set(6, .4); r.set(7, .4); } else if (st === 'atk' || st === 'dash') { K = 30; r.set(1, k < .5 ? -.45 : .2); r.set(2, -.2); r.set(8, k < .5 ? .75 : 0); r.set(4, -1.2); r.set(5, -1.2); r.set(6, .9); r.set(7, .9); } else if (st === 'hit') r.set(2, .6 * (1 - k), .5 * (1 - k)); else if (st === 'stun') r.set(2, .6);
    r.apply(K, dt); r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * 1.5 : 0; r.inner.position.y = st === 'dash' ? S(k * Math.PI) * .6 : 0;
  },
  crab(r, s) {
    const { dt, st, k = 0, sp = 0 } = s, t = r.t; r.ph += dt * (sp * 5 + .5); const a = .1 + clamp(sp) * .22, p = r.ph; r.set(1, 0, 0, S(p) * .05); r.set(2, 0, S(t * 2) * .12); r.set(3, 0, -S(t * 2) * .12); r.set(4, S(p) * a * 2, 0, S(p) * a); r.set(5, -S(p) * a * 2, 0, S(p) * a); r.set(6, -S(p) * a * 2, 0, -S(p) * a); r.set(7, S(p) * a * 2, 0, -S(p) * a); let K = 16;
    if (st === 'wind') { r.set(1, -.25); r.set(2, -.9, .5); r.set(3, -.9, -.5); } else if (st === 'atk') { K = 30; r.set(2, swing(k, -.9, .3), -.5); r.set(3, swing(k, -.9, .3), .5); } else if (st === 'hit') r.set(1, -.3 * (1 - k)); r.apply(K, dt); r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * 2.8 : 0; r.inner.position.y = st === 'die' ? .5 * clamp(k * 3) : 0;
  },
  wyvern(r, s) {
    const { dt, st, k = 0, sp = 0 } = s, t = r.t; const f = S(t * (st === 'dash' ? 12 : 5.2)); r.set(1, sp * .03 + (st === 'dash' ? .35 : 0)); r.set(2, -.1 + S(t * 1.2) * .08, S(t * .8) * .2); r.set(3, 0, 0, f * .55 + .1); r.set(4, 0, 0, S(t * 5.2 - .9) * .5); r.set(5, 0, 0, -f * .55 - .1); r.set(6, 0, 0, -S(t * 5.2 - .9) * .5); r.set(7, S(t * 1.7) * .12, S(t * 1.1) * .2); r.set(8, .3); let K = 20;
    if (st === 'wind') { r.set(1, -.5); r.set(3, 0, 0, .9); r.set(5, 0, 0, -.9); r.set(2, -.5); } else if (st === 'atk') { r.set(1, .35); r.set(2, .5); r.set(8, -.9); } else if (st === 'stun') r.set(1, .4); r.apply(K, dt); const y = st === 'die' ? -1.1 * eo(clamp(k * 2)) : st === 'stun' ? -.8 : S(t * 1.6) * .15 + (st === 'dash' ? -.55 : 0); r.inner.position.y = damp(r.inner.position.y, y, 8, dt); r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * 1.2 : 0;
  },
  kraken(r, s) {
    const { dt, st, k = 0 } = s, t = r.t; r.set(1, S(t * .9) * .06 - (st === 'wind' ? .2 : 0), 0, S(t * .7) * .06);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2, cx = Math.cos(a), sx = -S(a); for (let j = 0; j < 5; j++) { let u = -.38 + S(t * 1.6 + i * 1.3 - j * .7) * .24 + (j > 1 ? .3 : 0), w = S(t * 1.1 + i * 2 - j * .8) * .22; if (st === 'wind' || st === 'cast') u = j < 2 ? -.62 : -.16 + S(t * 9 + i) * .06; if (st === 'atk') u = k < .35 ? -.5 : j ? .1 : .16; if (st === 'die') u = j ? .16 : .1; r.set(2 + i * 5 + j, u * cx, w, u * sx); } } r.apply(st === 'atk' ? 24 : 7, dt); r.inner.position.y = st === 'die' ? -k * 2 : 0;
  }
};
export const MODELS = { human: humanoid, wolf, crab, wyvern, kraken };
export const build = o => (MODELS[o.kind] || humanoid)(o);
