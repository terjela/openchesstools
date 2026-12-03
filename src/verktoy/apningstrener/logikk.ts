// Åpningstrenerens regler. Ren logikk uten skjermbilde, lagring eller nett.
// Begrepene er definert i GLOSSARY.md.

import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { makeSan, parseSan } from 'chessops/san';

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
 * Alle stillingene, felles for åpningene (ADR 0006), lest fra binærfilen (ADR 0008, se
 * stillingslager.ts). En stilling pakkes ut først når den slås opp.
 */
export type Stillingslager = {
  antall: number;
  stilling: (epd: string) => Stillingsdata | undefined;
  tekst: (epd: string) => Forklaringstekst | undefined;
};

/** En åpning med stillingene fra lageret. */
export function lagApning(info: Apningsinfo, lager: Stillingslager): Apning {
  return { ...info, stilling: lager.stilling, tekst: lager.tekst };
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
  /**
   * Brukeren fikk hjelp før svaret: «hint» viste hvilken brikke som skal flyttes, «svar» viste
   * trekket. Med hint går stillingen ett trinn ned i repetisjonen i stedet for opp; med vist svar
   * begynner den på nytt, som etter et feil svar.
   */
  hjelp?: Hjelp;
  /** Svaret straffet en tabbe motstanderen nettopp hadde gjort (se «Straff» i GLOSSARY.md). */
  straff?: boolean;
};
export type Hjelp = 'hint' | 'svar';

/** Minste andel av mesterpartiene for at et trekk er teori. */
export const TEORI_ANDEL = 0.05;
/** Færre mesterpartier enn dette i en stilling, og det finnes ingen teori der. */
export const MIN_MESTERPARTIER = 20;
/** Et trekk er dårlig når det taper minst så mange centibønder mot det beste. */
export const DARLIG_TAP = 100;
/**
 * Grensen for mottrekk på hvert opplåsingstrinn. Et trekk med minst denne andelen er alltid med. Et
 * sjeldnere trekk er også med når de vanligere trekkene til sammen dekker mindre enn 1 − grensen av
 * partiene, så lenge det har minst GULV av grensen. Ellers faller et trekk på 19 % helt bort når de
 * to vanligste har 75 %, selv om det spilles i nesten hvert femte parti. Et lavere gulv gir langt
 * flere stillinger å lære før neste trinn, fordi trekkene ofte er jevnt fordelt lenger inn i partiet.
 */
export const OPPLASING = [0.2, 0.1, 0.05, 0.02];
export const GULV = 0.75;
const MIN_PARTIER_PA_NIVA = 50;
export const DAG = 24 * 60 * 60 * 1000;
/**
 * Dager til neste repetisjon, per trinn. Trinn 0 regnes ikke i tid, men i svar: stillingen kommer
 * igjen senere i økta (se ETTER_FEIL), eller i neste økt.
 */
export const INTERVALLER = [0, 1, 3, 7, 16, 35, 80];
export const MESTRET_TRINN = 2;
/** Så mange andre svar i samme åpning og farge før en stilling på trinn 0 kommer igjen i økta. */
export const ETTER_FEIL = 8;
/** Så lang pause mellom svarene at det regnes som en ny økt, og stillinger på trinn 0 er klare. */
export const OKTPAUSE = 60 * 60 * 1000;
/**
 * Tidsrommene krymper for en stilling brukeren har bommet på flere ganger: med denne faktoren for
 * hver bom utover den første, høyst BOM_MAKS ganger, og aldri under én dag.
 */
export const BOM_FAKTOR = 0.5;
export const BOM_MAKS = 2;

export const epd = (pos: Chess) => makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ');
export const rensSan = (san: string) => san.replace(/[+#?!]/g, '');
export const erGodkjent = (u: Utfall) => u !== 'feil';

const NORSK: Record<string, string> = { N: 'S', B: 'L', R: 'T', Q: 'D' };
export const norskSan = (san: string) => san.replace(/[NBRQ]/g, (b) => NORSK[b]);

const ENGELSK: Record<string, string> = { S: 'N', L: 'B', T: 'R', D: 'Q' };
/**
 * Et trekk brukeren har skrevet, med norske brikkebokstaver (S, L, T, D, K) eller engelske. Sjakk-
 * og vurderingstegn, mellomrom og 0-0 for rokade godtas. SAN uten tegn, eller null når trekket ikke
 * kan leses eller ikke er lovlig i stillingen.
 */
export function tolkTrekk(pos: Chess, tekst: string): string | null {
  const renset = rensSan(tekst.replace(/\s+/g, ''))
    .replace(/0/g, 'O')
    .replace(/[SLTD]/g, (b) => ENGELSK[b]);
  if (!renset) return null;
  const trekk = parseSan(pos, renset);
  return trekk ? rensSan(makeSan(pos, trekk)) : null;
}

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

/**
 * Et godkjent trekk som ikke er den beste teorien: «utenfor» er et godt trekk utenfor teorien,
 * «bedre» er teori der Stockfish mener andre teoritrekk er klart bedre, og «tvilsomt» er teori
 * Stockfish mener taper mye. `trekk` er teorien brukeren kan vurdere i stedet: de mest spilte
 * teoritrekkene for «utenfor», ellers de Stockfish mener er bedre. Det er lov å spille trekket,
 * men brukeren skal se at det finnes noe annet.
 */
export type Avvik = { slag: 'utenfor' | 'bedre' | 'tvilsomt'; trekk: string[] };

export function avvik(
  stilling: Stillingsdata | undefined,
  san: string,
  utfall: Utfall | null,
  tap: number | null,
  motor: Motortrekk[] | null,
): Avvik | null {
  if (utfall === 'utenfor') {
    const vanligst = (teori(stilling) ?? [])
      .filter((a) => a.andel >= TEORI_ANDEL)
      .slice(0, 2)
      .map((a) => a.trekk.s);
    return vanligst.length ? { slag: 'utenfor', trekk: vanligst } : null;
  }
  if (utfall === 'tvilsomt') return { slag: 'tvilsomt', trekk: bedreTeori(stilling, san, tap, motor) };
  if (utfall === 'riktig') {
    const bedre = bedreTeori(stilling, san, tap, motor);
    return bedre.length ? { slag: 'bedre', trekk: bedre } : null;
  }
  return null;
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
 * Mottrekkene systemet kan velge mellom på et opplåsingstrinn (se OPPLASING). Det vanligste er
 * alltid med, og listen er tom bare når motstanderen verken har statistikk eller teori å følge.
 */
export function mottrekk(stilling: Stillingsdata, niva: number, trinn: number): Andel[] {
  const alle = motstanderensTrekk(stilling, niva);
  const grense = OPPLASING[Math.min(trinn, OPPLASING.length - 1)];
  let dekket = 0;
  const apne = alle.filter((a) => {
    const med = a.andel >= grense || (dekket < 1 - grense - 1e-9 && a.andel >= grense * GULV);
    dekket += a.andel;
    return med;
  });
  return apne.length ? apne : alle.slice(0, 1);
}

export function velgMottrekk(kandidater: Andel[], tilfeldig: () => number = Math.random): Trekkdata {
  const sum = kandidater.reduce((s, k) => s + k.andel, 0);
  let x = tilfeldig() * sum;
  for (const k of kandidater) if ((x -= k.andel) < 0) return k.trekk;
  return kandidater[kandidater.length - 1].trekk;
}

/**
 * `godkjent`: det siste trekket brukeren fikk godkjent i stillingen, også om siste svar var feil.
 * `paRad`: hvor mange av de siste svarene i stillingen som var godkjent uten hjelp, på rad. Her
 * teller også svar før stillingen har forfalt, så det sier om brukeren har klart den i det siste,
 * ikke om den sitter over tid. `bom`: hvor mange ganger stillingen er svart feil eller har fått vist
 * svaret.
 */
export type Repetisjon = { trinn: number; forfall: number; siste: Svar; godkjent?: string; paRad: number; bom: number };

/** Nøkkelen en stilling har i repetisjonene. */
export const nokkel = (s: Pick<Svar, 'farge' | 'epd'>) => `${s.farge} ${s.epd}`;

/**
 * Trinnet etter et svar: godkjent uten hjelp går ett trinn opp, godkjent med hint ett trinn ned.
 * Feil, vist svar og bytte til teorien begynner på nytt.
 */
function nyttTrinn(s: Svar, forrige: number): number {
  if (!erGodkjent(s.utfall) || s.byttet || s.hjelp === 'svar') return 0;
  if (s.hjelp === 'hint') return Math.max(forrige - 1, 0);
  return Math.min(forrige + 1, INTERVALLER.length - 1);
}

/** Tidsrommet etter et svar på et trinn over 0, kortere for en stilling brukeren har bommet på flere ganger. */
function intervall(trinn: number, bom: number): number {
  const faktor = BOM_FAKTOR ** Math.min(Math.max(bom - 1, 0), BOM_MAKS);
  return Math.max(INTERVALLER[1], INTERVALLER[trinn] * faktor) * DAG;
}

/**
 * Regner ut repetisjonstilstanden for hver stilling ved å spille av alle svar i rekkefølge.
 *
 * En stilling på trinn 0 (ny feil, vist svar, bytte til teorien) kommer igjen når brukeren har gitt
 * ETTER_FEIL andre svar i samme åpning og farge, eller i neste økt: etter OKTPAUSE, eller når svaret
 * ble gitt før `oktStart`. Uten `oktStart` er alle stillinger på trinn 0 klare, som når man ser på
 * åpningene utenfor en økt.
 */
export function repetisjoner(svar: Svar[], oktStart = Infinity): Map<string, Repetisjon> {
  const kart = new Map<string, Repetisjon>();
  // Svar så langt i hver åpning og farge, og for hver stilling på trinn 0: når den havnet der, og
  // hvor mange svar det da var i åpningen.
  const antall = new Map<string, number>();
  const feil = new Map<string, { tid: number; antall: number }>();
  const gruppe = (s: Pick<Svar, 'farge' | 'apning'>) => `${s.farge} ${s.apning}`;
  /** Om en stilling på trinn 0 er klar igjen ved tiden `na`: nok svar siden, eller en ny økt. */
  const klarIgjen = (r: Repetisjon, na: number) => {
    const f = feil.get(nokkel(r.siste))!;
    return (
      (antall.get(gruppe(r.siste)) ?? 0) - f.antall >= ETTER_FEIL ||
      na - f.tid >= OKTPAUSE ||
      (f.tid < oktStart && na >= oktStart)
    );
  };

  for (const s of [...svar].sort((a, b) => a.tid - b.tid)) {
    const k = nokkel(s);
    const forrige = kart.get(k);
    const godkjent = erGodkjent(s.utfall) ? s.trekk : forrige?.godkjent;
    const trinn = nyttTrinn(s, forrige?.trinn ?? 0);
    const paRad = erGodkjent(s.utfall) && !s.hjelp && !s.byttet ? (forrige?.paRad ?? 0) + 1 : 0;
    const bom = (forrige?.bom ?? 0) + (!erGodkjent(s.utfall) || s.hjelp === 'svar' ? 1 : 0);
    // Et godkjent svar før stillingen har forfalt sier ikke at den sitter over tid: trinn og forfall
    // står. Ellers ville samme stilling to ganger på rad i én økt telle som mestret.
    const forTidlig = forrige && (forrige.trinn === 0 ? !klarIgjen(forrige, s.tid) : s.tid < forrige.forfall);
    if (forrige && forTidlig && trinn > forrige.trinn) {
      kart.set(k, { ...forrige, siste: s, godkjent, paRad });
    } else {
      kart.set(k, { trinn, forfall: trinn ? s.tid + intervall(trinn, bom) : s.tid, siste: s, godkjent, paRad, bom });
      if (!trinn) feil.set(k, { tid: s.tid, antall: (antall.get(gruppe(s)) ?? 0) + 1 });
    }
    antall.set(gruppe(s), (antall.get(gruppe(s)) ?? 0) + 1);
  }

  // Stillingene på trinn 0 forfaller med en gang de er klare igjen, ellers når pausen er over.
  for (const r of kart.values()) {
    if (r.trinn) continue;
    const f = feil.get(nokkel(r.siste))!;
    const klar = (antall.get(gruppe(r.siste)) ?? 0) - f.antall >= ETTER_FEIL || f.tid < oktStart;
    r.forfall = klar ? f.tid : f.tid + OKTPAUSE;
  }
  return kart;
}

/** Stillinger i en åpning som skal repeteres nå, eldste forfall først. */
export function forfalte(rep: Map<string, Repetisjon>, apning: string, farge: Farge, na: number): Repetisjon[] {
  return [...rep.values()]
    .filter((r) => r.siste.apning === apning && r.siste.farge === farge && r.forfall <= na)
    .sort((a, b) => a.forfall - b.forfall);
}

/**
 * Repetisjonene i en åpning med én farge: hvor mange stillinger som er klare nå, og når den neste
 * av de andre forfaller (null når det ikke er noen). Alle stillinger brukeren har svart på
 * repeteres, ikke bare feilene; en feil kommer tilbake senere i økta (se `repetisjoner`).
 */
export function repetisjonsstatus(
  rep: Map<string, Repetisjon>,
  apning: string,
  farge: Farge,
  na: number,
): { klare: number; neste: number | null } {
  let klare = 0;
  let neste: number | null = null;
  for (const r of rep.values()) {
    if (r.siste.apning !== apning || r.siste.farge !== farge) continue;
    if (r.forfall <= na) klare++;
    else if (neste === null || r.forfall < neste) neste = r.forfall;
  }
  return { klare, neste };
}

/**
 * Åpninger å anbefale en som ikke har trent før: de mest spilte åpningsfamiliene, med familiens
 * egen åpning. Åpninger som bare er et knutepunkt videre til andre familier (som King's Pawn Game
 * etter 1. e4 e5), og åpninger på ett trekk, tas ikke med. Fargen er den som gjør det siste trekket
 * i åpningen, altså den som velger den. Annenhver farge, så begge er med.
 */
export function anbefalinger(apninger: Apningsinfo[], antall: number): { apning: Apningsinfo; farge: Farge }[] {
  const familie = (a: Apningsinfo) => navneledd(a.navn)[0];
  const forlenger = (a: Apningsinfo, b: Apningsinfo) =>
    b.start.length > a.start.length && a.start.every((s, i) => b.start[i] === s);
  // Et knutepunkt: en åpning i en annen familie går videre herfra og har en god del av partiene.
  const knutepunkt = (a: Apningsinfo) =>
    apninger.some((b) => familie(b) !== familie(a) && forlenger(a, b) && b.partier > a.partier / 4);
  const sett = new Set<string>();
  const per: Record<Farge, Apningsinfo[]> = { hvit: [], sort: [] };
  for (const a of [...apninger].sort((x, y) => y.partier - x.partier)) {
    if (a.navn !== familie(a) || a.start.length < 2 || sett.has(familie(a)) || knutepunkt(a)) continue;
    sett.add(familie(a));
    per[a.start.length % 2 ? 'hvit' : 'sort'].push(a);
  }
  const ut: { apning: Apningsinfo; farge: Farge }[] = [];
  for (let i = 0; ut.length < antall && i < Math.max(per.hvit.length, per.sort.length); i++) {
    // Den mest spilte av de to først.
    const par = (['hvit', 'sort'] as const)
      .flatMap((f) => (per[f][i] ? [{ apning: per[f][i], farge: f }] : []))
      .sort((x, y) => y.apning.partier - x.apning.partier);
    ut.push(...par.slice(0, antall - ut.length));
  }
  return ut;
}

/**
 * Fremgangen siden `grense`: hvor mange stillinger brukeren har svart på for første gang (`nye`), og hvor
 * mange flere som sitter nå enn da (`sitter`, aldri under null).
 */
export function fremgangSiden(svar: Svar[], grense: number): { nye: number; sitter: number } {
  const for_ = repetisjoner(svar.filter((s) => s.tid < grense));
  const na = repetisjoner(svar);
  let nye = 0;
  let sitter = 0;
  for (const [k, r] of na) {
    if (!for_.has(k)) nye++;
    if (r.trinn >= MESTRET_TRINN) sitter++;
  }
  for (const r of for_.values()) if (r.trinn >= MESTRET_TRINN) sitter--;
  return { nye, sitter: Math.max(0, sitter) };
}

/**
 * Et forslag om å bygge videre fra en åpning brukeren har tatt minst ett steg i (`fra`): en variant i
 * samme familie som går videre fra den, eller den samme åpningen med den andre fargen.
 */
export type Videre = { apning: Apningsinfo; farge: Farge; grunn: 'variant' | 'farge'; fra: Apningsinfo };

/**
 * Forslag om hva brukeren kan bygge videre med, høyst `antall`, fra åpningene i `fra` (de med minst ett
 * steg, sist brukt først). For hver av dem først den mest spilte varianten i samme familie som går videre
 * fra den, har et annet navn, og følger trekkene brukeren selv har fått godkjent, så den bygger på det
 * brukeren kan.
 * Deretter den samme åpningen med den andre fargen. Ingenting brukeren alt trener, foreslås, og høyst ett
 * forslag per åpningsfamilie.
 */
export function byggVidere(
  apninger: Apningsinfo[],
  svar: Svar[],
  fra: { apning: string; farge: Farge }[],
  antall: number,
): Videre[] {
  const trent = new Set(svar.map((s) => `${s.apning}/${s.farge}`));
  const etterId = new Map(apninger.map((a) => [a.id, a]));
  const rep = repetisjoner(svar);
  const familie = (a: Apningsinfo) => navneledd(a.navn)[0];
  // Følger varianten trekkene brukeren har fått godkjent, der brukeren er i trekket etter `a`?
  const folger = (a: Apningsinfo, b: Apningsinfo, farge: Farge) => {
    const bruker = farge === 'hvit' ? 'white' : 'black';
    for (let i = a.start.length; i < b.start.length; i++) {
      const pos = spill(b.start.slice(0, i));
      if (pos.turn !== bruker) continue;
      const godkjent = rep.get(nokkel({ farge, epd: epd(pos) }))?.godkjent;
      if (godkjent && rensSan(godkjent) !== rensSan(b.start[i])) return false;
    }
    return true;
  };
  const ut: Videre[] = [];
  const familier = new Set<string>();
  const legg = (v: Videre) => {
    const f = familie(v.apning);
    if (ut.length >= antall || familier.has(f) || trent.has(`${v.apning.id}/${v.farge}`)) return;
    familier.add(f);
    ut.push(v);
  };
  for (const { apning, farge } of fra) {
    const a = etterId.get(apning);
    if (!a) continue;
    const variant = apninger
      .filter(
        (b) =>
          b.start.length > a.start.length &&
          familie(b) === familie(a) &&
          b.navn !== a.navn &&
          a.start.every((s, i) => b.start[i] === s) &&
          !trent.has(`${b.id}/${farge}`) &&
          folger(a, b, farge),
      )
      .sort((x, y) => y.partier - x.partier)[0];
    if (variant) legg({ apning: variant, farge, grunn: 'variant', fra: a });
  }
  for (const { apning, farge } of fra) {
    const a = etterId.get(apning);
    if (a) legg({ apning: a, farge: farge === 'hvit' ? 'sort' : 'hvit', grunn: 'farge', fra: a });
  }
  return ut;
}

/** `avkortet`: det finnes stillinger der brukeren er i trekket, dypere enn dybden. */
export type Fremdrift = { dekning: number; mestring: number; sett: number; avkortet: boolean };

/**
 * Dekning: andelen av stillingene motstandere fører deg inn i som du har svart på, vektet etter
 * hvor ofte de oppstår. Mestring: andelen av de dekkede stillingene som sitter (trinn 2 eller mer),
 * vektet på samme måte. Bare trekkene brukeren selv spiller følges videre, så det man aldri spiller
 * teller ikke med. Stillinger der brukeren alt har gjort `dybde` trekk, teller ikke.
 */
export function fremdrift(
  apning: Apning,
  farge: Farge,
  niva: number,
  trinn: number,
  rep: Map<string, Repetisjon>,
  dybde = Infinity,
): Fremdrift {
  let total = 0;
  let dekket = 0;
  let sett = 0;
  let mestret = 0;
  let avkortet = false;
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const besokt = new Set<string>();

  // `gjort`: hvor mange trekk brukeren har gjort fra utgangsstillingen.
  const ga = (pos: Chess, vekt: number, gjort: number) => {
    const e = epd(pos);
    const stilling = apning.stilling(e);
    if (!stilling || !stilling.m.length || besokt.has(e)) return;
    if (pos.turn === bruker && gjort >= dybde) {
      avkortet = true;
      return;
    }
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
      ga(neste, vekt, gjort + 1);
    } else {
      const kandidater = mottrekk(stilling, niva, trinn);
      const sum = kandidater.reduce((s, k) => s + k.andel, 0);
      for (const k of kandidater) {
        const t = parseSan(pos, k.trekk.s);
        if (!t) continue;
        const neste = pos.clone();
        neste.play(t);
        ga(neste, (vekt * k.andel) / sum, gjort);
      }
    }
  };
  ga(spill(apning.start), 1, 0);

  return { dekning: total ? dekket / total : 0, mestring: dekket ? mestret / dekket : 0, sett, avkortet };
}

/**
 * Én stilling i linjekartet: en stilling der brukeren er i trekket. `sti`: trekkene dit fra
 * utgangsstillingen. `ring`: hvor mange trekk brukeren har gjort før den. `fra` og `til`: hvor stor del
 * av sirkelen den har, etter hvor ofte motstanderne fører brukeren dit, som i dekningen. `utenfor`: den
 * ligger bak dybden, der linjene går når neste steg er nådd.
 */
export type Kartbit = {
  epd: string;
  sti: string[];
  ring: number;
  fra: number;
  til: number;
  status: 'usett' | 'sett' | 'sitter';
  utenfor: boolean;
};

/**
 * Linjekartet: stillingene som teller i dekningen og mestringen, i samme utvalg og med samme vekt som i
 * `fremdrift`, og stillingene videre der linjene går når dybden øker neste gang. Høyst `maks` stillinger.
 */
export function linjekart(
  apning: Apning,
  farge: Farge,
  niva: number,
  trinn: number,
  rep: Map<string, Repetisjon>,
  dybde = Infinity,
  maks = 1500,
): Kartbit[] {
  const ut: Kartbit[] = [];
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const besokt = new Set<string>();
  const grense = dybde + DYBDE_STEG;
  const ga = (pos: Chess, sti: string[], fra: number, til: number, gjort: number) => {
    if (ut.length >= maks) return;
    const e = epd(pos);
    const stilling = apning.stilling(e);
    if (!stilling || !stilling.m.length || besokt.has(e)) return;
    if (pos.turn === bruker && gjort >= grense) return;
    besokt.add(e);
    if (pos.turn === bruker) {
      const r = rep.get(nokkel({ farge, epd: e }));
      const status = !r ? 'usett' : r.trinn >= MESTRET_TRINN ? 'sitter' : 'sett';
      ut.push({ epd: e, sti, ring: gjort, fra, til, status, utenfor: gjort >= dybde });
      const valgt = r?.godkjent ?? (teori(stilling)?.[0] ?? andeler(stilling, niva)[0]).trekk.s;
      const t = parseSan(pos, valgt);
      if (!t) return;
      const neste = pos.clone();
      neste.play(t);
      ga(neste, [...sti, valgt], fra, til, gjort + 1);
    } else {
      const kandidater = mottrekk(stilling, niva, trinn);
      const sum = kandidater.reduce((s, k) => s + k.andel, 0);
      let a = fra;
      for (const k of kandidater) {
        const b = a + ((til - fra) * k.andel) / sum;
        const t = parseSan(pos, k.trekk.s);
        if (t) {
          const neste = pos.clone();
          neste.play(t);
          ga(neste, [...sti, k.trekk.s], a, b, gjort);
        }
        a = b;
      }
    }
  };
  ga(spill(apning.start), [], 0, 1, 0);
  return ut;
}

export const OPPLASINGSKRAV = 0.8;
/** Dybden linjene begynner med, og hvor mye den øker hver gang, i brukerens egne trekk. */
export const START_DYBDE = 4;
export const DYBDE_STEG = 2;

/** Hvor langt brukeren har kommet i en åpning: opplåsingstrinn, og dybde (Infinity: hele linjen). */
export type Opplasing = { trinn: number; dybde: number };

/**
 * Opplåsingstrinn og dybde. Når både dekning og mestring er minst 80 %, går linjene dypere; når de
 * alt går så dypt dataene rekker, låses neste trinn med sjeldnere mottrekk opp. Hovedlinjene læres
 * altså dypt før de sjeldne sidelinjene kommer, og de første trekkene sitter før det går dypere.
 */
export function opplasing(apning: Apning, farge: Farge, niva: number, rep: Map<string, Repetisjon>): Opplasing {
  const m = milepaeler(apning, farge, niva, rep);
  return { trinn: m.trinn, dybde: m.hele ? Infinity : START_DYBDE + m.dybdesteg * DYBDE_STEG };
}

/**
 * Milepælene brukeren har passert i en åpning med én farge. Hver av dem krevde at dekning og
 * mestring var minst 80 %: `dybdesteg` ganger har dybden økt, `trinn` ganger er sjeldnere mottrekk
 * låst opp, og `ferdig` er alt som finnes låst opp og mestret. `hele`: linjene går så dypt dataene
 * rekker (det kan de også gjøre fra første stund, i en åpning med lite data). `kartlagt`: dekningen
 * har nådd kravet med startdybden og de vanligste mottrekkene, det første steget, som ikke krever
 * mestring og altså kan nås samme dag. `dekning` og `mestring`: slik de står med den dybden og det
 * trinnet brukeren er på nå, altså det neste steg krever.
 */
export type Milepaeler = {
  dybdesteg: number;
  trinn: number;
  hele: boolean;
  ferdig: boolean;
  kartlagt: boolean;
  dekning: number;
  mestring: number;
};

export function milepaeler(apning: Apning, farge: Farge, niva: number, rep: Map<string, Repetisjon>): Milepaeler {
  let trinn = 0;
  let dybdesteg = 0;
  let f: Fremdrift;
  let ferdig = false;
  let kartlagt: boolean | null = null;
  for (;;) {
    f = fremdrift(apning, farge, niva, trinn, rep, START_DYBDE + dybdesteg * DYBDE_STEG);
    kartlagt ??= f.dekning >= OPPLASINGSKRAV;
    if (f.dekning < OPPLASINGSKRAV || f.mestring < OPPLASINGSKRAV) break;
    if (f.avkortet) dybdesteg++;
    else if (trinn < OPPLASING.length - 1) trinn++;
    else {
      ferdig = true;
      break;
    }
  }
  return { dybdesteg, trinn, hele: !f.avkortet, ferdig, kartlagt, dekning: f.dekning, mestring: f.mestring };
}

/**
 * Neste steg på stigen i en åpning med én farge (se «Stige» i GLOSSARY.md), og hvor langt brukeren er
 * kommet mot det. `andel` er snittet av dekning og mestring, hver regnet opp til kravet, så begge
 * teller og ingen av dem kan veie opp for den andre; før brukeren har kartlagt åpningen, teller bare
 * dekningen. `mangler`: det som holder igjen; dekningen først, for den kan brukeren gjøre noe med i dag.
 * `dybde`: dybden steget gir, når det er et dybdesteg. Null når alt er låst opp og mestret.
 */
export type NesteSteg = { steg: string; andel: number; mangler: 'dekning' | 'mestring'; dybde: number };

export function nesteSteg(m: Milepaeler): NesteSteg | null {
  if (m.ferdig) return null;
  if (!m.kartlagt)
    return { steg: 'k', andel: Math.min(m.dekning, OPPLASINGSKRAV) / OPPLASINGSKRAV, mangler: 'dekning', dybde: START_DYBDE };
  const steg = !m.hele ? `d${m.dybdesteg + 1}` : m.trinn < OPPLASING.length - 1 ? `t${m.trinn + 1}` : 'ferdig';
  const andel = (Math.min(m.dekning, OPPLASINGSKRAV) + Math.min(m.mestring, OPPLASINGSKRAV)) / (2 * OPPLASINGSKRAV);
  return {
    steg,
    andel,
    mangler: m.dekning < OPPLASINGSKRAV ? 'dekning' : 'mestring',
    dybde: START_DYBDE + (m.dybdesteg + 1) * DYBDE_STEG,
  };
}

/** Så nær neste steg står det fremhevet, og raden står først i kortet. */
export const NESTEN = 0.9;
export const erNesten = (neste: NesteSteg | null) => neste !== null && neste.andel >= NESTEN;

/** Hvor mange trekk brukeren har gjort på stien etter de første `fra` trekkene. */
export function egneTrekk(start: string[], sti: string[], fra: number, farge: Farge): number {
  const hvitForst = start.length % 2 === 0;
  let n = 0;
  for (let i = fra; i < sti.length; i++) if (((i % 2 === 0) === hvitForst) === (farge === 'hvit')) n++;
  return n;
}

/** Så mange ganger på rad uten hjelp må hver stilling på en linje være klart før linjen går dypere. */
export const LINJE_KLART = 3;

const klart = (r: Repetisjon | undefined) => (r?.paRad ?? 0) >= LINJE_KLART;

/**
 * Hvor mange av sine egne trekk brukeren spiller på denne linjen, og om brukeren har klart alle
 * stillingene sine på den så langt LINJE_KLART ganger på rad (`klart`). Linjen går minst `dybde`
 * trekk. Har brukeren klart alle stillingene dit, går den DYBDE_STEG trekk til, og slik videre. En
 * linje brukeren kan, går altså dypere med en gang, uten å vente på at hele åpningen sitter.
 *
 * `start`: åpningens trekk. `sti`: trekkene etter dem. `fra`: trekkene i `sti` før utgangsstillingen.
 */
export function linjedybde(
  start: string[],
  sti: string[],
  fra: number,
  farge: Farge,
  rep: Map<string, Repetisjon>,
  dybde: number,
): { dybde: number; klart: boolean } {
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const pos = spill(start);
  let egne = 0;
  let grense = dybde;
  let alle = true;
  for (let i = 0; i < sti.length; i++) {
    if (i >= fra && pos.turn === bruker) {
      alle &&= klart(rep.get(nokkel({ farge, epd: epd(pos) })));
      egne++;
      if (egne === grense && alle) grense += DYBDE_STEG;
    }
    const t = parseSan(pos, sti[i]);
    if (!t) break;
    pos.play(t);
  }
  return { dybde: grense, klart: alle };
}

/**
 * Mottrekkene vektet etter hvor mye det er igjen å øve på bak hvert av dem. Uten dette trekkes
 * mottrekket bare etter hvor vanlig det er, og den vanligste linjen kommer igjen og igjen mens de
 * mindre vanlige lar vente på seg. Bak hvert mottrekk telles de nye og forfalte stillingene brukeren
 * føres inn i, vektet etter hvor ofte de oppstår. En stilling som ikke har forfalt, teller ikke: et
 * svar der flytter den ikke i repetisjonen. Er det ingenting igjen å øve på bak noen av dem, går det
 * dit brukeren har vært for lengst siden, så linjene går på omgang i stedet for at den vanligste
 * kommer igjen.
 *
 * `sti`: trekkene fra åpningens startstilling til stillingen motstanderen er i trekket i.
 * `gjort`: brukerens egne trekk så langt på linjen. `dybde` og `klartHit`: fra `linjedybde`, så
 * stillingene bak dybden teller der linjen vil gå dypere.
 */
export function mottrekkEtterBehov(
  apning: Apning,
  farge: Farge,
  niva: number,
  trinn: number,
  rep: Map<string, Repetisjon>,
  sti: string[],
  gjort: number,
  dybde: number,
  na: number,
  klartHit = false,
): Andel[] {
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const herfra = spill(sti, spill(apning.start));
  const stilling = apning.stilling(epd(herfra));
  const kandidater = stilling ? mottrekk(stilling, niva, trinn) : [];
  if (kandidater.length < 2) return kandidater;

  /** `behov`: det som er igjen å øve på. `sist`: sist brukeren svarte i en av stillingene. */
  type Bak = { behov: number; sist: number };
  const INGEN: Bak = { behov: 0, sist: -Infinity };
  const bak = (san: string): Bak => {
    const besokt = new Set<string>();
    const ga = (pos: Chess, vekt: number, egne: number, grense: number, alle: boolean): Bak => {
      const e = epd(pos);
      const s = apning.stilling(e);
      if (!s || !s.m.length || besokt.has(e)) return INGEN;
      if (pos.turn === bruker && egne >= grense) {
        if (!alle) return INGEN;
        grense += DYBDE_STEG;
      }
      besokt.add(e);
      if (pos.turn === bruker) {
        const r = rep.get(nokkel({ farge, epd: e }));
        const her = { behov: !r || r.forfall <= na ? vekt : 0, sist: r?.siste.tid ?? -Infinity };
        const valgt = r?.godkjent ?? (teori(s)?.[0] ?? andeler(s, niva)[0]).trekk.s;
        const t = parseSan(pos, valgt);
        if (!t) return her;
        const neste = pos.clone();
        neste.play(t);
        const videre = ga(neste, vekt, egne + 1, grense, alle && klart(r));
        return { behov: her.behov + videre.behov, sist: Math.max(her.sist, videre.sist) };
      }
      const videre = mottrekk(s, niva, trinn);
      const sum = videre.reduce((a, k) => a + k.andel, 0);
      const ut = { ...INGEN };
      for (const k of videre) {
        const t = parseSan(pos, k.trekk.s);
        if (!t) continue;
        const neste = pos.clone();
        neste.play(t);
        const b = ga(neste, (vekt * k.andel) / sum, egne, grense, alle);
        ut.behov += b.behov;
        ut.sist = Math.max(ut.sist, b.sist);
      }
      return ut;
    };
    const t = parseSan(herfra, san);
    if (!t) return INGEN;
    const neste = herfra.clone();
    neste.play(t);
    return ga(neste, 1, gjort, dybde, klartHit);
  };

  const bakHver = kandidater.map((k) => bak(k.trekk.s));
  const vektet = kandidater.map((k, i) => ({ trekk: k.trekk, andel: k.andel * bakHver[i].behov }));
  if (vektet.some((k) => k.andel > 0)) return vektet.filter((k) => k.andel > 0);
  const eldst = Math.min(...bakHver.map((b) => b.sist));
  return kandidater.filter((_, i) => bakHver[i].sist === eldst);
}

/** Et mottrekk er en tabbe når det taper minst så mange centibønder mot det beste trekket. */
export const TABBE_TAP = 200;
/** Vurderinger regnes aldri som større enn dette, så matt mot vunnet ikke ser ut som en tabbe. */
const VURDERINGSTAK = 1000;
/** En mulig tabbe spilles i minst så stor andel av partiene på nivået, og i minst så mange partier. */
export const TABBE_ANDEL = 0.02;
export const TABBE_PARTIER = 200;
/** En mulig tabbe scorer minst så mye dårligere i praksis enn snittet i stillingen, for den som spiller den. */
export const TABBE_FALL = 0.1;
/** Mulige tabber spilles så mange ganger oftere enn på nivået, men aldri i mer enn TABBE_MAKS av gangene. */
export const TABBE_FAKTOR = 3;
export const TABBE_MAKS = 0.5;

const klem = (cp: number) => Math.max(-VURDERINGSTAK, Math.min(VURDERINGSTAK, cp));

/**
 * Hvor mye motstanderens trekk tapte, når det er en **Tabbe**, ellers null. `for_`: vurderingen før
 * trekket, sett fra motstanderen. `etter`: vurderingen etter, sett fra brukeren.
 */
export function tabbestorrelse(for_: number, etter: number): number | null {
  const tap = klem(for_) + klem(etter);
  return tap >= TABBE_TAP ? tap : null;
}

/**
 * Mottrekkene i stillingen som kan være tabber: vanlige nok på nivået, med nok partier, og som scorer
 * klart dårligere i praksis enn snittet for de andre trekkene. Om de virkelig er tabber, avgjør
 * Stockfish. `hvit`: hvit er i trekket.
 */
export function muligeTabber(stilling: Stillingsdata, niva: number, hvit: boolean): Andel[] {
  const score = (r: number[]) => {
    const n = r[0] + r[1] + r[2];
    return n ? ((hvit ? r[0] : r[2]) + r[1] / 2) / n : null;
  };
  const sum = stilling.m.reduce((a, t) => [a[0] + t.r[0], a[1] + t.r[1], a[2] + t.r[2]], [0, 0, 0]);
  const snitt = score(sum);
  if (snitt === null) return [];
  return andeler(stilling, niva).filter((a) => {
    const s = score(a.trekk.r);
    const partier = a.trekk.r[0] + a.trekk.r[1] + a.trekk.r[2];
    return a.andel >= TABBE_ANDEL && partier >= TABBE_PARTIER && s !== null && snitt - s >= TABBE_FALL;
  });
}

/**
 * De mulige tabbene motstanderen kan spille her, blant dem brukeren har igjen å øve på: stillingen
 * etter tabben er ny for brukeren eller har forfalt til repetisjon. `sti`: trekkene fra åpningens
 * startstilling.
 */
export function tabberEtterBehov(
  apning: Apning,
  farge: Farge,
  niva: number,
  rep: Map<string, Repetisjon>,
  sti: string[],
  na: number,
): Andel[] {
  const herfra = spill(sti, spill(apning.start));
  const stilling = apning.stilling(epd(herfra));
  if (!stilling) return [];
  return muligeTabber(stilling, niva, herfra.turn === 'white').filter((a) => {
    const r = rep.get(nokkel({ farge, epd: epd(spill([a.trekk.s], herfra)) }));
    return !r || r.forfall <= na;
  });
}

/**
 * Om motstanderen skal spille en av de mulige tabbene, og i så fall hvilken. De spilles TABBE_FAKTOR
 * ganger så ofte som på nivået, men aldri i mer enn TABBE_MAKS av gangene. Null: et vanlig mottrekk.
 */
export function velgTabbe(mulige: Andel[], tilfeldig: () => number = Math.random): Trekkdata | null {
  const sjanse = Math.min(TABBE_MAKS, TABBE_FAKTOR * mulige.reduce((s, a) => s + a.andel, 0));
  if (!mulige.length || tilfeldig() >= sjanse) return null;
  return velgMottrekk(mulige, tilfeldig);
}

/**
 * Om brukerens svar er en **Straff**: godkjent uten hjelp rett etter en **Tabbe**, ikke tvilsomt, og
 * det beholder minst halvparten av det tabben tapte. `tabbe`: fra `tabbestorrelse`.
 */
export function erStraff(tabbe: number | null, utfall: Utfall | null, tap: number | null, hjelp?: Hjelp): boolean {
  if (tabbe === null || tap === null || hjelp) return false;
  return (utfall === 'riktig' || utfall === 'utenfor') && tap <= tabbe / 2;
}

/** Så mange svar må en dag ha for å telle i rekken. */
export const DAGSKRAV = 5;
/** En fridag tjenes opp for hver så mange dager rekken varer, og så mange kan spares. */
export const FRIDAG_HVER = 7;
export const MAKS_FRIDAGER = 2;

/** Den lokale kalenderdagen som et løpenummer, så dager kan trekkes fra hverandre. */
const dagnr = (tid: number) => {
  const d = new Date(tid);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAG);
};

/** Fra denne timen om kvelden er rekken på spill når dagen ikke teller ennå. */
export const KVELD = 18;

/**
 * `dager`: rekken nå. `fridager`: fridager på lager. `lengst`: den lengste rekken brukeren har hatt.
 * `idag`: svar gitt i dag, mot DAGSKRAV. `paSpill`: det er kveld, dagen teller ikke ennå, og ingen
 * fridag dekker den om den ikke gjør det.
 */
export type Rekkestatus = { dager: number; fridager: number; lengst: number; idag: number; paSpill: boolean };

/**
 * Rekken regnet ut fra svarene (se «Rekke» og «Fridag» i GLOSSARY.md). En dag teller når den har
 * minst DAGSKRAV svar. Dager som mangler dekkes av fridager om det er nok av dem; ellers begynner
 * rekken på nytt. Dagen i dag bryter aldri rekken, for den er ikke over.
 */
export function rekkestatus(svar: Svar[], na: number): Rekkestatus {
  return regnRekke(svar, na).status;
}

/** Hva en dag på rekkebrettet var: en dag i rekken nå, en fridag i den, trening før den, eller ingenting. */
export type Rekkedag = 'rekke' | 'fridag' | 'trent' | null;
/** Så mange dager rekkebrettet viser: ett sjakkbrett. */
export const BRETTDAGER = 64;

/**
 * De siste BRETTDAGER dagene, eldst først og i dag sist. Dagene som teller i rekken nå, og hullene
 * fridagene har dekket i den, skilles fra trening før rekken.
 */
export function rekkebrett(svar: Svar[], na: number): Rekkedag[] {
  const { teller, rekke, dekket, idag } = regnRekke(svar, na);
  return Array.from({ length: BRETTDAGER }, (_, i) => {
    const dag = idag - (BRETTDAGER - 1) + i;
    if (dekket.has(dag)) return 'fridag';
    if (!teller.has(dag)) return null;
    return rekke !== null && dag >= rekke ? 'rekke' : 'trent';
  });
}

/**
 * Gangen gjennom dagene som begge over bygger på. `rekke`: den første dagen i rekken nå, null uten
 * rekke. `dekket`: dagene fridagene har dekket i rekken nå.
 */
function regnRekke(svar: Svar[], na: number) {
  const per = new Map<number, number>();
  for (const s of svar) per.set(dagnr(s.tid), (per.get(dagnr(s.tid)) ?? 0) + 1);
  const idag = dagnr(na);
  const teller = [...per]
    .filter(([dag, antall]) => antall >= DAGSKRAV && dag <= idag)
    .map(([dag]) => dag)
    .sort((a, b) => a - b);
  let dager = 0;
  let fridager = 0;
  let lengst = 0;
  let forrige: number | null = null;
  let rekke: number | null = null;
  let dekket = new Set<number>();
  const hull = (fra: number, antall: number) => {
    if (antall <= fridager) {
      fridager -= antall;
      for (let i = 0; i < antall; i++) dekket.add(fra + i);
    } else {
      dager = fridager = 0;
      rekke = null;
      dekket = new Set();
    }
  };
  for (const dag of teller) {
    if (forrige !== null) hull(forrige + 1, dag - forrige - 1);
    if (dager === 0) rekke = dag;
    dager++;
    if (dager % FRIDAG_HVER === 0) fridager = Math.min(MAKS_FRIDAGER, fridager + 1);
    lengst = Math.max(lengst, dager);
    forrige = dag;
  }
  if (forrige !== null) hull(forrige + 1, Math.max(0, idag - forrige - 1));
  const iDag = per.get(idag) ?? 0;
  const paSpill = dager > 0 && fridager === 0 && iDag < DAGSKRAV && new Date(na).getHours() >= KVELD;
  const status: Rekkestatus = { dager, fridager, lengst, idag: iDag, paSpill };
  return { status, teller: new Set(teller), rekke, dekket, idag };
}

/** Antall dager på rad med trening. */
export const rekke = (svar: Svar[], na: number) => rekkestatus(svar, na).dager;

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

/** En åpningsfamilie eller variant i treet over åpningene, etter navnet. */
export type Navnenode = {
  /** leddet i navnet: «Italian Game», eller «Evans Gambit Declined» under den */
  navn: string;
  /** hele navnet frem hit */
  fullt: string;
  /** åpningene som heter akkurat dette (flere når samme navn har ulike trekkfølger) */
  apninger: Apningsinfo[];
  barn: Navnenode[];
  /** partier i åpningene her og under */
  partier: number;
};

/** Leddene i et åpningsnavn: familien før kolon, og variantene etter, skilt med komma. */
export function navneledd(navn: string): string[] {
  const i = navn.indexOf(': ');
  return i < 0 ? [navn] : [navn.slice(0, i), ...navn.slice(i + 2).split(', ')];
}

const settSammen = (ledd: string[]) => (ledd.length > 1 ? `${ledd[0]}: ${ledd.slice(1).join(', ')}` : ledd[0]);

/**
 * Åpningene som et tre etter navnet: familien øverst, variantene under. Flest partier først på
 * hvert nivå. Et ledd uten egen åpning blir bare en overskrift for variantene under.
 */
export function navnetre(apninger: Apningsinfo[]): Navnenode[] {
  const rot: Navnenode = { navn: '', fullt: '', apninger: [], barn: [], partier: 0 };
  for (const a of apninger) {
    const ledd = navneledd(a.navn);
    let node = rot;
    for (let i = 0; i < ledd.length; i++) {
      let barn = node.barn.find((b) => b.navn === ledd[i]);
      if (!barn) node.barn.push((barn = { navn: ledd[i], fullt: settSammen(ledd.slice(0, i + 1)), apninger: [], barn: [], partier: 0 }));
      barn.partier += a.partier;
      node = barn;
    }
    node.apninger.push(a);
  }
  const sorter = (noder: Navnenode[]) => {
    noder.sort((a, b) => b.partier - a.partier);
    for (const n of noder) {
      n.apninger.sort((a, b) => b.partier - a.partier);
      sorter(n.barn);
    }
  };
  sorter(rot.barn);
  return rot.barn;
}
