import { Suspense, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { tekst } from '../tekst';
import { ProfilKontekst, rensNavn, useProfiler, useProfilene, type Profil } from './profiler';
import { Forbokstav, ProfilVelger } from './ProfilVelger';
import { verktoy } from './verktoy';

export function Ramme() {
  const profilene = useProfilene();
  const profil = profilene.aktiv.id;
  return (
    <ProfilKontekst.Provider value={profilene}>
      <div className="ramme">
        <header className="topp">
          <div className="topp-inn">
            <Link to="/" className="merke">
              <span className="merke-ikon" aria-hidden="true">
                ♞&#xFE0E;
              </span>
              <span>{tekst.navn}</span>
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
            <ProfilVelger />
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
              {verktoy.map((v) => (
                <Route key={v.id} path={`/${v.id}/*`} element={<v.Komponent key={profil} profil={profil} />} />
              ))}
            </Routes>
          </Suspense>
        </main>

        <footer className="bunn">
          <div className="bunn-inn">{tekst.ramme.bunntekst}</div>
        </footer>
      </div>
    </ProfilKontekst.Provider>
  );
}

function Hjem() {
  return (
    <div className="hjem">
      <section className="hjem-intro">
        <p className="stikk">{tekst.hjem.stikktittel}</p>
        <h1 className="stor-tittel">{tekst.hjem.tittel}</h1>
        <p className="ingress">{tekst.hjem.ingress}</p>
      </section>
      <section>
        <h2 className="seksjonstittel">{tekst.hjem.verktoy}</h2>
        <div className="kortnett">
          {verktoy.map((v) => (
            <Link key={v.id} to={`/${v.id}`} className="kort verktoykort">
              <h3>{v.navn}</h3>
              <p>{v.beskrivelse}</p>
              <span className="kort-lenke">{tekst.hjem.apne} →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Innstillinger() {
  const t = tekst.innstillinger;
  const { aktiv } = useProfiler();
  const fil = useRef<HTMLInputElement>(null);
  const [melding, setMelding] = useState('');

  const eksporter = async () => {
    const data: Record<string, unknown> = {};
    for (const v of verktoy) data[v.id] = await v.eksporter(aktiv.id);
    const lenke = document.createElement('a');
    lenke.href = URL.createObjectURL(new Blob([JSON.stringify({ versjon: 1, profil: aktiv.navn, data })], { type: 'application/json' }));
    const filnavn = aktiv.navn.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    lenke.download = `sjakkverktoy-${filnavn ? `${filnavn}-` : ''}${new Date().toISOString().slice(0, 10)}.json`;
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
      <Profiler />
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

function Profiler() {
  const t = tekst.profiler;
  const { profiler, aktiv, bytt, lag, slett } = useProfiler();
  const [nyttNavn, setNyttNavn] = useState('');
  const [melding, setMelding] = useState('');

  return (
    <section className="kort">
      <h2>{t.tittel}</h2>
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

  if (sletter)
    return (
      <li className="profilrad bekreft">
        <p>{t.slettSporsmal(profil.navn)}</p>
        <div className="knapperad">
          <button type="button" className="knapp liten fare" onClick={slett}>
            {t.slettBekreft}
          </button>
          <button type="button" className="knapp liten sekundar" onClick={() => setSletter(false)}>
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
        <button type="button" className="knapp liten sekundar" onClick={() => setSletter(true)}>
          {t.slett}
        </button>
      )}
    </li>
  );
}
