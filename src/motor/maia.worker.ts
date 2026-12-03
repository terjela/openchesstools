// Maia-3 i en egen tråd, så siden ikke stopper opp mens modellen regner (ADR 0015). Tar imot en
// kodet stilling med rating for begge og sender tilbake modellens rå tall.

import * as ort from 'onnxruntime-web/wasm';

// Modellen ligger i public/maia (scripts/hent-maia.mjs). Kjøremotoren pakker Vite inn i bygget.
const MAPPE = `${import.meta.env.BASE_URL}maia/`;
// Flere tråder krever at siden er isolert (COOP/COEP). Én tråd er rask nok: rundt 50 ms per stilling.
ort.env.wasm.numThreads = 1;

export type Sporsmal = { id: number; stilling: Float32Array; egen: number; motstander: number };
export type Svar = { id: number; trekk: Float32Array; verdi: Float32Array } | { id: number; feil: string };

// «basic»: de mer aggressive optimaliseringene har en feil med fp16 i denne modellen.
const okt = ort.InferenceSession.create(`${MAPPE}maia3-5m.fp16.onnx`, {
  graphOptimizationLevel: 'basic',
  executionProviders: ['wasm'],
});

self.onmessage = async (e: MessageEvent<Sporsmal>) => {
  const { id, stilling, egen, motstander } = e.data;
  try {
    const ut = await (
      await okt
    ).run({
      tokens: new ort.Tensor('float32', stilling, [1, 64, 12]),
      elo_self: new ort.Tensor('float32', Float32Array.of(egen), [1]),
      elo_oppo: new ort.Tensor('float32', Float32Array.of(motstander), [1]),
    });
    const svar: Svar = {
      id,
      trekk: ut.logits_move.data as Float32Array,
      verdi: ut.logits_value.data as Float32Array,
    };
    self.postMessage(svar);
  } catch (feil) {
    self.postMessage({ id, feil: String(feil) } satisfies Svar);
  }
};
