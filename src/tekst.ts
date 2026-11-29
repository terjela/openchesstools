// All tekst i grensesnittet samlet på ett sted, slik at flere språk kan legges til uten omskriving.

const prosent = (andel: number) => `${Math.round(andel * 100)} %`;
const bonder = (cp: number) => (cp / 100).toLocaleString('nb', { maximumFractionDigits: 1, signDisplay: 'always' });

export const tekst = {
  navn: 'Sjakkverktøy',
  ramme: {
    alleVerktoy: 'Alle verktøy',
    innstillinger: 'Innstillinger',
    bunntekst: 'Fri programvare under GPL-3.0. Profilene og dataene deres lagres bare i denne nettleseren.',
  },
  hjem: {
    stikktittel: 'Åpen verktøykasse',
    tittel: 'Verktøy for å bli bedre i sjakk.',
    ingress: 'Små, selvstendige verktøy samlet på ett sted. Ingen konto, og dataene dine blir liggende i nettleseren din.',
    verktoy: 'Verktøy',
    apne: 'Åpne verktøyet',
  },
  profiler: {
    standardnavn: 'Meg',
    profil: 'Profil',
    bytt: (navn: string) => `Profil: ${navn}. Bytt eller lag ny profil`,
    nyProfil: 'Ny profil',
    navn: 'Navn',
    navnPlassholder: 'For eksempel Ola',
    lag: 'Lag profil',
    administrer: 'Administrer profiler',
    tittel: 'Profiler',
    forklaring:
      'Hver profil har sin egen fremdrift og sine egne valg. Profilene har ikke passord og ligger bare i denne nettleseren, så alle som bruker den kan bytte mellom dem.',
    aktiv: 'I bruk',
    brukDenne: 'Bruk',
    giNyttNavn: (navn: string) => `Nytt navn på ${navn}`,
    lagreNavn: 'Lagre navn',
    slett: 'Slett',
    slettSporsmal: (navn: string) => `Slette ${navn} og all fremdriften til profilen? Det kan ikke angres.`,
    slettBekreft: 'Ja, slett',
    avbryt: 'Avbryt',
    slettet: (navn: string) => `${navn} er slettet.`,
    laget: (navn: string) => `${navn} er laget og tatt i bruk.`,
  },
  innstillinger: {
    tittel: 'Innstillinger',
    sikkerhetskopi: 'Sikkerhetskopi',
    forklaring: (profil: string) =>
      `Fremdriften ligger bare i denne nettleseren. Lagre en kopi til fil før du bytter maskin eller tømmer nettleserdata. Kopien gjelder profilen ${profil}, og en kopi som hentes inn legges til den.`,
    eksporter: 'Lagre kopi til fil',
    importer: 'Hent inn fra fil',
    importert: 'Kopien er hentet inn.',
    importFeil: 'Filen kunne ikke leses.',
  },
  apningstrener: {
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
    pagaende: 'Fortsett der du slapp',
    settOpp: 'Sett opp stillingen selv',
    settOppHjelp:
      'Spill trekkene for begge sider på brettet. Du ser hvilken åpning det er, og kan trene fra akkurat den stillingen.',
    ingenApning: 'Ingen kjent åpning starter på veien hit.',
    etterApningen: (n: number) => (n === 1 ? '1 trekk etter åpningens startstilling' : `${n} trekk etter åpningens startstilling`),
    trenesSom: (navn: string, n: number) =>
      n === 0
        ? `Trenes som ${navn}.`
        : `Trenes som ${navn}, ${n === 1 ? '1 trekk' : `${n} trekk`} etter startstillingen.`,
    ingenTreningsapning: 'Ingen åpning med nok partier til å trene i starter på veien hit.',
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
    tilRepetisjon: (n: number) => (n === 1 ? '1 stilling til repetisjon' : `${n} stillinger til repetisjon`),
    manglerData:
      'Åpningsdataene er ikke bygget ennå. Kjør «npm run data» i prosjektmappen og last siden på nytt.',
    laster: 'Henter åpningen …',
    kilde: (kilde: string) => `Statistikk fra ${kilde}.`,
    bytt: 'Bytt åpning',
    dinTur: (farge: string) => `${farge} i trekket. Hva spiller du?`,
    repeterer: 'Repetisjon',
    oppgave: 'Øver nå',
    motstanderTenker: 'Motstanderen trekker …',
    vurderer: 'Stockfish vurderer trekket …',
    slutt: 'Slutt på linjen. Herfra er stillingen for sjelden til å si hva motstandere på ditt nivå spiller, og mestere har sjelden vært her.',
    nyLinje: 'Ny linje',
    provIgjen: 'Prøv igjen. Pilene viser gode trekk her.',
    trekk: 'Trekk',
    utfall: {
      riktig: 'Riktig',
      tvilsomt: 'Riktig, men tvilsomt',
      utenfor: 'Godt, men utenfor teorien',
      feil: 'Feil',
      ukjent: 'Ikke vurdert',
      byttet: 'Videre med teorien',
    },
    byttet: (trekk: string) =>
      `Du går videre med ${trekk}. Stillingen kommer tilbake til repetisjon om litt, så du får øvd på trekket.`,
    bedreTeori: (bedre: string[]) => {
      const liste = bedre.length === 1 ? bedre[0] : `${bedre.slice(0, -1).join(', ')} og ${bedre[bedre.length - 1]}`;
      return `Stockfish mener ${liste} er klart bedre. Vurder om du heller vil spille ${bedre.length === 1 ? 'det' : 'et av dem'}.`;
    },
    velgTeori: 'Hold over et trekk for å se det på brettet. Trykk for å spille det i stedet.',
    riktig: (trekk: string, andel: number) => `${trekk} er teori: det spilles i ${prosent(andel)} av mesterpartiene her.`,
    tvilsomt: (trekk: string, andel: number, tap: number, score: number | null) =>
      `${trekk} er teori (${prosent(andel)} av mesterpartiene)${score === null ? '' : ` og scorer ${prosent(score)} i praksis`}, men Stockfish mener det taper ${bonder(tap).replace('+', '')} bonde mot det beste trekket.`,
    utenfor: (trekk: string) => `${trekk} er et godt trekk, men mestere spiller det sjelden her.`,
    utenforUtenTeori: (trekk: string) =>
      `${trekk} er et godt trekk. Mestere har sjelden vært i denne stillingen, så Stockfish avgjør alene.`,
    feil: (trekk: string) => `${trekk} er verken teori eller godt her. Trekket tas tilbake, og stillingen kommer tilbake til repetisjon.`,
    ikkeVurdert: (trekk: string) => `Stockfish kunne ikke vurdere ${trekk}, så trekket står uten vurdering og lagres ikke.`,
    teoriHer: 'Teori her (mesterpartier)',
    godeHer: 'Gode trekk på ditt nivå',
    godeStockfish: 'Gode trekk ifølge Stockfish',
    forklaring: 'Forklaring',
    kildeWikibooks: 'Fra Wikibooks (CC BY-SA)',
    dekning: 'Dekning',
    dekningHjelp: 'Hvor mye av det motstandere spiller du har vært gjennom.',
    mestring: 'Mestring',
    mestringHjelp: 'Hvor mye av det du har vært gjennom som sitter.',
    rekke: (dager: number) => (dager === 1 ? '1 dag på rad' : `${dager} dager på rad`),
    opplasing: (trinn: number, antall: number) => `Mottrekk: trinn ${trinn + 1} av ${antall}`,
    opplasingHjelp: 'Sjeldnere mottrekk låses opp når dekning og mestring er over 80 %.',
  },
};

export { prosent };
