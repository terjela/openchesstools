// Innloggingen i rammen (docs/adr/0010-frivillig-konto-med-clerk.md). Clerk tar seg av selve innloggingen
// og lastes for seg (clerk.tsx); her kobles kontoen til en profil. Clerk har én innlogging per nettleser,
// så bare én profil kan være logget inn om gangen. Uten nøkkel finnes ingen innlogging, og alt er lokalt.

import { lazy, Suspense, useEffect, useRef } from 'react';
import { tekst } from '../tekst';
import { kontohandlinger, useKontotilstand } from './kontotilstand';
import { profilForKonto, useProfiler } from './profiler';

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
 * Innloggingen for den aktive profilen: logg inn, logg ut, eller hvorfor det ikke går nå.
 * `kompakt` er for panelet i toppen; ellers er det et kort på innstillingssiden.
 */
export function Konto({ kompakt = false }: { kompakt?: boolean }) {
  const t = tekst.konto;
  const { lastet, konto, navn } = useKontotilstand();
  const { profiler, aktiv, koble } = useProfiler();
  if (!NOKKEL || !lastet) return null;

  const loggInn = () => {
    husk(aktiv.id);
    kontohandlinger()?.loggInn();
  };
  // Inntil synkroniseringen finnes, kobles profilen bare fra og beholder dataene. Når den finnes, skal
  // utboksen sendes og profilens data fjernes fra nettleseren (ADR 0010).
  const loggUt = async () => {
    await kontohandlinger()?.loggUt();
    koble(aktiv.id);
  };

  let melding: string;
  let knapp: { tekst: string; gjor: () => void } | null = null;
  if (aktiv.konto && konto === aktiv.konto) {
    melding = t.innlogget(navn ?? aktiv.navn);
    knapp = { tekst: t.loggUt, gjor: () => void loggUt() };
  } else if (konto) {
    // En annen profil er logget inn. Er den ikke funnet ennå, er koblingen på vei.
    const annen = profiler.find((p) => p.konto === konto);
    if (!annen) return null;
    melding = t.annenInnlogget(annen.navn);
  } else if (aktiv.konto) {
    melding = t.utlopt;
    knapp = { tekst: t.loggInnIgjen, gjor: loggInn };
  } else {
    melding = t.forklaring;
    knapp = { tekst: t.loggInn, gjor: loggInn };
  }

  const innhold = (
    <>
      <p className={kompakt ? 'dempet' : undefined}>{melding}</p>
      {knapp && (
        <div className="knapperad">
          <button type="button" className={kompakt ? 'knapp liten sekundar' : 'knapp sekundar'} onClick={knapp.gjor}>
            {knapp.tekst}
          </button>
        </div>
      )}
    </>
  );

  if (kompakt) return <div className="profilpanel-konto">{innhold}</div>;
  return (
    <section className="kort">
      <h2>{t.tittel}</h2>
      {innhold}
    </section>
  );
}
