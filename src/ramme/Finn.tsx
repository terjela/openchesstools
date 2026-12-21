import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { tekst } from '../tekst';
import { finnVerktoy } from './finn';
import { Motiv } from './Plakat';
import { FASER, verktoy } from './verktoy';

/**
 * Knappen i toppen som finner et verktøy, uansett hvor mange de blir. Den åpner alle verktøyene, gruppert
 * etter når de er til hjelp, med et søk øverst. Skriver man ruta til et verktøy (a3) og trykker Enter, er man
 * der. «/» åpner den fra tastaturet.
 */
export function Finn() {
  const t = tekst.finn;
  const dialog = useRef<HTMLDialogElement>(null);
  const [apen, setApen] = useState(false);
  const [sok, setSok] = useState('');
  const [valgt, setValgt] = useState(0);
  const navigate = useNavigate();
  const sti = useLocation().pathname.split('/')[1];
  const id = useId();

  const apne = () => {
    setSok('');
    setValgt(0);
    setApen(true);
  };

  useEffect(() => {
    if (apen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [apen]);

  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
      // Har siden alt en dialog oppe, eller tatt hele skjermen, er det den som gjelder.
      if (document.querySelector('dialog[open]') || 'fullskjerm' in document.documentElement.dataset) return;
      e.preventDefault();
      apne();
    };
    window.addEventListener('keydown', tast);
    return () => window.removeEventListener('keydown', tast);
  }, []);

  const treff = finnVerktoy(verktoy, sok);
  // Uten søk står verktøyene i gruppene sine; piltastene følger rekkefølgen på skjermen.
  const vist = sok.trim() ? treff : FASER.flatMap((f) => treff.filter((v) => v.fase === f));
  const grupper = sok.trim()
    ? [{ navn: null, verktoy: vist }]
    : FASER.map((f) => ({ navn: tekst.hjem.faser[f], verktoy: vist.filter((v) => v.fase === f) })).filter((g) => g.verktoy.length);

  return (
    <>
      <button type="button" className="finn-knapp" aria-haspopup="dialog" aria-label={t.knapp} onClick={apne}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4">
          <circle cx="7.5" cy="7.5" r="5.5" />
          <path d="M11.5 11.5L17 17" />
        </svg>
        <span className="finn-knapp-tekst">{t.knapp}</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      <dialog
        ref={dialog}
        className="finn"
        aria-label={t.tittel}
        onClose={() => setApen(false)}
        onClick={(e) => e.target === dialog.current && setApen(false)}
        // Verktøyene bak lytter på piltaster og mellomrom i vinduet. De skal ikke merke det som skrives her.
        onKeyDown={(e) => e.stopPropagation()}
      >
        {apen && (
          <div className="finn-inn">
            <form
              className="finn-sok"
              onSubmit={(e) => {
                e.preventDefault();
                const v = vist[valgt];
                if (!v) return;
                setApen(false);
                navigate(`/${v.sti}`);
              }}
            >
              <input
                autoFocus
                type="text"
                value={sok}
                placeholder={t.plass}
                aria-label={t.felt}
                role="combobox"
                aria-expanded="true"
                aria-controls={`${id}-liste`}
                aria-activedescendant={vist[valgt] && `${id}-${vist[valgt].id}`}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => {
                  setSok(e.target.value);
                  setValgt(0);
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                  e.preventDefault();
                  if (vist.length) setValgt((n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + vist.length) % vist.length);
                }}
              />
              <button type="button" className="finn-lukk" aria-label={t.lukk} onClick={() => setApen(false)}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2.4">
                  <path d="M2 2l14 14M16 2L2 16" />
                </svg>
              </button>
            </form>
            <div id={`${id}-liste`} role="listbox" aria-label={tekst.hjem.verktoy} className="finn-liste">
              {grupper.map((g) => (
                <div key={g.navn ?? ''} role="group" aria-label={g.navn ?? undefined}>
                  {g.navn && <p className="finn-gruppe">{g.navn}</p>}
                  {g.verktoy.map((v) => {
                    const nr = vist.indexOf(v);
                    return (
                      <Link
                        key={v.id}
                        id={`${id}-${v.id}`}
                        role="option"
                        aria-selected={nr === valgt}
                        aria-current={v.sti === sti ? 'page' : undefined}
                        to={`/${v.sti}`}
                        className="finn-treff"
                        onPointerMove={() => setValgt(nr)}
                        onClick={() => setApen(false)}
                      >
                        <span className={`finn-bilde plakat-${v.farge}`}>
                          <Motiv farge={v.farge}>
                            <v.Motiv />
                          </Motiv>
                        </span>
                        <span className="finn-tekst">
                          <strong>{v.navn}</strong>
                          {v.beskrivelse}
                        </span>
                        <span className="rute" aria-label={t.rute(v.rute)}>
                          {v.rute}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ))}
              {vist.length === 0 && <p className="finn-ingen">{t.ingen}</p>}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
