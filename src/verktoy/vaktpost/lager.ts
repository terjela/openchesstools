// Vaktpostens lagringslag: partiene i **Vaktboka** og valgene. All lagring går gjennom denne filen. Det
// er lite data (én rad per parti), så alt ligger i localStorage under navnet rammen gir (`lagringsId`,
// ADR 0012).
//
// Er fremdriften koblet til en konto, er serveren fasit (ADR 0010), som i åpningstreneren: det som
// lagres, legges også i en utboks som sendes fortløpende, og når verktøyet åpnes, byttes kopien her ut
// med det kontoen har, pluss det som ikke er sendt ennå.

import { kontoNaa, lagringsId } from '../../ramme/lagring';
import { hentRader, sendRader, type Rad } from '../../ramme/synk';
import type { Kritisk, Partiutfall, Slutt } from './logikk';
import type { Grad } from './stige';

const VERKTOY = 'vaktpost';
const PARTIER = 'partier';
const VALG = 'valg';
type Samling = typeof PARTIER | typeof VALG;

/**
 * Hvordan partiet går fremover: **Manuelt**, der brukeren går videre selv, eller med nedtelling i ett av
 * de tre tempoene.
 */
export type Tempo = 'manuelt' | 'rolig' | 'vanlig' | 'raskt';
export const TEMPOER: Tempo[] = ['manuelt', 'rolig', 'vanlig', 'raskt'];

/** Om brukeren følger **Stigen** eller velger rating og tempo selv. Stigen går alltid manuelt. */
export type Modus = 'stige' | 'fritt';

/**
 * Valgene på oppsettsiden. De hører til personen og følger kontoen. På stigen er `elo` ratingen stigen
 * begynner på, og `tempo` brukes ikke.
 */
export type Valg = { elo: number; nederst: 'white' | 'black'; tempo: Tempo; modus: Modus };
export const STANDARDVALG: Valg = { elo: 1200, nederst: 'white', tempo: 'manuelt', modus: 'stige' };

/** Et parti i vaktboka. Det endres aldri etter at det er lagret. */
export type Lagretparti = Partiutfall & {
  id: string;
  /** Når partiet ble lagret. */
  tid: number;
  elo: number;
  tempo: Tempo;
  /** Antall halvtrekk brukeren så. */
  halvtrekk: number;
  /** Hvorfor partiet sluttet, eller null når brukeren gikk fra det før slutten. */
  slutt: Slutt | null;
  /** Om partiet ble spilt på stigen. Bare de partiene flytter den. */
  stige?: boolean;
  /** Graden partiet ble spilt mot på stigen. Mangler i partier fra før stigen gikk manuelt. */
  grad?: Grad;
  /** Regelen partiet ble bedømt etter, se `REGEL`. Mangler i partier fra før bukkene. */
  regel?: number;
};

/**
 * Regelen for hva som er kritisk. Partier bedømt etter en annen regel ligger i vaktboka og i
 * sikkerhetskopien, men telles ikke, for tallene i dem måler noe annet. Regel 2: en stilling er
 * kritisk rett etter en **Bukk** (ADR 0016).
 */
export const REGEL = 2;

const navn = (lager: string, del: string) => `vaktpost.${lager}.${del}`;

function les<T>(nokkel: string, standard: T): T {
  try {
    const verdi = localStorage.getItem(nokkel);
    return verdi === null ? standard : (JSON.parse(verdi) as T);
  } catch {
    return standard;
  }
}

function skriv(nokkel: string, verdi: unknown) {
  try {
    localStorage.setItem(nokkel, JSON.stringify(verdi));
  } catch {
    // Uten lagring gjelder det til siden lastes på nytt.
  }
}

const erKritisk = (k: unknown): k is Kritisk =>
  ['treff', 'sett', 'bom'].includes((k as Kritisk)?.utfall) &&
  ((k as Kritisk).tid === undefined || typeof (k as Kritisk).tid === 'number');
export const erParti = (p: unknown): p is Lagretparti => {
  const x = p as Lagretparti;
  return (
    typeof x?.id === 'string' &&
    typeof x.tid === 'number' &&
    typeof x.elo === 'number' &&
    typeof x.falske === 'number' &&
    (x.bonuser === undefined || typeof x.bonuser === 'number') &&
    Array.isArray(x.kritiske) &&
    x.kritiske.every(erKritisk)
  );
};

/** Partiene etter id. */
const hentPartier = (lager: string): Record<string, Lagretparti> => {
  const alle = les<Record<string, unknown>>(navn(lager, PARTIER), {});
  return Object.fromEntries(Object.entries(alle ?? {}).filter(([, p]) => erParti(p))) as Record<string, Lagretparti>;
};

/** Alle partiene i vaktboka, eldst først. */
export const allePartier = (): Lagretparti[] => Object.values(hentPartier(lagringsId())).sort((a, b) => a.tid - b.tid);

/** Partiene i vaktboka som er bedømt etter regelen som gjelder nå, eldst først. Det er dem som telles. */
export const tellendePartier = (): Lagretparti[] => allePartier().filter((p) => p.regel === REGEL);

/** En ny id til et parti, unik også mellom enheter. */
export const nyId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// Utboksen: rader som venter på å bli sendt til kontoen, etter samling og id, så samme rad bare ligger
// der én gang.
type Utgaende = { samling: Samling; rad: Rad };
const hentUtboks = (lager: string) => les<Record<string, Utgaende>>(navn(lager, 'utboks'), {}) ?? {};
const leggIUtboks = (lager: string, samling: Samling, rad: Rad) =>
  skriv(navn(lager, 'utboks'), { ...hentUtboks(lager), [`${samling}:${rad.id}`]: { samling, rad } });

/** Lagrer partier, og legger dem i utboksen når fremdriften er koblet til en konto. */
function lagrePartier(lager: string, partier: Lagretparti[]) {
  if (!partier.length) return;
  const alle = hentPartier(lager);
  for (const p of partier) alle[p.id] = p;
  skriv(navn(lager, PARTIER), alle);
  if (!kontoNaa()) return;
  for (const p of partier) leggIUtboks(lager, PARTIER, { id: p.id, tid: p.tid, data: p });
  planleggSending(lager);
}

export const lagreParti = (parti: Lagretparti) => lagrePartier(lagringsId(), [parti]);

export function hentValg(lager = lagringsId()): Valg {
  const lagret = les<Partial<Valg>>(navn(lager, VALG), {}) ?? {};
  return {
    elo: typeof lagret.elo === 'number' ? lagret.elo : STANDARDVALG.elo,
    nederst: lagret.nederst === 'black' ? 'black' : 'white',
    tempo: TEMPOER.includes(lagret.tempo as Tempo) ? (lagret.tempo as Tempo) : STANDARDVALG.tempo,
    modus: lagret.modus === 'fritt' ? 'fritt' : 'stige',
  };
}

export function lagreValg(valg: Valg) {
  const lager = lagringsId();
  const for_ = hentValg(lager);
  if ((Object.keys(STANDARDVALG) as (keyof Valg)[]).every((k) => for_[k] === valg[k])) return;
  skriv(navn(lager, VALG), valg);
  if (!kontoNaa()) return;
  leggIUtboks(lager, VALG, { id: VALG, tid: Date.now(), data: valg });
  planleggSending(lager);
}

// Synkroniseringen. Bare én ting om gangen går mot serveren, så sending og henting ikke går i beina på
// hverandre.
let ko: Promise<unknown> = Promise.resolve();
function iKo<T>(gjor: () => Promise<T>): Promise<T> {
  const neste = ko.catch(() => undefined).then(gjor);
  ko = neste;
  return neste;
}

let tidtaker: ReturnType<typeof setTimeout> | undefined;
let venter = false;

/** Sender utboksen litt senere, så flere rader etter hverandre går i én forespørsel. */
function planleggSending(lager: string, ms = 1000) {
  clearTimeout(tidtaker);
  tidtaker = setTimeout(() => void iKo(() => tomUtboks(lager)), ms);
}

/** Sender utboksen nå, for eksempel før utlogging. Gir true når alt har kommet frem. */
export function sendAlt() {
  clearTimeout(tidtaker);
  const lager = lagringsId();
  return iKo(() => tomUtboks(lager));
}

if (typeof window !== 'undefined')
  window.addEventListener('online', () => {
    if (venter) planleggSending(lagringsId(), 0);
  });

/** Sender alt i utboksen. Gir true når alt kom frem. Kjøres bare i køen. */
async function tomUtboks(lager: string): Promise<boolean> {
  const konto = kontoNaa();
  if (!konto) return false;
  const boks = hentUtboks(lager);
  const alle = Object.values(boks);
  try {
    for (const samling of [PARTIER, VALG] as const) {
      const rader = alle.filter((u) => u.samling === samling).map((u) => u.rad);
      if (rader.length) await sendRader(konto, VERKTOY, samling, rader);
    }
  } catch {
    venter = true;
    return false;
  }
  venter = false;
  // Er en rad lagret på nytt mens den ble sendt, som valgene kan bli, skal den nye versjonen sendes også.
  const na = hentUtboks(lager);
  for (const [nokkel, u] of Object.entries(boks)) if (na[nokkel]?.rad.tid === u.rad.tid) delete na[nokkel];
  skriv(navn(lager, 'utboks'), na);
  return true;
}

async function hentFraServer(lager: string, konto: string): Promise<boolean> {
  try {
    // Nettopp koblet til kontoen: alt her sendes, så det slås sammen med det kontoen har fra før.
    // Valgene får tidspunkt 0, så kontoens valg gjelder hvis den har noen.
    if (les<string | null>(navn(lager, 'synketMed'), null) !== konto) {
      for (const p of Object.values(hentPartier(lager))) leggIUtboks(lager, PARTIER, { id: p.id, tid: p.tid, data: p });
      leggIUtboks(lager, VALG, { id: VALG, tid: 0, data: hentValg(lager) });
    }
    if (!(await tomUtboks(lager))) return false;
    skriv(navn(lager, 'synketMed'), konto);
    const fra = await hentRader(konto, VERKTOY);
    const data = (rader: Rad[] | undefined) => (Array.isArray(rader) ? rader.map((r) => r?.data) : []);
    const partier = data(fra[PARTIER]).filter(erParti);
    const usendt = Object.values(hentUtboks(lager))
      .filter((u) => u.samling === PARTIER)
      .map((u) => u.rad.data)
      .filter(erParti);
    skriv(navn(lager, PARTIER), Object.fromEntries([...partier, ...usendt].map((p) => [p.id, p])));
    const valg = fra[VALG]?.find((r) => r?.id === VALG);
    if (valg) skriv(navn(lager, VALG), { ...hentValg(lager), ...(valg.data as Partial<Valg>) });
    return true;
  } catch {
    return false;
  }
}

const synket = new Map<string, Promise<boolean>>();

/**
 * Sender utboksen og bytter ut kopien her med det kontoen har. Gjøres én gang hver gang appen åpnes.
 * Gir true når kopien er byttet ut, og det som vises, bør hentes på nytt.
 */
export function synkroniser(): Promise<boolean> {
  const lager = lagringsId();
  const konto = kontoNaa();
  if (!konto) return Promise.resolve(false);
  const nokkel = `${lager}:${konto}`;
  let pagar = synket.get(nokkel);
  if (!pagar) {
    pagar = iKo(() => hentFraServer(lager, konto));
    synket.set(nokkel, pagar);
    void pagar.then((ok) => {
      if (!ok) synket.delete(nokkel);
    });
  }
  return pagar;
}

/** Sikkerhetskopien: partiene i vaktboka. */
export const eksporter = async () => ({ partier: allePartier() });

/** Legger importerte partier til dem som finnes. Samme id overskrives, så import kan gjentas trygt. */
export async function importer(data: unknown) {
  // Kopier fra før vaktposten lagret noe, har null her.
  if (data === null) return;
  const partier = (data as { partier?: unknown } | null)?.partier;
  if (!Array.isArray(partier)) throw new Error('Ukjent format');
  lagrePartier(lagringsId(), partier.filter(erParti));
}

/** Sletter vaktboka og valgene her. Det kontoen har på serveren, blir der. */
export async function slett() {
  const lager = lagringsId();
  try {
    for (const del of [PARTIER, VALG, 'utboks', 'synketMed']) localStorage.removeItem(navn(lager, del));
  } catch {
    // Uten lagring er det ingenting å slette.
  }
}
