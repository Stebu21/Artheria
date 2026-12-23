# Artheria: L'Ombra del Sigillo

Gioco di ruolo d'azione 3D in italiano, da giocare nel browser, ambientato nel continente di Artheria.

## Giocare

- **Senza installare nulla:** scarica `scarica/Artheria.html` e aprilo con un doppio clic.
- **Dai sorgenti:** avvia `python -m http.server` in questa cartella e apri `http://localhost:8000`. Aprire `index.html` direttamente non funziona, perché il gioco usa i moduli JavaScript.

Serve un browser recente con WebGL 2. I salvataggi restano nel browser.

## Comandi

| Tasto | Azione |
| --- | --- |
| WASD, Maiusc | muoversi, correre |
| Mouse, rotella | telecamera, zoom |
| Clic sinistro o F | attaccare |
| Clic destro o Q | parare |
| Spazio | schivare |
| 1, 2, 3, 4 | abilità |
| R | pozione |
| E | parlare e interagire |
| I, K, J, M, L | zaino, talenti, diario, mappa, atlante |
| Esc | menu |

## Struttura

- `js/story.js` trama, missioni, dialoghi, finali e apertura
- `js/data.js` classi, stirpi, oggetti, nemici e voci dell'atlante
- `js/game.js` controlli, combattimento, intelligenza dei nemici, salvataggi
- `js/world.js` zone ed edifici, `js/models.js` personaggi e creature
- `js/gfx.js` resa grafica, `js/audio.js` musica ed effetti, `js/ui.js` interfaccia
- `strumenti/file_unico.py` ricrea `scarica/Artheria.html` (servono Python e Node)

## Crediti

- Mondo, personaggi e illustrazioni: *Guida del Giocatore di Artheria*. La trama del Sigillo è stata scritta per il gioco.
- Canzone dell'apertura: [Artèria contro l'Abisso](https://suno.com/song/c052c006-bf73-4a65-9c90-00b104656446), di riccardo, ascoltata con il player di Suno.
- Motore 3D: [three.js](https://threejs.org), licenza MIT.
