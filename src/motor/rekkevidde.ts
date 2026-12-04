// Det verktøyene som bruker Stockfish og Maia sammen, deler: når et trekk er en feil, og hvilke trekk
// som er innen rekkevidde for en spiller på et nivå (ADR 0015).

import { Chess, normalizeMove } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { parseUci } from 'chessops/util';
import type { Menneskelig } from './maiakoding';
import { analyser } from './stockfish';

/**
 * Stockfish sin vurdering sett fra den som er i trekket, i centibønder. Ved matt er `cp` ±10000. `pv`:
 * hovedlinjen fra stillingen, med trekket først, når den er kjent.
 */
export type Motorvurdering = { cp: number; matt?: number; pv?: string[] };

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
/** Så mange av de vanligste trekkene på nivået vurderes av Stockfish, om de ikke alt er vurdert. */
export const VANLIGSTE = 6;
/** Trekk som spilles sjeldnere enn dette, vurderes ikke for seg. */
export const MINSTE_ANDEL = 0.05;
/** Et trekk er **Innen rekkevidde** når minst så stor andel på nivået spiller det. */
export const REKKEVIDDE = 0.1;
/** Så mange trekk innen rekkevidde vises. */
export const KANDIDATER = 5;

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

/** Vurderingen etter et trekk i stillingen, sett fra den som trakk. */
export async function etterTrekk(fen: string, uci: string): Promise<Motorvurdering | null> {
  const pos = Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
  const trekk = parseUci(uci);
  if (!trekk) return null;
  pos.play(normalizeMove(pos, trekk));
  const [beste] = await analyser(makeFen(pos.toSetup()), 1);
  return beste ? { ...snu(beste), pv: [uci, ...(beste.pv ?? [])] } : null;
}

/**
 * Lar Stockfish vurdere de vanlige trekkene på nivået som ikke alt er i `vurderinger`, og legger dem
 * inn der. Stopper når `avbrutt` sier det.
 */
export async function vurderVanlige(
  fen: string,
  mennesker: Menneskelig,
  vurderinger: Map<string, Motorvurdering>,
  avbrutt: () => boolean,
) {
  for (const uci of maVurderes(mennesker, vurderinger.keys())) {
    const v = await etterTrekk(fen, uci).catch(() => null);
    if (avbrutt()) return;
    if (v) vurderinger.set(uci, v);
  }
}
