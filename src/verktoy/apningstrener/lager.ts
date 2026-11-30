// Åpningstrenerens lagringslag. All lagring går gjennom denne filen, slik at den kan
// byttes ut med en konto på en server senere (docs/adr/0002-lokal-lagring-uten-backend.md).
// Hver profil har sin egen database og sine egne valg (docs/adr/0007-lokale-profiler.md).

import type { Farge, Svar } from './logikk';

const SVAR = 'svar';

// Den første profilen bruker navnene fra før profilene fantes, så fremdriften som lå der blir med.
const STANDARD = 'standard';
const dbNavn = (profil: string) => (profil === STANDARD ? 'apningstrener' : `apningstrener.${profil}`);
const valgNavn = (profil: string) => (profil === STANDARD ? 'apningstrener.valg' : `apningstrener.${profil}.valg`);

function apne(profil: string): Promise<IDBDatabase> {
  return new Promise((ok, feil) => {
    const foresporsel = indexedDB.open(dbNavn(profil), 1);
    foresporsel.onupgradeneeded = () => foresporsel.result.createObjectStore(SVAR, { keyPath: 'id' });
    foresporsel.onsuccess = () => ok(foresporsel.result);
    foresporsel.onerror = () => feil(foresporsel.error);
  });
}

async function transaksjon<T>(
  profil: string,
  modus: IDBTransactionMode,
  gjor: (lager: IDBObjectStore) => IDBRequest<T> | void,
) {
  const db = await apne(profil);
  return new Promise<T | undefined>((ok, feil) => {
    const t = db.transaction(SVAR, modus);
    const foresporsel = gjor(t.objectStore(SVAR));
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

export const eksporter = alleSvar;

/** Legger importerte svar til de som finnes. Svar med samme id overskrives, så import kan gjentas trygt. */
export async function importer(profil: string, data: unknown) {
  if (!Array.isArray(data)) throw new Error('Ukjent format');
  const gyldige = data.filter((s): s is Svar => typeof s?.id === 'string' && typeof s?.epd === 'string');
  await transaksjon(profil, 'readwrite', (l) => gyldige.forEach((s) => l.put(s)));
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

/** `skrivTrekk`: vis feltet for å skrive trekk i stedet for å flytte brikker. */
export type Valg = { niva: number; farge: Farge; skrivTrekk: boolean };

export function hentValg(profil: string): Valg {
  try {
    return { niva: 1, farge: 'hvit', skrivTrekk: false, ...JSON.parse(localStorage.getItem(valgNavn(profil)) ?? '{}') };
  } catch {
    return { niva: 1, farge: 'hvit', skrivTrekk: false };
  }
}

export function lagreValg(profil: string, valg: Valg) {
  try {
    localStorage.setItem(valgNavn(profil), JSON.stringify(valg));
  } catch {
    // Valgene er bare en bekvemmelighet; treneren virker uten.
  }
}
