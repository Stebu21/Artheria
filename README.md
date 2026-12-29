# Artheria: L'Ombra del Sigillo

Gioco di ruolo d'azione 3D in italiano, da giocare nel browser, ambientato nel continente di Artheria.

## Giocare

- **Online:** https://stebu21.github.io/Artheria/
- **Senza rete:** scarica `scarica/Artheria.html` (48 MB) e aprilo con un doppio clic.
- **Dai sorgenti:** avvia `python -m http.server` in questa cartella e apri `http://localhost:8000`. Aprire `index.html` direttamente non funziona, perché il gioco usa i moduli JavaScript.

Serve un browser recente con WebGL 2. I salvataggi restano nel browser.

## Comandi

| Tasto | Azione |
| --- | --- |
| WASD, Maiusc | muoversi, correre |
| Mouse, rotella | telecamera, zoom |
| Clic sinistro o F | attaccare; tieni premuto per il colpo caricato |
| Clic destro o Q | parare; all'ultimo istante respinge il colpo |
| Spazio | schivare; all'ultimo istante il tempo rallenta |
| X | Furia, quando la barra è piena |
| 1, 2, 3, 4 | abilità |
| R | pozione |
| E | parlare, interagire, eseguire un nemico con l'equilibrio spezzato |
| H | Lupo delle brume (da quando si può viaggiare con la carovana, fuori dagli scontri) |
| I, K, J, M, L | zaino, talenti, diario, mappa, atlante |
| Esc | menu |

Funziona anche con un controller standard (X colpo, A usa, B schiva, Y Furia, LB para, RB aggancia, LT pozione, croce e RT abilità) e con i comandi a schermo su telefono.

## Combattimento

- Parate e colpi pesanti riempiono la barra gialla dell'equilibrio: quando si spezza, E esegue il nemico.
- I nemici d'élite hanno un tratto (ardente, vorace, fulminante, glaciale, inflessibile, duplice).
- Dopo aver preso il frammento di un settore, nella sua arena si apre uno Squarcio: ondate sempre più dure, con un dono da scegliere dopo ognuna.
- Nelle botteghe la Forgia potenzia arma e armatura fino a +5.

## Struttura

- `js/story.js` trama, missioni, dialoghi, finali e apertura
- `js/data.js` classi, stirpi, oggetti, nemici e voci dell'atlante
- `js/game.js` controlli, combattimento, intelligenza dei nemici, salvataggi
- `js/arts.js` Furia, esecuzioni, tratti, Squarci, cavalcatura, controller
- `js/world.js` zone e luoghi simbolo, `js/citta.js` architettura delle città, alberi, arredi e fontane
- `js/vita.js` passanti, gatti, passi, versi delle creature, ritratti
- `js/persona.js` personaggi, `js/bestie.js` e `js/creature.js` creature, `js/models.js` forme di base; i modelli sono in `modelli/`
- `js/spartiti.js` i 14 brani, `js/orchestra.js` li suona con gli strumenti di `suoni/`, `js/audio.js` effetti e rumori dei luoghi
- `js/gfx.js` resa grafica, `js/ui.js` interfaccia
- `strumenti/atelier/` gli script che hanno creato i modelli
- `strumenti/file_unico.py` ricrea `scarica/Artheria.html` (servono Python e Node)

## Crediti

- Mondo, personaggi e illustrazioni: *Guida del Giocatore di Artheria*. La trama del Sigillo è stata scritta per il gioco.
- Canzone dell'apertura: [Artèria contro l'Abisso](https://suno.com/song/c052c006-bf73-4a65-9c90-00b104656446), di riccardo, ascoltata con il player di Suno.
- Motore 3D: [three.js](https://threejs.org), licenza MIT.
- Motore dei personaggi, delle creature e dell'orchestra: portato da [Memories of Eterna](https://github.com/stebu21/memories-of-eterna), dello stesso autore.
- Corpi di base: [MakeHuman](https://github.com/makehumancommunity/makehuman), CC0. Movimenti registrati: [Mesh2Motion](https://github.com/scottpetrovic/mesh2motion-app), CC0. Modelli alleggeriti con [meshoptimizer](https://github.com/zeux/meshoptimizer), MIT.
- Strumenti registrati: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) di Versilian Studios, CC0, e FluidR3 GM di Frank Wen, MIT. I brani sono stati scritti per il gioco.
- Effetti sonori: Kenney, autori di OpenGameArt e Freesound, SFX Kit di Wyzowl, tutti CC0. Dettagli in `suoni/LICENSES.txt`.
- Caratteri: Cinzel e Alegreya, licenza SIL Open Font (`fonts/`).
