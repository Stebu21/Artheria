// Gli spartiti di Artheria: temi scritti per il gioco, note e accordi. js/orchestra.js li suona.
//   c  gli accordi, uno per battuta ("F+G": meta' e meta'); m  la melodia: nota:durata in ottavi, r = pausa
//   giro  le parti nell'ordine: [sezione, 'strumento ruolo *volume +ottava', ...]
//   ruoli: m melodia, sec seconda voce, pad accordi tenuti, due voci tenute, bassa/meta/passo/galoppo/valzer il basso,
//   arp arpeggio, lento arpeggio largo, pic chitarra pizzicata, um accordi in levare, ost archi battenti, =53.3 colpi (0-9)
const TEMA = {
  A: {
    c: 'Dm Bb F C Dm Gm Asus+A Dm',
    m: 'D5:3 A4:1 D5:2 E5:2 | F5:3 E5:1 D5:4 | C5:3 A4:1 C5:2 F5:2 | E5:6 r:2 | D5:3 A4:1 D5:2 F5:2 | G5:3 A5:1 Bb5:2 G5:2 | A5:2 G5:2 E5:2 C#5:2 | D5:6 r:2',
  },
  B: {
    c: 'Bb C Am Dm Bb C Dm A',
    m: 'F5:3 G5:1 F5:2 D5:2 | G5:3 E5:1 C5:4 | A5:3 G5:1 E5:2 C5:2 | F5:4 D5:4 | F5:2 G5:2 A5:2 Bb5:2 | C6:3 Bb5:1 G5:4 | A5:3 F5:1 D5:2 F5:2 | E5:4 C#5:2 A4:2',
  },
};
// lo stesso tema quando il Patto si scioglie: in maggiore
const ALBA = {
  A: {
    c: 'D Bm G A D Em Asus+A D',
    m: 'D5:3 A4:1 D5:2 E5:2 | F#5:3 E5:1 D5:4 | B4:3 A4:1 B4:2 D5:2 | E5:6 r:2 | D5:3 A4:1 D5:2 F#5:2 | G5:3 A5:1 B5:2 G5:2 | A5:2 G5:2 E5:2 C#5:2 | D5:6 r:2',
  },
  B: {
    c: 'G A F#m Bm G D/F# Em A',
    m: 'B5:3 A5:1 G5:2 D5:2 | C#5:2 E5:2 A5:4 | A5:3 F#5:1 C#5:4 | D5:2 F#5:2 B5:4 | B5:2 A5:1 G5:1 D5:2 G5:2 | F#5:3 E5:1 D5:4 | E5:2 G5:2 B5:4 | A5:6 r:2',
  },
};

export const SPARTITI = {
  titolo: {
    bpm: 68,
    sez: TEMA,
    giro: [
      ['A', 'corno m', 'arpa arp', 'viole pad *.6', 'timpani =4.......'],
      ['A', 'violini m', 'arpa arp', 'viole pad *.8', 'corno due *.7', 'celli bassa', 'coro pad *.5'],
      ['B', 'oboe m', 'arpa arp', 'viole pad', 'celli bassa', 'glock lento *.35 +24'],
      ['A', 'violini m', 'corno sec', 'coro pad *.9', 'arpa arp', 'celli meta', 'bassi bassa', 'timpani =5...3...', 'campane =5....... *.4'],
      ['B', 'flauto m *.8', 'arpa lento', 'coro pad *.6'],
    ],
  },
  // il Conflusso: una piazza al tramonto, corde pizzicate e tamburelli
  conflusso: {
    bpm: 98,
    sez: {
      A: {
        c: 'Am G Am Em F C G Am',
        m: 'A4:2 C5:1 D5:1 E5:2 A5:2 | G5:3 E5:1 D5:4 | C5:2 D5:1 E5:1 A4:2 C5:2 | B4:6 G4:2 | A4:2 C5:1 F5:1 A5:2 G5:2 | G5:2 E5:1 C5:1 E5:4 | D5:2 B4:1 D5:1 G5:2 E5:1 D5:1 | C5:1 B4:1 A4:4 r:2',
      },
      B: {
        c: 'C G F C Dm Am E E',
        m: 'E5:3 D5:1 C5:2 G5:2 | D5:3 B4:1 G4:4 | A4:2 C5:2 F5:3 E5:1 | E5:6 r:2 | F5:2 A5:2 D6:2 C6:2 | C6:2 B5:1 A5:1 E5:4 | G#5:2 B5:2 E5:2 D5:2 | B4:2 G#4:2 E4:4',
      },
    },
    giro: [
      ['A', 'chitarra m', 'arpa lento *.8', 'pizzb meta', 'tamburello =4..3.3.. *.4'],
      ['A', 'clarinetto m', 'chitarra pic *.8', 'pizzb passo', 'viole pad *.5', 'tamburello =5.35.35. *.5', 'mani =....4... *.4'],
      ['B', 'violini m *.9', 'oboe sec *.6', 'chitarra pic *.8', 'pizzb passo', 'viole pad *.6', 'corno due *.4', 'tamburello =5.35.353 *.5'],
      ['A', 'flauto m', 'fisa due *.4', 'chitarra pic *.8', 'pizz um *.6', 'pizzb passo', 'taiko =6...4... *.3', 'tamburello =5.35.35. *.5'],
      ['B', 'fisa m *.8', 'arpa arp *.8', 'pizzb meta', 'viole pad *.5'],
    ],
  },
  // Vulcan: ottoni bassi e colpi di maglio, in frigio
  vulcan: {
    bpm: 80,
    sez: {
      A: {
        c: 'Em F Em Dm Em F G Em',
        m: 'E4:3 B4:1 A4:2 G4:2 | F4:4 A4:4 | G4:3 F4:1 E4:4 | D4:2 F4:2 A4:4 | E4:3 B4:1 D5:2 B4:2 | C5:3 B4:1 A4:4 | G4:2 A4:2 B4:2 D5:2 | B4:2 F4:2 E4:4',
      },
      B: {
        c: 'Am G F E Am Dm F E',
        m: 'C5:3 B4:1 A4:4 | B4:3 A4:1 G4:4 | A4:2 C5:2 F5:3 E5:1 | E5:4 B4:4 | C5:3 D5:1 E5:4 | F5:3 E5:1 D5:4 | C5:2 A4:2 F4:2 A4:2 | G#4:2 B4:2 E5:4',
      },
    },
    giro: [
      ['A', 'corno m', 'celli bassa', 'bassi bassa *.8', 'taiko =7...4... *.6', 'legnetto =..4...4. *.4'],
      ['A', 'corno m', 'trombone sec *.8', 'viole pad *.8', 'celli meta', 'bassi bassa', 'taiko =8..45... *.7', 'legnetto =..5...53 *.45', 'timpani =6.......'],
      ['B', 'violini m', 'corno due *.7', 'viole pad *.8', 'celli meta', 'bassi bassa', 'taiko =7...4.4. *.6', 'rullante =..3...33 *.3'],
      ['A', 'trombone m *.9', 'corno sec', 'coro pad *.7', 'spicc ost *.5', 'bassi meta', 'taiko =8..45.5. *.8', 'legnetto =5.5.5.53 *.45', 'timpani =7...4...'],
      ['B', 'fagotto m', 'viole pad *.7', 'celli bassa', 'taiko =6....... *.5'],
    ],
  },
  // Celestus: coro, organo e campane nella luce piena
  celestus: {
    bpm: 74,
    sez: {
      A: {
        c: 'G D/F# Em Bm C G Am D',
        m: 'D5:4 G5:2 A5:2 | B5:3 A5:1 F#5:4 | G5:3 F#5:1 E5:2 B4:2 | D5:6 r:2 | E5:2 G5:2 C6:3 B5:1 | B5:3 A5:1 G5:2 D5:2 | E5:2 C5:2 A5:2 G5:2 | F#5:6 r:2',
      },
      B: {
        c: 'C D Bm Em C G/B Am+D G',
        m: 'G5:3 E5:1 C5:2 E5:2 | A5:3 F#5:1 D5:4 | F#5:2 B5:2 D6:2 B5:2 | G5:4 E5:4 | E5:2 G5:2 C6:2 E6:2 | D6:3 B5:1 G5:4 | C6:2 A5:2 F#5:2 A5:2 | G5:6 r:2',
      },
    },
    giro: [
      ['A', 'flauto m', 'arpa lento', 'coro pad *.6', 'celli bassa *.7'],
      ['A', 'violini m', 'arpa arp', 'coro pad *.7', 'viole pad *.7', 'celli bassa', 'organo pad *.35'],
      ['B', 'oboe m', 'flauto sec *.6', 'arpa arp', 'viole pad *.8', 'celli meta', 'campane =4....... *.3'],
      ['A', 'violini m', 'tromba m *.4', 'corno sec', 'coro pad', 'organo pad *.5', 'arpa arp', 'celli meta', 'bassi bassa', 'timpani =5...3...', 'campane =5....... *.35'],
      ['B', 'celesta m', 'arpa lento', 'coro pad *.6'],
    ],
  },
  // Oceanus: una canzone di molo in sei ottavi
  oceanus: {
    bpm: 98,
    n: 6,
    puls: 3,
    sez: {
      A: {
        c: 'Dm C Dm Am Bb F C Dm',
        m: 'D5:2 F5:1 A5:2 F5:1 | G5:2 E5:1 C5:2 E5:1 | F5:1 E5:1 D5:1 A4:2 D5:1 | E5:3 C5:2 A4:1 | D5:2 F5:1 Bb5:2 A5:1 | A5:2 F5:1 C5:2 F5:1 | E5:1 F5:1 G5:1 E5:2 C5:1 | D5:5 r:1',
      },
      B: {
        c: 'F C Gm Dm Bb F A A',
        m: 'A5:2 A5:1 C6:2 A5:1 | G5:2 E5:1 C5:3 | Bb5:2 A5:1 G5:2 D5:1 | F5:2 E5:1 D5:3 | D5:2 F5:1 Bb5:2 D6:1 | C6:2 A5:1 F5:3 | E5:2 A5:1 G5:2 E5:1 | C#5:3 A4:2 r:1',
      },
    },
    giro: [
      ['A', 'fisa m', 'chitarra pic', 'pizzb bassa', 'tamburello =4..3.. *.4'],
      ['A', 'fisa m', 'violini sec *.6', 'chitarra pic', 'pizzb meta', 'taiko =6..4.. *.4', 'tamburello =5.35.3 *.5'],
      ['B', 'violini m', 'fisa due *.5', 'chitarra pic', 'pizzb meta', 'viole pad *.5', 'taiko =6..4.4 *.4', 'mani =...5.. *.5', 'tamburello =5.35.3 *.5'],
      ['A', 'dolce m', 'arpa arp *.8', 'viole pad *.6', 'celli bassa'],
      ['B', 'fisa m', 'violini m *.6', 'corno due *.5', 'chitarra pic', 'pizzb meta', 'taiko =6..4.4 *.5', 'mani =...5.. *.5', 'tamburello =5.35.3 *.6'],
    ],
  },
  // Ailos: celesta e arpa sotto una cupola
  ailos: {
    bpm: 66,
    sez: {
      A: {
        c: 'Am7 F C G/B Am7 Dm7 F E',
        m: 'E5:2 B5:2 A5:4 | C6:3 B5:1 A5:4 | G5:2 E5:2 D5:2 G5:2 | D5:6 r:2 | E5:2 B5:2 C6:4 | A5:2 F5:2 C6:2 E6:2 | D6:2 C6:2 A5:4 | G#5:2 B5:2 E5:4',
      },
      B: {
        c: 'F G Em Am F G C E',
        m: 'A5:2 C6:2 F5:4 | B5:2 D6:2 G5:4 | G5:2 B5:2 E5:4 | C6:2 A5:2 E5:4 | F5:2 A5:2 C6:2 E6:2 | D6:4 B5:4 | C6:2 G5:2 E5:4 | E5:2 G#5:2 B5:4',
      },
    },
    giro: [
      ['A', 'celesta m', 'arpa lento', 'coro pad *.4'],
      ['A', 'flauto m', 'celesta arp *.45', 'viole pad *.7', 'coro pad *.4', 'celli bassa *.7'],
      ['B', 'violini m *.8', 'arpa arp', 'viole pad *.7', 'celli bassa', 'glock lento *.3 +24'],
      ['A', 'clarinetto m', 'celesta arp *.5', 'arpa lento', 'viole pad *.7', 'coro pad *.5', 'pizzb bassa', 'triangolo =3....... *.4'],
      ['B', 'celesta m', 'arpa arp *.8', 'coro pad *.6'],
    ],
  },
  // Velitos: vento, flauti e tamburi di segnalazione
  velitos: {
    bpm: 84,
    sez: {
      A: {
        c: 'Em D C G Em D Am B',
        m: 'E5:1 F#5:1 G5:2 B5:4 | A5:3 F#5:1 D5:4 | E5:2 G5:2 C6:2 B5:2 | B5:6 r:2 | E5:1 F#5:1 G5:2 B5:3 D6:1 | D6:2 A5:2 F#5:4 | E5:2 A5:2 C6:2 A5:2 | B5:4 D#5:2 F#5:2',
      },
      B: {
        c: 'C D Em Bm C D G B',
        m: 'G5:3 A5:1 G5:2 E5:2 | F#5:3 G5:1 A5:4 | B5:3 A5:1 G5:2 E5:2 | F#5:3 D5:1 B4:4 | E5:2 G5:2 C6:4 | D6:2 C6:1 A5:1 F#5:4 | B5:2 G5:2 D5:2 G5:2 | F#5:2 D#5:2 B4:4',
      },
    },
    giro: [
      ['A', 'dolce m', 'arpa lento', 'viole pad *.6', 'taiko =6......3 *.4'],
      ['A', 'flauto m', 'chitarra pic *.8', 'viole pad *.7', 'celli meta', 'taiko =6..4..3. *.5', 'tamburello =..3...3. *.4'],
      ['B', 'violini m', 'corno due *.7', 'arpa arp', 'viole pad *.8', 'celli meta', 'bassi bassa', 'taiko =7..4.4.. *.6', 'timpani =5.......'],
      ['A', 'violini m', 'flauto m *.7 +12', 'corno sec', 'coro pad *.6', 'spicc ost *.4', 'bassi meta', 'taiko =7..45.4. *.7', 'timpani =6...4...'],
      ['B', 'corno m', 'arpa arp *.8', 'viole pad *.7', 'celli bassa'],
    ],
  },
  // Aeternus: un valzer d'orologeria
  aeternus: {
    bpm: 100,
    n: 6,
    sez: {
      A: {
        c: 'Cm G Cm Fm Ab Eb G Cm',
        m: 'C5:2 Eb5:2 G5:2 | B4:3 D5:1 G4:2 | C5:2 G5:2 Eb5:2 | F5:4 C5:2 | C5:2 Eb5:2 Ab5:2 | G5:3 F5:1 Eb5:2 | D5:2 F5:2 B4:2 | C5:4 r:2',
      },
      B: {
        c: 'Ab Bb Gm Cm Fm Cm Dsus G',
        m: 'Ab5:3 G5:1 Eb5:2 | F5:3 D5:1 Bb4:2 | G5:3 D5:1 Bb4:2 | Eb5:4 C5:2 | Ab5:2 F5:2 C5:2 | G5:2 Eb5:2 C5:2 | A4:2 D5:2 G5:2 | F5:2 D5:2 B4:2',
      },
    },
    giro: [
      ['A', 'celesta m', 'pizzb valzer', 'pizz um *.6', 'legnetto =5.3.3. *.35'],
      ['A', 'clarinetto m', 'celesta arp *.4', 'pizzb valzer', 'pizz um *.8', 'viole pad *.4', 'legnetto =5.3.3. *.4'],
      ['B', 'violini m', 'celli sec *.6 -12', 'pizzb valzer', 'pizz um *.8', 'viole pad *.5', 'campane =4..... *.3', 'triangolo =3..... *.4'],
      ['A', 'oboe m', 'fagotto sec *.7 -12', 'pizzb valzer', 'pizz um *.8', 'viole pad *.5', 'coro due *.4', 'legnetto =5.3.3. *.4'],
      ['B', 'celesta m', 'arpa arp *.7', 'pizzb valzer', 'coro pad *.4', 'campane =4..... *.3'],
    ],
  },
  // la Cripta: organo e coro basso
  cripta: {
    bpm: 62,
    sez: {
      A: {
        c: 'Dm Eb Dm A Bb Gm Eb A',
        m: 'D5:6 Eb5:2 | G4:4 Bb4:4 | A4:4 F4:4 | E4:6 r:2 | D5:4 F5:4 | D5:3 Bb4:1 G4:4 | Bb4:4 Eb5:4 | C#5:6 r:2',
      },
      B: {
        c: 'Gm Dm Eb Bb Gm A Dm A',
        m: 'Bb4:2 D5:2 G5:4 | F5:4 D5:4 | Eb5:2 G5:2 Bb5:4 | F5:4 D5:4 | G5:3 F5:1 D5:4 | E5:4 C#5:4 | D5:4 A4:4 | C#5:4 E5:4',
      },
    },
    giro: [
      ['A', 'coro m *.9', 'organo pad *.5', 'bassi bassa', 'taiko =6....... *.4'],
      ['A', 'celli m', 'coro pad *.8', 'organo pad *.4', 'bassi bassa', 'campane =5....... *.35', 'taiko =6.....3. *.4'],
      ['B', 'violini m *.8', 'coro pad *.8', 'arpa lento *.8', 'viole pad *.6', 'celli bassa', 'timpani =5.......'],
      ['A', 'corno m', 'coro pad', 'organo pad *.6', 'celli meta', 'bassi bassa', 'timpani =6...4...', 'campane =5....... *.4'],
    ],
  },
  // la Sala dei Sei: parole pesate
  consiglio: {
    bpm: 72,
    sez: {
      A: {
        c: 'Dm Am Bb F Gm Dm Asus A',
        m: 'F5:3 E5:1 D5:4 | E5:3 D5:1 C5:4 | D5:2 F5:2 Bb5:3 A5:1 | A5:6 r:2 | Bb5:3 A5:1 G5:4 | A5:3 G5:1 F5:4 | E5:2 D5:2 E5:2 G5:2 | E5:4 C#5:4',
      },
      B: TEMA.A,
    },
    giro: [
      ['A', 'celli m -12', 'viole pad *.7', 'pizzb bassa'],
      ['A', 'violini m *.8', 'viole pad *.8', 'celli bassa', 'arpa lento *.7'],
      ['B', 'corno m *.8', 'viole pad *.8', 'celli meta', 'timpani =4.......'],
    ],
  },
  battaglia: {
    bpm: 144,
    sez: {
      A: {
        c: 'Dm Dm Bb C Dm Gm Bb A',
        m: 'D5:2 D5:1 E5:1 F5:2 A5:2 | G5:2 F5:1 E5:1 D5:4 | F5:2 F5:1 G5:1 F5:2 D5:2 | E5:2 G5:2 C5:4 | D5:2 D5:1 E5:1 F5:2 A5:2 | Bb5:2 A5:1 G5:1 D5:4 | F5:2 D5:2 Bb4:2 F5:2 | E5:3 C#5:1 A4:4',
      },
      B: {
        c: 'Gm C F Bb Gm A Dm A',
        m: 'Bb5:3 A5:1 G5:2 D5:2 | G5:3 F5:1 E5:2 C5:2 | A5:3 G5:1 F5:2 C5:2 | D5:2 F5:2 Bb5:4 | Bb5:2 G5:2 D5:2 G5:2 | A5:2 E5:2 C#5:4 | F5:2 E5:1 D5:1 A5:4 | G5:2 E5:2 C#5:2 A4:2',
      },
    },
    giro: [
      ['A', 'violini m', 'spicc ost', 'bassi galoppo', 'taiko =8..5.5.. *.7', 'rullante =..6...6. *.35', 'timpani =7.......'],
      ['A', 'violini m', 'tromba m *.7', 'spicc ost', 'corno due *.8', 'bassi galoppo', 'taiko =8..5.5.. *.7', 'rullante =..6...63 *.35', 'timpani =7...5...'],
      ['B', 'corno m -12', 'violini m *.9', 'spicc ost', 'viole pad *.8', 'bassi galoppo', 'taiko =8..58.5. *.7', 'rullante =3363336. *.3', 'timpani =7.......', 'piattip =5....... *.25'],
      ['A', 'oboe m', 'spicc ost *.8', 'pizz um *.7', 'pizzb passo', 'taiko =7..4.4.. *.5'],
      ['B', 'violini m', 'tromba sec *.7', 'corno due', 'spicc ost', 'trombone bassa *.7', 'bassi galoppo', 'taiko =8..58.55 *.8', 'rullante =3363336. *.35', 'timpani =8...6...', 'piattip =5....... *.3'],
    ],
  },
  capo: {
    bpm: 152,
    sez: {
      A: {
        c: 'Cm Ab Fm G Cm Eb Fm G',
        m: 'C5:3 G4:1 C5:2 D5:2 | Eb5:3 D5:1 C5:4 | F5:3 Eb5:1 C5:2 Ab4:2 | B4:2 D5:2 G5:4 | C5:3 G4:1 C5:2 Eb5:2 | G5:3 F5:1 Eb5:2 Bb4:2 | Ab5:2 G5:1 F5:1 C5:4 | D5:2 F5:2 B4:4',
      },
      B: {
        c: 'Ab Bb Cm Cm Ab Bb G G',
        m: 'Eb5:2 Ab5:2 C6:4 | D6:3 C6:1 Bb5:4 | C6:2 G5:2 Eb5:4 | G5:6 r:2 | Ab5:2 C6:2 Eb6:4 | D6:2 Bb5:2 F5:4 | G5:2 D5:2 B4:2 D5:2 | F5:4 D5:2 B4:2',
      },
    },
    giro: [
      ['A', 'corno m -12', 'trombone sec -12', 'spicc ost', 'bassi galoppo', 'taiko =9..6.6.. *.9', 'timpani =8..5.5..', 'gran =7....... *.5'],
      ['A', 'violini m', 'corno m -12', 'coro pad *.9', 'spicc ost', 'trombone bassa', 'bassi galoppo', 'taiko =9..6.6.6 *.9', 'timpani =8..5.5..', 'rullante =..6...63 *.4', 'gran =7....... *.5'],
      ['B', 'violini m', 'coro pad', 'corno due', 'spicc ost', 'trombone bassa', 'bassi galoppo', 'taiko =9..69.6. *.9', 'timpani =8...6...', 'rullante =3363336. *.35', 'piattip =5....... *.3'],
      ['A', 'fagotto m -12', 'spicc ost *.8', 'pizzb galoppo', 'taiko =7....... *.7', 'legnetto =5.3.5.3. *.5'],
      ['B', 'tromba m -12', 'violini m', 'coro pad', 'corno due', 'spicc ost', 'trombone bassa', 'bassi galoppo', 'taiko =9..69.66 *.9', 'timpani =8..68.6.', 'rullante =3363336. *.4', 'piattip =5...4... *.3'],
    ],
  },
  // l'ultima battaglia: il tema d'apertura, senza piu' riguardi
  finale: {
    bpm: 148,
    sez: TEMA,
    giro: [
      ['A', 'violini m', 'coro pad', 'spicc ost', 'trombone bassa', 'bassi galoppo', 'taiko =9..6.6.. *.9', 'timpani =8..5.5..', 'rullante =..6...6. *.4', 'campane =6....... *.5'],
      ['A', 'violini m', 'tromba m *.8', 'corno sec', 'coro pad', 'spicc ost', 'trombone bassa', 'bassi galoppo', 'taiko =9..6.6.6 *.9', 'timpani =8..5.5..', 'rullante =..6...63 *.4', 'campane =6....... *.5'],
      ['B', 'corno m -12', 'violini m', 'organo pad *.5', 'coro pad', 'spicc ost', 'bassi galoppo', 'taiko =9..69.6. *.9', 'timpani =8...6...', 'rullante =3363336. *.35', 'piattip =5....... *.3'],
      ['A', 'celesta m', 'coro pad *.7', 'legnetto =5.4.5.4. *.6', 'celli bassa', 'timpani =5.......'],
      ['B', 'violini m', 'tromba sec *.8', 'corno due', 'coro pad', 'spicc ost', 'trombone bassa', 'bassi galoppo', 'taiko =9..69.66 *.9', 'timpani =8..68.6.', 'rullante =3363336. *.4', 'piattip =5...4... *.35', 'campane =6....... *.5'],
    ],
  },
  epilogo: {
    bpm: 72,
    sez: ALBA,
    giro: [
      ['A', 'piano m', 'arpa lento *.7', 'viole pad *.5'],
      ['A', 'violini m', 'arpa arp', 'viole pad *.8', 'corno due *.6', 'celli bassa'],
      ['B', 'oboe m', 'flauto sec *.6', 'arpa arp', 'viole pad', 'celli meta', 'glock lento *.3 +24'],
      ['A', 'violini m', 'corno sec', 'coro pad *.9', 'arpa arp', 'celli meta', 'bassi bassa', 'timpani =5...3...', 'campane =4....... *.3'],
      ['B', 'flauto m', 'chitarra pic *.8', 'viole pad *.6', 'celli bassa'],
    ],
  },
};
