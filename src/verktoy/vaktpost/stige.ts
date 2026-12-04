// **Stigen** i vaktposten: ratingen og tempoet brukeren øver på, som justeres etter hvordan det går
// (ADR 0016). Hver rating har fire **Grader**: bronse i rolig tempo, sølv i vanlig, gull i raskt og
// krone i raskt med strengere krav. Kronen flytter brukeren 100 opp. Går det dårlig, går stigen ett
// trinn ned. Stigen lagres ikke: den regnes ut av partiene i vaktboka, så den følger med kontoen og
// sikkerhetskopien av seg selv.

import type { Tempo } from './lager';
import { type Partiutfall, type Sammendrag, sammendrag } from './logikk';

export const MIN_ELO = 600;
export const MAKS_ELO = 2400;
/** Så mye flytter kronen ratingen opp, og et trinn ned fra bronse flytter den ned. */
export const STIGE_STEG = 100;

export const GRADER = ['bronse', 'solv', 'gull', 'krone'] as const;
export type Grad = (typeof GRADER)[number];

/** Det som skal til for en grad: tempoet, og årvåkenheten og presisjonen som må nås. */
export type Krav = { tempo: Tempo; arvakenhet: number; presisjon: number };
export const KRAV: Record<Grad, Krav> = {
  bronse: { tempo: 'rolig', arvakenhet: 0.6, presisjon: 0.6 },
  solv: { tempo: 'vanlig', arvakenhet: 0.6, presisjon: 0.6 },
  gull: { tempo: 'raskt', arvakenhet: 0.6, presisjon: 0.6 },
  krone: { tempo: 'raskt', arvakenhet: 0.75, presisjon: 0.75 },
};

/** Et trinn avgjøres først etter minst så mange partier … */
export const STIGE_PARTIER = 3;
/** … og så mange kritiske stillinger. */
export const STIGE_KRITISKE = 8;
/** Er årvåkenheten lavere enn dette, går stigen ett trinn ned. */
export const STIGE_NED = 0.3;

/** Det stigen trenger fra et parti. Partiene som ikke er spilt på stigen, teller ikke. */
export type Stigeparti = Partiutfall & { elo: number; tempo: Tempo; stige?: boolean };

export type Stigestand = {
  elo: number;
  /** Graden brukeren øver mot. */
  grad: Grad;
  tempo: Tempo;
  krav: Krav;
  /**
   * Partiene som teller mot graden nå: de siste på trinnet, så mange som skal til for å avgjøre det,
   * eller alle på trinnet når det ikke er nok ennå.
   */
  vindu: Sammendrag;
  /** Om vinduet har nok partier og kritiske stillinger til å avgjøre trinnet. */
  avgjort: boolean;
  /** Den høyeste graden brukeren har vunnet på hver rating. */
  beste: Record<number, Grad>;
  /** Om stigen har flyttet seg noen gang, så første parti kan spilles på en rating brukeren velger. */
  begynt: boolean;
};

/** Det minste vinduet bakerst i partiene som avgjør trinnet, eller null når det ikke er nok. */
function avgjorendeVindu(partier: Partiutfall[]): Partiutfall[] | null {
  let kritiske = 0;
  for (let n = partier.length - 1; n >= 0; n--) {
    kritiske += partier[n].kritiske.length;
    const antall = partier.length - n;
    if (antall >= STIGE_PARTIER && kritiske >= STIGE_KRITISKE) return partier.slice(n);
  }
  return null;
}

const nadd = (s: Sammendrag, k: Krav) => (s.arvakenhet ?? 0) >= k.arvakenhet && (s.presisjon ?? 0) >= k.presisjon;

/**
 * Hvor brukeren står på stigen etter partiene, eldst først. `start`: ratingen stigen begynner på når
 * ingen partier er spilt på den.
 */
export function stigen(partier: Stigeparti[], start: number): Stigestand {
  const paStigen = partier.filter((p) => p.stige);
  let elo = paStigen[0]?.elo ?? start;
  let g = 0;
  let trinn: Stigeparti[] = [];
  const beste: Record<number, Grad> = {};
  const vinn = (e: number, grad: Grad) => {
    if (!beste[e] || GRADER.indexOf(beste[e]) < GRADER.indexOf(grad)) beste[e] = grad;
  };
  for (const p of paStigen) {
    // Et parti fra et annet trinn, for eksempel spilt på en annen enhet før den var synket, hopper vi over.
    if (p.elo !== elo || p.tempo !== KRAV[GRADER[g]].tempo) continue;
    trinn.push(p);
    const vindu = avgjorendeVindu(trinn);
    if (!vindu) continue;
    const s = sammendrag(vindu);
    if (nadd(s, KRAV[GRADER[g]])) {
      vinn(elo, GRADER[g]);
      if (g < GRADER.length - 1) g++;
      else if (elo < MAKS_ELO) {
        elo = Math.min(MAKS_ELO, elo + STIGE_STEG);
        g = 0;
      } else continue;
    } else if ((s.arvakenhet ?? 0) < STIGE_NED) {
      if (g > 0) g--;
      else if (elo > MIN_ELO) elo = Math.max(MIN_ELO, elo - STIGE_STEG);
      else continue;
    } else continue;
    trinn = [];
  }
  const grad = GRADER[g];
  const vindu = avgjorendeVindu(trinn);
  return {
    elo,
    grad,
    tempo: KRAV[grad].tempo,
    krav: KRAV[grad],
    vindu: sammendrag(vindu ?? trinn),
    avgjort: vindu !== null,
    beste,
    begynt: paStigen.length > 0,
  };
}

/** Hva som skjedde på stigen mellom to stander: en ny grad, et trinn ned, eller ingenting. */
export type Endring = { slag: 'opp'; grad: Grad; elo: number } | { slag: 'ned' } | null;

export function endring(for_: Stigestand, etter: Stigestand): Endring {
  const plass = (s: Stigestand) => s.elo * 10 + GRADER.indexOf(s.grad);
  if (plass(etter) > plass(for_)) return { slag: 'opp', grad: for_.grad, elo: for_.elo };
  if (plass(etter) < plass(for_)) return { slag: 'ned' };
  // På toppen står stigen stille, men kronen kan likevel være vunnet.
  if (etter.beste[for_.elo] !== for_.beste[for_.elo] && etter.beste[for_.elo])
    return { slag: 'opp', grad: etter.beste[for_.elo], elo: for_.elo };
  return null;
}
