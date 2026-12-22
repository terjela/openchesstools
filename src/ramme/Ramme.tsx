import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SPRAK, type Sprak, settSprak, tekst, useSprak } from '../tekst';
import { INNSTILLINGER, PERSONVERN, nyAdresse } from './adresser';
import { Finn } from './Finn';
import { FLAGG } from './Flagg';
import { Innlogging, Konto } from './konto';
import { Logo } from './Logo';
import { Kontoknapp } from './Kontoknapp';
import { slettHer, useLagring } from './lagring';
import { brukNyVersjon, useNyVersjon } from './pwa';
import { type Temavalg, settTema, useTema, useTemavalg } from './tema';
import { useIkkeIndekser, useSideinfo, useTittel } from './tittel';
import { Motiv, SPRINGER } from './Plakat';
import { FASER, type Fase, type Fortsett, planlagte, verktoy } from './verktoy';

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
            <HerErDu />
            <span className="topp-luft" />
            <Finn />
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

/** Det brukeren var midt i, fra det første verktøyet som har noe. Kommer etter siden, så den ikke venter på det. */
function useFortsett() {
  const sprak = useSprak();
  const lagring = useLagring();
  const [fortsett, setFortsett] = useState<(Fortsett & { sti: string }) | null>(null);
  const { id, konto, runde } = lagring;
  useEffect(() => {
    let avbrutt = false;
    void (async () => {
      for (const v of verktoy) {
        // Uten nett kan listen mangle. Da får brukeren den vanlige knappen.
        const f = await v.fortsett?.().catch(() => null);
        if (avbrutt) return;
        if (f) return setFortsett({ ...f, sti: v.sti });
      }
      setFortsett(null);
    })();
    return () => {
      avbrutt = true;
    };
  }, [sprak, id, konto, runde]);
  return fortsett;
}

function Hjem() {
  const t = tekst.hjem;
  const fortsett = useFortsett();
  const [fase, setFase] = useState<Fase | 'alle'>('alle');
  useTittel();
  const med = <T extends { fase: Fase }>(liste: readonly T[]) =>
    FASER.flatMap((f) => liste.filter((v) => v.fase === f && (fase === 'alle' || fase === f)));
  return (
    <div className="hjem">
      <section className="forside plakat-rod">
        <div className="forside-tekst">
          <h1 className="stor-tittel">{t.tittel}</h1>
          <p>{t.ingress}</p>
          <Link to={fortsett ? `/${fortsett.sti}/${fortsett.til}` : `/${verktoy[0].sti}`} className="forside-knapp">
            {fortsett ? (
              <span>
                {t.fortsett}
                <strong>{fortsett.navn}</strong>
                {fortsett.detalj}
              </span>
            ) : (
              <strong>{t.start}</strong>
            )}
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M2 14h22M15 4l10 10-10 10" />
            </svg>
          </Link>
        </div>
        {/* Springeren går et springertrekk inn på plassen sin når siden lastes (index.css). */}
        <svg className="forside-bilde" viewBox="0 0 300 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path className="trykk-natt" d={FORSIDERUTER} />
          <circle className="trykk-rosa" cx="212" cy="66" r="46" />
          <path className="trykk-hvit forside-springer" d={SPRINGER} />
        </svg>
      </section>
      <section aria-label={t.verktoy}>
        <div className="faser" role="group" aria-label={t.filter}>
          {(['alle', ...FASER] as const).map((f) => (
            <button key={f} type="button" aria-pressed={fase === f} onClick={() => setFase(f)}>
              {t.faser[f]}
            </button>
          ))}
        </div>
        <ul className="plakatvegg">
          {med(verktoy).map((v) => (
            <li key={v.id}>
              <Link to={`/${v.sti}`} className={`plakat plakat-${v.farge}`}>
                <Motiv farge={v.farge}>
                  <v.Motiv />
                </Motiv>
                <span className="plakat-tekst">
                  <strong>{v.navn}</strong>
                  {v.beskrivelse}
                </span>
                <span className="rute" aria-label={tekst.finn.rute(v.rute)}>
                  {v.rute}
                </span>
              </Link>
            </li>
          ))}
          {/* Planlagte verktøy er ikke lenker, og plakaten er bare strek: de skal ikke se klikkbare ut. */}
          {med(planlagte).map((p) => (
            <li key={p.id} className="plakat planlagt">
              <Motiv>
                <p.Motiv />
              </Motiv>
              <span className="plakat-tekst">
                <strong>{p.navn}</strong>
                {p.beskrivelse}
              </span>
              <span className="rute">{t.kommer}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Sjakkbrettet bak springeren på forsiden: annenhver rute, 50×50. */
const FORSIDERUTER = Array.from({ length: 24 }, (_, i) => [i % 6, Math.floor(i / 6)])
  .filter(([x, y]) => (x + y) % 2 === 0)
  .map(([x, y]) => `M${x * 50} ${y * 50}h50v50h-50z`)
  .join('');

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
    <div className="innstillinger">
      <h1 className="tittel">{t.tittel}</h1>
      <div className="innstillinger-kort">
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
    </div>
  );
}

/** Navnet på verktøyet man er i, ved siden av merket. Det fører til startsiden for verktøyet. */
function HerErDu() {
  const sti = useLocation().pathname.split('/')[1];
  const v = verktoy.find((x) => x.sti === sti);
  if (!v) return null;
  return (
    <Link to={`/${v.sti}`} className="her-er-du">
      {v.navn}
    </Link>
  );
}

/**
 * Språkvalget i toppen av forsiden: ett flagg per språk, så den som ikke forstår språket som er valgt,
 * finner frem. På smale skjermer vises bare flagget for språket man kan bytte til (index.css), så
 * toppen får plass på én rad.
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

