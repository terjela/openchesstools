import type { CSSProperties } from 'react';
import { tekst } from '../tekst';
import { type Vurdering, hvitsAndel } from './vurdering';

type Props = {
  /** Vurderingen av stillingen på brettet, sett fra hvit. Null før Stockfish har svart første gang. */
  vurdering: Vurdering | null;
  /** hvilken farge som står nederst på brettet; den fargens del av stolpen er nederst */
  nederst: 'white' | 'black';
  /** Vurderingen gjelder en annen stilling enn den som vises nå, og blir snart byttet ut. */
  gammel?: boolean;
  /** Vannrett over brettet i stedet for loddrett ved siden av, med hvit til venstre (økten på mobil). */
  liggende?: boolean;
};

/**
 * Stolpen ved siden av brettet som viser hvem som står best ifølge Stockfish, slik som i andre
 * sjakkprogrammer: den hvite delen vokser med hvits fordel. Tallet står i enden til den som står best.
 */
export function Vurderingsstolpe({ vurdering, nederst, gammel = false, liggende = false }: Props) {
  const b = tekst.brett;
  const andel = vurdering ? hvitsAndel(vurdering) : 0.5;
  const hvitBest = !vurdering || vurdering.cp >= 0;
  const tall = vurdering ? b.vurderingKort(vurdering) : '';
  // Liggende er stolpen en tynn stripe, og tallet står ved siden av den i stedet for inni.
  if (liggende)
    return (
      <div
        className={`vurderingsstolpe liggende${gammel || !vurdering ? ' gammel' : ''}`}
        role="img"
        aria-label={vurdering ? b.vurderingsstolpe(b.vurdering(vurdering)) : b.vurderingVenter}
        style={{ '--hvit': andel } as CSSProperties}
      >
        <span className="vurderingsstolpe-felt">
          <span className="vurderingsstolpe-hvit" />
        </span>
        <span className="vurderingsstolpe-tall" aria-hidden="true">
          {tall}
        </span>
      </div>
    );
  return (
    <div
      className={`vurderingsstolpe${nederst === 'black' ? ' snudd' : ''}${gammel || !vurdering ? ' gammel' : ''}`}
      role="img"
      aria-label={vurdering ? b.vurderingsstolpe(b.vurdering(vurdering)) : b.vurderingVenter}
      style={{ '--hvit': andel } as CSSProperties}
    >
      <span className="vurderingsstolpe-hvit" />
      {tall && (
        <span className={`vurderingsstolpe-tall ${hvitBest ? 'hos-hvit' : 'hos-sort'}`} aria-hidden="true">
          {tall}
        </span>
      )}
    </div>
  );
}
