// Architetture dei sei settori e del Conflusso: case, arredi delle piazze, fontane, alberi. Ogni luogo ha la sua lingua.
import { THREE, TAU } from './core.js';
import { U } from './gfx.js';

const PI = Math.PI;
/* ---------- Pezzi comuni ---------- */
// finestra: ret, arco oppure ogiva; o.g vetro, o.c cornice, o.s scuri, o.f fioriera, o.m traversi
function fin(k, r, x, y, z, ry, a, b, stile, o) {
  k.at(x, y, z, ry, () => {
    const g = o.g(),
      c = o.c;
    if (o.lontana) {
      k.box(a, b, 0.1, 0, 0, 0.01, g);
      if (stile === 'ogiva') k.roof(a, a * 0.9, 0.1, 0, b, 0.01, { ...g, p: 0 });
      else if (stile === 'arco') k.cyl(a / 2, a / 2, 0.1, 0, b, 0.01, { ...g, rx: 1.57, mid: 1, s: 10 });
      return;
    }
    k.box(a, b, 0.12, 0, 0, 0.02, g);
    if (stile === 'arco') k.cyl(a / 2, a / 2, 0.12, 0, b, 0.02, { ...g, rx: 1.57, mid: 1, s: 14 }).tor(a / 2 + 0.08, 0.09, 0, b, 0.07, { c, arc: PI, s: 12 });
    if (stile === 'ogiva') {
      k.roof(a, a * 0.95, 0.12, 0, b, 0.02, { ...g, p: 0 });
      for (const s of [-1, 1]) k.box(0.13, a * 1.12, 0.16, s * a * 0.27, b - 0.02, 0.07, { c, rz: s * 0.48 });
      k.cyl(0, 0.12, 0.4, 0, b + a * 0.92, 0.07, { c, s: 5 });
    }
    if (stile === 'ret') k.box(a + 0.34, 0.13, 0.22, 0, b + 0.06, 0.06, { c });
    for (const s of [-1, 1]) k.box(0.13, b + 0.1, 0.16, s * (a / 2 + 0.06), -0.05, 0.05, { c });
    k.box(a + 0.42, 0.12, 0.28, 0, -0.14, 0.08, { c });
    k.box(0.05, b, 0.16, 0, 0, 0.02, { c: o.m || c }).box(a, 0.05, 0.16, 0, b * 0.55, 0.02, { c: o.m || c });
    if (o.s) for (const s of [-1, 1]) k.box(0.42, b + 0.04, 0.07, s * (a / 2 + 0.34), -0.02, 0.1, { c: o.s, p: 2, ry: s * -0.2 });
    if (o.f && r() < o.f) {
      k.box(a + 0.36, 0.22, 0.28, 0, -0.3, 0.26, { c: '#6f4a30', p: 2 });
      for (let i = 0; i < 5; i++) k.fiore(-a * 0.5 + (i * a) / 4, -0.04 + r() * 0.1, 0.28 + r() * 0.08, 0.13, r.pick(['#e0463a', '#f0a0b8', '#f4f0e0', '#e8b040']));
      k.fogliame(a + 0.3, 0.16, 0.3, '#5a8a42', -0.12);
    }
  });
}
function porta(k, r, x, z, a, b, o) {
  k.at(x, 0, z, 0, () => {
    k.box(a + 0.5, b + 0.24, 0.2, 0, 0, 0, { c: o.c, p: o.p || 0 }).box(a, b, 0.32, 0, 0, 0.02, { c: o.l || '#5a3826', p: 2 });
    if (o.arco) k.cyl(a / 2 + 0.26, a / 2 + 0.26, 0.2, 0, b, 0, { c: o.c, rx: 1.57, mid: 1, s: 16 }).cyl(a / 2, a / 2, 0.26, 0, b, 0.02, { c: o.vetro || o.l || '#5a3826', e: o.vetro ? 0.7 : 0, rx: 1.57, mid: 1, s: 16 });
    if (o.ogiva) k.roof(a + 0.5, a * 1.1, 0.2, 0, b + 0.2, 0, { c: o.c, p: 0 }).roof(a, a * 0.9, 0.28, 0, b, 0, { c: o.vetro || '#5a3826', e: o.vetro ? 0.7 : 0, p: 0 });
    k.box(0.05, b, 0.35, 0, 0, 0.02, { c: '#241a16' }).sph(0.055, 0.12, b * 0.48, 0.2, { c: '#d9b45a', s: 6 });
    for (const y of [0.25, b * 0.78]) k.box(a * 0.9, 0.09, 0.35, 0, y, 0.02, { c: '#2b2628', p: 4 });
    k.box(a + 0.9, 0.16, 0.8, 0, 0.18, 0.4, { c: o.g || '#8a8078', p: 1 }).box(a + 1.3, 0.16, 1.3, 0, 0.02, 0.55, { c: o.g || '#8a8078', p: 1 });
    k.box(0.05, 0.05, 0.42, a / 2 + 0.5, b + 0.02, 0.24, { c: '#2b2628' }).box(0.2, 0.3, 0.2, a / 2 + 0.5, b - 0.36, 0.42, { c: o.luce, e: 2.2 }).cyl(0, 0.17, 0.14, a / 2 + 0.5, b - 0.06, 0.42, { c: '#2b2628', s: 4, ry: 0.78 });
  });
}
const colonna = (k, x, y, z, h_, R, c, c2, h = Math.round(h_ * 5) / 5) =>
  k
    .box(R * 2.7, R * 0.5, R * 2.7, x, y, z, { c: c2 || c, p: 8 })
    .giro([[R * 1.25, 0], [R * 1.28, R * 0.25], [R * 1.05, R * 0.45], [R, R * 0.6], [R * 1.02, h * 0.35], [R * 0.84, h - R * 1.6], [R * 0.95, h - R * 1.45], [R * 0.88, h - R * 1.3], [R * 1.3, h - R * 0.6]], x, y + R * 0.5, z, { c, s: 14, p: 8 })
    .box(R * 2.8, R * 0.55, R * 2.8, x, y + h - R * 0.1, z, { c: c2 || c, p: 8 });
// balaustra lungo x
const balaustra = (k, l, x, y, z, c, ry = 0) =>
  k.at(x, y, z, ry, () => {
    k.box(l, 0.12, 0.26, 0, 0, 0, { c }).box(l, 0.13, 0.32, 0, 0.72, 0, { c });
    for (let i = 0, n = Math.max(2, Math.round(l / 0.42)); i <= n; i++) k.cyl(0.05, 0.09, 0.62, (i / n - 0.5) * (l - 0.2), 0.12, 0, { c, s: 6 });
  });
const tenda = (k, r, W, x, y, z, c, n = 6) => {
  for (let i = 0; i < n; i++) k.box(W / n - 0.015, 0.06, 1.5, x + (i - (n - 1) / 2) * (W / n), y, z + 0.68, { c: i % 2 ? '#f0e6d0' : c, rx: 0.36 }).box(W / n - 0.015, 0.22, 0.05, x + (i - (n - 1) / 2) * (W / n), y - 0.44, z + 1.38, { c: i % 2 ? '#f0e6d0' : c });
  for (const s of [-1, 1]) k.box(0.05, 0.05, 1.45, x + s * W * 0.48, y - 0.55, z + 0.66, { c: '#3a2c24', rx: -0.14 });
};
const insegna = (k, r, x, y, z, c) =>
  k.at(x, y, z, 0, () => {
    k.box(0.07, 0.07, 1.1, 0, 0.62, 0.5, { c: '#2b2628' }).box(0.05, 0.05, 0.7, 0, 0.3, 0.3, { c: '#2b2628', rx: -0.8 });
    k.cyl(0.4, 0.4, 0.09, 0, 0.1, 0.74, { c: '#5a3a24', rz: 1.57, mid: 1, p: 2, s: 18 }).cyl(0.3, 0.3, 0.12, 0, 0.1, 0.74, { c, rz: 1.57, mid: 1, s: 18 }).rock(0.13, 0.08, 0.1, 0.74, { c: '#f0d890', p: 0 }).rock(0.13, -0.08, 0.1, 0.74, { c: '#f0d890', p: 0 });
  });
const camino = (k, x, y, z, h, c) => k.fuma?.(x, y + h + 0.4, z).box(0.72, h, 0.72, x, y, z, { c, p: 1 }).box(0.92, 0.16, 0.92, x, y + h - 0.1, z, { c }).cyl(0.13, 0.17, 0.42, x - 0.16, y + h, z, { c: '#a8583a', s: 8 }).cyl(0.13, 0.17, 0.42, x + 0.18, y + h, z, { c: '#a8583a', s: 8 });

/* ---------- Le case ---------- */
export function casa(w, k, W, D, h, H, q = 0) {
  const r = w.r,
    id = w.id,
    win = w.Z.win,
    muro = r.pick(H.wall),
    tetto = r.pick(H.roof),
    F = Math.max(2, Math.round(h / 3)),
    fh = h / F,
    n = Math.max(2, Math.round(W / 2.4)),
    X = i => (i - (n - 1) / 2) * (W / n),
    ld = q > 0,
    g = () => (r() < 0.62 ? { c: r() > 0.28 ? win : H.win2 || win, e: 0.5 + r() * 0.45 } : { c: H.buio || '#2a2636', e: 0 });
  ({ graticcio, officina, marmo, corallo, cupola, baita, gotica })[H.stile]({ w, k, W, D, h, H, q, r, win, muro, tetto, F, fh, n, X, ld, g, id });
}

// Conflusso: piano terra di pietra, piani alti a graticcio che sporgono sulla strada
function graticcio({ k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g, H }) {
  const legno = r.pick(['#4a3222', '#54382a', '#3d2a20']),
    W2 = W + 0.5,
    D2 = D + 0.5,
    y1 = fh,
    H2 = h - fh,
    sc = r.pick(H.scuri);
  k.box(W + 0.4, 0.6, D + 0.4, 0, -0.2, 0, { c: '#7a7068', p: 1 }).box(W, fh, D, 0, 0, 0, { c: '#b3a48e', p: 1, ao: 0.25 });
  k.box(W2, H2, D2, 0, y1, 0, { c: muro, p: 0 });
  // travi: marcapiani, montanti, saette
  for (let f = 1; f <= F; f++) {
    const y = f * fh - (f === F ? 0.24 : 0.06);
    k.box(W2 + 0.16, 0.26, D2 + 0.16, 0, y, 0, { c: legno, p: 2 });
  }
  if (!ld) for (let i = 0, m = Math.round(W / 0.75); i <= m; i++) k.box(0.17, 0.2, 0.42, (i / m - 0.5) * W, y1 - 0.24, D / 2 + 0.14, { c: legno, p: 2 });
  for (const lato of ld ? [0] : [0, 1, -1])
    k.at(0, 0, 0, (lato * PI) / 2, () => {
      const L = lato ? D2 : W2,
        zf = (lato ? W2 : D2) / 2 + 0.05,
        m = lato ? 3 : n;
      for (let f = 1; f < F; f++) {
        for (let i = 0; i <= m; i++) k.box(0.2, fh, 0.12, (i / m - 0.5) * (L - 0.16), f * fh, zf, { c: legno, p: 2 });
        k.box(L, 0.13, 0.12, 0, f * fh + 0.92, zf, { c: legno, p: 2 });
        for (let i = 0; i < m; i++) {
          const x = ((i + 0.5) / m - 0.5) * L,
            l = L / m;
          if (r() < 0.45) for (const s of r() < 0.4 ? [1, -1] : [r() < 0.5 ? 1 : -1]) k.box(0.13, Math.hypot(l * 0.86, 0.8), 0.1, x, f * fh + 0.52 - Math.hypot(l * 0.86, 0.8) / 2 + 0.02, zf - 0.005, { c: legno, p: 2, rz: s * Math.atan2(l * 0.86, 0.8) });
          if (r() < (lato ? 0.55 : 0.86)) fin(k, r, x, f * fh + 1.06, zf - 0.02, 0, Math.min(0.86, l * 0.42), Math.min(1.3, fh - 1.55), 'ret', { g, c: legno, s: r() < 0.6 && l > 2 ? sc : 0, f: lato ? 0 : 0.5, lontana: ld });
        }
      }
    });
  // tetto col timpano in facciata oppure di fianco, abbaino
  const fronte = r() < 0.6,
    a = fronte ? W2 : D2,
    b = fronte ? D2 : W2,
    ht = a * (0.6 + r() * 0.14);
  k.at(0, h, 0, fronte ? 0 : PI / 2, () => {
    k.roof(a, ht - 0.35, b, 0, 0, 0, { c: muro, p: 0 }).roof(a + 1.5, ht + 0.12, b - 0.1, 0, -0.32, 0, { c: tetto });
    for (const s of [-1, 1]) {
      k.roof(a + 1.5, ht + 0.12, 0.55, 0, -0.32, s * (b / 2 + 0.42), { c: tetto });
      const an = Math.atan2((a + 1.5) / 2, ht + 0.12),
        l = Math.hypot((a + 1.5) / 2, ht + 0.12);
      for (const e of [-1, 1]) k.box(0.2, l, 0.12, (e * (a + 1.5)) / 4, (ht + 0.12) / 2 - 0.32 - l / 2, s * (b / 2 + 0.72), { c: legno, p: 2, rz: e * an });
      if (!ld || s > 0) {
        k.box(0.2, ht - 0.7, 0.1, 0, 0, s * (b / 2 + 0.05), { c: legno, p: 2 }).box(a * 0.52, 0.16, 0.1, 0, ht * 0.4, s * (b / 2 + 0.05), { c: legno, p: 2 });
        if (fronte && s > 0) for (const e of [-1, 1]) fin(k, r, e * a * 0.13, 0.42, b / 2 + 0.04, 0, 0.62, Math.min(1, ht * 0.4 - 0.5), 'ret', { g, c: legno, lontana: ld });
      }
    }
  });
  camino(k, W * 0.24, h + ht * 0.35, -D * 0.18, ht * 0.62 + 0.8, '#8a6a58');
  if (ld) return;
  const pi = r.int ? r.int(n) : (r() * n) | 0,
    s = pi === 0 ? 1 : 0;
  porta(k, r, X(pi), D / 2 + 0.04, 1.2, Math.min(2.2, fh - 0.75), { c: '#cbbba0', l: r.pick(['#5a3826', '#3f4a34', '#6a2f26', '#2f4450']), arco: r() < 0.6, vetro: win, luce: win });
  if (r() < 0.65) {
    // bottega
    const x = X(s ? n - 1 : 0),
      l = Math.min(2.4, W * 0.36);
    k.box(l + 0.3, 1.75, 0.16, x, 0.7, D / 2 + 0.03, { c: legno, p: 2 }).box(l, 1.4, 0.2, x, 0.88, D / 2 + 0.04, { c: win, e: 0.75 });
    for (const e of [-0.33, 0, 0.33]) k.box(0.06, 1.4, 0.26, x + e * l, 0.88, D / 2 + 0.04, { c: legno });
    k.box(l + 0.4, 0.12, 0.62, x, 0.72, D / 2 + 0.3, { c: legno, p: 2 });
    for (let i = 0; i < 6; i++) k.sph(0.09 + r() * 0.07, x + (r() - 0.5) * l, 0.92, D / 2 + 0.3 + r() * 0.2, { c: r.pick(['#c0392b', '#d9a83c', '#5a8a3c', '#b8764a', '#c9d2dc']), s: 7 });
    tenda(k, r, l + 0.5, x, fh - 0.05, D / 2 + 0.05, r.pick(['#8e2b2b', '#2f5a68', '#b8862f', '#5a3f6a', '#3f6b45']));
    insegna(k, r, W2 / 2 - 0.2, fh + 0.2, D2 / 2, r.pick(['#a83a30', '#2f6a7a', '#c08a30', '#4a3a7a']));
  } else for (let i = 0; i < n; i++) if (i !== pi) fin(k, r, X(i), 0.95, D / 2 + 0.03, 0, 0.8, 1.15, 'arco', { g, c: '#cbbba0' });
  if (r() < 0.5) botte(k, W / 2 + 0.1, 0, D / 2 + 0.7);
}
const botte = (k, x, y, z, c = '#6f4a30') => k.at(x, y, z, 0, () => k.giro([[0.34, 0], [0.42, 0.22], [0.45, 0.48], [0.42, 0.74], [0.34, 0.96], [0.3, 0.96], [0.3, 0.9], [0, 0.9]], 0, 0, 0, { c, p: 2, s: 14 }).tor(0.43, 0.022, 0, 0.24, 0, { c: '#3a3a40', rx: 1.57, s: 16 }).tor(0.43, 0.022, 0, 0.72, 0, { c: '#3a3a40', rx: 1.57, s: 16 }));

// Ignis Burg: mattone annerito, fasce di ferro, finestroni da officina, ciminiere
function officina({ w, k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g }) {
  const ferro = '#3a3a42',
    rame = r.pick(['#8a5230', '#7a4a34', '#6a5a44']);
  k.box(W + 0.5, 0.9, D + 0.5, 0, -0.3, 0, { c: '#3c3a40', p: 1 }).box(W, h, D, 0, 0, 0, { c: muro, p: 1, ao: 0.25 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.55, h + 0.2, 0.55, x * (W / 2 - 0.05), 0, z * (D / 2 - 0.05), { c: ferro, p: 4 });
  for (let f = 1; f <= F; f++) k.box(W + 0.34, 0.24, D + 0.34, 0, f * fh - 0.12, 0, { c: f === F ? rame : ferro, p: 4 });
  if (!ld) for (let i = 0; i < 9; i++) k.sph(0.06, ((i + 0.5) / 9 - 0.5) * W, fh, D / 2 + 0.2, { c: '#8a8a92', s: 5 });
  const arco = (x, y, z, ry, a, b) => fin(k, r, x, y, z, ry, a, b, 'arco', { g, c: ferro, m: '#1c1a20', lontana: ld });
  for (let f = ld ? 1 : 0; f < F; f++) for (let i = 0; i < n; i++) if (f || i !== n >> 1) arco(X(i), f * fh + 0.7, D / 2 + 0.03, 0, Math.min(1.25, (W / n) * 0.58), fh - 1.65);
  if (!ld) for (const s of [-1, 1]) for (let f = 1; f < F; f++) arco((s * W) / 2 + s * 0.03, f * fh + 0.7, 0, (s * PI) / 2, 1.2, fh - 1.65);
  // tetto a denti di sega o merlato
  if (r() < 0.55) {
    const m = 3;
    for (let i = 0; i < m; i++) {
      const l = D / m,
        z = (i - 1) * l;
      k.box(W * 0.96, 0.12, l * 1.18, 0, h + 0.62, z, { c: tetto, p: 4, rx: 0.55 }).box(W * 0.94, 1.25, 0.12, 0, h + 0.02, z + l * 0.46, { c: win, e: 0.55 });
      for (let j = 0; j <= 5; j++) k.box(0.09, 1.3, 0.2, (j / 5 - 0.5) * W * 0.94, h, z + l * 0.46, { c: ferro });
    }
  } else {
    k.box(W + 0.2, 0.9, 0.35, 0, h, D / 2, { c: muro, p: 1 }).box(W * 0.85, 0.5, D * 0.8, 0, h, 0, { c: tetto, p: 4 });
    for (let i = 0; i < 5; i++) k.box(W * 0.13, 0.55, 0.42, ((i + 0.5) / 5 - 0.5) * W, h + 0.9, D / 2, { c: muro, p: 1 });
  }
  for (let i = 0, m = 1 + ((r() * 2) | 0); i < m; i++) {
    const x = (i ? -1 : 1) * W * (0.2 + r() * 0.12),
      l = Math.round(h * (0.55 + r() * 0.6) * 2) / 2 + 1.5,
      z = -D * 0.26;
    k.giro([[0.85, 0], [0.8, 0.5], [0.62, 0.7], [0.5, l * 0.9], [0.62, l * 0.92], [0.66, l], [0.44, l], [0.42, l - 0.3]], x, h, z, { c: '#4a3c3a', p: 1, s: 14 }).tor(0.6, 0.07, x, h + l * 0.45, z, { c: rame, rx: 1.57, s: 16 }).cyl(0.42, 0.42, 0.08, x, h + l - 0.22, z, { c: '#ff6a20', e: 2.6, s: 12 });
    w.fuma(k, x, h + l, z, 1.5);
  }
  if (ld) return;
  // condotte di rame con le flange
  const px = W * 0.5 + 0.32;
  k.cyl(0.17, 0.17, h * 0.86, px, 0, D * 0.28, { c: rame, p: 4, s: 10 }).cyl(0.17, 0.17, W * 0.6, px - W * 0.3, h * 0.86, D / 2 + 0.36, { c: rame, rz: 1.57, mid: 1, p: 4, s: 10 });
  for (let i = 1; i < 4; i++) k.cyl(0.25, 0.25, 0.12, px, h * 0.22 * i, D * 0.28, { c: ferro, s: 10 });
  k.sph(0.24, px, h * 0.86, D * 0.32, { c: rame, s: 9 }).cyl(0.2, 0.2, 0.09, px + 0.2, h * 0.5, D * 0.28, { c: '#e8e0c8', rz: 1.57, mid: 1, s: 14, e: 0.15 });
  porta(k, r, X(n >> 1), D / 2 + 0.05, 1.9, Math.min(2.3, fh - 0.7), { c: ferro, p: 4, l: '#4a4244', arco: 1, vetro: win, luce: win, g: '#4a464c' });
  if (r() < 0.5) for (let i = 0; i < 5; i++) k.rock(0.2 + r() * 0.24, -W * 0.4 + r() * 1.4, 0.15, D / 2 + 0.8 + r() * 0.5, { c: r() < 0.2 ? '#ff6a20' : '#2a2628', e: r() < 0.2 ? 1 : 0, p: 0 });
}

// Solaria: marmo, colonne, terrazze con balaustre, cupole dorate, rampicanti
function marmo({ k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g }) {
  const oro = '#e0b040',
    bianco = '#fbf5e6';
  k.box(W + 1, 0.36, D + 1, 0, -0.1, 0, { c: '#d9ccb0', p: 8 }).box(W + 0.5, 0.36, D + 0.5, 0, 0.12, 0, { c: '#e8dcc4', p: 8 });
  k.box(W, h, D, 0, 0, 0, { c: muro, p: 0, ao: 0.16 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.box(0.62, h, 0.62, s * (W / 2 - 0.12), 0, z * (D / 2 - 0.12), { c: bianco, p: 8 }).box(0.86, 0.3, 0.86, s * (W / 2 - 0.12), h - 0.72, z * (D / 2 - 0.12), { c: oro });
  for (let f = 1; f < F; f++) k.box(W + 0.3, 0.2, D + 0.3, 0, f * fh, 0, { c: bianco, p: 8 });
  k.box(W + 0.5, 0.5, D + 0.5, 0, h - 0.42, 0, { c: bianco, p: 8 }).box(W + 0.9, 0.18, D + 0.9, 0, h + 0.06, 0, { c: bianco }).box(W + 0.96, 0.07, D + 0.96, 0, h + 0.22, 0, { c: oro });
  const o = { g, c: bianco, m: '#c9a050', lontana: ld };
  for (let f = 0; f < F; f++)
    for (let i = 0; i < n; i++) {
      if (!f && (ld || i === n >> 1)) continue;
      fin(k, r, X(i), f * fh + 0.85, D / 2 + 0.03, 0, 0.84, fh - 1.85, 'arco', { ...o, f: f ? 0.55 : 0 });
    }
  if (!ld) for (const s of [-1, 1]) for (let f = 1; f < F; f++) fin(k, r, (s * W) / 2 + s * 0.03, f * fh + 0.85, 0, (s * PI) / 2, 0.84, fh - 1.85, 'arco', o);
  const y = h + 0.28,
    t = r();
  if (t < 0.45) {
    k.cyl(W * 0.36, W * 0.38, 1.3, 0, y, 0, { c: bianco, s: 24, p: 0 }).cyl(W * 0.4, W * 0.4, 0.16, 0, y + 1.3, 0, { c: oro, s: 24 }).dome(W * 0.37, 0, y + 1.44, 0, { c: tetto, ky: 1.12, p: 4 });
    for (let i = 0; i < 8; i++) k.at(0, y + 0.22, 0, (i * TAU) / 8, () => k.box(0.42, 0.8, 0.1, 0, 0, W * 0.372, g()));
    for (let i = 0; i < 8; i++) k.at(0, y + 1.44, 0, (i * TAU) / 8, () => { for (let j = 0; j < 5; j++) { const a = (j + 0.5) * 0.3; k.box(0.1, W * 0.118, 0.08, 0, Math.sin(a) * W * 0.415 - W * 0.05, Math.cos(a) * W * 0.375, { c: oro, rx: -a }); } });
    k.cyl(0.32, 0.4, 0.7, 0, y + 1.3 + W * 0.42, 0, { c: bianco, s: 10 }).cyl(0, 0.13, 1.6, 0, y + 1.9 + W * 0.42, 0, { c: '#ffd76a', s: 6 }).sph(0.2, 0, y + 2.1 + W * 0.42, 0, { c: '#ffd76a', s: 10 });
  } else if (t < 0.75) {
    // terrazza giardino
    balaustra(k, W + 0.5, 0, y, D / 2 + 0.1, bianco);
    if (!ld) for (const s of [-1, 1]) balaustra(k, D, s * (W / 2 + 0.1), y, 0, bianco, PI / 2);
    for (let i = 0; i < 3; i++) k.cyl(0.42, 0.3, 0.6, (i - 1) * W * 0.32, y, D * 0.18, { c: '#c98a5a', s: 12 }).sph(0.7 + r() * 0.3, (i - 1) * W * 0.32, y + 1.25, D * 0.18, { c: r.pick(['#6f9440', '#7a9a48', '#e8a8bc']), p: 5, ky: 1.1, s: 9 });
    if (!ld) for (let i = 0; i < 3; i++) k.at((i - 1) * W * 0.3 + (r() - 0.5), y - 1.3 - r() * 0.6, D / 2 + 0.42, 0, () => k.fogliame(1.1, 1.5, 0.2, '#5a8a3e'));
    k.box(W * 0.5, 2, D * 0.42, 0, y, -D * 0.22, { c: muro, p: 0 }).roof(W * 0.58, 1, D * 0.5, 0, y + 2, -D * 0.22, { c: tetto });
  } else {
    k.roof(W + 1, W * 0.26, D + 1, 0, y, 0, { c: tetto }).roof(W + 0.7, W * 0.24, 0.3, 0, y, D / 2 + 0.44, { c: bianco, p: 8 });
    k.cyl(0.55, 0.55, 0.2, 0, y + W * 0.09, D / 2 + 0.56, { c: oro, rx: 1.57, mid: 1, s: 20 });
    for (let i = 0; i < 8; i++) k.at(0, y + W * 0.09, D / 2 + 0.62, 0, () => k.cyl(0, 0.09, 0.4, 0, 0.55, 0, { c: oro, s: 4 }), 0, (i * TAU) / 8);
    for (const s of [-1, 0, 1]) k.sph(0.2, s * (W / 2 + 0.2), y + (s ? 0.2 : W * 0.26 + 0.1), D / 2 + 0.4, { c: oro, s: 8 });
  }
  if (ld) return;
  porta(k, r, X(n >> 1), D / 2 + 0.05, 1.3, 2.05, { c: bianco, p: 8, l: '#8a5a34', arco: 1, vetro: win, luce: win, g: '#e8dcc4' });
  if (r() < 0.7) {
    const l = Math.min(W * 0.62, 5),
      x = X(n >> 1);
    for (const s of [-1, -0.36, 0.36, 1]) colonna(k, x + (s * l) / 2, 0.3, D / 2 + 1.25, fh - 0.55, 0.19, bianco, oro);
    k.box(l + 0.8, 0.34, 1.7, x, fh - 0.12, D / 2 + 0.75, { c: bianco, p: 8 });
    k.at(x, fh + 0.22, D / 2 + 0.75, 0, () => (r() < 0.5 ? k.roof(l + 1, 0.9, 1.8, 0, 0, 0, { c: bianco, p: 8 }) : balaustra(k, l + 0.7, 0, 0, 0.7, bianco)));
  } else for (const s of [-1, 1]) k.cyl(0.36, 0.26, 0.55, X(n >> 1) + s * 1.35, 0.2, D / 2 + 0.75, { c: '#c98a5a', s: 12 }).sph(0.36, X(n >> 1) + s * 1.35, 1.3, D / 2 + 0.75, { c: '#4f7a34', p: 5, ky: 1.9, s: 8 });
}

// Porto Corallo: intonaci di corallo, portici, balconi di legno, panni stesi
function corallo({ k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g, H }) {
  const legno = '#5a4030',
    bianco = '#f0e0c4',
    sc = r.pick(H.scuri),
    portico = !ld && r() < 0.45 && W > 5;
  k.box(W + 0.3, 0.7, D + 0.3, 0, -0.3, 0, { c: '#9a7a62', p: 1 }).box(W, h, D, 0, 0, 0, { c: muro, p: 0, ao: 0.22 });
  if (r() < 0.5) for (const s of [-1, 1]) for (let i = 0; i * 0.62 < h - 0.5; i++) k.box(i % 2 ? 0.62 : 0.42, 0.52, i % 2 ? 0.42 : 0.62, s * (W / 2 - (i % 2 ? 0.27 : 0.17)), i * 0.62, D / 2 - (i % 2 ? 0.17 : 0.27), { c: bianco, p: 8 });
  for (let f = 1; f < F; f++) k.box(W + 0.14, 0.14, D + 0.14, 0, f * fh, 0, { c: bianco });
  const o = { g, c: bianco, s: sc, lontana: ld };
  const balc = !ld && r() < 0.6 ? 1 + ((r() * (F - 1)) | 0) : -1;
  for (let f = 0; f < F; f++)
    for (let i = 0; i < n; i++) {
      if (!f && (ld || portico || i === n >> 1)) continue;
      fin(k, r, X(i), f * fh + (f === balc ? 0.12 : 0.85), D / 2 + 0.03, 0, 0.86, f === balc ? fh - 0.95 : fh - 1.65, r() < 0.4 ? 'arco' : 'ret', { ...o, f: f === balc ? 0 : 0.4 });
    }
  if (!ld) for (const s of [-1, 1]) for (let f = 1; f < F; f++) fin(k, r, (s * W) / 2 + s * 0.03, f * fh + 0.85, 0, (s * PI) / 2, 0.86, fh - 1.65, 'ret', o);
  k.box(W + 0.7, 0.18, D + 0.9, 0, h - 0.04, 0, { c: '#7a5a40', p: 2 });
  k.at(0, h + 0.12, 0, r() < 0.7 ? PI / 2 : 0, () => {
    const a = D + 1.4;
    k.roof(a, a * 0.3, W + 1, 0, 0, 0, { c: tetto });
  });
  camino(k, W * 0.28, h, -D * 0.1, D * 0.24 + 1, bianco);
  if (ld) return;
  if (balc > 0) {
    const y = balc * fh + 0.05;
    k.box(W * 0.94, 0.14, 1.2, 0, y - 0.1, D / 2 + 0.6, { c: legno, p: 2 }).box(W * 0.94, 0.09, 0.09, 0, y + 0.95, D / 2 + 1.14, { c: legno });
    for (let i = 0; i <= 12; i++) k.box(0.055, 0.95, 0.055, (i / 12 - 0.5) * W * 0.92, y, D / 2 + 1.14, { c: legno });
    for (const s of [-1, 0, 1]) k.box(0.12, fh - 0.2, 0.12, s * W * 0.45, y, D / 2 + 1.12, { c: legno }).box(0.1, 0.8, 0.1, s * W * 0.42, y - 0.72, D / 2 + 0.36, { c: legno, rx: 0.75 });
    k.box(W * 0.98, 0.09, 1.5, 0, y + fh - 0.25, D / 2 + 0.62, { c: tetto, p: 3, rx: 0.16 });
    // panni al sole
    k.box(W * 0.86, 0.02, 0.02, 0, y + 1.7, D / 2 + 1.16, { c: '#e8e0d0' });
    for (let i = 0; i < 5; i++) if (r() < 0.75) k.box(0.42 + r() * 0.3, 0.55 + r() * 0.4, 0.02, (i / 4 - 0.5) * W * 0.72, y + 1.0 - r() * 0.2, D / 2 + 1.16, { c: r.pick(['#f4ecdc', '#c94a3a', '#3a8a90', '#e8c060', '#8fb4c8']) });
  }
  if (portico) {
    k.box(W - 0.5, fh - 0.4, 0.1, 0, 0, D / 2 + 0.02, { c: '#4a302c' });
    for (let i = 0; i <= n; i++) k.box(0.46, fh, 0.6, (i / n - 0.5) * (W - 0.4), 0, D / 2 + 0.18, { c: bianco, p: 8 });
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (W - 0.4);
      k.tor(W / n / 2 - 0.16, 0.13, x, fh - 0.95, D / 2 + 0.36, { c: bianco, arc: PI, s: 12 }).box(W / n - 0.6, fh * 0.55, 0.06, x, 0, D / 2 + 0.09, g());
    }
  } else porta(k, r, X(n >> 1), D / 2 + 0.05, 1.15, 2.05, { c: bianco, l: r.pick(['#2f6a72', '#7a3a2a', '#c08a3a', '#3a5a8a']), arco: 1, vetro: win, luce: win, g: '#b8907a' });
  if (r() < 0.5) tenda(k, r, 2.2, X(0), fh - 0.1, D / 2 + 0.05, r.pick(['#c94a3a', '#2f7a80', '#d9a03c']));
  if (r() < 0.5) (botte(k, W / 2 - 0.4, 0, D / 2 + 0.7), botte(k, W / 2 + 0.45, 0, D / 2 + 0.55, '#5a4a3e'));
}

// Astropolis: pietra indaco, ottone, bifore accese, torrette d'osservazione
function cupola({ k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g }) {
  const ott = '#c9a050',
    chiaro = '#9aa4d0';
  k.box(W + 0.6, 0.8, D + 0.6, 0, -0.3, 0, { c: '#454c78', p: 1 }).box(W, h, D, 0, 0, 0, { c: muro, p: 1, ao: 0.2 });
  for (const s of [-1, 1]) k.box(0.7, h + 0.5, 0.7, s * (W / 2 - 0.05), 0, D / 2 - 0.05, { c: chiaro, p: 8 }).cyl(0, 0.42, 1.1, s * (W / 2 - 0.05), h + 0.5, D / 2 - 0.05, { c: ott, s: 8 });
  for (let f = 1; f <= F; f++) k.box(W + 0.24, f === F ? 0.34 : 0.14, D + 0.24, 0, f * fh - (f === F ? 0.2 : 0), 0, { c: f === F ? ott : chiaro, p: f === F ? 4 : 8 });
  const o = { g, c: chiaro, m: '#3a3a5a', lontana: ld };
  for (let f = 0; f < F; f++)
    for (let i = 0; i < n; i++) {
      if (!f && (ld || i === n >> 1)) continue;
      const x = X(i);
      if (ld) fin(k, r, x, f * fh + 0.8, D / 2 + 0.03, 0, 0.8, fh - 1.8, 'ogiva', o);
      else for (const s of [-1, 1]) fin(k, r, x + s * 0.36, f * fh + 0.8, D / 2 + 0.03, 0, 0.52, fh - 1.75, 'ogiva', o);
    }
  if (!ld) for (const s of [-1, 1]) for (let f = 1; f < F; f++) fin(k, r, (s * W) / 2 + s * 0.03, f * fh + 0.8, 0, (s * PI) / 2, 0.7, fh - 1.75, 'ogiva', o);
  if (r() < 0.6) {
    // osservatorio: tamburo, cupola con la fessura, cannocchiale
    const R = W * 0.4;
    k.cyl(R, R + 0.12, 1.5, 0, h + 0.1, 0, { c: muro, p: 1, s: 26 }).cyl(R + 0.14, R + 0.14, 0.22, 0, h + 1.5, 0, { c: ott, s: 26, p: 4 }).dome(R, 0, h + 1.7, 0, { c: tetto, p: 4 });
    for (let i = 0; i < 8; i++) k.at(0, h + 0.35, 0, ((i + 0.5) * TAU) / 8, () => k.box(0.4, 0.8, 0.1, 0, 0, R + 0.02, g()));
    for (let j = 0; j < 6; j++) { const a = (j + 0.5) * 0.24; k.box(0.55, R * 0.27, 0.12, 0, h + 1.7 + Math.sin(a) * R - R * 0.1, Math.cos(a) * R + 0.02, { c: win, e: 0.9, rx: -a }); }
    for (let i = 0; i < 10; i++) k.at(0, h + 1.7, 0, ((i + 0.5) * TAU) / 10, () => { for (let j = 0; j < 5; j++) { const a = (j + 0.5) * 0.3; k.box(0.07, R * 0.32, 0.07, 0, Math.sin(a) * R - R * 0.13, Math.cos(a) * R, { c: ott, rx: -a }); } });
    k.at(0, h + 1.7 + R * 0.72, R * 0.55, 0, () => k.cyl(0.2, 0.26, 1.9, 0, 0, 0, { c: ott, p: 4, rx: 0.75, s: 12 }).cyl(0.28, 0.28, 0.2, 0, 1.36, 1.27, { c: '#8a6430', rx: 0.75, s: 12 }));
    k.cyl(0.05, 0.1, 1.6, 0, h + 1.6 + R, 0, { c: ott, s: 6 }).tor(0.5, 0.04, 0, h + 3 + R, 0, { c: ott, s: 22, rx: 0.5 }).tor(0.36, 0.035, 0, h + 3 + R, 0, { c: ott, s: 20, ry: 1.2 }).sph(0.13, 0, h + 3 + R, 0, { c: '#9fd0ff', e: 1.6, s: 10 });
  } else {
    k.cyl(0, W * 0.72, W * 1.05, 0, h + 0.1, 0, { c: tetto, p: 3, s: 8, ry: PI / 8 }).cyl(0.04, 0.09, 1.4, 0, h + W * 1.02, 0, { c: ott, s: 6 }).rock(0.22, 0, h + W * 1.02 + 1.6, 0, { c: '#a0c0ff', e: 1.6, p: 0, ky: 1.6 });
    if (!ld) for (const s of [0, 1, 2, 3]) k.at(0, h + 0.1, 0, (s * PI) / 2, () => { k.box(0.9, 1.3, 0.8, 0, 0.5, W * 0.42, { c: muro, p: 1 }).roof(1.2, 0.9, 1.1, 0, 1.8, W * 0.42, { c: tetto }).box(0.45, 0.8, 0.1, 0, 0.8, W * 0.42 + 0.41, g()); });
  }
  if (ld) return;
  if (r() < 0.5) {
    // torretta d'angolo
    const s = r() < 0.5 ? 1 : -1,
      R = 1.1,
      x = s * (W / 2 + 0.2),
      z = -D * 0.1,
      ht = h * 1.25;
    k.cyl(R, R * 1.1, ht, x, -0.2, z, { c: muro, p: 1, s: 16 }).cyl(R * 1.18, R * 1.05, 0.4, x, ht - 0.2, z, { c: ott, p: 4, s: 16 }).cyl(0, R * 1.25, R * 3, x, ht + 0.2, z, { c: tetto, p: 3, s: 16 }).sph(0.14, x, ht + 0.3 + R * 3, z, { c: ott, s: 8 });
    for (let i = 0; i < 4; i++) k.at(x, ht * (0.3 + i * 0.17), z, i * 0.9, () => k.box(0.32, 0.9, 0.1, 0, 0, R * 1.03, g()));
  }
  porta(k, r, X(n >> 1), D / 2 + 0.05, 1.2, 2, { c: chiaro, p: 8, l: '#3a3560', ogiva: 1, vetro: win, luce: '#b8d0ff', g: '#565e8c' });
}

// Aethelia: pietra e assi, tetti ripidi incrociati, banderuole e stendardi
function baita({ k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g, H }) {
  const legno = r.pick(['#5a463a', '#4e3c34', '#64503f']),
    sc = r.pick(H.scuri);
  k.box(W + 0.6, fh + 0.3, D + 0.5, 0, -0.3, 0, { c: muro, p: 1, ao: 0.25 });
  for (const s of [-1, 1]) for (const z of [-0.36, 0.36]) k.box(0.8, fh * 1.1, 0.9, s * (W / 2 + 0.42), -0.3, z * D, { c: '#666f78', p: 1, rz: s * 0.13 });
  k.box(W + 0.2, h - fh, D + 0.2, 0, fh, 0, { c: legno, p: 2 });
  for (let f = 1; f <= F; f++) k.box(W + 0.55, 0.24, D + 0.5, 0, f * fh - 0.1, 0, { c: '#3a2e28', p: 2 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.box(0.32, h - fh, 0.32, s * (W / 2 + 0.08), fh, z * (D / 2 + 0.08), { c: '#3a2e28', p: 2 });
  const o = { g, c: '#d0c4b0', s: sc, f: 0.25, lontana: ld };
  for (let f = 0; f < F; f++) for (let i = 0; i < n; i++) if (f || (!ld && i !== n >> 1)) fin(k, r, X(i), f * fh + 0.85, D / 2 + (f ? 0.12 : 0.27), 0, 0.72, fh - 1.75, 'ret', f ? o : { ...o, s: 0, f: 0 });
  if (!ld) for (const s of [-1, 1]) for (let f = 1; f < F; f++) fin(k, r, s * (W / 2 + 0.12), f * fh + 0.85, 0, (s * PI) / 2, 0.72, fh - 1.75, 'ret', o);
  const a = W + 0.2,
    ht = a * (0.82 + r() * 0.12);
  k.roof(a, ht - 0.3, D + 0.2, 0, h, 0, { c: legno, p: 2 }).roof(a + 1.6, ht + 0.25, D + 1.4, 0, h - 0.4, 0, { c: tetto });
  const an = Math.atan2((a + 1.6) / 2, ht + 0.25),
    l = Math.hypot((a + 1.6) / 2, ht + 0.25) + 0.9;
  for (const z of ld ? [1] : [1, -1]) {
    for (const s of [-1, 1]) k.box(0.24, l, 0.14, (s * (a + 1.6)) / 4 - s * 0.2, h - 0.4 + (ht + 0.25) / 2 - l / 2 + 0.3, z * (D / 2 + 0.76), { c: '#d8ccb8', p: 2, rz: s * an });
    k.box(a * 0.5, 0.18, 0.16, 0, h + ht * 0.42, z * (D / 2 + 0.2), { c: '#3a2e28', p: 2 });
  }
  fin(k, r, 0, h + 0.5, D / 2 + 0.13, 0, 0.8, ht * 0.26, 'arco', { ...o, s: 0, f: 0 });
  k.cyl(0.04, 0.06, 1.5, 0, h + ht - 0.3, 0, { c: '#2b2628', s: 5 }).box(0.9, 0.4, 0.04, 0.2, h + ht + 0.7, 0, { c: '#4f86b0', ry: r() * 6 }).sph(0.1, 0, h + ht + 1.2, 0, { c: '#c9d2dc', s: 7 });
  camino(k, -W * 0.26, h + ht * 0.3, -D * 0.2, ht * 0.5 + 0.9, '#7a828a');
  if (ld) return;
  porta(k, r, X(n >> 1), D / 2 + 0.27, 1.2, 2, { c: '#3a2e28', p: 2, l: r.pick(['#3f5f7a', '#6a4430', '#5a5a48']), luce: win, g: '#7a828a' });
  if (r() < 0.55) {
    const x = W * 0.3 * (r() < 0.5 ? 1 : -1);
    k.box(1.1, 0.07, 0.07, x, h - 0.3, D / 2 + 0.85, { c: '#2b2628' }).box(0.95, 2.6, 0.04, x, h - 2.9, D / 2 + 0.85, { c: r.pick(['#4f86b0', '#d8e0e8', '#8a3a3a']) }).box(0.95, 0.16, 0.06, x, h - 2.5, D / 2 + 0.85, { c: '#e8d8a0' }).rock(0.22, x, h - 1.4, D / 2 + 0.88, { c: '#e8d8a0', p: 0, kz: 0.3 });
  }
  if (r() < 0.6) for (let i = 0; i < 7; i++) k.cyl(0.16, 0.16, 0.9, -W / 2 - 0.2 + (i % 4) * 0.33 + (i > 3 ? 0.16 : 0), 0.16 + (i > 3 ? 0.28 : 0), D / 2 + 0.8, { c: '#8a6a4a', rx: 1.57, mid: 1, p: 2, s: 9 });
}

// Chronos: guglie, contrafforti, trifore, quadranti
function gotica({ w, k, W, D, h, r, win, muro, tetto, F, fh, n, X, ld, g }) {
  const ch = '#6a6678',
    br = '#b8863a';
  k.box(W + 0.6, 0.9, D + 0.6, 0, -0.3, 0, { c: '#33313f', p: 1 }).box(W, h, D, 0, 0, 0, { c: muro, p: 1, ao: 0.22 });
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * W,
      e = i === 0 || i === n;
    k.box(0.5, h * 0.55, 0.85, x, 0, D / 2 + 0.25, { c: ch, p: 1 }).box(0.42, h * (e ? 0.55 : 0.4), 0.55, x, h * 0.55, D / 2 + 0.12, { c: ch, p: 1 }).box(0.5, 0.5, 0.7, x, h * 0.55 - 0.2, D / 2 + 0.25, { c: ch, rx: 0.5 });
    if (e) k.box(0.5, 0.7, 0.5, x, h * 1.1, D / 2 + 0.12, { c: ch, p: 1 }).cyl(0, 0.4, 2.2, x, h * 1.1 + 0.7, D / 2 + 0.12, { c: tetto, p: 4, s: 4, ry: 0.785 }).sph(0.11, x, h * 1.1 + 2.95, D / 2 + 0.12, { c: br, s: 7 });
  }
  for (let f = 1; f <= F; f++) k.box(W + 0.24, 0.18, D + 0.24, 0, f * fh - 0.06, 0, { c: ch, p: 1 });
  const o = { g, c: ch, m: '#1a1820', lontana: ld };
  for (let f = 0; f < F; f++)
    for (let i = 0; i < n; i++) {
      if (!f && (ld || i === n >> 1)) continue;
      fin(k, r, X(i), f * fh + 0.75, D / 2 + 0.03, 0, Math.min(1, (W / n) * 0.42), fh - 1.75, 'ogiva', o);
    }
  if (!ld) for (const s of [-1, 1]) for (let f = 1; f < F; f++) fin(k, r, (s * W) / 2 + s * 0.03, f * fh + 0.75, 0, (s * PI) / 2, 0.8, fh - 1.75, 'ogiva', o);
  const ht = W * (0.95 + r() * 0.2);
  k.roof(W, ht - 0.2, D, 0, h, 0, { c: muro, p: 1 }).roof(W + 0.7, ht + 0.3, D - 0.4, 0, h - 0.2, -0.1, { c: tetto });
  for (const s of [-1, 1]) {
    const an = Math.atan2(W / 2, ht),
      l = Math.hypot(W / 2, ht);
    k.box(0.26, l, 0.5, (s * W) / 4, h + ht / 2 - l / 2, D / 2 + 0.05, { c: ch, p: 1, rz: s * an });
    if (!ld) for (let i = 1; i < 5; i++) k.cyl(0, 0.12, 0.36, (s * W * (5 - i)) / 10 + s * 0.16, h + (ht * i) / 5, D / 2 + 0.08, { c: ch, s: 4, rz: -s * an });
  }
  k.cyl(0, 0.2, 1.4, 0, h + ht - 0.1, D / 2 + 0.05, { c: br, s: 6 });
  if (!ld && r() < 0.45) w.clock(k, 0, h + ht * 0.3, D / 2 + 0.12, W * 0.15);
  else {
    const R = W * 0.13;
    k.cyl(R, R, 0.14, 0, h + ht * 0.3, D / 2 + 0.04, { c: win, e: 1.1, rx: 1.57, mid: 1, s: 20 }).tor(R + 0.06, 0.1, 0, h + ht * 0.3, D / 2 + 0.1, { c: ch, s: 22 });
    for (let i = 0; i < 4; i++) k.box(0.07, R * 2, 0.2, 0, h + ht * 0.3, D / 2 + 0.05, { c: ch, mid: 1, rz: (i * PI) / 4 });
  }
  for (const s of [-1, 1]) if (r() < 0.6) camino(k, s * W * 0.32, h + 0.6, -D * 0.25, ht * 0.5, '#45414f');
  if (ld) return;
  porta(k, r, X(n >> 1), D / 2 + 0.05, 1.25, 2.1, { c: ch, p: 1, l: '#2f2630', ogiva: 1, vetro: win, luce: win, g: '#4a4658' });
  for (const s of [-1, 1]) k.cyl(0.03, 0.03, 0.9, X(n >> 1) + s * 1.5, 0, D / 2 + 1.2, { c: '#26242a', s: 5 });
}

/* ---------- Dati delle case ---------- */
export const HOUSES = {
  conflusso: { stile: 'graticcio', wall: ['#e0cba4', '#d6b98c', '#e8dcc0', '#cfa88a', '#d8c49a', '#c9b7a0'], roof: ['#a04a38', '#8a3f34', '#6a4a5a', '#4a6068', '#a86a3c'], scuri: ['#3f5a68', '#7a3a30', '#4a5a3a', '#5a4a3a'], tall: 1.12, win2: '#ff9a4a' },
  vulcan: { stile: 'officina', wall: ['#8a6a60', '#7a5e56', '#94786c', '#75605e'], roof: ['#4a4a52', '#5a463e'], tall: 1.3, win2: '#ff6a24', buio: '#241c1e' },
  celestus: { stile: 'marmo', wall: ['#f4ecda', '#efe2c8', '#f8f2e6', '#ecd9bc'], roof: ['#d9a83c', '#c7923a', '#c07a48'], tall: 1.18, buio: '#7a90a8' },
  oceanus: { stile: 'corallo', wall: ['#e09a78', '#d98468', '#ecc09a', '#c97a62', '#e8d0a8', '#d8a48c'], roof: ['#a8523a', '#94483a', '#b8683c'], scuri: ['#2f7a80', '#3a5a8a', '#7a4a34', '#4a7a5a'], tall: 1.05, win2: '#ff9a50' },
  ailos: { stile: 'cupola', wall: ['#7480b4', '#6a76aa', '#8490c0', '#7a78b0'], roof: ['#34457f', '#3c4d8a', '#5a4a8a', '#2f5a80'], tall: 1.22, win2: '#8fd0ff', buio: '#26284a' },
  velitos: { stile: 'baita', wall: ['#98a0a8', '#868f99', '#a4a8a8'], roof: ['#4a6078', '#566878', '#3f4a58', '#5a5260'], scuri: ['#3f6a8a', '#8a3f3a', '#e0d8c8'], tall: 1.12 },
  aeternus: { stile: 'gotica', wall: ['#565264', '#4e4a5c', '#605a68'], roof: ['#35313f', '#3e3848', '#2f3440'], tall: 1.3, win2: '#ffc870' },
};

/* ---------- Alberi ---------- */
const latif = (a, b, t = '#6a4a34') => (k, r) => {
  k.cyl(0.16, 0.32, 2.5, 0, 0, 0, { c: t, s: 8 });
  for (let i = 0; i < 3; i++) k.cyl(0.05, 0.12, 1.5, Math.sin(i * 2.1) * 0.35, 1.9, Math.cos(i * 2.1) * 0.35, { c: t, s: 5, rx: Math.cos(i * 2.1) * 0.6, rz: -Math.sin(i * 2.1) * 0.6 });
  for (let i = 0; i < 5; i++) k.sph(1.1 + r() * 0.5, (r() - 0.5) * 1.9, 2.8 + r() * 1.6, (r() - 0.5) * 1.9, { c: i % 2 ? a : b, p: 5, ky: 0.8, s: 9 });
};
const pino = (a, b) => (k, r) => {
  k.cyl(0.12, 0.24, 1.6, 0, 0, 0, { c: '#4a3426', s: 7 });
  for (let i = 0; i < 4; i++) k.palco(1.7 - i * 0.35, 1.7, 1.1 + i * 1.05, i % 2 ? a : b);
};
const cipresso = c => k => k.cyl(0.1, 0.16, 0.8, 0, 0, 0, { c: '#5a4030', s: 6 }).sph(0.85, 0, 3.4, 0, { c, p: 5, ky: 3.4, s: 9 });
const secco = (c, br) => (k, r) => {
  const ramo = (P, R, l, a, b, n) => {
    const Q = [P[0] + Math.sin(a) * Math.sin(b) * l, P[1] + Math.cos(b) * l, P[2] + Math.cos(a) * Math.sin(b) * l];
    k.at(P[0], P[1], P[2], a, () => k.cyl(R * 0.62, R, l * 1.05, 0, 0, 0, { c: br && n < 1 ? br : c, e: br && n < 1 ? 0.8 : 0, s: 6 }), b);
    if (n > 0) for (let i = 0, m = 2 + (r() > 0.5); i < m; i++) ramo(Q, R * 0.62, l * (0.62 + r() * 0.2), a + (i * TAU) / m + r(), Math.min(1.35, b * 0.5 + 0.35 + r() * 0.5), n - 1);
  };
  ramo([0, 0, 0], 0.26, 1.7 + r() * 0.7, r() * 6, 0.12, 2);
};
// palma: tronco ad anelli e foglie pennate che ricadono
const palma = (k, r) => {
  let x = 0,
    y = 0;
  const p = 0.05 + r() * 0.1,
    n = 7;
  for (let i = 0; i < n; i++) {
    k.cyl(0.15 - i * 0.008, 0.19 - i * 0.008, 0.78, x, y, 0, { c: i % 2 ? '#8a6a4a' : '#7a5a40', s: 9, rz: -p * i });
    x += Math.sin(p * i) * 0.74;
    y += Math.cos(p * i) * 0.74;
  }
  for (let i = 0; i < 4; i++) k.sph(0.13, x + Math.sin(i * 1.6) * 0.2, y - 0.1, Math.cos(i * 1.6) * 0.2, { c: '#6a4a2a', s: 8 });
  const m = 10,
    v = new THREE.Vector3();
  for (let i = 0; i < m; i++) {
    const a = (i * TAU) / m + r() * 0.3,
      su = i % 2 ? 0.55 : 0.15,
      c = i % 2 ? '#6a9450' : '#547f48';
    let R = 0,
      h = 0,
      b = su;
    for (let j = 0; j < 6; j++) {
      const l = 0.46,
        g = 0.5 * (1 - j / 7.5);
      for (const s of [-1, 1]) {
        const d = v.set(Math.sin(a), 0, Math.cos(a)),
          Y = new THREE.Vector3(d.z * s, -0.45, -d.x * s).addScaledVector(d, 0.7).normalize();
        k.ritaglio(12, (r() * 4) | 0, new THREE.Color(c).multiplyScalar(0.85 + r() * 0.3), new THREE.Vector3(d.x * 0.3, 0, d.z * 0.3), Y.multiplyScalar(g * 2.1), new THREE.Vector3(d.x * 0.3, 1, d.z * 0.3).normalize(), new THREE.Vector3(x + d.x * R, y + h, d.z * R), 0.02);
      }
      k.at(x + Math.sin(a) * R, y + h, Math.cos(a) * R, a, () => k.box(0.05, 0.04, l, 0, 0, l / 2, { c: '#7a8a4a' }), -b);
      R += Math.cos(b) * l;
      h += Math.sin(b) * l;
      b -= 0.34;
    }
  }
};
const corallo_ = (k, r) => {
  const c = r.pick(['#e0705a', '#d9935a', '#c95a6a', '#e8a88a']);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + r(),
      h = 0.9 + r() * 1.3;
    k.at(Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25, a, () => k.cyl(0.07, 0.13, h, 0, 0, 0, { c, s: 7 }).sph(0.1, 0, h, 0, { c, s: 7 }).at(0, h * 0.55, 0, r() * 6, () => k.cyl(0.05, 0.08, h * 0.5, 0, 0, 0, { c, s: 6 }).sph(0.075, 0, h * 0.5, 0, { c, s: 6 }), 0.8), 0.35 + r() * 0.3);
  }
};
const cristalli = (A, e) => (k, r) => {
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + r(),
      h = i ? 0.9 + r() * 1.8 : 2.6 + r(),
      R = i ? 0.17 + r() * 0.12 : 0.34,
      c = r.pick(A);
    k.at(i ? Math.sin(a) * 0.45 : 0, -0.1, i ? Math.cos(a) * 0.45 : 0, a, () => k.cyl(R, R * 0.7, h * 0.78, 0, 0, 0, { c, s: 6, e }).cyl(0, R, h * 0.24, 0, h * 0.78, 0, { c, s: 6, e: e * 1.4 }), i ? 0.3 + r() * 0.35 : 0.05);
  }
};
const cespo = (a, b) => (k, r) => {
  for (let i = 0; i < 4; i++) k.sph(0.5 + r() * 0.3, (r() - 0.5) * 1.5, 0.35, (r() - 0.5) * 1.5, { c: r() < 0.5 ? a : b, p: 5, ky: 0.8, s: 8 });
};
const mix = (...l) => (k, r, R = 1) => r.pick(l)(k, r, R);
export const TREES = {
  conflusso: mix(latif('#a87a3c', '#c08a40'), latif('#7a8a40', '#96904a'), latif('#b0583a', '#c87040')),
  vulcan: mix(secco('#2a2224', '#ff6a24'), secco('#231c1c'), secco('#2e2624'), cespo('#6a3a30', '#4a3a38')),
  celestus: mix(cipresso('#4f7a34'), latif('#7d9a3e', '#96ab48', '#7a5638'), latif('#9ab04a', '#c0b050', '#8a6a48'), latif('#f0b8c4', '#f8d4d0', '#6a5048'), cespo('#7a9a40', '#d8a0b0')),
  oceanus: mix(palma, palma, palma, corallo_, cespo('#8a8a44', '#b89a4a')),
  ailos: mix(pino('#4a6e9a', '#3c5a88'), latif('#7a78c8', '#9a88dc', '#4a4468'), cristalli(['#7fb2ff', '#a884ff', '#8fe0ff'], 0.5), latif('#5a88b8', '#78a8d0', '#4a4a68')),
  velitos: mix(pino('#5a7a6e', '#4a6862'), pino('#6a8478', '#55706a'), pino('#5a7a6e', '#4a6862'), cespo('#8a9a78', '#a8a890')),
  aeternus: mix(pino('#3a4c46', '#2f3e3a'), secco('#3a3438'), latif('#7a5a78', '#94708a', '#3a3034'), secco('#322c30')),
  cripta: cristalli(['#8a4aff', '#b06aff', '#5ab8d8'], 0.75),
};

/* ---------- Arredi delle piazze ---------- */
const panca = (k, c = '#6a4a34', f = '#2b2628') => {
  for (let i = 0; i < 3; i++) k.box(1.8, 0.06, 0.13, 0, 0.44, -0.14 + i * 0.16, { c, p: 2 });
  for (let i = 0; i < 2; i++) k.box(1.8, 0.13, 0.05, 0, 0.62 + i * 0.2, -0.26 - i * 0.04, { c, p: 2, rx: -0.15 });
  for (const s of [-1, 1]) k.box(0.07, 0.46, 0.46, s * 0.76, 0, 0.02, { c: f }).box(0.07, 0.55, 0.06, s * 0.76, 0.44, -0.25, { c: f, rx: -0.15 });
};
const vaso = (k, r, c, v) => k.giro([[0.3, 0], [0.42, 0.12], [0.5, 0.4], [0.44, 0.62], [0.56, 0.7], [0.54, 0.78], [0.44, 0.76], [0.42, 0.6]], 0, 0, 0, { c, s: 16, p: 8 }).sph(0.62, 0, 1.15, 0, { c: v, p: 5, s: 9 });
export const mucchio = (k, r) => (r() < 0.5 ? casse(k, r) : [[0, 0, 0], [0.95, 0, 0.1], [0.45, 0, 0.85], [0.45, 0.97, 0.3]].forEach(p => botte(k, ...p)));
const casse = (k, r) => {
  k.box(1, 0.9, 1, 0, 0, 0, { c: '#8a6a48', p: 2 }).box(0.8, 0.7, 0.8, 0.15, 0.9, 0.05, { c: '#7a5a3c', p: 2, ry: 0.4 });
  for (const s of [-1, 1]) k.box(0.1, 0.92, 1.04, s * 0.46, 0, 0, { c: '#5a4230' });
  botte(k, 1.05, 0, 0.2);
};
const stendardo = (k, c, c2, st) => k.cyl(0.3, 0.42, 0.35, 0, 0, 0, { c: '#5a5450', p: 1, s: 8 }).cyl(0.05, 0.08, 5.6, 0, 0.2, 0, { c: '#4a3a2c', s: 7 }).box(1.7, 0.09, 0.09, 0, 5.2, 0.12, { c: '#4a3a2c' }).box(1.35, 3.1, 0.05, 0, 2.05, 0.14, { c }).box(1.35, 0.14, 0.07, 0, 4.7, 0.14, { c: c2 }).box(1.35, 0.14, 0.07, 0, 2.4, 0.14, { c: c2 }).rock(0.36, 0, 3.6, 0.17, { c: c2, p: 0, kz: 0.2, e: st ? 0.4 : 0 }).tor(0.52, 0.05, 0, 3.6, 0.18, { c: c2, s: 20 }).sph(0.13, 0, 5.85, 0, { c: c2, s: 9 });
const aiuola = (k, r, a, fi, v) => {
  k.box(a, 0.34, 1.2, 0, 0, 0, { c: '#8a8078', p: 1 }).box(a - 0.24, 0.36, 0.96, 0, 0, 0, { c: '#4a3a2c' }).fogliame(a - 0.3, 0.34, 0.9, v, 0.22);
  for (let i = 0; i < a * 7; i++) k.fiore((r() - 0.5) * (a - 0.4), 0.55 + r() * 0.22, (r() - 0.5) * 0.8, 0.1 + r() * 0.06, r.pick(fi));
};
const carretto = (k, r) => {
  k.box(1.3, 0.1, 2, 0, 0.62, 0, { c: '#7a5638', p: 2 });
  for (const s of [-1, 1]) k.box(0.07, 0.4, 2, s * 0.62, 0.7, 0, { c: '#7a5638', p: 2 }).box(0.06, 0.06, 1.3, s * 0.5, 0.56, 1.5, { c: '#5a4030', rx: 0.25 }).tor(0.48, 0.055, s * 0.74, 0.48, -0.2, { c: '#4a3222', ry: 1.57, s: 18 });
  for (let i = 0; i < 9; i++) k.sph(0.2 + r() * 0.08, (r() - 0.5) * 0.9, 0.82 + r() * 0.2, (r() - 0.5) * 1.6, { c: r.pick(['#d9803a', '#c0392b', '#7a9a3c', '#d9b45a']), s: 8 });
};
const incudine = k => k.cyl(0.36, 0.4, 0.6, 0, 0, 0, { c: '#4a3222', p: 2, s: 10 }).box(0.8, 0.14, 0.3, 0, 0.86, 0, { c: '#4a4a52', p: 4 }).box(0.3, 0.2, 0.22, 0, 0.66, 0, { c: '#3a3a42', p: 4 }).cyl(0, 0.13, 0.45, 0.62, 0.93, 0, { c: '#4a4a52', rz: -1.57, mid: 1, s: 8 });
const lingotti = (k, r) => { for (let i = 0; i < 9; i++) k.box(0.62, 0.15, 0.24, ((i % 3) - 1) * 0.3 * (i % 2 ? 0 : 1), 0.02 + ((i / 3) | 0) * 0.16, ((i % 3) - 1) * 0.3, { c: i > 6 ? '#ff8a3a' : '#7a7a84', e: i > 6 ? 1.1 : 0, p: 4 }); };
const rete = (k, r) => { k.box(0.1, 2, 0.1, -1.2, 0, 0, { c: '#5a4230' }).box(0.1, 2, 0.1, 1.2, 0, 0, { c: '#5a4230' }).box(2.6, 0.08, 0.08, 0, 1.9, 0, { c: '#5a4230' }); for (let i = 0; i < 9; i++) k.box(0.02, 1.5, 0.02, -1 + i * 0.25, 0.42, 0, { c: '#c8b890', rz: 0.12 }).box(0.02, 1.5, 0.02, -1 + i * 0.25, 0.42, 0.01, { c: '#c8b890', rz: -0.12 }); for (let i = 0; i < 5; i++) k.sph(0.1, -1 + i * 0.5, 0.4, 0, { c: '#d9803a', s: 7 }); };
const globo = k => k.cyl(0.3, 0.42, 0.2, 0, 0, 0, { c: '#454c78', p: 1, s: 8 }).cyl(0.06, 0.1, 0.9, 0, 0.2, 0, { c: '#c9a050', s: 8 }).sph(0.42, 0, 1.55, 0, { c: '#3a5aa8', s: 18, e: 0.25 }).tor(0.54, 0.035, 0, 1.55, 0, { c: '#c9a050', s: 26, rx: 0.4 }).tor(0.54, 0.035, 0, 1.55, 0, { c: '#c9a050', s: 26, ry: 1.2 });
const leggio = k => k.box(0.6, 0.12, 0.6, 0, 0, 0, { c: '#454c78', p: 1 }).cyl(0.07, 0.11, 0.9, 0, 0.1, 0, { c: '#c9a050', s: 8 }).box(0.8, 0.06, 0.6, 0, 1, 0, { c: '#5a3a28', p: 2, rx: 0.4 }).box(0.34, 0.05, 0.46, -0.18, 1.06, 0, { c: '#f4e6c0', rx: 0.4 }).box(0.34, 0.05, 0.46, 0.18, 1.06, 0, { c: '#f4e6c0', rx: 0.4 });
const girandola = (k, r) => { k.cyl(0.05, 0.09, 3, 0, 0, 0, { c: '#5a463a', s: 6 }); for (let i = 0; i < 6; i++) k.at(0, 2.8, 0.12, 0, () => k.box(0.26, 0.95, 0.03, 0.1, 0.1, 0, { c: i % 2 ? '#4f86b0' : '#e0e6ec', ry: 0.4 }), 0, (i * TAU) / 6); k.sph(0.12, 0, 2.8, 0.14, { c: '#c9a050', s: 8 }); };
const pendola = (k, r) => { k.box(0.9, 0.25, 0.6, 0, 0, 0, { c: '#33313f', p: 1 }).box(0.7, 2.3, 0.46, 0, 0.2, 0, { c: '#4a3428', p: 2 }).box(0.42, 1.1, 0.5, 0, 0.55, 0, { c: '#ffc870', e: 0.5 }).cyl(0.13, 0.13, 0.54, 0, 0.8, 0, { c: '#d9b45a', rx: 1.57, mid: 1, s: 14 }).box(0.04, 0.8, 0.54, 0, 0.85, 0, { c: '#d9b45a' }).cyl(0.29, 0.29, 0.52, 0, 2.05, 0, { c: '#fff0cc', e: 0.5, rx: 1.57, mid: 1, s: 20 }).box(0.03, 0.22, 0.56, 0, 2.05, 0, { c: '#1a1420' }).roof(0.95, 0.5, 0.62, 0, 2.5, 0, { c: '#35313f' }); };
export const ARREDI = {
  conflusso: [(k, r) => panca(k), casse, (k, r) => aiuola(k, r, 2.6, ['#e0463a', '#f0a0b8', '#ffe070'], '#5a8a42'), carretto, (k, r) => vaso(k, r, '#b8764a', '#7a8a40'), (k, r) => stendardo(k, '#7a2f3a', '#e6c15a'), (k, r) => botte(k, 0, 0, 0)],
  vulcan: [incudine, lingotti, casse, (k, r) => stendardo(k, '#5a1e1a', '#e08a3a', 1), (k, r) => panca(k, '#4a4a52'), (k, r) => { for (let i = 0; i < 7; i++) k.rock(0.3 + r() * 0.25, (r() - 0.5) * 1.3, 0.15, (r() - 0.5) * 1.1, { c: '#2a2628' }); }],
  celestus: [(k, r) => aiuola(k, r, 3, ['#ffffff', '#ffe070', '#f0a0b8'], '#6a9a48'), (k, r) => panca(k, '#e8dcc4', '#d9b45a'), (k, r) => vaso(k, r, '#f4ecda', '#6f9440'), (k, r) => stendardo(k, '#f4ecda', '#d9a83c', 1), (k, r) => (colonna(k, 0, 0, 0, 1.5, 0.28, '#fbf5e6', '#e0b040'), k.sph(0.36, 0, 2.1, 0, { c: '#ffe09a', e: 1.4, s: 14 }))],
  oceanus: [casse, rete, (k, r) => vaso(k, r, '#c97a5a', '#8a8a44'), (k, r) => panca(k, '#8a6a4a'), (k, r) => stendardo(k, '#1f5a66', '#8fd0c0'), carretto, (k, r) => { for (let i = 0; i < 5; i++) k.tor(0.42 - i * 0.03, 0.06, 0, 0.06 + i * 0.1, 0, { c: '#c8a870', rx: 1.57, s: 18 }); }],
  ailos: [globo, leggio, (k, r) => panca(k, '#5a5a8a', '#c9a050'), (k, r) => vaso(k, r, '#6a76aa', '#8a78c8'), (k, r) => stendardo(k, '#26347a', '#b8c4e0', 1), (k, r) => aiuola(k, r, 2.4, ['#c9a0ff', '#9ff0ff', '#ffffff'], '#4a7a9a')],
  velitos: [girandola, (k, r) => panca(k, '#6a5a4a'), casse, (k, r) => stendardo(k, '#3f6a8a', '#e0e6ec'), (k, r) => vaso(k, r, '#868f99', '#6a8478'), (k, r) => botte(k, 0, 0, 0)],
  aeternus: [pendola, (k, r) => panca(k, '#4a3a3e'), leggio, (k, r) => stendardo(k, '#2a2030', '#b8863a'), (k, r) => vaso(k, r, '#565264', '#5a5a6a')],
};

/* ---------- Fontana monumentale: vasca, fusto a balaustro, piatto, getti ---------- */
export function fontana(w, k, x, z, s, c, c2, a1, a2) {
  const y = w.height(x, z),
    L = P => P.map(p => [p[0] * s, p[1] * s]);
  k.at(x, y, z, 0, () => {
    k.cyl(5 * s, 5.05 * s, 0.16, 0, 0, 0, { c: c2, s: 32, p: 1 });
    k.giro(L([[4.5, 0.14], [4.5, 0.3], [4.2, 0.3], [4.12, 0.42], [4.2, 0.62], [4.3, 0.74], [4.42, 0.8], [4.42, 0.96], [4.36, 1], [3.86, 1], [3.8, 0.94], [3.8, 0.5]]), 0, 0, 0, { c, s: 32, p: 8 });
    for (let i = 0; i < 6; i++) k.at(Math.sin((i * TAU) / 6) * 4.18 * s, 0.3 * s, Math.cos((i * TAU) / 6) * 4.18 * s, (i * TAU) / 6, () => k.box(0.62 * s, 0.7 * s, 0.4 * s, 0, 0, 0.06 * s, { c: c2, p: 8 }).cyl(0.2 * s, 0.2 * s, 0.1, 0, 0.36 * s, 0.28 * s, { c: w.coloriSei?.[i] || c, rx: 1.57, mid: 1, s: 14 }));
    k.giro(L([[1.15, 0.4], [1.15, 0.86], [0.95, 0.94], [0.62, 1.02], [0.5, 1.16], [0.58, 1.34], [0.66, 1.52], [0.56, 1.76], [0.36, 2.02], [0.34, 2.16], [0.52, 2.24], [0.46, 2.34]]), 0, 0, 0, { c, s: 20, p: 8 });
    k.giro(L([[0.4, 2.3], [0.9, 2.36], [1.42, 2.5], [1.76, 2.7], [1.84, 2.82], [1.9, 2.86], [1.88, 2.94], [1.74, 2.96], [1.66, 2.88], [1.4, 2.8]]), 0, 0, 0, { c, s: 28, p: 8 });
    k.giro(L([[0.3, 2.78], [0.24, 2.98], [0.16, 3.12], [0.2, 3.24], [0.32, 3.36]]), 0, 0, 0, { c, s: 16, p: 8 });
  });
  const mat = vela =>
    new THREE.ShaderMaterial({
      transparent: !!vela,
      depthWrite: !vela,
      side: THREE.DoubleSide,
      uniforms: { t: U.time, a: { value: new THREE.Color(a1) }, b: { value: new THREE.Color(a2) } },
      vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 w;uniform float t;uniform vec3 a,b;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){${vela ? 'float c=u.x*44.;float s=n(vec2(c,u.y*3.+t*3.2))*.6+n(vec2(c*2.3,u.y*7.+t*5.))*.4;float q=smoothstep(.38,.72,s);gl_FragColor=vec4(mix(b,vec3(1.),.55+.3*s),q*.62*smoothstep(0.,.1,u.y));' : 'vec2 p=w.xz;float r=length(u-.5)*2.;float s=n(p*3.+t*.7)*.5+n(p*5.3-t*.9)*.5;float an=sin(r*26.-t*5.)*.5+.5;gl_FragColor=vec4(mix(a,b,smoothstep(.3,.8,s))+pow(s,6.)*1.6+an*an*.07*(1.-r)+smoothstep(.93,1.,r)*.2,1.);'}}`,
    });
  const metti = (g, h, vela) => {
    const m = new THREE.Mesh(g, mat(vela));
    m.position.set(x, y + h, z);
    m.renderOrder = vela ? 2 : 0;
    w.g.add(m);
  };
  metti(new THREE.CircleGeometry(3.84 * s, 40).rotateX(-PI / 2), 0.88 * s);
  metti(new THREE.CircleGeometry(1.72 * s, 30).rotateX(-PI / 2), 2.9 * s);
  metti(new THREE.CylinderGeometry(1.86 * s, 2.35 * s, 1.95 * s, 40, 1, true), 1.86 * s, 1);
  w.prop(x, z, 4.8 * s);
  w.fonti.push([x, y + 3.5 * s, z, a2]);
}

/* ---------- Fumo dei camini: colonne che salgono, si allargano e si piegano al vento ---------- */
export function fumate(L, c, op) {
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.PlaneGeometry(1, 1, 1, 8);
  b.translate(0, 0.5, 0);
  g.setIndex(b.index);
  g.setAttribute('position', b.attributes.position);
  g.setAttribute('uv', b.attributes.uv);
  g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 4));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: U.time, wi: U.wind, c: { value: new THREE.Color(c) }, o: { value: op } },
      vertexShader: `attribute vec4 inst;varying vec2 u;varying float sd;uniform float t,wi;\n#include <fog_pars_vertex>
      void main(){u=uv;sd=fract(inst.x*.37+inst.z*.71);vec3 c=inst.xyz;float h=uv.y*9.*inst.w;vec3 vd=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z));vec3 r=vec3(vd.z,0.,-vd.x);
      vec3 p=c+vec3(0.,h,0.)+r*position.x*inst.w*(.7+uv.y*4.2);p.x+=uv.y*uv.y*(3.+2.5*wi)*inst.w+sin(t*.6+uv.y*3.+sd*9.)*uv.y*.5;p.z+=uv.y*uv.y*wi*1.2*inst.w;vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `varying vec2 u;varying float sd;uniform float t,o;uniform vec3 c;\n#include <fog_pars_fragment>
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=vec2((u.x-.5)*(1.+u.y*2.),u.y*3.2-t*.42)+sd*17.;float q=n(p*2.)*.55+n(p*4.3+3.)*.3+n(p*9.)*.15;float e=smoothstep(.5,.12,abs(u.x-.5)+(.5-q)*.35);float a=e*smoothstep(0.,.06,u.y)*pow(1.-u.y,1.3)*smoothstep(.22,.62,q+.18);gl_FragColor=vec4(c*(.75+.6*q),a*o);\n#include <fog_fragment>\n}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
}

// un muro di palazzo: lesene, finestroni, cornici. L largo, H alto, davanti a +z
export function parete(k, r, L, H, n, stile, o) {
  k.box(L + 0.3, 0.9, 0.5, 0, 0, 0.1, { c: o.c, p: 8 }).box(L + 0.3, 0.45, 0.7, 0, H - 0.5, 0.15, { c: o.c, p: 8 }).box(L + 0.4, 0.14, 0.85, 0, H - 0.08, 0.2, { c: o.oro });
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * L;
    k.box(0.6, H - 1.3, 0.4, x, 0.9, 0.12, { c: o.c, p: 8 }).box(0.8, 0.4, 0.55, x, H - 0.95, 0.14, { c: o.oro }).box(0.8, 0.3, 0.55, x, 0.9, 0.14, { c: o.c, p: 8 });
  }
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * L,
      a = Math.min(2, (L / n) * 0.5);
    for (const [y, b] of o.piani || [[1.6, H - 3.2 - a]]) fin(k, r, x, y, 0.06, 0, a, b, stile, { g: () => ({ c: o.win, e: 0.55 + r() * 0.35 }), c: o.c, m: o.m || '#4a3a30' });
  }
}
