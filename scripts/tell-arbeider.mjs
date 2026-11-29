// Arbeidertråd for opptellingen i bygg-apningsdata.mjs. Tolker trekkene i en bunt partier og
// svarer med trekk og stilling etter hvert halvtrekk. Selve tellingen skjer i hovedtråden.
//
// Hovedtråden følger et parti bare gjennom stillinger den allerede kjenner, pluss ett halvtrekk.
// Den sender derfor nye kjente stillinger hit, og arbeideren slutter å tolke ett halvtrekk etter
// at partiet har forlatt dem. Det sparer mesteparten av arbeidet. Stopper arbeideren for tidlig
// (hovedtråden begynte å følge en stilling mens bunten var underveis), merkes partiet med null til
// slutt, og hovedtråden tolker resten selv. Resultatet blir det samme som i én tråd.

import { parentPort, workerData } from 'node:worker_threads';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';

const { maksPly, rot } = workerData;
const kjente = new Set([rot]);
const epd = (pos) => makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ');
const rensSan = (san) => san.replace(/[+#?!]/g, '');

parentPort.on('message', ({ id, partier, nye }) => {
  if (nye) {
    for (const e of nye) kjente.add(e);
    return;
  }
  // For hvert parti: [san, epd etter trekket, san, epd, …] til første ulovlige trekk, maksPly, eller
  // ett halvtrekk etter første ukjente stilling (da med null til slutt).
  const ut = partier.map((linje) => {
    const trekk = linje
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/\d+\.+/g, ' ')
      .trim()
      .split(/\s+/);
    const pos = Chess.default();
    const halvtrekk = [];
    // Hovedtråden teller et trekk fra en stilling den nettopp har begynt å følge, så det trengs ett
    // halvtrekk etter den første ukjente stillingen.
    let kjent = true;
    for (let ply = 0; ply < maksPly && ply < trekk.length; ply++) {
      const san = rensSan(trekk[ply]);
      const t = parseSan(pos, san);
      if (!t) break;
      pos.play(t);
      const e = epd(pos);
      halvtrekk.push(san, e);
      if (!kjent) {
        halvtrekk.push(null);
        break;
      }
      kjent = kjente.has(e);
    }
    return halvtrekk;
  });
  parentPort.postMessage({ id, ut });
});
