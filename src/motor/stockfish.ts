// Stockfish i nettleseren, felles for verktøyene. All vurdering av trekk skjer her (ADR 0004).

/** Søkedybde for alle vurderinger, så samme trekk vurderes likt overalt. */
export const DYBDE = 14;
/** Antall beste trekk en analyse finner. Brukerens trekk er som regel blant dem. */
export const LINJER = 5;

/**
 * Et av de beste trekkene, med vurdering i centibønder sett fra den som er i trekket. Ved matt er `cp`
 * ±10000 og `matt` antall trekk til matt: positivt når den som er i trekket setter matt.
 */
export type Linje = { uci: string; cp: number; matt?: number; pv?: string[] };
/** De beste trekkene i en stilling, beste først. */
export type Analyse = Linje[];

let worker: Worker | null = null;
let ko: Promise<unknown> = Promise.resolve();
// Vurderinger huskes bare mens siden er åpen. Bare fremdrift lagres (ADR 0002).
const minne = new Map<string, Promise<Analyse>>();

function start(): Worker {
  if (!worker) {
    worker = new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`);
    worker.postMessage('uci');
  }
  return worker;
}

const poeng = (type: string, verdi: string) =>
  type === 'cp' ? Number(verdi) : Math.sign(Number(verdi) || 1) * 10000;
const vurdert = (uci: string, type: string, verdi: string): Linje =>
  type === 'mate' ? { uci, cp: poeng(type, verdi), matt: Number(verdi) } : { uci, cp: poeng(type, verdi) };
/** En linje med hovedvarianten: trekkene Stockfish venter, det første er trekket selv. */
const medPv = (type: string, verdi: string, pv: string): Linje => {
  const trekk = pv.trim().split(/\s+/);
  return { ...vurdert(trekk[0], type, verdi), pv: trekk };
};

function sok(fen: string, linjer: number): Promise<Analyse> {
  return new Promise((ok, feil) => {
    const w = start();
    const funnet = new Map<number, Linje>();
    // Matt eller patt: Stockfish gir bare en vurdering, uten trekk.
    let utenTrekk: Linje | null = null;
    const tidsfrist = setTimeout(() => {
      w.removeEventListener('message', lytt);
      feil(new Error('Stockfish svarte ikke'));
    }, 20000);
    const lytt = (e: MessageEvent) => {
      const linje = String(e.data);
      const m = / multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (.+)$/.exec(linje);
      if (m) funnet.set(Number(m[1]), medPv(m[2], m[3], m[4]));
      else {
        const s = / score (cp|mate) (-?\d+)/.exec(linje);
        // «mate 0»: den som er i trekket, er satt matt.
        if (s) utenTrekk = s[1] === 'mate' && s[2] === '0' ? { uci: '', cp: -10000, matt: 0 } : vurdert('', s[1], s[2]);
      }
      if (linje.startsWith('bestmove')) {
        clearTimeout(tidsfrist);
        w.removeEventListener('message', lytt);
        const linjer = [...funnet.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => l);
        ok(linjer.length || utenTrekk === null ? linjer : [utenTrekk]);
      }
    };
    w.addEventListener('message', lytt);
    w.addEventListener('error', () => feil(new Error('Stockfish kunne ikke starte')), { once: true });
    w.postMessage(`setoption name MultiPV value ${linjer}`);
    w.postMessage(`position fen ${fen}`);
    w.postMessage(`go depth ${DYBDE}`);
  });
}

function iKo<T>(jobb: () => Promise<T>): Promise<T> {
  const neste = ko.then(jobb, jobb);
  ko = neste.catch(() => undefined);
  return neste;
}

const nokkel = (fen: string, linjer: number) => `${fen.split(' ').slice(0, 4).join(' ')} ${linjer}`;

/**
 * De beste trekkene i stillingen. Ett søk om gangen; samme stilling søkes bare én gang. Kan startes
 * før brukeren trekker, så svaret er klart når trekket kommer.
 */
export function analyser(fen: string, linjer = LINJER): Promise<Analyse> {
  const n = nokkel(fen, linjer);
  let a = minne.get(n);
  if (!a) {
    a = iKo(() => sok(fen, linjer));
    minne.set(n, a);
    a.catch(() => minne.delete(n));
  }
  return a;
}

/** Vurdering i centibønder, sett fra den som er i trekket. */
export async function vurderStilling(fen: string): Promise<number> {
  const [beste] = await analyser(fen, 1);
  if (!beste) throw new Error('Stockfish fant ingen trekk');
  return beste.cp;
}

const forste = ([beste]: Analyse) => beste ?? Promise.reject(new Error('Stockfish fant ingen trekk'));

/**
 * Vurderingen av stillingen hvis den allerede er søkt eller blir søkt nå, ellers null. Starter ikke
 * noe søk, så den kan spørres så ofte man vil.
 */
export function kjentVurdering(fen: string): Promise<Linje> | null {
  const a = minne.get(nokkel(fen, LINJER)) ?? minne.get(nokkel(fen, 1));
  return a ? a.then(forste) : null;
}

/** Vurderingen av stillingen: det beste trekket med vurdering, sett fra den som er i trekket. */
export function vurderingAv(fen: string): Promise<Linje> {
  return kjentVurdering(fen) ?? analyser(fen, 1).then(forste);
}
