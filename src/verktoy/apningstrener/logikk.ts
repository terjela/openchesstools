// Åpningstrenerens regler. Ren logikk uten skjermbilde, lagring eller nett.
// Begrepene er definert i GLOSSARY.md.

import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';

export type Trekkdata = {
  /** SAN uten sjakk- og matt-tegn */
  s: string;
  /** partier per nivå */
  n: number[];
  /** hvit vinner, remis, sort vinner */
  r: number[];
  /** partier i mesterpartiene (ADR 0005) */
  k?: number;
};
/** `t`: partier per nivå. `k`: mesterpartier. */
export type Stillingsdata = { t: number[]; k?: number; m: Trekkdata[] };
export type Forklaringstekst = { tekst: string; url: string };
/** En åpning slik den står i listen. */
export type Apningsinfo = {
  id: string;
  eco: string;
  navn: string;
  start: string[];
  startEpd: string;
  partier: number;
};
export type Apning = Apningsinfo & {
  stilling: (epd: string) => Stillingsdata | undefined;
  tekst: (epd: string) => Forklaringstekst | undefined;
};
/**
 * Alle stillingene, felles for åpningene (ADR 0006). Hver stilling er én flat liste med åtte verdier
 * per trekk: SAN, partier på nivå 1–4, hvit vinner, remis, mesterpartier. Sort vinner er resten.
 */
export type Stillingslager = {
  stillinger: Record<string, (string | number)[]>;
  tekster: Record<string, Forklaringstekst>;
};

/** Pakker ut én stilling fra lageret. */
export function pakkUt(l: (string | number)[]): Stillingsdata {
  const t = [0, 0, 0, 0];
  let k = 0;
  const m: Trekkdata[] = [];
  for (let i = 0; i < l.length; i += 8) {
    const n = l.slice(i + 1, i + 5) as number[];
    const [hvit, remis, mester] = l.slice(i + 5, i + 8) as number[];
    const sum = n[0] + n[1] + n[2] + n[3];
    for (let j = 0; j < 4; j++) t[j] += n[j];
    k += mester;
    m.push({ s: l[i] as string, n, r: [hvit, remis, sum - hvit - remis], k: mester });
  }
  return { t, k, m };
}

/** En åpning med stillingene fra lageret. Stillingene pakkes ut først når de trengs. */
export function lagApning(info: Apningsinfo, lager: Stillingslager): Apning {
  const utpakket = new Map<string, Stillingsdata>();
  return {
    ...info,
    stilling: (e) => {
      let s = utpakket.get(e);
      if (!s) {
        const l = lager.stillinger[e];
        if (!l) return undefined;
        utpakket.set(e, (s = pakkUt(l)));
      }
      return s;
    },
    tekst: (e) => lager.tekster[e],
  };
}

export type Farge = 'hvit' | 'sort';
export type Utfall = 'riktig' | 'tvilsomt' | 'utenfor' | 'feil';
export type Svar = {
  id: string;
  tid: number;
  apning: string;
  farge: Farge;
  niva: number;
  epd: string;
  /** trekkene fra startstillingen frem til stillingen */
  sti: string[];
  trekk: string;
  utfall: Utfall;
  /**
   * Brukeren valgte å gå videre med dette teoritrekket i stedet for sitt eget. Trekket er det
   * brukeren nå vil spille, og stillingen repeteres som om den var ny.
   */
  byttet?: boolean;
};

/** Minste andel av mesterpartiene for at et trekk er teori. */
export const TEORI_ANDEL = 0.05;
/** Færre mesterpartier enn dette i en stilling, og det finnes ingen teori der. */
export const MIN_MESTERPARTIER = 20;
/** Et trekk er dårlig når det taper minst så mange centibønder mot det beste. */
export const DARLIG_TAP = 100;
/** Minste andel et mottrekk må ha på hvert opplåsingstrinn. */
export const OPPLASING = [0.2, 0.1, 0.05, 0.02];
const MIN_PARTIER_PA_NIVA = 50;
const DAG = 24 * 60 * 60 * 1000;
/** Dager til neste repetisjon, per trinn. Trinn 0 er «om ti minutter». */
export const INTERVALLER = [10 / (24 * 60), 1, 3, 7, 16, 35, 80];
export const MESTRET_TRINN = 2;

export const epd = (pos: Chess) => makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ');
export const rensSan = (san: string) => san.replace(/[+#?!]/g, '');
export const erGodkjent = (u: Utfall) => u !== 'feil';

const NORSK: Record<string, string> = { N: 'S', B: 'L', R: 'T', Q: 'D' };
export const norskSan = (san: string) => san.replace(/[NBRQ]/g, (b) => NORSK[b]);

export function spill(trekk: string[], fra: Chess = Chess.default()): Chess {
  const pos = fra.clone();
  for (const san of trekk) {
    const t = parseSan(pos, san);
    if (!t) throw new Error(`Ulovlig trekk: ${san}`);
    pos.play(t);
  }
  return pos;
}

export type Andel = { trekk: Trekkdata; andel: number };

/** Trekkene i en stilling med andel på valgt nivå. Har nivået for få partier, brukes alle nivåer. */
export function andeler(stilling: Stillingsdata, niva: number): Andel[] {
  const brukNiva = (stilling.t[niva] ?? 0) >= MIN_PARTIER_PA_NIVA;
  const antall = (t: Trekkdata) => (brukNiva ? t.n[niva] : t.n.reduce((a, b) => a + b, 0));
  const sum = stilling.m.reduce((s, t) => s + antall(t), 0);
  return stilling.m
    .map((trekk) => ({ trekk, andel: sum ? antall(trekk) / sum : 0 }))
    .sort((a, b) => b.andel - a.andel);
}

/**
 * Teorien i en stilling: trekkene med andel av mesterpartiene, vanligste først. Teori er de med
 * minst TEORI_ANDEL. Har mestere for sjelden vært i stillingen, finnes ingen teori (null).
 */
export function teori(stilling: Stillingsdata | undefined): Andel[] | null {
  const sum = stilling?.k ?? 0;
  if (!stilling || sum < MIN_MESTERPARTIER) return null;
  return stilling.m
    .map((trekk) => ({ trekk, andel: (trekk.k ?? 0) / sum }))
    .filter((a) => a.andel > 0)
    .sort((a, b) => b.andel - a.andel);
}

/**
 * Vurderer brukerens trekk mot teorien, uavhengig av nivå. `tap` er hvor mye trekket taper mot det
 * beste ifølge Stockfish, eller null når Stockfish ikke kunne vurdere det. Da godkjennes teori som
 * riktig, og andre trekk får ingen vurdering (null) og lagres ikke.
 */
export function vurderTrekk(stilling: Stillingsdata | undefined, san: string, tap: number | null): Utfall | null {
  const iTeori = teori(stilling)?.find((a) => a.trekk.s === san);
  if (iTeori && iTeori.andel >= TEORI_ANDEL) return tap !== null && tap >= DARLIG_TAP ? 'tvilsomt' : 'riktig';
  if (tap === null) return null;
  return tap >= DARLIG_TAP ? 'feil' : 'utenfor';
}

/** Et trekk Stockfish har vurdert, med tap mot det beste. */
export type Motortrekk = { s: string; tap: number };

/** Et annet teoritrekk er klart bedre når Stockfish mener det taper minst så mange centibønder mindre. */
export const BEDRE_TAP = 40;

/**
 * Teoritrekkene Stockfish mener er klart bedre enn brukerens trekk i stillingen, beste først. Hvor
 * ofte et trekk spilles teller ikke: flere teoritrekk er ofte like gode, og det mest spilte er ikke
 * bedre av den grunn. `tap` er brukerens tap mot det beste trekket. Et teoritrekk Stockfish ikke har
 * vurdert, foreslås ikke.
 */
export function bedreTeori(
  stilling: Stillingsdata | undefined,
  san: string,
  tap: number | null,
  motor: Motortrekk[] | null,
): string[] {
  if (tap === null || !motor) return [];
  const t = teori(stilling)?.filter((a) => a.andel >= TEORI_ANDEL) ?? [];
  return t
    .flatMap((a) => {
      const annet = motor.find((m) => m.s === a.trekk.s)?.tap;
      return a.trekk.s !== san && annet !== undefined && tap - annet >= BEDRE_TAP ? [{ s: a.trekk.s, tap: annet }] : [];
    })
    .sort((a, b) => a.tap - b.tap)
    .map((a) => a.s);
}
/** Et trekk brukeren blir vist: SAN og andel (av mesterpartiene, eller av partiene på nivået). */
export type Forslag = { s: string; andel: number };

/**
 * Trekkene brukeren blir vist etter et svar: teorien, eller når stillingen ikke har teori, de gode
 * trekkene Stockfish fant, de som er vanligst på nivået først.
 */
export function forslag(stilling: Stillingsdata | undefined, niva: number, motor: Motortrekk[] | null): Forslag[] {
  const t = teori(stilling);
  if (t) return t.filter((a) => a.andel >= TEORI_ANDEL).map((a) => ({ s: a.trekk.s, andel: a.andel }));
  const pa = new Map((stilling ? andeler(stilling, niva) : []).map((a) => [a.trekk.s, a.andel]));
  return (motor ?? [])
    .filter((m) => m.tap < DARLIG_TAP)
    .map((m) => ({ s: m.s, andel: pa.get(m.s) ?? 0 }))
    .sort((a, b) => b.andel - a.andel);
}

/**
 * Det motstanderen kan spille, med andel: det som er vanlig på nivået, eller teorien når nivåene har
 * for få partier i stillingen (ADR 0005). Tom når ingen av delene finnes, og da slutter linjen.
 */
export function motstanderensTrekk(stilling: Stillingsdata, niva: number): Andel[] {
  if (stilling.t.reduce((a, b) => a + b, 0) >= MIN_PARTIER_PA_NIVA) return andeler(stilling, niva);
  const t = teori(stilling)?.filter((a) => a.andel >= TEORI_ANDEL) ?? [];
  const sum = t.reduce((s, a) => s + a.andel, 0);
  return t.map((a) => ({ trekk: a.trekk, andel: a.andel / sum }));
}

/**
 * Mottrekkene systemet kan velge mellom på et opplåsingstrinn. Det vanligste er alltid med, og
 * listen er tom bare når motstanderen verken har statistikk eller teori å følge.
 */
export function mottrekk(stilling: Stillingsdata, niva: number, trinn: number): Andel[] {
  const alle = motstanderensTrekk(stilling, niva);
  const grense = OPPLASING[Math.min(trinn, OPPLASING.length - 1)];
  const apne = alle.filter((a) => a.andel >= grense);
  return apne.length ? apne : alle.slice(0, 1);
}

export function velgMottrekk(kandidater: Andel[], tilfeldig: () => number = Math.random): Trekkdata {
  const sum = kandidater.reduce((s, k) => s + k.andel, 0);
  let x = tilfeldig() * sum;
  for (const k of kandidater) if ((x -= k.andel) < 0) return k.trekk;
  return kandidater[kandidater.length - 1].trekk;
}

/** `godkjent`: det siste trekket brukeren fikk godkjent i stillingen, også om siste svar var feil. */
export type Repetisjon = { trinn: number; forfall: number; siste: Svar; godkjent?: string };

const nokkel = (s: Pick<Svar, 'farge' | 'epd'>) => `${s.farge} ${s.epd}`;

/** Regner ut repetisjonstilstanden for hver stilling ved å spille av alle svar i rekkefølge. */
export function repetisjoner(svar: Svar[]): Map<string, Repetisjon> {
  const kart = new Map<string, Repetisjon>();
  for (const s of [...svar].sort((a, b) => a.tid - b.tid)) {
    const forrige = kart.get(nokkel(s));
    const trinn =
      erGodkjent(s.utfall) && !s.byttet ? Math.min((forrige?.trinn ?? 0) + 1, INTERVALLER.length - 1) : 0;
    const godkjent = erGodkjent(s.utfall) ? s.trekk : forrige?.godkjent;
    kart.set(nokkel(s), { trinn, forfall: s.tid + INTERVALLER[trinn] * DAG, siste: s, godkjent });
  }
  return kart;
}

/** Stillinger i en åpning som skal repeteres nå, eldste forfall først. */
export function forfalte(rep: Map<string, Repetisjon>, apning: string, farge: Farge, na: number): Repetisjon[] {
  return [...rep.values()]
    .filter((r) => r.siste.apning === apning && r.siste.farge === farge && r.forfall <= na)
    .sort((a, b) => a.forfall - b.forfall);
}

export type Fremdrift = { dekning: number; mestring: number; sett: number };

/**
 * Dekning: andelen av stillingene motstandere fører deg inn i som du har svart på, vektet etter
 * hvor ofte de oppstår. Mestring: andelen av de dekkede stillingene som sitter (trinn 2 eller mer),
 * vektet på samme måte. Bare trekkene brukeren selv spiller følges videre, så det man aldri spiller
 * teller ikke med.
 */
export function fremdrift(
  apning: Apning,
  farge: Farge,
  niva: number,
  trinn: number,
  rep: Map<string, Repetisjon>,
): Fremdrift {
  let total = 0;
  let dekket = 0;
  let sett = 0;
  let mestret = 0;
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const besokt = new Set<string>();

  const ga = (pos: Chess, vekt: number) => {
    const e = epd(pos);
    const stilling = apning.stilling(e);
    if (!stilling || !stilling.m.length || besokt.has(e)) return;
    besokt.add(e);

    if (pos.turn === bruker) {
      total += vekt;
      const r = rep.get(nokkel({ farge, epd: e }));
      if (r) {
        dekket += vekt;
        sett++;
        if (r.trinn >= MESTRET_TRINN) mestret += vekt;
      }
      // Videre langs trekket brukeren pleier å velge, ellers teorien, ellers det vanligste på nivået.
      const valgt = r?.godkjent ?? (teori(stilling)?.[0] ?? andeler(stilling, niva)[0]).trekk.s;
      const t = parseSan(pos, valgt);
      if (!t) return;
      const neste = pos.clone();
      neste.play(t);
      ga(neste, vekt);
    } else {
      const kandidater = mottrekk(stilling, niva, trinn);
      const sum = kandidater.reduce((s, k) => s + k.andel, 0);
      for (const k of kandidater) {
        const t = parseSan(pos, k.trekk.s);
        if (!t) continue;
        const neste = pos.clone();
        neste.play(t);
        ga(neste, (vekt * k.andel) / sum);
      }
    }
  };
  ga(spill(apning.start), 1);

  return { dekning: total ? dekket / total : 0, mestring: dekket ? mestret / dekket : 0, sett };
}

export const OPPLASINGSKRAV = 0.8;

/** Et nytt trinn låses opp når både dekning og mestring på trinnet under er minst 80 %. */
export function opplasingstrinn(apning: Apning, farge: Farge, niva: number, rep: Map<string, Repetisjon>): number {
  let trinn = 0;
  while (trinn < OPPLASING.length - 1) {
    const f = fremdrift(apning, farge, niva, trinn, rep);
    if (f.dekning < OPPLASINGSKRAV || f.mestring < OPPLASINGSKRAV) break;
    trinn++;
  }
  return trinn;
}

const dato = (tid: number) => {
  const d = new Date(tid);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** Antall dager på rad med trening, til og med i dag (eller i går, hvis dagens økt ikke er tatt ennå). */
export function rekke(svar: Svar[], na: number): number {
  const dager = new Set(svar.map((s) => dato(s.tid)));
  let dag = new Date(na);
  if (!dager.has(dato(dag.getTime()))) dag = new Date(dag.getFullYear(), dag.getMonth(), dag.getDate() - 1);
  let antall = 0;
  while (dager.has(dato(dag.getTime()))) {
    antall++;
    dag = new Date(dag.getFullYear(), dag.getMonth(), dag.getDate() - 1);
  }
  return antall;
}

/** Åpningene slått opp etter stillingene trekkene deres går gjennom, også startstillingen. */
export type Apningsregister = {
  /** åpningen som har stillingen som startstilling */
  start: (epd: string) => Apningsinfo | undefined;
  /** åpningene som går gjennom stillingen, i samme rekkefølge som listen */
  gjennom: (epd: string) => Apningsinfo[];
};

export function lagApningsregister(apninger: Apningsinfo[]): Apningsregister {
  const start = new Map<string, Apningsinfo>();
  const gjennom = new Map<string, Apningsinfo[]>();
  for (const a of apninger) {
    if (!start.has(a.startEpd)) start.set(a.startEpd, a);
    let pos = Chess.default();
    try {
      for (const san of a.start) {
        pos = spill([san], pos);
        const e = epd(pos);
        const liste = gjennom.get(e) ?? [];
        if (liste[liste.length - 1] !== a) liste.push(a);
        gjennom.set(e, liste);
      }
    } catch {
      // En åpning med ulovlige trekk i listen hoppes over.
    }
  }
  return { start: (e) => start.get(e), gjennom: (e) => gjennom.get(e) ?? [] };
}

/**
 * En utgangsstilling brukeren har satt opp: åpningen den hører til, og trekkene fra åpningens
 * startstilling dit (`fra`).
 */
export type Plassering = { apning: Apningsinfo; fra: string[] };

/**
 * Finner den dypeste åpningen hvis startstilling ligger på veien gjennom trekkene. Trekkene kan ha
 * kommet dit i en annen rekkefølge enn åpningen; det er stillingen som teller. Null når ingen
 * åpning starter på veien, eller trekkene ikke er lovlige.
 */
export function plasser(trekk: string[], register: Apningsregister): Plassering | null {
  let pos = Chess.default();
  let funnet: Plassering | null = null;
  for (let i = 0; i < trekk.length; i++) {
    try {
      pos = spill([trekk[i]], pos);
    } catch {
      return null;
    }
    const apning = register.start(epd(pos));
    if (apning) funnet = { apning, fra: trekk.slice(i + 1) };
  }
  return funnet;
}

/** Alle navnene i Lichess sin åpningsliste, slått opp etter stillingen de ender i: epd -> [ECO, navn]. */
export type Navneliste = Record<string, [string, string]>;
export type Apningsnavn = { eco: string; navn: string };

/** Navnet på akkurat denne stillingen, hvis listen har et. */
export function navnI(e: string, liste: Navneliste): Apningsnavn | null {
  const funnet = liste[e];
  return funnet ? { eco: funnet[0], navn: funnet[1] } : null;
}

/**
 * Åpningsnavnet etter trekkene: navnet på den siste stillingen på veien som har et, slik Lichess gjør
 * det. Stillingen teller, ikke trekkfølgen, så en ombytting får samme navn. Ulovlige trekk stopper
 * letingen der de står.
 */
export function apningsnavn(trekk: string[], liste: Navneliste): Apningsnavn | null {
  let pos = Chess.default();
  let funnet: Apningsnavn | null = null;
  for (const san of trekk) {
    try {
      pos = spill([san], pos);
    } catch {
      break;
    }
    funnet = navnI(epd(pos), liste) ?? funnet;
  }
  return funnet;
}

/**
 * Navnet kortet ned til det som er nytt i forhold til navnet før: «Sicilian Defense: Najdorf
 * Variation, English Attack» etter «Sicilian Defense: Najdorf Variation» blir «English Attack».
 * Null når navnet er det samme. Et navn fra en annen åpningsfamilie står i sin helhet.
 */
export function nyttNavn(navn: string, for_: string | null): string | null {
  if (navn === for_) return null;
  if (!for_) return navn;
  if (navn.startsWith(`${for_}, `)) return navn.slice(for_.length + 2);
  const familie = for_.split(':')[0];
  return navn.startsWith(`${familie}: `) ? navn.slice(familie.length + 2) : navn;
}
