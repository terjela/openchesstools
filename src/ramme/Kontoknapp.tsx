import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tekst } from '../tekst';
import { INNSTILLINGER } from './adresser';
import { harInnlogging, Konto } from './konto';
import { useKontotilstand } from './kontotilstand';

/** Forbokstaven i navnet, som et lite merke for kontoen. */
function Forbokstav({ navn }: { navn: string }) {
  return (
    <span className="forbokstav" aria-hidden="true">
      {[...navn][0]?.toUpperCase() ?? '?'}
    </span>
  );
}

/** En person, for knappen når ingen er logget inn. */
function Person() {
  return (
    <span className="forbokstav person" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
      </svg>
    </span>
  );
}

/**
 * Knappen i toppen for kontoen: hvem som er logget inn, eller at ingen er det. Den åpner et lite panel
 * der man logger inn og ut. Uten innlogging på nettstedet vises den ikke.
 */
export function Kontoknapp() {
  const t = tekst.konto;
  const { konto, navn, fornavn } = useKontotilstand();
  const [apen, setApen] = useState(false);
  const boks = useRef<HTMLDivElement>(null);
  const knapp = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!apen) return;
    const utenfor = (e: PointerEvent) => {
      if (!boks.current?.contains(e.target as Node)) setApen(false);
    };
    const tast = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setApen(false);
      knapp.current?.focus();
    };
    document.addEventListener('pointerdown', utenfor);
    document.addEventListener('keydown', tast);
    return () => {
      document.removeEventListener('pointerdown', utenfor);
      document.removeEventListener('keydown', tast);
    };
  }, [apen]);

  if (!harInnlogging) return null;
  const vist = konto ? (fornavn ?? navn ?? '') : '';

  return (
    <div className="kontovelger" ref={boks}>
      <button
        ref={knapp}
        type="button"
        className="kontoknapp"
        aria-expanded={apen}
        aria-controls={panelId}
        aria-label={konto ? t.knapp(navn ?? fornavn) : t.knappUtlogget}
        onClick={() => setApen(!apen)}
      >
        {konto && vist ? <Forbokstav navn={vist} /> : <Person />}
        <span className="kontoknapp-navn">{konto ? vist || t.tittel : t.loggInn}</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {apen && (
        <div className="kontopanel" id={panelId}>
          <p className="liten-tittel">{t.tittel}</p>
          <Konto kompakt />
          <Link to={INNSTILLINGER} className="kontopanel-lenke" onClick={() => setApen(false)}>
            {tekst.ramme.innstillinger}
          </Link>
        </div>
      )}
    </div>
  );
}
