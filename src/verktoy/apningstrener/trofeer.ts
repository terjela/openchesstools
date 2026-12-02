// Reglene for trofeer. Ren logikk uten skjermbilde eller lagring.
// Begrepene er definert i GLOSSARY.md.

import { type Farge, type Milepaeler, type Svar, MESTRET_TRINN, erGodkjent, navneledd, nokkel, rekkestatus, repetisjoner } from './logikk';

/**
 * Et vunnet trofé. `id` sier hvilket (se under), `tid` når det ble vunnet. Et trofé lagres når det
 * vinnes og regnes aldri ut på nytt, så det består selv om dekning eller mestring faller siden.
 */
export type Trofe = { id: string; tid: number };

export const REKKEMAL = [3, 7, 14, 30, 50, 100];
export const KOMBOMAL = [10, 25, 50];
export const APNINGSMAL = [5, 10, 25];
export const SVARMAL = [100, 500, 2000];
/**
 * Så mange ulike tabber brukeren har straffet (se «Straff» i GLOSSARY.md). Det første målet er ikke
 * 1, for vanlige tabber kommer ofte i de første linjene, og da kom trofeene for tett.
 */
export const STRAFFEMAL = [3, 10, 50, 100];

/** Rekken bytter figur når den har vart så mange dager. */
export const FIGURER = [
  { fra: 1, brikke: 'bonde' },
  { fra: 3, brikke: 'springer' },
  { fra: 7, brikke: 'loper' },
  { fra: 14, brikke: 'tarn' },
  { fra: 30, brikke: 'dronning' },
  { fra: 100, brikke: 'konge' },
] as const;
export type Brikke = (typeof FIGURER)[number]['brikke'];

/** Figuren en rekke på så mange dager har. Før første dag er den en bonde som venter. */
export function figur(dager: number): (typeof FIGURER)[number] {
  return [...FIGURER].reverse().find((f) => dager >= f.fra) ?? FIGURER[0];
}
/** Neste figur, og hvor mange dager det er igjen til den. Null når rekken har nådd den siste. */
export function nesteFigur(dager: number): { brikke: Brikke; om: number } | null {
  const neste = FIGURER.find((f) => f.fra > dager);
  return neste ? { brikke: neste.brikke, om: neste.fra - dager } : null;
}

// Felles trofeer har id-er som «rekke:7». Trofeene i en åpning har «apning:<farge>:<steg>:<åpning>»,
// med åpningens id til slutt fordi den kan inneholde hva som helst.
export const FORSTE_LINJE = 'linje:forste';
export const FEILFRI_LINJE = 'linje:feilfri';
/** Så mange svar må en linje ha for å kunne være feilfri. */
export const MIN_FEILFRI = 3;
/**
 * Så mange svar må en feilfri linje ha for å gi trofeet. Flere enn de første linjene har (START_DYBDE),
 * så det kommer først når linjene går dypere, og ikke sammen med trofeet for første linje.
 */
export const MIN_PLETTFRI = 6;
export const BEGGE_FARGER = 'farger';
export const kombotrofe = (n: number) => `kombo:${n}`;
export const straffetrofe = (n: number) => `straff:${n}`;

/**
 * Trofeer som ikke deles ut lenger, men som står på hylla hos dem som vant dem (et trofé mistes
 * aldri), foran trofeet som tok over plassen.
 */
export const UTGATTE: Record<string, string> = { 'straff:1': straffetrofe(STRAFFEMAL[0]) };

/** Alle de felles trofeene som finnes, i den rekkefølgen de står på hylla. */
export const FELLES: string[] = [
  FORSTE_LINJE,
  FEILFRI_LINJE,
  ...REKKEMAL.map((n) => `rekke:${n}`),
  ...KOMBOMAL.map(kombotrofe),
  ...STRAFFEMAL.map(straffetrofe),
  ...SVARMAL.map((n) => `svar:${n}`),
  ...APNINGSMAL.map((n) => `apninger:${n}`),
  BEGGE_FARGER,
];

/** De felles trofeene på hylla: alle som finnes, og de utgåtte som er vunnet. */
export const fellesPaHylla = (vunnet: (id: string) => boolean) =>
  FELLES.flatMap((id) => [...Object.keys(UTGATTE).filter((u) => UTGATTE[u] === id && vunnet(u)), id]);

/**
 * Funnene som finnes (se «Funn» i GLOSSARY.md), i den rekkefølgen de står på hylla. `treff` kjenner
 * igjen åpningsnavnet. Id-en til trofeet er «funn:<id>», og bildet heter «funn-<id>».
 */
export const FUNN = [
  { id: 'fried-liver', navn: 'Fried Liver Attack', treff: /Fried Liver Attack/ },
  { id: 'dragon', navn: 'Dragon', treff: /Dragon/ },
  { id: 'elephant', navn: 'Elephant Gambit', treff: /^Elephant Gambit/ },
  { id: 'bird', navn: 'Bird Opening', treff: /^Bird Opening/ },
  { id: 'rat', navn: 'Rat Defense', treff: /^Rat Defense/ },
  { id: 'snake', navn: 'Great Snake Variation', treff: /Great Snake/ },
  { id: 'englund', navn: 'Englund Gambit', treff: /^Englund Gambit(?! Declined)/ },
  { id: 'kings-gambit', navn: "King's Gambit", treff: /^King's Gambit/ },
  { id: 'wayward-queen', navn: 'Wayward Queen Attack', treff: /Wayward Queen Attack/ },
  { id: 'danish', navn: 'Danish Gambit', treff: /^Danish Gambit/ },
  { id: 'polish', navn: 'Polish Opening', treff: /^Polish Opening/ },
  { id: 'hippo', navn: 'Hippopotamus Defense', treff: /Hippopotamus/ },
];
export const ALLE_FUNN = FUNN.map((f) => `funn:${f.id}`);

/** Funnene et åpningsnavn gir, som trofé-id-er. */
export const funnI = (apningsnavn: string) => FUNN.filter((f) => f.treff.test(apningsnavn)).map((f) => `funn:${f.id}`);

/** Funnet en trofé-id gjelder, eller undefined for andre trofeer. */
export const funnFor = (id: string) => FUNN.find((f) => id === `funn:${f.id}`);

/** De felles trofeene som kan leses ut av svarene alene: rekke, antall svar, straffer, åpninger og farger. */
export function fraSvar(svar: Svar[], na: number): string[] {
  const ut: string[] = [];
  const { lengst } = rekkestatus(svar, na);
  for (const n of REKKEMAL) if (lengst >= n) ut.push(`rekke:${n}`);
  const godkjente = svar.filter((s) => erGodkjent(s.utfall) && !s.byttet).length;
  for (const n of SVARMAL) if (godkjente >= n) ut.push(`svar:${n}`);
  // Samme tabbe straffet flere ganger, i repetisjonen, teller én gang.
  const straffet = new Set(svar.filter((s) => s.straff).map(nokkel)).size;
  for (const n of STRAFFEMAL) if (straffet >= n) ut.push(straffetrofe(n));
  const farger = new Map<string, Set<Farge>>();
  for (const s of svar) farger.set(s.apning, (farger.get(s.apning) ?? new Set<Farge>()).add(s.farge));
  for (const n of APNINGSMAL) if (farger.size >= n) ut.push(`apninger:${n}`);
  if ([...farger.values()].some((f) => f.size === 2)) ut.push(BEGGE_FARGER);
  return ut;
}

/** Trofeene milepælene i en åpning med én farge gir: ett for hvert steg på stigen. */
export function fraMilepaeler(apning: string, farge: Farge, m: Milepaeler): string[] {
  const id = (steg: string) => `apning:${farge}:${steg}:${apning}`;
  return [
    ...(m.kartlagt ? [id('k')] : []),
    ...Array.from({ length: m.dybdesteg }, (_, i) => id(`d${i + 1}`)),
    ...Array.from({ length: m.trinn }, (_, i) => id(`t${i + 1}`)),
    ...(m.ferdig ? [id('ferdig')] : []),
  ];
}

export type Apningstrofe = { apning: string; farge: Farge; steg: string };

/** Leser id-en til et trofé i en åpning. Null for de felles trofeene. */
export function apningstrofe(id: string): Apningstrofe | null {
  const m = /^apning:(hvit|sort):([^:]+):(.+)$/.exec(id);
  return m ? { farge: m[1] as Farge, steg: m[2], apning: m[3] } : null;
}

export const GRADER = ['bronse', 'solv', 'gull', 'krone'] as const;
export type Grad = (typeof GRADER)[number];

/**
 * Hvor høyt på stigen et steg står: bronse for kartlagt og første gang dybden øker, sølv fra andre
 * gang, gull når sjeldnere mottrekk er låst opp, og krone når alt er låst opp og mestret.
 */
export function gradFor(steg: string): Grad {
  if (steg === 'k') return 'bronse';
  if (steg === 'ferdig') return 'krone';
  if (steg.startsWith('t')) return 'gull';
  return Number(steg.slice(1)) >= 2 ? 'solv' : 'bronse';
}

/** Stigen i en åpning med én farge: hvor mange steg som er vunnet, og den høyeste graden. */
export type Stige = { apning: string; farge: Farge; steg: number; grad: Grad; sist: number };

/** Stigene brukeren har begynt på, den sist vunne først. */
export function stiger(trofeer: Trofe[]): Stige[] {
  const kart = new Map<string, Stige>();
  for (const t of trofeer) {
    const a = apningstrofe(t.id);
    if (!a) continue;
    const n = `${a.farge} ${a.apning}`;
    const grad = gradFor(a.steg);
    const s = kart.get(n) ?? { apning: a.apning, farge: a.farge, steg: 0, grad, sist: 0 };
    s.steg++;
    if (GRADER.indexOf(grad) > GRADER.indexOf(s.grad)) s.grad = grad;
    s.sist = Math.max(s.sist, t.tid);
    kart.set(n, s);
  }
  return [...kart.values()].sort((a, b) => b.sist - a.sist);
}

/** De av de fortjente trofeene som ikke er vunnet før, som nye trofeer vunnet nå. */
export function nye(har: Iterable<string>, fortjent: string[], na: number): Trofe[] {
  const fra = new Set(har);
  return [...new Set(fortjent)].filter((id) => !fra.has(id)).map((id) => ({ id, tid: na }));
}

/**
 * Bildet som hører til en åpning. De fleste deler bilde med åpningsfamilien sin. London-systemet og
 * dronninggambiten har ett bilde hver, selv om åpningene deres står under flere familier.
 */
export function bildeFor(apningsnavn: string): string {
  if (/London System/.test(apningsnavn)) return 'london-system';
  if (/^Queen's Gambit/.test(apningsnavn)) return 'queen-s-gambit';
  return bildenavn(apningsnavn);
}

/** Navnet som står ved bildet: åpningsfamilien, eller navnet åpningene som deler bildet har felles. */
export function bildetittel(apningsnavn: string): string {
  if (/London System/.test(apningsnavn)) return 'London System';
  if (/^Queen's Gambit/.test(apningsnavn)) return "Queen's Gambit";
  return navneledd(apningsnavn)[0];
}

/**
 * Så mange stillinger som sitter i åpningene som deler et bilde, gir åpningsbildet. En stilling sitter
 * når den har nådd MESTRET_TRINN i repetisjonen, altså klart på nytt minst en dag etter, så bildet
 * kan ikke vinnes i én økt.
 */
export const BILDEKRAV = 10;
export const bildetrofe = (bilde: string) => `bilde:${bilde}`;
/** Bildet en trofé-id gjelder, eller null for andre trofeer. */
export const bildeI = (id: string) => (id.startsWith('bilde:') ? id.slice('bilde:'.length) : null);

/**
 * Stillinger som sitter per bilde, på tvers av farge og av åpningene som deler bildet. En stilling
 * telles for hvert bilde den er trent i, så en overgang mellom to familier teller for begge. `navn`
 * slår opp åpningens navn; svar i åpninger som ikke finnes lenger, telles ikke.
 */
export function bildestillinger(svar: Svar[], navn: (apning: string) => string | undefined): Map<string, number> {
  const rep = repetisjoner(svar);
  const per = new Map<string, Set<string>>();
  for (const s of svar) {
    const n = navn(s.apning);
    const k = nokkel(s);
    if (!n || (rep.get(k)?.trinn ?? 0) < MESTRET_TRINN) continue;
    const b = bildeFor(n);
    per.set(b, (per.get(b) ?? new Set()).add(k));
  }
  return new Map([...per].map(([b, k]) => [b, k.size]));
}

/** Åpningsbildene svarene gir (se «Åpningsbilde» i GLOSSARY.md), blant bildene som finnes. */
export function fraBilder(
  svar: Svar[],
  navn: (apning: string) => string | undefined,
  finnes: ReadonlySet<string>,
): string[] {
  return [...bildestillinger(svar, navn)].filter(([bilde, n]) => n >= BILDEKRAV && finnes.has(bilde)).map(([bilde]) => bildetrofe(bilde));
}

/** Adressen til bildet av en åpningsfamilie: navnet med små bokstaver og bindestreker. */
export const bildenavn = (apningsnavn: string) =>
  navneledd(apningsnavn)[0]
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
