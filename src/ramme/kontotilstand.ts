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
  /** Et kortlivet token som viser serveren hvem som er logget inn, eller null uten innlogging. */
  token: () => Promise<string | null>;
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

/**
 * Innloggingen når Clerk vet om noen er logget inn, eller slik den er etter `ms` millisekunder. Clerk
 * lastes etter appen, så den som vil snakke med serveren rett etter start, må vente litt.
 */
export function ventPaKonto(ms = 10_000): Promise<Kontotilstand> {
  if (tilstand.lastet) return Promise.resolve(tilstand);
  return new Promise((ok) => {
    const ferdig = () => {
      clearTimeout(tidsfrist);
      lyttere.delete(sjekk);
      ok(tilstand);
    };
    const sjekk = () => {
      if (tilstand.lastet) ferdig();
    };
    const tidsfrist = setTimeout(ferdig, ms);
    lyttere.add(sjekk);
  });
}

/** Venter til Clerk melder at ingen er logget inn, for eksempel etter utlogging, eller i høyst `ms` millisekunder. */
export function ventPaUtlogging(ms = 5_000): Promise<void> {
  if (!tilstand.konto) return Promise.resolve();
  return new Promise((ok) => {
    const ferdig = () => {
      clearTimeout(tidsfrist);
      lyttere.delete(sjekk);
      ok();
    };
    const sjekk = () => {
      if (!tilstand.konto) ferdig();
    };
    const tidsfrist = setTimeout(ferdig, ms);
    lyttere.add(sjekk);
  });
}

const abonner = (lytt: () => void) => {
  lyttere.add(lytt);
  return () => lyttere.delete(lytt);
};

export const useKontotilstand = () => useSyncExternalStore(abonner, () => tilstand);
