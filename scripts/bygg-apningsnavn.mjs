// Bygger navnelisten: alle navnene i Lichess sin åpningsliste (lichess-org/chess-openings, CC0),
// slått opp etter stillingen de ender i. Appen bruker den til å vise **Åpningsnavnet** i en stilling,
// også for de mange navnene som har for få partier til å bli en **Åpning** man kan trene i.
//
//   node scripts/bygg-apningsnavn.mjs
//
// Raskt og uavhengig av partiarkivene, så det kan kjøres når listen hos Lichess er oppdatert.

import { mkdirSync, writeFileSync } from 'node:fs';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';

const UT = 'public/data';
const KILDE = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master';

const epd = (pos) => makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ');

const navn = {}; // epd -> [eco, navn]
let hoppet = 0;
for (const bind of 'abcde') {
  const svar = await fetch(`${KILDE}/${bind}.tsv`);
  if (!svar.ok) throw new Error(`${bind}.tsv: ${svar.status}`);
  for (const rad of (await svar.text()).trim().split('\n').slice(1)) {
    const [eco, tittel, pgn] = rad.split('\t');
    const pos = Chess.default();
    const lovlig = pgn
      .replace(/\d+\.+/g, ' ')
      .trim()
      .split(/\s+/)
      .every((san) => {
        const t = parseSan(pos, san.replace(/[+#?!]/g, ''));
        if (t) pos.play(t);
        return t;
      });
    if (!lovlig) {
      hoppet++;
      continue;
    }
    // Listen har ett navn per stilling. Skulle to like stillinger dukke opp, gjelder det første.
    navn[epd(pos)] ??= [eco, tittel.trim()];
  }
}

mkdirSync(UT, { recursive: true });
const json = JSON.stringify({ kilde: 'lichess-org/chess-openings', navn });
writeFileSync(`${UT}/apningsnavn.json`, json);
console.log(
  `${Object.keys(navn).length} navn${hoppet ? ` (${hoppet} med ulovlige trekk hoppet over)` : ''}, ${(json.length / 1e3).toFixed(0)} kB i ${UT}/apningsnavn.json`,
);
