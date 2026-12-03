// Kjører analysen av et parti i nettleseren: Stockfish og Maia på hver stilling, trekk for trekk fra
// starten, så de første merkene kommer mens resten regnes ut (ADR 0015).

import { useEffect, useRef, useState } from 'react';
import { Chess, normalizeMove } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { parseUci } from 'chessops/util';
import { type Menneskelig, menneskelig } from '../../motor/maia';
import { type Analyse, analyser } from '../../motor/stockfish';
import { type Motorvurdering, type Parti, type Trekkdom, dom, maVurderes, snu } from './analyse';

/** Det som er funnet om én stilling i partiet. */
export type Stillingsanalyse = {
  /** Stockfish sine beste trekk, sett fra den som er i trekket. Tom når stillingen er slutt. */
  linjer?: Analyse;
  menneskelig?: Menneskelig;
  /** Dommen over trekket som ble spilt fra stillingen. */
  dom?: Trekkdom | null;
  /** Alle trekk Stockfish har vurdert i stillingen, sett fra den som er i trekket. */
  vurderinger?: Map<string, Motorvurdering>;
};

export type Eloer = { hvit: number; sort: number };

export type Analysetilstand = {
  stillinger: Stillingsanalyse[];
  /** Antall trekk som har fått sin dom (eller ikke kan få noen). */
  ferdige: number;
  feil: { stockfish: boolean; maia: boolean };
};

/** Alle stillingene i partiet: før første trekk og etter hvert trekk. */
export const stillingerI = (parti: Parti) => [parti.startFen, ...parti.trekk.map((t) => t.fenEtter)];

const tom = (parti: Parti): Analysetilstand => ({
  stillinger: stillingerI(parti).map(() => ({})),
  ferdige: 0,
  feil: { stockfish: false, maia: false },
});

/** Vurderingen etter et trekk som ikke er på partiets vei, sett fra den som trakk. */
export async function etterTrekk(fen: string, uci: string): Promise<Motorvurdering | null> {
  const pos = Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
  const trekk = parseUci(uci);
  if (!trekk) return null;
  pos.play(normalizeMove(pos, trekk));
  const [beste] = await analyser(makeFen(pos.toSetup()), 1);
  return beste ? snu(beste) : null;
}

/**
 * Lar Stockfish vurdere de vanlige trekkene på nivået som ikke alt er i `vurderinger`, og legger dem
 * inn der. Stopper når `avbrutt` sier det.
 */
async function vurderVanlige(fen: string, mennesker: Menneskelig, vurderinger: Map<string, Motorvurdering>, avbrutt: () => boolean) {
  for (const uci of maVurderes(mennesker, vurderinger.keys())) {
    const v = await etterTrekk(fen, uci).catch(() => null);
    if (avbrutt()) return;
    if (v) vurderinger.set(uci, v);
  }
}

/**
 * Analysen av én stilling utenfor partiet, i en sidelinje: Stockfish, Maia for den som er i trekket,
 * og vurderingen av de vanlige trekkene. Null før Stockfish og Maia har svart.
 */
export function useStilling(fen: string | null, egen: number, motstander: number): Stillingsanalyse | null {
  const [svar, setSvar] = useState<{ fen: string; analyse: Stillingsanalyse } | null>(null);
  useEffect(() => {
    if (!fen) return;
    let avbrutt = false;
    (async () => {
      const [linjer, mennesker] = await Promise.all([
        analyser(fen).catch(() => undefined),
        menneskelig(fen, egen, motstander).catch(() => undefined),
      ]);
      if (avbrutt) return;
      const vurderinger = new Map<string, Motorvurdering>((linjer ?? []).filter((l) => l.uci).map((l) => [l.uci, l]));
      setSvar({ fen, analyse: { linjer, menneskelig: mennesker, vurderinger: new Map(vurderinger) } });
      if (!linjer || !mennesker) return;
      await vurderVanlige(fen, mennesker, vurderinger, () => avbrutt);
      if (!avbrutt) setSvar({ fen, analyse: { linjer, menneskelig: mennesker, vurderinger } });
    })();
    return () => {
      avbrutt = true;
    };
  }, [fen, egen, motstander]);
  return svar && svar.fen === fen ? svar.analyse : null;
}

/**
 * Analysen av partiet med ratingene i `eloer`. Endres ratingene, regnes bare Maia på nytt: Stockfish
 * husker stillingene den har sett.
 */
export function useAnalyse(parti: Parti, eloer: Eloer): Analysetilstand {
  const [tilstand, setTilstand] = useState(() => tom(parti));
  // Når ratingene endres, står de gamle merkene til de nye er regnet ut, så listen ikke blinker.
  const sist = useRef(tilstand);

  useEffect(() => {
    let avbrutt = false;
    const fens = stillingerI(parti);
    const t: Analysetilstand = { ...tom(parti), stillinger: [...sist.current.stillinger] };
    const vis = () => {
      if (avbrutt) return;
      sist.current = { ...t, stillinger: [...t.stillinger], feil: { ...t.feil } };
      setTilstand(sist.current);
    };

    /** Vurderingene og dommen over trekk nummer `i`, når stillingen før og etter er analysert. */
    async function dom_(i: number): Promise<Pick<Stillingsanalyse, 'dom' | 'vurderinger'>> {
      const for_ = t.stillinger[i];
      const etter = t.stillinger[i + 1];
      const beste = for_.linjer?.[0];
      const neste = etter.linjer?.[0];
      if (!beste || !neste || !for_.menneskelig) return { dom: null };
      const spilt = parti.trekk[i].uci;
      const vurderinger = new Map<string, Motorvurdering>(for_.linjer!.map((l) => [l.uci, l]));
      if (!vurderinger.has(spilt)) vurderinger.set(spilt, snu(neste));
      await vurderVanlige(fens[i], for_.menneskelig, vurderinger, () => avbrutt);
      return { dom: dom(beste, spilt, vurderinger, for_.menneskelig), vurderinger };
    }

    (async () => {
      for (let i = 0; i < fens.length; i++) {
        const hvit = fens[i].split(' ')[1] === 'w';
        const [egen, motstander] = hvit ? [eloer.hvit, eloer.sort] : [eloer.sort, eloer.hvit];
        const [linjer, mennesker] = await Promise.all([
          analyser(fens[i]).catch(() => {
            t.feil.stockfish = true;
            return undefined;
          }),
          // Etter siste trekk er det ingenting å spå.
          i < parti.trekk.length
            ? menneskelig(fens[i], egen, motstander).catch(() => {
                t.feil.maia = true;
                return undefined;
              })
            : undefined,
        ]);
        if (avbrutt) return;
        t.stillinger[i] = { linjer, menneskelig: mennesker };
        if (i > 0) {
          t.stillinger[i - 1] = { ...t.stillinger[i - 1], ...(await dom_(i - 1)) };
          if (avbrutt) return;
          t.ferdige = i;
        }
        vis();
      }
    })();
    return () => {
      avbrutt = true;
    };
  }, [parti, eloer]);

  return tilstand;
}
