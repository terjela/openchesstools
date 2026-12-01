// Fremdriften i denne nettleseren (docs/adr/0012-en-fremdrift-per-nettleser.md). Uten innlogging er den
// bare her. Er nettleseren logget inn, er den koblet til kontoen, og det som ligger her er en kopi av det
// kontoen har (docs/adr/0010-frivillig-konto-med-clerk.md). Verktøyene lagrer sine egne data; rammen
// holder bare styr på hvilken konto fremdriften er koblet til.

import { useSyncExternalStore } from 'react';
import { verktoy } from './verktoy';

/**
 * `id`: navnet verktøyene lagrer under. Det er `standard`, eller id-en til profilen som ble beholdt da
 * profilene ble fjernet, så fremdriften fra før blir med uten flytting.
 * `konto`: id-en til kontoen fremdriften er koblet til, hos Clerk. Uten den er fremdriften bare her.
 */
export type Lagring = { id: string; konto?: string };

const NOKKEL = 'sjakkverktoy.lagring';
const STANDARD = 'standard';
// Fra da det fantes flere profiler i nettleseren (ADR 0007, erstattet av ADR 0012).
const PROFILER = 'sjakkverktoy.profiler';
const AKTIV = 'sjakkverktoy.aktivProfil';

const lesJson = (nokkel: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(nokkel) ?? 'null');
  } catch {
    return null;
  }
};

const somLagring = (v: unknown): Lagring | null => {
  const { id, konto } = (v ?? {}) as Partial<Lagring>;
  if (typeof id !== 'string' || !id) return null;
  return typeof konto === 'string' && konto ? { id, konto } : { id };
};

/**
 * Fremdriften fra da det fantes profiler: den profilen som var koblet til en konto, ellers den som var i
 * bruk. De andre profilenes data blir liggende i nettleseren, men vises ikke lenger.
 */
export function fraProfiler(profiler: unknown, aktiv: string | null): Lagring {
  const liste = (Array.isArray(profiler) ? profiler : []).map(somLagring).filter((p): p is Lagring => p !== null);
  const iBruk = liste.find((p) => p.id === aktiv);
  return (iBruk?.konto ? iBruk : liste.find((p) => p.konto)) ?? iBruk ?? liste[0] ?? { id: STANDARD };
}

function les(): Lagring {
  const lagret = somLagring(lesJson(NOKKEL));
  if (lagret) return lagret;
  let aktiv: string | null = null;
  try {
    aktiv = localStorage.getItem(AKTIV);
  } catch {
    // Uten lagring finnes det ingen profiler fra før.
  }
  const ny = fraProfiler(lesJson(PROFILER), aktiv);
  skriv(ny);
  return ny;
}

function skriv({ id, konto }: Lagring) {
  try {
    localStorage.setItem(NOKKEL, JSON.stringify(konto ? { id, konto } : { id }));
  } catch {
    // Uten lagring gjelder det til siden lastes på nytt.
  }
}

/** `runde` øker når fremdriften her er slettet, så verktøyene bygges på nytt og ikke viser den gamle. */
type Tilstand = Lagring & { runde: number };
let naa: Tilstand = { ...(typeof localStorage === 'undefined' ? { id: STANDARD } : les()), runde: 0 };
const lyttere = new Set<() => void>();

function sett(ny: Tilstand) {
  naa = ny;
  skriv(ny);
  for (const lytt of lyttere) lytt();
}

// Logges det inn eller ut i en annen fane, følger denne med.
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== NOKKEL) return;
    naa = { ...(somLagring(lesJson(NOKKEL)) ?? { id: naa.id }), runde: naa.runde + 1 };
    for (const lytt of lyttere) lytt();
  });

/** Navnet verktøyenes lagringslag lagrer under. */
export const lagringsId = () => naa.id;
/** Kontoen fremdriften er koblet til, for verktøyenes lagringslag. */
export const kontoNaa = () => naa.konto;

/** Kobler fremdriften til kontoen, eller fra den uten `konto`. Fremdriften her blir liggende. */
export const koble = (konto?: string) => sett({ id: naa.id, ...(konto && { konto }), runde: naa.runde });

/** Sletter alt verktøyene har lagret i denne nettleseren. Det kontoen har på serveren, blir der. */
export async function slettHer() {
  await Promise.all(verktoy.map((v) => v.slett()));
  sett({ ...naa, runde: naa.runde + 1 });
}

const abonner = (lytt: () => void) => {
  lyttere.add(lytt);
  return () => lyttere.delete(lytt);
};

/** Fremdriften her. `runde` endres når den er slettet eller endret i en annen fane. */
export const useLagring = (): Readonly<Tilstand> => useSyncExternalStore(abonner, () => naa);
