// Innloggingen i rammen (docs/adr/0010-frivillig-konto-med-clerk.md). Clerk tar seg av selve innloggingen
// og lastes for seg (clerk.tsx); her kobles kontoen til en profil. Clerk har én innlogging per nettleser,
// så bare én profil kan være logget inn om gangen. Uten nøkkel finnes ingen innlogging, og alt er lokalt.

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tekst } from '../tekst';
import { kontohandlinger, useKontotilstand } from './kontotilstand';
import { profilForKonto, useProfiler } from './profiler';
import { slettKonto } from './synk';
import { verktoy } from './verktoy';

// Clerk har én instans for produksjon, som bare virker på openchesstools.com, og én for testing, som
// forhåndsvisningene og lokal utvikling bruker. Nøklene står i .env. Uten nøkkel finnes ingen innlogging,
// ingen profil kobles til en konto, og alt er lokalt som før.
const PA_NETTSTEDET = typeof location !== 'undefined' && /(^|\.)openchesstools\.com$/.test(location.hostname);
// Innloggingen slås på på openchesstools.com når produksjonen hos Clerk er satt opp (DNS og Google).
const I_PRODUKSJON = false;
const NOKKEL: string | undefined = PA_NETTSTEDET
  ? I_PRODUKSJON
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
    : undefined
  : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY_TEST;
const Clerk = lazy(() => import('./clerk'));

// Profilen innloggingen ble startet fra. Den ligger i sessionStorage, så den overlever at Google sender
// brukeren tilbake til siden.
const LOGGER_INN = 'sjakkverktoy.loggerInnFra';

function husk(profil: string) {
  try {
    sessionStorage.setItem(LOGGER_INN, profil);
  } catch {
    // Uten lagring kobles kontoen bare hvis den alt har en profil.
  }
}

function hentHusket() {
  try {
    return sessionStorage.getItem(LOGGER_INN) ?? undefined;
  } catch {
    return undefined;
  }
}

function glem() {
  try {
    sessionStorage.removeItem(LOGGER_INN);
  } catch {
    // Ingenting å glemme.
  }
}

/** Laster Clerk og kobler kontoen til en profil. Må ligge inne i profilene. */
export function Innlogging() {
  if (!NOKKEL) return null;
  return (
    <>
      <Suspense fallback={null}>
        <Clerk nokkel={NOKKEL} />
      </Suspense>
      <KontoKobling />
    </>
  );
}

/** Kobler kontoen til profilen brukeren logget inn fra, når innloggingen er ferdig. */
function KontoKobling() {
  const { lastet, konto, fornavn } = useKontotilstand();
  const { profiler, koble, lag } = useProfiler();
  // Kontoen som er under kobling. Hindrer at den samme kontoen kobles to ganger før profilene er oppdatert.
  const kobler = useRef<string | null>(null);

  useEffect(() => {
    if (!lastet) return;
    if (!konto) {
      kobler.current = null;
      return;
    }
    const valg = profilForKonto(profiler, hentHusket(), konto);
    if (valg.type === 'koblet') {
      glem();
      kobler.current = null;
      return;
    }
    if (kobler.current === konto) return;
    kobler.current = konto;
    if (valg.type === 'koble') koble(valg.id, konto);
    else if (valg.type === 'ny') lag(fornavn || tekst.profiler.standardnavn, konto);
    else {
      glem();
      void kontohandlinger()?.loggUt();
    }
  }, [lastet, konto, fornavn, profiler, koble, lag]);

  return null;
}

/**
 * Innloggingen for den aktive profilen: logg inn, logg ut, slett kontoen, eller hvorfor det ikke går nå.
 * `kompakt` er for panelet i toppen; ellers er det et kort på innstillingssiden, der kontoen også kan slettes.
 */
export function Konto({ kompakt = false }: { kompakt?: boolean }) {
  const t = tekst.konto;
  const { lastet, konto, navn } = useKontotilstand();
  const { profiler, aktiv, koble, slett } = useProfiler();
  // Et spørsmål brukeren må svare på: logge ut selv om noe ikke er sendt, eller slette kontoen.
  const [sporsmal, setSporsmal] = useState<'usendt' | 'slette' | null>(null);
  const [holder, setHolder] = useState(false);
  const [status, setStatus] = useState('');
  if (!NOKKEL || !lastet) return null;

  const gjor = async (handling: () => Promise<void>) => {
    setHolder(true);
    setStatus('');
    try {
      await handling();
    } finally {
      setHolder(false);
    }
  };
  const loggInn = () => {
    husk(aktiv.id);
    kontohandlinger()?.loggInn();
  };
  // Det som venter, sendes først. Så fjernes profilen og fremdriften fra nettleseren; den ligger på
  // kontoen og kommer tilbake ved neste innlogging (ADR 0010).
  const loggUt = (likevel: boolean) =>
    gjor(async () => {
      if (!likevel && !(await Promise.all(verktoy.map((v) => v.send(aktiv.id)))).every(Boolean)) {
        setSporsmal('usendt');
        return;
      }
      await kontohandlinger()?.loggUt();
      setSporsmal(null);
      await slett(aktiv.id);
    });
  // Kontoen og alt på serveren slettes. Fremdriften her blir en vanlig, lokal profil (ADR 0010).
  const slettKontoen = (id: string) =>
    gjor(async () => {
      try {
        await slettKonto(id);
      } catch {
        setStatus(t.slettKontoFeil);
        return;
      }
      await kontohandlinger()
        ?.loggUt()
        .catch(() => undefined);
      koble(aktiv.id);
      setSporsmal(null);
      setStatus(t.kontoSlettet);
    });

  const knappklasse = (art: 'sekundar' | 'fare' | 'fare-dempet') => `knapp ${art}${kompakt ? ' liten' : ''}`;
  const innlogget = aktiv.konto !== undefined && konto === aktiv.konto;
  let innhold;
  if (innlogget && sporsmal === 'usendt') {
    innhold = (
      <>
        <p role="alert">{t.usendt}</p>
        <div className="knapperad">
          <button type="button" className={knappklasse('fare')} disabled={holder} onClick={() => void loggUt(true)}>
            {t.loggUtLikevel}
          </button>
          <button type="button" className={knappklasse('sekundar')} onClick={() => setSporsmal(null)}>
            {t.avbryt}
          </button>
        </div>
      </>
    );
  } else if (innlogget && sporsmal === 'slette' && !kompakt) {
    innhold = (
      <>
        <p role="alert">{t.slettKontoSporsmal}</p>
        <div className="knapperad">
          <button type="button" className={knappklasse('fare')} disabled={holder} onClick={() => void slettKontoen(konto)}>
            {t.slettKonto}
          </button>
          <button type="button" className={knappklasse('sekundar')} onClick={() => setSporsmal(null)}>
            {t.avbryt}
          </button>
        </div>
      </>
    );
  } else if (innlogget) {
    innhold = (
      <>
        <p className={kompakt ? 'dempet' : undefined}>{t.innlogget(navn ?? aktiv.navn)}</p>
        {!kompakt && <p className="dempet">{t.utloggingForklaring}</p>}
        <div className="knapperad">
          <button type="button" className={knappklasse('sekundar')} disabled={holder} onClick={() => void loggUt(false)}>
            {t.loggUt}
          </button>
          {!kompakt && (
            <button type="button" className={knappklasse('fare-dempet')} onClick={() => setSporsmal('slette')}>
              {t.slettKonto}
            </button>
          )}
        </div>
      </>
    );
  } else if (konto) {
    // En annen profil er logget inn. Er den ikke funnet ennå, er koblingen på vei.
    const annen = profiler.find((p) => p.konto === konto);
    if (!annen) return null;
    innhold = <p className={kompakt ? 'dempet' : undefined}>{t.annenInnlogget(annen.navn)}</p>;
  } else {
    innhold = (
      <>
        <p className={kompakt ? 'dempet' : undefined}>{aktiv.konto ? t.utlopt : t.forklaring}</p>
        {!kompakt && (
          <p>
            <Link to="/personvern">{tekst.personvern.lesMer}</Link>
          </p>
        )}
        <div className="knapperad">
          <button type="button" className={knappklasse('sekundar')} onClick={loggInn}>
            {aktiv.konto ? t.loggInnIgjen : t.loggInn}
          </button>
        </div>
      </>
    );
  }

  if (kompakt) return <div className="profilpanel-konto">{innhold}</div>;
  return (
    <section className="kort">
      <h2>{t.tittel}</h2>
      {innhold}
      <p role="status">{status}</p>
    </section>
  );
}
