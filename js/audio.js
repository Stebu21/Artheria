// Il suono del gioco: musica, effetti, passi e rumori dei luoghi.
// Strumenti ed effetti sono registrazioni vere (suoni/*.bin); i temi stanno in js/spartiti.js e li suona js/orchestra.js.
import { SUONI } from './suoni-dati.js';
import * as O from './orchestra.js';

let A,
  M,
  SF,
  MU,
  AM,
  RM,
  RS,
  cur = null,
  combat = 0,
  esec = null,
  dopo = 0,
  timer,
  luogo = null,
  amb = [];
const NOTI = new Set(O.NOMI);

export function start() {
  if (A) {
    if (A.state !== 'running' && !document.hidden) A.resume?.();
    return;
  }
  try {
    A = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  const nodo = (v, out) => {
    const g = A.createGain();
    g.gain.value = v;
    g.connect(out);
    return g;
  };
  // un freno solo sui picchi: il resto respira
  M = A.createDynamicsCompressor();
  M.threshold.value = -9;
  M.knee.value = 8;
  M.ratio.value = 9;
  M.attack.value = 0.004;
  M.release.value = 0.18;
  M.connect(A.destination);
  SF = nodo(1, M);
  MU = nodo(1, M);
  AM = nodo(0, SF);
  RM = A.createConvolver();
  RM.buffer = O.sala(A, 2.8, 0.6);
  RM.connect(nodo(0.9, MU));
  RS = A.createConvolver();
  RS.buffer = O.sala(A, 1.5, 0.5);
  RS.connect(nodo(0.8, SF));
  setVol(vol.m, vol.s);
  // in tasca o in un'altra scheda: silenzio, e la batteria ringrazia
  document.addEventListener('visibilitychange', () => (document.hidden ? A.suspend?.() : A.resume?.()));
  // sul telefono il suono riparte solo con un tocco vero
  for (const k of ['touchend', 'click', 'keydown']) document.addEventListener(k, () => A.state !== 'running' && !document.hidden && A.resume?.(), true);
  A.resume?.();
  O.carica(A, 'effetti').catch(() => {});
  parti();
  posto(zona);
}
// mentre si guarda il titolo si scaricano gia' i primi strumenti
addEventListener('load', () => {
  if (!navigator.connection?.saveData) for (const k of ['effetti', 'ambienti', ...O.compila('titolo').usa]) O.scarica(k).catch(() => {});
});
export const vol = { m: 0.5, s: 0.7 };
export function setVol(m, s) {
  vol.m = m;
  vol.s = s;
  if (MU) {
    const t = A.currentTime;
    MU.gain.setTargetAtTime(m * 2.4, t, 0.03);
    SF.gain.setTargetAtTime(s * 1.15, t, 0.03);
  }
}

/* ---------- Musica ---------- */
// quale brano: la battaglia copre quello del luogo, che poi riprende da dov'era
const brano = () => (combat ? (combat > 2 ? 'finale' : combat > 1 ? 'capo' : 'battaglia') : cur);
const segno = {};
export function music(z) {
  if (!NOTI.has(z)) z = 'conflusso';
  if (cur === z) return;
  cur = z;
  if (A && !combat) parti();
}
export function setCombat(v) {
  v = +v;
  if (combat === v) return;
  const prima = combat;
  combat = v;
  dopo = prima && !v ? 2.6 : 0;
  if (A) parti();
}
async function parti() {
  const n = brano();
  if (!n || esec?.nome === n) return;
  if (esec) {
    segno[esec.nome] = Math.max(0, esec.b - 1);
    esec.ferma(combat ? 0.35 : 1.4);
    esec = null;
  }
  const attesa = dopo;
  dopo = 0;
  try {
    // la prima volta gli strumenti arrivano dalla rete
    await Promise.all([O.prepara(A, n), attesa && new Promise(r => setTimeout(r, attesa * 1000))]);
  } catch {
    clearTimeout(timer);
    timer = setTimeout(parti, 8000);
    return;
  }
  if (brano() !== n || esec) return esec || parti();
  const lotta = ['battaglia', 'capo', 'finale'].includes(n);
  esec = new O.Esecuzione(A, n, MU, RM, { battuta: lotta ? 0 : segno[n] || 0, entra: lotta ? 0.02 : 1.2 });
  gira();
  O.sgombra(O.compila(n).usa);
  // pronti per la prossima battaglia, per le fanfare e per il falo'
  if (!lotta)
    setTimeout(async () => {
      for (const k of ['arpa', 'glock', 'celesta', 'campane', 'corno', 'tromba', 'timpani', 'percussioni', 'coro', 'taiko', 'trombone', 'rullo']) await O.carica(A, k).catch(() => {});
      await O.prepara(A, 'battaglia').catch(() => {});
    }, 2500);
}
function gira() {
  clearTimeout(timer);
  if (!esec) return;
  if (A.state === 'running') esec.avanti(A.currentTime + 1.1);
  timer = setTimeout(gira, 220);
}
// la musica fa posto a un colpo importante
function largo(v = 0.55, s = 0.7) {
  if (!esec) return;
  const g = esec.out.gain,
    t = A.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(v, t, 0.03);
  g.setTargetAtTime(1, t + s * 0.4, s * 0.5);
}

/* ---------- Rumori dei luoghi ---------- */
const POSTI = {
  conflusso: { gente: 0.34, vento: 0.1, fuoco: 0.06 },
  vulcan: { fuoco: 0.5, vento: 0.3 },
  celestus: { uccelli: 0.34, vento: 0.2 },
  oceanus: { acqua: 0.42, vento: 0.24, gente: 0.06 },
  ailos: { vento: 0.2, grilli: 0.12 },
  velitos: { vento: 0.7 },
  aeternus: { vento: 0.22, gente: 0.05 },
  cripta: { vento: 0.34, acqua: 0.05 },
  titolo: { vento: 0.22, fuoco: 0.16 },
};
// rumori sparsi, ogni tanto, da qualche parte attorno: magli, gabbiani, campane, rintocchi
const SPARSI = {
  conflusso: [['campanelle', 0.1], ['zoccolo', 0.14, 0.8], ['monete', 0.1], ['legno', 0.12, 0.7]],
  vulcan: [['martello', 0.16, 0.7], ['metallo', 0.12, 0.6], ['tonfo', 0.18, 0.6], ['campanaccio', 0.06, 0.5]],
  celestus: [['campanelle', 0.12], ['folata', 0.14]],
  oceanus: [['mare', 0.22], ['acqua', 0.16, 0.8], ['legno', 0.12, 0.5], ['campanaccio', 0.07, 0.7]],
  ailos: [['brillio', 0.09, 0.8], ['scintille', 0.07, 0.7]],
  velitos: [['folata', 0.34, 0.8], ['folata', 0.26, 1.2], ['stoffa', 0.14, 0.6]],
  aeternus: [['orologio', 0.22, 0.8], ['orologio', 0.18], ['campanaccio', 0.06, 0.4], ['tasto', 0.12, 0.6]],
  cripta: [['profondo', 0.2, 0.7], ['acqua', 0.1, 1.4], ['pietra', 0.12, 0.6], ['indietro', 0.1, 0.5]],
};
let sparsoT;
function sparsi(z) {
  clearTimeout(sparsoT);
  const L = SPARSI[z];
  if (!L) return;
  sparsoT = setTimeout(() => {
    if (A.state === 'running' && !document.hidden) {
      const [n, v, r = 1] = L[Math.floor(Math.random() * L.length)];
      c(n, v * 0.8, { r, w: 0.7, j: 0.2, p: Math.random() * 1.6 - 0.8, lp: 3800 });
    }
    sparsi(z);
  }, 3500 + Math.random() * 7500);
}
let zona = null;
export function posto(z) {
  zona = z;
  luogo = z ? { ...POSTI[z] } : null;
  if (!A) return;
  const t = A.currentTime;
  for (const a of amb) {
    a.g.gain.setTargetAtTime(0, t, 0.35);
    a.s.stop(t + 2);
  }
  amb = [];
  if (!luogo) return;
  const mio = luogo;
  sparsi(z);
  AM.gain.setTargetAtTime(1, t, 0.4);
  O.carica(A, 'ambienti')
    .then(B => {
      if (mio !== luogo) return;
      for (const [k, v] of Object.entries(mio)) {
        const s = A.createBufferSource(),
          g = A.createGain(),
          L = SUONI.ambienti[k][0];
        s.buffer = B[k][0];
        s.loop = true;
        s.loopStart = L[4];
        s.loopEnd = L[5];
        g.gain.setValueAtTime(0, A.currentTime);
        g.gain.setTargetAtTime(v, A.currentTime, 0.9);
        s.connect(g);
        g.connect(AM);
        s.start(0, L[4] + Math.random() * (L[5] - L[4]));
        amb.push({ s, g });
      }
    })
    .catch(() => {});
}

/* ---------- Effetti ---------- */
const giro = {};
// un campione: v forza, r velocita' (altezza), w riverbero, d ritardo, p lato, lp toglie gli acuti, j quanto varia, da/per un pezzo solo
function c(n, v = 0.5, o = {}) {
  const L = O.pronto('effetti')?.[n];
  if (!L) return;
  const t = A.currentTime + (o.d || 0),
    s = A.createBufferSource(),
    g = A.createGain(),
    // mai due volte di fila la stessa registrazione
    i = o.i ?? (giro[n] = ((giro[n] ?? Math.floor(Math.random() * L.length)) + 1) % L.length);
  s.buffer = L[i];
  s.playbackRate.value = (o.r || 1) * (1 + (Math.random() - 0.5) * (o.j ?? 0.09));
  g.gain.setValueAtTime(v * (0.92 + Math.random() * 0.16), t);
  let u = s;
  if (o.lp) {
    const f = A.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    u.connect(f);
    u = f;
  }
  u.connect(g);
  let e = g;
  if (A.createStereoPanner) {
    e = A.createStereoPanner();
    e.pan.value = o.p ?? (Math.random() - 0.5) * 0.3;
    g.connect(e);
  }
  e.connect(SF);
  if (o.w !== 0) {
    const w = A.createGain();
    w.gain.value = o.w ?? 0.18;
    e.connect(w);
    w.connect(RS);
  }
  s.start(t, o.da || 0);
  if (o.per) {
    g.gain.setTargetAtTime(0, t + o.per, 0.05);
    s.stop(t + o.per + 0.3);
  }
}
// la voce delle bestie: una sega che scende, il fiato, e il petto che risuona
function verso(rit, d, da, a, v, fiato) {
  const t = A.currentTime + rit,
    o = A.createOscillator(),
    n = A.createBufferSource(),
    b = A.createBuffer(1, (A.sampleRate * d) | 0, A.sampleRate),
    x = b.getChannelData(0),
    g = A.createGain(),
    m = A.createGain();
  for (let i = 0, y = 0; i < x.length; i++) x[i] = (y += (Math.random() * 2 - 1 - y) * 0.3) * (0.6 + 0.4 * Math.sin((i / A.sampleRate) * 2 * Math.PI * 31));
  n.buffer = b;
  m.gain.value = fiato * 1.6;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(da * 0.8, t);
  o.frequency.linearRampToValueAtTime(da, t + d * 0.2);
  o.frequency.exponentialRampToValueAtTime(a, t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + d * 0.12);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  for (const [f, q, w] of [[da * 2.1, 2.2, 0.8], [da * 4.4, 3, 0.5], [da * 1.05, 1, 0.4]]) {
    const p = A.createBiquadFilter(),
      k = A.createGain();
    p.type = 'bandpass';
    p.frequency.value = f;
    p.Q.value = q;
    k.gain.value = w;
    o.connect(p);
    m.connect(p);
    p.connect(k);
    k.connect(g);
  }
  n.connect(m);
  g.connect(SF);
  const w = A.createGain();
  w.gain.value = 0.15;
  g.connect(w);
  w.connect(RS);
  o.start(t);
  n.start(t);
  o.stop(t + d);
}
// un colpo di pancia sotto agli urti grossi
function basso(da = 90, a = 34, d = 0.5, v = 0.5, rit = 0) {
  const t = A.currentTime + rit,
    o = A.createOscillator(),
    g = A.createGain();
  o.frequency.setValueAtTime(da, t);
  o.frequency.exponentialRampToValueAtTime(a, t + d * 0.7);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(SF);
  o.start(t);
  o.stop(t + d + 0.02);
}
// un ululato: due voci che salgono, tremano e si spengono
function ulula(N, v) {
  const t = A.currentTime,
    g = A.createGain(),
    w = A.createGain(),
    f = A.createBiquadFilter(),
    a = N[0][0],
    z = N[N.length - 1][0];
  f.type = 'lowpass';
  f.frequency.value = 1300;
  w.gain.value = 1.1;
  g.gain.setValueAtTime(0, t + a);
  g.gain.linearRampToValueAtTime(v, t + a + (z - a) * 0.3);
  g.gain.linearRampToValueAtTime(0, t + z);
  for (const [k, tipo, q] of [[1, 'triangle', 0.7], [2.01, 'sine', 0.35], [1.004, 'sawtooth', 0.12]]) {
    const o = A.createOscillator(),
      m = A.createGain(),
      l = A.createOscillator(),
      p = A.createGain();
    o.type = tipo;
    m.gain.value = q;
    l.frequency.value = 5.2;
    p.gain.value = 5;
    l.connect(p);
    p.connect(o.frequency);
    N.forEach(([d, h], i) => o.frequency[i ? 'exponentialRampToValueAtTime' : 'setValueAtTime'](h * k, t + d));
    o.connect(m);
    m.connect(f);
    for (const x of [o, l]) (x.start(t + a), x.stop(t + z + 0.05));
  }
  f.connect(g);
  g.connect(SF);
  g.connect(w);
  w.connect(RS);
}
// note vere, dall'orchestra: [strumento, nota, quando, durata, forza]
const canali = {};
function note(L, v = 1) {
  for (const [i, m, t, d, f] of L) {
    if (!O.pronto(SUONI.percussioni[i] ? 'percussioni' : i)) continue;
    O.suona(A, (canali[i] ||= O.canale(A, i, SF, RS)), i, m, A.currentTime + 0.01 + t, d, f * v * 1.7);
  }
}
const scala = (i, N, passo, d, f) => N.map((m, k) => [i, m, k * passo, d, f * (0.8 + (0.2 * k) / N.length)]);
const FX = {
  swing: () => c('fruscio', 0.55, { j: 0.16 }),
  hit: () => {
    c('pugno', 0.6);
    c('taglio', 0.3, { r: 1.1 });
    basso(120, 50, 0.16, 0.3);
  },
  crit: () => {
    c('pugno', 0.7, { r: 0.9 });
    c('metallo', 0.4, { w: 0.4 });
    c('tonfo', 0.7);
    basso(130, 36, 0.4, 0.5);
    largo(0.6, 0.5);
  },
  hurt: () => {
    c('botta', 0.6);
    c('pugno', 0.35, { r: 0.8 });
  },
  block: () => {
    c('scudo', 0.7, { w: 0.35 });
    c('ferretto', 0.2, { r: 1.2 });
  },
  roll: () => {
    c('stoffa', 0.5);
    c('fruscio', 0.2, { r: 0.75, d: 0.05 });
  },
  cast: () => {
    c('magia', 0.4, { w: 0.4 });
    c('brillio', 0.14, { d: 0.05, w: 0.5 });
  },
  boom: () => {
    c('schianto', 0.75, { w: 0.35 });
    c('scoppio', 0.45);
    basso(100, 28, 0.8, 0.55);
    largo(0.45, 0.9);
  },
  ice: () => {
    c('ghiaccio', 0.55, { w: 0.4 });
    c('vetro', 0.24, { d: 0.12, r: 1.2, w: 0.4 });
  },
  heal: () => {
    note(scala('arpa', [60, 64, 67, 72, 76, 79, 84], 0.055, 1.2, 0.5));
    note([['glock', 91, 0.36, 1, 0.22], ['glock', 96, 0.46, 1.4, 0.2]]);
    c('brillio', 0.16, { d: 0.2, w: 0.6, i: 1 });
  },
  pick: () => {
    c('stoffa', 0.32, { r: 1.2 });
    note([['celesta', 79, 0.05, 0.5, 0.5], ['celesta', 86, 0.14, 0.9, 0.55]]);
  },
  coin: () => {
    c('monete', 0.5);
    c('moneta', 0.2, { d: 0.08 });
  },
  lvl: () => {
    note([...scala('arpa', [55, 60, 64, 67, 72, 76, 79, 84], 0.05, 1.4, 0.5), ['corno', 60, 0.34, 1.6, 0.8], ['corno', 64, 0.34, 1.6, 0.7], ['tromba', 67, 0.34, 0.3, 0.7], ['tromba', 72, 0.66, 1.4, 0.8], ['glock', 96, 0.7, 1.5, 0.3], ['timpani', 48, 0.34, 1.2, 0.8]]);
    c('brillio', 0.2, { d: 0.6, w: 0.6 });
    largo(0.4, 2);
  },
  quest: () => {
    c('pagina', 0.45);
    note([['celesta', 67, 0.08, 0.6, 0.5], ['celesta', 71, 0.2, 0.6, 0.5], ['celesta', 74, 0.32, 1.2, 0.6], ['arpa', 55, 0.08, 1.2, 0.5], ['arpa', 62, 0.2, 1.2, 0.45]]);
  },
  bad: () => {
    c('no', 0.4);
    c('botta', 0.18);
  },
  ui: () => c('tocco', 1, { w: 0.05, j: 0.05 }),
  dice: () => c('dadi', 0.6),
  die: () => {
    c('botta', 0.5, { r: 0.75 });
    c('dissolve', 0.42, { r: 0.8, w: 0.5 });
    c('discesa', 0.16, { r: 0.7 });
  },
  seal: () => {
    note([['coro', 57, 0, 2.4, 1], ['coro', 64, 0, 2.4, 0.9], ['coro', 69, 0.1, 2.4, 0.9], ['campane', 57, 0.35, 3, 0.9], ['timpani', 45, 0.35, 2, 0.8], ...scala('arpa', [57, 64, 69, 73, 76, 81, 85], 0.09, 1.6, 0.45).map(x => [x[0], x[1], x[2] + 0.35, x[3], x[4]])]);
    c('appare', 0.3, { w: 0.6 });
    c('profondo', 0.4, { d: 0.35 });
    largo(0.35, 2.6);
  },
  tuono: () => {
    c('tuono', 0.9, { da: 0.45, w: 0.4 });
    c('scarica', 0.4);
    basso(80, 30, 0.7, 0.4);
    largo(0.5, 0.8);
  },
  lama: () => {
    c('sguaina', 0.5, { w: 0.35 });
    c('fruscio', 0.24, { d: 0.12, r: 1.2 });
  },
  incudine: () => {
    c('martello', 0.6, { w: 0.4 });
    c('metallo', 0.34, { r: 1.15, w: 0.4 });
  },
  ferro: () => c('ferretto', 0.42, { w: 0.25 }),
  tasto: () => c('tasto', 0.8, { w: 0.06, j: 0.14 }),
  zoccoli: () => {
    for (const [d, r, v] of [[0, 0.8, 0.2], [0.09, 0.68, 0.15], [0.19, 0.74, 0.19]]) c('zoccolo', v, { d, r, w: 0.08 });
  },
  ruggito: () => {
    c('ruggito', 0.7, { r: 0.72, w: 0.5 });
    c('metallo', 0.2, { r: 0.5, w: 0.5 });
    largo(0.5, 1);
  },
  ali: () => c('ali', 0.3, { r: 0.6, w: 0.12 }),
  risucchio: () => {
    c('indietro', 0.5, { w: 0.4 });
    c('portale', 0.34, { r: 0.6, w: 0.5 });
    basso(200, 40, 0.8, 0.22);
  },
  bolle: () => c('bolle', 0.45, { r: 1.2 }),
  fata: () => {
    c('scintille', 0.24, { w: 0.6 });
    note(scala('glock', [81, 86, 90, 93, 98], 0.05, 0.9, 0.42));
  },
  raggio: () => {
    c('stella', 0.45, { w: 0.4 });
    c('scarica', 0.3, { r: 1.2, per: 0.5 });
    c('salita', 0.2, { r: 1.8 });
  },
  onda: () => c('mare', 0.6, { r: 1.2, per: 1.4 }),
  // piccola fanfara di casa: sale, si ferma, e saluta
  vittoria: () => {
    const L = [];
    for (const [n, t, d] of [[67, 0, 0.13], [71, 0.13, 0.13], [74, 0.26, 0.4], [72, 0.6, 0.13], [76, 0.73, 0.13], [79, 0.86, 1.5]]) L.push(['tromba', n, t, d, 1], ['corno', n - 5, t, d, 0.8], ['corno', n - 12, t, d, 0.8]);
    for (const [m, t] of [[43, 0], [43, 0.26], [48, 0.6], [43, 0.86]]) L.push(['timpani', m, t, 0.8, 0.8]);
    L.push(['piatti', 0, 0.86, 2, 0.5], ...scala('arpa', [67, 71, 74, 79, 83, 86], 0.05, 1.5, 0.45).map(x => [x[0], x[1], x[2] + 0.9, x[3], x[4]]), ['glock', 91, 1.2, 1.5, 0.3]);
    note(L);
  },
  bell: () => {
    note([['campane', 50, 0, 3.5, 1.1], ['campane', 62, 0.005, 3, 0.4]]);
    c('campanaccio', 0.2, { r: 0.5, w: 0.8 });
  },
  // Artheria: parate perfette, equilibrio spezzato, esecuzioni, Furia
  parata: () => {
    c('scudo', 0.75, { r: 1.25, w: 0.5 });
    c('sguaina', 0.35, { r: 1.5, w: 0.6 });
    note([['glock', 93, 0, 0.9, 0.5], ['glock', 100, 0.03, 0.9, 0.35]]);
    largo(0.45, 0.6);
  },
  rotto: () => {
    c('vetro', 0.5, { r: 0.8, w: 0.5 });
    c('schianto', 0.55, { r: 1.2 });
    c('metallo', 0.45, { r: 0.7, w: 0.5 });
    basso(140, 34, 0.5, 0.5);
    largo(0.4, 0.8);
  },
  perfetta: () => {
    c('indietro', 0.4, { r: 1.6, w: 0.5 });
    c('folata', 0.4, { r: 1.4 });
    c('brillio', 0.2, { d: 0.08, w: 0.6 });
  },
  lampo: () => note([['celesta', 96, 0, 0.3, 0.4]]),
  carico: () => {
    c('salita', 0.2, { r: 1.7, per: 0.7 });
    note([['celesta', 81, 0, 0.5, 0.4], ['celesta', 88, 0.1, 0.8, 0.4]]);
  },
  esec: () => {
    c('taglio', 0.8, { r: 0.8, w: 0.4 });
    c('schianto', 0.7, { d: 0.04, w: 0.5 });
    c('tonfo', 0.8, { d: 0.03 });
    basso(150, 28, 0.9, 0.7);
    note([['timpani', 45, 0, 2, 1.1], ['taiko', 41, 0, 2, 1.1], ['piatti', 0, 0.02, 2, 0.5]]);
    largo(0.3, 1.2);
  },
  ult: () => {
    c('salita', 0.55, { w: 0.4 });
    c('schianto', 0.6, { d: 0.75, w: 0.5 });
    note([['rullo', 45, 0, 0.8, 1], ['coro', 57, 0, 1.9, 1], ['coro', 62, 0, 1.9, 0.9], ['coro', 65, 0.3, 1.8, 1], ['trombone', 45, 0.72, 1.2, 1], ['piatti', 0, 0.76, 2, 0.6], ['timpani', 45, 0.76, 2, 1]]);
    largo(0.35, 1.9);
  },
  ululato: () => {
    ulula([[0, 250], [0.35, 520], [0.9, 560], [1.5, 420], [1.9, 300]], 0.22);
    ulula([[0.5, 230], [0.95, 430], [1.5, 455], [2.1, 260]], 0.1);
  },
  ringhio: () => verso(0, 0.55, 118, 72, 0.3, 0.9),
  abbaio: () => {
    verso(0, 0.16, 300, 130, 0.42, 0.45);
    verso(0.2, 0.2, 280, 110, 0.4, 0.45);
  },
  strido: () => {
    verso(0, 0.5, 1150, 700, 0.16, 0.5);
    verso(0.12, 0.45, 860, 520, 0.12, 0.6);
    c('ali', 0.3, { r: 0.6 });
  },
  lamento: () => {
    c('indietro', 0.22, { r: 0.6, w: 0.8 });
    ulula([[0, 330], [0.4, 270], [1.1, 180]], 0.07);
  },
  pietrisco: () => {
    c('tonfo', 0.4, { r: 0.7 });
    c('pietra', 0.4, { r: 0.6 });
  },
  molla: () => {
    c('orologio', 0.4, { r: 1.3 });
    c('ferretto', 0.3, { r: 0.7 });
  },
  carta: () => c('pagina', 0.4),
  porta: () => {
    c('portale', 0.4, { w: 0.6 });
    c('folata', 0.3, { r: 0.7 });
  },
  zampe: () => {
    for (const [d, r, v] of [[0, 0.8, 0.16], [0.08, 0.7, 0.12]]) c('erba', v, { d, r, w: 0.04 });
  },
  orologio: () => c('orologio', 0.5, { w: 0.4 }),
  miao: () => c('gatto', 0.4, { j: 0.16 }),
  // le fusa: un ronzio che entra ed esce col respiro
  fusa: () => {
    const t = A.currentTime,
      n = (A.sampleRate * 2.6) | 0,
      b = A.createBuffer(1, n, A.sampleRate),
      d = b.getChannelData(0),
      s = A.createBufferSource(),
      g = A.createGain();
    let y = 0,
      z = 0;
    for (let i = 0; i < n; i++) {
      const q = i / A.sampleRate,
        f = 24 + Math.sin(q * 2.4) * 1.5;
      z += f / A.sampleRate;
      y += (Math.random() * 2 - 1 - y) * 0.035;
      d[i] = y * Math.exp(-(z % 1) * 5) * (0.45 + 0.55 * Math.sin((q / 1.3) * Math.PI) ** 2) * 9 * Math.min(1, q * 6, (2.6 - q) * 4);
    }
    s.buffer = b;
    g.gain.value = 0.24;
    s.connect(g);
    g.connect(SF);
    s.start(t);
    note(scala('celesta', [67, 71, 74, 79], 0.14, 1.4, 0.35));
  },
  applauso: () => c('applauso', 0.6, { w: 0.25, j: 0.02 }),
};
export const sfx = n => {
  if (A && FX[n])
    try {
      FX[n]();
    } catch {}
};
// i passi: erba, pietra o legno; forza da 0 a 1
export const passo = (suolo, v = 1) => A && c(suolo, 0.24 * v, { w: suolo === 'erba' ? 0.02 : 0.12, j: 0.2 });

// Canzone d'apertura: audio/apertura.mp3, se presente. song(1) la avvia, song(0) la sfuma.
let S1, fadeT; export function song(p, src = SONG.src) { clearInterval(fadeT); if (p && SONG.on) return true; if (!p) { SONG.on = false; document.querySelector('.suno')?.remove(); } if (p) { if (!src) return false; S1 ||= new Audio(src); S1.currentTime = 0; S1.volume = Math.min(1, vol.m * 1.5); S1.play().catch(() => { }); return true; } if (S1 && !S1.paused) fadeT = setInterval(() => { S1.volume = Math.max(0, S1.volume - .03); if (S1.volume <= .01) { S1.pause(); clearInterval(fadeT); } }, 60); }
// suno: canzone di riccardo su Suno. La versione da scaricare (window.ARTHERIA_FILE) usa il player ufficiale; online resta il link.
export const SONG = { src: '', on: false, suno: 'c052c006-bf73-4a65-9c90-00b104656446' };
