// Bygger åpningsdata til åpningstreneren fra Lichess sine partiarkiver.
// Se docs/adr/0001-ferdigberegnet-apningsdata.md og 0005-teori-fra-elitepartier-over-flere-ar.md.
//
//   node --max-old-space-size=8192 scripts/bygg-apningsdata.mjs --fil lichess_2026-10.pgn.zst --partier 95395628
//
// Trinn (opptellingene og Wikibooks-tekstene mellomlagres i .cache/, så et avbrutt løp kan fortsette):
//   1. tell      leser partiene for nivåene som strøm og teller trekk per stilling og nivå
//                (trekkene tolkes i arbeidertråder, én per kjerne; --traader N for å velge selv)
//   2. mestere   teller mesterpartiene fra Lichess Elite Database (zip-filer i --elite, standard .cache/elite)
//   3. tre       plukker ut stillingene som hører til hver åpning
//   4. tekster   forklaringer fra Wikibooks                    (--uten-tekster hopper over)
//   5. skriv     apninger.json (listen), stillinger.bin (alle stillingene, felles for åpningene; ADR 0008)
//                og tekster.json (forklaringene)
//
// Stockfish kjører i nettleseren, ikke her (ADR 0004).

import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { cpus } from 'node:os';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { Worker } from 'node:worker_threads';
import { createZstdDecompress, gzipSync } from 'node:zlib';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';
import { kodLager } from '../src/verktoy/apningstrener/stillingslager.ts';

const arg = (navn, standard) => {
  const i = process.argv.indexOf(`--${navn}`);
  return i < 0 ? standard : process.argv[i + 1];
};
const flagg = (navn) => process.argv.includes(`--${navn}`);

const MANED = arg('maned', '2026-10');
const FIL = arg('fil', null); // lokal .pgn.zst i stedet for nedlasting
const PARTIER = Number(arg('partier', 20_000_000));
const ELITE = arg('elite', '.cache/elite'); // mappe med lichess_elite_ÅÅÅÅ-MM.zip
const MAKS_PLY = Number(arg('maks-ply', 30)); // hvor dypt i partiet det telles
const CACHE = '.cache';
const UT = arg('ut', 'public/data'); // hvor filene skrives
const TRAADER = Number(arg('traader', Math.max(1, cpus().length - 1))); // arbeidertråder i opptellingen
const BUNT = 2000; // partier per bunt til en arbeider

// Grensene for nivåene skalerer med antall partier, så et lite prøveløp også gir noe.
const SPORGRENSE = Math.max(3, Math.round(PARTIER / 400_000)); // partier før et trekk følges videre
// En stilling tas med når den har nok partier til at statistikken er pålitelig, uansett hvor sjelden den er å nå.
const MIN_STILLING = Math.max(30, Math.round(PARTIER / 200_000)); // partier for at en stilling tas med
const MIN_APNING = Math.max(100, Math.round(PARTIER / 20_000)); // partier for at en åpning tas med
const MIN_TREKKANDEL = 0.01;
// Mesterpartiene er langt færre, så de har egne grenser. MIN_MESTERPARTIER er den samme som i appen
// (src/verktoy/apningstrener/logikk.ts): færre enn dette, og stillingen har ingen teori.
const MESTER_SPORGRENSE = 5;
const MIN_MESTERPARTIER = 20;

export const NIVAGRENSER = [1200, 1600, 2000]; // fire nivåer: under 1200, 1200–1599, 1600–1999, 2000+
const niva = (rating) => NIVAGRENSER.findIndex((g) => rating < g) + 1 || NIVAGRENSER.length + 1;

const epd = (pos) => makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ');
const rensSan = (san) => san.replace(/[+#?!]/g, '');
const delTrekk = (linje) =>
  linje
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\d+\.+/g, ' ')
    .trim()
    .split(/\s+/);
const lesJson = (sti) => JSON.parse(readFileSync(sti, 'utf8'));
const skrivJson = (sti, data) => writeFileSync(sti, JSON.stringify(data));

// ---------------------------------------------------------------- 1. og 2. tell

// Linjene i månedsfilen fra Lichess, fra disk eller rett fra nettet.
async function lichessLinjer() {
  const kilde = FIL
    ? createReadStream(FIL)
    : Readable.fromWeb(
        (await fetch(`https://database.lichess.org/standard/lichess_db_standard_rated_${MANED}.pgn.zst`)).body,
      );
  return createInterface({ input: kilde.pipe(createZstdDecompress()), crlfDelay: Infinity });
}

// Linjene i zip-filene fra Lichess Elite Database, én fil etter den andre.
async function* zipLinjer(filer) {
  for (const fil of filer) {
    const [kommando, ...args] =
      process.platform === 'win32'
        ? [`${process.env.SystemRoot}\\System32\\tar.exe`, '-xOf', fil]
        : ['unzip', '-p', fil];
    const p = spawn(kommando, args, { stdio: ['ignore', 'pipe', 'inherit'] });
    yield* createInterface({ input: p.stdout, crlfDelay: Infinity });
    const [kode] = p.exitCode === null ? await once(p, 'exit') : [p.exitCode];
    if (kode) throw new Error(`Kunne ikke pakke ut ${fil}`);
  }
}

// Tellinger per trekk: [nivå 1..4, hvit vinner, remis, sort vinner, totalt, mesterpartier].
// Med `mester` regnes alle partiene som mesterpartier.
async function tell(linjer, { sporgrense, maks = Infinity, mester = false }) {
  const noder = new Map(); // epd -> Map(san -> Uint32Array(9))
  const rot = epd(Chess.default());
  noder.set(rot, new Map());

  // Arbeiderne tolker trekkene; hovedtråden leser filen og teller. Buntene telles i samme rekkefølge
  // som de ble lest, så resultatet ikke avhenger av hvilken arbeider som blir ferdig først.
  const arbeidere = Array.from(
    { length: TRAADER },
    () => new Worker(new URL('./tell-arbeider.mjs', import.meta.url), { workerData: { maksPly: MAKS_PLY, rot } }),
  );
  const ledige = [...arbeidere, ...arbeidere]; // to bunter i kø per arbeider, så ingen står og venter
  const venter = new Map(); // bunt-id -> { meta, ut }
  const meta = new Map(); // bunt-id -> { info: [nivå, utfall, mester] per parti, partier: trekktekstene }
  let nye = []; // stillinger hovedtråden har begynt å følge, og som arbeiderne ikke vet om ennå
  let nesteTil = 0;
  let nesteTelles = 0;
  let vekk = null; // løses når en arbeider blir ledig
  for (const w of arbeidere)
    w.on('message', ({ id, ut }) => {
      venter.set(id, ut);
      ledige.push(w);
      tellFerdige();
      vekk?.();
    });

  // Teller ett trekk og sier om partiet skal følges videre, og i så fall fra hvilken stilling.
  const tellTrekk = (node, san, e, n, utfall, mester) => {
    let tall = node.get(san);
    if (!tall) node.set(san, (tall = new Uint32Array(9)));
    tall[n]++;
    if (mester) tall[8]++;
    tall[utfall]++;
    tall[7]++;
    // Et trekk følges først videre når det er spilt ofte nok. Det holder minnebruken nede.
    if (tall[7] < sporgrense) return null;
    let neste = noder.get(e);
    if (!neste) {
      noder.set(e, (neste = new Map()));
      nye.push(e);
    }
    return neste;
  };
  const tellParti = ([n, utfall, mester], linje, halvtrekk) => {
    const avbrutt = halvtrekk[halvtrekk.length - 1] === null;
    const slutt = avbrutt ? halvtrekk.length - 1 : halvtrekk.length;
    let node = noder.get(rot);
    let i = 0;
    for (; i < slutt; i += 2) {
      node = tellTrekk(node, halvtrekk[i], halvtrekk[i + 1], n, utfall, mester);
      if (!node) return;
    }
    if (!avbrutt) return;
    // Arbeideren stoppet før hovedtråden: tolk resten av partiet her.
    const trekk = delTrekk(linje);
    const pos = Chess.default();
    for (let ply = 0; ply < MAKS_PLY && ply < trekk.length; ply++) {
      const t = parseSan(pos, rensSan(trekk[ply]));
      if (!t) return;
      pos.play(t);
      if (ply < i / 2) continue;
      node = tellTrekk(node, rensSan(trekk[ply]), epd(pos), n, utfall, mester);
      if (!node) return;
    }
  };
  function tellFerdige() {
    while (venter.has(nesteTelles)) {
      const ut = venter.get(nesteTelles);
      const { info, partier } = meta.get(nesteTelles);
      for (let i = 0; i < ut.length; i++) tellParti(info[i], partier[i], ut[i]);
      venter.delete(nesteTelles);
      meta.delete(nesteTelles);
      nesteTelles++;
    }
  }
  async function send(partier, info) {
    while (!ledige.length) await new Promise((ok) => (vekk = ok));
    if (nye.length) {
      for (const w of arbeidere) w.postMessage({ nye });
      nye = [];
    }
    const id = nesteTil++;
    meta.set(id, { info, partier });
    ledige.pop().postMessage({ id, partier });
  }

  let lest = 0;
  let brukt = 0;
  let bunt = [];
  let info = [];
  const start = Date.now();
  // Hodet leses felt for felt uten regulære uttrykk; bare fire felt trengs.
  const verdi = (linje, fra) => linje.slice(fra, linje.length - 2);
  let event = '';
  let resultat = '';
  let hvitElo = '';
  let sortElo = '';
  // Trekkene kan gå over flere linjer (Elite-filene); partiet er ferdig når neste parti begynner.
  let trekktekst = '';

  async function parti() {
    const linje = trekktekst;
    const utfall = { '1-0': 4, '1/2-1/2': 5, '0-1': 6 }[resultat];
    const hvit = Number(hvitElo);
    const sort = Number(sortElo);
    const bullet = /bullet/i.test(event);
    trekktekst = event = resultat = hvitElo = sortElo = '';
    if (!linje.startsWith('1.')) return;
    lest++;
    if (lest % 250_000 === 0) {
      const min = ((Date.now() - start) / 60000).toFixed(1);
      console.log(`  ${lest.toLocaleString('nb')} partier lest, ${noder.size.toLocaleString('nb')} stillinger, ${min} min`);
    }
    if (!utfall || !hvit || !sort || bullet) return;
    brukt++;
    bunt.push(linje);
    info.push([niva((hvit + sort) / 2) - 1, utfall, mester]);
    if (bunt.length === BUNT) {
      await send(bunt, info);
      bunt = [];
      info = [];
    }
  }

  for await (const linje of linjer) {
    if (linje.charCodeAt(0) === 91 /* [ */) {
      if (trekktekst) {
        await parti();
        if (lest >= maks) break;
      }
      if (linje.startsWith('[Event ')) event = verdi(linje, 8);
      else if (linje.startsWith('[Result ')) resultat = verdi(linje, 9);
      else if (linje.startsWith('[WhiteElo ')) hvitElo = verdi(linje, 11);
      else if (linje.startsWith('[BlackElo ')) sortElo = verdi(linje, 11);
      continue;
    }
    if (!linje) continue;
    trekktekst = trekktekst ? `${trekktekst} ${linje}` : linje;
  }
  if (trekktekst && lest < maks) await parti();
  if (bunt.length) await send(bunt, info);
  while (ledige.length < 2 * arbeidere.length) await new Promise((ok) => (vekk = ok));
  tellFerdige();
  await Promise.all(arbeidere.map((w) => w.terminate()));
  linjer.close?.();
  console.log(`  ferdig: ${brukt.toLocaleString('nb')} av ${lest.toLocaleString('nb')} partier brukt`);
  return noder;
}

// ---------------------------------------------------------------- 3. tre

async function hentApningsliste() {
  const sti = `${CACHE}/apningsliste.json`;
  if (existsSync(sti)) return lesJson(sti);
  const liste = [];
  for (const bind of 'abcde') {
    const tsv = await (
      await fetch(`https://raw.githubusercontent.com/lichess-org/chess-openings/master/${bind}.tsv`)
    ).text();
    for (const rad of tsv.trim().split('\n').slice(1)) {
      const [eco, navn, pgn] = rad.split('\t');
      liste.push({ eco, navn, pgn: pgn.trim() });
    }
  }
  skrivJson(sti, liste);
  return liste;
}

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const TOM = new Map();

// `noder`: tellingene for nivåene. `mestre`: epd -> Map(san -> antall mesterpartier).
// Åpningene overlapper (Evans gambit ligger inni italiensk, og mye fører over i annet), så alle
// stillingene samles i ett felles lager i stedet for én kopi per åpning (ADR 0006). Hver stilling
// skrives kompakt som én flat liste, åtte verdier per trekk (kodes som binærfil i stillingslager.ts, ADR 0008):
// [san, partier på nivå 1..4, hvit vinner, remis, mesterpartier, …]. Sort vinner er resten.
function byggTre(noder, mestre, apningsliste) {
  const apninger = [];
  const stillinger = {};
  const stier = {}; // epd -> trekkfølge fra partiets start (første vei dit), til Wikibooks
  const brukteId = new Set();

  for (const { eco, navn, pgn } of apningsliste) {
    const start = pgn.replace(/\d+\.+/g, ' ').trim().split(/\s+/).map(rensSan);
    const pos = Chess.default();
    if (!start.every((san) => {
      const t = parseSan(pos, san);
      if (t) pos.play(t);
      return t;
    })) continue;

    const startEpd = epd(pos);
    const rotnode = noder.get(startEpd);
    const total = rotnode ? [...rotnode.values()].reduce((s, t) => s + t[7], 0) : 0;
    if (total < MIN_APNING) continue;

    let id = slug(navn);
    if (brukteId.has(id)) id = `${id}-${eco.toLowerCase()}`;
    if (brukteId.has(id)) continue;
    brukteId.add(id);

    const ko = [{ pos, e: startEpd, sti: start }];
    for (let i = 0; i < ko.length; i++) {
      const { pos, e, sti } = ko[i];
      if (stillinger[e]) continue;
      const nivaene = noder.get(e) ?? TOM;
      const mesterne = mestre.get(e) ?? TOM;
      const sum = [...nivaene.values()].reduce((s, t) => s + t[7], 0);
      const mestere = [...mesterne.values()].reduce((s, k) => s + k, 0);
      // En stilling tas med når nivåene har pålitelig statistikk, eller når den har teori.
      if (sum < MIN_STILLING && mestere < MIN_MESTERPARTIER) continue;
      stier[e] ??= sti;

      // Et trekk tas med når det er vanlig blant alle, eller når det spilles av mestere.
      const vanlig = (t) => t && t[7] >= Math.max(5, sum * MIN_TREKKANDEL);
      const teori = (k) => k >= Math.max(3, mestere * MIN_TREKKANDEL);
      const trekk = [...new Set([...nivaene.keys(), ...mesterne.keys()])]
        .filter((san) => vanlig(nivaene.get(san)) || teori(mesterne.get(san) ?? 0))
        .map((san) => {
          const t = nivaene.get(san) ?? new Uint32Array(9);
          return { san, t, k: mesterne.get(san) ?? 0 };
        })
        .sort((a, b) => b.t[7] - a.t[7] || b.k - a.k);

      const liste = [];
      for (const { san, t, k } of trekk) {
        const neste = pos.clone();
        neste.play(parseSan(pos, san));
        liste.push(san, t[0], t[1], t[2], t[3], t[4], t[5], k);
        ko.push({ pos: neste, e: epd(neste), sti: [...sti, san] });
      }
      stillinger[e] = liste;
    }
    apninger.push({ id, eco, navn, start, startEpd, partier: total });
  }
  return { apninger, stillinger, stier };
}

// ---------------------------------------------------------------- 4. tekster

const NR = (i) => (i % 2 === 0 ? `${i / 2 + 1}. ` : `${(i - 1) / 2 + 1}...`);

const vent = (ms) => new Promise((r) => setTimeout(r, ms));

// Ett oppslag i sekundet, og lengre pauser når Wikibooks ber oss roe ned.
async function hentWikibooks(url) {
  for (let forsok = 1; forsok <= 5; forsok++) {
    try {
      const svar = await fetch(url, { headers: { 'User-Agent': 'chess-tools-build/0.1' } });
      if (svar.ok) return await svar.json();
    } catch {
      // nettverksfeil eller et svar som ikke er JSON: prøv igjen
    }
    await vent(30_000 * forsok);
  }
  return null;
}

async function hentTekster(stier) {
  const sti = `${CACHE}/wikibooks.json`;
  const kjent = existsSync(sti) ? lesJson(sti) : {}; // tittel -> tekst | null
  const tekster = {};
  // Korteste trekkfølger først: mangler siden for en stilling, mangler den som regel for alt under også.
  const rekkefolge = Object.entries(stier)
    .filter(([, s]) => s.length > 0 && s.length <= 16)
    .sort((a, b) => a[1].length - b[1].length);
  let hentet = 0;

  for (const [e, san] of rekkefolge) {
    const deler = san.map((s, i) => NR(i) + s);
    const tittel = `Chess Opening Theory/${deler.join('/')}`;
    const forelder = `Chess Opening Theory/${deler.slice(0, -1).join('/')}`;
    if (!(tittel in kjent)) {
      if (deler.length > 1 && kjent[forelder] === null) {
        kjent[tittel] = null;
      } else {
        const url = `https://en.wikibooks.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&titles=${encodeURIComponent(tittel)}`;
        const svar = await hentWikibooks(url);
        if (!svar) {
          console.log('  Wikibooks svarer ikke; fortsetter uten resten. Kjør skriptet på nytt for å hente flere.');
          break;
        }
        const side = Object.values(svar.query?.pages ?? {})[0];
        // Første avsnitt på siden: teksten mellom første og andre overskrift.
        const tekst = (side?.extract ?? '').split(/\n=+ [^\n]* =+\n/)[1]?.trim().replace(/\n{2,}/g, '\n');
        kjent[tittel] = tekst || null;
        if (++hentet % 100 === 0) {
          console.log(`  ${hentet} sider hentet`);
          skrivJson(sti, kjent);
        }
        await vent(1000);
      }
    }
    if (kjent[tittel])
      tekster[e] = {
        tekst: kjent[tittel].slice(0, 1500),
        url: `https://en.wikibooks.org/wiki/${encodeURI(tittel.replaceAll(' ', '_'))}`,
      };
  }
  skrivJson(sti, kjent);
  return tekster;
}

// ---------------------------------------------------------------- hovedløp

// Opptellingene er det tunge trinnet, så de mellomlagres som én stilling per linje. Treet bygges på
// nytt fra dem hver gang, fordi det er raskt og fordi utvalgsreglene kan endres uten å telle på nytt.
// Versjonen i navnet byttes når tellingens format endres.
async function lagreTelling(sti, noder, verdi) {
  const ut = createWriteStream(sti);
  for (const [e, trekk] of noder) {
    const t = {};
    for (const [san, tall] of trekk) t[san] = verdi(tall);
    if (!ut.write(`${JSON.stringify([e, t])}\n`)) await once(ut, 'drain');
  }
  ut.end();
  await once(ut, 'finish');
}
async function lesTelling(sti, verdi) {
  const noder = new Map();
  for await (const linje of createInterface({ input: createReadStream(sti), crlfDelay: Infinity })) {
    if (!linje) continue;
    const [e, trekk] = JSON.parse(linje);
    noder.set(e, new Map(Object.entries(trekk).map(([san, tall]) => [san, verdi(tall)])));
  }
  return noder;
}

mkdirSync(CACHE, { recursive: true });

// Nivåene. Den eldre mellomlagringen (v1, én JSON) leses fortsatt, så oktober ikke må telles på nytt.
const nivaSti = `${CACHE}/telling-v2-${MANED}-${PARTIER}.ndjson`;
const gammelSti = `${CACHE}/telling-v1-${MANED}-${PARTIER}.json`;
let noder;
if (existsSync(nivaSti)) {
  console.log(`1. bruker mellomlagret opptelling (${nivaSti})`);
  noder = await lesTelling(nivaSti, (tall) => Uint32Array.from(tall));
} else if (existsSync(gammelSti)) {
  console.log(`1. bruker mellomlagret opptelling (${gammelSti})`);
  noder = new Map(
    Object.entries(lesJson(gammelSti)).map(([e, trekk]) => [
      e,
      new Map(Object.entries(trekk).map(([san, tall]) => [san, Uint32Array.from(tall)])),
    ]),
  );
} else {
  console.log(`1. teller trekk i ${PARTIER.toLocaleString('nb')} partier fra ${FIL ?? MANED}`);
  noder = await tell(await lichessLinjer(), { sporgrense: SPORGRENSE, maks: PARTIER });
  await lagreTelling(nivaSti, noder, (tall) => [...tall]);
}

// Mesterpartiene, fra alle Elite-filene i mappen.
const eliteFiler = existsSync(ELITE)
  ? readdirSync(ELITE).filter((f) => /^lichess_elite_\d{4}-\d{2}\.zip$/.test(f)).sort()
  : [];
if (!eliteFiler.length) throw new Error(`Fant ingen lichess_elite_ÅÅÅÅ-MM.zip i ${ELITE}`);
const maned = (f) => f.match(/\d{4}-\d{2}/)[0];
const eliteNavn = `${maned(eliteFiler[0])}–${maned(eliteFiler.at(-1))}`;
const mesterSti = `${CACHE}/mestere-v1-${maned(eliteFiler[0])}-${maned(eliteFiler.at(-1))}-${eliteFiler.length}-s${MESTER_SPORGRENSE}.ndjson`;
let mestre;
if (existsSync(mesterSti)) {
  console.log(`2. bruker mellomlagrede mesterpartier (${mesterSti})`);
  mestre = await lesTelling(mesterSti, Number);
} else {
  console.log(`2. teller mesterpartier i ${eliteFiler.length} filer fra Lichess Elite Database (${eliteNavn})`);
  const telling = await tell(
    zipLinjer(eliteFiler.map((f) => `${ELITE}/${f}`)),
    { sporgrense: MESTER_SPORGRENSE, mester: true },
  );
  await lagreTelling(mesterSti, telling, (tall) => tall[8]);
  mestre = new Map([...telling].map(([e, trekk]) => [e, new Map([...trekk].map(([san, t]) => [san, t[8]]))]));
}

console.log('3. bygger tre per åpning');
const { apninger, stillinger, stier } = byggTre(noder, mestre, await hentApningsliste());
console.log(`  ${apninger.length} åpninger`);

let tekster = {};
if (!flagg('uten-tekster')) {
  console.log('4. henter forklaringer fra Wikibooks');
  tekster = await hentTekster(stier);
}

console.log('5. skriver filer');
mkdirSync(UT, { recursive: true });
// Eldre formater: én fil per åpning, og alle stillingene som én JSON-fil.
rmSync(`${UT}/apninger`, { recursive: true, force: true });
rmSync(`${UT}/stillinger.json`, { force: true });
const egne = {};
for (const e of Object.keys(stillinger)) if (tekster[e]) egne[e] = tekster[e];
// Stillingene som komprimert binærfil (ADR 0008); gzip ligger i filen, så den er liten uansett server.
const binar = kodLager(stillinger);
const komprimert = gzipSync(binar, { level: 9 });
writeFileSync(`${UT}/stillinger.bin`, komprimert);
skrivJson(`${UT}/tekster.json`, egne);
skrivJson(`${UT}/apninger.json`, {
  kilde: `Lichess ${MANED}, teori fra Lichess Elite Database ${eliteNavn}`,
  partier: PARTIER,
  nivagrenser: NIVAGRENSER,
  apninger: apninger.sort((a, b) => b.partier - a.partier),
});
console.log(
  `  ${apninger.length} åpninger, ${Object.keys(stillinger).length.toLocaleString('nb')} stillinger, ` +
    `${(binar.length / 1e6).toFixed(1)} MB (${(komprimert.length / 1e6).toFixed(1)} MB komprimert) i ${UT}/stillinger.bin`,
);
