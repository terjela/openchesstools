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
const bonder = (cp: number) => (cp / 100).toLocaleString('en', { maximumFractionDigits: 1, signDisplay: 'always' });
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

export const en: Tekst = {
  kode: 'en',
  sprakNavn: 'English',
  prosent,
  navn: 'Openchesstools',
  ramme: {
    alleVerktoy: 'All tools',
    innstillinger: 'Settings',
    bunntekst: 'Free software under GPL-3.0. Without signing in, your progress is stored only in this browser.',
    nyVersjon: 'A new version of Openchesstools is ready.',
    lastInnPaNytt: 'Reload',
    tilMorkt: 'Switch to dark theme',
    tilLyst: 'Switch to light theme',
  },
  hjem: {
    stikktittel: 'Open toolbox',
    tittel: 'Tools for getting better at chess.',
    ingress:
      'For now there is one tool here: an opening trainer where you practise openings the way they are actually played. More tools are planned. You need no account: without signing in, your data stays in your browser.',
    start: 'Start the opening trainer',
    verktoy: 'Tools',
    tilgjengelig: 'Available now',
    apne: 'Open the tool',
    planlagt: 'Planned',
    kommer: 'Coming',
    ikkeLaget: 'Not built yet.',
    planlagte: [{ navn: 'Tactics puzzles', beskrivelse: 'Find the best move in positions with a tactical solution.' }],
  },
  konto: {
    tittel: 'Account',
    forklaring: 'Sign in to have your progress on all your devices, and to make sure it is not lost. Everything works without it too.',
    knapp: (hvem?: string) => (hvem ? `Account: signed in as ${hvem}` : 'Account: signed in'),
    knappUtlogget: 'Account: not signed in',
    loggInn: 'Sign in',
    ikkeKlar: 'Sign-in is not ready yet. Offline, you can keep training, and your progress is stored in the browser.',
    loggInnIgjen: 'Sign in again',
    loggUt: 'Sign out',
    innlogget: (hvem: string) => `Signed in as ${hvem}.`,
    innloggetUtenNavn: 'You are signed in.',
    utlopt: 'Your sign-in has expired. Sign in again to sync. You can keep training meanwhile.',
    utloggingForklaring:
      'When you sign out, your progress is removed from this browser. It stays in your account and comes back when you sign in again.',
    usendt: 'Some of your progress has not reached your account yet, perhaps because you are offline. If you sign out now, it will be lost.',
    loggUtLikevel: 'Sign out anyway',
    avbryt: 'Cancel',
    slettKonto: 'Delete account',
    slettKontoSporsmal:
      'Delete your account and everything it has stored? Your progress stays in this browser, but disappears from your other devices. This cannot be undone.',
    slettKontoFeil: 'The account was not deleted. Try again when you are online.',
    kontoSlettet: 'Your account is deleted. Your progress is now only in this browser.',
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
          'Your progress and settings are stored only in your browser and are never sent to us. You delete them under Settings, or by clearing your browser data.',
          'We use no analytics and no cookies for tracking.',
        ],
      },
      {
        tittel: 'When you sign in',
        avsnitt: [
          'Signing in is handled by Clerk (Clerk, Inc. in the USA). Clerk stores your email address, and if you sign in with Google, also the name and profile picture Google provides. Clerk uses cookies to keep you signed in. The data is transferred to the USA under the EU–US Data Privacy Framework.',
          'Our own server stores only the Clerk id of your account and your training data: your answers, trophies and your settings for level and rewards. We do not store your email address or name.',
          'The purpose is to give you the same progress on several devices, and to make sure it is not lost. The basis is that you asked for this yourself by creating an account.',
        ],
      },
      {
        tittel: 'Who processes the data',
        avsnitt: [
          'The website and server are run on Cloudflare, which also stores the training data. Cloudflare processes technical data, such as your IP address, to deliver the pages.',
          'The fonts on the website are loaded from Google Fonts, so your browser contacts Google when a page loads.',
          'No other users can see what your account has stored.',
        ],
      },
      {
        tittel: 'How long',
        avsnitt: [
          'The data is kept for as long as you have the account. You can delete the account yourself under Settings. The training data on the server and the account at Clerk are then deleted, and your progress stays in your browser, without an account.',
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
    slettHer: 'Delete progress',
    slettHerSporsmal: 'Delete all progress and settings in this browser? This cannot be undone, so save a copy first if you want to keep it.',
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
      'You play your own moves, and the opponent answers with moves people at your level actually play. Your moves are compared with master games and Stockfish, and positions come back for review: mistakes later in the same session, the rest after a day and then less and less often.',
    begynnHer: 'A good place to start',
    begynnHerHjelp: 'The most played openings on Lichess, with the colour that chooses them.',
    trenSomFarge: (farge: string) => `Train as ${farge.toLowerCase()}`,
    nivaHjelp:
      'The opponent answers the way Lichess players with this rating do (the average of the two in the game). Your own moves are judged against master games whatever the level.',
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
    ingenTreningsapning: 'No opening with enough games to train in starts on the way here.',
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
    manglerData: 'The opening data has not been built yet. Run “npm run data” in the project folder and reload the page.',
    laster: 'Loading the opening …',
    kilde: (kilde: string) => `Statistics from ${kilde}.`,
    bytt: 'Change opening',
    dinTur: (farge: string) => `${farge} to move. What do you play?`,
    dinTurEtter: (trekk: string, farge: string) => `After ${trekk}, ${farge.toLowerCase()} to move. What do you play?`,
    repeterer: 'Review',
    oppgave: 'Practising',
    motstanderTenker: 'The opponent is moving …',
    vurderer: 'Stockfish is checking the move …',
    slutt: 'End of the line. From here the position is too rare to say what opponents at your level play, and masters have rarely been here.',
    sluttDybde: (n: number, krav: number, steg: number) =>
      `End of the line for now. You are practising your first ${n} moves here. Once you have solved each of your positions on the line ${krav} times in a row without help, it goes ${steg} moves deeper.`,
    dypere: (n: number) => `You know the line this far, so it now continues, to ${n} moves.`,
    nyLinje: 'New line',
    provIgjen: 'Try again, or pick a move from the list. The arrows show good moves here.',
    provAnnet: 'Try a different move. You have already answered here on this line, so this attempt does not count.',
    gaTilbake: 'Go back',
    gaTilbakeHjelp: 'Go back to the last time it was your move, and try something else.',
    provAnnetHer: 'Go back here and try a different move',
    trekkTilbakeHjelp: 'Tap one of your moves to go back there and try something else.',
    trekkTilbakeHjelpHover: 'Hover over a move to see the position. Click one of your moves to go back there and try something else.',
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
      `You continue with ${trekk}. The position will come back for review shortly, so you get to practise the move.`,
    avvik: {
      utenfor: 'Out of theory',
      bedre: 'There is better theory',
      tvilsomt: 'Dubious theory move',
      heller: (trekk: string[]) => `Masters prefer ${eller(trekk)}.`,
      bedreEnn: (trekk: string[]) => `Stockfish thinks ${og(trekk)} ${trekk.length === 1 ? 'is' : 'are'} clearly better.`,
      frivillig: 'If you play this line on purpose, that is perfectly fine. If you would rather follow theory, pick a move below.',
      vant: 'Same choice as last time, so that is fine if it is your line.',
      dittTrekk: 'your move',
      bedreMerke: 'better',
    },
    velgTeori:
      'Hover over a move to see it on the board, and click to play it instead of yours. With the keyboard: Tab to a move to see it, Enter to play it.',
    velgTeoriBeroring: 'Tap a move to see it on the board, and tap again to play it instead of yours.',
    trykkIgjen: 'Tap again to play the move',
    medHint: 'You used a hint, so the position goes one step down in review instead of up.',
    medSvar: 'You saw the answer, so the position comes back shortly, as if you had not remembered it.',
    nyttValg: (forrige: string, nytt: string) =>
      `Last time you played ${forrige} here. Coverage and mastery are now counted along ${nytt}, so the numbers may drop until you have been through the lines after it.`,
    visHint: 'Show hint',
    visSvaret: 'Show the answer',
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
    forstarIkke: (tekst: string) => `Cannot understand “${tekst}”, or the move is not legal here.`,
    linjenFerdig: 'Line complete',
    linjeTall: (riktige: number, medHjelp: number, feil: number) =>
      [
        `${riktige} correct`,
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
      `${trekk} is theory (${prosent(andel)} of master games)${score === null ? '' : ` and scores ${prosent(score)} in practice`}, but Stockfish thinks it loses ${bonder(tap).replace('+', '')} of a pawn compared to the best move.`,
    utenfor: (trekk: string) => `${trekk} is a good move, but masters rarely play it here.`,
    utenforUtenTeori: (trekk: string) =>
      `${trekk} is a good move. Masters have rarely been in this position, so Stockfish decides alone.`,
    feil: (trekk: string) =>
      `${trekk} is neither theory nor good here. The move is taken back, and the position comes back for review.`,
    tabbe: (trekk: string, tap: number) =>
      tap >= 1000
        ? `Your opponent’s ${trekk} was a blunder: Stockfish thinks it lost the game.`
        : `Your opponent’s ${trekk} was a blunder: Stockfish thinks it lost ${bonder(tap).replace('+', '')} pawns compared to the best move.`,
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
    dekningHjelp: 'How much of what opponents play against your moves you have been through.',
    mestring: 'Mastery',
    mestringHjelp: 'How much of what you have been through has stuck over time.',
    rekke: (dager: number) => `${flertall(dager, 'day')} in a row`,
    opplasing: (trinn: number, antall: number) => `Replies: stage ${trinn + 1} of ${antall}`,
    dybde: (n: number) => (n === Infinity ? 'Depth: the whole line' : `Depth: ${flertall(n, 'move')}`),
    fremdrift: 'Progress in the opening',
    hvaBetyr: 'What do the numbers mean?',
    dekningForklart:
      'The share of the positions opponents at your level lead you into, weighted by how often they occur, that you have answered. Only unlocked replies count. It is counted from the starting position along the move you last had accepted in each position, and only within the depth. If you play a different move than last time, it is counted along the new move, so the number can drop. The answers you gave before are not gone, and count again when you play the old move.',
    mestringForklart:
      'The share of the positions you have been through that have stuck over time, weighted the same way. Mastery measures what you remember from one day to the next, not how much you practise today, so a new position can stick the next day at the earliest. A correct answer without help gives the first step, and the position comes back for review the next day. Answer correctly without help then, and it has stuck. Correct answers before the position is due for review leave the step as it is, so answering the same position many times in one day does not help. An answer with a hint moves one step down, and a mistake or a shown answer starts over. Since deeper lines and new replies need 80% mastery, they also take at least a couple of days.',
    dybdeForklart: (start: number, steg: number, krav: number) =>
      `How many of your own moves a line goes from the starting position. It starts at ${start} and grows by ${steg} for all lines once both coverage and mastery are at least 80%. A line you know goes deeper straight away: once you have solved each of your positions on it ${krav} times in a row without help, just that line goes ${steg} moves further.`,
    opplasingForklart: (grenser: number[]) =>
      `How rare the opponent’s moves can be. At stage 1 moves played in at least ${prosent(grenser[0])} of games at your level, then down to ${grenser.slice(1).map(prosent).join(', ')}. If the most common moves cover too few of the games, slightly rarer moves are included too, down to three quarters of the limit. The most common move is always included. Common blunders appear from stage 1, and more often than at your level, until you can punish them. The next stage unlocks when the lines go as deep as the data allows, and coverage and mastery are at least 80%.`,
    rekkeForklart: (krav: number) =>
      `How many days in a row you have trained. A day counts once you have answered at least ${krav} positions. Keep your streak going and you earn rest days that cover a day you do not get to train.`,
    belonninger: {
      valg: 'Show rewards',
      valgHjelp:
        'Streak figure, trophies, combo and a celebration when you achieve something. Turn it off and you lose nothing: your streak and trophies keep counting and are there when you turn it back on.',
      lydValg: 'Play sounds',
      lydValgHjelp: 'Short sounds when you answer, finish a line or win a trophy.',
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
      startRekke: (krav: number) => `Answer ${krav} positions today to start a streak.`,
      idag: (antall: number, krav: number) => `${antall} of ${krav} today`,
      dagenTeller: 'Today counts',
      nesteFigur: (brikke: string, om: number) => `${flertall(om, 'day')} to the ${brikke.toLowerCase()}`,
      sisteFigur: 'You have reached the last figure.',
      fridager: (n: number) => `${flertall(n, 'rest day')} saved`,
      lengst: (n: number) => `Longest streak: ${flertall(n, 'day')}`,
      kombo: (n: number) => `Combo ×${n}`,
      komboHjelp: 'Accepted answers in a row without a hint',
      trofeer: 'Trophies',
      seTrofeer: (n: number) => (n === 0 ? 'See the trophies' : n === 1 ? 'See your trophy' : `See your ${n} trophies`),
      tilbake: 'Back to the openings',
      nyttTrofe: 'New trophy!',
      nyttFunn: 'New find!',
      nyttBilde: 'New opening picture!',
      bildeKrav: (n: number) => `Get ${n} positions in the opening to stick`,
      hylleBilder: 'Opening pictures',
      hylleBilderHjelp: (n: number) =>
        `Each of the most played openings has its own figure. You win it once ${n} positions in the opening stick, with white or black. A position sticks when you get it right again when it comes back for review the next day.`,
      funnet: 'You found it!',
      funnKrav: 'Play your way into it and answer correctly',
      hylleFunn: 'Finds',
      hylleFunnHjelp:
        'Openings and variations with names worth collecting. You find them by ending up in them while you train, and answering correctly there.',
      nyFigur: 'New streak figure!',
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
        'Each opening has a ladder. You climb a step every time the lines go deeper or rarer replies are unlocked.',
      ingenApninger: 'None yet. The first step comes when coverage and mastery are both 80% in an opening.',
      telt: (vunnet: number, alle: number) => `${vunnet} of ${alle}`,
      grader: { bronse: 'Bronze', solv: 'Silver', gull: 'Gold', krone: 'Crown' },
      stige: (grad: string, steg: number) => `${grad} · ${flertall(steg, 'step')}`,
      steg: (steg: string) =>
        steg === 'ferdig'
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
        if (slag === 'kombo') return { navn: `Combo ×${n}`, krav: `${n} accepted answers in a row without a hint` };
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
