// Partiet i vaktposten blir til mens det vises: Maia trekker for begge sider på brukerens rating, og
// Stockfish og Maia vurderer hver stilling før den er ferdig vist (ADR 0016).

import { useEffect, useRef, useState } from 'react';
import { INITIAL_FEN } from 'chessops/fen';
import { type Partitrekk, spillUci, stilling } from '../../brett/trekk';
import { menneskelig } from '../../motor/maia';
import { type Motorvurdering, sjanse, vurderVanlige } from '../../motor/rekkevidde';
import { analyser } from '../../motor/stockfish';
import {
  type Slutt,
  type Stillingsvurdering,
  bedom,
  erAvgjort,
  sluttIStillingen,
  trekkFra,
  vurder,
} from './logikk';

/** Så mange halvtrekk kan partiet ligge foran det brukeren ser. */
const FORAN = 8;

export type Vaktparti = {
  /** Stillingene i partiet: før første trekk og etter hvert trekk. */
  fens: string[];
  trekk: Partitrekk[];
  /**
   * Vurderingen av hver stilling. Mangler til den er regnet ut, og er null når den ikke kunne
   * vurderes (eller partiet er slutt i stillingen).
   */
  vurderinger: (Stillingsvurdering | null)[];
  /** Hvorfor partiet sluttet i den siste stillingen, når det har gjort det. */
  slutt: Slutt | null;
  feil: boolean;
};

const tomt = (): Vaktparti => ({ fens: [INITIAL_FEN], trekk: [], vurderinger: [], slutt: null, feil: false });

/**
 * Stillingen vurdert av Stockfish og Maia for den som er i trekket, eller null. `forFen` og `forrige`:
 * stillingen før og vurderingen av den, så det kan sees om trekket mellom var en bukk.
 */
async function vurderFen(
  fen: string,
  forFen: string | null,
  forrige: Stillingsvurdering | null,
  elo: number,
  avbrutt: () => boolean,
): Promise<Stillingsvurdering | null> {
  const [linjer, mennesker] = await Promise.all([analyser(fen), menneskelig(fen, elo, elo)]);
  if (avbrutt()) return null;
  const vurderinger = new Map<string, Motorvurdering>(linjer.filter((l) => l.uci).map((l) => [l.uci, l]));
  await vurderVanlige(fen, mennesker, vurderinger, avbrutt);
  const v = vurder(linjer[0], vurderinger, mennesker);
  return v && bedom(v, fen, forFen, forrige);
}

/**
 * Et nytt parti mellom to spillere på ratingen `elo`, laget og vurdert noen halvtrekk foran stillingen
 * `vist`, som brukeren ser nå. Komponenten som bruker den, får en ny nøkkel for hvert parti.
 */
export function useVaktparti(elo: number, vist: number): Vaktparti {
  const [parti, setParti] = useState(tomt);
  const visning = useRef(vist);
  useEffect(() => {
    visning.current = vist;
  }, [vist]);

  useEffect(() => {
    let avbrutt = false;
    const stopp = () => avbrutt;
    const p = tomt();
    const vis = () => !avbrutt && setParti({ ...p, fens: [...p.fens], trekk: [...p.trekk], vurderinger: [...p.vurderinger] });
    const sjanser: number[] = [];

    (async () => {
      for (let i = 0; ; i++) {
        while (i > visning.current + FORAN) {
          await new Promise((ok) => setTimeout(ok, 150));
          if (avbrutt) return;
        }
        const fen = p.fens[i];
        const slutt = sluttIStillingen(stilling(fen), i);
        if (slutt) {
          p.vurderinger[i] = null;
          p.slutt = slutt;
          return vis();
        }
        let v: Stillingsvurdering | null;
        try {
          v = await vurderFen(fen, p.fens[i - 1] ?? null, p.vurderinger[i - 1] ?? null, elo, stopp);
        } catch {
          p.feil = true;
          return vis();
        }
        if (avbrutt) return;
        p.vurderinger[i] = v;
        sjanser.push(v ? sjanse(v.beste) : 0.5);
        if (v && erAvgjort(sjanser)) {
          p.slutt = 'avgjort';
          return vis();
        }
        const uci = v ? trekkFra(v.menneskelig, Math.random()) : null;
        const trekk = uci && spillUci(fen, uci);
        if (!trekk) {
          p.feil = true;
          return vis();
        }
        p.trekk.push(trekk);
        p.fens.push(trekk.fenEtter);
        vis();
      }
    })();
    return () => {
      avbrutt = true;
    };
  }, [elo]);

  return parti;
}
