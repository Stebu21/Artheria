// L'orchestra: carica gli strumenti registrati (suoni/*.bin) e suona gli spartiti battuta per battuta.
import { SUONI } from './suoni-dati.js';
import { SPARTITI } from './spartiti.js';

const PERC = SUONI.percussioni,
  pacco = i => (PERC[i] ? 'percussioni' : i);
// volume, posto nell'orchestra (-1 sinistra, 1 destra), riverbero, attacco, rilascio
const MIX = {
  violini: [0.3, -0.4, 0.5, 0.07, 0.3],
  viole: [0.2, 0.2, 0.5, 0.25, 0.5],
  celli: [0.3, 0.35, 0.45, 0.09, 0.35],
  bassi: [0.32, 0.45, 0.35, 0.08, 0.3],
  pizz: [0.42, -0.3, 0.45, 0, 0.15],
  pizzb: [0.5, 0.3, 0.35, 0, 0.18],
  arpa: [0.36, -0.55, 0.55, 0, 0.6],
  flauto: [0.3, -0.12, 0.55, 0.04, 0.2],
  dolce: [0.24, -0.1, 0.5, 0.03, 0.16],
  oboe: [0.26, 0.12, 0.5, 0.04, 0.2],
  clarinetto: [0.28, 0.2, 0.5, 0.04, 0.2],
  fagotto: [0.32, 0.25, 0.45, 0.04, 0.2],
  corno: [0.32, -0.28, 0.65, 0.07, 0.35],
  tromba: [0.22, 0.32, 0.55, 0.03, 0.22],
  trombone: [0.26, 0.4, 0.55, 0.05, 0.28],
  glock: [0.22, -0.35, 0.6, 0, 0.8],
  celesta: [0.34, -0.2, 0.55, 0, 0.6],
  marimba: [0.36, 0.3, 0.4, 0, 0.4],
  chitarra: [0.36, 0.16, 0.35, 0, 0.3],
  piano: [0.34, 0, 0.35, 0, 0.35],
  fisa: [0.26, -0.15, 0.35, 0.03, 0.12],
  coro: [0.26, 0, 0.75, 0.22, 0.7],
  organo: [0.24, 0, 0.75, 0.05, 0.4],
  campane: [0.3, 0.1, 0.7, 0, 1.5],
  spicc: [0.29, 0.12, 0.35, 0, 0.12],
  timpani: [0.36, 0.1, 0.5, 0, 0.8],
  taiko: [0.4, -0.08, 0.45, 0, 0.8],
  rullo: [0.4, 0.1, 0.5, 0.1, 0.6],
};
const MIXP = [0.31, 0, 0.35, 0, 0.6],
  LATO = { tamburello: 0.4, legnetto: -0.45, triangolo: 0.5, mani: -0.25, rullante: -0.12, piatti: 0.3, piattip: -0.3 };
const CORDE = ['pizz', 'pizzb', 'arpa', 'chitarra', 'piano', 'celesta', 'glock', 'marimba', 'campane', 'spicc', 'timpani', 'taiko'];

/* ---------- Leggere gli spartiti ---------- */
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const nota = s => {
  const [, l, a, o] = /^([A-G])([#b]?)(-?\d)$/.exec(s);
  return NOTE[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+o + 1);
};
const TIPI = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], sus: [0, 5, 7] };
export function accordo(s) {
  const [, l, a, q, b] = /^([A-G])([#b]?)([a-z0-9]*)(?:\/([A-G][#b]?))?$/.exec(s),
    r = NOTE[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0);
  return { r: b ? (nota(b + '4') % 12) : (r + 12) % 12, pc: TIPI[q].map(i => (r + i + 12) % 12) };
}
const vicina = (pc, c) => {
  const d = (((pc - c) % 12) + 12) % 12;
  return c + (d > 6 ? d - 12 : d);
};
// le note dell'accordo tra lo e hi
const scala = (pc, lo, hi) => {
  const o = [];
  for (let n = lo; n <= hi; n++) if (pc.includes(((n % 12) + 12) % 12)) o.push(n);
  return o;
};
// voci che si muovono il meno possibile da un accordo all'altro
function voci(ac, prima, n, lo, hi) {
  const s = scala(ac.pc, lo, hi);
  let best = null,
    min = 1e9;
  for (let i = 0; i + n <= s.length; i++) {
    const v = s.slice(i, i + n),
      d = prima ? v.reduce((a, x, k) => a + Math.abs(x - prima[k]), 0) : Math.abs(v[0] - (lo + hi) / 2 + 4);
    if (d < min) [min, best] = [d, v];
  }
  return best;
}
const CENTRO = { viole: [52, 72], violini: [62, 81], corno: [50, 67], coro: [55, 74], organo: [50, 69], fisa: [57, 74], celli: [43, 60] };
const cache = {};
// uno spartito diventa una fila di battute, ciascuna con le sue note: [strumento, nota, inizio, durata, forza]
export function compila(nome) {
  if (cache[nome]) return cache[nome];
  const S = SPARTITI[nome],
    n = S.n || 8,
    t = S.t || 0,
    bars = [],
    usa = new Set();
  for (const [k, ...parti] of S.giro) {
    const sez = S.sez[k],
      ac = sez.c.split(' ').map(b => b.split('+').map(accordo)),
      mel = sez.m.split('|').map(b => {
        let p = 0;
        const o = [];
        for (const x of b.trim().split(/\s+/)) {
          const [w, d] = x.split(':');
          if (w !== 'r') o.push([nota(w), p, +d]);
          p += +d;
        }
        if (p !== n) throw Error(`${nome} ${k}: battuta lunga ${p}: ${b}`);
        return o;
      });
    if (ac.length !== mel.length) throw Error(`${nome} ${k}: ${ac.length} accordi, ${mel.length} battute`);
    const P = parti.map(s => {
      const [i, r, ...o] = s.split(' ');
      usa.add(pacco(i));
      return { i, r, v: +(o.find(x => x[0] === '*')?.slice(1) || 1), o: +(o.find(x => /^[+-]/.test(x)) || 0) };
    });
    ac.forEach((A, b) => {
      const E = [];
      for (const p of P) {
        const su = (m, da, dur, f = 1) => E.push([p.i, m + t + p.o, da, dur, f * p.v]);
        if (p.r[0] === '=') {
          const c = p.r.slice(1);
          [...c].forEach((x, j) => x !== '.' && E.push([p.i, p.i === 'timpani' || p.i === 'campane' || p.i === 'taiko' ? grave(p.i, A[Math.min(A.length - 1, Math.floor((j / c.length) * A.length))].r + t) : 0, (j * n) / c.length, 2, (x / 9) * p.v]));
          continue;
        }
        if (p.r === 'm' || p.r === 'sec') {
          mel[b].forEach(([m, da, d], j) => {
            const a = A[Math.floor((da / n) * A.length)],
              forte = da % 4 === 0 ? 1 : da % 2 === 0 ? 0.92 : 0.84;
            if (p.r === 'm') return su(m, da, d, forte * 1.55);
            // la seconda voce sta sotto, su una nota dell'accordo
            if (d < 2 && da % 2) return;
            const s = scala(a.pc, m - 10, m - 3);
            if (s.length) su(s[s.length - 1], da, d < 2 && mel[b][j + 1] ? 2 : d, forte * 0.8);
          });
          continue;
        }
        A.forEach((a, h) => {
          const L = n / A.length,
            z = h * L,
            [lo, hi] = CENTRO[p.i] || [52, 72],
            basso = p.i === 'bassi' ? 28 + ((a.r + 8) % 12) : p.i === 'chitarra' || p.i === 'arpa' || p.i === 'piano' ? vicina(a.r, 45) : p.i === 'trombone' ? vicina(a.r, 43) : vicina(a.r, 42),
            quinta = a.pc[2] !== undefined ? vicina(a.pc[2], basso + 6) : basso;
          if (p.r === 'pad' || p.r === 'due') {
            const q = p.r === 'pad' ? 3 : 2;
            p.p = voci(a, p.p, q, lo, hi);
            p.p.forEach(m => su(m, z, L, 0.8));
          } else if (p.r === 'bassa') su(basso, z, L);
          else if (p.r === 'meta') {
            su(basso, z, L / 2);
            su(A.length > 1 ? basso : quinta, z + L / 2, L / 2, 0.85);
          } else if (p.r === 'passo') [basso, quinta, basso + 12, quinta].forEach((m, j) => j * 2 < L && su(m, z + j * 2, 1.6, j ? 0.8 : 1));
          else if (p.r === 'galoppo') for (let j = 0; j < L; j++) j % 4 !== 1 && su(j % 8 === 7 ? quinta : basso, z + j, 0.9, j % 4 ? 0.7 : 1);
          else if (p.r === 'valzer') su(b % 2 && a.r === a.pc[0] ? quinta : basso, z, 2.5);
          else if (p.r === 'arp') {
            const s = scala(a.pc, 55, 86),
              g = [0, 1, 2, 3, 4, 3, 2, 1];
            for (let j = 0; j < L; j++) su(s[Math.min(s.length - 1, g[(j + z) % 8])], z + j, 3, (z + j) % 4 ? 0.62 : 0.8);
          } else if (p.r === 'lento') {
            const s = scala(a.pc, 50, 86);
            for (let j = 0; j < L; j += 2) su(s[[0, 2, 4, 3][(j / 2) % 4]], z + j, 5, 0.75);
          } else if (p.r === 'pic') {
            const s = scala(a.pc, 55, 72);
            su(basso, z, L * 0.9, 0.95);
            if (n === 8 && L > 4) su(quinta, z + 4, 4, 0.8);
            const g = [, 0, 1, 2, 1, 0, 2, 1];
            for (let j = 1; j < L; j++) if (n !== 8 || j !== 4) su(s[g[j]], z + j, 2.5, j % 2 ? 0.55 : 0.65);
          } else if (p.r === 'um') {
            const v = (p.p = voci(a, p.p, 3, 57, 74));
            for (let j = n === 6 ? 2 : 1; j < L; j += 2) v.forEach((m, u) => su(m, z + j + u * 0.03, 0.9, (n === 8 && j % 4 === 3 ? 0.5 : 0.42)));
          } else if (p.r === 'ost') {
            const s = scala(a.pc, 48, 72),
              g = [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2, 1];
            for (let j = 0; j < L * 2; j++) su(s[g[(j + z * 2) % 16]], z + j / 2, 0.5, j % 4 ? (j % 2 ? 0.5 : 0.66) : 0.95);
          } else throw Error(`${nome}: ruolo ${p.r}`);
        });
      }
      bars.push(E);
    });
  }
  return (cache[nome] = { bars, n, q: 60 / S.bpm / (S.puls || 2), usa: [...usa] });
}
const grave = (i, pc) => (i === 'campane' ? vicina(((pc % 12) + 12) % 12, 58) : i === 'taiko' ? 41 : vicina(((pc % 12) + 12) % 12, 47));

/* ---------- Caricare gli strumenti ---------- */
const buf = new Map(), // pacco -> { nome: [AudioBuffer] }
  inArrivo = new Map(),
  grezzi = new Map();
let dec = null;
export const scarica = k => {
  if (!grezzi.has(k))
    grezzi.set(
      k,
      fetch(`suoni/${k}.bin`)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .catch(e => {
          grezzi.delete(k);
          throw e;
        }),
    );
  return grezzi.get(k);
};
const apri = (A, b) =>
  new Promise((si, no) => {
    const p = A.decodeAudioData(b, si, no);
    p?.then?.(si, no);
  });
export function carica(A, k) {
  if (buf.has(k)) return Promise.resolve(buf.get(k));
  if (!inArrivo.has(k))
    inArrivo.set(
      k,
      (async () => {
        try {
          const b = await scarica(k),
            o = {};
          // a 32 kHz la memoria del telefono ringrazia, e l'orecchio non se ne accorge
          if (!dec)
            try {
              dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 32000);
            } catch {
              dec = A;
            }
          for (const [n, L] of Object.entries(SUONI[k])) o[n] = await Promise.all(L.map(([da, l]) => apri(dec, b.slice(da, da + l))));
          buf.set(k, o);
          return o;
        } finally {
          inArrivo.delete(k);
          grezzi.delete(k);
        }
      })(),
    );
  return inArrivo.get(k);
}
export const pronto = k => buf.get(k);
export const prepara = (A, nome) => Promise.all(compila(nome).usa.map(k => carica(A, k)));
// si tengono in memoria gli strumenti che servono, e gli ultimi usati
export function sgombra(tieni) {
  for (const k of [...buf.keys()]) if (buf.size > 22 && !tieni.includes(k) && k !== 'effetti' && k !== 'ambienti') buf.delete(k);
}

/* ---------- Suonare ---------- */
const giro = {};
// una nota sola di uno strumento, dentro un nodo d'uscita
export function suona(A, out, i, m, t, d, v, att, ril) {
  const k = pacco(i),
    B = buf.get(k)?.[i],
    L = SUONI[k]?.[i];
  if (!B) return null;
  const X = MIX[i] || MIXP;
  let j = 0;
  if (k === 'percussioni') j = (giro[i] = (giro[i] || 0) + 1) % B.length;
  else {
    let min = 99;
    const alt = i === 'spicc' ? (giro[i] = (giro[i] || 0) + 1) % 2 : 0;
    L.forEach((s, q) => {
      const e = Math.abs(s[2] - m) + (i === 'spicc' && q % 2 !== alt ? 0.5 : 0);
      if (e < min) [min, j] = [e, q];
    });
  }
  const s = A.createBufferSource(),
    g = A.createGain(),
    l = L[j],
    a = att ?? X[3],
    r = ril ?? X[4],
    p = g.gain;
  s.buffer = B[j];
  if (k !== 'percussioni') s.playbackRate.value = 2 ** ((m - l[2] - l[3] / 100) / 12);
  if (l[5]) {
    s.loop = true;
    s.loopStart = l[4];
    s.loopEnd = l[5];
  }
  const fine = t + Math.max(d, a + 0.02);
  if (a > 0) {
    // le note tenute respirano: entrano piano, crescono, e lasciano il posto
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(d > 1.4 ? v * 0.8 : v, t + a);
    if (d > 1.4) {
      p.linearRampToValueAtTime(v, t + Math.max(a + 0.02, d * 0.55));
      p.linearRampToValueAtTime(v * 0.86, fine);
    } else p.setValueAtTime(v, fine);
  } else {
    p.setValueAtTime(v, t);
    p.setValueAtTime(v, fine);
  }
  p.setTargetAtTime(0, fine, r / 3);
  s.connect(g);
  g.connect(out);
  s.start(t);
  s.stop(fine + r * 1.6);
  return s;
}
// un canale per strumento: posto e riverbero
export function canale(A, i, out, rev) {
  const X = MIX[i] || MIXP,
    g = A.createGain(),
    w = A.createGain();
  g.gain.value = X[0];
  w.gain.value = X[2];
  let u = g;
  if (A.createStereoPanner) {
    u = A.createStereoPanner();
    u.pan.value = MIX[i] ? X[1] : LATO[i] || 0;
    g.connect(u);
  }
  u.connect(out);
  u.connect(w);
  w.connect(rev);
  return g;
}
export class Esecuzione {
  constructor(A, nome, out, rev, o = {}) {
    this.A = A;
    this.nome = nome;
    this.C = compila(nome);
    this.b = o.battuta || 0;
    this.t = 0;
    this.can = {};
    this.vive = new Set();
    this.out = A.createGain();
    this.sec = A.createGain();
    this.out.connect(out);
    this.sec.connect(rev);
    for (const g of [this.out.gain, this.sec.gain]) {
      g.setValueAtTime(0, A.currentTime);
      g.linearRampToValueAtTime(1, A.currentTime + (o.entra ?? 0.05));
    }
  }
  // scrive in anticipo le battute che cadono prima di "fino"
  avanti(fino) {
    const { A, C } = this;
    if (!this.t) this.t = A.currentTime + 0.08;
    // se il telefono si e' fermato un attimo non si rincorrono le note perse
    if (this.t < A.currentTime) this.t = A.currentTime + 0.05;
    while (this.t < fino) {
      const E = C.bars[this.b % C.bars.length];
      for (const [i, m, da, d, v] of E) {
        const c = (this.can[i] ||= canale(A, i, this.out, this.sec)),
          secca = CORDE.includes(i) || PERC[i],
          s = suona(A, c, i, m, this.t + da * C.q + Math.random() * (secca ? 0.007 : 0.016), d * C.q * (secca ? 1 : 0.97), v * (0.92 + Math.random() * 0.14));
        if (s) {
          this.vive.add(s);
          s.onended = () => this.vive.delete(s);
        }
      }
      this.t += C.n * C.q;
      this.b++;
    }
  }
  ferma(s = 0.8) {
    const t = this.A.currentTime;
    for (const g of [this.out.gain, this.sec.gain]) {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0, t, s / 4);
    }
    setTimeout(
      () => {
        for (const v of this.vive)
          try {
            v.stop();
          } catch {}
        this.vive.clear();
        this.out.disconnect();
        this.sec.disconnect();
      },
      s * 1000 + 300,
    );
  }
}
// una sala: primi rimbalzi netti, poi una coda che si scurisce
export function sala(A, sec = 2.8, scuro = 0.6) {
  const n = (A.sampleRate * sec) | 0,
    b = A.createBuffer(2, n, A.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n,
        k = 0.75 * (1 - u) ** 1.5 * (1 - scuro) + 0.06;
      y += ((Math.random() * 2 - 1) - y) * k;
      d[i] = (y / Math.sqrt(k)) * Math.exp(-6.2 * u) * Math.min(1, i / (A.sampleRate * 0.03)) * 0.5;
    }
    for (const [ms, v] of [[11, 0.5], [17, 0.42], [23, 0.36], [31, 0.3], [41, 0.24], [53, 0.18]]) d[((ms + c * 2.7) * A.sampleRate) / 1000 | 0] += v * (c ? -1 : 1);
  }
  return b;
}
export const NOMI = Object.keys(SPARTITI);
