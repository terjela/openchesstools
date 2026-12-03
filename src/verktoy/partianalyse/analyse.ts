// Partianalysen uten nettleser: PGN inn, og merkingen av hvert trekk ut fra Stockfish og Maia
// (ADR 0015). Ordene er forklart i GLOSSARY.md under «Partianalysen».

import { Chess, type Position } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { parsePgn, startingPosition } from 'chessops/pgn';
import { makeSan, parseSan } from 'chessops/san';
import type { Color, Move, NormalMove } from 'chessops/types';
import { makeUci, parseSquare, parseUci } from 'chessops/util';
import { normalizeMove } from 'chessops/chess';
import type { Menneskelig } from '../../motor/maiakoding';

/** Et trekk i partiet, med stillingen før og etter. */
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

const rating = (verdi: string | undefined) => {
  const tall = Number(verdi);
  return verdi && Number.isFinite(tall) && tall > 0 ? Math.round(tall) : undefined;
};

/** Stillingen i en FEN. FEN-ene her kommer alltid fra chessops, så de er gyldige. */
const stilling = (fen: string) => Chess.fromSetup(parseFen(fen).unwrap()).unwrap();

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

/** Stockfish sin vurdering sett fra den som er i trekket, i centibønder. Ved matt er `cp` ±10000. */
export type Motorvurdering = { cp: number; matt?: number };

/** Snur en vurdering til motstanderens side. */
export const snu = (v: Motorvurdering): Motorvurdering =>
  v.matt === undefined ? { cp: -v.cp || 0 } : { cp: -v.cp || 0, matt: -v.matt || 0 };

/**
 * Vinnersjansen fra 0 til 1 for den vurderingen gjelder, etter Lichess sin formel. Et trekk måles i
 * hvor mye vinnersjansen faller, så et bondetap teller mye i en lik stilling og lite når partiet
 * uansett er vunnet eller tapt.
 */
export function sjanse(v: Motorvurdering): number {
  if (v.matt !== undefined) return v.cp > 0 ? 1 : 0;
  return 1 / (1 + Math.exp(-0.00368208 * v.cp));
}

/** Et trekk er en feil når vinnersjansen faller minst så mye mot det beste trekket. I en lik stilling er det rundt én bonde. */
export const FEIL_FALL = 0.1;
/** En **Felle** er en stilling der minst så stor andel av spillerne på nivået gjør en feil. */
export const FELLE_ANDEL = 0.5;
/** Så mange av de vanligste trekkene på nivået vurderes av Stockfish, om de ikke alt er vurdert. */
export const VANLIGSTE = 6;
/** Trekk som spilles sjeldnere enn dette, vurderes ikke for seg. */
export const MINSTE_ANDEL = 0.05;
/** Et trekk er **Innen rekkevidde** når minst så stor andel på nivået spiller det. */
export const REKKEVIDDE = 0.1;
/** Så mange trekk innen rekkevidde vises. */
export const KANDIDATER = 5;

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
 * De vanligste trekkene på nivået som Stockfish ikke har vurdert ennå. De må vurderes for at
 * andelene i `dom` skal stemme.
 */
export function maVurderes(menneskelig: Menneskelig, vurdert: Iterable<string>): string[] {
  const kjent = new Set(vurdert);
  return menneskelig.trekk
    .slice(0, VANLIGSTE)
    .filter((m) => m.andel >= MINSTE_ANDEL && !kjent.has(m.uci))
    .map((m) => m.uci);
}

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

/**
 * Et trekk innen rekkevidde, med Stockfish sin vurdering sett fra den som trekker, og om det holder.
 * `vurdering` og `fall` er null når trekket ikke er vurdert.
 */
export type Kandidat = {
  uci: string;
  andel: number;
  vurdering: Motorvurdering | null;
  fall: number | null;
  holder: boolean | null;
};

/**
 * Trekkene **Innen rekkevidde** i stillingen, vanligst først. Det vanligste trekket er alltid med,
 * også når ingen trekk spilles av mange nok.
 */
export function innenRekkevidde(
  menneskelig: Menneskelig,
  vurderinger: Map<string, Motorvurdering>,
  beste: Motorvurdering,
): Kandidat[] {
  const topp = sjanse(beste);
  return menneskelig.trekk
    .filter((m, i) => i === 0 || m.andel >= REKKEVIDDE)
    .slice(0, KANDIDATER)
    .map((m) => {
      const v = vurderinger.get(m.uci) ?? null;
      const fall = v ? Math.max(0, topp - sjanse(v)) : null;
      return { uci: m.uci, andel: m.andel, vurdering: v, fall, holder: fall === null ? null : fall < FEIL_FALL };
    });
}

/** **Beste trekk innen rekkevidde**: det som taper minst av trekkene innen rekkevidde som holder, eller null. */
export function besteInnenRekkevidde(kandidater: Kandidat[]): Kandidat | null {
  return kandidater.filter((k) => k.holder).sort((a, b) => a.fall! - b.fall! || b.andel - a.andel)[0] ?? null;
}
