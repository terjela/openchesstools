// All tekst i grensesnittet på norsk (bokmål). Norsk er grunnspråket: de andre språkene har nøyaktig
// de samme feltene, og TypeScript sier fra når et felt mangler.

import { norskApningsnavn } from './apningsnavn-nb';
import type { Vurdering } from '../brett/vurdering';

const prosent = (andel: number) => `${Math.round(andel * 100)} %`;
const opplisting = (ord: string) => (liste: string[]) =>
  liste.length <= 1 ? (liste[0] ?? '') : `${liste.slice(0, -1).join(', ')} ${ord} ${liste[liste.length - 1]}`;
const og = opplisting('og');
const eller = opplisting('eller');
/** Et tap i centibønder som tekst, med én desimal og riktig tall: «0,5 bonde», «1 bonde», «2,5 bønder». */
const bonder = (cp: number) => {
  const antall = Math.round(Math.abs(cp) / 10) / 10;
  return `${antall.toLocaleString('nb')} ${antall <= 1 ? 'bonde' : 'bønder'}`;
};
// Stockfish sin vurdering sett fra hvit: +0,3, −1,2, #3 for matt om tre trekk, og 1–0 når stillingen er matt.
const tall = (cp: number, fortegn: 'exceptZero' | 'never') =>
  (cp / 100).toLocaleString('nb', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: fortegn });
const vurdering = (v: Vurdering, kort = false) =>
  v.matt === 0
    ? v.cp > 0 ? '1–0' : '0–1'
    : v.matt !== undefined
      ? `#${(kort ? Math.abs(v.matt) : v.matt).toLocaleString('nb')}`
      : tall(v.cp, kort ? 'never' : 'exceptZero');
const NORSKE_BRIKKER: Record<string, string> = { N: 'S', B: 'L', R: 'T', Q: 'D' };
/** Et trekk i SAN slik brukeren ser det: med norske brikkebokstaver (S, L, T, D, K) og rokade som 0-0. Bare til visning. */
const san = (trekk: string) => trekk.replace(/[NBRQ]/g, (b) => NORSKE_BRIKKER[b]).replace(/O/g, '0');

/** Millisekunder som sekunder med én desimal, som «3,4 s». */
const sekunder = (ms: number) => `${(ms / 1000).toLocaleString('nb', { maximumFractionDigits: 1 })} s`;

/** Materiell i bønder, slik en sjakkspiller sier det: en offiser er 3, et tårn 5 og dama 9. */
const materiell = (bonder: number) =>
  ({ 1: 'en bonde', 2: 'to bønder', 3: 'en offiser', 5: 'et tårn', 9: 'dama' })[bonder] ?? `materiell verdt ${bonder} bønder`;

export const nb = {
  /** Språkkoden, til `lang` og til tall og datoer. */
  kode: 'nb',
  /** Navnet på språket, på språket selv. */
  sprakNavn: 'Norsk',
  prosent,
  navn: 'Openchesstools',
  ramme: {
    innstillinger: 'Innstillinger',
    bunntekst: 'Fri programvare under GPL-3.0. Uten innlogging lagres fremdriften bare i denne nettleseren.',
    nyVersjon: 'En ny versjon av Openchesstools er klar.',
    lastInnPaNytt: 'Last inn på nytt',
    tilMorkt: 'Bytt til mørkt tema',
    tilLyst: 'Bytt til lyst tema',
  },
  finn: {
    knapp: 'Finn verktøy',
    tittel: 'Finn et verktøy',
    felt: 'Navnet på et verktøy, eller ruta det står på',
    plass: 'Navn eller rute, som a3',
    ingen: 'Ingen verktøy heter det.',
    lukk: 'Lukk',
    rute: (r: string) => `Rute ${r}`,
  },
  hjem: {
    tittel: 'Verktøy for å bli bedre i sjakk.',
    beskrivelse:
      'Gratis sjakkverktøy: en åpningstrener der du øver på åpningene slik de faktisk spilles, en partianalyse og en vaktpost der du øver på å se bukkene. Ingen konto trengs.',
    ingress: 'Gratis og åpent, og du trenger ingen konto. Uten innlogging lagres fremdriften i nettleseren din.',
    start: 'Start åpningstreneren',
    fortsett: 'Fortsett der du slapp',
    verktoy: 'Verktøy',
    kommer: 'Kommer',
    planlagte: { taktikk: { navn: 'Taktikkoppgaver', beskrivelse: 'Finn det beste trekket i stillinger med en taktisk løsning.' } },
    /** Når i et parti verktøyet er til hjelp. Verktøyene er gruppert etter det. */
    faser: { alle: 'Alle', for: 'Før partiet', under: 'Under partiet', etter: 'Etter partiet' },
    filter: 'Når trenger du det?',
  },
  konto: {
    tittel: 'Konto',
    forklaring:
      'Logg inn for å ha fremdriften din på flere enheter, og for at den ikke skal gå tapt. Alt virker også uten.',
    knapp: (hvem?: string) => (hvem ? `Konto: logget inn som ${hvem}` : 'Konto: logget inn'),
    knappUtlogget: 'Konto: ikke logget inn',
    loggInn: 'Logg inn',
    ikkeKlar:
      'Innloggingen er ikke tilgjengelig akkurat nå, kanskje fordi du er uten nett. Du kan trene videre som vanlig, og fremdriften lagres i nettleseren.',
    loggInnIgjen: 'Logg inn igjen',
    loggUt: 'Logg ut',
    innlogget: (hvem: string) => `Logget inn som ${hvem}.`,
    innloggetUtenNavn: 'Du er logget inn.',
    utlopt: 'Innloggingen har gått ut. Logg inn igjen, så kommer fremdriften din over på kontoen. Du kan trene videre så lenge.',
    utloggingForklaring:
      'Når du logger ut, fjernes fremdriften fra denne nettleseren. Den ligger på kontoen og kommer tilbake når du logger inn igjen.',
    usendt:
      'Noe av fremdriften har ikke kommet frem til kontoen ennå, kanskje fordi du er uten nett. Logger du ut nå, går det tapt.',
    loggUtLikevel: 'Logg ut likevel',
    avbryt: 'Avbryt',
    slettKonto: 'Slett kontoen',
    slettKontoSporsmal:
      'Slette kontoen og alt den har lagret? Fremdriften blir liggende i denne nettleseren, uten konto. Det kan ikke angres.',
    slettKontoFeil: 'Kontoen ble ikke slettet. Prøv igjen når du er på nett.',
    kontoSlettet: 'Kontoen er slettet. Fremdriften er nå bare i denne nettleseren.',
  },
  ikkeFunnet: {
    tittel: 'Siden finnes ikke',
    forklaring: 'Adressen peker ikke til noe her. Kanskje lenken er gammel, eller det er en skrivefeil i den.',
    tilForsiden: 'Til forsiden',
  },
  personvern: {
    tittel: 'Personvern',
    lenke: 'Personvern',
    lesMer: 'Les om personvern',
    sistEndret: 'Sist endret 1. desember 2026.',
    ingress:
      'Openchesstools er et gratis hobbyprosjekt som drives av en privatperson, Terje, som er ansvarlig for opplysningene. Alle verktøyene kan brukes uten konto. Logger du inn, lagres så lite som mulig, og ingenting brukes til reklame, selges eller deles med andre.',
    deler: [
      {
        tittel: 'Uten innlogging',
        avsnitt: [
          'Fremdriften og valgene dine lagres bare i nettleseren din og sendes aldri til oss. Du sletter fremdriften under Innstillinger, eller alt sammen ved å tømme nettleserdataene.',
          'Vi bruker ingen analyseverktøy og ingen informasjonskapsler (cookies) til sporing.',
        ],
      },
      {
        tittel: 'Når du logger inn',
        avsnitt: [
          'Innloggingen gjøres av Clerk (Clerk, Inc. i USA). Clerk lagrer e-postadressen din, og logger du inn med Google, også navnet og profilbildet Google gir. Clerk bruker informasjonskapsler for å holde deg innlogget. Opplysningene overføres til USA under EU–US Data Privacy Framework.',
          'Vår egen server lagrer bare Clerks id for kontoen din og fremdriften din: svarene dine, trofeene og valgene for nivå og belønninger. Vi lagrer ikke e-postadressen eller navnet ditt.',
          'Formålet er at du skal ha den samme fremdriften på flere enheter, og at den ikke skal gå tapt. Grunnlaget er at du selv har bedt om det ved å lage en konto.',
        ],
      },
      {
        tittel: 'Hvem som behandler opplysningene',
        avsnitt: [
          'Nettstedet og serveren driftes hos Cloudflare, som også lagrer fremdriften på kontoene. Cloudflare behandler tekniske opplysninger, som IP-adressen din, for å levere sidene.',
          'Skriftene på nettstedet hentes fra Google Fonts, så nettleseren din kontakter Google når en side lastes.',
          'Ingen andre brukere kan se det kontoen din har lagret.',
        ],
      },
      {
        tittel: 'Hvor lenge',
        avsnitt: [
          'Opplysningene lagres så lenge du har kontoen. Du kan slette kontoen selv under Innstillinger. Da slettes kontoen hos Clerk og alt den har lagret på serveren, og fremdriften blir liggende i nettleseren, uten konto.',
          'Når du logger ut, fjernes fremdriften fra nettleseren. Den ligger fortsatt på kontoen.',
        ],
      },
      {
        tittel: 'Rettighetene dine',
        avsnitt: [
          'Du kan be om innsyn i, retting av og sletting av opplysningene om deg. Det meste kan du gjøre selv: under Innstillinger kan du lagre en kopi av fremdriften til fil og slette kontoen. Du kan også klage til Datatilsynet (datatilsynet.no).',
        ],
      },
      {
        tittel: 'Barn',
        avsnitt: ['Barn under 13 år trenger samtykke fra foresatte for å lage en konto. Uten konto kan alle bruke verktøyene.'],
      },
    ],
    kontakt: 'Kontakt',
    kontaktTekst:
      'Har du spørsmål om personvern, kan du sende e-post til Terje. Adressen vises først når du trykker på knappen, så den ikke så lett samles inn automatisk.',
    visAdresse: 'Vis e-postadressen',
  },
  innstillinger: {
    tittel: 'Innstillinger',
    sprak: 'Språk',
    sprakHjelp: 'Gjelder hele verktøykassen i denne nettleseren. Åpningene får norske navn der det finnes et vanlig brukt navn.',
    tema: 'Tema',
    temaHjelp: 'Gjelder hele verktøykassen i denne nettleseren. På større skjermer kan du også bytte med knappen øverst på siden.',
    temaer: { system: 'Som på enheten', lys: 'Lyst', mork: 'Mørkt' },
    sikkerhetskopi: 'Fremdriften i denne nettleseren',
    forklaring:
      'Uten innlogging ligger fremdriften bare i denne nettleseren. Lagre en kopi til fil før du bytter maskin eller tømmer nettleserdata. En kopi som hentes inn, legges til fremdriften her.',
    /** Når nettleseren er logget inn. Da kan fremdriften ikke slettes her, bare sammen med kontoen. */
    forklaringKonto:
      'Fremdriften ligger på kontoen din, og denne nettleseren har en kopi. En kopi du henter inn fra fil, legges til fremdriften og sendes til kontoen. Vil du slette fremdriften, sletter du først kontoen under Konto og så kopien her.',
    slettHer: 'Slett fremdriften',
    slettHerSporsmal:
      'Slette svarene, trofeene og valgene dine i denne nettleseren? Språk og tema blir stående. Det kan ikke angres, så lagre en kopi først hvis du vil ta vare på dem.',
    slettetHer: 'Fremdriften er slettet.',
    avbryt: 'Avbryt',
    eksporter: 'Lagre kopi til fil',
    importer: 'Hent inn fra fil',
    importert: 'Kopien er hentet inn.',
    importFeil: 'Filen kunne ikke leses.',
  },
  brett: {
    /** Vurderingen sett fra hvit, med fortegn: +0,3 betyr at hvit står bedre. */
    vurdering: (v: Vurdering) => vurdering(v),
    /** Uten fortegn, til stolpen, der tallet står i enden til den som står best. */
    vurderingKort: (v: Vurdering) => vurdering(v, true),
    vurderingsstolpe: (v: string) => `Stockfish: ${v}, sett fra hvit`,
    vurderingVenter: 'Stockfish vurderer stillingen …',
  },
  partianalyse: {
    san,
    navn: 'Partianalyse',
    beskrivelse: 'Gå gjennom et parti og se det beste trekket det var realistisk å finne på ditt nivå.',
    tittel: 'Analyser et parti',
    forklaring:
      'Det beste trekket en sjakkmotor finner, er ofte et du aldri ville sett. Maia-3, en modell trent på millioner av partier på Lichess, vet hvilke trekk spillere på ditt nivå faktisk vurderer. Analysen viser det beste av dem i hver stilling, og skiller feilene du burde unngått fra dem nesten alle på nivået gjør.',
    pgn: 'Partiet i PGN',
    pgnHjelp: 'Fra Lichess, Chess.com eller et annet sjakkprogram. Bare hovedlinjen analyseres.',
    analyser: 'Analyser',
    tom: 'Fant ingen trekk. Lim inn et parti i PGN.',
    ulovlig: (nummer: number, hvit: boolean, trekk: string) =>
      `${nummer}${hvit ? '.' : '…'} ${san(trekk)} er ikke et lovlig trekk i partiet.`,
    hvit: 'Hvit',
    sort: 'Sort',
    rating: (farge: string) => `Rating for ${farge.toLowerCase()}`,
    ratingHjelp: 'Maia er trent på Lichess, så Lichess-ratingen passer best. Uten rating i partiet brukes 1500.',
    analyserer: (ferdig: number, av: number) => `Analyserer trekk ${ferdig} av ${av} …`,
    ferdig: (av: number) => `Alle ${av} trekk er analysert.`,
    start: 'Til start',
    forrige: 'Forrige trekk',
    neste: 'Neste trekk',
    slutt: 'Til slutt',
    snu: 'Snu brettet',
    nytt: 'Nytt parti',
    trekkliste: 'Trekkene i partiet',
    trekk: (nummer: number, hvit: boolean, trekk: string) => `${nummer}${hvit ? '.' : '…'} ${san(trekk)}`,
    merker: { glipp: 'Glipp', naturlig: 'Naturlig feil', funnet: 'Godt funnet' },
    antall: {
      glipp: (n: number) => `${n} ${n === 1 ? 'glipp' : 'glipper'}`,
      naturlig: (n: number) => `${n} ${n === 1 ? 'naturlig feil' : 'naturlige feil'}`,
      funnet: (n: number) => `${n} ${n === 1 ? 'godt funn' : 'gode funn'}`,
    },
    merkeHjelp: {
      glipp: 'En feil de fleste på nivået unngår.',
      naturlig: 'En feil de fleste på nivået gjør.',
      funnet: 'Et godt trekk der de fleste på nivået går feil.',
    },
    forklarMerke: {
      glipp: (andel: number, elo: number) => `${prosent(andel)} av spillerne rundt ${elo} finner et trekk som holder stillingen her.`,
      naturlig: (andel: number, elo: number) =>
        `Bare ${prosent(andel)} av spillerne rundt ${elo} finner et trekk som holder stillingen her, så dette er en feil nesten alle på nivået gjør.`,
      funnet: (andel: number, elo: number) => `${prosent(andel)} av spillerne rundt ${elo} gjør en feil her.`,
    },
    innenRekkevidde: (elo: number) => `Innen rekkevidde rundt ${elo}`,
    besteInnenRekkevidde: 'Beste innen rekkevidde',
    spilt: 'Spilt',
    holder: 'holder',
    feil: 'feil',
    ingenHolder: 'Ingen av trekkene som er vanlige på nivået, holder stillingen her.',
    /** Trekket er allerede i SAN med norske brikkebokstaver. */
    stockfish: (trekk: string, v: Vurdering, andel?: number) =>
      `Stockfish: ${trekk} (${vurdering(v)})${andel === undefined ? '' : `, spilt av ${prosent(andel)} på nivået`}.`,
    etterTrekket: (trekk: string, v: Vurdering) => `Etter ${trekk}: ${vurdering(v)}.`,
    sluttstilling: 'Partiet er slutt.',
    pilene: (elo: number) =>
      `Pilene viser trekkene innen rekkevidde rundt ${elo}: grønne holder, røde er feil. Trekket som ble spilt, er mørkeblått.`,
    venter: 'Venter på analysen …',
    provHjelp: 'Flytt en brikke eller trykk på et trekk i listen for å prøve det. Motstanderen svarer med det som er vanligst på nivået.',
    prov: (trekk: string) => `Prøv ${trekk}`,
    sidelinje: 'Sidelinje',
    iStedetFor: (trekk: string) => `I stedet for ${trekk} i partiet.`,
    etterPartiet: 'Fra sluttstillingen i partiet.',
    iSidelinjen: 'Neste i sidelinjen',
    tilbake: 'Tilbake til partiet',
    stockfishFeil: 'Stockfish virker ikke i denne nettleseren, så trekkene kan ikke vurderes.',
    maiaFeil: 'Maia virker ikke i denne nettleseren, så trekkene får ingen merker.',
    kreditering:
      'Stockfish vurderer trekkene. Maia-3 er laget av CSSLab ved University of Toronto og er fri programvare under AGPL-3.0.',
  },
  vaktpost: {
    san,
    navn: 'Vaktposten',
    beskrivelse: 'Følg et parti på ditt nivå, og stopp det når noen bukker.',
    tittel: 'Hvem bukker først?',
    forklaring:
      'To spillere på ditt nivå spiller et parti, og du går gjennom det trekk for trekk. Før eller siden bukker en av dem. Trykk «Bukk!» når det skjer, og spill straffen. Jo raskere du ser den, jo bedre. De fleste trekkene er helt greie, så ikke trykk på alt.',
    rating: 'Rating',
    ratingHjelp:
      'Begge spiller som Lichess-spillere på denne ratingen, bukker og alt. En bukk teller bare hvis spillere på nivået kan finne straffen.',
    farge: 'Du ser brettet fra',
    fargeHjelp: 'Brettet blir stående. Bukkene kan komme fra begge sider.',
    modus: 'Slik øver du',
    modi: { stige: 'Stigen', fritt: 'Velg selv' },
    modusHjelp: {
      stige: 'Stigen velger rating, og du går gjennom partiet selv. Fra sølv må du også se bukkene raskt. Går det bra, går du opp. Går det dårlig, går du ned.',
      fritt: 'Du velger rating og tempo selv. Partiene teller ikke på stigen.',
    },
    begynnPa: 'Begynn stigen på',
    stigen: 'Stigen',
    grader: { bronse: 'Bronse', solv: 'Sølv', gull: 'Gull', krone: 'Krone' },
    gradIRating: (grad: string, elo: number) => `${grad} på ${elo}`,
    motGrad: (grad: string, tid: number | null) =>
      `Neste: ${grad.toLowerCase()}${tid === null ? '' : `, med tid til bukken under ${sekunder(tid)}`}`,
    toppen: 'Du har kronen på toppen av stigen. Nå gjelder det å holde på den.',
    stigeKrav: (arvakenhet: number, presisjon: number, tid: number | null, partier: number, kritiske: number, ned: number) =>
      `Du får graden med ${prosent(arvakenhet)} årvåkenhet og ${prosent(presisjon)} presisjon${tid === null ? '' : `, og en tid til bukken under ${sekunder(tid)}`}, i de siste partiene. Det må være minst ${partier} partier og ${kritiske} bukker. Faller årvåkenheten under ${prosent(ned)}, går du ett trinn ned.`,
    kroneGir: (elo: number) => `Med kronen går du videre til ${elo}.`,
    malt: (verdi: number | null, mal: number) => `${verdi === null ? '–' : prosent(verdi)} av ${prosent(mal)}`,
    partierPaTrinnet: (n: number, mal: number) => `${Math.min(n, mal)} av ${mal} partier`,
    kritiskePaTrinnet: (n: number, mal: number) => `${Math.min(n, mal)} av ${mal} bukker`,
    nyGrad: 'Ny grad',
    nesteParti: (elo: number, grad: string) => `Neste parti: rundt ${elo}, mot ${grad.toLowerCase()}.`,
    nedTrinn: 'Ett trinn ned',
    nedForklaring: (elo: number, grad: string) => `Det ble litt mye. Neste parti: rundt ${elo}, mot ${grad.toLowerCase()}.`,
    paStigen: 'På stigen',
    hvit: 'Hvit',
    sort: 'Sort',
    tempo: 'Tempo',
    tempoer: { manuelt: 'Manuelt', rolig: 'Rolig', vanlig: 'Vanlig', raskt: 'Raskt' },
    sekunder: (s: number) => `${s.toLocaleString('nb')} s per trekk`,
    selv: 'du går videre selv',
    tempoHjelp:
      'Manuelt går du videre med Neste eller høyre pil, og tiden til du ser en bukk blir tatt. Med nedtelling går partiet videre av seg selv.',
    start: 'Start partiet',
    spillere: (elo: number) => `To spillere rundt ${elo}`,
    gjorKlar: 'Setter opp brikkene …',
    /** Knappen som slår alarm: «Bukk!» når brukeren går videre selv, «Stopp» med nedtelling. */
    stopp: (nedtelling: boolean): string => (nedtelling ? 'Stopp' : 'Bukk!'),
    /** Tasten som også slår alarm. */
    tast: 'Mellomrom',
    hoppOver: 'Neste',
    sisteTrekk: 'Siste trekk:',
    holdForA: 'Hold inne for å se stillingen før trekket, og slipp for å se trekket igjen.',
    tittStart: 'Utgangsstillingen',
    tittEtter: (trekk: string) => `Etter ${trekk}`,
    tittTilbake: 'Tilbake til partiet',
    hoppOverHjelp: 'Hopp til neste trekk når du ser at det ikke er noen bukk.',
    iTrekket: (hvit: boolean) => `${hvit ? 'Hvit' : 'Sort'} i trekket`,
    svarStopp: (hvit: boolean) => `Hva var bukken? Spill straffen for ${hvit ? 'hvit' : 'sort'}.`,
    svarBom: (hvit: boolean) => `Der gikk det en bukk forbi! Finner du straffen for ${hvit ? 'hvit' : 'sort'}?`,
    venter: 'Stockfish regner …',
    visSvaret: 'Vis svaret',
    ingentingLikevel: 'Ingenting likevel',
    fortsett: 'Fortsett',
    utfall: { treff: 'Treff', sett: 'Sett', bonus: 'Bonus', bom: 'Bom', falsk: 'Falsk alarm' },
    antall: {
      treff: (n: number) => `${n} treff`,
      sett: (n: number) => `${n} sett`,
      bonus: (n: number) => `${n} ${n === 1 ? 'bonus' : 'bonuser'}`,
      bom: (n: number) => `${n} bom`,
      falsk: (n: number) => `${n} ${n === 1 ? 'falsk alarm' : 'falske alarmer'}`,
    },
    utfallHjelp: {
      treff: 'Du stoppet for en bukk og fant straffen.',
      sett: 'Du stoppet for en bukk, men fant ikke straffen.',
      bonus: 'Du stoppet for en liten feil og straffet den. Teller som et riktig stopp, men ikke for årvåkenheten.',
      bom: 'En bukk du ikke stoppet for.',
      falsk: 'Du stoppet, men det var ingenting å straffe.',
    },
    /**
     * Trekkene er allerede i SAN med norske brikkebokstaver. `bukk` har nummeret foran. `n` velger
     * utropet, så det ikke er det samme hver gang.
     */
    treff: (bukk: string, trekk: string, n = 0) =>
      `${['Godt sett!', 'Der satt den.', 'Nettopp.', 'Den så du.'][n % 4]} ${bukk} var en bukk, og ${trekk} straffer den.`,
    sett: (bukk: string, trekk: string) => `Riktig stopp, ${bukk} var en bukk. Men ${trekk} er ikke straffen.`,
    settUtenTrekk: (bukk: string) => `Riktig stopp, ${bukk} var en bukk. Her er straffen.`,
    bom: (bukk: string) => `${bukk} var en bukk, og den slapp forbi.`,
    bomProvd: (trekk: string, holdt: boolean) =>
      holdt ? `${trekk} er straffen, så du ser den. Neste gang ser du den før du går videre.` : `${trekk} er ikke straffen.`,
    bonus: (bukk: string, trekk: string) =>
      `${bukk} var ingen bukk, bare en liten feil. Men ${trekk} straffer den, så du får bonus.`,
    /** `trekk`: brukerens trekk, eller null. `liten`: om trekket var minst en liten feil. */
    falsk: (bukk: string, trekk: string | null, liten: boolean) =>
      liten
        ? `${bukk} var bare en liten feil, ikke en bukk${trekk ? `, og ${trekk} straffer den ikke` : ''}.`
        : `${bukk} var et helt greit trekk. Her var det ingenting å straffe.`,
    /** `linje`: straffen i SAN, `gevinst`: det den vinner, i bønder. */
    straffen: (linje: string, gevinst: number | 'matt') =>
      `Straffen er ${linje}, og ${gevinst === 'matt' ? 'det blir matt' : `den vinner ${materiell(gevinst)}`}.`,
    /** Tiden til stopp, når en bukk ble sett. */
    stoppetEtter: (ms: number) => `Du så bukken etter ${sekunder(ms)}.`,
    tidsbonus: 'Tidsbonus',
    tidsbonusHjelp: (ms: number) => `Treff på under ${sekunder(ms)}.`,
    /** Kort overskrift for tid til stopp i tabellen i vaktboka. */
    tid: 'Tid',
    sekunderKort: sekunder,
    tidTilStopp: 'Tid til bukken',
    tidHjelp:
      'Hvor lenge stillingen etter en bukk sto før du slo alarm. Det er medianen, så én lang pause teller ikke for mye.',
    maltTid: (verdi: number | null, mal: number) => `${verdi === null ? '–' : sekunder(verdi)} av høyst ${sekunder(mal)}`,
    tidsbonuser: (n: number) => `${n} ${n === 1 ? 'tidsbonus' : 'tidsbonuser'}`,
    spillAv: 'Spill av straffen',
    spillAvHjelp: 'Se bukken og straffen trekk for trekk, til gevinsten er sikret.',
    pause: 'Pause',
    forrigeTrekk: 'Forrige trekk',
    nesteTrekk: 'Neste trekk',
    tilbake: 'Tilbake til stillingen',
    finner: (andel: number, elo: number) => `${prosent(andel)} av spillerne rundt ${elo} finner straffen.`,
    innenRekkevidde: (elo: number) => `Det spillere rundt ${elo} spiller her`,
    besteInnenRekkevidde: 'Beste innen rekkevidde',
    ditt: 'Ditt trekk',
    holder: 'holder',
    feil: 'feil',
    stockfish: (trekk: string, v: Vurdering) => `Stockfish vil ha ${trekk} (${vurdering(v)}).`,
    iPartiet: (trekk: string, holdt: boolean | null) =>
      `I partiet ble det ${trekk}${holdt === null ? '' : holdt ? ', som holder' : ', som er en feil'}.`,
    pilene: (bukk: boolean) =>
      `Grønne piler ${bukk ? 'straffer bukken' : 'holder'}, røde ${bukk ? 'gjør det ikke' : 'er feil'}. Trekket ditt er mørkeblått.`,
    paRad: (n: number) => `${n} på rad`,
    arvakenhet: 'Årvåkenhet',
    arvakenhetHjelp: 'Hvor mange av bukkene du stoppet for.',
    presisjon: 'Presisjon',
    presisjonHjelp: 'Hvor mange av stoppene dine som var riktige. Bonusene teller med.',
    funnet: 'Fant straffen',
    funnetHjelp: 'Hvor ofte du også fant straffen når du stoppet for en bukk.',
    settAv: (sett: number, av: number) => `${sett} av ${av}`,
    vaktbok: 'Vaktboka',
    vaktbokHjelp: (n: number) => (n === 1 ? 'Det siste partiet ditt.' : `De ${n} siste partiene dine, regnet sammen.`),
    sistePartier: 'Siste partier',
    dato: 'Dato',
    dag: (tid: number) => new Date(tid).toLocaleDateString('nb', { day: 'numeric', month: 'short' }),
    avbrutt: 'avbrutt',
    trekkliste: 'Trekkene i partiet',
    slutt: {
      matt: 'Partiet endte med matt.',
      patt: 'Partiet endte med patt.',
      remis: 'Partiet endte remis.',
      avgjort: 'Partiet er avgjort, så vi stopper her.',
      lengde: 'Partiet har vart lenge nok.',
    },
    oppsummering: 'Slik gikk det',
    oyeblikk: 'Alarmene dine og bukkene som slapp forbi',
    ingenOyeblikk: 'Ingen bukker og ingen stopp. Et rolig parti.',
    stilling: (nummer: number, hvit: boolean) => `${nummer}${hvit ? '.' : '…'}`,
    sluttstilling: 'Sluttstillingen',
    nyttParti: 'Nytt parti',
    avslutt: 'Avslutt',
    motorFeil: 'Stockfish eller Maia virker ikke i denne nettleseren, så partiet kan ikke spilles.',
    kreditering:
      'Partiet spilles av Maia-3, laget av CSSLab ved University of Toronto og fri programvare under AGPL-3.0. Stockfish vurderer trekkene.',
  },
  apningstrener: {
    /** Et trekk i SAN slik brukeren ser det: med norske brikkebokstaver (S, L, T, D, K) og rokade som 0-0. Bare til visning. */
    san,
    /** Et åpningsnavn fra Lichess (engelsk), eller en del av det, slik brukeren ser det. */
    apningsnavn: norskApningsnavn,
    navn: 'Åpningstrener',
    beskrivelse: 'Øv på åpninger slik de faktisk spilles, til trekkene sitter.',
    velgApning: 'Velg åpning',
    sok: 'Søk etter åpning',
    farge: 'Du spiller',
    hvit: 'Hvit',
    sort: 'Sort',
    niva: 'Nivå',
    nivaer: (grenser: number[]) => [
      `Under ${grenser[0]}`,
      ...grenser.slice(1).map((g, i) => `${grenser[i]}–${g - 1}`),
      `${grenser[grenser.length - 1]} og over`,
    ],
    partier: (n: number) => `${n.toLocaleString('nb')} partier`,
    ingenTreff: 'Ingen åpninger passer til søket.',
    viserForste: (n: number) => `Viser de ${n} vanligste. Søk for å finne flere.`,
    slikTrenerDu:
      'Du spiller dine egne trekk, og motstanderen svarer med det folk på ditt nivå faktisk spiller. Trekkene dine sammenlignes med mesterpartier og Stockfish. Det du ikke kan ennå, kommer igjen senere i samme økt. Det du kan, kommer tilbake dagen etter, og så stadig sjeldnere.',
    begynnHer: 'Et godt sted å begynne',
    begynnHerHjelp: 'De mest spilte åpningene på Lichess, sett fra siden som velger dem.',
    trenSomFarge: (farge: string) => `Tren som ${farge.toLowerCase()}`,
    nivaHjelp:
      'Motstanderen spiller som Lichess-spillere med denne ratingen (snittet av de to i partiet). Dine egne trekk vurderes alltid mot mesterpartier, uansett nivå.',
    settOppKort: 'Har du en bestemt stilling? Spill trekkene på et brett og tren derfra.',
    fortsett: 'Fortsett',
    fortsettHjelp: (variant: string, farge: string) => `Fortsett ${variant} som ${farge.toLowerCase()}`,
    flereValg: (variant: string, farge: string) => `Flere valg for ${variant} som ${farge.toLowerCase()}`,
    slettDenne: 'Slett fremdriften her',
    slettHeleFamilien: (familie: string) => `Slett alt i ${familie}`,
    klareNa: (n: number) => (n === 1 ? '1 stilling klar til repetisjon' : `${n} stillinger klare til repetisjon`),
    nesteRepetisjon: (forfall: number, na: number) => {
      const min = Math.ceil((forfall - na) / 60000);
      if (min < 60) return `Neste repetisjon om ${min} min`;
      const dag = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
      const dager = dag(forfall) - dag(na);
      if (dager === 0) return `Neste repetisjon om ${Math.round(min / 60)} t`;
      return dager === 1 ? 'Neste repetisjon i morgen' : `Neste repetisjon om ${dager} dager`;
    },
    ingenRepetisjon: 'Ingenting å repetere ennå',
    pagaende: 'Fortsett der du slapp',
    sisteUke: 'Siste sju dager',
    ukeNye: (n: number): string => (n === 1 ? 'ny stilling' : 'nye stillinger'),
    ukeSitter: (n: number): string => (n === 1 ? 'stilling til sitter' : 'flere stillinger sitter'),
    ukeSteg: (n: number): string => (n === 1 ? 'nytt steg' : 'nye steg'),
    byggVidere: 'Bygg videre',
    byggVidereHjelp: 'Forslag ut fra åpningene du har tatt steg i.',
    videreVariant: (fra: string) => `Går videre fra ${fra} og følger trekkene du alt spiller.`,
    videreFarge: (farge: string) => `Du har tatt steg med ${farge.toLowerCase()}. Lær åpningen fra den andre siden også.`,
    slettTittel: 'Slett fremdrift',
    slettKreverNett: 'Fremdriften ble ikke slettet. Når du er logget inn, slettes den på serveren, og da må du være på nett.',
    slettEn: (variant: string, farge: string) =>
      `Slette fremdriften i ${variant} som ${farge.toLowerCase()}? Alle svarene der slettes, og det kan ikke angres.`,
    slettAlle: (familie: string) =>
      `Slette all fremdrift i ${familie}, med begge farger og alle åpningene? Det kan ikke angres.`,
    slett: 'Slett',
    avbryt: 'Avbryt',
    apningerUnder: (n: number) => (n === 1 ? '1 åpning' : `${n} åpninger`),
    visUnder: (navn: string) => `Vis åpningene under ${navn}`,
    skjulUnder: (navn: string) => `Skjul åpningene under ${navn}`,
    trenSom: (navn: string) => `Tren ${navn} som`,
    settOpp: 'Sett opp stillingen selv',
    settOppHjelp:
      'Spill trekkene for begge sider på brettet. Du ser hvilken åpning det er, og kan trene fra akkurat den stillingen.',
    ingenApning: 'Ingen kjent åpning starter på veien hit.',
    etterApningen: (n: number) => (n === 1 ? '1 trekk etter åpningens startstilling' : `${n} trekk etter åpningens startstilling`),
    trenesSom: (navn: string, n: number) =>
      n === 0
        ? `Trenes som ${navn}.`
        : `Trenes som ${navn}, ${n === 1 ? '1 trekk' : `${n} trekk`} etter startstillingen.`,
    ingenTreningsapning: 'Ingen av åpningene du kan trene i, har startstillingen sin på veien hit.',
    gaTilTrekk: 'Gå tilbake hit',
    henterStillinger: 'Henter stillingene …',
    partierHer: (n: number) => `${n.toLocaleString('nb')} partier på ditt nivå i stillingen.`,
    forSjelden: 'Stillingen er for sjelden til å trene fra. Gå noen trekk tilbake.',
    startHerfra: 'Tren herfra',
    angre: 'Angre trekk',
    nullstill: 'Nullstill',
    videreHerfra: 'Åpninger videre herfra',
    ingenVidere: 'Ingen navngitte åpninger går videre fra denne stillingen.',
    egenUtgang: 'egen utgangsstilling',
    manglerData: 'Åpningen kunne ikke hentes. Sjekk at du er på nett, og last siden på nytt.',
    /** Når åpningen i adressen ikke finnes. */
    ukjentApning: 'Fant ikke denne åpningen. Velg en annen i listen.',
    laster: 'Henter åpningen …',
    kilde: (kilde: string) => `Statistikk fra ${kilde}.`,
    bytt: 'Bytt åpning',
    dinTur: (farge: string) => `${farge} i trekket. Hva spiller du?`,
    /** Det siste trekket er alltid motstanderens når brukeren er i trekket. */
    dinTurEtter: (trekk: string) => `Motstanderen spilte ${trekk}. Hva svarer du?`,
    repeterer: 'Repetisjon',
    motstanderTenker: 'Motstanderen trekker …',
    vurderer: 'Stockfish vurderer trekket …',
    slutt: 'Linjen slutter her. Stillingen er for sjelden til å si hva motstanderen ville spilt, og mestere har sjelden vært her.',
    sluttDybde: (n: number, krav: number, steg: number) =>
      `Linjen stopper her for nå: du øver på de første ${n} trekkene dine. Klarer du hver stilling på linjen ${krav} ganger på rad uten hjelp, går den ${steg} trekk lenger.`,
    dypere: (n: number) => `Du kan linjen så langt, så nå går den videre til ${n} trekk.`,
    nyLinje: 'Ny linje',
    provIgjen: 'Prøv igjen, eller velg et av de gode trekkene i listen. Pilene viser dem på brettet.',
    provAnnet: 'Prøv et annet trekk. Du har allerede svart her på denne linjen, så dette forsøket teller ikke.',
    gaTilbake: 'Gå tilbake',
    gaTilbakeHjelp: 'Gå tilbake til forrige gang du var i trekket, og prøv noe annet.',
    provAnnetHer: 'Gå tilbake hit og prøv et annet trekk',
    trekkTilbakeHjelp: 'Trykk på et av trekkene dine for å gå tilbake dit og prøve noe annet.',
    trekkTilbakeHjelpHover:
      'Pek på et trekk for å se stillingen. Klikk på et av dine egne trekk for å gå tilbake dit og prøve noe annet.',
    /** Merket ved brukerens trekk i trekklisten: hvordan trekket ble vurdert mot teorien. */
    trekkmerke: {
      teori: 'Teori',
      ingen: 'Ingen teori her, godt ifølge Stockfish',
      utenfor: 'Utenfor teorien',
      bedre: 'Det finnes bedre teori',
      tvilsomt: 'Tvilsomt teoritrekk',
      avvik: 'Ikke den beste teorien',
    },
    trekk: 'Trekk',
    utfall: {
      riktig: 'Riktig',
      tvilsomt: 'Riktig, men tvilsomt',
      utenfor: 'Godt, men utenfor teorien',
      utenTeori: 'Godt, og ingen teori her',
      feil: 'Feil',
      ukjent: 'Ikke vurdert',
      byttet: 'Videre med teorien',
      bedre: 'Riktig, men det finnes bedre',
    },
    byttet: (trekk: string) =>
      `Du går videre med ${trekk}. Stillingen kommer igjen senere i økten, så du får øvd på trekket.`,
    /** Når et godkjent trekk ikke er den beste teorien. Se `avvik` i logikk.ts. */
    avvik: {
      utenfor: 'Utenfor teorien',
      bedre: 'Det finnes bedre teori',
      tvilsomt: 'Tvilsomt teoritrekk',
      heller: (trekk: string[]) => `Mestere spiller heller ${eller(trekk)}.`,
      bedreEnn: (trekk: string[]) => `Stockfish mener ${og(trekk)} er klart bedre.`,
      frivillig: 'Spiller du linjen med vilje, er det helt greit. Vil du heller følge teorien, kan du velge et trekk under.',
      vant: 'Samme valg som sist. Det er helt greit hvis dette er linjen din.',
      dittTrekk: 'ditt trekk',
      bedreMerke: 'bedre',
    },
    velgTeori: 'Pek på et trekk for å se det på brettet, og klikk for å spille det i stedet for ditt.',
    velgTeoriBeroring: 'Trykk på et trekk for å se det på brettet, og trykk en gang til for å spille det i stedet for ditt.',
    trykkIgjen: 'Trykk igjen for å spille trekket',
    medHint: 'Du brukte hint, så stillingen kommer igjen litt oftere i stedet for sjeldnere.',
    medSvar: 'Du så svaret, så stillingen kommer igjen senere i økten, som om du ikke husket den.',
    nyttValg: (forrige: string, nytt: string) =>
      `Sist spilte du ${forrige} her. Dekning og mestring regnes nå langs ${nytt}, så tallene kan falle til du har vært gjennom linjene etter det.`,
    visHint: 'Vis hint',
    visSvaret: 'Vis svaret',
    ingentingLikevel: 'Ingenting likevel',
    henterHint: 'Henter hint …',
    hintTekst: (felt: string) => `Hint: flytt brikken på ${felt}.`,
    svarTekst: (trekk: string) => `Svaret: ${trekk}. Spill det på brettet.`,
    ingenHint: 'Fant ikke noe hint her.',
    skrivTrekk: 'Skriv trekket',
    skrivTrekkValg: 'Vis et felt for å skrive trekk',
    skrivTrekkValgHjelp: 'For deg som vil skrive trekkene, for eksempel Sf3, i stedet for å flytte brikkene.',
    visVurderingValg: 'Vis Stockfish sin vurdering',
    visVurderingValgHjelp:
      'En stolpe ved brettet viser hvem som står best, og tallet står ved dommen over trekket ditt. +0,5 betyr at hvit står en halv bonde bedre, −0,5 at sort gjør det. Mens du skal svare, står stolpen på stillingen før motstanderens trekk, så den ikke røper en tabbe.',
    vurderingDom: (v: string) => `Stockfish ${v}`,
    skrivTrekkHjelp: 'For eksempel Sf3, Lc4, exd5 eller 0-0. Brikker: K, D, T, L, S. Engelske bokstaver går også.',
    spillTrekket: 'Spill',
    forstarIkke: (tekst: string) => `«${tekst}» er ikke et gyldig trekk her.`,
    linjenFerdig: 'Linjen er ferdig',
    /** Svarene på linjen som telte: godkjent uten hjelp, godkjent med hjelp, og feil. */
    linjeTall: (godkjent: number, medHjelp: number, feil: number) =>
      [
        `${godkjent} godkjent`,
        ...(medHjelp ? [`${medHjelp} med hjelp`] : []),
        feil === 1 ? '1 feil' : `${feil} feil`,
      ].join(' · '),
    tilbakeSnart: (nr: number[]) =>
      nr.length === 1
        ? `Kommer igjen senere i økten: stillingen ved trekk ${nr[0]}.`
        : `Kommer igjen senere i økten: stillingene ved trekk ${nr.slice(0, -1).join(', ')} og ${nr[nr.length - 1]}.`,
    ingenTelte: 'Ingen nye svar teller på denne linjen.',
    nyLinjeHjelp: 'Trykk Enter for ny linje.',
    riktig: (trekk: string, andel: number) => `${trekk} er teori: det spilles i ${prosent(andel)} av mesterpartiene her.`,
    tvilsomt: (trekk: string, andel: number, tap: number, score: number | null) =>
      `${trekk} er teori (${prosent(andel)} av mesterpartiene)${score === null ? '' : ` og scorer ${prosent(score)} i praksis`}, men Stockfish mener det taper ${bonder(tap)} mot det beste trekket.`,
    utenfor: (trekk: string) => `${trekk} er et godt trekk, men mestere spiller det sjelden her.`,
    utenforUtenTeori: (trekk: string) =>
      `${trekk} er et godt trekk. Mestere har sjelden vært i denne stillingen, så Stockfish avgjør alene.`,
    feil: (trekk: string) => `${trekk} er verken teori eller et godt trekk her. Trekket tas tilbake.`,
    tabbe: (trekk: string, tap: number) =>
      tap >= 1000
        ? `Motstanderens ${trekk} var en tabbe som ifølge Stockfish taper partiet.`
        : `Motstanderens ${trekk} var en tabbe som ifølge Stockfish taper ${bonder(tap)}.`,
    finnStraffen: 'Finn trekket som straffer den.',
    straffet: (trekk: string) => `Motstanderens ${trekk} er en vanlig tabbe, og du straffet den!`,
    straffetMerke: 'Tabben straffet',
    ikkeVurdert: (trekk: string) => `Stockfish kunne ikke vurdere ${trekk}, så trekket står uten vurdering og lagres ikke.`,
    teoriHer: 'Teori her (mesterpartier)',
    teoriFor: 'Teori i stillingen før trekket ditt (mesterpartier)',
    godeFor: 'Gode trekk i stillingen før trekket ditt',
    godeHer: 'Gode trekk på ditt nivå',
    godeStockfish: 'Gode trekk ifølge Stockfish',
    forklaring: 'Forklaring',
    kildeWikibooks: 'Fra Wikibooks (CC BY-SA)',
    dekning: 'Dekning',
    dekningHjelp: 'Hvor mye du har vært gjennom av det motstanderne spiller mot trekkene dine.',
    mestring: 'Mestring',
    mestringHjelp: 'Hvor godt det du har vært gjennom, sitter over tid.',
    rekke: (dager: number) => (dager === 1 ? '1 dag på rad' : `${dager} dager på rad`),
    opplasing: (trinn: number, antall: number) => `Mottrekk: trinn ${trinn + 1} av ${antall}`,
    dybde: (n: number) => (n === Infinity ? 'Dybde: hele linjen' : `Dybde: ${n} trekk`),
    fremdrift: 'Fremdrift i åpningen',
    motNesteSteg: 'Mot neste steg',
    linjekart: 'Linjekart',
    linjekartHjelp: 'Hver ring er ett av dine trekk, og hvert stykke en stilling. Jo oftere motstanderne fører deg dit, jo større stykke.',
    kartUsett: 'Ikke sett',
    kartSett: 'Sett',
    kartSitter: 'Sitter',
    kartNeste: 'Neste steg',
    kartStart: 'Utgangsstillingen',
    kartHer: 'du er her',
    kartVelg: 'Pek eller trykk på et stykke for å se linjen dit.',
    kartOv: 'Øv herfra',
    kartOvHjelp: 'Linjene begynner i denne stillingen. Svarene teller i hele åpningen også.',
    kartHele: 'Tilbake til hele åpningen',
    /** Økten på mobil (OktMobil): brettet, vurderingen og domkortet på én skjerm, resten i et ark. */
    mobil: {
      tilbake: 'Tilbake til åpningene',
      mer: 'Mer om åpningen',
      apneArk: 'Vis fremdrift, linjekart og trekk',
      lukk: 'Lukk',
      spill: (trekk: string) => `Spill ${trekk}`,
      byttTil: (trekk: string) => `Bytt til ${trekk}`,
      viser: (trekk: string) => `Viser ${trekk}`,
      flyttHjelp: 'Dra en brikke, eller trykk på brikken og så på feltet.',
      velgTrekk: 'Velg et trekk',
      omStillingen: 'Les om stillingen',
      faner: { fremdrift: 'Fremdrift', linjekart: 'Linjekart', trekk: 'Trekk', forklaring: 'Forklaring' },
      godkjent: 'godkjent',
      medHjelp: 'med hjelp',
      feil: 'feil',
      trekkstripe: 'Trekkene på linjen',
    },
    kartTelt: (sitter: number, sett: number, alle: number) =>
      `Av ${alle === 1 ? '1 stilling' : `${alle} stillinger`} innenfor dybden sitter ${sitter}, og ${sett} til er sett.`,
    tilNesteSteg: (pst: string) => `${pst} til neste steg`,
    tilGrad: (pst: string, grad: string) => `${pst} til ${grad.toLowerCase()}`,
    altMestret: 'Alt er låst opp og mestret',
    /** Hva neste steg på stigen gir (`steg` som i trofeene: d1, t1, ferdig). */
    nesteSteg: (steg: string, dybde: number) =>
      steg === 'k'
        ? 'Første steg er å kartlegge åpningen: når dekningen er 80 %, har du sett det meste motstanderne spiller i de første trekkene. Det kan du nå i dag.'
        : steg === 'ferdig'
        ? 'Det siste steget kommer når alt som er låst opp, sitter: dekning og mestring begge minst 80 %.'
        : steg.startsWith('t')
          ? 'Neste steg låser opp sjeldnere mottrekk. Det kommer når dekning og mestring begge er minst 80 %.'
          : `Neste steg tar linjene til ${dybde} trekk. Det kommer når dekning og mestring begge er minst 80 %.`,
    /** Hva som holder igjen før neste steg. */
    hvaMangler: {
      dekning: 'Spill flere linjer, så dekningen kommer opp i 80 %.',
      mestring: 'Nå må stillingene sitte. Klarer du dem igjen når de kommer tilbake, tidligst i morgen, øker mestringen.',
    },
    hvaBetyr: 'Hva betyr tallene?',
    dekningForklart:
      'Hvor stor del av stillingene motstanderne på ditt nivå fører deg inn i, du har svart på. De vanligste stillingene teller mest. Bare mottrekk som er låst opp, og stillinger innenfor dybden, teller med. Dekningen følger trekket du sist fikk godkjent i hver stilling. Spiller du et annet trekk enn sist, følger den det nye, så tallet kan falle. De gamle svarene er ikke borte, og teller igjen hvis du går tilbake til det gamle trekket.',
    mestringForklart:
      'Hvor godt stillingene du har vært gjennom, sitter over tid. De vanligste teller mest. Mestring måler hva du husker fra dag til dag, ikke hvor mye du øver i dag, så en ny stilling kan tidligst sitte dagen etter. Et svar uten feil og uten hjelp gir første trinn, og stillingen kommer tilbake neste dag. Klarer du den da også, sitter den. Svarer du på samme stilling flere ganger før den har kommet tilbake, endrer det ikke trinnet. Et svar med hint går ett trinn ned, og feil eller vist svar begynner på nytt. Dybden for alle linjene og nye mottrekk krever 80 % mestring, så de tar også minst et par dager.',
    dybdeForklart: (start: number, steg: number, krav: number) =>
      `Hvor mange av dine egne trekk en linje går fra utgangsstillingen. Den begynner på ${start} og øker med ${steg} for alle linjene når både dekning og mestring er minst 80 %. En linje du kan, går dypere med en gang: når du har klart hver av stillingene dine på den ${krav} ganger på rad uten hjelp, går akkurat den linjen ${steg} trekk til.`,
    opplasingForklart: (grenser: number[]) =>
      `Hvor sjeldne trekk motstanderen kan spille. På trinn 1 trekk som spilles i minst ${prosent(grenser[0])} av partiene på nivået ditt, deretter ned til ${grenser.slice(1).map(prosent).join(', ')}. Dekker de vanligste trekkene for lite av partiene, tas også litt sjeldnere trekk med, ned til tre firedeler av grensen. Det vanligste trekket er alltid med. Vanlige tabber kommer fra første trinn, og oftere enn på nivået ditt, så du lærer å straffe dem. Neste trinn låses opp når linjene går så dypt dataene rekker, og dekning og mestring er minst 80 %.`,
    rekkeForklart: (krav: number) =>
      `Hvor mange dager på rad du har trent. En dag teller når du har svart minst ${krav} ganger. Holder du rekken gående, tjener du opp fridager som dekker en dag du ikke rekker å trene.`,
    belonninger: {
      valg: 'Vis belønninger',
      valgHjelp:
        'Rekkefigur, trofeer, kombo og feiring når du får til noe. Skrur du dem av, mister du ingenting: rekken og trofeene telles videre og er der når du skrur dem på igjen.',
      lydValg: 'Spill lyder',
      lydValgHjelp: 'Korte lyder når du svarer og fullfører en linje. Med belønninger på, også når du vinner et trofé eller rekken vokser.',
      brikker: {
        bonde: 'Bonde',
        springer: 'Springer',
        loper: 'Løper',
        tarn: 'Tårn',
        dronning: 'Dronning',
        konge: 'Konge',
      },
      figur: (brikke: string, dager: number) => `Rekkefigur: ${brikke.toLowerCase()}, ${dager === 1 ? '1 dag' : `${dager} dager`} på rad`,
      ingenRekke: 'Ingen rekke ennå',
      startRekke: (krav: number) => `Svar ${krav} ganger i dag for å starte en rekke.`,
      idag: (antall: number, krav: number) => `${antall} av ${krav} svar i dag`,
      paSpill: (antall: number, krav: number) => `Rekken står på spill i kveld: ${antall} av ${krav} svar i dag`,
      dagenTeller: 'Dagen teller',
      nesteFigur: (brikke: string, om: number) =>
        `${om === 1 ? '1 dag' : `${om} dager`} til ${brikke.toLowerCase()}`,
      sisteFigur: 'Du har nådd den siste figuren.',
      fridager: (n: number) => (n === 0 ? 'Ingen fridager spart' : n === 1 ? '1 fridag spart' : `${n} fridager spart`),
      nesteFridag: (om: number) => `neste om ${om === 1 ? '1 dag' : `${om} dager`}`,
      paRad: (dager: number): string => (dager === 1 ? 'dag på rad' : 'dager på rad'),
      om: (dager: number) => `om ${dager === 1 ? '1 dag' : `${dager} dager`}`,
      brettBeskrevet: (trent: number, av: number) => `De siste ${av} dagene på et sjakkbrett: du har trent ${trent} av dem`,
      brettForklart: (igjen: number) =>
        `De siste 64 dagene, fra a1 til i dag på h8. Hold rekken i ${igjen === 1 ? '1 dag' : `${igjen} dager`} til, så er hele brettet ditt.`,
      brettFullt: (n: number) => (n === 1 ? 'Hele brettet er ditt: 64 dager på rad.' : `Hele brettet er ditt, ${n} ganger: ${n * 64} dager på rad.`),
      lengst: (n: number) => `Lengste rekke: ${n === 1 ? '1 dag' : `${n} dager`}`,
      kombo: (n: number) => `Kombo ×${n}`,
      komboHjelp: 'Svar på rad uten feil og uten hint',
      trofeer: 'Trofeer',
      seTrofeer: (n: number) => (n === 0 ? 'Se trofeene' : n === 1 ? 'Se trofeet ditt' : `Se de ${n} trofeene dine`),
      tilbake: 'Til åpningene',
      nyttTrofe: 'Nytt trofé!',
      nyttFunn: 'Nytt funn!',
      nyttBilde: 'Nytt åpningsbilde!',
      bildeKrav: (n: number) => `Få ${n} stillinger i denne åpningen til å sitte, med hvit og sort til sammen`,
      hylleBilder: 'Åpningsbilder',
      bildeAvduket: (navn: string, n: number, krav: number) => `Åpningsbildet for ${navn}: ${n} av ${krav} stillinger sitter`,
      bildeVunnet: (navn: string) => `Åpningsbildet for ${navn} er vunnet`,
      hylleBilderHjelp: (n: number) =>
        `De mest spilte åpningene har hvert sitt bilde. Du vinner det når ${n} stillinger i åpningen sitter, i hvilken som helst variant og med hvit og sort til sammen. En stilling sitter når du klarer den igjen når den kommer tilbake dagen etter.`,
      funnet: 'Du fant den!',
      funnKrav: 'Spill deg inn i den uten feil',
      hylleFunn: 'Funn',
      hylleFunnHjelp:
        'Åpninger og varianter med navn som er verdt å samle på. Du finner dem ved å spille deg inn i dem uten feil mens du trener, i hvilken som helst åpning.',
      nyFigur: (brikke: string) => `Forfremmet til ${brikke.toLowerCase()}!`,
      rekkenVokser: 'Rekken vokser!',
      videre: 'Videre',
      flere: (n: number) => `+ ${n} til`,
      feilfri: 'Feilfri linje!',
      ikkeVunnet: 'Ikke vunnet ennå',
      lukk: 'Lukk',
      vunnet: 'Vunnet',
      dato: (tid: number) => new Date(tid).toLocaleDateString('nb', { day: 'numeric', month: 'long', year: 'numeric' }),
      hylleRekke: 'Rekken din',
      dager: (n: number) => (n === 1 ? '1 dag' : `${n} dager`),
      figurene: 'Figurene i rekken',
      nadd: 'nådd',
      ikkeNadd: 'ikke nådd ennå',
      hylleFelles: 'Trofeer',
      hylleApninger: 'Åpningene dine',
      hylleApningerHjelp:
        'Hver åpning har en stige for hver farge, og åpningene du trener, står her fra første svar. Det første steget får du når du har kartlagt åpningen, altså når dekningen er minst 80 %, ofte samme dag. Deretter tar du et steg hver gang linjene går dypere eller sjeldnere mottrekk låses opp, og da må mestringen også være minst 80 %. Måleren viser hvor langt du er kommet mot neste steg. Det siste steget får du når alt er låst opp og mestret.',
      ingenApninger: 'Ingen ennå. Åpningene du trener, kommer hit med det første svaret.',
      paVei: 'Ingen steg ennå',
      telt: (vunnet: number, alle: number) => `${vunnet} av ${alle}`,
      grader: { bronse: 'Bronse', solv: 'Sølv', gull: 'Gull', krone: 'Krone' },
      stige: (grad: string, steg: number) => `${grad} · ${steg === 1 ? '1 steg' : `${steg} steg`}`,
      steg: (steg: string) =>
        steg === 'k'
          ? 'Kartlagt – du har sett det meste motstanderne spiller i de første trekkene'
          : steg === 'ferdig'
            ? 'Alt er låst opp og mestret'
            : steg.startsWith('t')
              ? `Sjeldnere mottrekk låst opp (trinn ${Number(steg.slice(1)) + 1})`
              : `Linjene går dypere (${Number(steg.slice(1))}. gang)`,
      /** Navn og krav for de felles trofeene, etter id-en. */
      felles: (id: string): { navn: string; krav: string } => {
        const [slag, verdi] = id.split(':');
        const n = Number(verdi);
        if (id === 'linje:forste') return { navn: 'I gang', krav: 'Fullfør din første linje' };
        if (id === 'linje:feilfri') return { navn: 'Plettfri', krav: 'Fullfør en linje på minst seks trekk uten feil og uten hint' };
        if (slag === 'rekke') return { navn: `${n} dager på rad`, krav: `Hold rekken gående i ${n} dager` };
        if (slag === 'kombo') return { navn: `Kombo ×${n}`, krav: `${n} svar på rad uten feil og uten hint` };
        if (slag === 'straff')
          return n === 1
            ? { navn: 'Straffet!', krav: 'Finn trekket som straffer en tabbe fra motstanderen' }
            : { navn: `${n} tabber straffet`, krav: `Straff ${n} ulike tabber fra motstanderen` };
        if (slag === 'svar') return { navn: `${n.toLocaleString('nb')} svar`, krav: `Få ${n.toLocaleString('nb')} svar godkjent` };
        if (slag === 'apninger') return { navn: `${n} åpninger`, krav: `Tren i ${n} ulike åpninger` };
        return { navn: 'Begge sider', krav: 'Tren samme åpning med både hvit og sort' };
      },
    },
  },
};

export type Tekst = typeof nb;
