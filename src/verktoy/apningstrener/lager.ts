// Åpningstrenerens lagringslag. All lagring går gjennom denne filen, slik at den kan
// byttes ut med en konto på en server senere (docs/adr/0002-lokal-lagring-uten-backend.md).
// Hver profil har sin egen database og sine egne valg (docs/adr/0007-lokale-profiler.md).

import type { Farge, Svar } from './logikk';
import type { Trofe } from './trofeer';

const SVAR = 'svar';
const TROFEER = 'trofeer';

// Den første profilen bruker navnene fra før profilene fantes, så fremdriften som lå der blir med.
const STANDARD = 'standard';
const dbNavn = (profil: string) => (profil === STANDARD ? 'apningstrener' : `apningstrener.${profil}`);
const valgNavn = (profil: string) => (profil === STANDARD ? 'apningstrener.valg' : `apningstrener.${profil}.valg`);

function apne(profil: string): Promise<IDBDatabase> {
  return new Promise((ok, feil) => {
    // Versjon 2 la til trofeene. De ligger for seg, så svarene er som før.
    const foresporsel = indexedDB.open(dbNavn(profil), 2);
    foresporsel.onupgradeneeded = () => {
      const db = foresporsel.result;
      for (const navn of [SVAR, TROFEER]) if (!db.objectStoreNames.contains(navn)) db.createObjectStore(navn, { keyPath: 'id' });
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

export const alleSvar = async (profil: string) =>
  ((await transaksjon<Svar[]>(profil, 'readonly', (l) => l.getAll())) ?? []) as Svar[];

export const lagreSvar = (profil: string, svar: Svar) => transaksjon(profil, 'readwrite', (l) => void l.put(svar));

/** Sletter svarene med disse id-ene, for eksempel all fremdrift i én åpning med én farge. */
export const slettSvar = (profil: string, ider: string[]) =>
  transaksjon(profil, 'readwrite', (l) => ider.forEach((id) => l.delete(id)));

export const alleTrofeer = async (profil: string) =>
  ((await transaksjon<Trofe[]>(profil, 'readonly', (l) => l.getAll(), TROFEER)) ?? []) as Trofe[];

/**
 * Lagrer vunne trofeer. Et trofé som alt er vunnet, beholder tidspunktet det først ble vunnet, så
 * det er trygt å lagre det samme flere ganger, for eksempel fra to faner.
 */
export async function lagreTrofeer(profil: string, trofeer: Trofe[]) {
  if (!trofeer.length) return;
  const har = new Map((await alleTrofeer(profil)).map((t) => [t.id, t.tid]));
  const nye = trofeer.filter((t) => (har.get(t.id) ?? Infinity) > t.tid);
  if (nye.length) await transaksjon(profil, 'readwrite', (l) => nye.forEach((t) => l.put(t)), TROFEER);
}

/** Sikkerhetskopien: svarene og trofeene. Eldre kopier er bare listen med svar. */
export const eksporter = async (profil: string) => ({ svar: await alleSvar(profil), trofeer: await alleTrofeer(profil) });

/** Legger importerte svar til de som finnes. Svar med samme id overskrives, så import kan gjentas trygt. */
export async function importer(profil: string, data: unknown) {
  const kopi = Array.isArray(data) ? { svar: data, trofeer: [] } : (data as { svar?: unknown; trofeer?: unknown } | null);
  if (!kopi || !Array.isArray(kopi.svar)) throw new Error('Ukjent format');
  const gyldige = kopi.svar.filter((s): s is Svar => typeof s?.id === 'string' && typeof s?.epd === 'string');
  await transaksjon(profil, 'readwrite', (l) => gyldige.forEach((s) => l.put(s)));
  const trofeer = (Array.isArray(kopi.trofeer) ? kopi.trofeer : []).filter(
    (t): t is Trofe => typeof t?.id === 'string' && typeof t?.tid === 'number',
  );
  await lagreTrofeer(profil, trofeer);
}

/** Sletter all fremdrift og alle valg for profilen. */
export async function slett(profil: string) {
  try {
    localStorage.removeItem(valgNavn(profil));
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

export function lagreValg(profil: string, valg: Valg) {
  try {
    localStorage.setItem(valgNavn(profil), JSON.stringify(valg));
  } catch {
    // Valgene er bare en bekvemmelighet; treneren virker uten.
  }
}
