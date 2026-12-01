import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { SPRAK, type Sprak, settSprak, tekst, useSprak } from '../tekst';
import { ProfilKontekst, rensNavn, useProfiler, useProfilene, type Profil } from './profiler';
import { FLAGG } from './Flagg';
import { Innlogging, Konto } from './konto';
import { Logo } from './Logo';
import { Forbokstav, ProfilVelger } from './ProfilVelger';
import { brukNyVersjon, useNyVersjon } from './pwa';
import { type Temavalg, settTema, useTema, useTemavalg } from './tema';
import { useTittel } from './tittel';
import { verktoy } from './verktoy';

const Personvern = lazy(() => import('./Personvern'));

export function Ramme() {
  // Rammen tegnes på nytt når språket byttes, og alt under den med den.
  useSprak();
  const profilene = useProfilene();
  const profil = profilene.aktiv.id;
  const forside = useLocation().pathname === '/';
  return (
    <ProfilKontekst.Provider value={profilene}>
      <Innlogging />
      <div className="ramme">
        <header className="topp">
          <div className="topp-inn">
            <Link to="/" className="merke">
              <Logo />
              <span className="merke-navn">{tekst.navn}</span>
            </Link>
            <nav aria-label={tekst.hjem.verktoy} className="topp-nav">
              {verktoy.map((v) => (
                <NavLink key={v.id} to={`/${v.id}`} className="fane">
                  {v.navn}
                </NavLink>
              ))}
              <NavLink to="/" end className="fane">
                {tekst.ramme.alleVerktoy}
              </NavLink>
            </nav>
            {forside && <Flaggvalg />}
            <ProfilVelger />
            <Temaknapp />
            <Link to="/innstillinger" className="ikonknapp" aria-label={tekst.ramme.innstillinger}>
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
              <Route path="/innstillinger" element={<Innstillinger />} />
              <Route path="/personvern" element={<Personvern />} />
              {verktoy.map((v) => (
                <Route key={v.id} path={`/${v.id}/*`} element={<v.Komponent key={profil} profil={profil} />} />
              ))}
            </Routes>
          </Suspense>
        </main>

        <footer className="bunn">
          <div className="bunn-inn">
            {tekst.ramme.bunntekst} <Link to="/personvern">{tekst.personvern.lenke}</Link>
          </div>
        </footer>
      </div>
      <NyVersjon />
    </ProfilKontekst.Provider>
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
          <Link to={`/${verktoy[0].id}`} className="knapp">
            {t.start}
          </Link>
        </div>
      </section>
      <section>
        <h2 className="seksjonstittel">{t.tilgjengelig}</h2>
        <div className="kortnett">
          {verktoy.map((v) => (
            <Link key={v.id} to={`/${v.id}`} className="kort verktoykort">
              <h3>{v.navn}</h3>
              <p>{v.beskrivelse}</p>
              <span className="kort-lenke">{t.apne} →</span>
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
                <strong>{p.navn}.</strong> {p.beskrivelse} {t.ikkeLaget}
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
  const { aktiv } = useProfiler();
  const fil = useRef<HTMLInputElement>(null);
  const [melding, setMelding] = useState('');
  useTittel(tekst.ramme.innstillinger);

  const eksporter = async () => {
    const data: Record<string, unknown> = {};
    for (const v of verktoy) data[v.id] = await v.eksporter(aktiv.id);
    const lenke = document.createElement('a');
    lenke.href = URL.createObjectURL(new Blob([JSON.stringify({ versjon: 1, profil: aktiv.navn, data })], { type: 'application/json' }));
    const filnavn = aktiv.navn.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    lenke.download = `openchesstools-${filnavn ? `${filnavn}-` : ''}${new Date().toISOString().slice(0, 10)}.json`;
    lenke.click();
    URL.revokeObjectURL(lenke.href);
  };

  const importer = async (valgt: File | undefined) => {
    if (!valgt) return;
    try {
      const { data } = JSON.parse(await valgt.text());
      for (const v of verktoy) if (data[v.id] !== undefined) await v.importer(aktiv.id, data[v.id]);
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
      <Profiler />
      <Konto />
      <Suspense fallback={null}>
        {verktoy.map((v) => v.Innstillinger && <v.Innstillinger key={`${v.id}-${aktiv.id}`} profil={aktiv.id} />)}
      </Suspense>
      <section className="kort">
        <h2>{t.sikkerhetskopi}</h2>
        <p>{t.forklaring(aktiv.navn)}</p>
        <div className="knapperad">
          <button type="button" className="knapp" onClick={eksporter}>
            {t.eksporter}
          </button>
          <button type="button" className="knapp sekundar" onClick={() => fil.current?.click()}>
            {t.importer}
          </button>
          <input ref={fil} type="file" accept="application/json" hidden onChange={(e) => importer(e.target.files?.[0])} />
        </div>
        <p role="status">{melding}</p>
      </section>
    </div>
  );
}

/** Språkvalget i toppen av forsiden: ett flagg per språk, så den som ikke forstår språket som er valgt, finner frem. */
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

function Profiler() {
  const t = tekst.profiler;
  const { profiler, aktiv, bytt, lag, slett } = useProfiler();
  const [nyttNavn, setNyttNavn] = useState('');
  const [melding, setMelding] = useState('');
  const overskrift = useRef<HTMLHeadingElement>(null);

  return (
    <section className="kort">
      <h2 ref={overskrift} tabIndex={-1}>
        {t.tittel}
      </h2>
      <p>{t.forklaring}</p>
      <ul className="profilrader">
        {profiler.map((p) => (
          <ProfilRad
            key={p.id}
            profil={p}
            erAktiv={p.id === aktiv.id}
            kanSlettes={profiler.length > 1}
            bruk={() => bytt(p.id)}
            slett={async () => {
              await slett(p.id);
              setMelding(t.slettet(p.navn));
              // Raden med knappen er borte; fokus til overskriften så tastaturbrukere ikke havner øverst på siden.
              overskrift.current?.focus();
            }}
          />
        ))}
      </ul>
      <form
        className="nyprofil"
        onSubmit={(e) => {
          e.preventDefault();
          const navn = rensNavn(nyttNavn);
          if (!navn) return;
          lag(navn);
          setNyttNavn('');
          setMelding(t.laget(navn));
        }}
      >
        <label className="felt">
          <span>{t.nyProfil}</span>
          <input value={nyttNavn} maxLength={40} placeholder={t.navnPlassholder} onChange={(e) => setNyttNavn(e.target.value)} />
        </label>
        <button type="submit" className="knapp liten" disabled={!rensNavn(nyttNavn)}>
          {t.lag}
        </button>
      </form>
      <p role="status">{melding}</p>
    </section>
  );
}

function ProfilRad({
  profil,
  erAktiv,
  kanSlettes,
  bruk,
  slett,
}: {
  profil: Profil;
  erAktiv: boolean;
  kanSlettes: boolean;
  bruk: () => void;
  slett: () => Promise<void>;
}) {
  const t = tekst.profiler;
  const { giNyttNavn } = useProfiler();
  const [navn, setNavn] = useState(profil.navn);
  const [sletter, setSletter] = useState(false);
  const endret = rensNavn(navn) !== '' && rensNavn(navn) !== profil.navn;
  const sporsmalId = useId();
  const slettKnapp = useRef<HTMLButtonElement>(null);
  const avbrytKnapp = useRef<HTMLButtonElement>(null);
  const harSpurt = useRef(false);

  // Spørsmålet erstatter raden, så fokus må følge med: til Avbryt (det trygge valget) når det vises,
  // og tilbake til Slett når brukeren angrer.
  useEffect(() => {
    if (sletter) avbrytKnapp.current?.focus();
    else if (harSpurt.current) slettKnapp.current?.focus();
    harSpurt.current = sletter;
  }, [sletter]);

  if (sletter)
    return (
      <li
        className="profilrad bekreft"
        role="group"
        aria-labelledby={sporsmalId}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setSletter(false);
        }}
      >
        <p id={sporsmalId}>{t.slettSporsmal(profil.navn)}</p>
        <div className="knapperad">
          <button type="button" className="knapp liten fare" onClick={slett}>
            {t.slettBekreft}
          </button>
          <button ref={avbrytKnapp} type="button" className="knapp liten sekundar" onClick={() => setSletter(false)}>
            {t.avbryt}
          </button>
        </div>
      </li>
    );

  return (
    <li className="profilrad">
      <Forbokstav navn={profil.navn} />
      <form
        className="profilrad-navn"
        onSubmit={(e) => {
          e.preventDefault();
          if (endret) giNyttNavn(profil.id, navn);
        }}
      >
        <input
          aria-label={t.giNyttNavn(profil.navn)}
          value={navn}
          maxLength={40}
          onChange={(e) => setNavn(e.target.value)}
          onBlur={() => (endret ? giNyttNavn(profil.id, navn) : setNavn(profil.navn))}
        />
        {endret && (
          <button type="submit" className="knapp liten sekundar">
            {t.lagreNavn}
          </button>
        )}
      </form>
      {erAktiv ? (
        <span className="merkelapp">{t.aktiv}</span>
      ) : (
        <button type="button" className="knapp liten sekundar" onClick={bruk}>
          {t.brukDenne}
        </button>
      )}
      {kanSlettes && (
        <button
          ref={slettKnapp}
          type="button"
          className="knapp liten fare-dempet"
          aria-label={t.slettNavngitt(profil.navn)}
          onClick={() => setSletter(true)}
        >
          {t.slett}
        </button>
      )}
    </li>
  );
}
