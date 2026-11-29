import { describe, expect, it } from 'vitest';
import { type Apning, type Stillingsdata, type Svar, epd, mottrekkEtterBehov, repetisjoner, spill } from './logikk';

const DAG = 24 * 60 * 60 * 1000;
const trekk = (s: string, antall: number) => ({ s, n: [0, antall, 0, 0], r: [0, 0, 0] });

// Bruker spiller hvit fra startstillingen. På 1. e4 svarer sort e5 (70 %) eller c5 (30 %).
// Etter 1. e4 e5 2. Nf3 svarer sort Nc6 (60 %) eller Nf6 (40 %).
const stillinger: Record<string, Stillingsdata> = {
  [epd(spill([]))]: { t: [0, 1000, 0, 0], m: [trekk('e4', 1000)] },
  [epd(spill(['e4']))]: { t: [0, 1000, 0, 0], m: [trekk('e5', 700), trekk('c5', 300)] },
  [epd(spill(['e4', 'e5']))]: { t: [0, 700, 0, 0], m: [trekk('Nf3', 700)] },
  [epd(spill(['e4', 'c5']))]: { t: [0, 300, 0, 0], m: [trekk('Nf3', 300)] },
  [epd(spill(['e4', 'e5', 'Nf3']))]: { t: [0, 700, 0, 0], m: [trekk('Nc6', 420), trekk('Nf6', 280)] },
  [epd(spill(['e4', 'e5', 'Nf3', 'Nc6']))]: { t: [0, 420, 0, 0], m: [trekk('Bc4', 420)] },
  [epd(spill(['e4', 'e5', 'Nf3', 'Nf6']))]: { t: [0, 280, 0, 0], m: [trekk('Nxe5', 280)] },
};
const apning: Apning = {
  id: 'a',
  eco: 'C20',
  navn: 'Test',
  start: [],
  startEpd: epd(spill([])),
  partier: 1000,
  stilling: (e) => stillinger[e],
  tekst: () => undefined,
};

let teller = 0;
const svar = (sti: string[], t: string, tid: number): Svar => ({
  id: String(teller++),
  tid,
  apning: 'a',
  farge: 'hvit',
  niva: 1,
  epd: epd(spill(sti)),
  sti,
  trekk: t,
  utfall: 'riktig',
});
const valg = (svarene: Svar[], sti: string[], gjort: number, dybde = 4, na = DAG) =>
  Object.fromEntries(
    mottrekkEtterBehov(apning, 'hvit', 1, 0, repetisjoner(svarene), sti, gjort, dybde, na).map((k) => [k.trekk.s, k.andel]),
  );

describe('mottrekkEtterBehov', () => {
  it('følger hvor vanlige trekkene er når alt er nytt', () => {
    const v = valg([], ['e4'], 1);
    // Bak e5 ligger to nye stillinger, bak c5 én: 0,7 · 2 mot 0,3 · 1.
    expect(v.e5 / v.c5).toBeCloseTo((0.7 * 2) / (0.3 * 1));
  });

  it('velger bort mottrekket der alt sitter, så samme linje ikke kommer igjen og igjen', () => {
    // Hele linjen etter 1...e5 er besvart to ganger og sitter. 1...c5 er aldri sett.
    const sitter = [0, DAG].flatMap((i) => [
      svar(['e4', 'e5'], 'Nf3', i),
      svar(['e4', 'e5', 'Nf3', 'Nc6'], 'Bc4', i),
      svar(['e4', 'e5', 'Nf3', 'Nf6'], 'Nxe5', i),
    ]);
    expect(Object.keys(valg(sitter, ['e4'], 1))).toEqual(['c5']);
  });

  it('styrer mot den grenen som har mest igjen, også dypere i linjen', () => {
    const sitter = [0, DAG].map((i) => svar(['e4', 'e5', 'Nf3', 'Nc6'], 'Bc4', i));
    expect(Object.keys(valg(sitter, ['e4', 'e5', 'Nf3'], 2))).toEqual(['Nf6']);
  });

  it('regner en forfalt stilling som noe å øve på', () => {
    const sitter = [0, DAG].flatMap((i) => [
      svar(['e4', 'e5'], 'Nf3', i),
      svar(['e4', 'e5', 'Nf3', 'Nc6'], 'Bc4', i),
      svar(['e4', 'e5', 'Nf3', 'Nf6'], 'Nxe5', i),
      svar(['e4', 'c5'], 'Nf3', i),
    ]);
    expect(valg(sitter, ['e4'], 1)).toEqual({ e5: 0.7, c5: 0.3 });
    expect(Object.keys(valg(sitter, ['e4'], 1, 4, 30 * DAG)).sort()).toEqual(['c5', 'e5']);
  });

  it('trekker etter hvor vanlige trekkene er når ingenting er igjen å øve på', () => {
    const sitter = [0, DAG].flatMap((i) => [
      svar(['e4', 'e5', 'Nf3', 'Nc6'], 'Bc4', i),
      svar(['e4', 'e5', 'Nf3', 'Nf6'], 'Nxe5', i),
    ]);
    expect(valg(sitter, ['e4', 'e5', 'Nf3'], 2)).toEqual({ Nc6: 0.6, Nf6: 0.4 });
  });

  it('teller ikke stillinger dypere enn dybden', () => {
    // Med dybde 2 er stillingene etter 2. Nf3 utenfor, så bare stillingen rett etter mottrekket teller.
    const v = valg([], ['e4'], 1, 2);
    expect(v.e5 / v.c5).toBeCloseTo(0.7 / 0.3);
  });
});
