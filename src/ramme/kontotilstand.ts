// Innloggingen slik resten av appen ser den. Clerk lastes for seg etter at appen er tegnet (se clerk.tsx),
// og melder fra hit; ingen andre filer bruker Clerk direkte. Slik slipper de som aldri logger inn å laste
// Clerk før appen vises.

import { useSyncExternalStore } from 'react';

/**
 * `lastet`: Clerk vet om noen er logget inn. `konto`: id-en til kontoen som er logget inn i nettleseren.
 * `navn`: e-postadressen eller navnet, til å vise hvem som er logget inn.
 */
export type Kontotilstand = { lastet: boolean; konto?: string; navn?: string; fornavn?: string };

export type Kontohandlinger = {
  /** Åpner innloggingen. Er det ingen konto med adressen, lages en. */
  loggInn: () => void;
  loggUt: () => Promise<void>;
};

let tilstand: Kontotilstand = { lastet: false };
let handlinger: Kontohandlinger | null = null;
const lyttere = new Set<() => void>();

export function meldKonto(ny: Kontotilstand, nye: Kontohandlinger) {
  tilstand = ny;
  handlinger = nye;
  for (const lytt of lyttere) lytt();
}

/** Handlingene, når Clerk er lastet. */
export const kontohandlinger = () => handlinger;

const abonner = (lytt: () => void) => {
  lyttere.add(lytt);
  return () => lyttere.delete(lytt);
};

export const useKontotilstand = () => useSyncExternalStore(abonner, () => tilstand);
