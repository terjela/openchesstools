// Vaktposten uten nettleser: når en stilling kommer rett etter en bukk, hvordan et stopp eller et
// overset øyeblikk bedømmes, og hvordan Maia trekker for begge sider (ADR 0016). Ordene er forklart i
// GLOSSARY.md under «Vaktposten».

import type { Position } from 'chessops/chess';
import { vinningILinjen } from '../../brett/trekk';
import type { Menneskelig } from '../../motor/maiakoding';
import {
  FEIL_FALL,
  type Kandidat,
  type Motorvurdering,
  besteInnenRekkevidde,
  innenRekkevidde,
  sjanse,
  snu,
} from '../../motor/rekkevidde';

/** Maia trekker aldri trekk som spilles sjeldnere enn dette, så partiene ikke får trekk ingen ville gjort. */
export const MINSTE_TREKK = 0.01;
/** Partiet er avgjort når vinnersjansen har vært minst så stor for den ene siden … */
export const AVGJORT_SJANSE = 0.97;
/** … i så mange stillinger på rad. */
export const AVGJORT_ETTER = 6;
/** Et parti varer aldri lenger enn så mange halvtrekk. */
export const MAKS_HALVTREKK = 140;
/** En **Bukk** må kunne straffes med minst så mye materiell, i bønder, når straffen ikke er matt. */
export const MINSTE_GEVINST = 1;
/**
 * En **Liten feil**: vinnersjansen faller minst så mye. Det er Lichess sin grense for en unøyaktighet,
 * rundt en halv bonde i en lik stilling. Forskjellen mellom 1.e4 og 1.d4 er langt under.
 */
export const LITEN_FEIL = 0.05;

/** Det straffen for en bukk vinner: matt, eller materiell i bønder. */
export type Gevinst = 'matt' | number;

/** Det som er funnet om en stilling i partiet, sett fra den som er i trekket. */
export type Stillingsvurdering = {
  /**
   * Om stillingen er **Kritisk**: motstanderens siste trekk var en **Bukk**, og et trekk som straffer
   * den, er innen rekkevidde. Fra `vurder` er den alltid usann; `bedom` regner den ut.
   */
  kritisk: boolean;
  /**
   * Hvor mye motstanderens vinnersjanse falt med det siste trekket, mot det beste trekket den hadde;
   * 0 i den første stillingen. Er det minst `FEIL_FALL`, var trekket en **Feil**.
   */
  fall: number;
  /** Det det beste trekket vinner etter en feil, når det setter matt eller vinner materiell, ellers null. */
  gevinst: Gevinst | null;
  /** Andelen på ratingen som spiller et trekk som er en feil. */
  feiler: number;
  /** Andelen på ratingen som spiller et trekk som holder. */
  holder: number;
  /** Stockfish sitt beste trekk, med hovedlinjen når den er kjent. */
  beste: Motorvurdering & { uci: string };
  kandidater: Kandidat[];
  /** **Beste trekk innen rekkevidde**, eller null når ingen av dem holder. */
  godt: Kandidat | null;
  /** Alle trekk Stockfish har vurdert i stillingen, sett fra den som er i trekket. */
  vurderinger: Map<string, Motorvurdering>;
  menneskelig: Menneskelig;
};

/**
 * Vurderer en stilling. `beste`: Stockfish sitt beste trekk. `vurderinger`: alle trekk Stockfish har
 * vurdert, også de vanligste på ratingen. Null når stillingen ikke har trekk å vurdere.
 */
export function vurder(
  beste: (Motorvurdering & { uci: string }) | undefined,
  vurderinger: Map<string, Motorvurdering>,
  menneskelig: Menneskelig,
): Stillingsvurdering | null {
  if (!beste?.uci) return null;
  const topp = sjanse(beste);
  let holder = 0;
  let feiler = 0;
  for (const m of menneskelig.trekk) {
    const v = vurderinger.get(m.uci);
    if (!v) continue;
    if (topp - sjanse(v) >= FEIL_FALL) feiler += m.andel;
    else holder += m.andel;
  }
  const kandidater = innenRekkevidde(menneskelig, vurderinger, beste);
  const godt = besteInnenRekkevidde(kandidater);
  return { kritisk: false, fall: 0, gevinst: null, feiler, holder, beste, kandidater, godt, vurderinger, menneskelig };
}

/**
 * Det en linje fra stillingen `fen` vinner for den som er i trekket: matt, eller materiell i bønder når
 * det er minst `MINSTE_GEVINST`, ellers null. `forFen`: stillingen før motstanderens siste trekk, så å
 * slå tilbake i et avbytte ikke regnes som å vinne noe.
 */
export function gevinstAv(fen: string, linje: Motorvurdering, forFen?: string): Gevinst | null {
  if ((linje.matt ?? 0) > 0) return 'matt';
  const bonder = vinningILinjen(fen, linje.pv ?? [], 10, forFen);
  return bonder >= MINSTE_GEVINST ? bonder : null;
}

/**
 * Hvor mange halvtrekk av straffen `linje` fra stillingen `fen` som trengs for å vise gevinsten: til
 * materiellet er vunnet og står seg også etter svaret. Etter en matt hele linjen. `forFen` som i
 * `gevinstAv`. Linjen kortes aldri under `minst` halvtrekk når den er så lang.
 */
export function straffensLengde(fen: string, linje: string[], gevinst: Gevinst, forFen?: string, minst = 2): number {
  if (gevinst === 'matt') return linje.length;
  const vunnet: number[] = [];
  for (let k = 1; k <= Math.min(linje.length, 10); k++) vunnet.push(vinningILinjen(fen, linje.slice(0, k + 1), k + 1, forFen));
  // vinningILinjen ser på de to siste stillingene, så verdien for k + 1 halvtrekk sier om gevinsten
  // står seg etter halvtrekk k og svaret på det.
  const k = vunnet.findIndex((v) => v >= gevinst);
  return Math.min(linje.length, Math.max(minst, k < 0 ? linje.length : k + 2));
}

/**
 * Gjør vurderingen ferdig med trekket som førte til stillingen. `forrige`: vurderingen av stillingen
 * før, sett fra motstanderen, og `forFen` den stillingen. Stillingen er **Kritisk** når motstanderens
 * trekk var en **Bukk**: en **Feil** som kan straffes med matt eller materiell, med et trekk som holder
 * innen rekkevidde. Det man ikke kunne funnet på nivået, er ikke noe man burde sett.
 */
export function bedom(
  v: Stillingsvurdering,
  fen: string,
  forFen: string | null,
  forrige: Stillingsvurdering | null,
): Stillingsvurdering {
  // Motstanderens vinnersjanse før trekket, mot den etter.
  const fall = forrige ? Math.max(0, sjanse(forrige.beste) - sjanse(snu(v.beste))) : 0;
  const gevinst = fall >= FEIL_FALL ? gevinstAv(fen, v.beste, forFen ?? undefined) : null;
  return { ...v, fall, gevinst, kritisk: gevinst !== null && v.godt !== null };
}

/** Om et trekk med vurderingen `v` holder stillingen, altså ikke er en feil mot det beste. */
export const holderTrekket = (s: Stillingsvurdering, v: Motorvurdering) => sjanse(s.beste) - sjanse(v) < FEIL_FALL;

/**
 * Hvordan et øyeblikk i partiet gikk:
 * - **Treff**: brukeren stoppet etter en **Bukk** og straffet den med et trekk som holder.
 * - **Sett**: brukeren stoppet etter en bukk, men spilte et trekk som ikke holder, eller trakk alarmen
 *   tilbake.
 * - **Bom**: en bukk gikk forbi uten alarm.
 * - **Bonus**: brukeren stoppet etter en **Liten feil** eller en feil som ikke er en bukk, og straffet
 *   den (se `straffer`). Alarmen var riktig, men teller ikke for årvåkenheten.
 * - **Falsk alarm**: brukeren stoppet etter et trekk som ikke var en bukk, uten å straffe det, også når
 *   alarmen ble trukket tilbake.
 */
export type Utfall = 'treff' | 'sett' | 'bonus' | 'bom' | 'falsk';

/**
 * Om trekket brukeren svarte med (`svar`, vurdert av Stockfish) straffer det motstanderens siste trekk
 * når det ikke var en bukk: trekket var minst en **Liten feil**, og svaret beholder minst halvparten
 * av det feilen ga. Ellers ville nesten ethvert brukbart trekk straffe en liten feil.
 */
export const straffer = (s: Stillingsvurdering, svar: Motorvurdering) =>
  s.fall >= LITEN_FEIL && sjanse(s.beste) - sjanse(svar) <= s.fall / 2;

/** Utfallet av en alarm. `svar`: Stockfish sin vurdering av trekket brukeren svarte med, eller null. */
export const etterAlarm = (s: Stillingsvurdering, svar: Motorvurdering | null): Utfall => {
  if (s.kritisk) return svar && holderTrekket(s, svar) ? 'treff' : 'sett';
  return svar && straffer(s, svar) ? 'bonus' : 'falsk';
};

export type Telling = Record<Utfall, number>;

export const tomTelling = (): Telling => ({ treff: 0, sett: 0, bonus: 0, bom: 0, falsk: 0 });

/** Andelen av de kritiske stillingene brukeren slo alarm i, eller null før den første. */
export function arvakenhet(t: Telling): number | null {
  const kritiske = t.treff + t.sett + t.bom;
  return kritiske === 0 ? null : (t.treff + t.sett) / kritiske;
}

/**
 * Trekker et trekk slik en spiller på ratingen kunne gjort: tilfeldig, vektet etter hvor ofte Maia
 * mener det spilles. `tall` er et tilfeldig tall fra 0 til 1.
 */
export function trekkFra(menneskelig: Menneskelig, tall: number): string | null {
  const aktuelle = menneskelig.trekk.filter((m, i) => i === 0 || m.andel >= MINSTE_TREKK);
  const sum = aktuelle.reduce((s, m) => s + m.andel, 0);
  let igjen = tall * sum;
  for (const m of aktuelle) {
    igjen -= m.andel;
    if (igjen < 0) return m.uci;
  }
  return aktuelle[aktuelle.length - 1]?.uci ?? null;
}

/** Hvorfor partiet sluttet. */
export type Slutt = 'matt' | 'patt' | 'remis' | 'avgjort' | 'lengde';

/** Om partiet er slutt etter reglene i stillingen, eller fordi det har vart for lenge. */
export function sluttIStillingen(pos: Position, halvtrekk: number): Slutt | null {
  if (pos.isCheckmate()) return 'matt';
  if (pos.isStalemate()) return 'patt';
  if (pos.isInsufficientMaterial() || pos.halfmoves >= 100) return 'remis';
  if (halvtrekk >= MAKS_HALVTREKK) return 'lengde';
  return null;
}

/**
 * Om partiet er avgjort: vinnersjansen for den som er i trekket i hver stilling så langt, og den ene
 * siden har stått til vinst i de siste stillingene. Det som skjer etter det, teller lite.
 */
export function erAvgjort(sjanser: number[], hvitBegynte = true): boolean {
  if (sjanser.length < AVGJORT_ETTER) return false;
  const siste = sjanser.slice(-AVGJORT_ETTER).map((s, i) => {
    // Sjansene er for den som er i trekket, så annenhver snus til hvit sin.
    const indeks = sjanser.length - AVGJORT_ETTER + i;
    const hvitITrekket = (indeks % 2 === 0) === hvitBegynte;
    return hvitITrekket ? s : 1 - s;
  });
  return siste.every((s) => s >= AVGJORT_SJANSE) || siste.every((s) => s <= 1 - AVGJORT_SJANSE);
}

/** Andelen av alarmene som var riktige (treff, sett og bonus), eller null før den første alarmen. */
export function presisjon(t: Telling): number | null {
  const riktige = t.treff + t.sett + t.bonus;
  return riktige + t.falsk === 0 ? null : riktige / (riktige + t.falsk);
}

/**
 * En kritisk stilling i et lagret parti, og hvordan det gikk. Partier lagret før bukkene har også en
 * `art`, men de telles ikke (se `REGEL` i lager.ts).
 */
export type Kritisk = {
  utfall: 'treff' | 'sett' | 'bom';
  art?: string;
  /**
   * Hvor lenge stillingen etter bukken sto før brukeren trykket Stopp, i millisekunder. Mangler for en
   * bom, og i partier fra før tiden ble tatt.
   */
  tid?: number;
};

/** Et **Treff** som kom så fort, i millisekunder, gir **Tidsbonus**. */
export const RASK = 5000;

/** Medianen av noen tall, eller null når det ikke er noen. */
export function median(tall: number[]): number | null {
  if (!tall.length) return null;
  const sortert = [...tall].sort((a, b) => a - b);
  const midt = sortert.length >> 1;
  return sortert.length % 2 ? sortert[midt] : (sortert[midt - 1] + sortert[midt]) / 2;
}

/**
 * Det som teller fra et parti, i **Vaktboka**. `bonuser` mangler når det ikke var noen. Partier fra før
 * bukkene kan ha `lette` i stedet, men de telles ikke.
 */
export type Partiutfall = { kritiske: Kritisk[]; falske: number; bonuser?: number };

export type Sammendrag = {
  partier: number;
  kritiske: number;
  arvakenhet: number | null;
  presisjon: number | null;
  /** Hvor mange av bukkene brukeren stoppet etter. */
  stoppet: number;
  /** Andelen av dem der brukeren også fant straffen, eller null når det ikke var noen. */
  funnet: number | null;
  /**
   * **Tid til bukken**: medianen av hvor lenge stillingen etter en bukk sto før brukeren stoppet, i
   * millisekunder, eller null når ingen stopp har tid. Medianen, så én lang pause ikke teller for mye.
   */
  tid: number | null;
  /** Hvor mange treff som ga **Tidsbonus**. */
  tidsbonuser: number;
};

/** Sammendraget av noen partier, som om de var ett langt parti. */
export function sammendrag(partier: Partiutfall[]): Sammendrag {
  const kritiske = partier.flatMap((p) => p.kritiske);
  const falske = partier.reduce((s, p) => s + p.falske, 0);
  const stoppet = kritiske.filter((k) => k.utfall !== 'bom').length;
  const treff = kritiske.filter((k) => k.utfall === 'treff').length;
  // En bonus var et riktig stopp, så den teller i presisjonen, men ikke i årvåkenheten.
  const riktige = stoppet + partier.reduce((s, p) => s + (p.bonuser ?? 0), 0);
  return {
    partier: partier.length,
    kritiske: kritiske.length,
    arvakenhet: kritiske.length ? stoppet / kritiske.length : null,
    presisjon: riktige + falske === 0 ? null : riktige / (riktige + falske),
    stoppet,
    funnet: stoppet ? treff / stoppet : null,
    tid: median(kritiske.flatMap((k) => (k.utfall !== 'bom' && k.tid !== undefined ? [k.tid] : []))),
    tidsbonuser: kritiske.filter((k) => k.utfall === 'treff' && k.tid !== undefined && k.tid <= RASK).length,
  };
}
