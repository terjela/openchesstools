// Henter stillingslageret og forklaringene fra en GitHub-release når de mangler lokalt.
// Filene er for store til git (ADR 0006, 0008) og tar timer å bygge, så byggeserveren
// laster ned de ferdige filene i stedet for å kjøre «npm run data».
//
//   node scripts/hent-data.mjs           henter bare filer som mangler
//   node scripts/hent-data.mjs --tving   henter alle på nytt

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { DATA_VERSJON, FILER, REPO } from './datarelease.mjs';

const tving = process.argv.includes('--tving');
mkdirSync('public/data', { recursive: true });

for (const fil of FILER) {
  const sti = `public/data/${fil}`;
  if (existsSync(sti) && !tving) continue;
  const url = `https://github.com/${REPO}/releases/download/${DATA_VERSJON}/${fil}`;
  console.log(`Henter ${url}`);
  const svar = await fetch(url);
  if (!svar.ok) throw new Error(`Fikk ${svar.status} for ${url}`);
  writeFileSync(sti, Buffer.from(await svar.arrayBuffer()));
}
