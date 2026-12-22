// All tekst i grensesnittet på engelsk. Feltene er de samme som i nb.ts.

import type { Tekst } from './nb';
import type { Vurdering } from '../brett/vurdering';

const prosent = (andel: number) => `${Math.round(andel * 100)}%`;
const opplisting = (ord: string) => (liste: string[]) =>
  liste.length <= 1
    ? (liste[0] ?? '')
    : liste.length === 2
      ? `${liste[0]} ${ord} ${liste[1]}`
      : `${liste.slice(0, -1).join(', ')}, ${ord} ${liste[liste.length - 1]}`;
const og = opplisting('and');
const eller = opplisting('or');
/** Et tap i centibønder som tekst, med én desimal: «0.5 pawns», «1 pawn», «2.5 pawns». */
const bonder = (cp: number) => {
  const antall = Math.round(Math.abs(cp) / 10) / 10;
  return `${antall.toLocaleString('en')} ${antall === 1 ? 'pawn' : 'pawns'}`;
};
// Stockfish sin vurdering sett fra hvit: +0,3, −1,2, #3 for matt om tre trekk, og 1–0 når stillingen er matt.
const tall = (cp: number, fortegn: 'exceptZero' | 'never') =>
  (cp / 100).toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: fortegn });
const vurdering = (v: Vurdering, kort = false) =>
  v.matt === 0
    ? v.cp > 0 ? '1–0' : '0–1'
    : v.matt !== undefined
      ? `#${(kort ? Math.abs(v.matt) : v.matt).toLocaleString('en')}`
      : tall(v.cp, kort ? 'never' : 'exceptZero');
const flertall = (n: number, en: string, flere = `${en}s`) => `${n.toLocaleString('en')} ${n === 1 ? en : flere}`;

/** Milliseconds as seconds with one decimal, like "3.4 s". */
const sekunder = (ms: number) => `${(ms / 1000).toLocaleString('en', { maximumFractionDigits: 1 })} s`;

/** Material in pawns, the way a chess player says it: a piece is 3, a rook 5 and the queen 9. */
const materiell = (bonder: number) =>
  ({ 1: 'a pawn', 2: 'two pawns', 3: 'a piece', 5: 'a rook', 9: 'the queen' })[bonder] ?? `material worth ${bonder} pawns`;

export const en: Tekst = {
  kode: 'en',
  sprakNavn: 'English',
  prosent,
  navn: 'Openchesstools',
  ramme: {
    innstillinger: 'Settings',
    bunntekst: 'Free software under GPL-3.0. Without signing in, your progress is stored only in this browser.',
    nyVersjon: 'A new version of Openchesstools is ready.',
    lastInnPaNytt: 'Reload',
    tilMorkt: 'Switch to dark theme',
    tilLyst: 'Switch to light theme',
  },
  finn: {
    knapp: 'Find a tool',
    tittel: 'Find a tool',
    felt: 'The name of a tool, or the square it is on',
    plass: 'Name or square, such as a3',
    ingen: 'No tool by that name.',
    lukk: 'Close',
    rute: (r: string) => `Square ${r}`,
  },
  hjem: {
    tittel: 'Tools for getting better at chess.',
    beskrivelse:
      'Free chess tools: an opening trainer where you practise openings the way they are actually played, a game analysis and a blunder check where you practise spotting blunders. No account needed.',
    ingress: 'Free and open, and you do not need an account. Without signing in, your progress is stored in your browser.',
    start: 'Start the opening trainer',
    fortsett: 'Pick up where you left off',
    verktoy: 'Tools',
    kommer: 'Coming',
    planlagte: { taktikk: { navn: 'Tactics puzzles', beskrivelse: 'Find the best move in positions with a tactical solution.' } },
    /** Når i et parti verktøyet er til hjelp. Verktøyene er gruppert etter det. */
    faser: { alle: 'All', for: 'Before the game', under: 'During the game', etter: 'After the game' },
    filter: 'When do you need it?',
  },
  konto: {
    tittel: 'Account',
    forklaring: 'Sign in to have your progress on all your devices, and to make sure it is not lost. Everything works without it too.',
    knapp: (hvem?: string) => (hvem ? `Account: signed in as ${hvem}` : 'Account: signed in'),
    knappUtlogget: 'Account: not signed in',
    loggInn: 'Sign in',
    ikkeKlar:
      'Signing in is not available right now, perhaps because you are offline. You can keep training as usual, and your progress is stored in the browser.',
    loggInnIgjen: 'Sign in again',
    loggUt: 'Sign out',
    innlogget: (hvem: string) => `Signed in as ${hvem}.`,
    innloggetUtenNavn: 'You are signed in.',
    utlopt: 'Your sign-in has expired. Sign in again, and your progress will be moved over to your account. You can keep training meanwhile.',
    utloggingForklaring:
      'When you sign out, your progress is removed from this browser. It stays in your account and comes back when you sign in again.',
    usendt: 'Some of your progress has not reached your account yet, perhaps because you are offline. If you sign out now, it will be lost.',
    loggUtLikevel: 'Sign out anyway',
    avbryt: 'Cancel',
    slettKonto: 'Delete account',
    slettKontoSporsmal:
      'Delete your account and everything it has stored? Your progress stays in this browser, without an account. This cannot be undone.',
    slettKontoFeil: 'The account was not deleted. Try again when you are online.',
    kontoSlettet: 'Your account is deleted. Your progress is now only in this browser.',
  },
  ikkeFunnet: {
    tittel: 'Page not found',
    forklaring: 'This address does not lead anywhere. The link may be old, or there may be a typo in it.',
    tilForsiden: 'Go to the front page',
  },
  personvern: {
    tittel: 'Privacy',
    lenke: 'Privacy',
    lesMer: 'Read about privacy',
    sistEndret: 'Last changed 1 December 2026.',
    ingress:
      'Openchesstools is a free hobby project run by a private individual, Terje, who is responsible for the data. All tools can be used without an account. If you sign in, as little as possible is stored, and nothing is used for advertising, sold or shared with others.',
    deler: [
      {
        tittel: 'Without signing in',
        avsnitt: [
          'Your progress and settings are stored only in your browser and are never sent to us. You can delete your progress under Settings, or everything by clearing your browser data.',
          'We use no analytics and no cookies for tracking.',
        ],
      },
      {
        tittel: 'When you sign in',
        avsnitt: [
          'Signing in is handled by Clerk (Clerk, Inc. in the USA). Clerk stores your email address, and if you sign in with Google, also the name and profile picture Google provides. Clerk uses cookies to keep you signed in. The data is transferred to the USA under the EU–US Data Privacy Framework.',
          'Our own server stores only the Clerk id of your account and your progress: your answers, trophies and your settings for level and rewards. We do not store your email address or name.',
          'The purpose is to give you the same progress on several devices, and to make sure it is not lost. The basis is that you asked for this yourself by creating an account.',
        ],
      },
      {
        tittel: 'Who processes the data',
        avsnitt: [
          'The website and server are run on Cloudflare, which also stores the progress of the accounts. Cloudflare processes technical data, such as your IP address, to deliver the pages.',
          'The fonts on the website are loaded from Google Fonts, so your browser contacts Google when a page loads.',
          'No other users can see what your account has stored.',
        ],
      },
      {
        tittel: 'How long',
        avsnitt: [
          'The data is kept for as long as you have the account. You can delete the account yourself under Settings. The account at Clerk and everything it has stored on the server are then deleted, and your progress stays in your browser, without an account.',
          'When you sign out, your progress is removed from the browser. It remains in your account.',
        ],
      },
      {
        tittel: 'Your rights',
        avsnitt: [
          'You can ask for access to, correction of and deletion of the data about you. You can do most of it yourself: under Settings you can save a copy of your progress to a file and delete your account. You can also complain to the Norwegian Data Protection Authority (datatilsynet.no).',
        ],
      },
      {
        tittel: 'Children',
        avsnitt: ['Children under 13 need consent from a parent or guardian to create an account. Without an account, anyone can use the tools.'],
      },
    ],
    kontakt: 'Contact',
    kontaktTekst:
      'If you have questions about privacy, you can send an email to Terje. The address is shown only when you press the button, so it is not so easily collected automatically.',
    visAdresse: 'Show the email address',
  },
  innstillinger: {
    tittel: 'Settings',
    sprak: 'Language',
    sprakHjelp: 'Applies to the whole toolbox in this browser.',
    tema: 'Theme',
    temaHjelp: 'Applies to the whole toolbox in this browser. On larger screens you can also switch with the button at the top of the page.',
    temaer: { system: 'Same as device', lys: 'Light', mork: 'Dark' },
    sikkerhetskopi: 'Progress in this browser',
    forklaring:
      'Without signing in, your progress is stored only in this browser. Save a copy to a file before you switch computers or clear your browser data. A copy you load is added to the progress here.',
    forklaringKonto:
      'Your progress is stored in your account, and this browser has a copy. A copy you load from a file is added to your progress and sent to your account. To delete your progress, first delete your account under Account, then the copy here.',
    slettHer: 'Delete progress',
    slettHerSporsmal:
      'Delete your answers, trophies and settings in this browser? Language and theme stay as they are. This cannot be undone, so save a copy first if you want to keep them.',
    slettetHer: 'Your progress has been deleted.',
    avbryt: 'Cancel',
    eksporter: 'Save copy to file',
    importer: 'Load from file',
    importert: 'The copy has been loaded.',
    importFeil: 'The file could not be read.',
  },
  brett: {
    vurdering: (v: Vurdering) => vurdering(v),
    vurderingKort: (v: Vurdering) => vurdering(v, true),
    vurderingsstolpe: (v: string) => `Stockfish: ${v}, from White's side`,
    vurderingVenter: 'Stockfish is evaluating the position …',
  },
  partianalyse: {
    san: (san: string) => san,
    navn: 'Game Analysis',
    beskrivelse: 'Step through a game and see the best move it was realistic to find at your level.',
    tittel: 'Analyse a game',
    forklaring:
      'The best move a chess engine finds is often one you would never see. Maia-3, a model trained on millions of Lichess games, knows which moves players at your level actually consider. The analysis shows the best of them in each position, and separates the mistakes you should have avoided from those almost everyone at the level makes.',
    pgn: 'The game in PGN',
    pgnHjelp: 'From Lichess, Chess.com or another chess program. Only the main line is analysed.',
    analyser: 'Analyse',
    tom: 'No moves found. Paste a game in PGN.',
    ulovlig: (nummer: number, hvit: boolean, trekk: string) => `${nummer}${hvit ? '.' : '…'} ${trekk} is not a legal move in the game.`,
    hvit: 'White',
    sort: 'Black',
    rating: (farge: string) => `Rating for ${farge}`,
    ratingHjelp: 'Maia is trained on Lichess, so a Lichess rating fits best. Without a rating in the game, 1500 is used.',
    analyserer: (ferdig: number, av: number) => `Analysing move ${ferdig} of ${av} …`,
    ferdig: (av: number) => `All ${av} moves are analysed.`,
    start: 'To start',
    forrige: 'Previous move',
    neste: 'Next move',
    slutt: 'To end',
    snu: 'Flip the board',
    nytt: 'New game',
    trekkliste: 'The moves of the game',
    trekk: (nummer: number, hvit: boolean, trekk: string) => `${nummer}${hvit ? '.' : '…'} ${trekk}`,
    merker: { glipp: 'Slip', naturlig: 'Natural mistake', funnet: 'Good find' },
    antall: {
      glipp: (n: number) => flertall(n, 'slip'),
      naturlig: (n: number) => flertall(n, 'natural mistake'),
      funnet: (n: number) => flertall(n, 'good find'),
    },
    merkeHjelp: {
      glipp: 'A mistake most players at the level avoid.',
      naturlig: 'A mistake most players at the level make.',
      funnet: 'A good move where most players at the level go wrong.',
    },
    forklarMerke: {
      glipp: (andel: number, elo: number) => `${prosent(andel)} of players around ${elo} find a move that holds the position here.`,
      naturlig: (andel: number, elo: number) =>
        `Only ${prosent(andel)} of players around ${elo} find a move that holds the position here, so this is a mistake almost everyone at the level makes.`,
      funnet: (andel: number, elo: number) => `${prosent(andel)} of players around ${elo} go wrong here.`,
    },
    innenRekkevidde: (elo: number) => `Within reach around ${elo}`,
    besteInnenRekkevidde: 'Best within reach',
    spilt: 'Played',
    holder: 'holds',
    feil: 'mistake',
    ingenHolder: 'None of the moves that are common at the level hold the position here.',
    stockfish: (trekk: string, v: Vurdering, andel?: number) =>
      `Stockfish: ${trekk} (${vurdering(v)})${andel === undefined ? '' : `, played by ${prosent(andel)} at the level`}.`,
    etterTrekket: (trekk: string, v: Vurdering) => `After ${trekk}: ${vurdering(v)}.`,
    sluttstilling: 'The game is over.',
    pilene: (elo: number) =>
      `The arrows show the moves within reach around ${elo}: green ones hold, red ones are mistakes. The move that was played is dark blue.`,
    venter: 'Waiting for the analysis …',
    provHjelp: 'Move a piece or click a move in the list to try it. The opponent replies with the most common move at the level.',
    prov: (trekk: string) => `Try ${trekk}`,
    sidelinje: 'Sideline',
    iStedetFor: (trekk: string) => `Instead of ${trekk} in the game.`,
    etterPartiet: 'From the final position of the game.',
    iSidelinjen: 'Next in the sideline',
    tilbake: 'Back to the game',
    stockfishFeil: 'Stockfish does not work in this browser, so the moves cannot be evaluated.',
    maiaFeil: 'Maia does not work in this browser, so the moves get no marks.',
    kreditering:
      'Stockfish evaluates the moves. Maia-3 is made by CSSLab at the University of Toronto and is free software under AGPL-3.0.',
  },
  vaktpost: {
    san: (san: string) => san,
    navn: 'Blunder Check',
    beskrivelse: 'Watch a game at your level, and stop it when someone blunders.',
    tittel: 'Who blunders first?',
    forklaring:
      'Two players at your level play a game, and you step through it move by move. Sooner or later one of them blunders. Press “Blunder!” when it happens, and play the punishment. The faster you see it, the better. Most moves are perfectly fine, so do not press on everything.',
    rating: 'Rating',
    ratingHjelp:
      'Both sides play like Lichess players at this rating, blunders and all. A blunder only counts if players at the level can find the punishment.',
    farge: 'You see the board from',
    fargeHjelp: 'The board stays put. Blunders can come from either side.',
    modus: 'How you practise',
    modi: { stige: 'The ladder', fritt: 'Choose yourself' },
    modusHjelp: {
      stige: 'The ladder picks the rating, and you step through the game yourself. From silver you also have to spot blunders quickly. Do well and you go up. Struggle and you go down.',
      fritt: 'You pick rating and pace yourself. These games do not count on the ladder.',
    },
    begynnPa: 'Start the ladder at',
    stigen: 'The ladder',
    grader: { bronse: 'Bronze', solv: 'Silver', gull: 'Gold', krone: 'Crown' },
    gradIRating: (grad: string, elo: number) => `${grad} at ${elo}`,
    motGrad: (grad: string, tid: number | null) =>
      `Next: ${grad.toLowerCase()}${tid === null ? '' : `, with time to spot under ${sekunder(tid)}`}`,
    toppen: 'You hold the crown at the top of the ladder. Now keep it.',
    stigeKrav: (arvakenhet: number, presisjon: number, tid: number | null, partier: number, kritiske: number, ned: number) =>
      `You get the grade with ${prosent(arvakenhet)} alertness and ${prosent(presisjon)} precision${tid === null ? '' : `, and a time to spot under ${sekunder(tid)}`}, over your latest games. It takes at least ${partier} games and ${kritiske} blunders. Drop below ${prosent(ned)} alertness and you go down a step.`,
    kroneGir: (elo: number) => `The crown takes you on to ${elo}.`,
    malt: (verdi: number | null, mal: number) => `${verdi === null ? '–' : prosent(verdi)} of ${prosent(mal)}`,
    partierPaTrinnet: (n: number, mal: number) => `${Math.min(n, mal)} of ${mal} games`,
    kritiskePaTrinnet: (n: number, mal: number) => `${Math.min(n, mal)} of ${mal} blunders`,
    nyGrad: 'New grade',
    nesteParti: (elo: number, grad: string) => `Next game: around ${elo}, for ${grad.toLowerCase()}.`,
    nedTrinn: 'One step down',
    nedForklaring: (elo: number, grad: string) => `That was a bit much. Next game: around ${elo}, for ${grad.toLowerCase()}.`,
    paStigen: 'On the ladder',
    hvit: 'White',
    sort: 'Black',
    tempo: 'Pace',
    tempoer: { manuelt: 'Manual', rolig: 'Calm', vanlig: 'Normal', raskt: 'Fast' },
    sekunder: (s: number) => `${s.toLocaleString('en')} s per move`,
    selv: 'you move on yourself',
    tempoHjelp:
      'In manual mode you move on with Next or the right arrow, and the time until you spot a blunder is measured. With a countdown the game moves on by itself.',
    start: 'Start the game',
    spillere: (elo: number) => `Two players around ${elo}`,
    gjorKlar: 'Setting up the pieces …',
    stopp: (nedtelling: boolean) => (nedtelling ? 'Stop' : 'Blunder!'),
    tast: 'Space',
    hoppOver: 'Next',
    sisteTrekk: 'Last move:',
    holdForA: 'Hold to see the position before the move, and let go to see the move again.',
    tittStart: 'Starting position',
    tittEtter: (trekk: string) => `After ${trekk}`,
    tittTilbake: 'Back to the game',
    hoppOverHjelp: 'Skip to the next move when you can see there is no blunder.',
    iTrekket: (hvit: boolean) => `${hvit ? 'White' : 'Black'} to move`,
    svarStopp: (hvit: boolean) => `What was the blunder? Play the punishment for ${hvit ? 'White' : 'Black'}.`,
    svarBom: (hvit: boolean) => `A blunder just went by! Can you find the punishment for ${hvit ? 'White' : 'Black'}?`,
    venter: 'Stockfish is thinking …',
    visSvaret: 'Show the answer',
    ingentingLikevel: 'Nothing after all',
    fortsett: 'Continue',
    utfall: { treff: 'Hit', sett: 'Seen', bonus: 'Bonus', bom: 'Miss', falsk: 'False alarm' },
    antall: {
      treff: (n: number) => flertall(n, 'hit'),
      sett: (n: number) => `${n} seen`,
      bonus: (n: number) => flertall(n, 'bonus', 'bonuses'),
      bom: (n: number) => flertall(n, 'miss', 'misses'),
      falsk: (n: number) => flertall(n, 'false alarm'),
    },
    utfallHjelp: {
      treff: 'You stopped for a blunder and found the punishment.',
      sett: 'You stopped for a blunder, but did not find the punishment.',
      bonus: 'You stopped for a small mistake and punished it. Counts as a correct stop, but not towards alertness.',
      bom: 'A blunder you did not stop for.',
      falsk: 'You stopped, but there was nothing to punish.',
    },
    /** `bukk` has the move number in front. `n` picks the exclamation, so it is not the same every time. */
    treff: (bukk: string, trekk: string, n = 0) =>
      `${['Well spotted!', 'Got it.', 'Exactly.', 'Nice.'][n % 4]} ${bukk} was a blunder, and ${trekk} punishes it.`,
    sett: (bukk: string, trekk: string) => `Right to stop, ${bukk} was a blunder. But ${trekk} is not the punishment.`,
    settUtenTrekk: (bukk: string) => `Right to stop, ${bukk} was a blunder. Here is the punishment.`,
    bom: (bukk: string) => `${bukk} was a blunder, and it slipped by.`,
    bomProvd: (trekk: string, holdt: boolean) =>
      holdt ? `${trekk} is the punishment, so you see it. Next time, see it before you move on.` : `${trekk} is not the punishment.`,
    bonus: (bukk: string, trekk: string) =>
      `${bukk} was no blunder, just a small mistake. But ${trekk} punishes it, so you get a bonus.`,
    /** `trekk`: the user's move, or null. `liten`: whether the move was at least a small mistake. */
    falsk: (bukk: string, trekk: string | null, liten: boolean) =>
      liten
        ? `${bukk} was just a small mistake, not a blunder${trekk ? `, and ${trekk} does not punish it` : ''}.`
        : `${bukk} was a perfectly fine move. Nothing to punish here.`,
    /** `linje`: the punishment in SAN, `gevinst`: what it wins, in pawns. */
    straffen: (linje: string, gevinst: number | 'matt') =>
      `The punishment is ${linje}, and ${gevinst === 'matt' ? 'it is mate' : `it wins ${materiell(gevinst)}`}.`,
    stoppetEtter: (ms: number) => `You spotted the blunder after ${sekunder(ms)}.`,
    tidsbonus: 'Time bonus',
    tidsbonusHjelp: (ms: number) => `A hit in under ${sekunder(ms)}.`,
    /** Kort overskrift for tid til stopp i tabellen i vaktboka. */
    tid: 'Time',
    sekunderKort: sekunder,
    tidTilStopp: 'Time to spot',
    tidHjelp:
      'How long the position after a blunder stood before you raised the alarm. It is the median, so one long pause does not count for much.',
    maltTid: (verdi: number | null, mal: number) => `${verdi === null ? '–' : sekunder(verdi)} of at most ${sekunder(mal)}`,
    tidsbonuser: (n: number) => flertall(n, 'time bonus', 'time bonuses'),
    spillAv: 'Play the punishment',
    spillAvHjelp: 'See the blunder and the punishment move by move, until the gain is secured.',
    pause: 'Pause',
    forrigeTrekk: 'Previous move',
    nesteTrekk: 'Next move',
    tilbake: 'Back to the position',
    finner: (andel: number, elo: number) => `${prosent(andel)} of players around ${elo} find the punishment.`,
    innenRekkevidde: (elo: number) => `What players around ${elo} play here`,
    besteInnenRekkevidde: 'Best within reach',
    ditt: 'Your move',
    holder: 'holds',
    feil: 'mistake',
    stockfish: (trekk: string, v: Vurdering) => `Stockfish wants ${trekk} (${vurdering(v)}).`,
    iPartiet: (trekk: string, holdt: boolean | null) =>
      `In the game, ${trekk} was played${holdt === null ? '' : holdt ? ', which holds' : ', which is a mistake'}.`,
    pilene: (bukk: boolean) =>
      `Green arrows ${bukk ? 'punish the blunder' : 'hold'}, red ones ${bukk ? 'do not' : 'are mistakes'}. Your move is dark blue.`,
    paRad: (n: number) => `${n} in a row`,
    arvakenhet: 'Alertness',
    arvakenhetHjelp: 'How many of the blunders you stopped for.',
    presisjon: 'Precision',
    presisjonHjelp: 'How many of your stops were right. Bonuses count.',
    funnet: 'Found the punishment',
    funnetHjelp: 'How often you also found the punishment when you stopped for a blunder.',
    settAv: (sett: number, av: number) => `${sett} of ${av}`,
    vaktbok: 'Logbook',
    vaktbokHjelp: (n: number) => (n === 1 ? 'Your last game.' : `Your last ${n} games, counted together.`),
    sistePartier: 'Recent games',
    dato: 'Date',
    dag: (tid: number) => new Date(tid).toLocaleDateString('en', { day: 'numeric', month: 'short' }),
    avbrutt: 'abandoned',
    trekkliste: 'The moves of the game',
    slutt: {
      matt: 'The game ended in checkmate.',
      patt: 'The game ended in stalemate.',
      remis: 'The game ended in a draw.',
      avgjort: 'The game is decided, so we stop here.',
      lengde: 'The game has gone on long enough.',
    },
    oppsummering: 'How it went',
    oyeblikk: 'Your alarms and the blunders that slipped by',
    ingenOyeblikk: 'No blunders and no stops. A quiet game.',
    stilling: (nummer: number, hvit: boolean) => `${nummer}${hvit ? '.' : '…'}`,
    sluttstilling: 'The final position',
    nyttParti: 'New game',
    avslutt: 'Quit',
    motorFeil: 'Stockfish or Maia does not work in this browser, so the game cannot be played.',
    kreditering:
      'The game is played by Maia-3, made by CSSLab at the University of Toronto and free software under AGPL-3.0. Stockfish evaluates the moves.',
  },
  apningstrener: {
    // Lichess skriver trekkene med engelske brikkebokstaver, og navnene på engelsk.
    san: (san: string) => san,
    apningsnavn: (navn: string) => navn,
    navn: 'Opening Trainer',
    beskrivelse: 'Practise openings the way they are actually played, until the moves stick.',
    velgApning: 'Choose an opening',
    sok: 'Search for an opening',
    farge: 'You play',
    hvit: 'White',
    sort: 'Black',
    niva: 'Level',
    nivaer: (grenser: number[]) => [
      `Under ${grenser[0]}`,
      ...grenser.slice(1).map((g, i) => `${grenser[i]}–${g - 1}`),
      `${grenser[grenser.length - 1]} and above`,
    ],
    partier: (n: number) => flertall(n, 'game'),
    ingenTreff: 'No openings match the search.',
    viserForste: (n: number) => `Showing the ${n} most common. Search to find more.`,
    slikTrenerDu:
      'You play your own moves, and the opponent answers with what people at your level actually play. Your moves are compared with master games and Stockfish. What you do not know yet comes back later in the same session. What you know comes back the next day, and then less and less often.',
    begynnHer: 'A good place to start',
    begynnHerHjelp: 'The most played openings on Lichess, seen from the side that chooses them.',
    trenSomFarge: (farge: string) => `Train as ${farge.toLowerCase()}`,
    nivaHjelp:
      'The opponent plays like Lichess players with this rating (the average of the two in the game). Your own moves are always judged against master games, whatever the level.',
    settOppKort: 'Have a particular position in mind? Play the moves on a board and train from there.',
    fortsett: 'Continue',
    fortsettHjelp: (variant: string, farge: string) => `Continue ${variant} as ${farge.toLowerCase()}`,
    flereValg: (variant: string, farge: string) => `More options for ${variant} as ${farge.toLowerCase()}`,
    slettDenne: 'Delete progress here',
    slettHeleFamilien: (familie: string) => `Delete everything in ${familie}`,
    klareNa: (n: number) => `${flertall(n, 'position')} ready for review`,
    nesteRepetisjon: (forfall: number, na: number) => {
      const min = Math.ceil((forfall - na) / 60000);
      if (min < 60) return `Next review in ${min} min`;
      const dag = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
      const dager = dag(forfall) - dag(na);
      if (dager === 0) return `Next review in ${Math.round(min / 60)} h`;
      return dager === 1 ? 'Next review tomorrow' : `Next review in ${dager} days`;
    },
    ingenRepetisjon: 'Nothing to review yet',
    pagaende: 'Continue where you left off',
    sisteUke: 'Last seven days',
    ukeNye: (n: number) => (n === 1 ? 'new position' : 'new positions'),
    ukeSitter: (n: number) => (n === 1 ? 'more position sticks' : 'more positions stick'),
    ukeSteg: (n: number) => (n === 1 ? 'new step' : 'new steps'),
    byggVidere: 'Build on it',
    byggVidereHjelp: 'Suggestions based on the openings you have climbed steps in.',
    videreVariant: (fra: string) => `Continues from ${fra} and follows the moves you already play.`,
    videreFarge: (farge: string) => `You have climbed steps as ${farge.toLowerCase()}. Learn the opening from the other side too.`,
    slettTittel: 'Delete progress',
    slettKreverNett: 'The progress was not deleted. When you are signed in, it is deleted on the server, so you need to be online.',
    slettEn: (variant: string, farge: string) =>
      `Delete your progress in ${variant} as ${farge.toLowerCase()}? All your answers there will be deleted, and this cannot be undone.`,
    slettAlle: (familie: string) =>
      `Delete all progress in ${familie}, with both colours and every opening? This cannot be undone.`,
    slett: 'Delete',
    avbryt: 'Cancel',
    apningerUnder: (n: number) => flertall(n, 'opening'),
    visUnder: (navn: string) => `Show the openings under ${navn}`,
    skjulUnder: (navn: string) => `Hide the openings under ${navn}`,
    trenSom: (navn: string) => `Train ${navn} as`,
    settOpp: 'Set up the position yourself',
    settOppHjelp:
      'Play the moves for both sides on the board. You will see which opening it is, and can train from exactly that position.',
    ingenApning: 'No known opening starts on the way here.',
    etterApningen: (n: number) => `${flertall(n, 'move')} after the opening’s starting position`,
    trenesSom: (navn: string, n: number) =>
      n === 0 ? `Trained as ${navn}.` : `Trained as ${navn}, ${flertall(n, 'move')} after the starting position.`,
    ingenTreningsapning: 'None of the openings you can train in has its starting position on the way here.',
    gaTilTrekk: 'Go back here',
    henterStillinger: 'Loading positions …',
    partierHer: (n: number) => `${flertall(n, 'game')} at your level in this position.`,
    forSjelden: 'This position is too rare to train from. Go back a few moves.',
    startHerfra: 'Train from here',
    angre: 'Undo move',
    nullstill: 'Reset',
    videreHerfra: 'Openings that continue from here',
    ingenVidere: 'No named openings continue from this position.',
    egenUtgang: 'own starting position',
    manglerData: 'The opening could not be loaded. Check that you are online, and reload the page.',
    ukjentApning: 'Could not find this opening. Choose another one from the list.',
    laster: 'Loading the opening …',
    kilde: (kilde: string) => `Statistics from ${kilde}.`,
    bytt: 'Change opening',
    dinTur: (farge: string) => `${farge} to move. What do you play?`,
    dinTurEtter: (trekk: string) => `Your opponent played ${trekk}. What is your answer?`,
    repeterer: 'Review',
    motstanderTenker: 'The opponent is moving …',
    vurderer: 'Stockfish is checking the move …',
    slutt: 'The line ends here. The position is too rare to say what your opponent would play, and masters have rarely been here.',
    sluttDybde: (n: number, krav: number, steg: number) =>
      `The line stops here for now: you are practising your first ${n} moves. Get each position on the line right ${krav} times in a row without help, and it goes ${steg} moves further.`,
    dypere: (n: number) => `You know the line this far, so now it continues to ${n} moves.`,
    nyLinje: 'New line',
    provIgjen: 'Try again, or pick one of the good moves in the list. The arrows show them on the board.',
    provAnnet: 'Try a different move. You have already answered here on this line, so this attempt does not count.',
    gaTilbake: 'Go back',
    gaTilbakeHjelp: 'Go back to the last time it was your move, and try something else.',
    provAnnetHer: 'Go back here and try a different move',
    trekkTilbakeHjelp: 'Tap one of your moves to go back there and try something else.',
    trekkTilbakeHjelpHover: 'Point at a move to see the position. Click one of your own moves to go back there and try something else.',
    trekkmerke: {
      teori: 'Theory',
      ingen: 'No theory here, good according to Stockfish',
      utenfor: 'Out of theory',
      bedre: 'There is better theory',
      tvilsomt: 'Dubious theory move',
      avvik: 'Not the best theory',
    },
    trekk: 'Moves',
    utfall: {
      riktig: 'Correct',
      tvilsomt: 'Correct, but dubious',
      utenfor: 'Good, but out of theory',
      utenTeori: 'Good, and no theory here',
      feil: 'Mistake',
      ukjent: 'Not assessed',
      byttet: 'Continuing with theory',
      bedre: 'Correct, but there is better',
    },
    byttet: (trekk: string) =>
      `You continue with ${trekk}. The position comes back later in this session, so you get to practise the move.`,
    avvik: {
      utenfor: 'Out of theory',
      bedre: 'There is better theory',
      tvilsomt: 'Dubious theory move',
      heller: (trekk: string[]) => `Masters prefer ${eller(trekk)}.`,
      bedreEnn: (trekk: string[]) => `Stockfish thinks ${og(trekk)} ${trekk.length === 1 ? 'is' : 'are'} clearly better.`,
      frivillig: 'If you play this line on purpose, that is perfectly fine. If you would rather follow theory, you can pick a move below.',
      vant: 'Same choice as last time. That is perfectly fine if this is your line.',
      dittTrekk: 'your move',
      bedreMerke: 'better',
    },
    velgTeori: 'Point at a move to see it on the board, and click to play it instead of yours.',
    velgTeoriBeroring: 'Tap a move to see it on the board, and tap again to play it instead of yours.',
    trykkIgjen: 'Tap again to play the move',
    medHint: 'You used a hint, so the position comes back a little more often instead of less often.',
    medSvar: 'You saw the answer, so the position comes back later in this session, as if you had not remembered it.',
    nyttValg: (forrige: string, nytt: string) =>
      `Last time you played ${forrige} here. Coverage and mastery are now counted along ${nytt}, so the numbers may drop until you have been through the lines after it.`,
    visHint: 'Show hint',
    visSvaret: 'Show the answer',
    ingentingLikevel: 'Nothing after all',
    henterHint: 'Getting a hint …',
    hintTekst: (felt: string) => `Hint: move the piece on ${felt}.`,
    svarTekst: (trekk: string) => `The answer: ${trekk}. Play it on the board.`,
    ingenHint: 'No hint found here.',
    skrivTrekk: 'Type the move',
    skrivTrekkValg: 'Show a field for typing moves',
    skrivTrekkValgHjelp: 'For those who would rather type moves, such as Nf3, than move the pieces.',
    visVurderingValg: 'Show the Stockfish evaluation',
    visVurderingValgHjelp:
      "A bar next to the board shows who stands better, and the number is shown with the verdict on your move. +0.5 means White is half a pawn better, −0.5 that Black is. While it is your move, the bar stays on the position before your opponent's move, so it does not give away a blunder.",
    vurderingDom: (v: string) => `Stockfish ${v}`,
    skrivTrekkHjelp: 'For example Nf3, Bc4, exd5 or O-O. Pieces: K, Q, R, B, N.',
    spillTrekket: 'Play',
    forstarIkke: (tekst: string) => `“${tekst}” is not a valid move here.`,
    linjenFerdig: 'Line complete',
    linjeTall: (godkjent: number, medHjelp: number, feil: number) =>
      [
        `${godkjent} accepted`,
        ...(medHjelp ? [`${medHjelp} with help`] : []),
        flertall(feil, 'mistake'),
      ].join(' · '),
    tilbakeSnart: (nr: number[]) =>
      nr.length === 1
        ? `Back later in this session: the position at move ${nr[0]}.`
        : `Back later in this session: the positions at moves ${og(nr.map(String))}.`,
    ingenTelte: 'No new answers count on this line.',
    nyLinjeHjelp: 'Press Enter for a new line.',
    riktig: (trekk: string, andel: number) => `${trekk} is theory: it is played in ${prosent(andel)} of master games here.`,
    tvilsomt: (trekk: string, andel: number, tap: number, score: number | null) =>
      `${trekk} is theory (${prosent(andel)} of master games)${score === null ? '' : ` and scores ${prosent(score)} in practice`}, but Stockfish thinks it loses ${bonder(tap)} compared to the best move.`,
    utenfor: (trekk: string) => `${trekk} is a good move, but masters rarely play it here.`,
    utenforUtenTeori: (trekk: string) =>
      `${trekk} is a good move. Masters have rarely been in this position, so Stockfish decides alone.`,
    feil: (trekk: string) => `${trekk} is neither theory nor a good move here. The move is taken back.`,
    tabbe: (trekk: string, tap: number) =>
      tap >= 1000
        ? `Your opponent’s ${trekk} was a blunder that, according to Stockfish, loses the game.`
        : `Your opponent’s ${trekk} was a blunder that, according to Stockfish, loses ${bonder(tap)}.`,
    finnStraffen: 'Find the move that punishes it.',
    straffet: (trekk: string) => `Your opponent’s ${trekk} is a common blunder, and you punished it!`,
    straffetMerke: 'Blunder punished',
    ikkeVurdert: (trekk: string) => `Stockfish could not assess ${trekk}, so the move stands without assessment and is not saved.`,
    teoriHer: 'Theory here (master games)',
    teoriFor: 'Theory in the position before your move (master games)',
    godeFor: 'Good moves in the position before your move',
    godeHer: 'Good moves at your level',
    godeStockfish: 'Good moves according to Stockfish',
    forklaring: 'Explanation',
    kildeWikibooks: 'From Wikibooks (CC BY-SA)',
    dekning: 'Coverage',
    dekningHjelp: 'How much you have been through of what your opponents play against your moves.',
    mestring: 'Mastery',
    mestringHjelp: 'How well what you have been through sticks over time.',
    rekke: (dager: number) => `${flertall(dager, 'day')} in a row`,
    opplasing: (trinn: number, antall: number) => `Replies: stage ${trinn + 1} of ${antall}`,
    dybde: (n: number) => (n === Infinity ? 'Depth: the whole line' : `Depth: ${flertall(n, 'move')}`),
    fremdrift: 'Progress in the opening',
    motNesteSteg: 'Towards the next step',
    linjekart: 'Line map',
    linjekartHjelp: 'Each ring is one of your moves, and each slice a position. The more often opponents lead you there, the bigger the slice.',
    kartUsett: 'Not seen',
    kartSett: 'Seen',
    kartSitter: 'Sticks',
    kartNeste: 'Next step',
    kartStart: 'The starting position',
    kartHer: 'you are here',
    kartVelg: 'Point at or tap a slice to see the line there.',
    kartOv: 'Practise from here',
    kartOvHjelp: 'The lines start in this position. Your answers count for the whole opening too.',
    kartHele: 'Back to the whole opening',
    mobil: {
      tilbake: 'Back to the openings',
      mer: 'More about the opening',
      apneArk: 'Show progress, line map and moves',
      lukk: 'Close',
      spill: (trekk: string) => `Play ${trekk}`,
      byttTil: (trekk: string) => `Switch to ${trekk}`,
      viser: (trekk: string) => `Showing ${trekk}`,
      flyttHjelp: 'Drag a piece, or tap the piece and then the square.',
      velgTrekk: 'Choose a move',
      omStillingen: 'Read about the position',
      faner: { fremdrift: 'Progress', linjekart: 'Line map', trekk: 'Moves', forklaring: 'Explanation' },
      godkjent: 'accepted',
      medHjelp: 'with help',
      feil: 'mistakes',
      trekkstripe: 'Moves in the line',
    },
    kartTelt: (sitter: number, sett: number, alle: number) =>
      `Of ${flertall(alle, 'position')} within the depth, ${sitter} stick and ${sett} more are seen.`,
    tilNesteSteg: (pst: string) => `${pst} to the next step`,
    tilGrad: (pst: string, grad: string) => `${pst} to ${grad.toLowerCase()}`,
    altMestret: 'Everything unlocked and mastered',
    nesteSteg: (steg: string, dybde: number) =>
      steg === 'k'
        ? 'The first step is mapping the opening: at 80% coverage you have seen most of what opponents play in the first moves. You can get there today.'
        : steg === 'ferdig'
        ? 'The last step comes when everything unlocked has stuck: coverage and mastery both at least 80%.'
        : steg.startsWith('t')
          ? 'The next step unlocks rarer replies. It comes when coverage and mastery are both at least 80%.'
          : `The next step takes the lines to ${flertall(dybde, 'move')}. It comes when coverage and mastery are both at least 80%.`,
    hvaMangler: {
      dekning: 'Play more lines to bring coverage up to 80%.',
      mestring: 'Now the positions need to stick. Solve them again when they come back, tomorrow at the earliest, and mastery goes up.',
    },
    hvaBetyr: 'What do the numbers mean?',
    dekningForklart:
      'How large a share you have answered of the positions opponents at your level lead you into. The most common positions count the most. Only unlocked replies, and positions within the depth, are included. Coverage follows the move you last had accepted in each position. If you play a different move than last time, it follows the new one, so the number can drop. The old answers are not gone, and count again if you go back to the old move.',
    mestringForklart:
      'How well the positions you have been through stick over time. The most common ones count the most. Mastery measures what you remember from one day to the next, not how much you practise today, so a new position can stick the next day at the earliest. An answer without mistakes and without help gives the first step, and the position comes back the next day. Get it right then too, and it has stuck. Answering the same position several times before it has come back does not change the step. An answer with a hint moves one step down, and a mistake or a shown answer starts over. Deeper lines across the board and new replies need 80% mastery, so they also take at least a couple of days.',
    dybdeForklart: (start: number, steg: number, krav: number) =>
      `How many of your own moves a line goes from the starting position. It starts at ${start} and grows by ${steg} for all lines once both coverage and mastery are at least 80%. A line you know goes deeper straight away: once you have solved each of your positions on it ${krav} times in a row without help, just that line goes ${steg} moves further.`,
    opplasingForklart: (grenser: number[]) =>
      `How rare the opponent’s moves can be. At stage 1 moves played in at least ${prosent(grenser[0])} of games at your level, then down to ${grenser.slice(1).map(prosent).join(', ')}. If the most common moves cover too few of the games, slightly rarer moves are included too, down to three quarters of the limit. The most common move is always included. Common blunders appear from stage 1, and more often than at your level, so you learn to punish them. The next stage unlocks when the lines go as deep as the data allows, and coverage and mastery are at least 80%.`,
    rekkeForklart: (krav: number) =>
      `How many days in a row you have trained. A day counts once you have answered at least ${krav} times. Keep your streak going and you earn rest days that cover a day you do not get to train.`,
    belonninger: {
      valg: 'Show rewards',
      valgHjelp:
        'Streak figure, trophies, combo and a celebration when you achieve something. Turn them off and you lose nothing: your streak and trophies keep counting and are there when you turn them back on.',
      lydValg: 'Play sounds',
      lydValgHjelp: 'Short sounds when you answer and finish a line. With rewards on, also when you win a trophy or your streak grows.',
      brikker: {
        bonde: 'Pawn',
        springer: 'Knight',
        loper: 'Bishop',
        tarn: 'Rook',
        dronning: 'Queen',
        konge: 'King',
      },
      figur: (brikke: string, dager: number) => `Streak figure: ${brikke.toLowerCase()}, ${flertall(dager, 'day')} in a row`,
      ingenRekke: 'No streak yet',
      startRekke: (krav: number) => `Answer ${krav} times today to start a streak.`,
      idag: (antall: number, krav: number) => `${antall} of ${krav} answers today`,
      paSpill: (antall: number, krav: number) => `Your streak is at stake tonight: ${antall} of ${krav} answers today`,
      dagenTeller: 'Today counts',
      nesteFigur: (brikke: string, om: number) => `${flertall(om, 'day')} to the ${brikke.toLowerCase()}`,
      sisteFigur: 'You have reached the last figure.',
      fridager: (n: number) => (n === 0 ? 'No rest days saved' : `${flertall(n, 'rest day')} saved`),
      nesteFridag: (om: number) => `next in ${flertall(om, 'day')}`,
      paRad: (dager: number) => (dager === 1 ? 'day in a row' : 'days in a row'),
      om: (dager: number) => `in ${flertall(dager, 'day')}`,
      brettBeskrevet: (trent: number, av: number) => `The last ${av} days on a chessboard: you trained on ${trent} of them`,
      brettForklart: (igjen: number) =>
        `The last 64 days, from a1 to today on h8. Keep your streak for ${flertall(igjen, 'more day')} and the whole board is yours.`,
      brettFullt: (n: number) => (n === 1 ? 'The whole board is yours: 64 days in a row.' : `The whole board is yours, ${n} times: ${n * 64} days in a row.`),
      lengst: (n: number) => `Longest streak: ${flertall(n, 'day')}`,
      kombo: (n: number) => `Combo ×${n}`,
      komboHjelp: 'Answers in a row without mistakes and without hints',
      trofeer: 'Trophies',
      seTrofeer: (n: number) => (n === 0 ? 'See the trophies' : n === 1 ? 'See your trophy' : `See your ${n} trophies`),
      tilbake: 'Back to the openings',
      nyttTrofe: 'New trophy!',
      nyttFunn: 'New find!',
      nyttBilde: 'New opening picture!',
      bildeKrav: (n: number) => `Get ${n} positions in this opening to stick, with white and black together`,
      bildeAvduket: (navn: string, n: number, krav: number) => `Opening picture for ${navn}: ${n} of ${krav} positions stick`,
      bildeVunnet: (navn: string) => `Opening picture for ${navn} won`,
      hylleBilder: 'Opening pictures',
      hylleBilderHjelp: (n: number) =>
        `The most played openings each have their own picture. You win it once ${n} positions in the opening stick, in any variation and with white and black together. A position sticks when you get it right again when it comes back the next day.`,
      funnet: 'You found it!',
      funnKrav: 'Play your way into it without a mistake',
      hylleFunn: 'Finds',
      hylleFunnHjelp:
        'Openings and variations with names worth collecting. You find them by playing your way into them without a mistake while you train, in any opening.',
      nyFigur: (brikke: string) => `Promoted to ${brikke.toLowerCase()}!`,
      rekkenVokser: 'Your streak is growing!',
      videre: 'Continue',
      flere: (n: number) => `+ ${n} more`,
      feilfri: 'Flawless line!',
      ikkeVunnet: 'Not won yet',
      lukk: 'Close',
      vunnet: 'Won',
      dato: (tid: number) => new Date(tid).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' }),
      hylleRekke: 'Your streak',
      dager: (n: number) => flertall(n, 'day'),
      figurene: 'The figures in the streak',
      nadd: 'reached',
      ikkeNadd: 'not reached yet',
      hylleFelles: 'Trophies',
      hylleApninger: 'Your openings',
      hylleApningerHjelp:
        'Each opening has a ladder for each colour, and the openings you train appear here from your first answer. You get the first step when you have mapped the opening, meaning coverage is at least 80%, often on the same day. After that you climb a step every time the lines go deeper or rarer replies are unlocked, and then mastery must be at least 80% too. The meter shows how far you are towards the next step. You get the last step when everything is unlocked and mastered.',
      ingenApninger: 'None yet. The openings you train appear here with your first answer.',
      paVei: 'No steps yet',
      telt: (vunnet: number, alle: number) => `${vunnet} of ${alle}`,
      grader: { bronse: 'Bronze', solv: 'Silver', gull: 'Gold', krone: 'Crown' },
      stige: (grad: string, steg: number) => `${grad} · ${flertall(steg, 'step')}`,
      steg: (steg: string) =>
        steg === 'k'
          ? 'Mapped – you have seen most of what opponents play in the first moves'
          : steg === 'ferdig'
            ? 'Everything unlocked and mastered'
            : steg.startsWith('t')
              ? `Rarer replies unlocked (stage ${Number(steg.slice(1)) + 1})`
              : `The lines go deeper (time ${Number(steg.slice(1))})`,
      felles: (id: string): { navn: string; krav: string } => {
        const [slag, verdi] = id.split(':');
        const n = Number(verdi);
        if (id === 'linje:forste') return { navn: 'Off you go', krav: 'Finish your first line' };
        if (id === 'linje:feilfri')
          return { navn: 'Spotless', krav: 'Finish a line of at least six moves without mistakes and without hints' };
        if (slag === 'rekke') return { navn: `${n} days in a row`, krav: `Keep your streak going for ${n} days` };
        if (slag === 'kombo') return { navn: `Combo ×${n}`, krav: `${n} answers in a row without mistakes and without hints` };
        if (slag === 'straff')
          return n === 1
            ? { navn: 'Punished!', krav: "Find the move that punishes your opponent's blunder" }
            : { navn: `${n} blunders punished`, krav: `Punish ${n} different blunders by your opponent` };
        if (slag === 'svar')
          return { navn: flertall(n, 'answer'), krav: `Get ${n.toLocaleString('en')} answers accepted` };
        if (slag === 'apninger') return { navn: `${n} openings`, krav: `Train in ${n} different openings` };
        return { navn: 'Both sides', krav: 'Train the same opening with both white and black' };
      },
    },
  },
};
