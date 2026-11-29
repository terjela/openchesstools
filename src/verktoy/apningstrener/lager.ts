// Åpningstrenerens lagringslag. All lagring går gjennom denne filen, slik at den kan
// byttes ut med en konto på en server senere (docs/adr/0002-lokal-lagring-uten-backend.md).

import type { Farge, Svar } from './logikk';

const DB = 'apningstrener';
const SVAR = 'svar';

function apne(): Promise<IDBDatabase> {
  return new Promise((ok, feil) => {
    const foresporsel = indexedDB.open(DB, 1);
    foresporsel.onupgradeneeded = () => foresporsel.result.createObjectStore(SVAR, { keyPath: 'id' });
    foresporsel.onsuccess = () => ok(foresporsel.result);
    foresporsel.onerror = () => feil(foresporsel.error);
  });
}

async function transaksjon<T>(modus: IDBTransactionMode, gjor: (lager: IDBObjectStore) => IDBRequest<T> | void) {
  const db = await apne();
  return new Promise<T | undefined>((ok, feil) => {
    const t = db.transaction(SVAR, modus);
    const foresporsel = gjor(t.objectStore(SVAR));
    t.oncomplete = () => ok(foresporsel ? foresporsel.result : undefined);
    t.onerror = () => feil(t.error);
  });
}

export const alleSvar = async () => ((await transaksjon<Svar[]>('readonly', (l) => l.getAll())) ?? []) as Svar[];

export const lagreSvar = (svar: Svar) => transaksjon('readwrite', (l) => void l.put(svar));

export const eksporter = alleSvar;

/** Legger importerte svar til de som finnes. Svar med samme id overskrives, så import kan gjentas trygt. */
export async function importer(data: unknown) {
  if (!Array.isArray(data)) throw new Error('Ukjent format');
  const gyldige = data.filter((s): s is Svar => typeof s?.id === 'string' && typeof s?.epd === 'string');
  await transaksjon('readwrite', (l) => gyldige.forEach((s) => l.put(s)));
}

export type Valg = { niva: number; farge: Farge };
const VALG = 'apningstrener.valg';

export function hentValg(): Valg {
  try {
    return { niva: 1, farge: 'hvit', ...JSON.parse(localStorage.getItem(VALG) ?? '{}') };
  } catch {
    return { niva: 1, farge: 'hvit' };
  }
}

export function lagreValg(valg: Valg) {
  try {
    localStorage.setItem(VALG, JSON.stringify(valg));
  } catch {
    // Valgene er bare en bekvemmelighet; treneren virker uten.
  }
}
