// Arti del combattimento: equilibrio ed esecuzioni, colpo caricato, Furia, nemici scelti,
// Squarci d'Ombra, cavalcatura e controller. Si innesta su G con piccoli richiami da game.js.
import { THREE, TAU, clamp, damp, lerp, angDiff, dist2 } from './core.js';
import { G } from './game.js';
import { glow, star, crackMat, Particles } from './gfx.js';
import { build, Kit } from './models.js';
import { CLASSES, FOES, RAR, genItem, money } from './data.js';
import * as snd from './audio.js';
import { UI } from './ui.js';
import { ZONES } from './world.js';

const V = new THREE.Vector3(), W2 = new THREE.Vector3(), pick = a => a[Math.random() * a.length | 0];
const dir = a => new THREE.Vector3(Math.sin(a), 0, Math.cos(a));

/* ---------- Tratti dei nemici scelti ---------- */
export const TRAITS = {
  ardente: { n: 'Ardente', c: '#ff7a2a', tick: 1.7, up(e) { G.zone({ x: e.p.x, z: e.p.z, r: 2.1, delay: .7, live: 2.6, tick: .55, dmg: e.dmg * .35, src: e, c: '#ff7a2a' }); } },
  vorace: { n: 'Vorace', c: '#e0304a', hit(e, d) { e.hp = Math.min(e.max, e.hp + d * 2.2); G.fx.emit(e.p.x, e.p.y + 1.4, e.p.z, '#e0304a', { n: 16, sp: 2, g: -3 }); } },
  fulminante: { n: 'Fulminante', c: '#ffe45a', sp: 1.35, cd: .62 },
  glaciale: { n: 'Glaciale', c: '#9fe0ff', hit() { G.P.chill = 2.2; } },
  inflessibile: { n: 'Inflessibile', c: '#b8bcc8', po: 1.7, arm: .6 },
  duplice: { n: 'Duplice', c: '#b06aff', die(e) { for (let k = 0; k < 2; k++) { const a = Math.random() * TAU, m = G.foe(e.id, e.p.x + Math.sin(a) * 1.6, e.p.z + Math.cos(a) * 1.6, { aggro: 1, lvl: Math.max(1, e.lvl - 1.5) }); m.hp = m.max = Math.round(m.max * .6); } } }
};

/* ---------- Doni degli Squarci ---------- */
export const BOONS = {
  lama: ['Lama fremente', '+22% a tutti i danni', '#ff9a5a'], sangue: ['Patto di sangue', 'I colpi ti restituiscono il 4% del danno come vita', '#e0304a'],
  scia: ['Scia di brace', 'La schivata lascia una striscia di fuoco', '#ff7a2a'], ira: ['Ira crescente', 'La Furia si carica al doppio della velocità', '#ffb050'],
  occhio: ['Occhio del falco', '+16% di colpo critico', '#ffd76a'], egida: ['Egida', 'Ogni ondata comincia con uno scudo', '#8fb4ff'],
  tempra: ['Tempra antica', '+30% di vita massima e guarigione completa', '#8ae08a'], maglio: ['Maglio', 'Rompi l\'equilibrio dei nemici molto più in fretta', '#d9b45a'],
  tuono: ['Tuono', 'I colpi critici scaricano un fulmine sui nemici vicini', '#a8d8ff'], fretta: ['Fretta', 'Le abilità si ricaricano il 30% prima', '#b0a0ff']
};
const POOL = { vulcan: ['scoria', 'maglio', 'velato', 'officiante'], celestus: ['lanciere', 'spettro', 'officiante', 'velato'], oceanus: ['granchio', 'corsaro', 'pistolero', 'velato'], ailos: ['custode', 'astrale', 'lupo', 'officiante'], velitos: ['rapace', 'predone', 'lupo', 'officiante'], aeternus: ['ingranaggio', 'battito', 'spettro', 'officiante'] };
export const ULT = { guerriero: ['Giudizio del ferro', '#ffb050'], arcanista: ['Caduta delle stelle', '#b8a0ff'], ombra: ['Mille lame', '#c08aff'], chierico: ['Alba di Solaria', '#ffe9a0'] };
const TIPS = {
  carica: ['Colpo caricato', 'Tieni premuto l\'attacco e rilascia: rompe gli scudi e scuote l\'equilibrio.'],
  schiva: ['Schivata perfetta', 'Schiva all\'ultimo istante: il tempo rallenta e il colpo dopo è devastante.'],
  equilibrio: ['Equilibrio', 'La barra gialla sotto la vita: riempila con parate e colpi pesanti, poi premi E per l\'esecuzione.'],
  furia: ['Furia pronta', 'Premi X per scatenare la tecnica suprema della tua classe.'],
  scelto: ['Nemico scelto', 'Il nome colorato indica il suo tratto. Vale più esperienza e bottino.'],
  monta: ['Cavalcatura', 'Premi H per chiamare il Lupo delle brume e attraversare i settori in fretta.']
};

export const ARTS = {
  slow: 0, ult: null, exec: null, combo: 0, comboT: 0, rift: null, boon: {}, tipT: 0,

  init() {
    G.puff = new Particles(320, true); G.scene.add(G.puff.mesh);
    this.stars = Array.from({ length: 10 }, () => { const s = star(); s.userData.t = 1; G.scene.add(s); return s; });
    this.cracks = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), crackMat()); m.visible = false; m.userData.t = 1; m.renderOrder = 1; G.scene.add(m); return m; });
    this.glint = star(); this.glint.material.color.set('#fff2c0'); G.scene.add(this.glint); this.glintT = 0;
  },
  // promemoria mostrato una volta sola per partita
  tip(k) { const S = G.S; if (!S || G.fast || this.tipT > 0) return; S.tips ||= {}; if (S.tips[k]) return; S.tips[k] = 1; this.tipT = 7; UI.tip(...TIPS[k]); },

  /* ---------- Effetti ---------- */
  spark(x, y, z, c, s = 1.6) { const m = this.stars.find(s => s.userData.t >= 1) || this.stars[0]; m.position.set(x, y, z); m.userData.t = 0; m.userData.s = s; m.material.color.set(c).multiplyScalar(1.15); m.material.rotation = Math.random() * 6; m.visible = true; m.scale.setScalar(.01); },
  crack(x, z, r, c) { const m = this.cracks.reduce((a, b) => a.userData.t > b.userData.t ? a : b), u = m.material.uniforms; m.position.set(x, G.world.height(x, z) + .07, z); m.scale.set(r, 1, r); m.rotation.y = Math.random() * 6; u.c.value.set(c); u.sd.value = Math.random() * 50; u.k.value = 0; m.userData.t = 0; m.visible = true; },
  dust(x, y, z, n = 8, s = 1, c = null) { const Z = G.world.Z; G.puff.emit(x, y, z, c || Z.road, { n, sp: 3.4 * s, up: 1.1 * s, life: .8, size: .42 * s, g: -.5, spread: .3 * s }); },

  /* ---------- Equilibrio ed esecuzione ---------- */
  poise(e, n) {
    if (e.st === 'die' || e.broken || e.hp <= 0) return; if (this.boon.maglio) n *= 1.6; e.poM ||= (e.boss ? 360 : e.elite ? 140 : 66) * (TRAITS[e.trait]?.po || 1); e.po = (e.po || 0) + n; e.poT = 2.6;
    if (e.po > e.poM * .5) this.tip('equilibrio'); if (e.po < e.poM) return;
    e.po = 0; e.broken = 1; e.fire = null; e.stun = e.boss ? 4.6 : 3.4; e.st = 'stun'; e.k = 0; G.stop = .14; G.shake = Math.max(G.shake, .4); snd.sfx('rotto'); UI.num(e, 'Equilibrio spezzato!', '#ffd76a', 1); for (const z of G.zonesFx) if (z.src === e && !z.fired) z.done = 1;
    const h = 1.3 * (e.D.m.h || 1); this.spark(e.p.x, e.p.y + h, e.p.z, '#ffe08a', 4); G.fx.emit(e.p.x, e.p.y + h, e.p.z, '#ffe08a', { n: 46, sp: 8 });
  },
  // nemico spezzato a portata di mano
  victim() { const P = G.P; if (!P || G.mode !== 'play' || this.exec || P.st === 'die') return null; let b = null, bd = 3.4; for (const e of G.ents) if (e.broken && e.st === 'stun' && e.team === 1) { const d = dist2(e.p, P.p) - e.r; if (d < bd) { b = e; bd = d; } } return b; },
  execute(e) {
    const P = G.P, a = Math.atan2(e.p.x - P.p.x, e.p.z - P.p.z), d = e.r + 1.35; this.unmount(); P.p.set(e.p.x - Math.sin(a) * d, P.p.y, e.p.z - Math.cos(a) * d); G.world.solve(P.p, .4); P.yaw = a; P.inv = G.time + 1.6; P.dance = null; P.hv = null; G.act(P, 'atk', 1.15, 2); P.did = 1; P.queue = 0; this.exec = { e, t: 0, done: 0, a: G.yaw }; e.stun = Math.max(e.stun, 1.4); snd.sfx('swing');
  },
  execUp(dt) {
    const x = this.exec; if (!x) return; const P = G.P, e = x.e; x.t += dt; if (!x.done && (P.k > .44 || P.st !== 'atk')) {
      x.done = 1; const st = G.stats(), h = 1.2 * (e.D.m.h || 1), dm = e.boss ? Math.min(e.max * .065, st.dmg * 8) : st.dmg * 8; G.slash(P, 3, 1.1, '#fff0c0'); G.slash(P, 3.4, -.2, ULT[G.S.cls][1], 1); this.spark(e.p.x, e.p.y + h, e.p.z, '#ffd9a0', 2.8); G.fx.emit(e.p.x, e.p.y + h, e.p.z, e.D.c || '#e0304a', { n: 70, sp: 10 }); this.crack(e.p.x, e.p.z, 3.2, '#ffd08a'); e.broken = 0; G.hurt(e, dm, { pl: 1, crit: 100, from: P.p, po: 0 }); if (e.st !== 'die') { e.st = 'hit'; e.k = 0; e.dur = .5; } G.stop = .16; G.shake = .5; snd.sfx('esec'); P.hp = Math.min(P.max, P.hp + P.max * .12); this.furia(14); UI.num(P, '+' + Math.round(P.max * .12), '#9aff9a');
    }
    if (x.t > 1.2 || P.st === 'die') this.exec = null;
  },

  /* ---------- Colpo caricato ---------- */
  chargeUp(P, dt) {
    if (this.hold && G.mode === 'play' && !UI.open && G.time - this.hold > .3 && (P.st === 'idle' && !G.blocking() || P.st === 'atk' && P.did && P.k > .62 && !P.hv)) { this.unmount(); G.act(P, 'charge', .85); P.queue = 0; P.full = 0; }
    if (P.st !== 'charge') return; if (G.lock || P.sp < .5) { const t = G.aim(CLASSES[G.S.cls].ranged ? 20 : 7); if (t) P.yaw = Math.atan2(t.p.x - P.p.x, t.p.z - P.p.z); }
    const c = ULT[G.S.cls][1], k = clamp(P.k); if (Math.random() < dt * 60) { const a = Math.random() * TAU, r = 1.6 * (1.1 - k); G.fx.emit(P.p.x + Math.sin(a) * r, P.p.y + .3 + Math.random() * 1.8, P.p.z + Math.cos(a) * r, c, { n: 1, sp: .2, up: .6, g: -2, life: .4, size: .16, spread: .05 }); }
    if (k >= 1 && !P.full) { P.full = 1; snd.sfx('carico'); P.fl = 1; this.spark(P.p.x, P.p.y + 1.9, P.p.z, c, 2.4); }
    if (!this.hold) { const r = P.k; if (r < .22) { P.st = 'idle'; return; } G.act(P, 'atk', .5, 2); P.hv = clamp(r); snd.sfx('swing'); }
  },
  heavy(P, st) {
    const h = P.hv, C = CLASSES[G.S.cls], c = ULT[G.S.cls][1], d = st.dmg * st.base * lerp(1.7, 3.3, h), o = { pl: 1, hv: 1, kb: 6 + h * 4, po: lerp(26, 62, h), stun: h >= 1 ? .9 : 0 }; P.hv = null; const f = dir(P.yaw);
    if (C.ranged) { G.shot(P, P.tgt ? V.set(P.tgt.p.x - P.p.x, .3, P.tgt.p.z - P.p.z).normalize().clone() : f, { c, dmg: d, sp: 26, s: 1.4 + h, r: .9 + h * .5, pierce: 1, life: 1.1, o: { hv: 1, po: o.po, kb: o.kb } }); G.shake = .2; snd.sfx('cast'); return; }
    G.slash(P, C.reach + 1.6, .2, c); G.slash(P, C.reach + 1.2, 1.2, '#fff0d0', 1); const n = G.arc(P, C.reach + 1.3, 1.45, d, o); this.crack(P.p.x + f.x * 1.9, P.p.z + f.z * 1.9, 1.5 + h, c); this.dust(P.p.x + f.x * 1.9, P.p.y + .2, P.p.z + f.z * 1.9, 9, 1 + h * .4); G.shake = Math.max(G.shake, .2 + h * .25); if (h >= 1 || n) snd.sfx('boom'); if (n) this.furia(5);
  },

  /* ---------- Furia ---------- */
  furia(n) { const P = G.P; if (!P || this.ult) return; if (this.boon.ira) n *= 2; const o = P.fu || 0; P.fu = clamp(o + n, 0, 100); if (o < 100 && P.fu >= 100) { snd.sfx('carico'); this.tip('furia'); } },
  unleash() {
    const P = G.P; if (!P || G.mode !== 'play' || UI.open || this.ult || this.exec || P.st === 'die') return; if ((P.fu || 0) < 100) return UI.toast('La Furia non è ancora piena'); this.unmount(); P.fu = 0; P.dance = null; P.hv = null; const c = G.S.cls, [n, col] = ULT[c]; this.ult = { t: 0, c, col, a: G.yaw, s: 0 }; P.inv = G.time + 3.4; G.act(P, 'cast', 1.1); snd.sfx('ult'); UI.ultName(n); G.fx.emit(P.p.x, P.p.y + 1, P.p.z, col, { n: 90, sp: 5, up: 3, g: -2, life: 1.4 });
  },
  ultUp(dt) {
    const u = this.ult; if (!u) return; const P = G.P, st = G.stats(), pw = st.dmg * st.abil; u.t += dt; const near = R => G.foes().filter(e => dist2(e.p, P.p) < R), po = { pl: 1, hv: 1, po: 40, stun: 1.4, ult: 1 };
    if (u.s === 0 && u.t > .85) {
      u.s = 1; const t = G.aim(18); G.shake = .5; if (u.c === 'guerriero') { u.to = t ? t.p.clone() : P.p.clone().addScaledVector(dir(P.yaw), 5); u.from = P.p.clone(); G.act(P, 'atk', .75, 2); P.did = 1; }
      if (u.c === 'arcanista') { u.n = 0; G.act(P, 'cast', 2); }
      if (u.c === 'ombra') { u.n = 0; }
      if (u.c === 'chierico') { G.act(P, 'cast', 1.2); G.zone({ x: P.p.x, z: P.p.z, r: 9, delay: .15, live: 8, tick: .5, dmg: pw * .5, team: 0, c: '#ffe08a', pl: { pl: 1, kb: 0, po: 8 }, heal: P.max * .03, holy: 1 }); G.blast(P.p, 17, 0, pw * 5, po); P.hp = P.max; P.shield = P.shieldM = P.max * .5; P.buff.scudo = 14; for (const e of G.ents) if (e.comp && e.st !== 'die') e.hp = e.max; for (const e of near(17)) { G.zone({ x: e.p.x, z: e.p.z, r: 2, delay: .25, dmg: 0, team: 0, c: '#fff0a0', burst: 1, star: 1 }); this.crack(e.p.x, e.p.z, 2.4, '#ffe08a'); } snd.sfx('seal'); }
    }
    if (u.s === 1) {
      if (u.c === 'guerriero') { const k = clamp((u.t - .85) / .36); P.p.lerpVectors(u.from, u.to, k); G.world.solve(P.p, .4); P.air = Math.sin(k * Math.PI) * 3.6; if (k >= 1) { P.air = 0; u.s = 2; u.t0 = u.t; for (const [r, d, m] of [[4.5, .02, 4.2], [8, .22, 2.4], [12, .42, 1.6]]) G.zone({ x: P.p.x, z: P.p.z, r, delay: d, dmg: pw * m, team: 0, c: '#ffb050', pl: { ...po, kb: 9 }, burst: 1, sfx: 'boom' }); this.crack(P.p.x, P.p.z, 7, '#ff9a3a'); this.dust(P.p.x, P.p.y + .3, P.p.z, 34, 2); G.shake = 1; G.stop = .12; P.buff.grido = Math.max(P.buff.grido || 0, 8); } }
      else if (u.c === 'arcanista') { if (u.t > .9 + u.n * .12) { u.n++; const l = near(24), e = l[u.n % Math.max(1, l.length)], a = Math.random() * TAU, r = Math.random() * 9, x = e ? e.p.x + (Math.random() - .5) * 1.6 : P.p.x + Math.sin(a) * r, z = e ? e.p.z + (Math.random() - .5) * 1.6 : P.p.z + Math.cos(a) * r; G.zone({ x, z, r: 3, delay: .42, dmg: pw * 1.9, team: 0, c: u.n % 2 ? '#b8a0ff' : '#8fd0ff', pl: { pl: 1, hv: 1, po: 12, stun: .5, ult: 1 }, burst: 1, star: 1, crack: 1, sfx: u.n % 2 ? 'boom' : 'ice' }); } if (u.n > 15) { u.s = 2; u.t0 = u.t; } }
      else if (u.c === 'ombra') { if (u.t > .9 + u.n * .085) { u.n++; const l = near(18); if (l.length) { const e = l[u.n % l.length], a = Math.random() * TAU; G.fx.emit(P.p.x, P.p.y + 1, P.p.z, '#9a6aff', { n: 14, sp: 2, g: 0 }); P.p.set(e.p.x + Math.sin(a) * (e.r + 1), 0, e.p.z + Math.cos(a) * (e.r + 1)); G.world.solve(P.p, .4); P.p.y = G.world.height(P.p.x, P.p.z); P.yaw = a + Math.PI; G.act(P, 'atk', .3, u.n % 3); P.did = 1; G.slash(P, 2.8, (Math.random() - .5) * 2, u.n % 2 ? '#c08aff' : '#f0e0ff', u.n % 2); this.spark(e.p.x, e.p.y + 1.1, e.p.z, '#d0a8ff', 2); G.hurt(e, pw * .95, { pl: 1, crit: 20, from: P.p, po: 7, kb: .5, ult: 1 }); snd.sfx('swing'); } } if (u.n > 17) { u.s = 2; u.t0 = u.t; for (const e of near(18)) { this.crack(e.p.x, e.p.z, 2, '#b06aff'); G.hurt(e, pw * 2, po); } snd.sfx('boom'); G.shake = .7; } }
      else { u.s = 2; u.t0 = u.t; }
    }
    if (u.s === 2 && u.t > u.t0 + .55) { this.ult = null; P.air = 0; P.inv = G.time + .5; }
  },

  /* ---------- Richiami dal ciclo di gioco ---------- */
  // moltiplicatore del tempo per i nemici
  rate() { return this.ult ? this.ult.s < 1 ? .04 : .3 : this.exec ? .12 : this.slow > 0 ? .2 : 1; },
  perfect(P, src) { P.pd = 1; this.slow = 1.15; P.cnt = G.time + 2.4; this.furia(12); snd.sfx('perfetta'); UI.num(P, 'Schivata perfetta', '#a8e0ff', 1); this.spark(P.p.x, P.p.y + 1.1, P.p.z, '#a8e0ff', 3); if (src?.team === 1) this.poise(src, 14); P.vig = Math.min(G.stats().vig, P.vig + 18); },
  // danno inflitto dal giocatore: ritorna il danno corretto
  deal(e, dmg, o) {
    const P = G.P, S = G.S; this.comboT = 3; if (!o.dot) { this.combo++; this.furia(o.ult || o.holy ? 0 : .9); } if (this.boon.lama) dmg *= 1.22; if (P.cnt > G.time && !o.dot && !o.ult) { dmg *= 1.8; P.cnt = 0; UI.num(e, 'Contrattacco', '#a8e0ff'); this.poise(e, 26); G.stop = .08; } if (o.ult && e.boss) dmg *= .6; if (e.broken) dmg *= 1.3; else if (!o.hv && TRAITS[e.trait]?.arm) dmg *= TRAITS[e.trait].arm;
    if (e.D.m.off === 'scudo' && !e.broken && !o.hv && !o.dot && o.from && ['idle', 'wind'].includes(e.st) && Math.abs(angDiff(e.yaw, Math.atan2(o.from.x - e.p.x, o.from.z - e.p.z))) < 1) { dmg *= .35; UI.num(e, 'Scudo', '#c8ccd8'); snd.sfx('block'); this.tip('carica'); }
    if (this.boon.sangue) P.hp = Math.min(P.max, P.hp + dmg * .04); return dmg;
  },
  dealt(e, dmg, crit, o) {
    const h = Math.min(2.4, 1.15 * (e.D?.m.h || 1)); if (o.dot) return; this.spark(e.p.x + (Math.random() - .5) * .3, e.p.y + h, e.p.z + (Math.random() - .5) * .3, crit ? '#ffd23a' : '#fff0d8', o.hv ? 3 : crit ? 2.6 : 1.5); this.poise(e, o.po ?? 9);
    if (crit && this.boon.tuono && !o.tn) for (const t of G.foes().filter(t => t !== e && dist2(t.p, e.p) < 7).slice(0, 3)) { G.hurt(t, dmg * .5, { pl: 1, tn: 1, crit: -999, from: e.p, po: 5 }); for (let k = 0; k < 9; k++) { const q = k / 8; G.fx.emit(lerp(e.p.x, t.p.x, q) + (Math.random() - .5) * .5, lerp(e.p.y, t.p.y, q) + 1.2 + (Math.random() - .5) * .5, lerp(e.p.z, t.p.z, q) + (Math.random() - .5) * .5, '#a8d8ff', { n: 2, sp: .5, up: 0, g: 0, life: .3, size: .2, spread: .05 }); } }
  },
  hitBy(src, dmg) { this.furia(3); this.combo = 0; TRAITS[src?.trait]?.hit?.(src, dmg); this.unmount(); },
  born(e, o) { const S = G.S; if (e.boss) return; if (!e.elite && !o.tag && !o.aggro && S && S.frag.length && Math.random() < .07) { e.elite = 1; e.r *= 1.2; e.rig.group.scale.multiplyScalar(1.22); e.hp = e.max = Math.round(e.max * 2); e.dmg *= 1.15; } if (e.elite) { e.trait = o.trait || pick(Object.keys(TRAITS)); const T = TRAITS[e.trait]; e.aura = glow(T.c, 3.2 * (e.D.m.h || 1), .34); e.aura.position.y = 1; e.rig.group.add(e.aura); } },
  slain(e) { this.furia(e.elite ? 12 : 3); TRAITS[e.trait]?.die?.(e); this.dust(e.p.x, e.p.y + .5, e.p.z, 8, 1, '#4a3f55'); },
  foeUp(e, dt) {
    if (e.poT > 0) e.poT -= dt; else if (e.po > 0) e.po = Math.max(0, e.po - 14 * dt); if (e.broken && e.st !== 'stun') e.broken = 0; if (e.aura) e.aura.material.opacity = .26 + .1 * Math.sin(G.time * 4); const T = TRAITS[e.trait]; if (T && e.aggro && G.mode === 'play') { this.tip('scelto'); if (T.tick) { e.trT = (e.trT ?? T.tick) - dt; if (e.trT < 0) { e.trT = T.tick; T.up(e); } } }
    // lampo che annuncia il colpo: il momento giusto per parare
    if (e.st === 'wind' && !e.gl && (1 - e.k) * e.dur < .26 && dist2(e.p, G.P.p) < 12) { e.gl = 1; e.rig.hand(V); this.glint.position.copy(V); this.glint.position.y += .25 * (e.D.m.h || 1); this.glint.userData.s = 1.3 * (e.D.m.h || 1); this.glintT = .26; snd.sfx('lampo'); } else if (e.st !== 'wind') e.gl = 0;
  },
  update(dt, dt0) {
    const P = G.P; this.slow = Math.max(0, this.slow - dt0); this.tipT -= dt0; if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (P.chill > 0) { P.chill -= dt; if (Math.random() < dt * 12) G.fx.emit(P.p.x, P.p.y + 1, P.p.z, '#9fe0ff', { n: 1, sp: .6, g: 0 }); }
    for (const s of this.stars) if (s.userData.t < 1) { const t = s.userData.t += dt0 * 6.5; s.scale.setScalar(s.userData.s * (.5 + .7 * Math.min(1, t * 2.4))); s.material.opacity = 1 - t * t; if (t >= 1) s.visible = false; }
    for (const m of this.cracks) if (m.userData.t < 1) { m.userData.t += dt / 6; m.material.uniforms.k.value = m.userData.t; if (m.userData.t >= 1) m.visible = false; }
    if (this.glintT > 0) { this.glintT -= dt0; const q = Math.sin(clamp(this.glintT / .26) * Math.PI); this.glint.visible = true; this.glint.scale.setScalar(this.glint.userData.s * q + .01); this.glint.material.rotation += dt0 * 5; } else this.glint.visible = false;
    G.puff.update(dt); this.execUp(dt); this.ultUp(dt); this.riftUp(dt); if (P.st === 'roll' && this.boon.scia && G.time > (P.sciaT || 0)) { P.sciaT = G.time + .11; G.zone({ x: P.p.x, z: P.p.z, r: 1.4, delay: .05, live: 2.4, tick: .5, dmg: G.stats().dmg * .4, team: 0, c: '#ff7a2a', pl: { pl: 1, dot: 1, kb: 0 } }); }
    if (this.mount) this.mountUp(P, dt); if (G.S.main >= 6 && G.mode === 'play' && G.zoneId !== 'cripta' && G.S.t > 5 && !this.rift) this.tip('monta');
    const g = G.world.grass?.material.userData.u.uPush.value; if (g) { let i = 0; for (const e of G.ents) { if (i > 7) break; if (e.st === 'die' || dist2(e.p, P.p) > 24) continue; const r = this.mount && e === P ? 1.5 : e.r + .75; g[i++].set(e.p.x, e.p.z, r, 1); } for (; i < 8; i++) g[i].w = 0; }
    const X = G.post.fin.uniforms, sl = this.slow > .12 && !this.ult; X.sat.value = damp(X.sat.value, sl ? .45 : 1.12, 9, dt0); X.warp.value = damp(X.warp.value, sl ? .34 : this.ult && this.ult.s < 1 ? .5 : P.st === 'dash' ? .3 : 0, 9, dt0);
  },
  // inquadrature di esecuzione e Furia; ritorna true se comanda lei
  camera(dt, c) {
    const P = G.P, x = this.exec, u = this.ult; if (!x && !(u && u.s < 1)) return false; let f, a, r, h, y; if (x) { a = P.yaw + 1.15 - x.t * .28; r = 2.9 + x.e.r * 1.5; y = 1.05; h = .95; f = V.copy(P.p).lerp(x.e.p, .5); } else { const q = clamp(u.t / .85); a = P.yaw + .55 - q * .9; r = lerp(2.6, 3.6, q); h = lerp(.65, 1.5, q); y = 1.25; f = V.copy(P.p); }
    f.y += y; W2.set(f.x + Math.sin(a) * r, f.y + h - .5, f.z + Math.cos(a) * r); W2.y = Math.max(W2.y, G.world.height(W2.x, W2.z) + .4); G.camP.lerp(W2, 1 - Math.exp(-9 * dt)); G.camT.lerp(f, 1 - Math.exp(-12 * dt)); c.position.copy(G.camP); if (G.shake > .002) { G.shake *= Math.exp(-6 * dt); c.position.x += (Math.random() - .5) * G.shake; c.position.y += (Math.random() - .5) * G.shake; } c.lookAt(G.camT); return true;
  },

  /* ---------- Cavalcatura ---------- */
  ride() {
    const P = G.P; if (this.mount) return this.unmount(); if (!P || G.mode !== 'play' || UI.open || P.st !== 'idle') return; if (G.S.main < 6) return UI.toast('Nessuna cavalcatura, per ora'); if (G.zoneId === 'cripta') return UI.toast('Il lupo non scende nella Cripta'); if (G.fight > 0) return UI.toast('Non durante uno scontro');
    const r = this.mount = build({ kind: 'wolf', mod: 'b_lupo_sella', h: 1.75, coat: '#cfd4dc', trim: '#6d7688', eyes: '#ffd76a', spike: '#8fa8d8', saddle: '#8e2f1e' }); G.scene.add(r.group); r.group.position.copy(P.p); this.dust(P.p.x, P.p.y + .4, P.p.z, 16, 1.4, '#cfd4e8'); snd.sfx('ululato'); this.stepT = 0;
  },
  unmount() { const m = this.mount; if (!m) return; const p = m.group.position; if (G.P) { this.dust(p.x, p.y + .4, p.z, 12, 1.2, '#cfd4e8'); G.P.air = 0; } G.scene.remove(m.group); m.dispose(); this.mount = null; },
  mountUp(P, dt) { const m = this.mount; if (G.fight > 0 && G.foes().some(e => e.aggro && dist2(e.p, P.p) < 9)) return this.unmount(); m.group.position.copy(P.p); m.group.rotation.y = P.yaw; m.anim({ dt, st: 'idle', k: 0, sp: Math.min(7, P.sp * .55) }); P.air = .78 + Math.sin(m.ph * 2) * .05 * clamp(P.sp / 6); if (P.sp > 6 && (this.stepT -= dt) < 0) { this.stepT = .16; this.dust(P.p.x - Math.sin(P.yaw), P.p.y + .1, P.p.z - Math.cos(P.yaw), 2, .8); } },

  /* ---------- Squarci d'Ombra: ondate senza fine nelle arene dei settori liberati ---------- */
  zone(id) {
    this.unmount(); this.exec = this.ult = null; this.slow = 0; this.combo = 0; this.hold = 0; if (this.rift) this.riftEnd(true); const A = G.world.S.arena, S = G.S; if (!POOL[id] || !A) return;
    const g = new THREE.Group(), k = new Kit(); k.tor(1.7, .11, 0, 2.1, 0, { c: '#b06aff', e: 1.6, s: 7 }).tor(1.35, .05, 0, 2.1, 0, { c: '#ffd58a', e: 1.2, s: 40 }); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; k.rock(.2 + (i % 3) * .1, Math.sin(a) * 2.2, .1, Math.cos(a) * 1.1, { c: '#2b2140' }); } const ring = k.mesh(); g.add(ring); const core = glow('#9a4dff', 5, .75); core.position.y = 2.1; g.add(core); g.position.copy(G.world.p(A[0], A[1])); G.world.g.add(g);
    this.gate = { g, ring, core }; G.thing('squarcio', A[0], A[1], { m: g, r: 3.4, label: 'Entra nello Squarcio d\'Ombra', show: () => this.open(id), fn: () => UI.talk(null, async d => { const b = S.rift?.[id] || 0; await d.say('voce', 'L\'aria è strappata. Dentro lo Squarcio le ombre tornano a ondate, sempre più forti, e lasciano doni a chi resiste.' + (b ? ` Il tuo primato qui è ${b} ${b === 1 ? 'ondata' : 'ondate'}.` : '')); if (await d.ask(['Entra nello Squarcio.', 'Non ora.']) === 0) setTimeout(() => this.riftStart(id), 60); }) });
  },
  open(id) { return !this.rift && G.S.frag.includes(id) && (G.S.q[id] || 0) >= 3 && !G.bossE; },
  riftStart(id) { const A = G.world.S.arena, g = G.gateV; this.rift = { id, n: 0, A, t: 1.2, st: 'pausa', loot: 0 }; this.boon = {}; if (g) { g.inside = 1; g.open = false; g.v.visible = true; } for (const e of G.foes()) e.aggro = 0; UI.banner('Squarcio d\'Ombra', 'Resisti alle ondate. Ogni ondata vinta porta un dono.'); snd.sfx('seal'); snd.setCombat(1); UI.dirty = 1; },
  riftWave() {
    const R = this.rift, n = ++R.n, A = R.A, L = G.zlvl() + (n - 1) * .75, c = Math.min(3 + (n * .6 | 0), 7), P = G.P; R.st = 'lotta'; UI.banner(`Ondata ${n}`, n % 5 === 0 ? 'Un campione dell\'Ombra si fa avanti' : ''); snd.sfx('bad'); if (this.boon.egida) { P.shield = P.shieldM = P.max * .35; P.buff.scudo = 40; }
    for (let i = 0; i < c; i++) { const a = i * TAU / c + n, el = n % 5 === 0 ? i < 2 : n % 2 === 0 && i === 0, x = A[0] + Math.sin(a) * A[2] * .66, z = A[1] + Math.cos(a) * A[2] * .66, e = G.foe(pick(POOL[R.id]), x, z, { aggro: 1, lvl: L, elite: el ? 1 : 0, tag: 'squarcio' }); if (n % 5 === 0 && i === 0) { e.hp = e.max = Math.round(e.max * 1.7); e.n = 'Campione dell\'Ombra'; } this.dust(x, e.p.y + .6, z, 10, 1.3, '#3a2458'); }
  },
  riftUp(dt) {
    const R = this.rift, g = this.gate; if (g && G.world.S.arena) { const on = this.open(G.zoneId); g.g.visible = on; if (on) { g.ring.rotation.y += dt * .7; g.core.scale.setScalar(4.6 + Math.sin(G.time * 2.4) * .7); } } if (!R || G.mode !== 'play') return; if (R.st === 'pausa' && (R.t -= dt) <= 0) this.riftWave(); else if (R.st === 'lotta' && !G.foes().some(e => e.tag === 'squarcio')) { R.st = 'dono'; R.t = 1.3; } else if (R.st === 'dono' && (R.t -= dt) <= 0) { R.st = 'scelta'; this.riftPick(); }
  },
  async riftPick() {
    const R = this.rift, S = G.S; S.rift ||= {}; if (R.n > (S.rift[R.id] || 0)) S.rift[R.id] = R.n; G.save(true); const l = Object.keys(BOONS).filter(k => !this.boon[k]).sort(() => Math.random() - .5).slice(0, 3), x = await UI.boons(R.n, l.map(k => [k, ...BOONS[k]])); if (this.rift !== R) return; if (x === null) return this.riftEnd();
    if (x) { this.boon[x] = 1; UI.toast(BOONS[x][0], BOONS[x][2]); } else { S.pot = Math.min(12, S.pot + 2); G.P.hp = G.P.max; } if (x === 'tempra') { G.P.max = G.stats().hp; G.P.hp = G.P.max; } G.P.hp = Math.min(G.P.max, G.P.hp + G.P.max * .3); snd.sfx('quest'); UI.dirty = 1; R.st = 'pausa'; R.t = 1.6;
  },
  riftEnd(lost) {
    const R = this.rift, g = G.gateV; this.rift = null; this.boon = {}; UI.dirty = 1; if (lost) return; if (g) { g.open = true; g.inside = 0; g.v.visible = false; } snd.setCombat(0); const n = R.n, S = G.S, w = n < 3 ? 0 : Math.min(3, 1 + (n / 4 | 0)), it = genItem(pick(['arma', 'armatura', 'amuleto']), Math.round(Math.max(S.lvl, G.zlvl()) + n * .3), Math.max(1, w), R.id, S.cls); G.gainItem(it); G.gainMoney(60 + n * n * 22 + S.lvl * 12); G.gainXp(40 * n + S.lvl * 10); UI.banner(`Squarcio richiuso: ${n} ${n === 1 ? 'ondata' : 'ondate'}`, `Bottino: ${it.name}`); snd.sfx('lvl'); G.save(true);
  },

  /* ---------- Controller ---------- */
  pad: { b: [], on: false },
  padUp(dt) {
    const gp = navigator.getGamepads?.(); let p = null; if (gp) for (const g of gp) if (g?.connected && g.mapping === 'standard') { p = g; break; } const Q = this.pad; if (!p) { if (Q.on) { Q.on = false; G.mob = { x: 0, y: 0 }; } return; } const D = (v, z = .18) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z), dn = i => !!p.buttons[i]?.pressed, hit = i => dn(i) && !Q.b[i], up = i => !dn(i) && Q.b[i], x = D(p.axes[0]), y = D(p.axes[1]), rx = D(p.axes[2]), ry = D(p.axes[3]);
    if (x || y || Q.mv) { G.mob = { x, y }; Q.mv = x || y; } if (p.buttons.some(b => b.pressed) || x || y) { if (!Q.on) { Q.on = true; snd.start(); if (!Q.said) { Q.said = 1; UI.toast('Controller collegato'); } } } const play = G.mode === 'play' && !UI.open;
    if (play) { if (rx || ry) G.look(rx * Math.abs(rx) * 1500 * dt, ry * Math.abs(ry) * 900 * dt); if (hit(0)) this.useOr(); if (hit(1)) G.dodge(); if (hit(2)) { G.attack(); this.hold = G.time; } if (hit(3)) this.unleash(); if (hit(4)) { G.blockK = 1; G.blockT = G.time; } if (hit(5)) G.lockOn(); if (hit(6)) G.potion(); if (hit(7)) G.ability(3); if (hit(12)) G.ability(0); if (hit(15)) G.ability(1); if (hit(13)) G.ability(2); if (hit(14)) this.ride(); }
    else { if (hit(0)) { if (UI.adv) UI.adv(); else { const f = document.activeElement; f && f !== document.body && f.click?.(); } } const st = hit(12) || hit(14) ? -1 : hit(13) || hit(15) ? 1 : 0; if (st) { const top = [...document.querySelectorAll('.suno.ask, .boon, .end, .scr, .dlg, .crea, .title, .cine')].pop(), l = top ? [...top.querySelectorAll('button:not(:disabled), a, input')].filter(e => e.offsetParent) : []; const i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + st + l.length) % l.length]?.focus(); } if (hit(1)) UI.key('Escape', { preventDefault() { } }); }
    if (up(2)) this.hold = 0; if (up(4)) G.blockK = 0; if (hit(9)) UI.key('Escape', { preventDefault() { } }); Q.b = p.buttons.map(b => b.pressed);
  },
  useOr() { const v = this.victim(); if (v) return this.execute(v); this.unmount(); G.use(); }
};
