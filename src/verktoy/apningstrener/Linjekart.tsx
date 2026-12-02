// Linjekartet i økta: stillingene i åpningen som en rosett. Midten er utgangsstillingen, hver ring er
// ett av brukerens trekk, og hvert stykke en stilling der brukeren er i trekket, så stort som hvor ofte
// motstanderne fører brukeren dit. Fargen viser om stillingen er usett, sett eller sitter, så kartet
// fylles etter hvert, slik dekningen og mestringen gjør. Ringene bak dybden står svakt: dit går linjene
// når neste steg er nådd.

import { type CSSProperties, useState } from 'react';
import { Link } from 'react-router-dom';
import { tekst } from '../../tekst';
import type { Farge, Kartbit } from './logikk';
import './linjekart.css';

const t = tekst.apningstrener;

const INDRE = 20;
const YTRE = 120;
/** Stykker smalere enn dette, som del av sirkelen, tegnes ikke. De synes ikke og gjør bare kartet tungt. */
const SMALEST = 0.0015;

const punkt = (r: number, a: number) => {
  const v = a * 2 * Math.PI - Math.PI / 2;
  return `${(r * Math.cos(v)).toFixed(2)} ${(r * Math.sin(v)).toFixed(2)}`;
};

/** Et stykke av en ring fra radius `r0` til `r1`, mellom `a0` og `a1` av sirkelen regnet fra toppen. */
function sektor(r0: number, r1: number, a0: number, a1: number): string {
  // En hel ring: to sirkler, der den indre skjæres ut (fill-rule evenodd).
  if (a1 - a0 > 0.9999)
    return `M0 ${-r1}A${r1} ${r1} 0 1 1 0 ${r1}A${r1} ${r1} 0 1 1 0 ${-r1}ZM0 ${-r0}A${r0} ${r0} 0 1 0 0 ${r0}A${r0} ${r0} 0 1 0 0 ${-r0}Z`;
  const stor = a1 - a0 > 0.5 ? 1 : 0;
  return `M${punkt(r1, a0)}A${r1} ${r1} 0 ${stor} 1 ${punkt(r1, a1)}L${punkt(r0, a1)}A${r0} ${r0} 0 ${stor} 0 ${punkt(r0, a0)}Z`;
}

/** Trekkene på veien til en stilling, nummerert fra `start` (antall trekk før utgangsstillingen). */
function notasjon(sti: string[], start: number): string {
  return sti
    .map((san, i) => {
      const plass = start + i;
      const nr = Math.floor(plass / 2) + 1;
      if (plass % 2 === 0) return `${nr}. ${t.san(san)}`;
      return i === 0 ? `${nr}…${t.san(san)}` : t.san(san);
    })
    .join(' ');
}

/**
 * `biter`: fra `linjekart`. `start`: antall trekk før utgangsstillingen, for nummereringen. `her`:
 * stillingen brukeren er i trekket i nå, som merkes på kartet. `ovHerfra`: adressen (søkedelen) til en
 * økt som begynner i en stilling på kartet.
 */
export function Linjekart({
  biter,
  start,
  farge,
  her,
  ovHerfra,
}: {
  biter: Kartbit[];
  start: number;
  farge: Farge;
  her?: string;
  ovHerfra: (b: Kartbit) => string;
}) {
  // Stykket brukeren peker på, og det brukeren har trykket på. Det trykkede står til et annet trykkes,
  // så lenken under kartet kan nås.
  const [pekt, setPekt] = useState<Kartbit | null>(null);
  const [valgt, setValgt] = useState<Kartbit | null>(null);
  const ringer = Math.max(1, ...biter.map((b) => b.ring + 1));
  const bredde = (YTRE - INDRE) / ringer;
  const inne = biter.filter((b) => !b.utenfor);
  const sitter = inne.filter((b) => b.status === 'sitter').length;
  const sett = inne.filter((b) => b.status === 'sett').length;
  const vis = pekt ?? valgt ?? biter.find((b) => b.epd === her) ?? null;
  const synlige = biter.filter((b) => b.til - b.fra > SMALEST);
  const form = (b: Kartbit) => sektor(INDRE + b.ring * bredde, INDRE + (b.ring + 1) * bredde, b.fra, b.til);
  // Den brukeren står i og den brukeren peker på, får en kant som tegnes over alle stykkene. Stykkene
  // selv står i fast rekkefølge, så de ikke flyttes og tegnes inn på nytt.
  const merket = [biter.find((b) => b.epd === her), valgt, pekt].filter((b): b is Kartbit => Boolean(b));
  const status = (b: Kartbit) => (b.utenfor ? t.kartNeste : { usett: t.kartUsett, sett: t.kartSett, sitter: t.kartSitter }[b.status]);

  return (
    <div className="linjekart">
      <svg viewBox="-124 -124 248 248" role="img" aria-label={t.kartTelt(sitter, sett, inne.length)} onPointerLeave={() => setPekt(null)}>
        {synlige.map((b) => (
          <path
            key={b.epd}
            d={form(b)}
            fillRule="evenodd"
            className={`kart-${b.status}${b.utenfor ? ' utenfor' : ''}`}
            style={{ '--ring': b.ring } as CSSProperties}
            onPointerEnter={() => setPekt(b)}
            onClick={() => setValgt(b)}
          />
        ))}
        {merket.map((b, i) => (
          <path key={i} d={form(b)} fillRule="evenodd" className={`kart-kant ${b === valgt || b === pekt ? 'valgt' : 'her'}`} />
        ))}
        <circle className={`kart-midt ${farge}`} r={INDRE - 4} />
      </svg>
      <p className="kart-linje" aria-live="polite">
        {vis ? (
          <>
            <span className="notasjon">{vis.sti.length ? notasjon(vis.sti, start) : t.kartStart}</span>
            <span className="dempet">
              {' · '}
              {status(vis)}
              {vis.epd === her && ` · ${t.kartHer}`}
            </span>
          </>
        ) : (
          <span className="dempet">{t.kartVelg}</span>
        )}
      </p>
      {valgt && valgt.sti.length > 0 && valgt.epd !== her && (
        <p className="kart-ov">
          <Link to={{ search: ovHerfra(valgt) }} className="knapp sekundar liten">
            {t.kartOv}
          </Link>
          <span className="dempet">{t.kartOvHjelp}</span>
        </p>
      )}
      <ul className="kart-forklaring">
        <li>
          <span className="kart-prove kart-usett" aria-hidden="true" />
          {t.kartUsett}
        </li>
        <li>
          <span className="kart-prove kart-sett" aria-hidden="true" />
          {t.kartSett}
        </li>
        <li>
          <span className="kart-prove kart-sitter" aria-hidden="true" />
          {t.kartSitter}
        </li>
        {biter.some((b) => b.utenfor) && (
          <li>
            <span className="kart-prove kart-usett utenfor" aria-hidden="true" />
            {t.kartNeste}
          </li>
        )}
      </ul>
      <p className="dempet">{t.kartTelt(sitter, sett, inne.length)}</p>
    </div>
  );
}
