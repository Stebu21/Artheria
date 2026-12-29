// Modelli procedurali: costruttore di geometrie, personaggi, creature e animazioni.
import { THREE, TAU, clamp, lerp, damp, rng, fbm } from './core.js';
import { envMat, inkMat, ombraMat, makeMat } from './gfx.js';

const V = new THREE.Vector3(),
  N = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  C = new THREE.Color(),
  NM = new THREE.Matrix3(),
  M1 = new THREE.Matrix4();
const cache = new Map(),
  GEO = {};
const geo = (k, f) => {
  let g = cache.get(k);
  if (!g) {
    g = f();
    if (g.index) g = g.toNonIndexed();
    cache.set(k, g);
    GEO[k] = g;
  }
  return g;
};

export class Kit {
  // quante foglie (qualita') e se si sta modellando una creatura: il suo pelo non e' una chioma
  static folto = 1;
  static vivo = false;
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.U = [];
    this.F = [];
    this.O = [];
    this.I = [];
    this.W = [];
    this.E = [];
    this.m = new THREE.Matrix4();
    this.st = [];
    this.bone = 0;
    this.seed = 1;
    this.r = rng(7);
  }
  at(x, y, z, ry = 0, f, rx = 0, rz = 0, s = 1) {
    this.st.push(this.m.clone());
    this.m.multiply(M1.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), N.set(s, s, s)));
    f(this);
    this.m = this.st.pop();
    return this;
  }
  b(i, f) {
    const o = this.bone;
    this.bone = i;
    f(this);
    this.bone = o;
    return this;
  }
  // o: c colore, p motivo, e emissione, ao ombra alla base, rx ry rz, w pesi(x,y,z)->[[osso,peso],...]
  add(g, sx, sy, sz, x, y, z, o = {}, cyl = false) {
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    C.set(o.c ?? '#888');
    const { r, g: gg, b } = C;
    const loc = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
      new THREE.Vector3(1, 1, 1),
    );
    const w = this.m.clone().multiply(loc);
    NM.setFromMatrix4(w);
    const sd = this.r(),
      ao = o.ao ?? (sy > 2.2 ? 0.34 : 0),
      rad = Math.max(sx, sz),
      tetto = g === GEO.g,
      cubo = g === GEO.b && Math.min(sx, sy, sz) > 0.05 && Math.max(sx, sy, sz) < 40;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * sx,
        ly = p.getY(i) * sy,
        lz = p.getZ(i) * sz;
      N.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize();
      const ax = Math.abs(N.x),
        ay = Math.abs(N.y),
        az = Math.abs(N.z);
      let u, v;
      if (cyl && ay < 0.75) {
        u = uv.getX(i) * TAU * rad * 0.5;
        v = ly * Math.hypot(1, ay);
      } else if (ay > ax && ay > az) {
        u = lx;
        v = lz;
      } else if (ax > az) {
        u = lz;
        v = ly;
      } else {
        u = lx;
        v = ly;
      }
      let lu = 0,
        lv = 0,
        q0 = o.mix || 0;
      if (tetto && ay > 0.05 && az < 0.5) {
        // le file di coppi scendono lungo la falda
        const f = Math.hypot(sx / 2, sy);
        u = lz;
        v = (p.getY(i) - 1) * f;
      }
      if (cubo) {
        // distanza dagli spigoli della faccia, per consumarli
        const [a, b, la, lb] = ay > ax && ay > az ? [lx, lz, sx, sz] : ax > az ? [lz, ly, sz, sy] : [lx, ly, sx, sy];
        lu = a + la / 2;
        lv = b + lb / 2;
        q0 = Math.round(la * 100) * 4096 + Math.round(lb * 100);
      }
      this.E.push(lu, lv);
      this.U.push(u + x * 0.37, v);
      const l = Math.hypot(lx, ly, lz) || 1;
      V.set(lerp(lx / l, N.x, 0.5), lerp(ly / l, N.y, 0.5), lerp(lz / l, N.z, 0.5))
        .applyMatrix3(NM)
        .normalize();
      if (o.ni) V.set(0, 0, 0);
      this.O.push(V.x, V.y, V.z);
      const wts = o.w ? o.w(V.set(lx, ly, lz)) : null;
      V.set(lx, ly, lz).applyMatrix4(w);
      this.P.push(V.x, V.y, V.z);
      N.applyMatrix3(NM).normalize();
      this.N.push(N.x, N.y, N.z);
      const k = ao ? 1 - ao * (1 - clamp((p.getY(i) + 0.5) * 1.15)) : 1;
      this.C.push(r * k, gg * k, b * k);
      this.F.push(o.p || 0, o.e || 0, q0, sd);
      const q = wts || [[this.bone, 1]];
      for (let j = 0; j < 4; j++) {
        this.I.push(q[j]?.[0] ?? 0);
        this.W.push(q[j]?.[1] ?? 0);
      }
    }
    return this;
  }
  box(w, h, d, x = 0, y = 0, z = 0, o) {
    return this.add(
      geo('b', () => new THREE.BoxGeometry(1, 1, 1)),
      w,
      h,
      d,
      x,
      y + (o?.mid ? 0 : h / 2),
      z,
      o,
    );
  }
  // tronco: raggio sopra rt, sotto rb
  cyl(rt, rb, h, x = 0, y = 0, z = 0, o = {}) {
    const s = o.s || 12,
      k = Math.max(rt, rb) || 1,
      a = +(rt / k).toFixed(2),
      b = +(rb / k).toFixed(2),
      op = !!o.open;
    return this.add(
      geo(`c${a},${b},${s},${op}`, () => new THREE.CylinderGeometry(a, b, 1, s, o.hs || 1, op)),
      k,
      h,
      k * (o.fz || 1),
      x,
      y + (o.mid ? 0 : h / 2),
      z,
      o,
      true,
    );
  }
  // una lama vera: L e' la spina [x, y, filo sinistro, filo destro, spessore] dal codolo alla punta; o.f e' la tinta del filo lucido
  lama(L, x = 0, y = 0, z = 0, o = {}) {
    const fa = (k, q) =>
      geo('l' + k + JSON.stringify(L), () => {
        const g = new THREE.BufferGeometry(),
          A = [],
          U = [],
          P = L.map(([a, b, s, d, t], i) => {
            const p = L[Math.max(0, i - 1)],
              n = L[Math.min(L.length - 1, i + 1)],
              l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1,
              u = (n[1] - p[1]) / l,
              v = -(n[0] - p[0]) / l,
              c = (d - s) / 2,
              m = (s + d) / 2;
            return [
              [a + u * (c - m * q), b + v * (c - m * q), 0],
              [a + u * (c - m * q * 0.42), b + v * (c - m * q * 0.42), (t / 2) * (q > 0.9 ? 0.55 : 1)],
              [a + u * (c + m * q * 0.42), b + v * (c + m * q * 0.42), (t / 2) * (q > 0.9 ? 0.55 : 1)],
              [a + u * (c + m * q), b + v * (c + m * q), 0],
            ];
          });
        const tri = (...T) => T.forEach(p => (A.push(...p), U.push(p[0] * 2, p[1] * 2)));
        for (let i = 0; i + 1 < P.length; i++)
          for (let j = 0; j < 3; j++) {
            const [a, b, c, d] = [P[i][j], P[i][j + 1], P[i + 1][j], P[i + 1][j + 1]],
              r = p => [p[0], p[1], -p[2]];
            tri(a, b, d, a, d, c);
            tri(r(b), r(a), r(d), r(d), r(a), r(c));
          }
        g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setIndex(A.length ? [...Array(A.length / 3).keys()] : []);
        g.computeVertexNormals();
        return g;
      });
    if (o.f) this.add(fa('f', 1), 1, 1, 1, x, y, z, { ...o, c: o.f });
    return this.add(fa('c', o.f ? 0.72 : 0.99), 1, 1, 1, x, y, z, o);
  }
  // un pezzo tornito: P e' il profilo [raggio, altezza] dal basso in su, visto da fuori. Gli spigoli sopra i 40 gradi restano vivi
  giro(P, x = 0, y = 0, z = 0, o = {}) {
    const s = o.s || 24,
      R = Math.max(...P.map(p => p[0]));
    return this.add(
      geo('g' + s + JSON.stringify(P), () => {
        const g = new THREE.BufferGeometry(),
          A = [],
          N = [],
          U = [],
          I = [],
          n = P.slice(1).map((q, i) => {
            const a = q[0] - P[i][0],
              b = q[1] - P[i][1],
              l = Math.hypot(a, b) || 1;
            return [b / l, -a / l];
          });
        let v = 0;
        n.forEach((m, i) => {
          for (const e of [0, 1]) {
            const p = P[i + e],
              q = n[i + (e ? 1 : -1)],
              t = q && q[0] * m[0] + q[1] * m[1] > 0.76 ? [m[0] + q[0], m[1] + q[1]] : m,
              l = Math.hypot(t[0], t[1]);
            for (let j = 0; j <= s; j++) {
              const c = (j / s) * TAU;
              A.push((Math.sin(c) * p[0]) / R, p[1] / R, (Math.cos(c) * p[0]) / R);
              N.push((Math.sin(c) * t[0]) / l, t[1] / l, (Math.cos(c) * t[0]) / l);
              U.push(j / s, p[1]);
            }
          }
          for (let j = 0; j < s; j++) I.push(v + j, v + j + 1, v + s + 1 + j, v + j + 1, v + s + 2 + j, v + s + 1 + j);
          v += 2 * s + 2;
        });
        g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setIndex(I);
        return g.toNonIndexed();
      }),
      R,
      R,
      R,
      x,
      y,
      z,
      o,
      true,
    );
  }
  sph(r, x = 0, y = 0, z = 0, o = {}) {
    const s = o.s || 14;
    if (o.p === 5 && !Kit.vivo && s > 6 && r > 0.22) return this.fronda(r, x, y, z, o);
    return this.add(
      geo('s' + s, () => new THREE.SphereGeometry(1, s, Math.max(6, (s * 0.7) | 0))),
      r * (o.kx || 1),
      r * (o.ky || 1),
      r * (o.kz || 1),
      x,
      y,
      z,
      o,
      true,
    );
  }
  // un ritaglio di foglie o d'erba: quadrato con la sagoma presa dalle piastre (12 fronde, 13 erba e fiori)
  ritaglio(id, q, c, X, Y, n, P, mosso) {
    const [cx, cy] = [(q % 2) * 0.5, q > 1 ? 0.5 : 0],
      e = 0.004;
    NM.setFromMatrix4(this.m);
    N.copy(n).applyMatrix3(NM).normalize();
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
      V.copy(P).addScaledVector(X, a).addScaledVector(Y, b).applyMatrix4(this.m);
      this.P.push(V.x, V.y, V.z);
      this.N.push(N.x, N.y, N.z);
      this.C.push(c.r, c.g, c.b);
      this.U.push(cx + (a > 0 ? 0.5 - e : e), cy + (b ? e : 0.5 - e));
      this.F.push(id, 0, id === 13 ? (b ? mosso : 0) : mosso, 0);
      this.E.push(0, 0);
      this.O.push(0, 0, 0);
      this.I.push(this.bone, 0, 0, 0);
      this.W.push(1, 0, 0, 0);
    }
  }
  // chioma: un cuore scuro e tanti ciuffi di foglie rivolti in fuori
  // una corolla vera: tre giri di petali a coppa attorno al bocciolo, girata verso l'alto e un po' a caso
  corolla(r, x, y, z, o = {}) {
    const g = geo('corolla', () => {
      const P = [],
        F = [];
      for (const [n, a0, r0, r1, h0, h1, l] of [[5, 0, 0.1, 1, -0.12, 0.3, 0.62], [5, 0.63, 0.08, 0.72, 0, 0.55, 0.5], [3, 0.3, 0.04, 0.34, 0.1, 0.66, 0.36]])
        for (let i = 0; i < n; i++) {
          const a = a0 + (i * TAU) / n,
            c = Math.cos(a),
            s = Math.sin(a),
            k = P.length / 3,
            v = (q, t, h) => P.push(c * q - s * t, h, s * q + c * t);
          v(r0, -l * 0.35, h0);
          v(r0, l * 0.35, h0);
          v(lerp(r0, r1, 0.66), -l, h0 + (h1 - h0) * 0.55);
          v(lerp(r0, r1, 0.66), l, h0 + (h1 - h0) * 0.55);
          v(r1, 0, h1);
          F.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
        }
      const q = new THREE.BufferGeometry();
      // due facce per petalo: si vede anche da sotto
      const m = P.length / 3;
      q.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...P], 3));
      q.setIndex([...F, ...F.map((_, i) => F[i - (i % 3) + 2 - (i % 3)] + m)]);
      q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m * 4), 2));
      q.computeVertexNormals();
      return q;
    });
    const R = this.r,
      c = new THREE.Color(o.c),
      l = 0.86 + R() * 0.3;
    c.multiplyScalar(l);
    return this.add(g, r, r, r, x, y, z, { ao: 0.3, ry: R() * TAU, ...o, c });
  }
  // un ciuffo di foglie lanceolate
  foglie(r, x, y, z, o = {}) {
    const g = geo('foglie', () => {
      const P = [],
        F = [];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          e = 0.15 + 0.75 * ((i * 0.37) % 1),
          d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)),
          t = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)),
          k = P.length / 3;
        for (const [q, s, h] of [[0.05, 0, 0], [0.55, -0.24, 0.06], [0.55, 0.24, 0.06], [1.15, 0, -0.08]]) P.push(d.x * q + t.x * s, d.y * q + h, d.z * q + t.z * s);
        F.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
      const q = new THREE.BufferGeometry(),
        m = P.length / 3;
      q.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...P], 3));
      q.setIndex([...F, ...F.map((_, i) => F[i - (i % 3) + 2 - (i % 3)] + m)]);
      q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m * 4), 2));
      q.computeVertexNormals();
      return q;
    });
    return this.add(g, r, r, r, x, y, z, { ao: 0.45, ry: this.r() * TAU, ...o });
  }
  fronda(r, x, y, z, o) {
    const kx = o.kx || 1,
      ky = o.ky || 1,
      kz = o.kz || 1,
      R = this.r,
      rm = r * Math.cbrt(kx * ky * kz),
      n = Math.round(clamp(9 + 7 * Math.pow(rm, 1.35) * Math.sqrt(Math.max(kx, ky, kz) / Math.min(kx, ky, kz)), 8, 46) * Kit.folto),
      B = new THREE.Color(o.c),
      c = new THREE.Color(),
      d = new THREE.Vector3(),
      P = new THREE.Vector3(),
      X = new THREE.Vector3(),
      Y = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    this.add(geo('s9', () => new THREE.SphereGeometry(1, 9, 6)), r * kx * 0.8, r * ky * 0.84, r * kz * 0.8, x, y, z, { ...o, c: c.copy(B).multiplyScalar(0.5), ao: 0 }, true);
    for (let i = 0; i < n; i++) {
      const t = 1 - (2 * (i + 0.5)) / n,
        a = i * 2.39996 + R() * 0.6,
        q = Math.sqrt(1 - t * t);
      d.set(q * Math.cos(a), t, q * Math.sin(a));
      const g = Math.min(rm, 1.9) * (0.62 + R() * 0.3) + 0.1;
      P.set(x + d.x * r * kx * 0.80, y + d.y * r * ky * 0.84, z + d.z * r * kz * 0.8);
      // il ciuffo guarda in fuori, un po' a caso
      X.set(R() - 0.5, R() - 0.5, R() - 0.5).addScaledVector(d, 1.5).normalize();
      Y.crossVectors(Math.abs(X.y) > 0.9 ? V.set(1, 0, 0) : up, X).normalize();
      const Z = X.clone().cross(Y),
        w = R() * TAU;
      X.copy(Y).multiplyScalar(Math.cos(w)).addScaledVector(Z, Math.sin(w));
      Y.multiplyScalar(-Math.sin(w)).addScaledVector(Z, Math.cos(w));
      P.addScaledVector(Y, -g);
      const l = (0.70 + 0.42 * (d.y * 0.5 + 0.5)) * (0.88 + R() * 0.26);
      c.copy(B).multiplyScalar(l * 1.12);
      c.r *= 0.92 + R() * 0.2;
      this.ritaglio(12, (R() * 4) | 0, c, X.multiplyScalar(g), Y.multiplyScalar(g * 2), d.clone().addScaledVector(up, 0.25).normalize(), P, 0.022 + 0.012 * rm);
    }
    return this;
  }
  // un palco d'abete: cono scuro e fronde che pendono in fuori
  palco(R, h, y, c) {
    const B = new THREE.Color(c),
      q = new THREE.Color(),
      n = Math.round((7 + R * 7) * Kit.folto),
      a0 = this.r() * TAU;
    this.cyl(0.02, R * 0.72, h, 0, y, 0, { c: '#' + q.copy(B).multiplyScalar(0.5).getHexString(), p: 5, s: 7, ao: 0 });
    for (let l = 0; l < 2; l++)
      for (let i = 0; i < n - l * 3; i++) {
        const a = a0 + ((i + l * 0.5) * TAU) / (n - l * 3) + this.r() * 0.2,
          f = l ? 0.56 : 0.92,
          g = R * (l ? 0.46 : 0.52),
          d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)),
          Y = d.clone().multiplyScalar(-1.0).add(V.set(0, 0.85 + this.r() * 0.25, 0)).normalize(),
          X = new THREE.Vector3(d.z, 0, -d.x);
        q.copy(B).multiplyScalar((l ? 1.15 : 0.92) * (0.88 + this.r() * 0.26));
        this.ritaglio(12, (this.r() * 4) | 0, q, X.multiplyScalar(g), Y.clone().multiplyScalar(g * 2.1), d.clone().add(V.set(0, 0.7, 0)).normalize(), new THREE.Vector3(d.x * R * f, y + (l ? h * 0.22 : -0.1) - g * 0.25, d.z * R * f), 0.02);
      }
    return this;
  }
  // foglie sulle facce di una siepe squadrata
  fogliame(w, h, d, c, y = 0) {
    const B = new THREE.Color(c),
      q = new THREE.Color(),
      n = Math.min(90, Math.round((w * h * 2 + w * d + d * h * 2) * 3.4 * Kit.folto)),
      r = this.r;
    for (let i = 0; i < n; i++) {
      const u = r() * (2 * w * h + w * d + 2 * d * h),
        s = r() < 0.5 ? -1 : 1,
        g = 0.2 + r() * 0.12,
        [P, N_] = u < 2 * w * h ? [[(r() - 0.5) * w, r() * h, (s * d) / 2], [0, 0.25, s]] : u < 2 * w * h + w * d ? [[(r() - 0.5) * w, h, (r() - 0.5) * d], [0, 1, 0]] : [[(s * w) / 2, r() * h, (r() - 0.5) * d], [s, 0.25, 0]],
        Z = new THREE.Vector3(...N_).add(V.set(r() - 0.5, r() - 0.5, r() - 0.5)).normalize(),
        X = new THREE.Vector3(0.3, 1, 0.2).cross(Z).normalize(),
        Y = Z.clone().cross(X);
      q.copy(B).multiplyScalar(0.8 + r() * 0.5);
      this.ritaglio(12, (r() * 4) | 0, q, X.multiplyScalar(g), Y.clone().multiplyScalar(2 * g), new THREE.Vector3(...N_).normalize(), new THREE.Vector3(...P).add(V.set(0, y, 0)).addScaledVector(Y, -g), 0.012);
    }
    return this;
  }
  // un cespo d'erba (o un fiore, q = 3) che cresce da terra
  erba(x, y, z, h, c, q = 0, giri = 2) {
    const C1 = new THREE.Color(c),
      up = new THREE.Vector3(0, 1, 0),
      a0 = this.r() * Math.PI;
    for (let i = 0; i < giri; i++) {
      const a = a0 + (i * Math.PI) / giri;
      this.ritaglio(13, q, C1, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(h * 0.55), new THREE.Vector3((this.r() - 0.5) * 0.3 * h, h, (this.r() - 0.5) * 0.3 * h), up, new THREE.Vector3(x, y, z), 0.05 * h);
    }
    return this;
  }
  fiore(x, y, z, r, c) {
    const g = new THREE.Color(c),
      n = new THREE.Vector3((this.r() - 0.5) * 0.9, 1, (this.r() - 0.5) * 0.9).normalize(),
      X = new THREE.Vector3(1, 0, 0).cross(n).normalize(),
      Y = n.clone().cross(X);
    this.ritaglio(13, 3, g, X.multiplyScalar(r), Y.clone().multiplyScalar(2 * r), n, new THREE.Vector3(x, y, z).addScaledVector(Y, -r), 0.012);
    return this;
  }
  dome(r, x, y, z, o = {}) {
    return this.add(
      geo('d', () => new THREE.SphereGeometry(1, 22, 9, 0, TAU, 0, Math.PI / 2)),
      r,
      r * (o.ky || 1),
      r,
      x,
      y,
      z,
      o,
      true,
    );
  }
  // un masso vero: tagli netti, spigoli smussati, strati
  masso(r, x, y, z, o = {}) {
    const v = (this.r() * 6) | 0;
    return this.add(
      geo('ms' + v, () => {
        const g = new THREE.IcosahedronGeometry(1, 4),
          p = g.attributes.position,
          R = rng(v * 71 + 13),
          T = Array.from({ length: 11 }, (_, i) => [new THREE.Vector3(R() - 0.5, (R() - 0.5) * (i < 3 ? 0.4 : 1.1), R() - 0.5).normalize(), 0.52 + R() * 0.34]),
          q = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          q.fromBufferAttribute(p, i);
          const a = q.x * 3.1 + v * 9,
            b = q.z * 3.1 + q.y * 1.7;
          q.multiplyScalar(0.92 + 0.22 * fbm(a, b, 3));
          for (const [n, d] of T) {
            const e = q.dot(n) - d;
            if (e > 0) q.addScaledVector(n, -e * 0.94);
          }
          q.y += Math.sin(q.y * 17 + v) * 0.012;
          p.setXYZ(i, q.x, q.y, q.z);
        }
        g.computeVertexNormals();
        return g;
      }),
      r * 1.2 * (o.kx || 1),
      r * 1.2 * (o.ky || 1),
      r * 1.2 * (o.kz || 1),
      x,
      y,
      z,
      { p: 6, ...o },
    );
  }
  rock(r, x, y, z, o = {}) {
    if (o.d === 1 && !Kit.vivo && r > 0.3) return this.masso(r, x, y, z, o);
    return this.add(
      geo('r' + (o.d || 0), () => new THREE.IcosahedronGeometry(1, o.d || 0)),
      r * (o.kx || 1),
      r * (o.ky || 1),
      r * (o.kz || 1),
      x,
      y,
      z,
      { p: 6, ...o },
    );
  }
  peak(R, h, x, y, z, o = {}) {
    const v = (this.r() * 4) | 0;
    return this.add(
      geo('pk' + v, () => {
        const g = new THREE.ConeGeometry(1, 1, 15, 7).toNonIndexed(),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const X = p.getX(i),
            Y = p.getY(i),
            Z = p.getZ(i),
            a = Math.atan2(X, Z),
            q = Math.round((a / TAU) * 15 + 15) % 15,
            l = Math.round((Y + 0.5) * 7),
            n = Math.sin(q * 2.4 + v * 7 + l * 0.5) * 0.16 + Math.sin(q * 5.1 + l * 1.9 + v) * 0.14;
          if (l < 7) p.setXYZ(i, X * (1 + n), Y + Math.sin(q * 3.7 + l * 2.3 + v) * 0.035, Z * (1 + n));
        }
        g.computeVertexNormals();
        return g;
      }),
      R,
      h,
      R,
      x,
      y + h / 2,
      z,
      { p: 6, ao: 0.2, ...o },
    );
  }
  tor(R, t, x, y, z, o = {}) {
    const q = +(t / R).toFixed(3),
      s = o.s || 28,
      a = o.arc || TAU;
    return this.add(
      geo(`t${q},${s},${a}`, () => new THREE.TorusGeometry(1, q, 6, s, a)),
      R,
      R,
      R,
      x,
      y,
      z,
      o,
    );
  }
  roof(w, h, d, x, y, z, o) {
    return this.add(
      geo('g', () => {
        const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
        const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
        g.translate(0, 0, -0.5);
        return g;
      }),
      w,
      h,
      d,
      x,
      y,
      z,
      { p: 3, ...o },
    );
  }
  geometry(skin) {
    const g = new THREE.BufferGeometry(),
      f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.P, 3);
    f('normal', this.N, 3);
    f('color', this.C, 3);
    f('puv', this.U, 2);
    f('fx', this.F, 4);
    if (!skin) f('ed', this.E, 2);
    if (skin) {
      f('od', this.O, 3);
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.I, 4));
      f('skinWeight', this.W, 4);
    }
    return g;
  }
  // divide la scena in riquadri: la scheda video disegna solo quelli inquadrati
  chunks(size = 44) {
    const B = new Map(),
      n = this.P.length / 9;
    for (let t = 0; t < n; t++) {
      const x = this.P[t * 9],
        z = this.P[t * 9 + 2],
        far = Math.hypot(x, z + 70) > (this.lontano || 230),
        k = far ? 'f' + (Math.atan2(x, z + 70) * 1.3 | 0) : Math.floor(x / size) + ',' + Math.floor(z / size);
      let b = B.get(k);
      if (!b) B.set(k, (b = { t: [], far }));
      b.t.push(t);
    }
    const out = [];
    for (const b of B.values()) {
      const m = b.t.length,
        g = new THREE.BufferGeometry();
      for (const [name, src, q] of [
        ['position', this.P, 3],
        ['normal', this.N, 3],
        ['color', this.C, 3],
        ['puv', this.U, 2],
        ['fx', this.F, 4],
        ['ed', this.E, 2],
      ]) {
        const w = q * 3,
          a = new Float32Array(m * w);
        for (let i = 0; i < m; i++) for (let j = 0, o = b.t[i] * w; j < w; j++) a[i * w + j] = src[o + j];
        g.setAttribute(name, new THREE.BufferAttribute(a, q));
      }
      const e = new THREE.Mesh(g, envMat);
      e.customDepthMaterial = ombraMat;
      e.castShadow = !b.far;
      e.receiveShadow = !b.far;
      out.push(e);
    }
    return out;
  }
  mesh(shadow = true) {
    const m = new THREE.Mesh(this.geometry(), envMat);
    m.castShadow = m.receiveShadow = shadow;
    m.customDepthMaterial = ombraMat;
    return m;
  }
}

/* ---------- Ciocche ---------- */
// una ciocca morbida lungo i punti P: r larghezza, onda ampiezza, giri quante onde, pesi(y) -> ossa
export function ciocca(k, P, r, o = {}) {
  const N = o.n || 13,
    M = 6,
    cv = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))),
    A = [],
    c = new THREE.Vector3(),
    T = new THREE.Vector3(),
    U = new THREE.Vector3(),
    B = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    cv.getPoint(u, c);
    cv.getTangent(u, T);
    U.set(c.x, 0, c.z + 0.03).addScaledVector(T, -U.dot(T)).normalize();
    B.crossVectors(T, U).normalize();
    U.crossVectors(B, T).normalize();
    const q = Math.min(1, u * 2.2) * (o.onda ?? 0.02),
      a = u * TAU * (o.giri || 2.4) + (o.fase || 0);
    c.addScaledVector(B, Math.sin(a) * q).addScaledVector(U, Math.cos(a) * q * 0.55);
    // parte sottile, si riempie, finisce a punta
    const w = r * Math.min(1, 0.5 + u * 3) * (1 - u ** 3.2 * 0.93),
      l = [];
    for (let j = 0; j < M; j++) {
      const b = (j / M) * TAU,
        x = Math.cos(b),
        y = Math.sin(b);
      l.push([c.clone().addScaledVector(B, x * w).addScaledVector(U, y * w * 0.5), B.clone().multiplyScalar(x * 0.6).addScaledVector(U, y).normalize()]);
    }
    A.push(l);
  }
  const mz = cv.getPoint(0.5),
    p = [],
    n = [],
    uv = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M;
      for (const [a, b] of [[i, j], [i + 1, j], [i, j2], [i, j2], [i + 1, j], [i + 1, j2]]) {
        const [q, m] = A[a][b];
        p.push(q.x - mz.x, q.y - mz.y, q.z - mz.z);
        n.push(m.x, m.y, m.z);
        uv.push(b / M, a / N);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  k.add(g, 1, 1, 1, mz.x, mz.y, mz.z, { c: o.c, ni: o.ni, w: o.pesi && (v => o.pesi(v.y + mz.y)) });
  g.dispose();
  return k;
}

// colora i vertici dell'ultimo pezzo aggiunto, da k.C.length = da: tinta(x, y, z) -> [colore, quanto]
export function sfuma(k, da, f) {
  const c = new THREE.Color();
  for (let i = da; i < k.C.length; i += 3) {
    const r = f(k.P[i], k.P[i + 1], k.P[i + 2]);
    if (!r) continue;
    c.set(r[0]);
    k.C[i] = lerp(k.C[i], c.r, r[1]);
    k.C[i + 1] = lerp(k.C[i + 1], c.g, r[1]);
    k.C[i + 2] = lerp(k.C[i + 2], c.b, r[1]);
  }
}
// una forma sola, modellata: ogni punto della sfera unitaria va dove dice f(x, y, z)
export function modella(k, x, y, z, w, h, f, o) {
  const s = new THREE.SphereGeometry(1, w, h),
    p = s.attributes.position,
    q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    f(q.fromBufferAttribute(p, i));
    p.setXYZ(i, q.x, q.y, q.z);
  }
  s.computeVertexNormals();
  // la cucitura del meridiano, dietro la testa, resta liscia
  const n = s.attributes.normal;
  for (let j = 0; j <= h; j++) {
    const a = j * (w + 1),
      b = a + w;
    q.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, q.x, q.y, q.z);
    n.setXYZ(b, q.x, q.y, q.z);
  }
  k.add(s.toNonIndexed(), 1, 1, 1, x, y, z, o);
  return k;
}

/* ---------- Ossatura ---------- */
// chi ha una scultura in modelli/ (o.mod) la indossa appena arriva: la mette qui js/bestie.js
export const BESTIE = { archivio: {}, veste: null, sgombera() {} };
export class Rig {
  constructor(kit, bones, kind, o = {}) {
    this.kind = kind;
    this.o = o;
    this.group = new THREE.Group();
    this.inner = new THREE.Group();
    this.group.add(this.inner);
    this.b = [];
    bones.forEach(([par, x, y, z]) => {
      const b = new THREE.Bone();
      const p = par < 0 ? [0, 0, 0] : bones[par].slice(1);
      b.position.set(x - p[0], y - p[1], z - p[2]);
      b.userData.p = b.position.clone();
      if (par >= 0) this.b[par].add(b);
      this.b.push(b);
    });
    const g = kit.geometry(true);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), o.bound || 3);
    this.mat = makeMat(true);
    this.mesh = new THREE.SkinnedMesh(g, this.mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.ink = new THREE.SkinnedMesh(g, inkMat);
    for (const m of [this.mesh, this.ink]) m.boundingSphere = g.boundingSphere;
    this.inner.add(this.b[0]);
    this.inner.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(this.b);
    this.inner.add(this.mesh, this.ink);
    this.mesh.bind(sk);
    this.ink.bind(sk);
    this.t = Math.random() * 9;
    this.ph = Math.random() * 6;
    this.T = bones.map(() => [0, 0, 0]);
    this.lift = 0;
    this.group.scale.setScalar(o.scale || 1);
    if (o.mod && o.mod !== true) BESTIE.veste?.(this, o.mod);
  }
  set(i, x = 0, y = 0, z = 0) {
    const t = this.T[i];
    t[0] = x;
    t[1] = y;
    t[2] = z;
  }
  apply(k, dt) {
    const f = 1 - Math.exp(-k * dt);
    for (let i = 0; i < this.b.length; i++) {
      const r = this.b[i].rotation,
        t = this.T[i];
      r.x += (t[0] - r.x) * f;
      r.y += (t[1] - r.y) * f;
      r.z += (t[2] - r.z) * f;
    }
  }
  flash(v) {
    this.mat.userData.u.uFlash.value = v;
  }
  dissolve(v) {
    this.mat.userData.u.uDis.value = v;
    this.ink.visible = v < 0.02;
  }
  dispose() {
    this.via = 1;
    if (this.scu) this.scu.uso--;
    else this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.skeleton.dispose();
  }
  hand(out) {
    return this.b[this.o.handBone ?? 12].getWorldPosition(out);
  }
  // s: {st stato, k avanzamento 0..1, sp velocita', v variante, dt, talk}
  anim(s) {
    this.t += s.dt;
    ANIM[this.kind](this, s);
  }
}

/* ---------- Umanoidi ---------- */
const HB = [
  [-1, 0, 0, 0],
  [0, 0, 0.94, 0],
  [1, 0, 1.08, 0],
  [2, 0, 1.52, 0],
  [2, 0.235, 1.43, 0],
  [4, 0.25, 1.15, 0],
  [2, -0.235, 1.43, 0],
  [6, -0.25, 1.15, 0],
  [1, 0.1, 0.92, 0],
  [8, 0.105, 0.5, 0],
  [1, -0.1, 0.92, 0],
  [10, -0.105, 0.5, 0],
  [7, -0.25, 0.86, 0.02],
  [5, 0.25, 0.86, 0.02],
  [2, 0, 1.45, -0.13],
  [2, 0.07, 1.32, -0.15],
  [2, -0.07, 1.32, -0.15],
];
// Armi, cappelli e dettagli aggiunti da creature.js
export const ARMI = {};
// visi disegnati uno per uno
export const VISO = {};
export const EXTRA = [];
export function weapon(k, w, wc = '#c9d2dc', gl) {
  const gold = '#c99a3a',
    S1 = Math.sin,
    wood = '#5b3a24',
    e = gl ? 0.9 : 0;
  const W = {
    spada() {
      k.giro([[0, -0.15], [0.026, -0.14], [0.032, -0.115], [0.022, -0.09], [0.016, -0.08], [0.019, 0], [0.016, 0.085], [0, 0.085]], 0, 0, 0, { c: wood, s: 10 }).sph(0.03, 0, -0.125, 0, { c: gold, s: 10 });
      for (let i = 0; i < 5; i++) k.tor(0.0185, 0.0035, 0, -0.06 + i * 0.03, 0, { c: gold, rx: 1.57, s: 10 });
      k.lama([[-0.15, 0.13, 0.016, 0.016, 0.03], [-0.1, 0.105, 0.02, 0.02, 0.045], [0, 0.095, 0.026, 0.026, 0.055], [0.1, 0.105, 0.02, 0.02, 0.045], [0.15, 0.13, 0.016, 0.016, 0.03]], 0, 0, 0, { c: gold }).rock(0.02, 0, 0.097, 0.026, { c: '#b8323c', p: 0, e: 0.5 });
      k.lama([[0, 0.11, 0.044, 0.044, 0.024], [0, 0.18, 0.038, 0.038, 0.024], [0, 0.6, 0.035, 0.035, 0.02], [0, 0.88, 0.03, 0.03, 0.016], [0, 0.98, 0.018, 0.018, 0.01], [0, 1.05, 0.001, 0.001, 0.002]], 0, 0, 0, { c: wc, f: '#f2f7fb', e });
      k.box(0.008, 0.52, 0.0235, 0, 0.14, 0, { c: '#6a7684' });
    },
    pugnale() {
      k.cyl(0.015, 0.018, 0.14, 0, -0.07, 0, { c: wood, s: 9 }).sph(0.022, 0, -0.08, 0, { c: gold, s: 9 }).box(0.11, 0.02, 0.035, 0, 0.07, 0, { c: gold, p: 4 });
      k.lama([[0, 0.085, 0.028, 0.028, 0.016], [0, 0.2, 0.024, 0.024, 0.015], [0, 0.36, 0.027, 0.027, 0.012], [0, 0.5, 0.001, 0.001, 0.002]], 0, 0, 0, { c: wc, f: '#f2f7fb', e });
    },
    martello() {
      k.giro([[0, -0.38], [0.036, -0.37], [0.04, -0.34], [0.027, -0.31], [0.023, 0], [0.026, 0.3], [0.024, 0.62], [0.034, 0.66], [0.034, 0.7], [0, 0.7]], 0, 0, 0, { c: wood, s: 12 });
      for (let i = 0; i < 6; i++) k.tor(0.0255, 0.005, 0, -0.26 + i * 0.045, 0, { c: '#7a4a2a', rx: 1.57 + (i % 2 ? 0.18 : -0.18), s: 12 });
      // la testa: due masse ottagonali svasate, col collo stretto e le fasce lucide
      for (const d of [-1, 1])
        k.at(d * 0.055, 0.82, 0, 0, () => k.giro([[0, 0], [0.085, 0], [0.09, 0.05], [0.115, 0.1], [0.122, 0.17], [0.108, 0.195], [0, 0.195]], 0, 0, 0, { c: wc, s: 8, p: 4 }).giro([[0.1, 0.085], [0.128, 0.1], [0.128, 0.125], [0.12, 0.13]], 0, 0, 0, { c: gold, s: 8 }), 0, d * -1.571);
      k.box(0.13, 0.21, 0.19, 0, 0.715, 0, { c: '#3a3634', p: 4 }).giro([[0.05, 0], [0.05, 0.02], [0.02, 0.05], [0, 0.075]], 0, 0.92, 0, { c: gold, s: 8 });
      if (gl) k.box(0.075, 0.085, 0.2, 0, 0.775, 0, { c: gl, e: 2 });
    },
    mazza() {
      k.cyl(0.02, 0.022, 0.55, 0, -0.12, 0, { c: wood, s: 6 }).sph(0.1, 0, 0.5, 0, { c: wc, s: 10 });
      for (let i = 0; i < 6; i++) k.at(0, 0.5, 0, (i * TAU) / 6, () => k.box(0.02, 0.2, 0.07, 0, -0.1, 0.1, { c: gold }));
      if (gl) k.sph(0.05, 0, 0.64, 0, { c: gl, e: 2 });
    },
    alabarda() {
      k.cyl(0.02, 0.022, 2.1, 0, -0.85, 0, { c: wood, s: 10 }).giro([[0.03, -0.05], [0.036, 0], [0.026, 0.12], [0.03, 0.34], [0.036, 0.36], [0, 0.4]], 0, 0.88, 0, { c: gold, s: 10 }).giro([[0, -0.92], [0.014, -0.88], [0.028, -0.8], [0, -0.8]], 0, 0, 0, { c: wc, s: 8 });
      k.lama([[0, 1.24, 0.016, 0.016, 0.03], [0, 1.32, 0.036, 0.036, 0.024], [0, 1.62, 0.001, 0.001, 0.002]], 0, 0, 0, { c: wc, f: '#f2f7fb' });
      k.lama([[0.19, 0.84, 0.002, 0.03, 0.004], [0.2, 0.93, 0.12, 0.035, 0.022], [0.18, 1.06, 0.13, 0.05, 0.028], [0.2, 1.18, 0.12, 0.04, 0.022], [0.17, 1.31, 0.002, 0.03, 0.004]], 0, 0, 0, { c: wc, f: '#f2f7fb' });
      k.lama([[0, 1.06, 0.05, 0.05, 0.03], [0.12, 1.06, 0.09, 0.09, 0.024]], 0, 0, 0, { c: wc });
      k.lama([[0, 1.1, 0.05, 0.05, 0.026], [-0.1, 1.1, 0.034, 0.03, 0.02], [-0.2, 1.05, 0.001, 0.001, 0.002]], 0, 0, 0, { c: wc, f: '#f2f7fb' });
    },
    lancia() {
      k.cyl(0.017, 0.019, 1.9, 0, -0.75, 0, { c: wood, s: 9 }).giro([[0.02, 0], [0.028, 0.02], [0.022, 0.09], [0.03, 0.13], [0, 0.16]], 0, 1.06, 0, { c: gold, s: 10 });
      k.lama([[0, 1.18, 0.014, 0.014, 0.026], [0, 1.27, 0.05, 0.05, 0.022], [0, 1.36, 0.036, 0.036, 0.018], [0, 1.6, 0.001, 0.001, 0.002]], 0, 0, 0, { c: wc, f: '#f2f7fb' });
      k.box(0.16, 0.05, 0.012, 0.03, 1.02, 0, { c: '#5f93b8' });
    },
    bastone() {
      k.cyl(0.02, 0.028, 1.55, 0, -0.7, 0, { c: wood, s: 7 })
        .tor(0.12, 0.02, 0, 1, 0, { c: gold, s: 16 })
        .tor(0.12, 0.016, 0, 1, 0, { c: gold, s: 16, ry: 1.57 })
        .rock(0.075, 0, 1, 0, { c: gl || '#79b8ff', p: 0, e: 2.2 });
    },
    stocco() {
      k.cyl(0.013, 0.015, 0.16, 0, -0.08, 0, { c: '#241d22', s: 9 }).sph(0.021, 0, -0.095, 0, { c: gold, s: 10 }).giro([[0.02, 0.05], [0.055, 0.062], [0.066, 0.09], [0.06, 0.092], [0.02, 0.07]], 0, 0, 0, { c: gold, s: 18 }).tor(0.075, 0.005, 0, 0.01, 0, { c: gold, s: 18, arc: 3.14, rz: -1.57 });
      k.lama([[0, 0.075, 0.013, 0.013, 0.014], [0, 0.7, 0.01, 0.01, 0.011], [0, 1.1, 0.001, 0.001, 0.002]], 0, 0, 0, { c: '#8e97a4', f: '#eef4f8' });
    },
    falce() {
      k.giro([[0, -1], [0.02, -0.96], [0.034, -0.88], [0.022, -0.82], [0.024, 0], [0.026, 0.9], [0.04, 0.95], [0.046, 1.05], [0.03, 1.14], [0, 1.2]], 0, 0, 0, { c: '#2a2530', s: 12 });
      for (const y of [-0.82, -0.05, 0.12, 0.9]) k.tor(0.028, 0.007, 0, y, 0, { c: gold, rx: 1.57, s: 14 });
      const N = 12;
      // la lama scende ad arco: dorso pieno, filo interno che brilla
      k.lama(Array.from({ length: N + 1 }, (_, i) => {
        const u = i / N,
          a = 1.95 - u * 1.95;
        return [Math.cos(a) * 0.95 + 0.35, 0.4 + Math.sin(a) * 0.72, 0.045 * (1 - u) ** 0.6 + 0.001, 0.13 * Math.min(1, 0.35 + u * 3) * (1 - u) ** 0.55 + 0.001, 0.034 * (1 - u * 0.9) + 0.001];
      }), 0, 0, 0, { c: '#3a4660', f: gl || wc, e: e * 0.7 });
      k.rock(0.045, 0, 1.05, 0.035, { c: gl || '#85c1e9', p: 0, e: 2.2 });
    },
    sciabola() {
      k.cyl(0.016, 0.018, 0.16, 0, -0.08, 0, { c: wood, s: 9 }).sph(0.024, 0, -0.09, 0, { c: gold, s: 9 }).tor(0.075, 0.009, 0.01, 0, 0, { c: gold, s: 16, arc: 3.14, rz: -1.57 }).lama([[-0.07, 0.085, 0.01, 0.01, 0.03], [0, 0.08, 0.018, 0.018, 0.05], [0.09, 0.08, 0.012, 0.012, 0.03]], 0, 0, 0, { c: gold });
      k.lama(Array.from({ length: 10 }, (_, i) => {
        const u = i / 9;
        return [-0.17 * u * u, 0.09 + u * 0.86, 0.02 + 0.012 * S1(u * 3.1), i === 9 ? 0.001 : 0.026 + 0.026 * u * u * (u < 0.85 ? 1 : 0.6), 0.016 * (1 - u * 0.8)];
      }), 0, 0, 0, { c: wc, f: '#f2f7fb' });
    },
  };
  if (W[w]) W[w]();
  else ARMI[w]?.(k, wc, gl, e);
}
export const HATS = {
  elmo(k, o) {
    k.sph(0.162, 0, 1.7, -0.005, { c: o.metal, ky: 1.12, s: 14 })
      .box(0.03, 0.1, 0.33, 0, 1.84, -0.02, { c: o.trim })
      .box(0.26, 0.035, 0.03, 0, 1.7, 0.15, { c: o.trim })
      .box(0.03, 0.16, 0.03, 0, 1.58, 0.16, { c: o.metal });
  },
  cimiero(k, o) {
    HATS.elmo(k, o);
    k.tor(0.17, 0.035, 0, 1.74, -0.01, { c: o.cape || '#8e1b24', arc: 3.1, ry: 1.57 });
  },
  cappuccio(k, o) {
    k.sph(0.185, 0, 1.68, -0.035, { c: o.coat, ky: 1.12, kz: 1.02 })
      .cyl(0.05, 0.17, 0.14, 0, 1.79, -0.06, { c: o.coat, rx: -0.55 })
      .sph(0.14, 0, 1.665, 0.062, { c: '#0a070c' })
      .cyl(0.15, 0.24, 0.14, 0, 1.44, 0, { c: o.coat });
    if (o.eyes) for (const s of [-1, 1]) k.sph(0.017, s * 0.05, 1.68, 0.195, { c: o.eyes, e: 3, s: 6 });
  },
  tricorno(k, o) {
    k.cyl(0.1, 0.15, 0.1, 0, 1.76, 0, { c: o.trim })
      .cyl(0.27, 0.24, 0.035, 0, 1.755, 0, { c: o.coat, s: 3, ry: Math.PI })
      .tor(0.2, 0.012, 0, 1.79, 0, { c: '#c99a3a', rx: 1.57, s: 3 });
  },
  maschera(k, o) {
    k.box(0.2, 0.13, 0.06, 0, 1.52, 0.12, { c: '#2b2a2c' })
      .cyl(0.035, 0.035, 0.07, 0.07, 1.54, 0.17, { c: o.metal, rx: 1.57, s: 8, mid: 1 })
      .cyl(0.035, 0.035, 0.07, -0.07, 1.54, 0.17, { c: o.metal, rx: 1.57, s: 8, mid: 1 });
  },
  occhiali(k, o) {
    k.cyl(0.158, 0.158, 0.035, 0, 1.75, 0, { c: '#3a2a20', open: 1 });
    for (const s of [-1, 1])
      k.cyl(0.047, 0.047, 0.05, s * 0.06, 1.765, 0.15, { c: '#c0813c', rx: 1.57, mid: 1, s: 10 }).cyl(0.034, 0.034, 0.056, s * 0.06, 1.765, 0.15, {
        c: '#8fc3e0',
        rx: 1.57,
        mid: 1,
        s: 10,
        e: 0.4,
      });
  },
  corona(k, o) {
    k.tor(0.15, 0.018, 0, 1.77, 0, { c: '#e3b448', rx: 1.4 });
    for (let i = -3; i < 4; i++) k.at(0, 1.77, 0, i * 0.32, () => k.cyl(0, 0.018, 0.13 + (0.06 * (3 - Math.abs(i))) / 3, 0, 0.0, 0.15, { c: '#e3b448', s: 4, e: 0.3 }));
  },
  mitra(k, o) {
    k.cyl(0.02, 0.16, 0.34, 0, 1.76, -0.01, { c: '#efe6d2', s: 8 })
      .box(0.045, 0.28, 0.02, 0, 1.77, 0.11, { c: '#d9a83c', rx: -0.38 })
      .tor(0.155, 0.018, 0, 1.77, 0, { c: '#d9a83c', rx: 1.57 });
  },
};
export function humanoid(o) {
  o = { skin: '#d9a07a', hair: '#3a2418', coat: '#6a4a3a', trim: '#caa15a', pants: '#3a322e', boots: '#2b211c', metal: '#9aa4b0', h: 1, bulk: 1, ...o };
  const k = new Kit(),
    g = o.bulk,
    sk = o.skin,
    bones = HB;
  if (o.golem) return golem(o);
  const cloth = { c: o.coat },
    pat = o.plate ? 4 : 0;
  // busto
  k.b(1, () => {
    k.cyl(0.165 * g, 0.15 * g, 0.16, 0, 0.86, 0, { c: o.pants, fz: 0.74 });
    k.cyl(0.172 * g, 0.172 * g, 0.055, 0, 0.985, 0, { c: o.belt || '#3b2517', fz: 0.78 }).box(0.07, 0.07, 0.03, 0, 0.98, 0.135 * g, { c: o.trim });
  });
  k.b(2, () => {
    k.cyl(0.225 * g, 0.16 * g, 0.42, 0, 1.03, 0, { c: o.plate ? o.metal : o.coat, fz: 0.66, p: 0 })
      .sph(0.21 * g, 0, 1.41, 0, { c: o.plate ? o.metal : o.coat, ky: 0.52, kz: 0.7 })
      .cyl(o.bella ? 0.047 : 0.06, o.bella ? 0.06 : 0.075, o.bella ? 0.15 : 0.12, 0, o.bella ? 1.44 : 1.45, 0, { c: sk });
    if (o.plate)
      k.sph(0.19 * g, 0, 1.29, 0.035, { c: o.metal, ky: 0.85, kz: 0.78 })
        .box(0.03, 0.22, 0.02, 0, 1.18, 0.165 * g, { c: o.trim })
        .rock(0.055, 0, 1.33, 0.175 * g, { c: o.trim, p: 0, e: o.glowT ? 2 : 0 });
    else if (!o.strega && !o.sposa && !o.caccia && !o.cura) k.box(0.035, 0.38, 0.02, 0, 1.05, 0.138 * g, { c: o.trim }).cyl(0.1, 0.14, 0.08, 0, 1.45, -0.01, { c: o.trim, open: 0 });
    if (o.strap) k.box(0.05, 0.55, 0.02, 0.01, 1.02, 0.147 * g, { c: '#4a2f1d', rz: 0.62 }).box(0.05, 0.55, 0.02, 0.01, 1.02, -0.147 * g, { c: '#4a2f1d', rz: -0.62 });
    if (o.quiver) k.cyl(0.055, 0.045, 0.5, 0.06, 1.05, -0.2, { c: '#4a2f1d', rz: 0.35 }).cyl(0.05, 0.05, 0.08, -0.1, 1.52, -0.2, { c: '#cfd8df', rz: 0.35, s: 5 });
    if (o.medal) k.sph(0.04, 0, 1.27, 0.165 * g, { c: o.medal, e: 1.4, s: 8 });
  });
  if (!o.ghost && o.skirt !== 0) {
    const L = o.skirt || 0.38;
    k.b(1, () =>
      k
        .cyl(0.17 * g, (0.17 + L * 0.22 * (o.gonna || 1)) * g, L, 0, 0.98 - L, 0, {
          c: o.coat,
          fz: 0.82,
          open: 1,
          s: 16,
          hs: 3,
          w: v => {
            const t = clamp(0.5 - v.y / L) * 0.72,
              r = clamp(0.5 + v.x / (0.18 * g));
            return [
              [1, 1 - t],
              [8, t * r],
              [10, t * (1 - r)],
            ];
          },
        })
        .cyl((0.17 + L * 0.22 * (o.gonna || 1)) * g + 0.004, (0.17 + L * 0.22 * (o.gonna || 1)) * g + 0.012, 0.04, 0, 0.975 - L, 0, {
          c: o.trim,
          fz: 0.82,
          open: 1,
          s: 16,
          w: v => {
            const r = clamp(0.5 + v.x / (0.18 * g));
            return [
              [1, 0.3],
              [8, 0.7 * r],
              [10, 0.7 * (1 - r)],
            ];
          },
        }),
    );
  }
  if (o.ghost)
    k.b(1, () => {
      for (let i = 0; i < 11; i++)
        k.at(0, 0.98, 0, (i * TAU) / 11, () => k.cyl(0.075, 0.012, 0.7 + 0.3 * k.r(), 0, -0.86, 0.13, { c: o.coat, s: 4, rx: -0.13, fz: 0.4 }));
      k.cyl(0.17 * g, 0.2 * g, 0.5, 0, 0.5, 0, { c: o.coat });
    });
  // testa
  k.b(3, () => {
    const dw = o.dwarf ? 1.12 : 1;
    if (o.bella) VISO.dolce(k, o, sk);
    else if (o.viso) VISO[o.viso](k, o, sk);
    else if (!o.ghost) {
      k.sph(0.138 * dw, 0, 1.69, 0, { c: sk, ky: 1.1, kz: 1.02, s: 18 })
        .sph(0.107 * dw, 0, 1.605, 0.028, { c: sk, ky: 0.85 })
        .cyl(0.008, o.fem || o.bimbo ? 0.016 : 0.023, o.fem || o.bimbo ? 0.045 : 0.06, 0, 1.637, o.fem || o.bimbo ? 0.137 : 0.145, { c: sk, rx: 0.3, s: 8, ni: 1 });
      for (const s of [-1, 1]) {
        const F = o.fem || o.bimbo;
        k.sph(F ? 0.03 : 0.026, s * 0.052, 1.685, 0.119, { c: '#f4eee2', ky: F ? 0.78 : 0.62, kz: 0.6, s: 12, ni: 1 })
          .sph(F ? 0.0205 : 0.017, s * 0.05, 1.685, 0.13, { c: o.eyes || '#3a2a20', ky: F ? 0.95 : 0.85, kz: 0.5, s: 10, e: o.eyeE ?? (o.eyes ? 1.1 : 0), ni: 1 })
          .sph(0.0055, s * 0.05 + 0.006, 1.692, 0.142, { c: '#fff', e: 0.6, s: 5, ni: 1 })
          .box(F ? 0.052 : 0.062, F ? 0.009 : 0.016, 0.02, s * 0.055, F ? 1.734 : 1.72, 0.126, { c: o.barba || o.hair, rz: s * -0.2, ni: 1 });
        if (o.elf) k.cyl(0, 0.032, 0.17, s * 0.155, 1.7, -0.03, { c: sk, rz: s * -1.05, rx: -0.35, s: 5, mid: 1, fz: 0.5 });
        else k.sph(0.03, s * 0.138 * dw, 1.67, -0.005, { c: sk, kx: 0.5, s: 8 });
      }
      const lab = { c: o.fem ? '#b0434a' : '#7a3f35', ni: 1 };
      k.box(o.fem ? 0.036 : 0.044, o.fem ? 0.013 : 0.01, 0.012, 0, 1.575, 0.129, lab);
      if (!o.hat || o.hat !== 'strega') for (const s of [-1, 1]) k.box(0.02, 0.008, 0.012, s * 0.026, 1.5795, 0.127, { ...lab, rz: s * 0.6 });
      if (o.scaly) {
        for (let i = 0; i < 4; i++) k.cyl(0, 0.03, 0.12, 0, 1.8 - i * 0.07, -0.08 - i * 0.025, { c: o.scaly, s: 4, rx: -0.8 });
        k.box(0.12, 0.07, 0.1, 0, 1.6, 0.13, { c: sk });
        for (const s of [-1, 1]) k.cyl(0, 0.025, 0.16, s * 0.09, 1.79, -0.06, { c: o.scaly, rx: -0.9, s: 5 });
      }
      if (o.horns)
        for (const s of [-1, 1]) {
          k.cyl(0.02, 0.032, 0.1, s * 0.085, 1.78, 0.05, { c: o.horns, rx: -0.5, rz: s * -0.35, s: 6 }).cyl(0, 0.021, 0.14, s * 0.115, 1.86, 0.0, {
            c: o.horns,
            rx: -1.15,
            rz: s * -0.1,
            s: 6,
          });
        }
      const H = { c: o.hair },
        hs = ['elmo', 'cimiero', 'cappuccio', 'mitra', 'ranger'].includes(o.hat) ? 'n' : o.hs || 'corti';
      if (hs === 'stempiato' || hs === 'chierica') {
        k.sph(0.146 * dw, 0, 1.685, -0.04, { ...H, ky: 0.8, kz: 0.98 });
        for (const s of [-1, 1]) k.box(0.028, 0.1, 0.08, s * 0.137, 1.64, 0.02, H);
      } else if (hs === 'normali') k.sph(0.146 * dw, 0, 1.712, -0.02, { ...H, ky: 0.92, kz: 1.02 });
      else if (hs !== 'n' && hs !== 'calvo') {
        k.sph(0.151 * dw, 0, 1.722, -0.022, { ...H, ky: 1.0, kz: 1.03 })
          .sph(0.075, 0.06, 1.8, 0.07, { ...H, ky: 0.6 })
          .sph(0.075, -0.05, 1.805, 0.075, { ...H, ky: 0.55 });
        if (!o.scaly) k.box(0.03, 0.1, 0.07, 0.135, 1.64, 0.03, H).box(0.03, 0.1, 0.07, -0.135, 1.64, 0.03, H);
      }
      if (hs === 'lunghi')
        k.cyl(0.13, 0.1, 0.4, 0, 1.33, -0.085, { ...H, fz: 0.5 })
          .cyl(0.045, 0.02, 0.3, 0.12, 1.4, 0.045, { ...H, s: 6 })
          .cyl(0.045, 0.02, 0.3, -0.12, 1.4, 0.045, { ...H, s: 6 });
      if (hs === 'raccolti') k.sph(0.085, 0, 1.85, -0.09, H).sph(0.05, 0, 1.92, -0.1, H);
      if (hs === 'cresta')
        for (let i = 0; i < 5; i++) k.cyl(0, 0.045, 0.17, 0, 1.8 + 0.03 * Math.sin(i * 0.8), 0.09 - i * 0.055, { ...H, rx: 0.35 - i * 0.32, s: 5, fz: 1.4 });
      if (hs === 'normali') {
        // taglio corto: ciocche basse pettinate in avanti e un poco di lato
        for (let i = 0; i < 6; i++)
          for (let j = -2; j <= 2; j++) {
            const z = i * 0.031 - 0.085,
              x = j * 0.037 + (i % 2 ? 0.01 : -0.008);
            if (x * x + z * z > 0.0125) continue;
            k.at(x, 1.843 - (x * x + z * z) * 3.7, z, 0.25 + x * 3, () => k.cyl(0.007, 0.034, 0.078, 0, -0.012, 0, { c: (i + j) & 1 ? o.hair : o.ciocche || o.hair, s: 6, fz: 0.62 }), 1.12 + z * 3.2 + (j & 1) * 0.1);
          }
        for (const s of [-1, 1]) k.box(0.02, 0.085, 0.05, s * 0.133, 1.625, 0.03, H);
      }
      if (hs === 'treccia') {
        for (let i = 0; i < 6; i++) k.sph(0.048 - i * 0.003, 0.02 * (i % 2), 1.62 - i * 0.075, -0.145 - 0.012 * i, { ...H, s: 8 });
      }
      if (o.beard === 3) {
        const B = { c: o.barba || o.hair };
        k.sph(0.108 * dw, 0, 1.583, 0.026, { ...B, ky: 0.72 }).box(0.075, 0.016, 0.02, 0, 1.601, 0.138, B);
        for (const s of [-1, 1]) k.box(0.02, 0.08, 0.06, s * 0.124, 1.6, 0.03, B);
      } else if (o.beard) {
        const bl = o.dwarf ? 1 : 0.3 + (o.beardL || 0);
        const B = { c: o.beard === 1 ? o.hair : o.beard };
        k.sph(0.105 * dw, 0, 1.575, 0.045, { ...B, ky: 0.8 })
          .cyl(0.085 * dw, 0.02, 0.1 + 0.16 * bl, 0, 1.51 - 0.13 * bl, 0.085, { ...B, s: 8, fz: 0.7 })
          .box(0.1, 0.025, 0.03, 0, 1.6, 0.135, B);
      }
    }
    HATS[o.hat]?.(k, o);
    if (o.hat2) HATS[o.hat2](k, o);
    if (o.ghost)
      for (const s of [-1, 1])
        if (o.crown)
          k.cyl(0, 0.035, 0.5, s * 0.13, 1.78, -0.04, { c: '#1a1024', rz: s * -0.35, rx: -0.25, s: 5 }).cyl(0, 0.028, 0.34, s * 0.07, 1.84, -0.02, {
            c: '#1a1024',
            rz: s * -0.15,
            s: 5,
          });
  });
  for (const f of EXTRA) f(k, o, g, sk);
  // braccia
  for (const [u, f, s] of [
    [4, 5, 1],
    [6, 7, -1],
  ]) {
    const sl = o.bare || o.bareSh ? sk : o.sleeve || o.coat;
    k.b(u, () => {
      k.cyl(0.062 * g, 0.052 * g, 0.29, s * 0.243 * (g * 0.5 + 0.5), 1.14, 0, { c: sl, s: 9 })
        .sph(0.068 * g, s * 0.238 * (g * 0.5 + 0.5), 1.42, 0, { c: sl, s: 10 })
        .sph(0.052 * g, s * 0.25, 1.15, 0, { c: sl, s: 8 });
      if (o.pauldron)
        k.sph(0.108 * g, s * 0.26 * (g * 0.4 + 0.6), 1.445, 0, { c: o.metal, ky: 0.8 }).tor(0.095 * g, 0.013, s * 0.262 * (g * 0.4 + 0.6), 1.42, 0, {
          c: o.trim,
          rx: 1.57,
        });
    });
    k.b(f, () => {
      const gl = o.glove || (o.fem ? sk : o.frac ? o.coat : '#4a3223');
      k.cyl(0.052 * g, 0.044 * g, 0.25, s * 0.25, 0.9, 0, { c: o.prosth && s === 1 ? '#2b2b30' : gl, s: 9 })
        .cyl(0.06 * g, 0.054 * g, 0.05, s * 0.25, 1.08, 0, { c: o.strega ? o.coat : o.trim, s: 9 })
        .sph(0.055 * g, s * 0.25, 0.86, 0.012, { c: o.gloved ? gl : sk, s: 9, ky: 1.15 });
      if (o.prosth && s === 1)
        k.box(0.11, 0.22, 0.12, 0.25, 0.92, 0, { c: '#34343c', p: 4 }).sph(0.075, 0.25, 1.15, 0, { c: '#8a5a34' }).sph(0.075, 0.25, 0.85, 0.01, { c: '#26262b' });
    });
  }
  // gambe
  if (!o.ghost)
    for (const [u, f, s] of [
      [8, 9, 1],
      [10, 11, -1],
    ]) {
      k.b(u, () => k.cyl(0.088 * g, 0.066 * g, 0.44, s * 0.1, 0.48, 0, { c: o.pants, s: 9 }));
      k.b(f, () => {
        k.sph(0.066 * g, s * 0.105, 0.5, 0, { c: o.pants, s: 9 })
          .cyl(0.066 * g, (o.frac ? 0.068 : 0.054) * g, 0.4, s * 0.105, 0.09, 0, { c: o.frac ? o.pants : o.boots, s: 9 })
          .cyl(0.074 * g, 0.072 * g, 0.05, s * 0.105, o.frac ? 0.38 : 0.43, 0, { c: o.frac ? o.pants : o.trim, s: 9 })
          .sph(0.075 * g, s * 0.105, 0.05, 0.045, { c: o.boots, ky: 0.68, kz: 1.65, s: 10 });
        if (o.plate) k.box(0.1, 0.28, 0.04, s * 0.105, 0.14, 0.055, { c: o.metal });
      });
    }
  if (o.weapon) k.b(12, () => k.at(-0.25, 0.845, 0.03, 0, () => weapon(k, o.fin || o.weapon, o.wc, o.wg), Math.PI / 2));
  if (o.off === 'scudo')
    k.b(13, () =>
      k.at(0.32, 0.95, 0.03, Math.PI / 2, () =>
        k
          .cyl(0.3, 0.3, 0.04, 0, 0, 0, { c: o.sc || '#8e1b24', rx: 1.57, mid: 1, s: 6 })
          .cyl(0.25, 0.25, 0.05, 0, 0, 0.004, { c: o.metal, rx: 1.57, mid: 1, s: 6 })
          .sph(0.08, 0, 0, 0.03, { c: o.trim, kz: 0.5 }),
      ),
    );
  else if (o.off) k.b(13, () => k.at(0.25, 0.845, 0.03, 0, () => weapon(k, o.fin || o.off, o.wc, o.wg), Math.PI / 2));
  if (o.cape)
    k.b(14, () => {
      for (let i = -3; i < 4; i++)
        k.box(0.082, 0.92 * (o.capeL || 1), 0.018, i * 0.075, 1.47 - 0.92 * (o.capeL || 1), -0.17 + Math.abs(i) * 0.017, { c: o.cape, ry: i * 0.13, rz: i * 0.035 });
      k.box(0.4, 0.06, 0.1, 0, 1.44, -0.13, { c: o.trim });
    });
  if (o.clock) {
    k.b(2, () => {
      k.cyl(0.17, 0.17, 0.06, 0, 1.26, 0.16, { c: '#d9a83c', rx: 1.57, mid: 1, s: 20 })
        .cyl(0.145, 0.145, 0.07, 0, 1.26, 0.162, { c: '#ffd58a', rx: 1.57, mid: 1, s: 20, e: 1.3 })
        .box(0.014, 0.11, 0.02, 0, 1.26, 0.2, { c: '#1a1412' })
        .box(0.09, 0.014, 0.02, 0.04, 1.255, 0.2, { c: '#1a1412' });
      k.tor(0.3, 0.04, 0, 1.4, -0.2, { c: '#8a6a32', s: 12 });
      for (let i = 0; i < 12; i++) k.at(0, 1.4, -0.2, 0, () => k.box(0.07, 0.08, 0.05, 0, 0.3, 0, { c: '#8a6a32' }), 0, (i * TAU) / 12);
    });
  }
  if (o.wings)
    k.b(14, () => {
      for (const s of [-1, 1]) k.box(0.5, 0.5, 0.015, s * 0.3, 1.0, -0.2, { c: o.wings, rz: s * 0.5, ry: s * 0.35 });
    });
  if (o.rings)
    k.b(2, () => {
      for (let i = 0; i < 3; i++) k.tor(0.62 + i * 0.1, 0.016, 0, 1.35, 0, { c: '#d9a83c', rx: 1 + i * 0.8, ry: i, e: 0.5, s: 40 });
    });
  const rig = new Rig(k, bones, o.ghost ? 'ghost' : 'human', { ...o, scale: o.h });
  if (o.bimbo) rig.b[3].scale.setScalar(1.42);
  else if (!o.ghost && !o.plate) rig.b[3].scale.setScalar(1.08);
  return rig;
}
function golem(o) {
  const k = new Kit(),
    R = (b, r, x, y, z, q = {}) => k.b(b, () => k.rock(r, x, y, z, { c: o.coat, ...q })),
    G = (b, r, x, y, z) => k.b(b, () => k.sph(r, x, y, z, { c: o.glowC || '#ff6a1a', e: 2.6, s: 8 })),
    m = o.clock || o.robot ? 4 : 6,
    f = { p: m };
  R(1, 0.24, 0, 0.92, 0, f);
  G(2, 0.2, 0, 1.12, 0);
  R(2, 0.4, 0, 1.36, -0.02, { ...f, kz: 0.8, ky: 0.85, d: 1 });
  R(2, 0.2, 0.2, 1.55, -0.08, f);
  R(2, 0.2, -0.2, 1.55, -0.08, f);
  R(3, 0.17, 0, 1.72, 0.12, { ...f, d: 1 });
  for (const s of [-1, 1]) G(3, 0.03, s * 0.06, 1.73, 0.27);
  for (const [u, l, s] of [
    [4, 5, 1],
    [6, 7, -1],
  ]) {
    R(u, 0.2, s * 0.42, 1.45, 0, f);
    R(u, 0.13, s * 0.43, 1.25, 0, f);
    G(l, 0.09, s * 0.44, 1.13, 0);
    R(l, 0.19, s * 0.45, 0.95, 0.03, { ...f, ky: 1.35 });
    R(l, 0.21, s * 0.45, 0.72, 0.05, { ...f, d: 1 });
  }
  for (const [u, l, s] of [
    [8, 9, 1],
    [10, 11, -1],
  ]) {
    R(u, 0.17, s * 0.17, 0.72, 0, { ...f, ky: 1.4 });
    G(l, 0.08, s * 0.18, 0.48, 0);
    R(l, 0.18, s * 0.19, 0.25, 0, { ...f, ky: 1.4 });
    R(l, 0.17, s * 0.19, 0.08, 0.07, { ...f, ky: 0.55, kz: 1.4 });
  }
  if (o.ali)
    for (const s of [-1, 1])
      k.b(s > 0 ? 15 : 16, () => {
        k.cyl(0.03, 0.05, 0.8, s * 0.42, 1.75, -0.3, { c: o.ali, rz: s * -0.9, mid: 1, s: 6 });
        for (let i = 0; i < 5; i++) k.box(0.15, 0.95 - i * 0.13, 0.03, s * (0.24 + i * 0.13), 1.08 + i * 0.16, -0.3, { c: o.ali, rz: s * (0.1 + i * 0.09) });
      });
  if (o.robot) {
    k.b(2, () => k.box(0.5, 0.3, 0.12, 0, 1.24, 0.24, { c: '#c9a227', p: 4 }).cyl(0.05, 0.06, 0.5, 0.22, 1.6, -0.24, { c: '#4a4f52' }).cyl(0.05, 0.06, 0.4, -0.22, 1.6, -0.24, { c: '#4a4f52' }));
    k.b(3, () => k.box(0.24, 0.07, 0.06, 0, 1.7, 0.25, { c: o.glowC, e: 2.4 }));
  }
  if (o.statua) {
    k.b(3, () => k.cyl(0.02, 0.05, 0.3, 0.1, 1.84, 0.12, { c: '#d8c27a', rz: -0.7, s: 5 }).cyl(0.02, 0.05, 0.3, -0.1, 1.84, 0.12, { c: '#d8c27a', rz: 0.7, s: 5 }));
    k.b(2, () => k.box(0.3, 0.2, 0.08, 0, 1.42, 0.3, { c: '#8a3a34' }).box(0.12, 0.12, 0.1, 0, 1.46, 0.32, { c: o.glowC, e: 1.6 }));
    for (const s of [-1, 1]) k.b(s > 0 ? 4 : 6, () => k.box(0.32, 0.2, 0.36, s * 0.47, 1.5, 0, { c: '#5f7a94', p: 4 }));
  }
  if (o.clock)
    k.b(2, () => {
      k.cyl(0.23, 0.23, 0.08, 0, 1.36, 0.29, { c: '#d9a83c', rx: 1.57, mid: 1, s: 24 })
        .cyl(0.2, 0.2, 0.09, 0, 1.36, 0.295, { c: '#ffd58a', rx: 1.57, mid: 1, s: 24, e: 1.5 })
        .box(0.02, 0.16, 0.02, 0, 1.36, 0.35, { c: '#1a1412' })
        .box(0.12, 0.02, 0.02, 0.05, 1.35, 0.35, { c: '#1a1412' })
        .tor(0.42, 0.06, 0, 1.55, -0.3, { c: '#8a6a32', s: 14 });
      for (let i = 0; i < 14; i++) k.at(0, 1.55, -0.3, 0, () => k.box(0.09, 0.1, 0.07, 0, 0.42, 0, { c: '#8a6a32' }), 0, (i * TAU) / 14);
    });
  else {
    R(2, 0.1, 0.1, 1.7, -0.25, { ...f, ky: 2 });
    R(2, 0.12, -0.12, 1.68, -0.25, { ...f, ky: 2.4 });
  }
  if (o.weapon) k.b(12, () => k.at(-0.45, 0.7, 0.1, 0, () => weapon(k, o.weapon, o.wc, o.wg), Math.PI / 2, 0, 1.15));
  const B = HB.map(b => b.slice());
  B[4][1] = 0.4;
  B[6][1] = -0.4;
  B[5][1] = 0.44;
  B[7][1] = -0.44;
  B[12] = [7, -0.45, 0.7, 0.1];
  B[8][1] = 0.16;
  B[10][1] = -0.16;
  return new Rig(k, B, 'human', { ...o, heavy: 1, scale: o.h, bound: 3.4 });
}

/* ---------- Bestie ---------- */
export function wolf(o) {
  const k = new Kit(),
    c = o.coat || '#4a4650',
    d = o.trim || '#2a2630',
    B = [
      [-1, 0, 0, 0],
      [0, 0, 0.72, 0],
      [1, 0, 0.86, 0.42],
      [1, 0, 0.82, -0.45],
      [1, 0.14, 0.66, 0.32],
      [1, -0.14, 0.66, 0.32],
      [1, 0.14, 0.66, -0.34],
      [1, -0.14, 0.66, -0.34],
      [2, 0, 0.78, 0.62],
    ];
  k.b(1, () => {
    const f = o.cinghiale ? 1.3 : 1;
    k.sph(0.25 * f, 0, 0.74, 0.2, { c, ky: 1, kz: 1.35, p: o.latta ? 4 : 0 }).sph(0.21 * f, 0, 0.74, -0.25, { c, kz: 1.4, p: o.latta ? 4 : 0 });
    // giocattolo di latta: cerchi rivettati, pancia chiara e chiavetta di carica
    if (o.latta) {
      for (const [z, r] of [[0.36, 0.215], [0.06, 0.245], [-0.2, 0.215]]) k.tor(r, 0.014, 0, 0.74, z, { c: d, s: 20 });
      k.sph(0.2, 0, 0.67, 0.2, { c: '#efe2cc', ky: 0.95, kz: 1.45 });
      k.cyl(0.018, 0.018, 0.2, 0.3, 0.8, 0, { c: '#d9b04a', rz: 1.57, mid: 1, s: 7 });
      for (const s of [-1, 1]) k.tor(0.07, 0.02, 0.42, 0.8, s * 0.075, { c: '#d9b04a', ry: 1.57, s: 14 });
    }
    if (o.cinghiale) for (let i = 0; i < 3; i++) k.at(0, 0.76, 0.26 - i * 0.3, 0, () => k.cyl(0.35, 0.36, 0.2, 0, 0, 0, { c: '#8a8f94', rx: 1.57, mid: 1, s: 12 }).tor(0.36, 0.015, 0, 0, 0.09, { c: '#4a4f54' }));
    for (let i = 0; i < (o.ratto || o.latta ? 0 : 8); i++) k.cyl(0, 0.06, o.cinghiale ? 0.32 : 0.26, 0, (o.cinghiale ? 1 : 0.88) - i * 0.012, 0.34 - i * 0.11, { c: o.spike || d, rx: -0.7, s: 4, e: o.spike ? 0.8 : 0 });
  });
  k.b(2, () => {
    k.sph(0.19, 0, 0.9, 0.46, { c, ky: 0.95 })
      .sph(0.15, 0, 0.96, 0.62, { c })
      .box(0.13, 0.09, 0.26, 0, 0.9, 0.74, { c })
      .box(0.05, 0.035, 0.05, 0, 0.97, 0.87, { c: '#111' });
    if (o.cinghiale) {
      k.cyl(0.085, 0.075, 0.06, 0, 0.9, 0.89, { c: '#c08a7a', rx: 1.57, mid: 1, s: 10 });
      for (const s of [-1, 1]) k.cyl(0, 0.03, 0.24, s * 0.09, 0.87, 0.84, { c: '#f0e8d2', rx: 0.35, rz: s * -0.35, s: 6 });
    }
    if (o.ratto) for (const s of [-1, 1]) k.sph(0.085, s * 0.12, 1.1, 0.55, { c: '#c08f88', kz: 0.3, s: 10 }).box(0.16, 0.006, 0.006, s * 0.12, 0.91, 0.82, { c: '#ddd' });
    for (const s of [-1, 1])
      k.cyl(0, 0.055, o.ratto ? 0.02 : 0.17, s * 0.09, 1.05, 0.56, { c: d, s: 4, rz: s * -0.2 }).sph(0.024, s * 0.075, 0.99, 0.735, { c: o.eyes || '#ff5a2a', e: 3, s: 6 });
  });
  k.b(8, () => {
    k.box(0.1, 0.04, 0.22, 0, 0.84, 0.73, { c: d });
    for (const s of [-1, 1]) k.cyl(0, 0.012, 0.06, s * 0.035, 0.87, 0.82, { c: '#eee', s: 4 });
  });
  if (o.ratto) k.b(3, () => k.cyl(0.02, 0.045, 0.45, 0, 0.72, -0.68, { c: '#c08f88', rx: -1.7, mid: 1, s: 7 }).cyl(0.004, 0.02, 0.5, 0, 0.62, -1.12, { c: '#c08f88', rx: -1.9, mid: 1, s: 6 }));
  else if (o.cinghiale) k.b(3, () => k.cyl(0.01, 0.025, 0.24, 0, 0.8, -0.66, { c: d, rx: -1, s: 5 }));
  else if (o.latta) k.b(3, () => k.cyl(0.05, 0.07, 0.26, 0, 0.78, -0.58, { c: d, rx: -1.8, mid: 1, p: 4 }).sph(0.15, 0, 0.8, -0.86, { c, ky: 0.95, kz: 1.7, p: 4 }).sph(0.1, 0, 0.83, -1.12, { c: '#f4ecdc', kz: 1.35 }).tor(0.14, 0.012, 0, 0.8, -0.86, { c: d, s: 16 }));
  else k.b(3, () => k.cyl(0.05, 0.09, 0.3, 0, 0.76, -0.6, { c, rx: -1.9, mid: 1 }).cyl(0.08, 0.02, 0.34, 0, 0.7, -0.86, { c: d, rx: -1.8 + Math.PI, mid: 1, s: 8 }));
  for (const [b, x, z] of [
    [4, 0.14, 0.32],
    [5, -0.14, 0.32],
    [6, 0.14, -0.34],
    [7, -0.14, -0.34],
  ])
    k.b(b, () =>
      k
        .cyl(0.085, 0.05, 0.36, x, 0.34, z, { c, s: 8 })
        .cyl(0.045, 0.035, 0.32, x, 0.04, z + (z < 0 ? -0.05 : 0.02), { c: d, s: 7 })
        .sph(0.06, x, 0.045, z + 0.04, { c: d, ky: 0.7, kz: 1.4, s: 8 }),
    );
  return new Rig(k, B, 'wolf', { ...o, handBone: 2, scale: o.h || 1 });
}
export function crab(o) {
  const k = new Kit(),
    c = o.coat || '#b5533c',
    d = '#3f6f6a',
    B = [
      [-1, 0, 0, 0],
      [0, 0, 0.42, 0],
      [1, 0.42, 0.45, 0.28],
      [1, -0.42, 0.45, 0.28],
      [1, 0.3, 0.42, 0],
      [1, -0.3, 0.42, 0],
      [1, 0.3, 0.42, -0.2],
      [1, -0.3, 0.42, -0.2],
    ];
  k.b(1, () => {
    k.sph(0.46, 0, 0.48, 0, { c, ky: 0.5, kz: 0.82 });
    for (let i = 0; i < 7; i++) k.cyl(0, 0.06, 0.24, (k.r() - 0.5) * 0.6, 0.62, (k.r() - 0.6) * 0.5, { c: d, s: 5, rx: k.r() - 0.5, rz: k.r() - 0.5 });
    for (const s of [-1, 1]) k.cyl(0.018, 0.018, 0.17, s * 0.13, 0.6, 0.3, { c, s: 5 }).sph(0.045, s * 0.13, 0.79, 0.3, { c: '#8fffe0', e: 2.2, s: 8 });
  });
  for (const [b, s] of [
    [2, 1],
    [3, -1],
  ])
    k.b(b, () => {
      const q = s > 0 ? 1.25 : 0.9;
      k.cyl(0.06, 0.07, 0.3, s * 0.46, 0.45, 0.38, { c, rx: 1.2, mid: 1 })
        .sph(0.17 * q, s * 0.5, 0.48, 0.62, { c, ky: 0.7, kz: 1.4 })
        .cyl(0, 0.09 * q, 0.34 * q, s * 0.44, 0.52, 0.86, { c, rx: 1.45, s: 5, mid: 1 })
        .cyl(0, 0.06 * q, 0.28 * q, s * 0.57, 0.47, 0.84, { c: '#e9d6b8', rx: 1.5, s: 5, mid: 1 });
    });
  for (const [b, z] of [
    [4, 0.1],
    [5, 0.1],
    [6, -0.18],
    [7, -0.18],
  ])
    k.b(b, () => {
      const s = b % 2 ? -1 : 1;
      for (const q of [0, -0.13])
        k.cyl(0.045, 0.03, 0.4, s * 0.5, 0.47, z + q, { c, rz: s * -1.15, mid: 1, s: 6 }).cyl(0.035, 0.004, 0.48, s * 0.74, 0.27, z + q, {
          c: '#7d3527',
          rz: s * -0.28,
          mid: 1,
          s: 6,
        });
    });
  return new Rig(k, B, 'crab', { ...o, handBone: 2, scale: o.h || 1 });
}
export function wyvern(o) {
  const k = new Kit(),
    c = o.coat || '#566878',
    d = o.trim || '#2c3844',
    B = [
      [-1, 0, 0, 0],
      [0, 0, 1.5, 0],
      [1, 0, 1.62, 0.55],
      [1, 0.2, 1.66, 0.1],
      [3, 1.05, 1.72, 0.1],
      [1, -0.2, 1.66, 0.1],
      [5, -1.05, 1.72, 0.1],
      [1, 0, 1.45, -0.5],
      [1, 0, 1.3, -0.1],
    ];
  k.b(1, () => {
    k.sph(0.3, 0, 1.5, 0.1, { c, kz: 1.75 }).sph(0.24, 0, 1.42, 0.16, { c: '#b9c8d2', kz: 1.6 });
    for (let i = 0; i < 6; i++) k.cyl(0, 0.06, 0.24, 0, 1.72 - Math.abs(i - 2) * 0.03, 0.45 - i * 0.19, { c: d, rx: -0.7, s: 4 });
  });
  k.b(2, () => {
    k.cyl(0.12, 0.19, 0.5, 0, 1.66, 0.68, { c, rx: 0.95, mid: 1 })
      .sph(0.17, 0, 1.86, 0.94, { c })
      .cyl(0.03, 0.12, 0.36, 0, 1.82, 1.18, { c: '#d9c08a', rx: 1.6, mid: 1, s: 6 });
    for (const s of [-1, 1])
      k.sph(0.032, s * 0.1, 1.92, 1.04, { c: o.eyes || '#9fe6ff', e: 3, s: 6 }).cyl(0, 0.05, 0.4, s * 0.1, 2.02, 0.8, { c: d, rx: -1.0, rz: s * -0.3, s: 5 });
  });
  for (const [a, b, s] of [
    [3, 4, 1],
    [5, 6, -1],
  ]) {
    k.b(a, () => {
      k.cyl(0.04, 0.07, 0.88, s * 0.62, 1.7, 0.12, { c, rz: s * -1.5, mid: 1, s: 7 });
      for (let i = 0; i < 5; i++) k.box(0.21, 0.02, 0.8 - i * 0.02, s * (0.3 + i * 0.18), 1.67, -0.3 - i * 0.02, { c: (o.ala || ['#7d93a5', '#6b8194'])[i % 2], ry: s * -0.06 });
    });
    k.b(b, () => {
      k.cyl(0.012, 0.045, 1.05, s * 1.55, 1.76, 0.1, { c, rz: s * -1.5, mid: 1, s: 6 });
      for (let i = 0; i < 6; i++)
        k.box(0.22, 0.018, 0.86 - i * 0.11, s * (1.12 + i * 0.18), 1.7, -0.3 + i * 0.035, { c: (o.ala || ['#8ba2b4', '#73899b'])[i % 2], ry: s * -0.12 * i * 0.5 });
    });
  }
  k.b(7, () => {
    k.cyl(0.12, 0.03, 1, 0, 1.4, -0.95, { c, rx: -1.6 + Math.PI, mid: 1 });
    for (const s of [-1, 0, 1]) k.box(0.14, 0.015, 0.55, s * 0.13, 1.38, -1.6, { c: d, ry: s * -0.35 });
  });
  k.b(8, () => {
    for (const s of [-1, 1])
      k.cyl(0.07, 0.035, 0.42, s * 0.14, 1, -0.05, { c: '#d9c08a', s: 6 })
        .cyl(0, 0.025, 0.16, s * 0.14, 0.9, 0.04, { c: '#1a1a1a', rx: 2.2, s: 4 })
        .cyl(0, 0.025, 0.16, s * 0.19, 0.9, -0.03, { c: '#1a1a1a', rx: 2.8, s: 4 });
  });
  return new Rig(k, B, 'wyvern', { ...o, handBone: 2, scale: o.h || 1, bound: 4 });
}
export function kraken(o) {
  const k = new Kit(),
    c = o.coat || '#2c5b63',
    B = [
      [-1, 0, 0, 0],
      [0, 0, 0.6, 0],
    ],
    T = 8;
  for (let t = 0; t < T; t++) {
    const a = (t * TAU) / T + 0.2;
    for (let j = 0; j < 5; j++) {
      B.push([j ? B.length - 1 : 1, Math.sin(a) * (0.5 + j * 0.5), 0.35, Math.cos(a) * (0.5 + j * 0.5)]);
    }
  }
  k.b(1, () => {
    k.sph(0.72, 0, 1.5, -0.12, { c, ky: 1.35, s: 20 }).sph(0.62, 0, 0.72, 0, { c: '#38737a', ky: 0.75, s: 18 });
    for (let i = 0; i < 14; i++) k.sph(0.05 + 0.06 * k.r(), (k.r() - 0.5) * 1.1, 1.3 + k.r() * 0.9, 0.35 + 0.2 * k.r(), { c: '#9adfcf', e: 0.7, s: 7 });
    for (const s of [-1, 1]) k.sph(0.17, s * 0.36, 0.92, 0.42, { c: '#ffd56a', e: 1.9, s: 12 }).sph(0.07, s * 0.39, 0.92, 0.55, { c: '#120d10', ky: 1.7, s: 8 });
    k.cyl(0, 0.16, 0.3, 0, 0.55, 0.62, { c: '#15100f', rx: 1.7, s: 6, mid: 1 });
  });
  for (let t = 0; t < T; t++) {
    const a = (t * TAU) / T + 0.2;
    for (let j = 0; j < 5; j++)
      k.b(2 + t * 5 + j, () =>
        k.at(Math.sin(a) * (0.5 + j * 0.5), 0.35, Math.cos(a) * (0.5 + j * 0.5), a, () => {
          const r = 0.17 - j * 0.029;
          k.cyl(j === 4 ? 0.01 : r * 0.82, r, 0.54, 0, 0, 0.25, { c, rx: 1.57, mid: 1, s: 9 }).sph(r, 0, 0, 0, { c, s: 9 });
          for (const q of [0.1, 0.3]) k.sph(r * 0.42, 0, -r * 0.75, q, { c: '#e2b9a2', s: 6 });
        }),
      );
  }
  return new Rig(k, B, 'kraken', { ...o, handBone: 1, scale: o.h || 1, bound: 4.5 });
}

/* ---------- Animazioni ---------- */
const S = Math.sin,
  eo = t => 1 - (1 - t) ** 3;
const swing = (k, a, b) => (k < 0.38 ? lerp(0, 1, eo(k / 0.38)) * a : k < 0.58 ? lerp(a, b, eo((k - 0.38) / 0.2)) : lerp(b, b * 0.5, (k - 0.58) / 0.42));
export const ANIM = {
  human(r, s) {
    const { dt, st, sp = 0, k = 0, v = 0 } = s,
      t = r.t,
      hv = r.o.heavy;
    const run = clamp(sp / 5.5),
      mv = clamp(sp / 1.2);
    r.ph += dt * (hv ? (sp * 1.5) / r.group.scale.x : 2.2 + sp * 1.55) * (sp > 0.1 ? 1 : 0);
    const p = r.ph,
      a = mv * (0.42 + 0.5 * run),
      sw = S(p) * a;
    if (r.o.ali) {
      const f = r.o.golem ? S(t * 2.2) * 0.18 : S(t * 11) * 0.3 + 0.12;
      r.set(15, 0, -f);
      r.set(16, 0, f);
    }
    let K = 14,
      y = 0,
      rx = 0,
      rz = 0;
    r.set(1, 0, sw * 0.16);
    r.set(2, 0.04 + run * 0.2 + S(t * 1.7) * 0.018, -sw * 0.3);
    r.set(3, -run * 0.12 + S(t * 0.7) * 0.03, S(t * 0.43) * 0.12 * (1 - mv));
    r.set(8, -sw - 0.05 * mv);
    r.set(10, sw - 0.05 * mv);
    r.set(9, clamp(S(p + 1.9)) * a * 1.5 + 0.06);
    r.set(11, clamp(S(p + 1.9 + Math.PI)) * a * 1.5 + 0.06);
    const two = ['martello', 'alabarda', 'lancia', 'bastone', 'falce', 'ascia', 'spadone', 'pastorale', 'verga', 'clessidra', 'asta', 'antico'].includes(r.o.weapon);
    r.set(4, sw * 0.85 + S(t * 1.7) * 0.02, 0, 0.13);
    r.set(5, -0.25 - run * 0.8);
    r.set(6, -sw * (two ? 0.4 : 0.85) - (r.o.weapon ? 0.22 : 0), 0, -0.13);
    r.set(7, -0.3 - run * 0.5);
    r.set(12, r.o.weapon ? (two ? -1.2 : -0.5) : 0);
    // l'ascia ha due lame larghe: pende verso l'esterno, lontana dal viso
    if (r.o.weapon === 'ascia') {
      r.set(6, -sw * 0.4 - 0.16, 0, -0.2);
      r.set(12, -1.25, -0.42);
    }
    r.set(13, r.o.off === 'scudo' ? 0 : -0.5);
    r.set(14, 0.06 + run * 0.75 + S(t * 3 + p) * (0.03 + 0.09 * run));
    y = Math.abs(S(p)) * 0.055 * mv * (0.4 + run);
    if (r.o.off === 'scudo') {
      r.set(5, -0.9);
    }
    const arco = r.o.off === 'arco';
    if (arco) r.set(13, 0.35 - run * 0.3);
    // a mani nude e senza fretta: da fermo tiene le mani in tasca
    if (r.o.mani && mv < 0.1 && !s.talk) {
      r.set(4, 0.2 + S(t * 1.1) * 0.015, 0.35, 0.3);
      r.set(5, -0.5);
      r.set(6, 0.2 + S(t * 1.1) * 0.015, -0.35, -0.3);
      r.set(7, -0.5);
    }
    if (st === 'atk' && arco) {
      // tende l'arco fino alla guancia, poi lascia andare
      K = 30;
      const u = k < 0.44 ? eo(k / 0.44) : 0;
      r.set(4, -1.5, 0.1, -0.05);
      r.set(5, 0);
      r.set(6, -1.45, k < 0.44 ? 0.55 - u * 0.75 : 0.1, -0.2 - u * 0.5);
      r.set(7, k < 0.44 ? -0.4 - u * 1.75 : -1.1);
      r.set(13, 0);
      r.set(2, 0.02, -0.3 - u * 0.15);
      r.set(3, 0, 0.35);
      r.set(8, -0.25);
      r.set(10, 0.3);
      r.set(9, 0.15);
      r.set(11, 0.2);
    } else if (st === 'atk' && r.o.mani) {
      // un gesto secco del palmo: destra, sinistra, tutte e due
      K = 32;
      const a = swing(k, 0.5, -1.55),
        b = swing(k, -1.9, -0.1);
      if (v !== 1) {
        r.set(6, a, 0, -0.12);
        r.set(7, b);
      }
      if (v !== 0) {
        r.set(4, a, 0, 0.12);
        r.set(5, b);
      }
      r.set(2, 0.05, v === 2 ? 0 : swing(k, v ? 0.5 : -0.5, v ? -0.45 : 0.45));
      r.set(8, swing(k, 0.1, -0.3));
      r.set(10, swing(k, -0.1, 0.25));
      r.set(9, 0.2);
      r.set(11, 0.2);
    } else if (st === 'atk') {
      K = 34;
      if (v === 0) {
        r.set(6, swing(k, -2.7, -0.35), 0, swing(k, -0.7, 0.55));
        r.set(7, -0.35);
        r.set(2, 0.1 + swing(k, -0.2, 0.3), swing(k, -0.75, 0.7));
        r.set(12, 0.2);
      } else if (v === 1) {
        r.set(6, swing(k, -1.35, -1.45), swing(k, 1.1, -0.9), swing(k, 0.5, -1.1));
        r.set(7, swing(k, -1.1, -0.1));
        r.set(2, 0.12, swing(k, 0.85, -0.65));
        r.set(12, 0.3);
      } else {
        r.set(6, swing(k, -3.1, -0.5));
        r.set(4, swing(k, -2.9, -0.6), 0, -0.1);
        r.set(7, swing(k, -0.9, -0.15));
        r.set(5, swing(k, -0.9, -0.2));
        r.set(2, swing(k, -0.35, 0.6));
        r.set(12, 0.15);
        y += k < 0.4 ? k * 0.5 : Math.max(0, 0.2 - (k - 0.4) * 1.4);
      }
      if (r.o.off && r.o.off !== 'scudo') r.set(4, swing(k, -0.6, v === 1 ? -2.2 : -1.2), 0, 0.4);
      r.set(8, swing(k, 0.25, -0.55));
      r.set(10, swing(k, -0.3, 0.4));
      r.set(9, 0.3);
      r.set(11, 0.35);
    } else if (st === 'cast') {
      K = 22;
      const u = S(clamp(k * 1.25) * Math.PI);
      r.set(4, -0.3 - u * 1.5, 0, 0.3);
      r.set(5, -0.35);
      r.set(6, -0.4 - u * 1.9, 0, -0.25);
      r.set(7, -0.3);
      r.set(2, -0.16 * u, 0.15 * u);
      r.set(12, 0.6 - u * 0.3);
    } else if (st === 'wind') {
      K = 9;
      r.set(6, -2.7, 0, -0.3);
      r.set(7, -0.5);
      r.set(4, -0.9, 0, 0.4);
      r.set(2, -0.22, -0.35);
      r.set(12, 0.1);
      if (r.o.heavy) r.set(4, -2.7, 0, 0.3);
    } else if (st === 'spin') {
      K = 30;
      r.set(6, -1.35, 0, -1.2);
      r.set(4, -1.2, 0, 1.2);
      r.set(7, 0);
      r.set(5, 0);
      r.inner.rotation.y = -k * TAU * 2;
    } else if (st === 'dash') {
      K = 30;
      r.set(2, 0.65);
      r.set(6, 0.9, 0, -0.4);
      r.set(4, 0.7, 0, 0.4);
      r.set(8, -0.9);
      r.set(10, 0.7);
      r.set(11, 0.8);
      r.set(14, 1.3);
    } else if (st === 'roll') {
      K = 30;
      r.set(2, 0.9);
      r.set(3, 0.6);
      r.set(8, -1.7);
      r.set(10, -1.7);
      r.set(9, 1.9);
      r.set(11, 1.9);
      r.set(4, -1.2);
      r.set(6, -1.2);
      r.set(5, -1.4);
      r.set(7, -1.4);
      rx = eo(k) * TAU;
      y = -0.12 + S(k * Math.PI) * 0.25;
    } else if (st === 'block') {
      K = 24;
      r.set(4, -1.35, 0, -0.35);
      r.set(5, -0.7);
      r.set(6, -1.2, 0, 0.35);
      r.set(7, -0.9);
      r.set(2, 0.12, 0.25);
      r.set(12, r.o.off === 'scudo' ? 0.5 : -0.9, 0.7);
    } else if (st === 'hit') {
      K = 26;
      const u = 1 - k;
      r.set(2, -0.45 * u, 0.4 * u);
      r.set(3, -0.35 * u);
      r.set(4, -0.5, 0, 0.5);
      r.set(6, -0.4, 0, -0.5);
    } else if (st === 'stun') {
      K = 8;
      r.set(2, 0.5, S(t * 2) * 0.2);
      r.set(3, 0.5);
      r.set(4, 0, 0, 0.1);
      r.set(6, 0, 0, -0.1);
    } else if (st === 'die') {
      K = 12;
      const u = eo(clamp(k * 1.6));
      rx = -u * 1.5;
      y = u * 0.12;
      r.set(4, -0.4, 0, 1.2);
      r.set(6, -0.2, 0, -1.3);
      r.set(9, 0.5);
      r.set(3, -0.3);
    } else if (st === 'kneel') {
      K = 8;
      r.set(8, -1.5);
      r.set(9, 1.6);
      r.set(10, 0.1);
      r.set(11, 1.6);
      r.set(2, 0.3);
      r.set(3, 0.35);
      y = -0.4;
    } else if (st === 'sit') {
      K = 9;
      r.set(8, -1.45, 0, 0.16);
      r.set(10, -1.45, 0, -0.16);
      r.set(9, 1.5);
      r.set(11, 1.5);
      r.set(2, 0.12 + S(t * 1.3) * 0.02);
      r.set(4, -0.65, 0, 0.05);
      r.set(6, -0.65, 0, -0.05);
      r.set(5, -0.8);
      r.set(7, -0.8);
      y = -0.46;
      if (s.talk) {
        r.set(6, -0.9 + S(t * 2.3) * 0.25, 0, -0.3);
        r.set(3, S(t * 2.1) * 0.07, S(t * 1.1) * 0.15);
      }
    } else if (st === 'sella') {
      // a cavallo: ginocchia larghe, redini in mano, il busto segue il passo
      const g = s.galoppo;
      r.set(8, -1.02, 0, 0.5);
      r.set(10, -1.02, 0, -0.5);
      r.set(9, 1.05);
      r.set(11, 1.05);
      r.set(2, 0.06 + g * 0.32 + S(s.passo * 2) * 0.03);
      r.set(3, -0.04 - g * 0.24);
      r.set(4, -0.62 - g * 0.3 + S(s.passo) * 0.08 * g, 0, -0.1);
      r.set(6, -0.62 - g * 0.3 + S(s.passo) * 0.08 * g, 0, 0.1);
      r.set(5, -0.85 + g * 0.3);
      r.set(7, -0.85 + g * 0.3);
      r.set(14, 0.25 + g * 0.75 + S(t * 4) * (0.03 + g * 0.1));
    } else if (st === 'bici') {
      K = 26;
      const q = s.ph,
        u = S(q),
        w = Math.cos(q);
      r.set(8, -1.12 - w * 0.36, 0, 0.05);
      r.set(9, 1.2 + w * 0.42 + u * 0.18);
      r.set(10, -1.12 + w * 0.36, 0, -0.05);
      r.set(11, 1.2 - w * 0.42 - u * 0.18);
      r.set(2, 0.5 + s.galoppo * 0.14, 0, u * 0.03);
      r.set(3, -0.34);
      r.set(4, -1.22, 0, 0.12);
      r.set(6, -1.22, 0, -0.12);
      r.set(5, -0.28);
      r.set(7, -0.28);
      r.set(14, 0.3 + s.galoppo * 0.7 + S(t * 5) * 0.06);
    } else if (st === 'moto') {
      r.set(8, -1.42, 0, 0.13);
      r.set(10, -1.42, 0, -0.13);
      r.set(9, 1.28);
      r.set(11, 1.28);
      r.set(2, 0.12 + s.galoppo * 0.16);
      r.set(3, -0.06 - s.galoppo * 0.1);
      r.set(4, -1.12, 0, 0.1);
      r.set(6, -1.12, 0, -0.1);
      r.set(5, -0.42);
      r.set(7, -0.42);
      r.set(14, 0.3 + s.galoppo * 0.85 + S(t * 6) * 0.08);
    } else if (st === 'remi' || st === 'panca') {
      const v = st === 'remi' ? s.forza : 0,
        c = Math.cos(s.voga);
      r.set(8, -1.36, 0, 0.14);
      r.set(10, -1.36, 0, -0.14);
      r.set(9, 1.05);
      r.set(11, 1.05);
      r.set(2, 0.08 + c * 0.42 * v);
      r.set(3, -c * 0.2 * v);
      if (st === 'remi') {
        r.set(4, -1.05 - c * 0.3 * v, 0, 0.16);
        r.set(6, -1.05 - c * 0.3 * v, 0, -0.16);
        r.set(5, -0.75 + c * 0.6 * v);
        r.set(7, -0.75 + c * 0.6 * v);
      } else {
        r.set(4, -0.6, 0, 0.02);
        r.set(6, -0.6, 0, -0.02);
        r.set(5, -0.75);
        r.set(7, -0.75);
      }
    } else if (st === 'ride') {
      K = 16;
      r.set(8, -1.25, 0, 0.5);
      r.set(10, -1.25, 0, -0.5);
      r.set(9, 1.35);
      r.set(11, 1.35);
      r.set(2, 0.28 + S(t * 6) * 0.03);
      r.set(3, -0.15);
      r.set(4, -0.75, 0, -0.1);
      r.set(5, -0.7);
      r.set(6, -0.75, 0, 0.1);
      r.set(7, -0.7);
      r.set(14, 0.7 + S(t * 7) * 0.12);
      y = 0;
    } else if (st === 'charge') {
      K = 11;
      const u = clamp(k * 1.6),
        j = k >= 1 ? S(t * 46) * 0.02 : 0;
      r.set(6, -2.35 * u - 0.3 + j, 0, -0.55 * u);
      r.set(7, -0.75);
      r.set(4, -1.1 * u, 0, 0.35);
      r.set(5, -0.6);
      r.set(2, -0.12 * u + j, -0.6 * u);
      r.set(12, 0.25);
      r.set(8, -0.55 * u);
      r.set(9, 0.75 * u);
      r.set(10, 0.35 * u);
      r.set(11, 0.55 * u);
      y = -0.1 * u;
    } else if (st === 'cheer') {
      K = 12;
      r.set(4, -2.7 + S(t * 9) * 0.2, 0, 0.35);
      r.set(6, -2.7 + S(t * 9 + 1) * 0.2, 0, -0.35);
      r.set(5, -0.3);
      r.set(7, -0.3);
      r.set(3, -0.2);
      // l'arma alzata al cielo, non a testa in giu'
      if (r.o.weapon) r.set(12, 1.35);
      y = Math.abs(S(t * 6)) * 0.12;
    } else if (st === 'brinda') {
      r.set(6, -1.75 + S(t * 1.6) * 0.06, 0, -0.6);
      r.set(7, -0.6);
      r.set(4, -0.05, 0, 0.1);
      r.set(3, -0.1 + (s.talk ? S(t * 2.1) * 0.06 : 0), 0);
    } else if (st === 'hold') {
      r.set(4, -0.75, 0, -0.25);
      r.set(5, -0.95);
      r.set(6, -0.75, 0, 0.25);
      r.set(7, -0.95);
      if (s.talk) r.set(3, S(t * 2.1) * 0.06, S(t * 1.1) * 0.08);
    } else if (st === 'abbraccio') {
      r.set(4, -1.35, 0, 0.5);
      r.set(5, -0.5);
      r.set(6, -1.35, 0, -0.5);
      r.set(7, -0.5);
      r.set(2, 0.2 + S(t * 1.5) * 0.02);
      r.set(3, 0.25, 0.35);
    } else if (st === 'play') {
      r.set(4, -0.9, 0, -0.3);
      r.set(5, -1.2 + S(t * 3) * 0.08);
      r.set(6, -0.45, 0, -0.1);
      r.set(7, -1.5 + S(t * 13) * 0.22);
      r.set(12, -0.6, 1.2);
      r.set(2, 0.06, S(t * 2) * 0.12, S(t * 2) * 0.06);
      r.set(3, 0.05, 0, S(t * 4) * 0.1);
      y = Math.abs(S(t * 4)) * 0.02;
    } else if (st === 'dance') {
      r.set(4, -1.2 + S(t * 4) * 0.5, 0, 0.6);
      r.set(6, -1.2 - S(t * 4) * 0.5, 0, -0.6);
      r.set(5, -0.9);
      r.set(7, -0.9);
      r.set(1, 0, S(t * 2) * 0.4, S(t * 4) * 0.08);
      r.set(8, S(t * 4) * 0.35);
      r.set(10, -S(t * 4) * 0.35);
      r.set(9, 0.3);
      r.set(11, 0.3);
      y = Math.abs(S(t * 4)) * 0.07;
    } else if (s.talk) {
      r.set(4, -0.5 + S(t * 2.3) * 0.25, 0, 0.25 + S(t * 1.9) * 0.12);
      r.set(5, -0.9 + S(t * 2.9) * 0.3);
      r.set(3, S(t * 2.1) * 0.07, S(t * 1.1) * 0.1);
    }
    if (r.o.bimboInBraccio && !st) {
      r.set(4, -0.6, 0, 0.25);
      r.set(5, -1.35);
    }
    if (r.o.float) y += 0.28 + S(t * 1.7) * 0.08;
    if (st !== 'spin') r.inner.rotation.y = 0;
    r.apply(K, dt);
    const L = 1 - Math.exp(-(st === 'roll' ? 60 : 16) * dt);
    r.lift += (y - r.lift) * L;
    r.b[1].position.y = r.b[1].userData.p.y + r.lift;
    if (st === 'roll') {
      r.inner.rotation.x = 0;
      r.inner.position.set(0, 0.75 - 0.75 * Math.cos(rx), -0.75 * S(rx));
      r.inner.rotation.x = rx;
    } else {
      r.inner.rotation.x = st === 'die' ? rx : damp(r.inner.rotation.x > 3 ? r.inner.rotation.x - TAU : r.inner.rotation.x, 0, 20, dt);
      r.inner.position.set(0, st === 'die' ? y : 0, 0);
    }
  },
  ghost(r, s) {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.set(1, sp * 0.06, 0);
    r.set(2, 0.1 + sp * 0.05, S(t * 0.8) * 0.1);
    r.set(3, 0.05, S(t * 0.6) * 0.15);
    r.set(4, -0.5 + S(t * 1.4) * 0.15, 0, 0.35);
    r.set(5, -0.6);
    r.set(6, -0.5 + S(t * 1.4 + 1) * 0.15, 0, -0.35);
    r.set(7, -0.6);
    r.set(12, 0.8);
    r.set(14, 0.3 + S(t * 2) * 0.1);
    let K = 9;
    if (st === 'wind') {
      r.set(4, -2.6, 0, 0.6);
      r.set(6, -2.6, 0, -0.6);
      r.set(2, -0.3);
    } else if (st === 'atk') {
      K = 26;
      r.set(4, swing(k, -2.7, -0.9), 0, 0.1);
      r.set(6, swing(k, -2.7, -0.7), 0, -0.1);
      r.set(2, swing(k, -0.35, 0.5));
    } else if (st === 'cast') {
      r.set(4, -1.7, 0, 0.5);
      r.set(6, -1.7, 0, -0.5);
      r.set(2, -0.2);
    } else if (st === 'hit') r.set(2, -0.5 * (1 - k));
    else if (st === 'stun') r.set(2, 0.7);
    if (st === 'spin') {
      r.set(4, -1.4, 0, 1.3);
      r.set(6, -1.4, 0, -1.3);
      r.inner.rotation.y = -k * TAU * 2;
    } else r.inner.rotation.y = 0;
    r.apply(K, dt);
    r.inner.position.y = 0.18 + S(t * 1.8) * 0.09 - (st === 'die' ? k * 0.5 : 0);
  },
  wolf(r, s) {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.ph += dt * (sp * 2.1 + 0.01);
    const a = clamp(sp / 4) * 0.85,
      p = r.ph;
    r.set(1, S(p * 2) * 0.06 * a);
    r.set(2, S(t * 1.3) * 0.06, S(t * 0.7) * 0.14);
    r.set(3, 0.2 + S(t * 3) * 0.1, S(t * 4) * 0.3);
    r.set(4, S(p) * a);
    r.set(5, S(p + 0.6) * a);
    r.set(6, S(p + 3.3) * a);
    r.set(7, S(p + 3.9) * a);
    r.set(8, 0.12);
    let K = 16;
    if (st === 'wind') {
      r.set(1, 0.18);
      r.set(2, -0.35);
      r.set(8, 0.5);
      r.set(4, -0.6);
      r.set(5, -0.6);
      r.set(6, 0.4);
      r.set(7, 0.4);
    } else if (st === 'atk' || st === 'dash') {
      K = 30;
      r.set(1, k < 0.5 ? -0.45 : 0.2);
      r.set(2, -0.2);
      r.set(8, k < 0.5 ? 0.75 : 0);
      r.set(4, -1.2);
      r.set(5, -1.2);
      r.set(6, 0.9);
      r.set(7, 0.9);
    } else if (st === 'hit') r.set(2, 0.6 * (1 - k), 0.5 * (1 - k));
    else if (st === 'stun') r.set(2, 0.6);
    r.apply(K, dt);
    r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * 1.5 : 0;
    r.inner.position.y = st === 'dash' ? S(k * Math.PI) * 0.6 : 0;
  },
  crab(r, s) {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    r.ph += dt * (sp * 5 + 0.5);
    const a = 0.1 + clamp(sp) * 0.22,
      p = r.ph;
    r.set(1, 0, 0, S(p) * 0.05);
    r.set(2, 0, S(t * 2) * 0.12);
    r.set(3, 0, -S(t * 2) * 0.12);
    r.set(4, S(p) * a * 2, 0, S(p) * a);
    r.set(5, -S(p) * a * 2, 0, S(p) * a);
    r.set(6, -S(p) * a * 2, 0, -S(p) * a);
    r.set(7, S(p) * a * 2, 0, -S(p) * a);
    let K = 16;
    if (st === 'wind') {
      r.set(1, -0.25);
      r.set(2, -0.9, 0.5);
      r.set(3, -0.9, -0.5);
    } else if (st === 'atk') {
      K = 30;
      r.set(2, swing(k, -0.9, 0.3), -0.5);
      r.set(3, swing(k, -0.9, 0.3), 0.5);
    } else if (st === 'hit') r.set(1, -0.3 * (1 - k));
    r.apply(K, dt);
    r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * 2.8 : 0;
    r.inner.position.y = st === 'die' ? 0.5 * clamp(k * 3) : 0;
  },
  wyvern(r, s) {
    const { dt, st, k = 0, sp = 0 } = s,
      t = r.t;
    const f = S(t * (st === 'dash' ? 12 : 5.2));
    r.set(1, sp * 0.03 + (st === 'dash' ? 0.35 : 0));
    r.set(2, -0.1 + S(t * 1.2) * 0.08, S(t * 0.8) * 0.2);
    r.set(3, 0, 0, f * 0.55 + 0.1);
    r.set(4, 0, 0, S(t * 5.2 - 0.9) * 0.5);
    r.set(5, 0, 0, -f * 0.55 - 0.1);
    r.set(6, 0, 0, -S(t * 5.2 - 0.9) * 0.5);
    r.set(7, S(t * 1.7) * 0.12, S(t * 1.1) * 0.2);
    r.set(8, 0.3);
    let K = 20;
    if (st === 'wind') {
      r.set(1, -0.5);
      r.set(3, 0, 0, 0.9);
      r.set(5, 0, 0, -0.9);
      r.set(2, -0.5);
    } else if (st === 'atk') {
      r.set(1, 0.35);
      r.set(2, 0.5);
      r.set(8, -0.9);
    } else if (st === 'stun') r.set(1, 0.4);
    r.apply(K, dt);
    const y = st === 'die' ? -1.1 * eo(clamp(k * 2)) : st === 'stun' ? -0.8 : S(t * 1.6) * 0.15 + (st === 'dash' ? -0.55 : 0);
    r.inner.position.y = damp(r.inner.position.y, y, 8, dt);
    r.inner.rotation.z = st === 'die' ? eo(clamp(k * 2)) * 1.2 : 0;
  },
  kraken(r, s) {
    const { dt, st, k = 0 } = s,
      t = r.t;
    r.set(1, S(t * 0.9) * 0.06 - (st === 'wind' ? 0.2 : 0), 0, S(t * 0.7) * 0.06);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + 0.2,
        cx = Math.cos(a),
        sx = -S(a);
      for (let j = 0; j < 5; j++) {
        let u = -0.38 + S(t * 1.6 + i * 1.3 - j * 0.7) * 0.24 + (j > 1 ? 0.3 : 0),
          w = S(t * 1.1 + i * 2 - j * 0.8) * 0.22;
        if (st === 'wind' || st === 'cast') u = j < 2 ? -0.62 : -0.16 + S(t * 9 + i) * 0.06;
        if (st === 'atk') u = k < 0.35 ? -0.5 : j ? 0.1 : 0.16;
        if (st === 'die') u = j ? 0.16 : 0.1;
        r.set(2 + i * 5 + j, u * cx, w, u * sx);
      }
    }
    r.apply(st === 'atk' ? 24 : 7, dt);
    r.inner.position.y = st === 'die' ? -k * 2 : 0;
  },
};
export const MODELS = { human: humanoid, wolf, crab, wyvern, kraken };
// chi ha un modello in modelli/ (o.mod) nasce da js/persona.js
export const PERSONE = { crea: null, bassa: 0 };
export const build = o => {
  Kit.vivo = true;
  try {
    return o.mod && !o.kind && !o.golem && !o.ghost && PERSONE.crea ? PERSONE.crea(o) : (MODELS[o.kind] || humanoid)(o);
  } finally {
    Kit.vivo = false;
  }
};
