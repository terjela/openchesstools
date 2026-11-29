// Profilene i verktøykassen. Rammen eier hvilke profiler som finnes og hvilken som er aktiv;
// hvert verktøy lagrer sine egne data for hver profil (docs/adr/0007-lokale-profiler.md).

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { tekst } from '../tekst';
import { verktoy } from './verktoy';

export type Profil = { id: string; navn: string };

/** Profilen som fantes før det fantes profiler. Verktøyene finner dataene sine fra den gang under denne id-en. */
const STANDARD = 'standard';
const PROFILER = 'sjakkverktoy.profiler';
const AKTIV = 'sjakkverktoy.aktivProfil';

const lesProfiler = (): Profil[] => {
  try {
    const lagret = JSON.parse(localStorage.getItem(PROFILER) ?? '[]');
    const gyldige = Array.isArray(lagret)
      ? lagret.filter((p): p is Profil => typeof p?.id === 'string' && typeof p?.navn === 'string')
      : [];
    if (gyldige.length) return gyldige;
  } catch {
    // Faller tilbake til standardprofilen.
  }
  return [{ id: STANDARD, navn: tekst.profiler.standardnavn }];
};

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

export type Profilene = {
  profiler: Profil[];
  aktiv: Profil;
  bytt: (id: string) => void;
  /** Lager en ny profil og bytter til den. */
  lag: (navn: string) => void;
  giNyttNavn: (id: string, navn: string) => void;
  /** Sletter profilen og alt verktøyene har lagret for den. Den siste profilen kan ikke slettes. */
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
    (navn: string) => {
      const ny = { id: lagId(), navn: rensNavn(navn) || tekst.profiler.standardnavn };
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
  const slett = useCallback(
    async (id: string) => {
      if (profiler.length < 2) return;
      const igjen = profiler.filter((p) => p.id !== id);
      // Byttes det bort fra profilen først, slipper verktøyet den før dataene slettes.
      sett(igjen, aktiv.id === id ? igjen[0].id : aktiv.id);
      await Promise.all(verktoy.map((v) => v.slett(id)));
    },
    [profiler, aktiv.id, sett],
  );

  return useMemo(
    () => ({ profiler, aktiv, bytt, lag, giNyttNavn, slett }),
    [profiler, aktiv, bytt, lag, giNyttNavn, slett],
  );
}
