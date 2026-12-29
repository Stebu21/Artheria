// La vita delle citta' e i rumori dei corpi: passanti, gatti, spruzzi delle fontane, passi, versi delle creature, ritratti.
import { THREE, TAU, clamp, damp, dampAng, dist2 } from './core.js';
import { build } from './models.js';
import * as snd from './audio.js';

const V = new THREE.Vector3();
const GENTE = { conflusso: 'conf', vulcan: 'ferro', celestus: 'sole', oceanus: 'mare', ailos: 'stelle', velitos: 'vento', aeternus: 'tempo' };

// quello che dice la gente per strada, città per città
const VOCI = {
  conflusso: ['Attento alle ruote. Qui i carri hanno la precedenza sulle persone, e le tasse sui carri.', 'Se cerchi lavoro, chiedi al Bazar. Se cerchi guai, chiedi agli scali.', 'Mia nonna diceva che la Sala dei Sei ha sette porte. Io ne ho sempre contate sei.', 'Bella giornata per partire. O per restare. Dipende da quanto devi al padrone di casa.', 'Hai sentito? Un altro scomparso. Il terzo, questo mese.', 'Al Settimo Boccale fanno lo stufato buono solo il quarto giorno.'],
  vulcan: ['Tre turni, due pause, un polmone buono. Si vive.', 'Quando la colata canta così, mio padre faceva i bagagli.', 'Non toccare le ringhiere. Sono tutte calde. Tutte.', 'Il Barone dice che la cenere fa bene agli orti. Noi non abbiamo orti.', 'Se vedi mia sorella giù a Pozzo Rosso, dille che la cena è pronta.'],
  celestus: ['La Luce ti guardi, e speriamo non guardi troppo da vicino.', 'Le lanterne si sono spente tutte insieme. In coro. Non è una cosa che fanno le lanterne.', 'Porto l\'olio ai bracieri da vent\'anni. Mai visti tremare.', 'Il grano quest\'anno è alto. I pellegrini, invece, sono sempre meno.', 'Parla piano. Qui anche le colonne sono state ordinate.'],
  oceanus: ['Vuoi un consiglio? Mai giocare a carte con chi ha il tricorno.', 'La marea è bassa da nove giorni. I granchi si lamentano, e io con loro.', 'Il pesce di oggi è di ieri. Quello di ieri non chiedere.', 'Mio marito dice di aver visto un occhio, sott\'acqua. Grande come la barca. Beve, eh, ma non così tanto.', 'Se senti fischiare dal molo, non rispondere.'],
  ailos: ['Manca una stella. Non dirlo ad alta voce, qualcuno sta ancora contando.', 'Dormo di giorno, studio di notte e non capisco mai che pasto sto mangiando.', 'Le sfere girano al contrario da mercoledì. Il Senato ha istituito una commissione.', 'Ho sognato un corridoio che non finiva. Anche il mio vicino. Lo stesso corridoio.', 'Se cadi verso l\'alto, tieniti a una ringhiera e chiama.'],
  velitos: ['Tieniti il cappello. Il mio adesso vive a Bruma.', 'I ponti ondeggiano. È normale. Quando smettono, corri.', 'Mio figlio è di vedetta alla terza stazione. Porta il pane caldo, se passi.', 'Il vento stanotte ha detto un nome. Il mio. Non ho aperto.', 'Le navi volanti non cadono. Atterrano molto in fretta.'],
  aeternus: ['Sei in ritardo. Non so per cosa, ma da queste parti si dice così.', 'L\'orologio grande ha saltato un rintocco. L\'ho sentito nelle ossa.', 'Archivio, corridoio nove, scaffale dodici. Ci lavoro da trent\'anni e non ho mai visto lo scaffale tredici.', 'Compila, firma, data, timbro. Poi puoi morire anche tu.', 'Di notte le statue cambiano posto. Di poco. Quanto basta.'],
};
// verso di ogni creatura: quando si accorge di te, quando sta per colpire, quando cade
const VERSI = {
  lupo: ['ringhio', 'abbaio', 'lamento'], rapace: ['strido', 'strido', 'strido'], strige: ['strido', 'ali', 'strido'], spettro: ['lamento', 'indietro', 'lamento'], eco: ['lamento', 'risucchio', 'lamento'], ombra: ['lamento', 'risucchio', 'ruggito'],
  scoria: ['pietrisco', 'pietrisco', 'pietrisco'], custode: ['pietrisco', 'pietrisco', 'pietrisco'], colosso: ['ruggito', 'pietrisco', 'pietrisco'], granchio: ['molla', 'molla', 'pietrisco'], ingranaggio: ['molla', 'orologio', 'molla'], astrale: ['fata', 'raggio', 'fata'], marea: ['ruggito', 'onda', 'ruggito'], carnefice: ['ruggito', 'orologio', 'ruggito'],
};

export const VITA = {
  gatti: [],
  /* ---------- Popolare una città ---------- */
  zona(G, id) {
    this.via(G);
    this.G = G;
    if (!GENTE[id] || !G.world.S.hub) return;
    const W = G.world,
      n = [2, 4, 7][G.set.q] ?? 5,
      giri = id === 'conflusso' ? [[0, 0, 24], [0, 82, 13], [62, 12, 10]] : [[0, 0, 21]];
    // un passante cammina tra punti liberi di una piazza, si ferma, guarda, riparte
    const punto = c => {
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * TAU,
          r = 7 + Math.random() * (c[2] - 7),
          x = c[0] + Math.sin(a) * r,
          z = c[1] + Math.cos(a) * r;
        if (W.sdf(x, z) < -2 && !W.cols.some(q => !q.off && Math.hypot(q.x - x, q.z - z) < q.r + 1.1) && !G.ents.some(e => e.npc && !e.giro && Math.hypot(e.p.x - x, e.p.z - z) < 2.4)) return [x, z];
      }
      return null;
    };
    for (let i = 0; i < n; i++) {
      const c = giri[id === 'conflusso' ? [0, 0, 1, 0, 2, 0, 1][i] : 0],
        p = punto(c);
      if (!p) continue;
      const nome = i % 2 ? 'una passante' : 'un passante',
        e = G.npc('gente', p[0], p[1], Math.random() * TAU, { mod: `p_${GENTE[id]}_${i % 2 ? 'f' : 'm'}`, scala: 0.95 + Math.random() * 0.1 }, nome, it => this.parla(G, id, it.e), {});
      e.giro = { c, punto, t: 1 + Math.random() * 5, a: null, v: 1.15 + Math.random() * 0.4 };
    }
    // due gatti per piazza: uno nero e uno rosso
    for (const [i, m] of [[0, 'b_gatto_nero'], [1, 'b_gatto_rosso']]) {
      const p = punto(giri[0]);
      if (!p || !G.set.q) continue;
      const rig = build({ kind: 'gatto', mod: m, coat: i ? '#b8682e' : '#2a282e', trim: i ? '#8a4a1e' : '#1a181c', petto: i ? '#e8c8a0' : '#3a383e', occhi: i ? '#8ae08a' : '#ffc83a', collare: i ? '#2f7f94' : '#a83222', tigre: i, fase: i * 2.4 }),
        g = { p: new THREE.Vector3(p[0], W.height(...p), p[1]), yaw: Math.random() * TAU, rig, st: 'sit', t: 3 + Math.random() * 6, sp: 0, punto: () => punto(giri[0]) };
      G.scene.add(rig.group);
      this.gatti.push(g);
      g.i = { x: p[0], z: p[1], r: 1.6, label: 'Accarezza il gatto', fn: () => this.carezza(G, g) };
      G.inter.push(g.i);
    }
  },
  via(G) {
    for (const g of this.gatti) {
      G.scene.remove(g.rig.group);
      g.rig.dispose();
    }
    this.gatti = [];
    this.orma = null;
  },
  async parla(G, id, e) {
    const { UI } = await import('./ui.js'),
      L = VOCI[id];
    this.detto = ((this.detto ?? (Math.random() * L.length) | 0) + 1) % L.length;
    const { CAST } = await import('./story.js');
    CAST.gente = [e.rig.o.mod.endsWith('_f') ? 'Una passante' : 'Un passante', ''];
    return UI.talk(e, d => d.say('gente', L[this.detto], e));
  },
  carezza(G, g) {
    snd.sfx('fusa');
    g.st = 'sit';
    g.t = 6;
    g.a = null;
    g.yaw = Math.atan2(G.P.p.x - g.p.x, G.P.p.z - g.p.z);
    G.fx.emit(g.p.x, g.p.y + 0.6, g.p.z, '#ff9ab0', { n: 10, sp: 0.7, up: 1.2, g: -0.6, life: 1.3, size: 0.1 });
    if (G.P.hp < G.P.max) G.P.hp = Math.min(G.P.max, G.P.hp + G.P.max * 0.1);
  },
  passante(G, e, dt) {
    const g = e.giro,
      P = G.P,
      vicino = dist2(e.p, P.p) < 2.3;
    if (vicino || G.talkE === e) {
      e.sp = damp(e.sp, 0, 8, dt);
      return false;
    }
    if (!g.a) {
      e.sp = damp(e.sp, 0, 8, dt);
      if ((g.t -= dt) < 0) g.a = g.punto(g.c);
      if (!g.a) g.t = 2;
      return true;
    }
    const dx = g.a[0] - e.p.x,
      dz = g.a[1] - e.p.z,
      d = Math.hypot(dx, dz);
    g.k = (g.k || 0) + dt;
    if (d < 0.5 || g.k > 24) {
      g.a = null;
      g.k = 0;
      g.t = 2 + Math.random() * 9;
      e.ry0 = e.yaw;
      return true;
    }
    e.yaw = dampAng(e.yaw, Math.atan2(dx, dz), 3.2, dt);
    e.sp = damp(e.sp, g.v, 4, dt);
    e.p.x += Math.sin(e.yaw) * e.sp * dt;
    e.p.z += Math.cos(e.yaw) * e.sp * dt;
    G.world.solve(e.p, 0.4);
    return true;
  },
  gatto(G, g, dt) {
    if ((g.t -= dt) < 0 && !g.a) {
      g.a = Math.random() < 0.7 ? g.punto() : null;
      g.st = Math.random() < 0.35 ? 'nanna' : 'sit';
      g.t = 5 + Math.random() * 10;
    }
    if (g.a) {
      const dx = g.a[0] - g.p.x,
        dz = g.a[1] - g.p.z,
        d = Math.hypot(dx, dz),
        fugge = dist2(g.p, G.P.p) < 3 && G.P.sp > 5;
      g.yaw = dampAng(g.yaw, Math.atan2(dx, dz), 5, dt);
      g.sp = damp(g.sp, fugge ? 5 : 1.1, 4, dt);
      g.p.x += Math.sin(g.yaw) * g.sp * dt;
      g.p.z += Math.cos(g.yaw) * g.sp * dt;
      G.world.solve(g.p, 0.2);
      if (d < 0.4 || (g.k = (g.k || 0) + dt) > 26) {
        g.a = null;
        g.k = 0;
      }
    } else g.sp = damp(g.sp, 0, 9, dt);
    g.p.y = G.world.height(g.p.x, g.p.z);
    g.i.x = g.p.x;
    g.i.z = g.p.z;
    g.rig.group.position.copy(g.p);
    g.rig.group.rotation.y = g.yaw;
    g.rig.anim({ dt, st: g.a || g.sp > 0.2 ? 'idle' : g.st, sp: g.sp, k: 0 });
  },

  /* ---------- Suoni dei corpi ---------- */
  // pietra sulle strade e nelle piazze, erba altrove, legno sui ponti di Velitos
  terra(W, x, z) {
    if (W.id === 'velitos' && W.shapes.some(s => s.length > 4 && W.sdf(x, z) < 0) && W.roadW(x, z) > 0.6 && !W.shapes.some(s => s.length < 5 && Math.hypot(x - s[0], z - s[1]) < s[2])) return 'legno';
    return W.id === 'cripta' || W.roadW(x, z) > 0.4 ? 'pietra' : 'erba';
  },
  passi(G, dt) {
    const P = G.P,
      [x, z] = this.orma || [P.p.x, P.p.z],
      d = Math.hypot(P.p.x - x, P.p.z - z),
      v = d / Math.max(dt, 0.001);
    this.orma = [P.p.x, P.p.z];
    if (G.mode !== 'play' || P.st === 'roll' || P.st === 'dash' || v < 0.8 || v > 22) return (this.falcata = 0.4);
    if ((this.falcata -= d) > 0) return;
    if (G.monta?.()) {
      this.falcata = 2.6;
      return snd.sfx('zampe');
    }
    this.falcata = v > 5 ? 1.75 : 1.05;
    snd.passo(this.terra(G.world, P.p.x, P.p.z), v > 5 ? 1 : 0.65);
  },
  versi(G, dt) {
    this.fiato = (this.fiato || 0) - dt;
    for (const e of G.ents) {
      if (e.team !== 1) continue;
      const L = VERSI[e.id];
      if (!L) continue;
      const q = e.st === 'die' ? 3 : e.st === 'wind' ? 2 : e.aggro ? 1 : 0;
      if (q === e.voce) continue;
      const prima = e.voce;
      e.voce = q;
      if (dist2(e.p, G.P.p) > 24 || (this.fiato > 0 && q < 3)) continue;
      if (q === 3 || (q === 1 && !prima) || (q === 2 && Math.random() < 0.4)) {
        this.fiato = 0.7;
        snd.sfx(L[q - 1]);
      }
    }
  },
  update(G, dt) {
    for (const g of this.gatti) this.gatto(G, g, dt);
    this.passi(G, dt);
    this.versi(G, dt);
    for (const [x, y, z, c] of G.world.fonti || [])
      if (Math.hypot(x - G.P.p.x, z - G.P.p.z) < 34 && Math.random() < dt * 26) {
        const a = Math.random() * TAU;
        G.fx.emit(x, y, z, c, { n: 2, sp: 0.5, up: 3.2, g: 9.5, life: 1.1, size: 0.075, spread: 0.12, dir: V.set(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7) });
        G.fx.emit(x + Math.sin(a) * 2.4, y - 2.5, z + Math.cos(a) * 2.4, c, { n: 2, sp: 0.8, up: 1.1, g: 6, life: 0.45, size: 0.06, spread: 0.3 });
      }
  },

  /* ---------- Varco e ritratti ---------- */
  // un buco nelle fronde che coprono il protagonista
  apri(G, U, c) {
    c.updateMatrixWorld();
    const { w, h } = G.post,
      d = V.copy(G.camT).setY(G.camT.y - 0.75).applyMatrix4(c.matrixWorldInverse).z;
    V.applyMatrix4(c.projectionMatrix);
    U.vedi.value.set((V.x * 0.5 + 0.5) * w, (V.y * 0.5 + 0.5) * h, ((1.45 * c.projectionMatrix.elements[5]) / -d) * h * 0.5, -d - 1.1);
    U.vediY.value = G.P.p.y + 1.25;
  },
  foto: {},
  // ritratto dal vero: si scatta mentre lo schermo di caricamento copre il gioco
  scatta(G, e, k) {
    const c = G.cam,
      r = e.rig,
      s = r.o.h || 1,
      cv = G.r.domElement;
    const vis = G.ents.map(x => [x.rig.group, x.rig.group.visible]);
    for (const [g] of vis) g.visible = g === r.group;
    r.group.position.copy(e.p);
    r.group.rotation.y = e.yaw;
    for (let i = 0; i < 12; i++) r.anim({ dt: 0.05, st: 'idle', sp: 0, k: 0 });
    r.group.updateMatrixWorld(true);
    const osso = r.group.getObjectByName('head'),
      T = osso ? osso.getWorldPosition(new THREE.Vector3()).setY(osso.getWorldPosition(V).y + 0.07 * s) : new THREE.Vector3(e.p.x, e.p.y + 1.62 * s, e.p.z),
      a = e.yaw + 0.42,
      f = c.fov,
      as = c.aspect;
    c.fov = as < 1 ? (Math.atan(Math.tan(0.157) / as) * 360) / Math.PI : 18;
    c.updateProjectionMatrix();
    c.position.set(T.x + Math.sin(a) * 1.75 * s, T.y + 0.06, T.z + Math.cos(a) * 1.75 * s);
    c.lookAt(T.x, T.y - 0.045 * s, T.z);
    const F = G.post.fin.uniforms,
      fa = F.fade.value;
    F.fade.value = 1;
    G.post.render(G.scene, c);
    const q = document.createElement('canvas');
    q.width = q.height = 176;
    const l = Math.min(cv.width, cv.height);
    q.getContext('2d').drawImage(cv, (cv.width - l) / 2, (cv.height - l) / 2, l, l, 0, 0, 176, 176);
    this.foto[k] = q.toDataURL('image/jpeg', 0.86);
    F.fade.value = fa;
    c.fov = f;
    c.aspect = as;
    c.updateProjectionMatrix();
    for (const [g, v] of vis) g.visible = v;
  },
};
