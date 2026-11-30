import { describe, expect, it } from 'vitest';
import {
  type Apning,
  type Stillingsdata,
  type Svar,
  TABBE_MAKS,
  TABBE_TAP,
  epd,
  erStraff,
  muligeTabber,
  repetisjoner,
  spill,
  tabberEtterBehov,
  tabbestorrelse,
  velgTabbe,
} from './logikk';

// Partier per nivå og resultat (hvit vinner, remis, sort vinner).
const trekk = (s: string, antall: number, r: number[]) => ({ s, n: [antall, 0, 0, 0], r });

// Etter 1. e4 e5 2. Qh5 Nc6 3. Bc4, sort i trekket: Nf6?? taper for matt, og scorer mye dårligere.
const skolematt: Stillingsdata = {
  t: [1000, 0, 0, 0],
  m: [
    trekk('g6', 700, [3000, 500, 3500]),
    trekk('Nf6', 90, [800, 0, 100]),
    trekk('Qe7', 60, [250, 50, 300]),
    trekk('Nh6', 10, [9, 0, 1]),
  ],
};

describe('tabbestorrelse', () => {
  it('er tapet når det er minst TABBE_TAP, ellers null', () => {
    expect(tabbestorrelse(30, 250)).toBe(280);
    expect(tabbestorrelse(30, TABBE_TAP - 31)).toBeNull();
  });

  it('regner ikke matt mot vunnet som en tabbe', () => {
    // Motstanderen var alt tapt, og nå blir det matt: det er ikke en tabbe å lære noe av.
    expect(tabbestorrelse(-1500, 10000)).toBeNull();
    expect(tabbestorrelse(0, 10000)).toBe(1000);
  });
});

describe('muligeTabber', () => {
  it('finner vanlige trekk som scorer klart dårligere enn snittet', () => {
    expect(muligeTabber(skolematt, 0, false).map((a) => a.trekk.s)).toEqual(['Nf6']);
  });

  it('tar ikke med trekk med for få partier eller for liten andel', () => {
    // Nh6 scorer like dårlig, men er spilt for sjelden.
    expect(muligeTabber(skolematt, 0, false).some((a) => a.trekk.s === 'Nh6')).toBe(false);
  });

  it('regner fra den som er i trekket', () => {
    // Med hvit i trekket er det Nf6 som scorer best.
    expect(muligeTabber(skolematt, 0, true).map((a) => a.trekk.s)).not.toContain('Nf6');
  });
});

describe('velgTabbe', () => {
  const mulige = [{ trekk: skolematt.m[1], andel: 0.09 }];

  it('spiller tabben oftere enn på nivået', () => {
    // 3 × 9 % = 27 %
    expect(velgTabbe(mulige, () => 0.26)?.s).toBe('Nf6');
    expect(velgTabbe(mulige, () => 0.28)).toBeNull();
  });

  it('spiller aldri tabber i mer enn TABBE_MAKS av gangene', () => {
    const vanlig = [{ trekk: skolematt.m[1], andel: 0.4 }];
    expect(velgTabbe(vanlig, () => TABBE_MAKS)).toBeNull();
  });

  it('gir null uten mulige tabber', () => {
    expect(velgTabbe([], () => 0)).toBeNull();
  });
});

describe('tabberEtterBehov', () => {
  const start = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4'];
  const apning: Apning = {
    id: 'skolematt',
    eco: 'C20',
    navn: 'Skolematt',
    start,
    startEpd: epd(spill(start)),
    partier: 1000,
    stilling: (e) => (e === epd(spill(start)) ? skolematt : undefined),
    tekst: () => undefined,
  };
  const etterTabbe = epd(spill([...start, 'Nf6']));
  const svar = (tid: number): Svar => ({
    id: String(tid),
    tid,
    apning: 'skolematt',
    farge: 'hvit',
    niva: 0,
    epd: etterTabbe,
    sti: ['Nf6'],
    trekk: 'Qxf7',
    utfall: 'utenfor',
  });

  it('tar med tabber brukeren ikke har svart på ennå', () => {
    expect(tabberEtterBehov(apning, 'hvit', 0, new Map(), [], 0).map((a) => a.trekk.s)).toEqual(['Nf6']);
  });

  it('tar ikke med tabber som ikke har forfalt til repetisjon', () => {
    const rep = repetisjoner([svar(0)]);
    expect(tabberEtterBehov(apning, 'hvit', 0, rep, [], 1000)).toEqual([]);
    expect(tabberEtterBehov(apning, 'hvit', 0, rep, [], 24 * 60 * 60 * 1000)).toHaveLength(1);
  });
});

describe('erStraff', () => {
  it('er et godkjent svar uten hjelp etter en tabbe', () => {
    expect(erStraff(300, 'utenfor', 0, undefined)).toBe(true);
    expect(erStraff(300, 'riktig', 40, undefined)).toBe(true);
  });

  it('er ikke straff uten tabbe, med hjelp, tvilsomt, feil eller uten vurdering', () => {
    expect(erStraff(null, 'utenfor', 0, undefined)).toBe(false);
    expect(erStraff(300, 'utenfor', 0, 'hint')).toBe(false);
    expect(erStraff(300, 'tvilsomt', 120, undefined)).toBe(false);
    expect(erStraff(300, 'feil', 250, undefined)).toBe(false);
    expect(erStraff(300, null, null, undefined)).toBe(false);
  });

  it('krever at svaret beholder minst halvparten av det tabben tapte', () => {
    expect(erStraff(200, 'riktig', 99, undefined)).toBe(true);
    expect(erStraff(150, 'riktig', 99, undefined)).toBe(false);
  });
});
