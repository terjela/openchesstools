// Åpningstrenerens lagringslag. All lagring går gjennom denne filen, og resten av verktøyet vet ikke om
// nettleseren er logget inn. Fremdriften lagres under navnet rammen gir (`lagringsId`, se
// src/ramme/lagring.ts og docs/adr/0012-en-fremdrift-per-nettleser.md). Internt heter det `lager`.
//
// Er fremdriften koblet til en konto, er serveren fasit (docs/adr/0010-frivillig-konto-med-clerk.md).
// Databasen her er da en kopi: det som lagres, legges også i en utboks som sendes til serveren
// fortløpende, og når appen åpnes, byttes kopien ut med det serveren har.

import { kontoNaa, lagringsId } from '../../ramme/lagring';
import { hentRader, sendRader, slettRader, type Rad } from '../../ramme/synk';
import type { Farge, Milepaeler, Svar } from './logikk';
import type { Trofe } from './trofeer';

const VERKTOY = 'apningstrener';
const SVAR = 'svar';
const TROFEER = 'trofeer';
const VALG = 'valg';
const UTBOKS = 'utboks';

type Samling = typeof SVAR | typeof TROFEER | typeof VALG;
/** En rad som venter på å bli sendt. `nokkel` er samlingen og id-en, så samme rad bare ligger der én gang. */
type Utgaende = { nokkel: string; samling: Samling; rad: Rad };
const utgaende = (samling: Samling, rad: Rad): Utgaende => ({ nokkel: `${samling}:${rad.id}`, samling, rad });
const somRad = (x: Svar | Trofe): Rad => ({ id: x.id, tid: x.tid, data: x });

// Lageret `standard` bruker navnene fra før det fantes profiler, så fremdriften som lå der blir med.
// Andre navn er fra profilen som ble beholdt da profilene ble fjernet (ADR 0012).
const STANDARD = 'standard';
const dbNavn = (lager: string) => (lager === STANDARD ? 'apningstrener' : `apningstrener.${lager}`);
const valgNavn = (lager: string) => (lager === STANDARD ? 'apningstrener.valg' : `apningstrener.${lager}.valg`);
// Kontoen fremdriften sist ble synkronisert med. Er det en annen enn kontoen den er koblet til nå, er
// den nettopp koblet, og alt her sendes, så det slås sammen med det kontoen har fra før.
const synketNavn = (lager: string) => `apningstrener.${lager}.synketMed`;
// Stigene i åpningene, regnet ut sist (se `Stigestatus`).
const stigeNavn = (lager: string) => `apningstrener.${lager}.stiger`;

function apne(lager: string): Promise<IDBDatabase> {
  return new Promise((ok, feil) => {
    // Versjon 2 la til trofeene og versjon 3 utboksen. De ligger for seg, så svarene er som før.
    const foresporsel = indexedDB.open(dbNavn(lager), 3);
    foresporsel.onupgradeneeded = () => {
      const db = foresporsel.result;
      for (const navn of [SVAR, TROFEER]) if (!db.objectStoreNames.contains(navn)) db.createObjectStore(navn, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(UTBOKS)) db.createObjectStore(UTBOKS, { keyPath: 'nokkel' });
    };
    foresporsel.onsuccess = () => ok(foresporsel.result);
    foresporsel.onerror = () => feil(foresporsel.error);
  });
}

async function transaksjon<T>(
  lager: string,
  modus: IDBTransactionMode,
  gjor: (objekter: IDBObjectStore) => IDBRequest<T> | void,
  navn = SVAR,
) {
  const db = await apne(lager);
  return new Promise<T | undefined>((ok, feil) => {
    const t = db.transaction(navn, modus);
    const foresporsel = gjor(t.objectStore(navn));
    // Forbindelsen lukkes hver gang, ellers kan ikke databasen slettes, for eksempel ved utlogging.
    t.oncomplete = () => {
      db.close();
      ok(foresporsel ? foresporsel.result : undefined);
    };
    t.onerror = () => {
      db.close();
      feil(t.error);
    };
  });
}

/** Skriver til flere lagre i én transaksjon, så det enten lagres i alle eller ingen. */
async function skriv(lager: string, lagre: string[], gjor: (t: IDBTransaction) => void) {
  const db = await apne(lager);
  return new Promise<void>((ok, feil) => {
    const t = db.transaction(lagre, 'readwrite');
    gjor(t);
    t.oncomplete = () => {
      db.close();
      ok();
    };
    t.onerror = t.onabort = () => {
      db.close();
      feil(t.error);
    };
  });
}

/** Lagrer svar eller trofeer, og legger dem i utboksen når fremdriften er koblet til en konto. */
async function lagre(lager: string, samling: typeof SVAR | typeof TROFEER, rader: (Svar | Trofe)[]) {
  if (!rader.length) return;
  const konto = kontoNaa();
  await skriv(lager, konto ? [samling, UTBOKS] : [samling], (t) => {
    for (const r of rader) {
      t.objectStore(samling).put(r);
      if (konto) t.objectStore(UTBOKS).put(utgaende(samling, somRad(r)));
    }
  });
  if (konto) planleggSending(lager);
}

const erSvar = (s: unknown): s is Svar => typeof (s as Svar)?.id === 'string' && typeof (s as Svar)?.epd === 'string';
const erTrofe = (t: unknown): t is Trofe => typeof (t as Trofe)?.id === 'string' && typeof (t as Trofe)?.tid === 'number';

export const alleSvar = async () =>
  ((await transaksjon<Svar[]>(lagringsId(), 'readonly', (l) => l.getAll())) ?? []) as Svar[];

export const lagreSvar = (svar: Svar) => lagre(lagringsId(), SVAR, [svar]);

/**
 * Sletter svarene med disse id-ene, for eksempel all fremdrift i én åpning med én farge. Er fremdriften
 * koblet til en konto, slettes de på serveren først. Det krever nett: uten feiler det, og ingenting er slettet.
 */
export function slettSvar(ider: string[]) {
  const lager = lagringsId();
  const konto = kontoNaa();
  const herfra = () =>
    skriv(lager, konto ? [SVAR, UTBOKS] : [SVAR], (t) => {
      for (const id of ider) {
        t.objectStore(SVAR).delete(id);
        if (konto) t.objectStore(UTBOKS).delete(`${SVAR}:${id}`);
      }
    });
  if (!konto) return herfra();
  return iKo(lager, async () => {
    await slettRader(konto, VERKTOY, SVAR, ider);
    await herfra();
  });
}

export const alleTrofeer = async () =>
  ((await transaksjon<Trofe[]>(lagringsId(), 'readonly', (l) => l.getAll(), TROFEER)) ?? []) as Trofe[];

/**
 * Lagrer vunne trofeer. Et trofé som alt er vunnet, beholder tidspunktet det først ble vunnet, så
 * det er trygt å lagre det samme flere ganger, for eksempel fra to faner.
 */
export async function lagreTrofeer(trofeer: Trofe[]) {
  if (!trofeer.length) return;
  const har = new Map((await alleTrofeer()).map((t) => [t.id, t.tid]));
  await lagre(
    lagringsId(),
    TROFEER,
    trofeer.filter((t) => (har.get(t.id) ?? Infinity) > t.tid),
  );
}

/** Sikkerhetskopien: svarene og trofeene. Eldre kopier er bare listen med svar. */
export const eksporter = async () => ({ svar: await alleSvar(), trofeer: await alleTrofeer() });

/** Legger importerte svar til de som finnes. Svar med samme id overskrives, så import kan gjentas trygt. */
export async function importer(data: unknown) {
  const kopi = Array.isArray(data) ? { svar: data, trofeer: [] } : (data as { svar?: unknown; trofeer?: unknown } | null);
  if (!kopi || !Array.isArray(kopi.svar)) throw new Error('Ukjent format');
  await lagre(lagringsId(), SVAR, kopi.svar.filter(erSvar));
  await lagreTrofeer((Array.isArray(kopi.trofeer) ? kopi.trofeer : []).filter(erTrofe));
}

/** Sletter all fremdrift og alle valg her. Det kontoen har på serveren, blir der. */
export async function slett() {
  const lager = lagringsId();
  try {
    localStorage.removeItem(valgNavn(lager));
    localStorage.removeItem(synketNavn(lager));
    localStorage.removeItem(stigeNavn(lager));
  } catch {
    // Valgene er bare en bekvemmelighet.
  }
  await new Promise<void>((ok, feil) => {
    const foresporsel = indexedDB.deleteDatabase(dbNavn(lager));
    foresporsel.onsuccess = () => ok();
    foresporsel.onerror = () => feil(foresporsel.error);
  });
}

/**
 * Hvor langt brukeren er kommet på stigen i en åpning med én farge, slik det sist ble regnet ut. Kortene
 * i oversikten viser det uten å hente stillingslageret. Det er bare en mellomlagring: alt kan regnes ut
 * fra svarene, så det følger ikke kontoen. `merke` sier hvilke svar og hvilket nivå det er regnet fra
 * (se `stigemerke`); stemmer det ikke lenger, må det regnes ut på nytt.
 */
export type Stigestatus = Milepaeler & { merke: string };

/**
 * Merket stigen i en åpning med én farge regnes ut fra. Repetisjonene i en stilling avhenger bare av
 * svarene med samme farge, så et nytt svar med den fargen, i hvilken som helst åpning, gir nytt merke.
 */
/** Øker når det som lagres, endres, så det som er lagret før, regnes ut på nytt. */
const STIGEVERSJON = 2;

export function stigemerke(svar: Svar[], farge: Farge, niva: number): string {
  let antall = 0;
  let siste = 0;
  for (const s of svar)
    if (s.farge === farge) {
      antall++;
      siste = Math.max(siste, s.tid);
    }
  return `${STIGEVERSJON}:${niva}:${antall}:${siste}`;
}

/** Stigestatusene etter `<åpning>/<farge>`. */
export function hentStiger(): Record<string, Stigestatus> {
  try {
    const lagret = JSON.parse(localStorage.getItem(stigeNavn(lagringsId())) ?? '{}');
    return lagret && typeof lagret === 'object' ? lagret : {};
  } catch {
    return {};
  }
}

/** Lagrer stigestatusene etter `<åpning>/<farge>`, sammen med dem som er lagret fra før. */
export function lagreStiger(nye: Record<string, Stigestatus>) {
  try {
    localStorage.setItem(stigeNavn(lagringsId()), JSON.stringify({ ...hentStiger(), ...nye }));
  } catch {
    // Det er bare en mellomlagring; uten den regnes stigene ut på nytt.
  }
}

/**
 * `skrivTrekk`: vis feltet for å skrive trekk i stedet for å flytte brikker. `belonninger`: vis
 * rekke-figur, trofeer, kombo og feiringer (se «Belønninger» i GLOSSARY.md). `lyd`: spill lyder.
 *
 * Bare `niva` og `belonninger` hører til personen og synkroniseres med kontoen. De andre hører til
 * enheten (ADR 0010).
 */
export type Valg = { niva: number; farge: Farge; skrivTrekk: boolean; belonninger: boolean; lyd: boolean; visVurdering: boolean };
const STANDARDVALG: Valg = { niva: 1, farge: 'hvit', skrivTrekk: false, belonninger: true, lyd: true, visVurdering: true };

export function hentValg(lager = lagringsId()): Valg {
  try {
    return { ...STANDARDVALG, ...JSON.parse(localStorage.getItem(valgNavn(lager)) ?? '{}') };
  } catch {
    return { ...STANDARDVALG };
  }
}

function skrivValg(lager: string, valg: Valg) {
  try {
    localStorage.setItem(valgNavn(lager), JSON.stringify(valg));
  } catch {
    // Valgene er bare en bekvemmelighet; treneren virker uten.
  }
}

const valgRad = ({ niva, belonninger }: Valg, tid: number): Rad => ({ id: VALG, tid, data: { niva, belonninger } });

export function lagreValg(valg: Valg) {
  const lager = lagringsId();
  const for_ = hentValg(lager);
  skrivValg(lager, valg);
  const konto = kontoNaa();
  if (!konto || (for_.niva === valg.niva && for_.belonninger === valg.belonninger)) return;
  skriv(lager, [UTBOKS], (t) => t.objectStore(UTBOKS).put(utgaende(VALG, valgRad(valg, Date.now())))).then(
    () => planleggSending(lager),
    () => undefined,
  );
}

// Synkroniseringen. Bare én ting om gangen går mot serveren for hvert lager, så sending, henting og
// sletting ikke går i beina på hverandre.
const koer = new Map<string, Promise<unknown>>();
function iKo<T>(lager: string, gjor: () => Promise<T>): Promise<T> {
  const neste = (koer.get(lager) ?? Promise.resolve()).catch(() => undefined).then(gjor);
  koer.set(lager, neste);
  return neste;
}

const tidtakere = new Map<string, ReturnType<typeof setTimeout>>();
// Profiler med noe i utboksen som ikke kom frem. De prøves igjen når nettet er tilbake.
const ventende = new Set<string>();

/** Sender utboksen litt senere, så mange svar etter hverandre går i én forespørsel. */
function planleggSending(lager: string, ms = 1000) {
  clearTimeout(tidtakere.get(lager));
  tidtakere.set(
    lager,
    setTimeout(() => {
      tidtakere.delete(lager);
      void iKo(lager, () => tomUtboks(lager));
    }, ms),
  );
}

/** Sender utboksen nå, for eksempel før utlogging. Gir true når alt har kommet frem. */
export function sendAlt() {
  const lager = lagringsId();
  clearTimeout(tidtakere.get(lager));
  tidtakere.delete(lager);
  return iKo(lager, () => tomUtboks(lager));
}

if (typeof window !== 'undefined')
  window.addEventListener('online', () => {
    for (const lager of ventende) planleggSending(lager, 0);
  });

/** Sender alt i utboksen. Gir true når alt kom frem. Kjøres bare i køen. */
async function tomUtboks(lager: string): Promise<boolean> {
  const konto = kontoNaa();
  if (!konto) return false;
  const alle = ((await transaksjon<Utgaende[]>(lager, 'readonly', (l) => l.getAll(), UTBOKS)) ?? []) as Utgaende[];
  try {
    for (const samling of [SVAR, TROFEER, VALG] as const) {
      const rader = alle.filter((u) => u.samling === samling).map((u) => u.rad);
      if (rader.length) await sendRader(konto, VERKTOY, samling, rader);
    }
  } catch {
    ventende.add(lager);
    return false;
  }
  ventende.delete(lager);
  await skriv(lager, [UTBOKS], (t) => {
    const boks = t.objectStore(UTBOKS);
    for (const u of alle) {
      // Er raden lagret på nytt mens den ble sendt, som valgene kan bli, skal den nye versjonen sendes også.
      const na = boks.get(u.nokkel);
      na.onsuccess = () => {
        if ((na.result as Utgaende | undefined)?.rad.tid === u.rad.tid) boks.delete(u.nokkel);
      };
    }
  });
  return true;
}

/** Legger alt som er her i utboksen, når den nettopp er koblet til en konto. */
async function leggAltIUtboks(lager: string) {
  const [svar, trofeer] = await Promise.all([alleSvar(), alleTrofeer()]);
  const valg = hentValg(lager);
  await skriv(lager, [UTBOKS], (t) => {
    const boks = t.objectStore(UTBOKS);
    for (const s of svar) boks.put(utgaende(SVAR, somRad(s)));
    for (const x of trofeer) boks.put(utgaende(TROFEER, somRad(x)));
    // Tidspunkt 0: har kontoen valg fra før, er det de som gjelder.
    boks.put(utgaende(VALG, valgRad(valg, 0)));
  });
}

/** Bytter ut kopien her med det serveren har, og beholder det som er lagret her og ikke sendt ennå. */
const erstatt = (lager: string, svar: Svar[], trofeer: Trofe[]) =>
  skriv(lager, [SVAR, TROFEER, UTBOKS], (t) => {
    const venter = t.objectStore(UTBOKS).getAll();
    venter.onsuccess = () => {
      const usendt = venter.result as Utgaende[];
      for (const [navn, rader] of [
        [SVAR, svar],
        [TROFEER, trofeer],
      ] as const) {
        const objekter = t.objectStore(navn);
        objekter.clear();
        for (const r of rader) objekter.put(r);
        for (const u of usendt) if (u.samling === navn) objekter.put(u.rad.data);
      }
    };
  });

function brukValgFraServer(lager: string, data: unknown) {
  const { niva, belonninger } = (data ?? {}) as Partial<Valg>;
  skrivValg(lager, {
    ...hentValg(lager),
    ...(typeof niva === 'number' && { niva }),
    ...(typeof belonninger === 'boolean' && { belonninger }),
  });
}

async function hentFraServer(lager: string, konto: string): Promise<boolean> {
  try {
    if (localStorage.getItem(synketNavn(lager)) !== konto) await leggAltIUtboks(lager);
    if (!(await tomUtboks(lager))) return false;
    localStorage.setItem(synketNavn(lager), konto);
    const fra = await hentRader(konto, VERKTOY);
    const data = (rader: Rad[] | undefined) => (Array.isArray(rader) ? rader.map((r) => r?.data) : []);
    await erstatt(lager, data(fra[SVAR]).filter(erSvar), data(fra[TROFEER]).filter(erTrofe));
    const valg = fra[VALG]?.find((r) => r?.id === VALG);
    if (valg) brukValgFraServer(lager, valg.data);
    return true;
  } catch {
    return false;
  }
}

const synket = new Map<string, Promise<boolean>>();

/**
 * Sender utboksen og bytter ut kopien her med det kontoen har på serveren. Gjøres én gang hver gang appen
 * åpnes. Gir true når kopien er byttet ut, og det som vises, bør hentes på nytt. Uten nett, eller når
 * kontoen ikke er logget inn, blir kopien stående, og det prøves igjen neste gang.
 */
export function synkroniser(): Promise<boolean> {
  const lager = lagringsId();
  const konto = kontoNaa();
  if (!konto) return Promise.resolve(false);
  const nokkel = `${lager}:${konto}`;
  let pagar = synket.get(nokkel);
  if (!pagar) {
    pagar = iKo(lager, () => hentFraServer(lager, konto));
    synket.set(nokkel, pagar);
    void pagar.then((ok) => {
      if (!ok) synket.delete(nokkel);
    });
  }
  return pagar;
}
