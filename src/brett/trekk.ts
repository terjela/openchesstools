// Trekk spilt på brettet eller fra en motor, med stillingen før og etter. Felles for verktøyene som
// spiller gjennom et parti.

import { Chess, type Position, normalizeMove } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import type { Color, Move, NormalMove } from 'chessops/types';
import { makeUci, parseSquare, parseUci } from 'chessops/util';

/** Et trekk i et parti, med stillingen før og etter. */
export type Partitrekk = {
  san: string;
  /** UCI med rokade som kongen to felt (e1g1), som Stockfish og Maia. */
  uci: string;
  fra: string;
  til: string;
  farge: Color;
  /** Trekknummeret, som i notasjonen: 1 for både 1.e4 og 1…e5. */
  nummer: number;
  fenFor: string;
  fenEtter: string;
};

/** UCI for et trekk, med rokade som kongen to felt i stedet for kongen til tårnet. */
export function vanligUci(pos: Position, trekk: Move): string {
  const m = trekk as NormalMove;
  const brikke = pos.board.get(m.from);
  if (brikke?.role === 'king' && pos.board.get(m.to)?.color === brikke.color) {
    const til = (m.from & 56) + ((m.to & 7) > (m.from & 7) ? 6 : 2);
    return makeUci({ from: m.from, to: til });
  }
  return makeUci(m);
}

/** Et trekk i UCI som SAN i stillingen, eller null hvis det ikke er lovlig der. */
export function sanAv(pos: Position, uci: string): string | null {
  const trekk = parseUci(uci);
  if (!trekk) return null;
  const normalisert = normalizeMove(pos, trekk);
  return pos.isLegal(normalisert) ? makeSan(pos, normalisert) : null;
}

/** Stillingen i en FEN. FEN-ene her kommer alltid fra chessops, så de er gyldige. */
export const stilling = (fen: string) => Chess.fromSetup(parseFen(fen).unwrap()).unwrap();

/** Et trekk i en stilling som `Partitrekk`, eller null hvis det ikke er lovlig der. */
function somPartitrekk(fenFor: string, trekk: Move): Partitrekk | null {
  const pos = stilling(fenFor);
  const m = normalizeMove(pos, trekk);
  if (!pos.isLegal(m)) return null;
  const uci = vanligUci(pos, m);
  const san = makeSan(pos, m);
  const farge = pos.turn;
  const nummer = pos.fullmoves;
  pos.play(m);
  return { san, uci, fra: uci.slice(0, 2), til: uci.slice(2, 4), farge, nummer, fenFor, fenEtter: makeFen(pos.toSetup()) };
}

/** Et trekk i UCI spilt i stillingen, til en sidelinje. */
export function spillUci(fenFor: string, uci: string): Partitrekk | null {
  const trekk = parseUci(uci);
  return trekk ? somPartitrekk(fenFor, trekk) : null;
}

/**
 * Et trekk gjort på brettet, fra felt til felt, spilt i stillingen. En bonde som når siste rad, blir
 * dronning. Rokade kan gjøres med kongen to felt eller kongen til tårnet.
 */
export function spillFraBrettet(fenFor: string, fra: string, til: string): Partitrekk | null {
  const f = parseSquare(fra);
  const t = parseSquare(til);
  if (f === undefined || t === undefined) return null;
  const pos = stilling(fenFor);
  const bonde = pos.board.get(f)?.role === 'pawn' && (t >> 3 === 7 || t >> 3 === 0);
  return somPartitrekk(fenFor, { from: f, to: t, promotion: bonde ? 'queen' : undefined });
}
