import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tekst } from '../tekst';
import { Konto } from './konto';
import { rensNavn, useProfiler } from './profiler';

const t = tekst.profiler;

/** Forbokstaven i navnet, som et lite merke ved profilen. */
export function Forbokstav({ navn }: { navn: string }) {
  return (
    <span className="forbokstav" aria-hidden="true">
      {[...navn][0]?.toUpperCase() ?? '?'}
    </span>
  );
}

/** Knappen i toppen der brukeren ser hvem som er aktiv, bytter profil og lager nye. */
export function ProfilVelger() {
  const { profiler, aktiv, bytt, lag } = useProfiler();
  const [apen, setApen] = useState(false);
  const [nyttNavn, setNyttNavn] = useState('');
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

  const lukk = () => {
    setApen(false);
    setNyttNavn('');
  };

  return (
    <div className="profilvelger" ref={boks}>
      <button
        ref={knapp}
        type="button"
        className="profilknapp"
        aria-expanded={apen}
        aria-controls={panelId}
        aria-label={t.bytt(aktiv.navn)}
        onClick={() => setApen(!apen)}
      >
        <Forbokstav navn={aktiv.navn} />
        <span className="profilknapp-navn">{aktiv.navn}</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {apen && (
        <div className="profilpanel" id={panelId}>
          <p className="liten-tittel">{t.profil}</p>
          <ul className="profilliste">
            {profiler.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="profilvalg"
                  aria-current={p.id === aktiv.id}
                  onClick={() => {
                    bytt(p.id);
                    lukk();
                  }}
                >
                  <Forbokstav navn={p.navn} />
                  <span>{p.navn}</span>
                  {p.id === aktiv.id && (
                    <svg className="hake" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="5 12 10 17 19 7" />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <form
            className="nyprofil"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rensNavn(nyttNavn)) return;
              lag(nyttNavn);
              lukk();
            }}
          >
            <label className="felt">
              <span>{t.nyProfil}</span>
              <input
                value={nyttNavn}
                maxLength={40}
                placeholder={t.navnPlassholder}
                onChange={(e) => setNyttNavn(e.target.value)}
              />
            </label>
            <button type="submit" className="knapp liten" disabled={!rensNavn(nyttNavn)}>
              {t.lag}
            </button>
          </form>
          <Konto kompakt />
          <Link to="/innstillinger" className="profilpanel-lenke" onClick={lukk}>
            {t.administrer}
          </Link>
        </div>
      )}
    </div>
  );
}
