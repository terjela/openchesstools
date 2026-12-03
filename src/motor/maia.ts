// Maia-3 i nettleseren: hva mennesker på et gitt nivå spiller i en stilling (ADR 0015). Stockfish sier
// hva som er best; Maia sier hva som er vanlig.

import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { type Menneskelig, kodStilling, tolk } from './maiakoding';
import type { Sporsmal, Svar } from './maia.worker';

export type { Menneskelig } from './maiakoding';

let worker: Worker | null = null;
let neste = 0;
const venter = new Map<number, { ok: (s: Svar) => void; feil: (e: Error) => void }>();
// Svarene huskes bare mens siden er åpen, som Stockfish sine (ADR 0004).
const minne = new Map<string, Promise<Menneskelig>>();

function start(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./maia.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<Svar>) => {
      venter.get(e.data.id)?.ok(e.data);
      venter.delete(e.data.id);
    };
    worker.onerror = () => {
      for (const v of venter.values()) v.feil(new Error('Maia kunne ikke starte'));
      venter.clear();
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

function spor(sporsmal: Omit<Sporsmal, 'id'>): Promise<Svar> {
  return new Promise((ok, feil) => {
    const id = ++neste;
    venter.set(id, { ok, feil });
    start().postMessage({ ...sporsmal, id } satisfies Sporsmal, [sporsmal.stilling.buffer]);
  });
}

/**
 * Hva spillere spiller i stillingen når den som er i trekket har ratingen `egen` og motstanderen
 * `motstander`. Samme spørsmål regnes bare én gang.
 */
export function menneskelig(fen: string, egen: number, motstander: number): Promise<Menneskelig> {
  const nokkel = `${fen.split(' ').slice(0, 4).join(' ')} ${egen} ${motstander}`;
  let svar = minne.get(nokkel);
  if (!svar) {
    const pos = Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
    svar = spor({ stilling: kodStilling(pos), egen, motstander }).then((s) => {
      if ('feil' in s) throw new Error(s.feil);
      return tolk(pos, s.trekk, s.verdi);
    });
    minne.set(nokkel, svar);
    svar.catch(() => minne.delete(nokkel));
  }
  return svar;
}
