// Stillingslageret som binærfil (ADR 0008). Byggeskriptet skriver det, appen leser det, og begge
// bruker denne filen så formatet bare finnes ett sted.
//
// Filen (etter gzip, som ligger i selve filen):
//   32 byte hode: 'SJS3', antall stillinger N, databyte D, lengdebyte L, bøttebiter B
//                                                                         (u32, little endian)
//   N nøkkelrester à 4 byte                                               (u32)
//   D databyte, stillingene etter hverandre i samme rekkefølge som nøklene. For hvert trekk: 2 byte
//   trekk (fra | til << 6 | forvandling << 12), 1 byte som sier hvilke av de sju tallene som ikke er
//   null, og så de tallene som varint. Tallene er partier på nivå 1–4, hvit vinner, remis og
//   mesterpartier.
//   L lengdebyte: hvor mange databyte hver stilling har, som varint. Startpunktene regnes ut når
//   filen leses; som u32 i filen ville de tatt 4 byte per stilling og komprimert dårlig.
//   2^B bøttebyte: hvor mange stillinger hver bøtte har.
//
// Nøkkelen er 64 bit (`nokkel`), men bare B + 32 av dem lagres: de øverste B bitene sier hvilken bøtte
// stillingen ligger i, og de nederste 32 er resten. Stillingene er sortert etter bøtte og så rest.
// Med B rundt log2(N) er bøttene stort sett tomme eller har én stilling, så antallet per bøtte
// komprimeres godt, mens fullstendige nøkler på 8 byte ikke komprimeres i det hele tatt. Med en
// million stillinger er nøkkelen 52 bit, og et oppslag på en stilling som ikke finnes, treffer feil
// med sannsynlighet rundt 2 · 10⁻¹⁰.
//
// Alt ligger i noen få typed arrays, og en stilling pakkes ut først når den slås opp.

import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { makeSan, parseSan } from 'chessops/san';
import type { Role } from 'chessops/types';
import type { Forklaringstekst, Stillingsdata, Stillingslager, Trekkdata } from './logikk';

const MAGI = 0x3353_4a53; // 'SJS3'
const HODE = 32;
const TALL = 7;
const FORVANDLING: (Role | undefined)[] = [undefined, 'knight', 'bishop', 'rook', 'queen'];

/** Én stilling slik byggeskriptet har den: SAN og sju tall per trekk, etter hverandre. */
export type Rad = (string | number)[];

/** 64-bits nøkkel for en stilling (cyrb53 med begge halvdelene), som to u32: øverst og nederst. */
export function nokkel(epd: string): [number, number] {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < epd.length; i++) {
    const c = epd.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return [h2 >>> 0, h1 >>> 0];
}

const posisjon = (epd: string) => Chess.fromSetup(parseFen(`${epd} 0 1`).unwrap()).unwrap();
const rens = (san: string) => san.replace(/[+#?!]/g, '');

/** Skriver stillingene som binærfil (uten gzip). */
export function kodLager(stillinger: Record<string, Rad>): Uint8Array<ArrayBuffer> {
  const antall = Object.keys(stillinger).length;
  const biter = bottebiter(antall);
  const rader = Object.entries(stillinger).map(([e, l]) => {
    const [hoy, lav] = nokkel(e);
    return { e, botte: hoy >>> (32 - biter), rest: lav, l };
  });
  rader.sort((a, b) => a.botte - b.botte || a.rest - b.rest);
  const botter = new Uint8Array(2 ** biter);
  rader.forEach(({ botte }, i) => {
    if (++botter[botte] === 0) throw new Error('For mange stillinger i én bøtte');
    const forrige = rader[i - 1];
    if (forrige?.botte === botte && forrige.rest === rader[i].rest)
      throw new Error(`Samme nøkkel: ${forrige.e} og ${rader[i].e}`);
  });

  const data = new Skriver();
  const lengder = new Skriver();
  const { byte, varint } = data;

  for (const { e, l } of rader) {
    const start = data.lengde;
    const pos = posisjon(e);
    // Samme trekk kan stå under to navn i partiene (Nge2 der springeren på c3 er bundet, og appen
    // skriver Ne2). Trekket lagres, ikke navnet, så de slås sammen her.
    const trekk = new Map<number, number[]>();
    for (let j = 0; j < l.length; j += 1 + TALL) {
      const san = l[j] as string;
      const m = parseSan(pos, san);
      if (!m || !('from' in m)) throw new Error(`Kan ikke lagre ${san} i ${e}`);
      const kode = m.from | (m.to << 6) | (FORVANDLING.indexOf(m.promotion) << 12);
      const tall = l.slice(j + 1, j + 1 + TALL) as number[];
      const fra = trekk.get(kode);
      if (fra) tall.forEach((t, k) => (fra[k] += t));
      else trekk.set(kode, tall);
    }
    // Vanligst på nivåene først, så mesterpartiene, som byggeskriptet sorterer.
    const sum = (t: number[]) => t[0] + t[1] + t[2] + t[3];
    const sortert = [...trekk].sort(([, a], [, b]) => sum(b) - sum(a) || b[6] - a[6]);
    for (const [kode, tall] of sortert) {
      byte(kode & 0xff);
      byte(kode >>> 8);
      byte(tall.reduce((f, t, k) => (t ? f | (1 << k) : f), 0));
      for (const t of tall) if (t) varint(t);
    }
    lengder.varint(data.lengde - start);
  }

  const n = rader.length;
  const ut = new Uint8Array(HODE + 4 * n + data.lengde + lengder.lengde + botter.length);
  const v = new DataView(ut.buffer);
  v.setUint32(0, MAGI, true);
  v.setUint32(4, n, true);
  v.setUint32(8, data.lengde, true);
  v.setUint32(12, lengder.lengde, true);
  v.setUint32(16, biter, true);
  rader.forEach(({ rest }, i) => v.setUint32(HODE + 4 * i, rest, true));
  ut.set(data.bytes(), HODE + 4 * n);
  ut.set(lengder.bytes(), HODE + 4 * n + data.lengde);
  ut.set(botter, HODE + 4 * n + data.lengde + lengder.lengde);
  return ut;
}

/** Bøttebiter for N stillinger: rundt log2(N), så de fleste bøttene har null eller én stilling. */
const bottebiter = (n: number) => Math.min(24, Math.max(4, Math.ceil(Math.log2(n + 1))));

/** Bytes som vokser etter behov. */
class Skriver {
  private buf = new Uint8Array(1 << 16);
  lengde = 0;
  byte = (b: number) => {
    if (this.lengde === this.buf.length) {
      const storre = new Uint8Array(this.buf.length * 2);
      storre.set(this.buf);
      this.buf = storre;
    }
    this.buf[this.lengde++] = b;
  };
  varint = (v: number) => {
    for (; v >= 0x80; v >>>= 7) this.byte((v & 0x7f) | 0x80);
    this.byte(v);
  };
  bytes = () => this.buf.subarray(0, this.lengde);
}

/** Leser en varint fra `data` ved `p[0]` og flytter `p[0]` forbi den. */
function lesVarint(data: Uint8Array, p: number[]) {
  let v = 0;
  let skift = 0;
  let b;
  do {
    b = data[p[0]++];
    v += (b & 0x7f) * 2 ** skift;
    skift += 7;
  } while (b & 0x80);
  return v;
}

/** Leser binærfilen (uten gzip). Stillingene pakkes ut når de slås opp, og huskes etterpå. */
export function lesLager(fil: Uint8Array, tekster: Record<string, Forklaringstekst>): Stillingslager {
  // Typed arrays over u32 krever at bufferen starter på et delelig sted.
  const buf = fil.byteOffset % 4 === 0 ? fil.buffer : fil.slice().buffer;
  const o = fil.byteOffset % 4 === 0 ? fil.byteOffset : 0;
  const v = new DataView(buf, o);
  if (v.getUint32(0, true) !== MAGI) throw new Error('Stillingslageret har ukjent format');
  const n = v.getUint32(4, true);
  const d = v.getUint32(8, true);
  const l = v.getUint32(12, true);
  const biter = v.getUint32(16, true);
  if (new Uint8Array(new Uint32Array([1]).buffer)[0] !== 1) throw new Error('Maskinen er ikke little endian');
  const rester = new Uint32Array(buf, o + HODE, n);
  const data = new Uint8Array(buf, o + HODE + 4 * n, d);
  const lengder = new Uint8Array(buf, o + HODE + 4 * n + d, l);
  const botter = new Uint8Array(buf, o + HODE + 4 * n + d + l, 2 ** biter);
  const start = new Uint32Array(n + 1);
  const p = [0];
  for (let i = 0; i < n; i++) start[i + 1] = start[i] + lesVarint(lengder, p);
  const bottestart = new Uint32Array(botter.length + 1);
  for (let b = 0; b < botter.length; b++) bottestart[b + 1] = bottestart[b] + botter[b];
  if (start[n] !== d || bottestart[botter.length] !== n) throw new Error('Stillingslageret er ødelagt');

  const finn = (epd: string) => {
    const [hoy, rest] = nokkel(epd);
    const botte = hoy >>> (32 - biter);
    let lav = bottestart[botte];
    let topp = bottestart[botte + 1] - 1;
    while (lav <= topp) {
      const midt = (lav + topp) >>> 1;
      if (rester[midt] < rest) lav = midt + 1;
      else if (rester[midt] > rest) topp = midt - 1;
      else return midt;
    }
    return -1;
  };

  const pakkUt = (epd: string, i: number): Stillingsdata => {
    const pos = posisjon(epd);
    const t = [0, 0, 0, 0];
    let k = 0;
    const m: Trekkdata[] = [];
    const p = [start[i]];
    const slutt = start[i + 1];
    while (p[0] < slutt) {
      const kode = data[p[0]] | (data[p[0] + 1] << 8);
      const flagg = data[p[0] + 2];
      p[0] += 3;
      const tall = Array.from({ length: TALL }, (_, j) => (flagg & (1 << j) ? lesVarint(data, p) : 0));
      const trekk = { from: kode & 63, to: (kode >>> 6) & 63, promotion: FORVANDLING[kode >>> 12] };
      const n = tall.slice(0, 4);
      const [hvit, remis, mester] = tall.slice(4);
      const sum = n[0] + n[1] + n[2] + n[3];
      for (let j = 0; j < 4; j++) t[j] += n[j];
      k += mester;
      m.push({ s: rens(makeSan(pos, trekk)), n, r: [hvit, remis, sum - hvit - remis], k: mester });
    }
    return { t, k, m };
  };

  const utpakket = new Map<string, Stillingsdata>();
  return {
    antall: n,
    stilling: (epd) => {
      let s = utpakket.get(epd);
      if (!s) {
        const i = finn(epd);
        if (i < 0) return undefined;
        utpakket.set(epd, (s = pakkUt(epd, i)));
      }
      return s;
    },
    tekst: (epd) => tekster[epd],
  };
}

const erGzip = (b: Uint8Array) => b[0] === 0x1f && b[1] === 0x8b;

/**
 * Henter lageret. Filen er gzip-komprimert selv, så den blir liten uansett hva serveren gjør; har
 * serveren alt pakket den ut, brukes den som den er.
 */
export async function hentStillingslager(url: string, tekster: Record<string, Forklaringstekst>): Promise<Stillingslager> {
  const svar = await fetch(url);
  if (!svar.ok || !svar.body) throw new Error(`${url}: ${svar.status}`);
  let fil = new Uint8Array(await svar.arrayBuffer());
  if (erGzip(fil)) {
    const ut = new Blob([fil]).stream().pipeThrough(new DecompressionStream('gzip'));
    fil = new Uint8Array(await new Response(ut).arrayBuffer());
  }
  return lesLager(fil, tekster);
}
