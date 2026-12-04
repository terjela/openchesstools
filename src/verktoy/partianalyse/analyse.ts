// Partianalysen uten nettleser: PGN inn, og merkingen av hvert trekk ut fra Stockfish og Maia
// (ADR 0015). Ordene er forklart i GLOSSARY.md under «Partianalysen».

import { makeFen } from 'chessops/fen';
import { parsePgn, startingPosition } from 'chessops/pgn';
import { makeSan, parseSan } from 'chessops/san';
import type { Color } from 'chessops/types';
import type { Menneskelig } from '../../motor/maiakoding';
import { type Partitrekk, vanligUci } from '../../brett/trekk';
import { FEIL_FALL, type Motorvurdering, sjanse } from '../../motor/rekkevidde';

// Det som er felles med andre verktøy, ligger i brett/trekk.ts og motor/rekkevidde.ts. Det
// eksporteres også herfra, så partianalysen har alt på ett sted.
export { type Partitrekk, sanAv, spillFraBrettet, spillUci, vanligUci } from '../../brett/trekk';
export {
  FEIL_FALL,
  KANDIDATER,
  type Kandidat,
  MINSTE_ANDEL,
  type Motorvurdering,
  REKKEVIDDE,
  VANLIGSTE,
  besteInnenRekkevidde,
  innenRekkevidde,
  maVurderes,
  sjanse,
  snu,
} from '../../motor/rekkevidde';

/** En **Felle** er en stilling der minst så stor andel av spillerne på nivået gjør en feil. */
export const FELLE_ANDEL = 0.5;

export type Parti = {
  hvit: string;
  sort: string;
  hvitElo?: number;
  sortElo?: number;
  resultat?: string;
  startFen: string;
  trekk: Partitrekk[];
};

export type Lesefeil = { feil: 'tom' } | { feil: 'ulovlig'; nummer: number; farge: Color; san: string };

const rating = (verdi: string | undefined) => {
  const tall = Number(verdi);
  return verdi && Number.isFinite(tall) && tall > 0 ? Math.round(tall) : undefined;
};

/** Det første partiet i en PGN, med hovedlinjen. Varianter og kommentarer hoppes over. */
export function lesPgn(tekst: string): Parti | Lesefeil {
  const parti = parsePgn(tekst).find((p) => p.moves.children.length > 0);
  if (!parti) return { feil: 'tom' };
  const pos = startingPosition(parti.headers);
  if (pos.isErr) return { feil: 'tom' };
  const stilling = pos.value;
  const startFen = makeFen(stilling.toSetup());
  const trekk: Partitrekk[] = [];
  for (const node of parti.moves.mainline()) {
    const farge = stilling.turn;
    const nummer = stilling.fullmoves;
    const m = parseSan(stilling, node.san);
    if (!m) return { feil: 'ulovlig', nummer, farge, san: node.san };
    const fenFor = makeFen(stilling.toSetup());
    const uci = vanligUci(stilling, m);
    const san = makeSan(stilling, m);
    stilling.play(m);
    trekk.push({ san, uci, fra: uci.slice(0, 2), til: uci.slice(2, 4), farge, nummer, fenFor, fenEtter: makeFen(stilling.toSetup()) });
  }
  const h = parti.headers;
  const navn = (v: string | undefined) => (v && v !== '?' ? v : '');
  const resultat = h.get('Result');
  return {
    hvit: navn(h.get('White')),
    sort: navn(h.get('Black')),
    hvitElo: rating(h.get('WhiteElo')),
    sortElo: rating(h.get('BlackElo')),
    resultat: resultat && resultat !== '*' ? resultat : undefined,
    startFen,
    trekk,
  };
}

export type Merke = 'glipp' | 'naturlig' | 'funnet';

export type Trekkdom = {
  merke: Merke | null;
  /** Hvor mye vinnersjansen falt mot det beste trekket. */
  fall: number;
  /** Andelen på nivået som spiller et trekk Stockfish har vurdert og som ikke er en feil. */
  holder: number;
  /** Andelen på nivået som spiller et trekk Stockfish har vurdert og som er en feil. */
  feiler: number;
  felle: boolean;
};

/**
 * Merker et trekk. `beste`: vurderingen av det beste trekket. `vurderinger`: alle trekk Stockfish har
 * vurdert i stillingen, også det som ble spilt, sett fra den som trakk. `menneskelig`: hva spillere
 * på nivået spiller her.
 */
export function dom(
  beste: Motorvurdering,
  spilt: string,
  vurderinger: Map<string, Motorvurdering>,
  menneskelig: Menneskelig,
): Trekkdom | null {
  const v = vurderinger.get(spilt);
  if (!v) return null;
  const topp = sjanse(beste);
  const fall = (m: Motorvurdering) => Math.max(0, topp - sjanse(m));
  let holder = 0;
  let feiler = 0;
  for (const m of menneskelig.trekk) {
    const vm = vurderinger.get(m.uci);
    if (!vm) continue;
    if (fall(vm) >= FEIL_FALL) feiler += m.andel;
    else holder += m.andel;
  }
  const felle = feiler >= FELLE_ANDEL;
  const tap = fall(v);
  const merke: Merke | null = tap >= FEIL_FALL ? (holder >= 1 - FELLE_ANDEL ? 'glipp' : 'naturlig') : felle ? 'funnet' : null;
  return { merke, fall: tap, holder, feiler, felle };
}

