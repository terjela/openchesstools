// Innloggingen i rammen (docs/adr/0010-frivillig-konto-med-clerk.md, docs/adr/0012-en-fremdrift-per-nettleser.md).
// Clerk tar seg av selve innloggingen og lastes for seg (clerk.tsx); her kobles fremdriften i nettleseren
// til kontoen. Uten nøkkel finnes ingen innlogging, og alt er lokalt.

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tekst } from '../tekst';
import { kontohandlinger, useKontotilstand, ventPaUtlogging } from './kontotilstand';
import { PERSONVERN } from './adresser';
import { koble, slettHer, useLagring } from './lagring';
import { slettKonto } from './synk';
import { verktoy } from './verktoy';

// Clerk har én instans for produksjon, som bare virker på openchesstools.com, og én for testing, som
// forhåndsvisningene og lokal utvikling bruker. Nøklene står i .env. Uten nøkkel finnes ingen innlogging,
// og alt er lokalt.
const PA_NETTSTEDET = typeof location !== 'undefined' && /(^|\.)openchesstools\.com$/.test(location.hostname);
const NOKKEL: string | undefined = PA_NETTSTEDET
  ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY_TEST;
const Clerk = lazy(() => import('./clerk'));

/**
 * Sant mens brukeren logger ut eller sletter kontoen. Da skal ikke fremdriften kobles til kontoen igjen
 * i øyeblikket før Clerk melder at den er logget ut.
 */
let avslutter = false;

/** Logger ut hos Clerk og venter til det er meldt, med `etterpa` gjort før fremdriften kobles fra. */
async function avslutt(etterpa: () => Promise<void> = async () => undefined) {
  avslutter = true;
  try {
    await kontohandlinger()
      ?.loggUt()
      .catch(() => undefined);
    await ventPaUtlogging();
    await etterpa();
    koble();
  } finally {
    avslutter = false;
  }
}

/** Om det finnes innlogging her. Uten nøkkel er alt lokalt, og kontoknappen vises ikke. */
export const harInnlogging = Boolean(NOKKEL);

/** Laster Clerk og kobler fremdriften i nettleseren til kontoen som er logget inn. */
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

/**
 * Kobler fremdriften til kontoen når noen har logget inn (ADR 0012). Er den ikke koblet, slås den
 * sammen med det kontoen har. Er den koblet til en annen konto, er den en kopi av den kontoen, og den
 * fjernes her før den nye kontoen kobles til.
 */
function KontoKobling() {
  const { lastet, konto } = useKontotilstand();
  const lagring = useLagring();
  // Kontoen som er under kobling, så den samme kontoen ikke kobles to ganger mens den gamle fjernes.
  const kobler = useRef<string | null>(null);

  useEffect(() => {
    if (!lastet || !konto || lagring.konto === konto || avslutter) {
      kobler.current = null;
      return;
    }
    if (kobler.current === konto) return;
    kobler.current = konto;
    if (!lagring.konto) koble(konto);
    else void slettHer().then(() => koble(konto));
  }, [lastet, konto, lagring.konto]);

  return null;
}

/**
 * Innloggingen: logg inn, logg ut, slett kontoen, eller at innloggingen har gått ut. `kompakt` er for
 * panelet i toppen; ellers er det et kort på innstillingssiden, der kontoen også kan slettes.
 */
export function Konto({ kompakt = false }: { kompakt?: boolean }) {
  const t = tekst.konto;
  const { lastet, konto, navn } = useKontotilstand();
  const lagring = useLagring();
  // Et spørsmål brukeren må svare på: logge ut selv om noe ikke er sendt, eller slette kontoen.
  const [sporsmal, setSporsmal] = useState<'usendt' | 'slette' | null>(null);
  const [holder, setHolder] = useState(false);
  const [status, setStatus] = useState('');
  if (!NOKKEL) return null;
  // Clerk er ikke lastet ennå, eller kan ikke lastes, for eksempel uten nett. Panelet i toppen sier det.
  if (!lastet) return kompakt ? <p className="dempet kontopanel-konto">{t.ikkeKlar}</p> : null;

  const gjor = async (handling: () => Promise<void>) => {
    setHolder(true);
    setStatus('');
    try {
      await handling();
    } finally {
      setHolder(false);
    }
  };
  const loggInn = () => kontohandlinger()?.loggInn();
  // Det som venter, sendes først. Så fjernes fremdriften fra nettleseren; den ligger på kontoen og kommer
  // tilbake ved neste innlogging (ADR 0010).
  const loggUt = (likevel: boolean) =>
    gjor(async () => {
      if (!likevel && !(await Promise.all(verktoy.map((v) => v.send()))).every(Boolean)) {
        setSporsmal('usendt');
        return;
      }
      await avslutt(slettHer);
      setSporsmal(null);
    });
  // Kontoen og alt på serveren slettes. Fremdriften her blir liggende, bare i denne nettleseren (ADR 0010).
  const slettKontoen = (id: string) =>
    gjor(async () => {
      try {
        await slettKonto(id);
      } catch {
        setStatus(t.slettKontoFeil);
        return;
      }
      await avslutt();
      setSporsmal(null);
      setStatus(t.kontoSlettet);
    });

  const knappklasse = (art: 'sekundar' | 'fare' | 'fare-dempet') => `knapp ${art}${kompakt ? ' liten' : ''}`;
  const innlogget = konto !== undefined && konto === lagring.konto;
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
        <p className={kompakt ? 'dempet' : undefined}>{navn ? t.innlogget(navn) : t.innloggetUtenNavn}</p>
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
    // Kontoen er logget inn, og fremdriften er på vei til å bli koblet til den.
    return null;
  } else {
    innhold = (
      <>
        <p className={kompakt ? 'dempet' : undefined}>{lagring.konto ? t.utlopt : t.forklaring}</p>
        {!kompakt && (
          <p>
            <Link to={PERSONVERN}>{tekst.personvern.lesMer}</Link>
          </p>
        )}
        <div className="knapperad">
          <button type="button" className={knappklasse('sekundar')} onClick={loggInn}>
            {lagring.konto ? t.loggInnIgjen : t.loggInn}
          </button>
        </div>
      </>
    );
  }

  if (kompakt) return <div className="kontopanel-konto">{innhold}</div>;
  return (
    <section className="kort">
      <h2>{t.tittel}</h2>
      {innhold}
      <p role="status">{status}</p>
    </section>
  );
}
