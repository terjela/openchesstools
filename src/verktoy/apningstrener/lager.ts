// Åpningstrenerens lagringslag. All lagring går gjennom denne filen, og resten av verktøyet vet ikke om
// profilen er koblet til en konto. Hver profil har sin egen database og sine egne valg
// (docs/adr/0007-lokale-profiler.md).
//
// For en profil som er koblet til en konto, er serveren fasit (docs/adr/0010-frivillig-konto-med-clerk.md).
// Databasen her er da en kopi: det som lagres, legges også i en utboks som sendes til serveren
// fortløpende, og når appen åpnes, byttes kopien ut med det serveren har.

import { kontoFor } from '../../ramme/profiler';
import { hentRader, sendRader, slettRader, type Rad } from '../../ramme/synk';
import type { Farge, Svar } from './logikk';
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

// Den første profilen bruker navnene fra før profilene fantes, så fremdriften som lå der blir med.
const STANDARD = 'standard';
const dbNavn = (profil: string) => (profil === STANDARD ? 'apningstrener' : `apningstrener.${profil}`);
const valgNavn = (profil: string) => (profil === STANDARD ? 'apningstrener.valg' : `apningstrener.${profil}.valg`);
// Kontoen profilen sist ble synkronisert med. Er det en annen enn kontoen den er koblet til nå, er
// profilen nettopp koblet, og alt her sendes, så det slås sammen med det kontoen har fra før.
const synketNavn = (profil: string) => `apningstrener.${profil}.synketMed`;

function apne(profil: string): Promise<IDBDatabase> {
  return new Promise((ok, feil) => {
    // Versjon 2 la til trofeene og versjon 3 utboksen. De ligger for seg, så svarene er som før.
    const foresporsel = indexedDB.open(dbNavn(profil), 3);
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
  profil: string,
  modus: IDBTransactionMode,
  gjor: (lager: IDBObjectStore) => IDBRequest<T> | void,
  navn = SVAR,
) {
  const db = await apne(profil);
  return new Promise<T | undefined>((ok, feil) => {
    const t = db.transaction(navn, modus);
    const foresporsel = gjor(t.objectStore(navn));
    // Forbindelsen lukkes hver gang, ellers kan ikke databasen slettes når profilen slettes.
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
async function skriv(profil: string, lagre: string[], gjor: (t: IDBTransaction) => void) {
  const db = await apne(profil);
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

/** Lagrer svar eller trofeer, og legger dem i utboksen når profilen er koblet til en konto. */
async function lagre(profil: string, samling: typeof SVAR | typeof TROFEER, rader: (Svar | Trofe)[]) {
  if (!rader.length) return;
  const konto = kontoFor(profil);
  await skriv(profil, konto ? [samling, UTBOKS] : [samling], (t) => {
    for (const r of rader) {
      t.objectStore(samling).put(r);
      if (konto) t.objectStore(UTBOKS).put(utgaende(samling, somRad(r)));
    }
  });
  if (konto) planleggSending(profil);
}

const erSvar = (s: unknown): s is Svar => typeof (s as Svar)?.id === 'string' && typeof (s as Svar)?.epd === 'string';
const erTrofe = (t: unknown): t is Trofe => typeof (t as Trofe)?.id === 'string' && typeof (t as Trofe)?.tid === 'number';

export const alleSvar = async (profil: string) =>
  ((await transaksjon<Svar[]>(profil, 'readonly', (l) => l.getAll())) ?? []) as Svar[];

export const lagreSvar = (profil: string, svar: Svar) => lagre(profil, SVAR, [svar]);

/**
 * Sletter svarene med disse id-ene, for eksempel all fremdrift i én åpning med én farge. Er profilen
 * koblet til en konto, slettes de på serveren først. Det krever nett: uten feiler det, og ingenting er slettet.
 */
export function slettSvar(profil: string, ider: string[]) {
  const konto = kontoFor(profil);
  const herfra = () =>
    skriv(profil, konto ? [SVAR, UTBOKS] : [SVAR], (t) => {
      for (const id of ider) {
        t.objectStore(SVAR).delete(id);
        if (konto) t.objectStore(UTBOKS).delete(`${SVAR}:${id}`);
      }
    });
  if (!konto) return herfra();
  return iKo(profil, async () => {
    await slettRader(konto, VERKTOY, SVAR, ider);
    await herfra();
  });
}

export const alleTrofeer = async (profil: string) =>
  ((await transaksjon<Trofe[]>(profil, 'readonly', (l) => l.getAll(), TROFEER)) ?? []) as Trofe[];

/**
 * Lagrer vunne trofeer. Et trofé som alt er vunnet, beholder tidspunktet det først ble vunnet, så
 * det er trygt å lagre det samme flere ganger, for eksempel fra to faner.
 */
export async function lagreTrofeer(profil: string, trofeer: Trofe[]) {
  if (!trofeer.length) return;
  const har = new Map((await alleTrofeer(profil)).map((t) => [t.id, t.tid]));
  await lagre(
    profil,
    TROFEER,
    trofeer.filter((t) => (har.get(t.id) ?? Infinity) > t.tid),
  );
}

/** Sikkerhetskopien: svarene og trofeene. Eldre kopier er bare listen med svar. */
export const eksporter = async (profil: string) => ({ svar: await alleSvar(profil), trofeer: await alleTrofeer(profil) });

/** Legger importerte svar til de som finnes. Svar med samme id overskrives, så import kan gjentas trygt. */
export async function importer(profil: string, data: unknown) {
  const kopi = Array.isArray(data) ? { svar: data, trofeer: [] } : (data as { svar?: unknown; trofeer?: unknown } | null);
  if (!kopi || !Array.isArray(kopi.svar)) throw new Error('Ukjent format');
  await lagre(profil, SVAR, kopi.svar.filter(erSvar));
  await lagreTrofeer(profil, (Array.isArray(kopi.trofeer) ? kopi.trofeer : []).filter(erTrofe));
}

/** Sletter all fremdrift og alle valg for profilen her. Det kontoen har på serveren, blir der. */
export async function slett(profil: string) {
  try {
    localStorage.removeItem(valgNavn(profil));
    localStorage.removeItem(synketNavn(profil));
  } catch {
    // Valgene er bare en bekvemmelighet.
  }
  await new Promise<void>((ok, feil) => {
    const foresporsel = indexedDB.deleteDatabase(dbNavn(profil));
    foresporsel.onsuccess = () => ok();
    foresporsel.onerror = () => feil(foresporsel.error);
  });
}

/**
 * `skrivTrekk`: vis feltet for å skrive trekk i stedet for å flytte brikker. `belonninger`: vis
 * rekke-figur, trofeer, kombo og feiringer (se «Belønninger» i GLOSSARY.md). `lyd`: spill lyder.
 *
 * Bare `niva` og `belonninger` hører til personen og synkroniseres med kontoen. De andre hører til
 * enheten (ADR 0010).
 */
export type Valg = { niva: number; farge: Farge; skrivTrekk: boolean; belonninger: boolean; lyd: boolean };
const STANDARDVALG: Valg = { niva: 1, farge: 'hvit', skrivTrekk: false, belonninger: true, lyd: true };

export function hentValg(profil: string): Valg {
  try {
    return { ...STANDARDVALG, ...JSON.parse(localStorage.getItem(valgNavn(profil)) ?? '{}') };
  } catch {
    return { ...STANDARDVALG };
  }
}

function skrivValg(profil: string, valg: Valg) {
  try {
    localStorage.setItem(valgNavn(profil), JSON.stringify(valg));
  } catch {
    // Valgene er bare en bekvemmelighet; treneren virker uten.
  }
}

const valgRad = ({ niva, belonninger }: Valg, tid: number): Rad => ({ id: VALG, tid, data: { niva, belonninger } });

export function lagreValg(profil: string, valg: Valg) {
  const for_ = hentValg(profil);
  skrivValg(profil, valg);
  const konto = kontoFor(profil);
  if (!konto || (for_.niva === valg.niva && for_.belonninger === valg.belonninger)) return;
  skriv(profil, [UTBOKS], (t) => t.objectStore(UTBOKS).put(utgaende(VALG, valgRad(valg, Date.now())))).then(
    () => planleggSending(profil),
    () => undefined,
  );
}

// Synkroniseringen. Bare én ting om gangen går mot serveren for hver profil, så sending, henting og
// sletting ikke går i beina på hverandre.
const koer = new Map<string, Promise<unknown>>();
function iKo<T>(profil: string, gjor: () => Promise<T>): Promise<T> {
  const neste = (koer.get(profil) ?? Promise.resolve()).catch(() => undefined).then(gjor);
  koer.set(profil, neste);
  return neste;
}

const tidtakere = new Map<string, ReturnType<typeof setTimeout>>();
// Profiler med noe i utboksen som ikke kom frem. De prøves igjen når nettet er tilbake.
const ventende = new Set<string>();

/** Sender utboksen litt senere, så mange svar etter hverandre går i én forespørsel. */
function planleggSending(profil: string, ms = 1000) {
  clearTimeout(tidtakere.get(profil));
  tidtakere.set(
    profil,
    setTimeout(() => {
      tidtakere.delete(profil);
      void iKo(profil, () => tomUtboks(profil));
    }, ms),
  );
}

/** Sender utboksen nå, for eksempel før utlogging. Gir true når alt har kommet frem. */
export function sendAlt(profil: string) {
  clearTimeout(tidtakere.get(profil));
  tidtakere.delete(profil);
  return iKo(profil, () => tomUtboks(profil));
}

if (typeof window !== 'undefined')
  window.addEventListener('online', () => {
    for (const profil of ventende) planleggSending(profil, 0);
  });

/** Sender alt i utboksen. Gir true når alt kom frem. Kjøres bare i køen. */
async function tomUtboks(profil: string): Promise<boolean> {
  const konto = kontoFor(profil);
  if (!konto) return false;
  const alle = ((await transaksjon<Utgaende[]>(profil, 'readonly', (l) => l.getAll(), UTBOKS)) ?? []) as Utgaende[];
  try {
    for (const samling of [SVAR, TROFEER, VALG] as const) {
      const rader = alle.filter((u) => u.samling === samling).map((u) => u.rad);
      if (rader.length) await sendRader(konto, VERKTOY, samling, rader);
    }
  } catch {
    ventende.add(profil);
    return false;
  }
  ventende.delete(profil);
  await skriv(profil, [UTBOKS], (t) => {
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

/** Legger alt profilen har her i utboksen, når den nettopp er koblet til en konto. */
async function leggAltIUtboks(profil: string) {
  const [svar, trofeer] = await Promise.all([alleSvar(profil), alleTrofeer(profil)]);
  const valg = hentValg(profil);
  await skriv(profil, [UTBOKS], (t) => {
    const boks = t.objectStore(UTBOKS);
    for (const s of svar) boks.put(utgaende(SVAR, somRad(s)));
    for (const x of trofeer) boks.put(utgaende(TROFEER, somRad(x)));
    // Tidspunkt 0: har kontoen valg fra før, er det de som gjelder.
    boks.put(utgaende(VALG, valgRad(valg, 0)));
  });
}

/** Bytter ut kopien her med det serveren har, og beholder det som er lagret her og ikke sendt ennå. */
const erstatt = (profil: string, svar: Svar[], trofeer: Trofe[]) =>
  skriv(profil, [SVAR, TROFEER, UTBOKS], (t) => {
    const venter = t.objectStore(UTBOKS).getAll();
    venter.onsuccess = () => {
      const usendt = venter.result as Utgaende[];
      for (const [navn, rader] of [
        [SVAR, svar],
        [TROFEER, trofeer],
      ] as const) {
        const lager = t.objectStore(navn);
        lager.clear();
        for (const r of rader) lager.put(r);
        for (const u of usendt) if (u.samling === navn) lager.put(u.rad.data);
      }
    };
  });

function brukValgFraServer(profil: string, data: unknown) {
  const { niva, belonninger } = (data ?? {}) as Partial<Valg>;
  skrivValg(profil, {
    ...hentValg(profil),
    ...(typeof niva === 'number' && { niva }),
    ...(typeof belonninger === 'boolean' && { belonninger }),
  });
}

async function hentFraServer(profil: string, konto: string): Promise<boolean> {
  try {
    if (localStorage.getItem(synketNavn(profil)) !== konto) await leggAltIUtboks(profil);
    if (!(await tomUtboks(profil))) return false;
    localStorage.setItem(synketNavn(profil), konto);
    const fra = await hentRader(konto, VERKTOY);
    const data = (rader: Rad[] | undefined) => (Array.isArray(rader) ? rader.map((r) => r?.data) : []);
    await erstatt(profil, data(fra[SVAR]).filter(erSvar), data(fra[TROFEER]).filter(erTrofe));
    const valg = fra[VALG]?.find((r) => r?.id === VALG);
    if (valg) brukValgFraServer(profil, valg.data);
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
export function synkroniser(profil: string): Promise<boolean> {
  const konto = kontoFor(profil);
  if (!konto) return Promise.resolve(false);
  const nokkel = `${profil}:${konto}`;
  let pagar = synket.get(nokkel);
  if (!pagar) {
    pagar = iKo(profil, () => hentFraServer(profil, konto));
    synket.set(nokkel, pagar);
    void pagar.then((ok) => {
      if (!ok) synket.delete(nokkel);
    });
  }
  return pagar;
}
