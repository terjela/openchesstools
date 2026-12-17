import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { SPRAK, type Sprak, settSprak, tekst, useSprak } from '../tekst';
import { INNSTILLINGER, PERSONVERN, nyAdresse } from './adresser';
import { FLAGG } from './Flagg';
import { Innlogging, Konto } from './konto';
import { Logo } from './Logo';
import { Kontoknapp } from './Kontoknapp';
import { slettHer, useLagring } from './lagring';
import { brukNyVersjon, useNyVersjon } from './pwa';
import { type Temavalg, settTema, useTema, useTemavalg } from './tema';
import { useIkkeIndekser, useSideinfo, useTittel } from './tittel';
import { verktoy } from './verktoy';

const Personvern = lazy(() => import('./Personvern'));

export function Ramme() {
  // Rammen tegnes på nytt når språket byttes, og alt under den med den.
  useSprak();
  // Verktøyene bygges på nytt når fremdriften byttes ut: ved innlogging, utlogging og sletting.
  const lagring = useLagring();
  const lagringsnokkel = `${lagring.id}:${lagring.konto ?? ''}:${lagring.runde}`;
  const forside = useLocation().pathname === '/';
  useSideinfo();
  return (
    <>
      <Innlogging />
      <div className="ramme">
        <header className="topp">
          <div className="topp-inn">
            <Link to="/" className="merke">
              <Logo />
              <span className="merke-navn">{tekst.navn}</span>
            </Link>
            <Faner />
            {forside && <Flaggvalg />}
            <Kontoknapp />
            <Temaknapp />
            <Link to={INNSTILLINGER} className="ikonknapp" aria-label={tekst.ramme.innstillinger}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="17" x2="20" y2="17" />
                <circle cx="9" cy="7" r="2.5" fill="var(--flate)" />
                <circle cx="15" cy="17" r="2.5" fill="var(--flate)" />
              </svg>
            </Link>
          </div>
        </header>

        <main className="innhold">
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Hjem />} />
              <Route path={INNSTILLINGER} element={<Innstillinger />} />
              <Route path={PERSONVERN} element={<Personvern />} />
              {verktoy.map((v) => (
                <Route key={v.id} path={`/${v.sti}/*`} element={<v.Komponent key={lagringsnokkel} />} />
              ))}
              <Route path="*" element={<IkkeFunnet />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="bunn">
          <div className="bunn-inn">
            {tekst.ramme.bunntekst} <Link to={PERSONVERN}>{tekst.personvern.lenke}</Link>
          </div>
        </footer>
      </div>
      <NyVersjon />
    </>
  );
}

/**
 * Adresser appen ikke kjenner. De gamle norske adressene sendes videre til de nye (public/_redirects gjør det
 * samme på nettet), resten får en side som sier at den ikke finnes, og som ikke skal i søk.
 */
function IkkeFunnet() {
  const { pathname, search, hash } = useLocation();
  const ny = nyAdresse(pathname);
  if (ny) return <Navigate to={ny + search + hash} replace />;
  return <IkkeFunnetSide />;
}

function IkkeFunnetSide() {
  const t = tekst.ikkeFunnet;
  useTittel(t.tittel);
  useIkkeIndekser();
  return (
    <div className="smal">
      <h1 className="tittel">{t.tittel}</h1>
      <p>{t.forklaring}</p>
      <div className="knapperad">
        <Link to="/" className="knapp">
          {t.tilForsiden}
        </Link>
      </div>
    </div>
  );
}

/** Sier fra når en ny versjon er lastet ned (pwa.ts). Den tas ikke i bruk av seg selv, så ingen mister en økt. */
function NyVersjon() {
  const ny = useNyVersjon();
  if (!ny) return null;
  return (
    <div className="ny-versjon" role="status">
      <span>{tekst.ramme.nyVersjon}</span>
      <button type="button" className="knapp liten" onClick={brukNyVersjon}>
        {tekst.ramme.lastInnPaNytt}
      </button>
    </div>
  );
}

function Hjem() {
  const t = tekst.hjem;
  useTittel();
  return (
    <div className="hjem">
      <section className="hjem-intro">
        <p className="stikk">{t.stikktittel}</p>
        <h1 className="stor-tittel">{t.tittel}</h1>
        <p className="ingress">{t.ingress}</p>
        <div className="knapperad">
          <Link to={`/${verktoy[0].sti}`} className="knapp">
            {t.start}
          </Link>
        </div>
      </section>
      <section>
        <h2 className="seksjonstittel">{t.tilgjengelig}</h2>
        <div className="kortnett">
          {verktoy.map((v) => (
            <Link key={v.id} to={`/${v.sti}`} className="kort verktoykort">
              <h3>{v.navn}</h3>
              <p>{v.beskrivelse}</p>
              <span className="kort-lenke">
                {t.apne} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      {/* Planlagte verktøy er ren tekst, ikke kort: de skal ikke se klikkbare ut. */}
      <section>
        <h2 className="liten-tittel">{t.planlagt}</h2>
        <ul className="planlagte">
          {t.planlagte.map((p) => (
            <li key={p.navn}>
              <span className="merkelapp noytral">{t.kommer}</span>
              <span>
                <strong>{p.navn}.</strong> {p.beskrivelse}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Innstillinger() {
  const t = tekst.innstillinger;
  const lagring = useLagring();
  const fil = useRef<HTMLInputElement>(null);
  const [melding, setMelding] = useState('');
  const [sletter, setSletter] = useState(false);
  useTittel(tekst.ramme.innstillinger);
  // Innstillingene er de samme for alle og hører ikke hjemme i søk.
  useIkkeIndekser();

  const eksporter = async () => {
    const data: Record<string, unknown> = {};
    for (const v of verktoy) data[v.id] = await v.eksporter();
    const lenke = document.createElement('a');
    lenke.href = URL.createObjectURL(new Blob([JSON.stringify({ versjon: 1, data })], { type: 'application/json' }));
    lenke.download = `openchesstools-${new Date().toISOString().slice(0, 10)}.json`;
    lenke.click();
    URL.revokeObjectURL(lenke.href);
  };

  const importer = async (valgt: File | undefined) => {
    if (!valgt) return;
    try {
      const { data } = JSON.parse(await valgt.text());
      for (const v of verktoy) if (data[v.id] !== undefined) await v.importer(data[v.id]);
      setMelding(t.importert);
    } catch {
      setMelding(t.importFeil);
    }
  };

  return (
    <div className="smal">
      <h1 className="tittel">{t.tittel}</h1>
      <Sprakvalg />
      <Temavalget />
      <Konto />
      <Suspense fallback={null}>
        {verktoy.map((v) => v.Innstillinger && <v.Innstillinger key={`${v.id}-${lagring.runde}`} />)}
      </Suspense>
      <section className="kort">
        <h2>{t.sikkerhetskopi}</h2>
        <p>{lagring.konto ? t.forklaringKonto : t.forklaring}</p>
        <div className="knapperad">
          <button type="button" className="knapp" onClick={eksporter}>
            {t.eksporter}
          </button>
          <button type="button" className="knapp sekundar" onClick={() => fil.current?.click()}>
            {t.importer}
          </button>
          <input ref={fil} type="file" accept="application/json" hidden onChange={(e) => importer(e.target.files?.[0])} />
        </div>
        {/* Uten konto er dette den eneste fremdriften, så den kan slettes her. Med konto er den en kopi. */}
        {!lagring.konto &&
          (sletter ? (
            <div className="bekreft-sletting" role="group" aria-label={t.slettHer}>
              <p>{t.slettHerSporsmal}</p>
              <div className="knapperad">
                <button
                  type="button"
                  className="knapp liten fare"
                  onClick={async () => {
                    await slettHer();
                    setSletter(false);
                    setMelding(t.slettetHer);
                  }}
                >
                  {t.slettHer}
                </button>
                <button type="button" className="knapp liten sekundar" autoFocus onClick={() => setSletter(false)}>
                  {t.avbryt}
                </button>
              </div>
            </div>
          ) : (
            <div className="knapperad">
              <button type="button" className="knapp liten fare-dempet" onClick={() => setSletter(true)}>
                {t.slettHer}
              </button>
            </div>
          ))}
        <p role="status">{melding}</p>
      </section>
    </div>
  );
}

/**
 * Fanene i toppen. På smale skjermer får de ikke alltid plass og ruller sidelengs (index.css), så
 * den aktive fanen rulles frem hver gang siden, språket eller bredden endres. Ellers kan den ligge
 * skjult utenfor kanten.
 */
function Faner() {
  const nav = useRef<HTMLElement>(null);
  const sti = useLocation().pathname;
  const sprak = useSprak();
  useLayoutEffect(() => {
    const rull = () => {
      const n = nav.current;
      const aktiv = n?.querySelector<HTMLElement>('.fane.active');
      if (!n || !aktiv) return;
      // Ikke scrollIntoView: den kan også rulle selve siden. Litt ekstra, så fokusrammen får plass.
      const fane = aktiv.getBoundingClientRect();
      const fra = fane.left - n.getBoundingClientRect().left + n.scrollLeft - 4;
      const til = fra + fane.width + 8;
      if (fra < n.scrollLeft) n.scrollLeft = fra;
      else if (til > n.scrollLeft + n.clientWidth) n.scrollLeft = til - n.clientWidth;
    };
    rull();
    // Bredden på fanene endres når skriftene er lastet.
    void document.fonts?.ready.then(rull);
    window.addEventListener('resize', rull);
    return () => window.removeEventListener('resize', rull);
  }, [sti, sprak]);
  return (
    <nav ref={nav} aria-label={tekst.hjem.verktoy} className="topp-nav">
      {verktoy.map((v) => (
        <NavLink key={v.id} to={`/${v.sti}`} className="fane">
          {v.navn}
        </NavLink>
      ))}
    </nav>
  );
}

/**
 * Språkvalget i toppen av forsiden: ett flagg per språk, så den som ikke forstår språket som er valgt,
 * finner frem. På smale skjermer vises bare flagget for språket man kan bytte til (index.css), så
 * fanene får plass.
 */
function Flaggvalg() {
  const valgt = useSprak();
  return (
    <div className="flaggvalg" role="group" aria-label={valgt === 'en' ? 'Language' : `${tekst.innstillinger.sprak} · Language`}>
      {(Object.entries(SPRAK) as [Sprak, (typeof SPRAK)[Sprak]][]).map(([kode, s]) => {
        const Flagg = FLAGG[kode];
        return (
          <button
            key={kode}
            type="button"
            className="flaggknapp"
            lang={s.kode}
            aria-label={s.sprakNavn}
            title={s.sprakNavn}
            aria-pressed={kode === valgt}
            onClick={() => settSprak(kode)}
          >
            <Flagg />
          </button>
        );
      })}
    </div>
  );
}

function Sprakvalg() {
  const t = tekst.innstillinger;
  const valgt = useSprak();
  return (
    <section className="kort">
      {/* «Language» står ved siden av, så den som ikke forstår språket som er valgt, finner frem. */}
      <h2 id="sprak-tittel">
        {t.sprak}
        {valgt !== 'en' && <span lang="en"> · Language</span>}
      </h2>
      <select
        className="sprakvalg"
        value={valgt}
        aria-labelledby="sprak-tittel"
        aria-describedby="sprak-hjelp"
        onChange={(e) => settSprak(e.target.value as Sprak)}
      >
        {Object.entries(SPRAK).map(([kode, s]) => (
          <option key={kode} value={kode} lang={s.kode}>
            {s.sprakNavn}
          </option>
        ))}
      </select>
      <p id="sprak-hjelp" className="dempet">
        {t.sprakHjelp}
      </p>
    </section>
  );
}

/** Bytter mellom lyst og mørkt tema. Å følge enheten igjen velges i innstillingene. */
function Temaknapp() {
  const tema = useTema();
  const tekstNa = tema === 'mork' ? tekst.ramme.tilLyst : tekst.ramme.tilMorkt;
  return (
    <button
      type="button"
      className="ikonknapp temaknapp"
      aria-label={tekstNa}
      title={tekstNa}
      onClick={() => settTema(tema === 'mork' ? 'lys' : 'mork')}
    >
      {tema === 'mork' ? (
        // En sol: trykk for lyst.
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        // En måne: trykk for mørkt.
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.5 14.1A8.5 8.5 0 1 1 9.9 3.5a6.8 6.8 0 0 0 10.6 10.6z" />
        </svg>
      )}
    </button>
  );
}

function Temavalget() {
  const t = tekst.innstillinger;
  const valgt = useTemavalg();
  return (
    <section className="kort">
      <h2 id="tema-tittel">{t.tema}</h2>
      <select
        className="sprakvalg"
        value={valgt}
        aria-labelledby="tema-tittel"
        aria-describedby="tema-hjelp"
        onChange={(e) => settTema(e.target.value as Temavalg)}
      >
        {(['system', 'lys', 'mork'] as const).map((v) => (
          <option key={v} value={v}>
            {t.temaer[v]}
          </option>
        ))}
      </select>
      <p id="tema-hjelp" className="dempet">
        {t.temaHjelp}
      </p>
    </section>
  );
}

