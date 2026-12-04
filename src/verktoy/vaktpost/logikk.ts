// Vaktposten uten nettleser: når en stilling er kritisk, hvordan et stopp eller et overset øyeblikk
// bedømmes, og hvordan Maia trekker for begge sider (ADR 0016). Ordene er forklart i GLOSSARY.md under
// «Vaktposten».

import type { Position } from 'chessops/chess';
import { tapILinjen, vinningILinjen } from '../../brett/trekk';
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

/** En stilling er **Kritisk** når minst så stor andel av spillerne på ratingen gjør en feil i den. */
export const KRITISK_ANDEL = 0.3;
/** Maia trekker aldri trekk som spilles sjeldnere enn dette, så partiene ikke får trekk ingen ville gjort. */
export const MINSTE_TREKK = 0.01;
/** Partiet er avgjort når vinnersjansen har vært minst så stor for den ene siden … */
export const AVGJORT_SJANSE = 0.97;
/** … i så mange stillinger på rad. */
export const AVGJORT_ETTER = 6;
/** Et parti varer aldri lenger enn så mange halvtrekk. */
export const MAKS_HALVTREKK = 140;

/** Det som er funnet om en stilling i partiet, sett fra den som er i trekket. */
export type Stillingsvurdering = {
  /**
   * Om stillingen er **Kritisk**. Fra `vurder` er det bare om mange nok går feil; først `konkretiser`
   * sjekker at noe konkret står på spill.
   */
  kritisk: boolean;
  /** Hva slags kritisk stilling det er, når `konkretiser` har funnet det, ellers null. */
  art: Art | null;
  /** Det motstanderen truer med, når det er en ekte trussel. */
  trussel: Motorlinje | null;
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
  // Bare stillinger der et trekk som holder er innen rekkevidde, teller: det man ikke kunne funnet på
  // nivået, er ikke noe man burde sett.
  const kritisk = feiler >= KRITISK_ANDEL && godt !== null;
  return { kritisk, art: null, trussel: null, feiler, holder, beste, kandidater, godt, vurderinger, menneskelig };
}

/**
 * Hva som konkret står på spill i en stilling der mange går feil, eller null når det ikke er noe
 * konkret, bare en posisjonell forskjell. `fen`: stillingen, `forFen`: stillingen før motstanderens
 * siste trekk, `trussel`: det motstanderen ville spilt om den som er i trekket sto over.
 * - **Sjanse**: det beste trekket vinner materiell eller setter matt.
 * - **Trussel**: motstanderen truer med å vinne materiell eller sette matt.
 * - **Fallgruve**: et vanlig trekk som er en feil, taper materiell eller går i matt.
 */
export function konkretArt(
  v: Stillingsvurdering,
  fen: string,
  forFen: string | null,
  trussel: Motorlinje | null,
): Art | null {
  const b = v.beste;
  if ((b.matt ?? 0) > 0 || vinningILinjen(fen, b.pv ?? [], 10, forFen ?? undefined) >= 1) return 'sjanse';
  if (ekteTrussel(v, trussel)) return 'trussel';
  for (const k of v.kandidater) {
    const etter = k.holder === false ? v.vurderinger.get(k.uci) : undefined;
    if (etter && ((etter.matt ?? 0) < 0 || tapILinjen(fen, etter.pv ?? []) >= 1)) return 'fallgruve';
  }
  return null;
}

/**
 * Gjør vurderingen ferdig: en stilling der mange går feil, er bare kritisk når noe konkret står på
 * spill (se `konkretArt`). Posisjonelle forskjeller er ofte så små at de avhenger av søkedybden, og det
 * er ikke årvåkenhet å kjenne dem.
 */
export function konkretiser(
  v: Stillingsvurdering,
  fen: string,
  forFen: string | null,
  trussel: Motorlinje | null,
): Stillingsvurdering {
  if (!v.kritisk) return v;
  const art = konkretArt(v, fen, forFen, trussel);
  return { ...v, kritisk: art !== null, art, trussel: ekteTrussel(v, trussel) ? trussel : null };
}

/** Om et trekk med vurderingen `v` holder stillingen, altså ikke er en feil mot det beste. */
export const holderTrekket = (s: Stillingsvurdering, v: Motorvurdering) => sjanse(s.beste) - sjanse(v) < FEIL_FALL;

/**
 * Hvordan et øyeblikk i partiet gikk:
 * - **Treff**: brukeren slo alarm i en kritisk stilling og fant et trekk som holder.
 * - **Sett**: brukeren slo alarm i en kritisk stilling, men spilte et trekk som ikke holder, eller
 *   trakk alarmen tilbake.
 * - **Bom**: en kritisk stilling gikk forbi uten alarm.
 * - **Lett**: brukeren slo alarm der noe sto på spill (en **Trussel** eller en **Sjanse**), men
 *   stillingen ikke var kritisk, fordi de fleste på nivået finner det. Alarmen var riktig, men teller
 *   ikke for årvåkenheten.
 * - **Falsk alarm**: brukeren slo alarm der ingenting sto på spill, også når alarmen ble trukket
 *   tilbake.
 */
export type Utfall = 'treff' | 'sett' | 'lett' | 'bom' | 'falsk';

/**
 * Utfallet av en alarm. `holdt`: om trekket brukeren svarte med holder; uten trekk teller alarmen som
 * om det ikke gjorde det. `paSpill`: om noe står på spill i stillingen, se `konkretArt`.
 */
export const etterAlarm = (s: Stillingsvurdering, holdt: boolean, paSpill: boolean): Utfall =>
  s.kritisk ? (holdt ? 'treff' : 'sett') : paSpill ? 'lett' : 'falsk';

/** En linje fra Stockfish: vurderingen, og trekkene den venter, i stillingen `fen`. */
export type Motorlinje = Motorvurdering & { pv?: string[]; fen: string };

/** Om en linje er konkret: den setter matt, eller vinner minst en bonde for den som er i trekket. */
const konkret = (l: Motorlinje) => (l.matt ?? 0) > 0 || vinningILinjen(l.fen, l.pv ?? []) >= 1;

/**
 * Det motstanderen truer med, når det er en ekte trussel: `trussel` er trekket den ville spilt om den
 * som er i trekket sto over, og det koster en **Feil** å la det skje, og det vinner materiell eller
 * setter matt. Et stille trekk som bare bedrer stillingen, teller ikke.
 */
export const ekteTrussel = (her: Stillingsvurdering, trussel: Motorlinje | null) =>
  trussel !== null && truer(her, trussel) && konkret(trussel);

export type Telling = Record<Utfall, number>;

export const tomTelling = (): Telling => ({ treff: 0, sett: 0, lett: 0, bom: 0, falsk: 0 });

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

/** Andelen av alarmene som var riktige (treff, sett og lett), eller null før den første alarmen. */
export function presisjon(t: Telling): number | null {
  const riktige = t.treff + t.sett + t.lett;
  return riktige + t.falsk === 0 ? null : riktige / (riktige + t.falsk);
}

/**
 * Hva slags kritisk stilling det er, etter hva som konkret står på spill (se `konkretArt`):
 * - **Sjanse**: det er noe å vinne.
 * - **Trussel**: motstanderen truer noe som må besvares.
 * - **Fallgruve**: ingen truer noe, men det vanlige trekket taper noe.
 */
export type Art = 'sjanse' | 'trussel' | 'fallgruve';

/**
 * Om motstanderen truer noe: om trekket den ville spilt hvis den som er i trekket sto over
 * (`trussel`, sett fra motstanderen), er så mye verre enn det beste trekket at det er en **Feil** å la
 * det skje.
 */
export const truer = (her: Stillingsvurdering, trussel: Motorvurdering) => sjanse(her.beste) - sjanse(snu(trussel)) >= FEIL_FALL;

/** Så mye materiell, i bønder, må gå tapt i Stockfish sin hovedlinje før vaktposten sier at alle trekk taper noe. */
export const MERKBART_TAP = 1;

/**
 * Hvor mye materiell den som er i trekket taper selv med det beste trekket, i bønder, når det er
 * merkbart, ellers 0. Da holder det beste trekket stillingen best, men noe går tapt uansett.
 */
export function tapUansett(fen: string, s: Stillingsvurdering): number {
  if (s.beste.matt !== undefined || !s.beste.pv) return 0;
  const tap = tapILinjen(fen, s.beste.pv);
  return tap >= MERKBART_TAP ? tap : 0;
}

/** En kritisk stilling i et lagret parti: hva slags den var, og hvordan det gikk. */
export type Kritisk = { art: Art; utfall: 'treff' | 'sett' | 'bom' };

/** Det som teller fra et parti, i **Vaktboka**. `lette` mangler i partier lagret før det fantes. */
export type Partiutfall = { kritiske: Kritisk[]; falske: number; lette?: number };

/** Andelen av noen kritiske stillinger brukeren stoppet i, eller null når det ikke var noen. */
const stoppetAndel = (k: Kritisk[]) => (k.length ? k.filter((x) => x.utfall !== 'bom').length / k.length : null);

export type Sammendrag = {
  partier: number;
  kritiske: number;
  arvakenhet: number | null;
  presisjon: number | null;
  /** For hver **Art**: hvor mange kritiske stillinger av den det var, og årvåkenheten i dem. */
  arter: Record<Art, { antall: number; arvakenhet: number | null }>;
};

export const ARTER: Art[] = ['sjanse', 'trussel', 'fallgruve'];

/** Sammendraget av noen partier, som om de var ett langt parti. */
export function sammendrag(partier: Partiutfall[]): Sammendrag {
  const kritiske = partier.flatMap((p) => p.kritiske);
  const falske = partier.reduce((s, p) => s + p.falske, 0);
  // Lette alarmer var riktige, så de teller i presisjonen, men ikke i årvåkenheten.
  const riktige = kritiske.filter((k) => k.utfall !== 'bom').length + partier.reduce((s, p) => s + (p.lette ?? 0), 0);
  const avArt = (art: Art) => {
    const k = kritiske.filter((x) => x.art === art);
    return { antall: k.length, arvakenhet: stoppetAndel(k) };
  };
  return {
    partier: partier.length,
    kritiske: kritiske.length,
    arvakenhet: stoppetAndel(kritiske),
    presisjon: riktige + falske === 0 ? null : riktige / (riktige + falske),
    arter: { sjanse: avArt('sjanse'), trussel: avArt('trussel'), fallgruve: avArt('fallgruve') },
  };
}
