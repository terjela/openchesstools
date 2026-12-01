import { useState } from 'react';
import { tekst } from '../../tekst';
import { type Valg, hentValg, lagreValg } from './lager';

type Bryter = 'skrivTrekk' | 'belonninger' | 'lyd' | 'visVurdering';

/** Åpningstrenerens egne valg, vist på innstillingssiden i rammen. */
export default function Innstillinger() {
  const t = tekst.apningstrener;
  const [valg, setValg] = useState(() => hentValg());
  const brytere: { felt: Bryter; navn: string; hjelp: string }[] = [
    { felt: 'belonninger', navn: t.belonninger.valg, hjelp: t.belonninger.valgHjelp },
    { felt: 'lyd', navn: t.belonninger.lydValg, hjelp: t.belonninger.lydValgHjelp },
    { felt: 'visVurdering', navn: t.visVurderingValg, hjelp: t.visVurderingValgHjelp },
    { felt: 'skrivTrekk', navn: t.skrivTrekkValg, hjelp: t.skrivTrekkValgHjelp },
  ];
  return (
    <section className="kort">
      <h2>{t.navn}</h2>
      {brytere.map(({ felt, navn, hjelp }) => (
        <div key={felt}>
          <label className="avkrysning">
            <input
              type="checkbox"
              checked={valg[felt]}
              aria-describedby={`${felt}-valg-hjelp`}
              onChange={(e) => {
                // Leses på nytt, så valg gjort i verktøyet i mellomtiden ikke skrives over.
                const nytt: Valg = { ...hentValg(), [felt]: e.target.checked };
                setValg(nytt);
                lagreValg(nytt);
              }}
            />
            <span>{navn}</span>
          </label>
          <p className="dempet" id={`${felt}-valg-hjelp`}>
            {hjelp}
          </p>
        </div>
      ))}
    </section>
  );
}
