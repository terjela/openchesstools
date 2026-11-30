import { useState } from 'react';
import { tekst } from '../../tekst';
import { hentValg, lagreValg } from './lager';

/** Åpningstrenerens egne valg for profilen, vist på innstillingssiden i rammen. */
export default function Innstillinger({ profil }: { profil: string }) {
  const t = tekst.apningstrener;
  const [valg, setValg] = useState(() => hentValg(profil));
  return (
    <section className="kort">
      <h2>{t.navn}</h2>
      <label className="avkrysning">
        <input
          type="checkbox"
          checked={valg.skrivTrekk}
          aria-describedby="skriv-trekk-valg-hjelp"
          onChange={(e) => {
            // Leses på nytt, så valg gjort i verktøyet i mellomtiden ikke skrives over.
            const nytt = { ...hentValg(profil), skrivTrekk: e.target.checked };
            setValg(nytt);
            lagreValg(profil, nytt);
          }}
        />
        <span>{t.skrivTrekkValg}</span>
      </label>
      <p className="dempet" id="skriv-trekk-valg-hjelp">
        {t.skrivTrekkValgHjelp}
      </p>
    </section>
  );
}
