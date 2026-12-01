// Stockfish sin vurdering av en stilling slik den vises ved brettet: alltid sett fra hvit, som i andre
// sjakkprogrammer. +0,5 betyr at hvit står bedre, −0,5 at sort gjør det.

/**
 * En vurdering sett fra hvit, i centibønder. Ved matt er `matt` antall trekk til matt: positivt når
 * hvit setter matt, negativt når sort gjør det, og 0 når stillingen er matt. Da er `cp` ±10000.
 */
export type Vurdering = { cp: number; matt?: number };

/** Snur en vurdering sett fra den som er i trekket, slik Stockfish gir den, til hvits side. */
export function fraHvit(v: { cp: number; matt?: number }, hvitITrekket: boolean): Vurdering {
  const fortegn = hvitITrekket ? 1 : -1;
  const cp = fortegn * v.cp || 0;
  return v.matt === undefined ? { cp } : { cp, matt: fortegn * v.matt || 0 };
}

/** Vurderinger større enn dette vises som like store, så stolpen ikke står helt fullt før det er matt. */
const TAK = 1000;

/**
 * Hvor stor del av stolpen som er hvit, fra 0 til 1: vinnersjansen etter Lichess sin formel, så
 * små fordeler synes og store fordeler ikke fyller hele stolpen. Matt fyller den helt.
 */
export function hvitsAndel(v: Vurdering): number {
  if (v.matt !== undefined) return v.cp > 0 ? 1 : 0;
  const cp = Math.max(-TAK, Math.min(TAK, v.cp));
  return 1 / (1 + Math.exp(-0.00368208 * cp));
}
