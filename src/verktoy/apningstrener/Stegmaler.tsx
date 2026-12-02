// Måleren for neste steg på stigen i en åpning (se «Stige» i GLOSSARY.md). Den står på kortene i
// oversikten, på hylla og i økta, så brukeren ser at hvert svar bringer neste steg nærmere.

import type { CSSProperties } from 'react';
import { prosent, tekst } from '../../tekst';
import type { NesteSteg } from './logikk';
import { type Grad, GRADER, gradFor } from './trofeer';
import './stegmaler.css';

const t = tekst.apningstrener;

/** Så nær neste steg står måleren fremhevet. */
const NESTEN = 0.9;

/**
 * `neste`: fra `nesteSteg`, null når alt er låst opp og mestret. `grad`: den høyeste graden brukeren
 * har vunnet på stigen. Med belønninger på har måleren fargen til graden neste steg gir, og sier hvilken
 * grad det er når den er ny. Uten belønninger står det bare «neste steg».
 */
export function Stegmaler({ neste, grad, belonninger }: { neste: NesteSteg | null; grad?: Grad; belonninger: boolean }) {
  const mal = neste ? gradFor(neste.steg) : 'krone';
  const andel = neste?.andel ?? 1;
  const pst = prosent(andel);
  const nyGrad = belonninger && GRADER.indexOf(mal) > (grad ? GRADER.indexOf(grad) : -1);
  const tekst_ = !neste ? t.altMestret : nyGrad ? t.tilGrad(pst, t.belonninger.grader[mal]) : t.tilNesteSteg(pst);
  const klasser = ['stegmaler', belonninger && `grad-${mal}`, neste && andel >= NESTEN && 'nesten'];
  return (
    <span className={klasser.filter(Boolean).join(' ')}>
      <span
        className="stegmaler-stolpe"
        role="meter"
        aria-label={t.motNesteSteg}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(andel * 100)}
        aria-valuetext={tekst_}
      >
        <span style={{ '--andel': andel } as CSSProperties} />
      </span>
      <span className="stegmaler-tekst">{tekst_}</span>
    </span>
  );
}
