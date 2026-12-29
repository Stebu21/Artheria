import { G } from './game.js'; import { UI } from './ui.js'; import { STORY } from './story.js'; import './persona.js'; import './creature.js'; import { build } from './models.js'; import { ARTS } from './arts.js';
G.build = build; G.UI = UI; G.STORY = STORY; G.ARTS = ARTS; G.applySet0 = () => { UI.sound.setVol(G.set.m, G.set.s); try { localStorage.setItem('artheria.opzioni', JSON.stringify(G.set)); } catch { } };
const c = document.getElementById('c');
try { UI.init(); G.init(c); UI.title(); } catch (e) { console.error(e); const b = document.getElementById('boot'); if (b) b.querySelector('p').textContent = 'Il gioco ha bisogno di WebGL 2. Aggiorna il browser o attiva l\'accelerazione grafica.'; }
