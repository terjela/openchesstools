// Legger Stockfish (lettversjon, én tråd) der nettleseren kan hente den som en worker.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/stockfish', { recursive: true });
for (const fil of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  copyFileSync(`node_modules/stockfish/bin/${fil}`, `public/stockfish/${fil}`);
}
