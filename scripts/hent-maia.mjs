// Legger Maia-3 der nettleseren kan hente den (ADR 0015). Modellen hentes fra Hugging Face bare når
// den mangler, og sjekkes mot sha-256 så vi alltid bruker de samme vektene. Kjøremotoren
// (onnxruntime-web) pakker Vite selv inn i bygget.
//
//   node scripts/hent-maia.mjs           henter modellen bare når den mangler
//   node scripts/hent-maia.mjs --tving   henter den på nytt

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Maia-3 5M i fp16, konvertert til ONNX av bqrio fra UofTCSSLab/Maia3-5M. Vektene er sammenlignet med
// det offisielle sjekkpunktet: alle er like, bortsett fra hodet for tenketid, som ikke er med.
const MODELL = 'maia3-5m.fp16.onnx';
const REVISJON = '923df9a2e9396b54a09b168bb858ebbd5e5b76bc';
const SHA256 = 'ca22fc3031975932e693f9758149302efc177749165443ed52de828add8864fa';
const URL = `https://huggingface.co/bqrio/maia3-onnx/resolve/${REVISJON}/${MODELL}`;

const MAPPE = 'public/maia';
mkdirSync(MAPPE, { recursive: true });

const sha = (data) => createHash('sha256').update(data).digest('hex');
const sti = `${MAPPE}/${MODELL}`;
if (!existsSync(sti) || process.argv.includes('--tving') || sha(readFileSync(sti)) !== SHA256) {
  console.log(`Henter ${URL}`);
  const svar = await fetch(URL);
  if (!svar.ok) throw new Error(`Fikk ${svar.status} for ${URL}`);
  const data = Buffer.from(await svar.arrayBuffer());
  if (sha(data) !== SHA256) throw new Error(`${MODELL} har feil sha-256: ${sha(data)}`);
  writeFileSync(sti, data);
}
