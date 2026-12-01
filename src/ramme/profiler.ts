// Profilene i verktøykassen. Rammen eier hvilke profiler som finnes og hvilken som er aktiv;
// hvert verktøy lagrer sine egne data for hver profil (docs/adr/0007-lokale-profiler.md).
// En profil kan være koblet til en konto (docs/adr/0010-frivillig-konto-med-clerk.md).

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { tekst } from '../tekst';
import { verktoy } from './verktoy';

/** `konto`: id-en til kontoen profilen er koblet til, hos Clerk. Uten den er profilen bare lokal. */
export type Profil = { id: string; navn: string; konto?: string };

/** Profilen som fantes før det fantes profiler. Verktøyene finner dataene sine fra den gang under denne id-en. */
const STANDARD = 'standard';
const PROFILER = 'sjakkverktoy.profiler';
const AKTIV = 'sjakkverktoy.aktivProfil';

const lesProfiler = (): Profil[] => {
  try {
    const lagret = JSON.parse(localStorage.getItem(PROFILER) ?? '[]');
    const gyldige = Array.isArray(lagret)
      ? lagret
          .filter((p): p is Profil => typeof p?.id === 'string' && typeof p?.navn === 'string')
          .map(({ id, navn, konto }) => (typeof konto === 'string' ? { id, navn, konto } : { id, navn }))
      : [];
    if (gyldige.length) return gyldige;
  } catch {
    // Faller tilbake til standardprofilen.
  }
  return [{ id: STANDARD, navn: tekst.profiler.standardnavn }];
};

/** Kontoen profilen er koblet til, for verktøyenes lagringslag, som ikke har profilene fra rammen. */
export const kontoFor = (profil: string) => lesProfiler().find((p) => p.id === profil)?.konto;

const lesAktiv = (profiler: Profil[]) => {
  let id: string | null = null;
  try {
    id = localStorage.getItem(AKTIV);
  } catch {
    // Faller tilbake til den første profilen.
  }
  return profiler.find((p) => p.id === id) ?? profiler[0];
};

function skriv(profiler: Profil[], aktiv: string) {
  try {
    localStorage.setItem(PROFILER, JSON.stringify(profiler));
    localStorage.setItem(AKTIV, aktiv);
  } catch {
    // Uten lagring virker profilene til siden lastes på nytt.
  }
}

const lagId = () =>
  typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

export const rensNavn = (navn: string) => navn.trim().replace(/\s+/g, ' ').slice(0, 40);

/**
 * Hva som skal skje når kontoen `konto` er logget inn. `profil` er profilen brukeren logget inn fra,
 * hvis innloggingen nettopp ble startet i denne nettleseren.
 *
 * - `koblet`: en profil er alt koblet til kontoen.
 * - `koble`: profilen det ble logget inn fra kobles til kontoen.
 * - `ny`: profilen det ble logget inn fra hører til en annen konto, så kontoen får en ny profil.
 * - `logg ut`: ingen profil hører til kontoen, og ingen logget inn nå, for eksempel fordi profilen
 *   er slettet. Da skal ikke kontoen kobles til en tilfeldig profil.
 */
export function profilForKonto(
  profiler: Profil[],
  profil: string | undefined,
  konto: string,
): { type: 'koblet' | 'koble'; id: string } | { type: 'ny' | 'logg ut' } {
  const koblet = profiler.find((p) => p.konto === konto);
  if (koblet) return { type: 'koblet', id: koblet.id };
  const fra = profiler.find((p) => p.id === profil);
  if (!fra) return { type: 'logg ut' };
  return fra.konto ? { type: 'ny' } : { type: 'koble', id: fra.id };
}

export type Profilene = {
  profiler: Profil[];
  aktiv: Profil;
  bytt: (id: string) => void;
  /** Lager en ny profil og bytter til den, eventuelt koblet til en konto. */
  lag: (navn: string, konto?: string) => void;
  /** Kobler profilen til kontoen, eller fra den uten `konto`. */
  koble: (id: string, konto?: string) => void;
  giNyttNavn: (id: string, navn: string) => void;
  /**
   * Sletter profilen og alt verktøyene har lagret for den her. Er det den siste profilen, kommer en ny,
   * tom profil i stedet; det skjer når den siste profilen logges ut.
   */
  slett: (id: string) => Promise<void>;
};

export const ProfilKontekst = createContext<Profilene | null>(null);

export function useProfiler(): Profilene {
  const verdi = useContext(ProfilKontekst);
  if (!verdi) throw new Error('useProfiler brukes utenfor rammen');
  return verdi;
}

export function useProfilene(): Profilene {
  const [tilstand, setTilstand] = useState(() => {
    const profiler = lesProfiler();
    return { profiler, aktiv: lesAktiv(profiler).id };
  });

  // Bytter brukeren profil i en annen fane, følger denne fanen med.
  useEffect(() => {
    const lytt = (e: StorageEvent) => {
      if (e.key !== PROFILER && e.key !== AKTIV) return;
      const profiler = lesProfiler();
      setTilstand({ profiler, aktiv: lesAktiv(profiler).id });
    };
    window.addEventListener('storage', lytt);
    return () => window.removeEventListener('storage', lytt);
  }, []);

  const sett = useCallback((profiler: Profil[], aktiv: string) => {
    skriv(profiler, aktiv);
    setTilstand({ profiler, aktiv });
  }, []);

  const { profiler } = tilstand;
  const aktiv = profiler.find((p) => p.id === tilstand.aktiv) ?? profiler[0];

  const bytt = useCallback((id: string) => sett(profiler, id), [profiler, sett]);
  const lag = useCallback(
    (navn: string, konto?: string) => {
      const ny: Profil = { id: lagId(), navn: rensNavn(navn) || tekst.profiler.standardnavn, ...(konto ? { konto } : {}) };
      sett([...profiler, ny], ny.id);
    },
    [profiler, sett],
  );
  const giNyttNavn = useCallback(
    (id: string, navn: string) => {
      const renset = rensNavn(navn);
      if (renset) sett(profiler.map((p) => (p.id === id ? { ...p, navn: renset } : p)), aktiv.id);
    },
    [profiler, aktiv.id, sett],
  );
  const koble = useCallback(
    (id: string, konto?: string) =>
      sett(
        profiler.map((p) => (p.id === id ? (konto ? { ...p, konto } : { id: p.id, navn: p.navn }) : p)),
        aktiv.id,
      ),
    [profiler, aktiv.id, sett],
  );
  const slett = useCallback(
    async (id: string) => {
      const igjen = profiler.filter((p) => p.id !== id);
      if (!igjen.length) igjen.push({ id: lagId(), navn: tekst.profiler.standardnavn });
      // Byttes det bort fra profilen først, slipper verktøyet den før dataene slettes.
      sett(igjen, aktiv.id === id ? igjen[0].id : aktiv.id);
      await Promise.all(verktoy.map((v) => v.slett(id)));
    },
    [profiler, aktiv.id, sett],
  );

  return useMemo(
    () => ({ profiler, aktiv, bytt, lag, koble, giNyttNavn, slett }),
    [profiler, aktiv, bytt, lag, koble, giNyttNavn, slett],
  );
}
