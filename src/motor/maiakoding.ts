// Stillinger og trekk slik Maia-3 vil ha dem (ADR 0015), etter maia3/dataset.py og maia3/utils.py i
// CSSLab/maia3. Modellen ser alltid brettet fra den som er i trekket: når sort er i trekket, speiles
// brettet loddrett og fargene byttes, så sort spiller «oppover» som hvit.

import type { Position } from 'chessops/chess';
import type { Role } from 'chessops/types';
import { makeUci } from 'chessops/util';

/** Kanalene per felt: egne brikker i 0–5, motstanderens i 6–11. */
const BRIKKER: Role[] = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
/** Rekkefølgen på forvandlingene i ordforrådet. */
const FORVANDLINGER: Role[] = ['queen', 'rook', 'bishop', 'knight'];
/** Antall trekk modellen kjenner: alle fra–til-par (64 × 64) og 256 forvandlinger. */
export const ORDFORRAD = 64 * 64 + 8 * 8 * 4;

/** Feltet sett fra den som er i trekket: a1 blir a8 når sort er i trekket. */
const speil = (felt: number, sort: boolean) => (sort ? felt ^ 56 : felt);

/** Stillingen som 64 × 12 tall, felt for felt fra a1, sett fra den som er i trekket. */
export function kodStilling(pos: Position): Float32Array {
  const sort = pos.turn === 'black';
  const t = new Float32Array(64 * 12);
  for (const felt of pos.board.occupied) {
    const brikke = pos.board.get(felt)!;
    const kanal = BRIKKER.indexOf(brikke.role) + (brikke.color === pos.turn ? 0 : 6);
    t[speil(felt, sort) * 12 + kanal] = 1;
  }
  return t;
}

/** Plassen et trekk har i modellens ordforråd, sett fra den som er i trekket. */
export function trekkindeks(fra: number, til: number, forvandling: Role | undefined, sort: boolean): number {
  const f = speil(fra, sort);
  const t = speil(til, sort);
  if (!forvandling) return f * 64 + t;
  return 64 * 64 + ((f & 7) * 8 + (t & 7)) * 4 + FORVANDLINGER.indexOf(forvandling);
}

/** Alle lovlige trekk, i UCI med rokade som kongetrekk (e1g1), og plassen deres i ordforrådet. */
export function lovligeTrekk(pos: Position): { uci: string; indeks: number }[] {
  const sort = pos.turn === 'black';
  const trekk = new Map<string, number>();
  for (const [fra, mal] of pos.allDests()) {
    const brikke = pos.board.get(fra)!;
    for (const felt of mal) {
      let til = felt;
      // chessops skriver rokade som kongen til tårnet, og godtar også kongen to felt. Maia kjenner
      // bare kongen to felt, som python-chess.
      if (brikke.role === 'king' && (pos.board.get(til)?.color === brikke.color || Math.abs((til & 7) - (fra & 7)) > 1)) {
        til = (fra & 56) + ((til & 7) > (fra & 7) ? 6 : 2);
      }
      const sisteRad = brikke.role === 'pawn' && (til >> 3 === 7 || til >> 3 === 0);
      for (const forvandling of sisteRad ? FORVANDLINGER : [undefined]) {
        const uci = makeUci({ from: fra, to: til, promotion: forvandling });
        trekk.set(uci, trekkindeks(fra, til, forvandling, sort));
      }
    }
  }
  return [...trekk].map(([uci, indeks]) => ({ uci, indeks }));
}

const softmax = (tall: number[]) => {
  const maks = Math.max(...tall);
  const e = tall.map((x) => Math.exp(x - maks));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / sum);
};

/**
 * Hva mennesker på et nivå spiller i en stilling: andelen for hvert lovlige trekk, vanligst først, og
 * hvordan partier herfra pleier å ende for den som er i trekket.
 */
export type Menneskelig = {
  trekk: { uci: string; andel: number }[];
  gevinst: number;
  remis: number;
  tap: number;
};

/** Gjør modellens tall om til andeler for de lovlige trekkene. `verdi` er [tap, remis, gevinst]. */
export function tolk(pos: Position, trekklogits: ArrayLike<number>, verdi: ArrayLike<number>): Menneskelig {
  const lovlige = lovligeTrekk(pos);
  const andeler = softmax(lovlige.map((m) => trekklogits[m.indeks]));
  const [tap, remis, gevinst] = softmax(Array.from(verdi));
  return {
    trekk: lovlige.map((m, i) => ({ uci: m.uci, andel: andeler[i] })).sort((a, b) => b.andel - a.andel),
    gevinst,
    remis,
    tap,
  };
}
