import { useState } from 'react';
import { tekst } from '../tekst';
import { useTittel } from './tittel';

// Adressen settes sammen først når brukeren ber om den, så den ikke står i sidens kildekode og ikke så lett
// samles inn automatisk. Den videresendes til den som driver nettstedet, uten at navnet vises noe sted.
const ADRESSE = ['personvern', 'openchesstools.com'];

/** Personvernerklæringen (docs/adr/0010-frivillig-konto-med-clerk.md). */
export default function Personvern() {
  const t = tekst.personvern;
  const [adresse, setAdresse] = useState<string | null>(null);
  useTittel(t.tittel);

  return (
    <div className="smal personvern">
      <h1 className="tittel">{t.tittel}</h1>
      <p className="ingress">{t.ingress}</p>
      {t.deler.map((del) => (
        <section key={del.tittel}>
          <h2>{del.tittel}</h2>
          {del.avsnitt.map((a) => (
            <p key={a}>{a}</p>
          ))}
        </section>
      ))}
      <section>
        <h2>{t.kontakt}</h2>
        <p>{t.kontaktTekst}</p>
        {adresse ? (
          <p>
            <a href={`mailto:${adresse}`}>{adresse}</a>
          </p>
        ) : (
          <button type="button" className="knapp sekundar" onClick={() => setAdresse(ADRESSE.join('@'))}>
            {t.visAdresse}
          </button>
        )}
      </section>
      <p className="dempet">{t.sistEndret}</p>
    </div>
  );
}
