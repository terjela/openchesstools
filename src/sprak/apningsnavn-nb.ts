// Norske navn på åpningene. Lichess har navnene på engelsk, og de brukes som nøkler overalt i
// logikken (familier, funn, bilder); her oversettes de bare til visning (docs/adr/0009-norske-apningsnavn.md).
//
// Et navn er «Familie: Variant, Undervariant», og hvert ledd oversettes for seg: først fra listene,
// deretter etter mønstrene. Et ledd uten etablert norsk navn står på engelsk. Vi finner ikke på norske
// navn: «Hippopotamus Defense» blir ikke «Flodhestforsvaret».
//
// Listene bygger på en gjennomgang av norsk Wikipedia («Liste over sjakkåpninger» og artiklene om de
// enkelte åpningene), Store norske leksikon, Norsk Sjakkblad og Nasjonalbibliotekets tekster etter 1990.
// Det gir blant annet «åpning» fremfor eldre «parti» (Spansk åpning, men Wienerparti), «Mottatt» og
// «Avslått» foran navnet, indiske åpninger i ett ord (Nimzoindisk), og varianter etter personer med
// bindestrek og bestemt form (Najdorf-varianten, Max Lange-angrepet).

/** Åpningsfamiliene med norsk navn. */
const FAMILIER: Record<string, string> = {
  'Sicilian Defense': 'Siciliansk forsvar',
  'Ruy Lopez': 'Spansk åpning',
  'French Defense': 'Fransk forsvar',
  "Queen's Gambit Declined": 'Avslått dronninggambit',
  'Italian Game': 'Italiensk åpning',
  'English Opening': 'Engelsk åpning',
  "King's Gambit Accepted": 'Mottatt kongegambit',
  "King's Indian Defense": 'Kongeindisk forsvar',
  'Caro-Kann Defense': 'Caro-Kann',
  'Nimzo-Indian Defense': 'Nimzoindisk',
  "Queen's Pawn Game": 'Dronningbondespill',
  'Semi-Slav Defense': 'Semi-slavisk',
  'Dutch Defense': 'Hollandsk forsvar',
  'Benoni Defense': 'Benoni',
  "Queen's Gambit Accepted": 'Mottatt dronninggambit',
  'Grünfeld Defense': 'Grünfeld',
  "Queen's Indian Defense": 'Dronningindisk',
  'Alekhine Defense': 'Aljechins forsvar',
  'Indian Defense': 'Indisk forsvar',
  "King's Gambit Declined": 'Avslått kongegambit',
  'Scotch Game': 'Skotsk åpning',
  'Slav Defense': 'Slavisk forsvar',
  "Petrov's Defense": 'Russisk forsvar',
  'Four Knights Game': 'Firespringerspill',
  'Zukertort Opening': 'Zukertorts åpning',
  'Scandinavian Defense': 'Skandinavisk forsvar',
  'Philidor Defense': 'Philidors forsvar',
  'Réti Opening': 'Rétis åpning',
  'Nimzowitsch Defense': 'Nimzowitschs forsvar',
  "Bishop's Opening": 'Løperspill',
  'Vienna Game': 'Wienerparti',
  'Modern Defense': 'Moderne forsvar',
  "King's Pawn Game": 'Kongebondespill',
  'Van Geet Opening': 'Sleipneråpningen',
  'Catalan Opening': 'Katalansk åpning',
  'Bird Opening': 'Birds åpning',
  'Pirc Defense': 'Pircs forsvar',
  'Tarrasch Defense': 'Tarrasch-forsvaret',
  'Polish Opening': 'Polsk åpning',
  'Neo-Grünfeld Defense': 'Neo-Grünfeld',
  'Blackmar-Diemer Gambit Accepted': 'Mottatt Blackmar-Diemer-gambit',
  'Bogo-Indian Defense': 'Bogoindisk',
  'Grob Opening': 'Grobs angrep',
  'Hungarian Opening': 'Ungarsk åpning',
  "King's Indian Attack": 'Kongeindisk angrep',
  'Nimzo-Larsen Attack': 'Larsens åpning',
  'Center Game': 'Sentrumsspill',
  'Blackmar-Diemer Gambit': 'Blackmar-Diemer-gambit',
  'Latvian Gambit': 'Lettisk gambit',
  'Ponziani Opening': 'Ponzianis åpning',
  'Old Indian Defense': 'Gammelindisk',
  'Trompowsky Attack': 'Trompowsky',
  'Benko Gambit Accepted': 'Mottatt Benkö-gambit',
  'Kádas Opening': 'Kádas-åpningen',
  'Englund Gambit': 'Englunds gambit',
  'Latvian Gambit Accepted': 'Mottatt lettisk gambit',
  'Blackmar-Diemer Gambit Declined': 'Avslått Blackmar-Diemer-gambit',
  'Benko Gambit': 'Benkö-gambit',
  'Owen Defense': 'Owens forsvar',
  'Richter-Veresov Attack': 'Richter-Veresov-angrepet',
  'Ware Opening': 'Wares åpning',
  'English Defense': 'Engelsk forsvar',
  "Barnes Opening": "Barnes' åpning",
  'Torre Attack': 'Torre-angrepet',
  'Benko Gambit Declined': 'Avslått Benkö-gambit',
  'Lion Defense': 'Løven',
  'Danish Gambit Accepted': 'Mottatt nordisk gambit',
  'Three Knights Opening': 'Trespringerspill',
  'Rubinstein Opening': 'Rubinstein-åpningen',
  "Van't Kruijs Opening": "Van 't Kruijs' åpning",
  'Englund Gambit Declined': 'Avslått Englunds gambit',
  'Borg Defense': 'Borg-forsvaret',
  'Mieses Opening': 'Mieses åpning',
  'Mikenas Defense': 'Mikenas-forsvaret',
  'London System': 'London-systemet',
  'St. George Defense': 'St. George-forsvaret',
  'Elephant Gambit': 'Elefantgambit',
  'Amar Opening': 'Amars åpning',
  'Colle System': 'Colle-systemet',
  "King's Pawn Opening": 'Kongebondeåpning',
  'Portuguese Opening': 'Portugisisk åpning',
  "King's Knight Opening": 'Kongespringeråpning',
  'Rapport-Jobava System': 'Rapport-Jobava-systemet',
  'Blumenfeld Countergambit': 'Blumenfeld-gambiten',
  "Anderssen's Opening": 'Anderssens åpning',
  "Clemenz Opening": "Clemenz' åpning",
  'Zukertort Defense': 'Zukertort-forsvaret',
  'Horwitz Defense': 'Horwitz-forsvaret',
  'Kangaroo Defense': 'Kenguruforsvaret',
  'Polish Defense': 'Polsk forsvar',
  'Slav Indian': 'Slavisk-indisk',
  'Marienbad System': 'Marienbad-systemet',
  "Pseudo Queen's Indian Defense": 'Pseudo-dronningindisk',
  'Mexican Defense': 'Meksikansk forsvar',
  'Carr Defense': 'Carr-forsvaret',
  'Goldsmith Defense': 'Goldsmith-forsvaret',
  'Ware Defense': 'Ware-forsvaret',
  'Amsterdam Attack': 'Amsterdam-angrepet',
  'Saragossa Opening': 'Saragossas åpning',
  'Valencia Opening': 'Valencia-åpningen',
  'Australian Defense': 'Australsk forsvar',
  'Montevideo Defense': 'Montevideo-forsvaret',
  'Zaire Defense': 'Zaire-forsvaret',
  'Robatsch Defense': 'Robatsch-forsvaret',
  'Wade Defense': 'Wades forsvar',
  'Basque Opening': 'Baskisk åpning',
  'Döry Defense': 'Döry-forsvaret',
  'Yusupov-Rubinstein System': 'Jusupov-Rubinstein-systemet',
  'East Indian Defense': 'Østindisk forsvar',
  "Queen's Indian Accelerated": 'Akselerert dronningindisk',
  'Barnes Defense': 'Barnes-forsvaret',
  'Duras Gambit': 'Duras-gambiten',
  'Czech Defense': 'Tsjekkisk forsvar',
  'Center Game Accepted': 'Mottatt sentrumsspill',
  'Danish Gambit': 'Nordisk gambit',
  'Danish Gambit Declined': 'Avslått nordisk gambit',
  "King's Gambit": 'Kongegambit',
  'Gunderam Defense': 'Gunderam-forsvaret',
  'Dresden Opening': 'Dresden-åpningen',
  'Irish Gambit': 'Irsk gambit',
  "Queen's Gambit": 'Dronninggambit',
  'Semi-Slav Defense Accepted': 'Mottatt semi-slavisk',
  'Blumenfeld Countergambit Accepted': 'Mottatt Blumenfeld-gambit',
};

/** Varianter og andre ledd med norsk navn. */
const LEDD: Record<string, string> = {
  'Classical Variation': 'Klassisk variant',
  'Exchange Variation': 'Avbyttevarianten',
  Closed: 'Lukket',
  'Main Line': 'Hovedvarianten',
  'Fianchetto Variation': 'Fianchettovarianten',
  'Symmetrical Variation': 'Symmetrisk variant',
  'Advance Variation': 'Fremstøtsvarianten',
  'Winawer Variation': 'Winawer-varianten',
  "King's English Variation": 'Kongeengelsk',
  'Normal Variation': 'Normalvarianten',
  'Two Knights Defense': 'Tospringerspill',
  'Modern Variation': 'Moderne variant',
  'Dragon Variation': 'Dragevarianten',
  'Morphy Defense': 'Morphy-forsvaret',
  'Evans Gambit': 'Evansgambit',
  'Orthodox Defense': 'Ortodoks forsvar',
  Open: 'Åpen',
  'Rubinstein Variation': 'Rubinstein-varianten',
  'Berlin Defense': 'Berlinerforsvaret',
  'Classical Defense': 'Klassisk forsvar',
  'Najdorf Variation': 'Najdorf-varianten',
  'Giuoco Pianissimo': 'Giuoco Pianissimo',
  'Sämisch Variation': 'Sämisch-varianten',
  'Spanish Variation': 'Spansk variant',
  'Tarrasch Variation': 'Tarrasch-varianten',
  'Chigorin Defense': 'Tsjigorin-forsvaret',
  'Four Knights Variation': 'Firespringervarianten',
  "Bishop's Gambit": 'Løpergambit',
  'Orthodox Variation': 'Ortodoks variant',
  'Bogoljubow Variation': 'Bogoljubow-varianten',
  'Steinitz Variation': 'Steinitz-varianten',
  'Four Pawns Attack': 'Firebondeangrepet',
  "O'Kelly Variation": "O'Kelly-varianten",
  'Scotch Gambit': 'Skotsk gambit',
  'Smith-Morra Gambit Accepted': 'Mottatt Morra-gambit',
  'Richter-Rauzer Variation': 'Richter-Rauzer-varianten',
  'Scheveningen Variation': 'Scheveningen-varianten',
  'Falkbeer Countergambit': 'Falkbeers motgambit',
  'Nimzowitsch Variation': 'Nimzowitsch-varianten',
  'Yugoslav Attack': 'Jugoslavisk angrep',
  'Alapin Variation': 'Alapin-varianten',
  'Meran Variation': 'Meran-varianten',
  'Three Knights Variation': 'Trespringervarianten',
  'Alekhine Variation': 'Aljechin-varianten',
  'Kieseritzky Gambit': 'Kieseritzky-gambiten',
  'Semi-Tarrasch Defense': 'Semi-Tarrasch',
  'Chigorin Variation': 'Tsjigorin-varianten',
  'St. Petersburg Variation': 'St. Petersburg-varianten',
  'Torre Attack': 'Torre-angrepet',
  'Scandinavian Variation': 'Skandinavisk variant',
  'Kan Variation': 'Kan-varianten',
  'Positional Variation': 'Posisjonell variant',
  'Classical Attack': 'Klassisk angrep',
  'Fianchetto Line': 'Fianchettovarianten',
  'Taimanov Variation': 'Taimanov-varianten',
  'Modern Defense': 'Moderne forsvar',
  'Czech Variation': 'Tsjekkisk variant',
  'Botvinnik Variation': 'Botvinnik-varianten',
  'Modern Line': 'Moderne variant',
  'Panov Attack': 'Panov-angrepet',
  'Wing Gambit': 'Fløygambit',
  'Keres Variation': 'Keres-varianten',
  'Capablanca Variation': 'Capablanca-varianten',
  'Averbakh Variation': 'Averbakh-varianten',
  'McCutcheon Variation': 'McCutcheon-varianten',
  'Smyslov Variation': 'Smyslov-varianten',
  'Two Knights Variation': 'Tospringervarianten',
  'Maróczy Bind': 'Maróczy-oppstillingen',
  'Albin Countergambit': 'Albins motgambit',
  'Russian Variation': 'Russisk variant',
  'Colle System': 'Colle-systemet',
  'Fianchetto Defense': 'Fianchettoforsvaret',
  'Paulsen Variation': 'Paulsen-varianten',
  'Greco Gambit': 'Greco-gambiten',
  'Modern Steinitz Defense': 'Moderne Steinitz-forsvar',
  'Kasparov-Petrosian Variation': 'Kasparov-Petrosjan-varianten',
  'Closed Variation': 'Lukket variant',
  'Accelerated Dragon': 'Akselerert drage',
  'Spielmann Variation': 'Spielmann-varianten',
  'Reshevsky Variation': 'Reshevsky-varianten',
  'Neo-Catalan Declined': 'Avslått neokatalansk',
  'Budapest Gambit Accepted': 'Mottatt budapestergambit',
  'Janowski Variation': 'Janowski-varianten',
  'Tartakower Variation': 'Tartakower-varianten',
  'Stonewall Variation': 'Stonewall-varianten',
  'Kennedy Variation': 'Kennedy-varianten',
  'Portuguese Gambit': 'Portugisisk gambit',
  'Karpov Variation': 'Karpov-varianten',
  'McDonnell Attack': 'McDonnell-angrepet',
  'Lasker-Pelikan Variation': 'Lasker-Pelikan-varianten',
  'Modern Attack': 'Moderne angrep',
  'Harrwitz Attack': 'Harrwitz-angrepet',
  'Giuoco Piano': 'Giuoco Piano',
  'Rubinstein System': 'Rubinstein-systemet',
  'Bogoljubow Defense': 'Bogoljubow-forsvaret',
  'Tarrasch Defense': 'Tarrasch-forsvaret',
  'Poisoned Pawn Variation': 'Forgiftet bonde-varianten',
  'Leningrad Variation': 'Leningrad-varianten',
  'Austrian Attack': 'Østerriksk angrep',
  'English Attack': 'Engelsk angrep',
  'Stanley Variation': 'Stanley-varianten',
  'Vienna Gambit': 'Wienergambit',
  'Evans Gambit Declined': 'Avslått evansgambit',
  'Lasker Defense': 'Lasker-forsvaret',
  'Max Lange Attack': 'Max Lange-angrepet',
  'Schliemann Defense': 'Schliemann-forsvaret',
  'Marshall Attack': 'Marshall-angrepet',
  'Stoltz Variation': 'Stoltz-varianten',
  'Open Defense': 'Åpent forsvar',
  'Gligoric System': 'Gligorić-systemet',
  'Lasker Variation': 'Lasker-varianten',
  'Spassky Variation': 'Spasskij-varianten',
  'Yugoslav Variation': 'Jugoslavisk variant',
  Sicilian: 'Siciliansk',
  'London System': 'London-systemet',
  'Breyer Variation': 'Breyer-varianten',
  'Carlsbad Variation': 'Karlsbad-varianten',
  'Staunton Gambit': 'Staunton-gambiten',
  'Marshall Gambit': 'Marshall-gambiten',
  'Bronstein Variation': 'Bronstein-varianten',
  'Moscow Variation': 'Moskva-varianten',
  'Petrosian Variation': 'Petrosjan-varianten',
  'Polerio Defense': 'Polerio-forsvaret',
  'Baltic Defense': 'Baltisk forsvar',
  'Dutch Variation': 'Hollandsk variant',
  'Grünfeld Variation': 'Grünfeld-varianten',
  'Steiner Variation': 'Steiner-varianten',
  'Krause Variation': 'Krause-varianten',
  'Paulsen Attack': 'Paulsen-angrepet',
  'Maróczy Variation': 'Maróczy-varianten',
  'Alekhine Gambit': 'Aljechin-gambiten',
  'Sozin Attack': 'Sozin-angrepet',
  Classical: 'Klassisk',
  'Hanham Variation': 'Hanham-varianten',
  'Steinitz Defense': 'Steinitz-forsvaret',
  'Scotch Variation': 'Skotsk variant',
  'Classical System': 'Klassisk system',
  'Cambridge Springs Defense': 'Cambridge Springs-forsvaret',
  'Noa Variation': 'Noa-varianten',
  'Grob Gambit': 'Grob-gambiten',
  'Keres Defense': 'Keres-forsvaret',
  'Romanishin Variation': 'Romanisjin-varianten',
  'Old Benoni': 'Gammel Benoni',
  'Accelerated London System': 'Akselerert London-system',
  'Tartakower Defense': 'Tartakower-forsvaret',
  'Larsen Variation': 'Larsen-varianten',
  'Bayonet Attack': 'Bajonettangrepet',
  'Schlechter Variation': 'Schlechter-varianten',
  // Ledd som står inne i lengre navn, eller som oversikten bare beskriver med enkeltordene.
  "Queen's Pawn": 'Dronningbonde',
  // Navnet på funnet «Dragon» (trofeer.ts).
  Dragon: 'Dragevarianten',
  'Hyperaccelerated Dragon': 'Hyperakselerert drage',
  'with Max Lange Defense': 'med Max Lange-forsvar',
};

/**
 * Ord som viser at et ledd er beskrivende og ikke oppkalt etter en person eller et sted. Steder med eget
 * norsk navn (Moskva, Praha) står her også, så de ikke blir «Moscow-varianten».
 */
const BESKRIVENDE = new Set(
  `150 Accelerated Accepted Advance Aged Alien American Anglo Anti Apocalypse Arctic Argentine Argentinian Armenian
  Australian Austrian Banker Banzai Battery Bavarian Bayonet Beach Been Belgrade Big Bishop Black Blockade Bouncing
  Brick Brussels Bulgarian Castling Cavalry Center Central Chameleon Check Cheese Chinese Clam Classical Claw Closed
  Cobra Coca Cola Cologne Compromised Copenhagen Corkscrew Cormorant Counterthrust Crab Cracow Crocodile Czech Danish
  Declined Defensive Deferred Delayed Delta Development Dodo Dog Doll Double Dracula Drill Drunken Dutch Dynamic Edge
  Elbow Endgame England English Exchange Fianchetto Finnish First Fishing Flank Flexible Florentine Fluid Forcing
  Forgotten Fort Four French Frankenstein Fried Full Fully Gambit German Giraffe Gossip Grab Grand Great Hammer Halloween
  Hawk Hedgehog Hillbilly Hippopotamus Holding Hook Horny Horsefly Hungarian Icelandic Improved Indian Inner Intermezzo
  Italian King King's Kingfisher Kingside Knight Knight's Knights Lamb Lesser Lion Lithuanian Liver Lizard Lobster Long
  Mad Mafia Main Martian Mediterranean Medusa Mexican Millennium Modern Mongoloid Mongoose Moscow Mosquito Mustang Neo
  Nescafe Netherlands New Nightingale Normal Norwegian Old Oldtimer Omega Open Original Orthodox Outflank Pass Paw Pawn
  Pawns Penguin Pin Plasma Pole Polish Porcupine Positional Prague Prickly Primitive Prix Pseudo Pterodactyl Push Queen
  Queen's Queenside Rare Raptor Retreat Return Reversed Rhamphorhynchus Romanian Rooks Rotary Russian Sacrifice
  Scandinavian Scorpion Second Semi Sharp Short Shuffle Shy Siberian Sicilian Siesta Simul Six Slav Slow Small Snail
  Snake Spanish Standard Stone Stonewall Storm Storming Swap Swedish Swiss Symmetric Symmetrical Symmetry Three
  Thunderbunny Toilet Tour Traditional Transpositional Two Ukrainian Ultra Unicorn Valencian Venice Vienna Viennese Walk
  Wall Warsaw Wasp Wayward West Westphalian Whip Wild Wind Wing Wolf Woodchuck Wuss Yugoslav Zurich`.split(/\s+/),
);

/** Slutten av et variantnavn i bestemt form, etter et egennavn: Najdorf-varianten. */
const ETTER_NAVN: Record<string, string> = {
  Variation: 'varianten',
  Line: 'varianten',
  Attack: 'angrepet',
  Defense: 'forsvaret',
  Gambit: 'gambiten',
  Countergambit: 'motgambiten',
  System: 'systemet',
};

const NORSKE_BRIKKER: Record<string, string> = { N: 'S', B: 'L', R: 'T', Q: 'D' };
const TREKK = /^(\d+\.)?([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?|O-O(-O)?)[+#]?$/;
const erTrekkord = (ord: string) => TREKK.test(ord) || ord === 'and' || ord === '..';
const erTrekk = (tekst: string) => tekst.split(' ').every(erTrekkord);
/** Trekk i navnet skrives med norske brikkebokstaver: «with Bf5» blir «med Lf5». */
const norskeTrekk = (tekst: string) =>
  tekst
    .split(' ')
    .map((ord) => (ord === 'and' ? 'og' : TREKK.test(ord) ? ord.replace(/[NBRQ]/g, (b) => NORSKE_BRIKKER[b]) : ord))
    .join(' ');

/** Et egennavn: bare ord med stor forbokstav, og ingen av dem beskrivende. «Max Lange», «Cambridge Springs». */
const erEgennavn = (tekst: string) =>
  !tekst.includes("'") &&
  tekst.split(/[ -]/).every((ord) => /^[A-ZÀ-Þ]/.test(ord) && !BESKRIVENDE.has(ord) && !TREKK.test(ord));

function oversettLedd(ledd: string): string {
  const fast = FAMILIER[ledd] ?? LEDD[ledd];
  if (fast) return fast;
  const med = ledd.match(/^with (.+)$/);
  if (med) return erTrekk(med[1]) ? `med ${norskeTrekk(med[1])}` : ledd;
  if (erTrekk(ledd)) return norskeTrekk(ledd);
  const gambit = ledd.match(/^(.+) Gambit (Accepted|Declined)$/);
  if (gambit && erEgennavn(gambit[1])) return `${gambit[2] === 'Accepted' ? 'Mottatt' : 'Avslått'} ${gambit[1]}-gambit`;
  const variant = ledd.match(/^(.+) (Variation|Line|Attack|Defense|Gambit|Countergambit|System)$/);
  if (variant) {
    const [, navn, slag] = variant;
    // Bindestreken står bare foran siste ledd: Max Lange-angrepet, Richter-Rauzer-varianten.
    if (erEgennavn(navn)) return `${navn}-${ETTER_NAVN[slag]}`;
    if (erTrekk(navn)) return `${norskeTrekk(navn)}-${ETTER_NAVN[slag]}`;
  }
  return ledd;
}

/** Et åpningsnavn fra Lichess, eller en del av det, med norske navn der det finnes et etablert navn. */
export function norskApningsnavn(navn: string): string {
  return navn
    .split(/(: |, )/)
    .map((del) => (del === ': ' || del === ', ' ? del : oversettLedd(del)))
    .join('');
}
