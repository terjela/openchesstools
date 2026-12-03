import { describe, expect, it } from 'vitest';
import {
  type Apning,
  type Apningsinfo,
  type Navneliste,
  type Stillingsdata,
  type Svar,
  apningsnavn,
  avvik,
  bedreTeori,
  epd,
  forfalte,
  forslag,
  fremdrift,
  mottrekk,
  navnI,
  nyttNavn,
  norskSan,
  opplasing,
  milepaeler,
  nesteSteg,
  egneTrekk,
  navneledd,
  navnetre,
  DYBDE_STEG,
  START_DYBDE,
  lagApningsregister,
  plasser,
  rekke,
  rekkestatus,
  rekkebrett,
  BRETTDAGER,
  KVELD,
  DAGSKRAV,
  MAKS_FRIDAGER,
  repetisjoner,
  spill,
  velgMottrekk,
  vurderTrekk,
  anbefalinger,
  byggVidere,
  fremgangSiden,
  linjekart,
  repetisjonsstatus,
  ETTER_FEIL,
  OKTPAUSE,
} from './logikk';
import { tolkTrekk } from './logikk';

const DAG = 24 * 60 * 60 * 1000;
const trekk = (s: string, antall: number, k?: number) => ({ s, n: [0, antall, 0, 0], r: [0, 0, 0], k });

// Hvit i trekket: Nf3 og Qh5 er vanlige, a3 og Ke2 sjeldne.
const stilling: Stillingsdata = {
  t: [0, 1000, 0, 0],
  m: [trekk('Nf3', 700), trekk('Qh5', 270), trekk('a3', 20), trekk('Ke2', 10)],
};

// Med mesterpartier: Nf3, d4 og Qh5 er teori. g4 er vanlig på nivået, men ikke teori.
const medTeori: Stillingsdata = {
  t: [0, 1305, 0, 0],
  k: 1000,
  m: [trekk('Nf3', 700, 600), trekk('g4', 300, 0), trekk('Qh5', 270, 100), trekk('a3', 20, 0), trekk('d4', 5, 300)],
};

describe('vurderTrekk', () => {
  it('skiller de fire utfallene etter teori og tap', () => {
    expect(vurderTrekk(medTeori, 'Nf3', 0)).toBe('riktig');
    expect(vurderTrekk(medTeori, 'Qh5', 150)).toBe('tvilsomt');
    expect(vurderTrekk(medTeori, 'a3', 30)).toBe('utenfor');
    expect(vurderTrekk(medTeori, 'Ke2', 200)).toBe('feil');
  });

  it('vurderer mot teorien, ikke mot det som er vanlig på nivået', () => {
    expect(vurderTrekk(medTeori, 'd4', 5)).toBe('riktig');
    expect(vurderTrekk(medTeori, 'g4', 50)).toBe('utenfor');
  });

  it('lar Stockfish avgjøre alene når mestere sjelden har vært i stillingen', () => {
    const sjelden = { ...medTeori, k: 10 };
    expect(vurderTrekk(sjelden, 'Nf3', 0)).toBe('utenfor');
    expect(vurderTrekk(sjelden, 'Nf3', 200)).toBe('feil');
    expect(vurderTrekk(undefined, 'e4', 10)).toBe('utenfor');
  });

  it('godkjenner teori og vurderer ikke resten når Stockfish svikter', () => {
    expect(vurderTrekk(medTeori, 'Qh5', null)).toBe('riktig');
    expect(vurderTrekk(medTeori, 'a3', null)).toBeNull();
    expect(vurderTrekk(undefined, 'e4', null)).toBeNull();
  });
});

describe('bedreTeori', () => {
  // Teori i medTeori: Nf3 60 %, d4 30 %, Qh5 10 %.
  it('foreslår ikke et trekk bare fordi det spilles oftere', () => {
    const likeGode = [
      { s: 'Nf3', tap: 0 },
      { s: 'd4', tap: 10 },
      { s: 'Qh5', tap: 20 },
    ];
    expect(bedreTeori(medTeori, 'Qh5', 20, likeGode)).toEqual([]);
    expect(bedreTeori(medTeori, 'd4', 10, likeGode)).toEqual([]);
  });

  it('finner teoritrekk Stockfish mener er klart bedre, beste først', () => {
    const motor = [
      { s: 'd4', tap: 0 },
      { s: 'Nf3', tap: 25 },
      { s: 'Qh5', tap: 60 },
    ];
    expect(bedreTeori(medTeori, 'Qh5', 60, motor)).toEqual(['d4']);
    expect(bedreTeori(medTeori, 'Qh5', 80, motor)).toEqual(['d4', 'Nf3']);
    expect(bedreTeori(medTeori, 'd4', 0, motor)).toEqual([]);
  });

  it('foreslår ingenting uten vurdering fra Stockfish', () => {
    expect(bedreTeori(medTeori, 'Qh5', null, [{ s: 'Nf3', tap: 0 }])).toEqual([]);
    expect(bedreTeori(medTeori, 'Qh5', 100, null)).toEqual([]);
    // Nf3 er ikke blant trekkene Stockfish vurderte, så det kan ikke sies å være bedre.
    expect(bedreTeori(medTeori, 'Qh5', 100, [{ s: 'Qh5', tap: 100 }])).toEqual([]);
  });

  it('har ingenting å foreslå uten teori', () => {
    expect(bedreTeori({ ...medTeori, k: 10 }, 'Qh5', 100, [{ s: 'Nf3', tap: 0 }])).toEqual([]);
  });
});

describe('avvik', () => {
  const motor = [
    { s: 'd4', tap: 0 },
    { s: 'Nf3', tap: 25 },
    { s: 'Qh5', tap: 60 },
  ];

  it('viser de mest spilte teoritrekkene når trekket er utenfor teorien', () => {
    expect(avvik(medTeori, 'a3', 'utenfor', 30, motor)).toEqual({ slag: 'utenfor', trekk: ['Nf3', 'd4'] });
  });

  it('sier ingenting om teori når stillingen ikke har teori', () => {
    expect(avvik({ ...medTeori, k: 10 }, 'Nf3', 'utenfor', 0, motor)).toBeNull();
  });

  it('peker på bedre teori bare når Stockfish mener den er klart bedre', () => {
    expect(avvik(medTeori, 'Qh5', 'riktig', 60, motor)).toEqual({ slag: 'bedre', trekk: ['d4'] });
    expect(avvik(medTeori, 'Nf3', 'riktig', 25, motor)).toBeNull();
    expect(avvik(medTeori, 'd4', 'riktig', 0, motor)).toBeNull();
  });

  it('markerer alltid tvilsom teori, med bedre teori når den finnes', () => {
    expect(avvik(medTeori, 'Qh5', 'tvilsomt', 120, motor)).toEqual({ slag: 'tvilsomt', trekk: ['d4', 'Nf3'] });
    expect(avvik(medTeori, 'Qh5', 'tvilsomt', 120, null)).toEqual({ slag: 'tvilsomt', trekk: [] });
  });

  it('har ingenting å si om feil og uvurderte trekk', () => {
    expect(avvik(medTeori, 'Ke2', 'feil', 200, motor)).toBeNull();
    expect(avvik(medTeori, 'a3', null, null, null)).toBeNull();
  });
});

describe('forslag', () => {
  const motor = [
    { s: 'e4', tap: 0 },
    { s: 'g4', tap: 40 },
    { s: 'Qh5', tap: 150 },
  ];

  it('viser teorien', () => {
    expect(forslag(medTeori, 1, motor).map((a) => a.s)).toEqual(['Nf3', 'd4', 'Qh5']);
  });

  it('viser gode trekk fra Stockfish når stillingen ikke har teori, vanligst på nivået først', () => {
    expect(forslag({ ...medTeori, k: 0 }, 1, motor).map((a) => a.s)).toEqual(['g4', 'e4']);
    expect(forslag(undefined, 1, motor).map((a) => a.s)).toEqual(['e4', 'g4']);
    expect(forslag(undefined, 1, null)).toEqual([]);
  });
});

describe('mottrekk', () => {
  it('låser opp sjeldnere trekk trinn for trinn', () => {
    expect(mottrekk(stilling, 1, 0).map((a) => a.trekk.s)).toEqual(['Nf3', 'Qh5']);
    expect(mottrekk(stilling, 1, 3).map((a) => a.trekk.s)).toEqual(['Nf3', 'Qh5', 'a3']);
  });

  it('tar med et trekk under grensen når de vanligere ikke dekker nok av partiene', () => {
    // Som 3.Nc3 i Caro-Kann på 1200–1599: 3.e5 og 3.exd5 dekker 75 %, og 3.Nc3 har 19 %.
    const caro: Stillingsdata = {
      t: [0, 1000, 0, 0],
      m: [trekk('e5', 500), trekk('exd5', 250), trekk('Nc3', 190), trekk('f3', 30), trekk('Nd2', 30)],
    };
    expect(mottrekk(caro, 1, 0).map((a) => a.trekk.s)).toEqual(['e5', 'exd5', 'Nc3']);
    // Dekker de vanligere nok, eller er trekket under tre firedeler av grensen, er det ikke med.
    const dekket: Stillingsdata = { t: [0, 1000, 0, 0], m: [trekk('e5', 600), trekk('exd5', 220), trekk('Nc3', 180)] };
    expect(mottrekk(dekket, 1, 0).map((a) => a.trekk.s)).toEqual(['e5', 'exd5']);
    const smatt: Stillingsdata = { t: [0, 1000, 0, 0], m: [trekk('e5', 600), trekk('d4', 140), trekk('Nf3', 140), trekk('c4', 120)] };
    expect(mottrekk(smatt, 1, 0).map((a) => a.trekk.s)).toEqual(['e5']);
    // På senere trinn følger gulvet grensen: 3/4 av 10 % er 7,5 %.
    const trinn1: Stillingsdata = { t: [0, 1000, 0, 0], m: [trekk('e5', 800), trekk('d4', 80), trekk('Nf3', 70), trekk('c4', 50)] };
    expect(mottrekk(trinn1, 1, 1).map((a) => a.trekk.s)).toEqual(['e5', 'd4']);
  });

  it('bruker alle nivåer når valgt nivå har for få partier', () => {
    expect(mottrekk(stilling, 3, 0).map((a) => a.trekk.s)).toEqual(['Nf3', 'Qh5']);
  });

  it('følger teorien når nivåene har for få partier', () => {
    const dyp: Stillingsdata = { t: [0, 10, 0, 0], k: 100, m: [trekk('Ba7', 10, 90), trekk('Bd4', 0, 7), trekk('h6', 0, 3)] };
    expect(mottrekk(dyp, 1, 3).map((a) => a.trekk.s)).toEqual(['Ba7', 'Bd4']);
    expect(mottrekk(dyp, 1, 0).map((a) => a.trekk.s)).toEqual(['Ba7']);
  });

  it('har ingen mottrekk uten statistikk og uten teori, så linjen slutter', () => {
    expect(mottrekk({ t: [0, 10, 0, 0], k: 10, m: [trekk('Ba7', 10, 10)] }, 1, 0)).toEqual([]);
  });

  it('har alltid med det vanligste', () => {
    const jevn: Stillingsdata = { t: [0, 100, 0, 0], m: Array.from({ length: 10 }, (_, i) => trekk(`t${i}`, 10)) };
    expect(mottrekk(jevn, 1, 0)).toHaveLength(1);
  });

  it('velger vektet etter andel', () => {
    const k = mottrekk(stilling, 1, 0);
    expect(velgMottrekk(k, () => 0).s).toBe('Nf3');
    expect(velgMottrekk(k, () => 0.99).s).toBe('Qh5');
  });
});

const svar = (epd: string, tid: number, utfall: Svar['utfall'], trekk = 'x'): Svar => ({
  id: `${epd}-${tid}`,
  tid,
  apning: 'a',
  farge: 'hvit',
  niva: 1,
  epd,
  sti: [],
  trekk,
  utfall,
});

describe('repetisjon', () => {
  it('øker avstanden ved godkjent svar og nullstiller ved feil', () => {
    const rep = repetisjoner([svar('p', 0, 'riktig'), svar('p', DAG, 'tvilsomt')]);
    expect(rep.get('hvit p')).toMatchObject({ trinn: 2, forfall: DAG + 3 * DAG });

    const etterFeil = repetisjoner([svar('p', 0, 'riktig'), svar('p', DAG, 'feil')]);
    expect(etterFeil.get('hvit p')?.trinn).toBe(0);
    expect(etterFeil.get('hvit p')!.forfall - DAG).toBeLessThan(DAG / 24);
  });

  it('lar trinn og forfall stå når et godkjent svar kommer før stillingen har forfalt', () => {
    // To riktige svar med ett minutts mellomrom: stillingen sitter ikke av den grunn.
    const tidlig = repetisjoner([svar('p', 0, 'riktig'), svar('p', 60_000, 'riktig', 'd4')]);
    expect(tidlig.get('hvit p')).toMatchObject({ trinn: 1, forfall: DAG, godkjent: 'd4' });
    expect(tidlig.get('hvit p')!.siste.tid).toBe(60_000);

    // En feil før forfall teller med en gang, og det gjør også et hint.
    expect(repetisjoner([svar('p', 0, 'riktig'), svar('p', 60_000, 'feil')]).get('hvit p')?.trinn).toBe(0);
    const hint = repetisjoner([svar('p', 0, 'riktig'), { ...svar('p', 60_000, 'riktig'), hjelp: 'hint' }]);
    expect(hint.get('hvit p')).toMatchObject({ trinn: 0 });

    // Når stillingen har forfalt, går den opp som før.
    expect(repetisjoner([svar('p', 0, 'riktig'), svar('p', 60_000, 'riktig'), svar('p', DAG, 'riktig')]).get('hvit p')?.trinn).toBe(2);
  });

  it('repeterer en stilling på nytt når brukeren bytter til et teoritrekk', () => {
    const rep = repetisjoner([svar('p', 0, 'utenfor', 'a3'), { ...svar('p', 1, 'riktig', 'Nf3'), byttet: true }]);
    expect(rep.get('hvit p')).toMatchObject({ trinn: 0, godkjent: 'Nf3' });
    expect(rep.get('hvit p')!.forfall - 1).toBeLessThan(DAG / 24);
  });

  it('gir ikke full uttelling med hint, og begynner på nytt når svaret er vist', () => {
    const medHint = repetisjoner([svar('p', 0, 'riktig'), svar('p', DAG, 'riktig'), { ...svar('p', 2 * DAG, 'riktig'), hjelp: 'hint' }]);
    expect(medHint.get('hvit p')).toMatchObject({ trinn: 1, forfall: 2 * DAG + DAG });
    expect(repetisjoner([{ ...svar('p', 0, 'riktig'), hjelp: 'hint' }]).get('hvit p')?.trinn).toBe(0);

    const vist = repetisjoner([svar('p', 0, 'riktig'), svar('p', DAG, 'riktig'), { ...svar('p', 2 * DAG, 'utenfor', 'a3'), hjelp: 'svar' }]);
    expect(vist.get('hvit p')).toMatchObject({ trinn: 0, godkjent: 'a3' });
    expect(vist.get('hvit p')!.forfall - 2 * DAG).toBeLessThan(DAG / 24);
  });

  it('finner forfalte stillinger, eldste først', () => {
    const rep = repetisjoner([svar('p', 0, 'riktig'), svar('q', 100, 'feil'), svar('r', 2 * DAG, 'riktig')]);
    expect(forfalte(rep, 'a', 'hvit', 2 * DAG).map((r) => r.siste.epd)).toEqual(['q', 'p']);
    expect(forfalte(rep, 'a', 'sort', 2 * DAG)).toEqual([]);
  });

  it('skiller stillingene som er klare nå fra når den neste forfaller', () => {
    const svarene = [svar('p', 0, 'riktig'), svar('q', DAG / 2, 'feil')];
    // I økta, rett etter feilen: ingenting klart, og feilen venter på flere svar eller en pause.
    const iOkta = repetisjoner(svarene, DAG / 2 - 1);
    expect(repetisjonsstatus(iOkta, 'a', 'hvit', DAG / 2)).toEqual({ klare: 0, neste: DAG / 2 + OKTPAUSE });
    // Utenfor økta er feilen klar med en gang.
    expect(repetisjonsstatus(repetisjoner(svarene), 'a', 'hvit', DAG / 2)).toEqual({ klare: 1, neste: DAG });
    expect(repetisjonsstatus(iOkta, 'a', 'hvit', 2 * DAG)).toEqual({ klare: 2, neste: null });
    expect(repetisjonsstatus(iOkta, 'a', 'sort', 2 * DAG)).toEqual({ klare: 0, neste: null });
  });

  it('lar en feil komme igjen etter noen andre svar i økta, ikke etter en tid', () => {
    const andre = (n: number, fra: number) => Array.from({ length: n }, (_, i) => svar(`x${i}`, fra + i + 1, 'riktig'));
    const start = 0;
    const forFa = repetisjoner([svar('p', 1, 'feil'), ...andre(ETTER_FEIL - 1, 1)], start);
    expect(forfalte(forFa, 'a', 'hvit', 100).map((r) => r.siste.epd)).not.toContain('p');
    const nok = repetisjoner([svar('p', 1, 'feil'), ...andre(ETTER_FEIL, 1)], start);
    expect(forfalte(nok, 'a', 'hvit', 100).map((r) => r.siste.epd)).toContain('p');
    // Svar i en annen åpning teller ikke.
    const annen = andre(ETTER_FEIL, 1).map((s) => ({ ...s, apning: 'b' }));
    expect(forfalte(repetisjoner([svar('p', 1, 'feil'), ...annen], start), 'a', 'hvit', 100)).toEqual([]);
    // Etter en lang pause er feilen klar uansett.
    expect(forfalte(repetisjoner([svar('p', 1, 'feil')], start), 'a', 'hvit', 1 + OKTPAUSE)).toHaveLength(1);
  });

  it('går ikke opp et trinn når feilen svares riktig før den er klar igjen', () => {
    const tidlig = repetisjoner([svar('p', 0, 'feil'), svar('p', 60_000, 'riktig')], 0);
    expect(tidlig.get('hvit p')).toMatchObject({ trinn: 0 });
    const andre = Array.from({ length: ETTER_FEIL }, (_, i) => svar(`x${i}`, 1 + i, 'riktig'));
    const klar = repetisjoner([svar('p', 0, 'feil'), ...andre, svar('p', 60_000, 'riktig')], 0);
    expect(klar.get('hvit p')).toMatchObject({ trinn: 1, forfall: 60_000 + DAG });
  });

  it('gir kortere tidsrom til en stilling brukeren har bommet på flere ganger', () => {
    // Bommet én gang: tidsrommene som vanlig.
    const en = repetisjoner([svar('p', 0, 'feil'), svar('p', DAG, 'riktig'), svar('p', 2 * DAG, 'riktig')]);
    expect(en.get('hvit p')).toMatchObject({ trinn: 2, bom: 1, forfall: 2 * DAG + 3 * DAG });
    // Bommet to ganger: halvparten, men aldri under en dag.
    const to = repetisjoner([svar('p', 0, 'feil'), svar('p', DAG, 'feil'), svar('p', 2 * DAG, 'riktig'), svar('p', 3 * DAG, 'riktig')]);
    expect(to.get('hvit p')).toMatchObject({ trinn: 2, bom: 2, forfall: 3 * DAG + 1.5 * DAG });
    const toForste = repetisjoner([svar('p', 0, 'feil'), svar('p', DAG, 'feil'), svar('p', 2 * DAG, 'riktig')]);
    expect(toForste.get('hvit p')!.forfall).toBe(3 * DAG);
  });
});

describe('fremgang siden', () => {
  const a = epd(spill(['e4']));
  const b = epd(spill(['d4']));
  it('teller nye stillinger og hvor mange flere som sitter', () => {
    const alle = [svar(a, 0, 'riktig'), svar(a, DAG, 'riktig'), svar(b, 3 * DAG, 'riktig'), svar(b, 4 * DAG, 'riktig')];
    // Før dag 2 var a sett, men satt ikke. Etter: a sitter, b er ny og sitter.
    expect(fremgangSiden(alle, DAG / 2)).toEqual({ nye: 1, sitter: 2 });
    expect(fremgangSiden(alle, 5 * DAG)).toEqual({ nye: 0, sitter: 0 });
  });
  it('går aldri under null når stillinger faller ut', () => {
    expect(fremgangSiden([svar(a, 0, 'riktig'), svar(a, DAG, 'riktig'), svar(a, 2 * DAG, 'feil')], 1.5 * DAG).sitter).toBe(0);
  });
});

describe('bygg videre', () => {
  const info = (id: string, navn: string, start: string, partier: number): Apningsinfo => ({
    id,
    eco: 'C50',
    navn,
    start: start.split(' '),
    startEpd: '',
    partier,
  });
  const liste = [
    info('it', 'Italian Game', 'e4 e5 Nf3 Nc6 Bc4', 300),
    info('tk', 'Italian Game: Two Knights Defense', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 200),
    info('gp', 'Italian Game: Giuoco Piano', 'e4 e5 Nf3 Nc6 Bc4 Bc5', 250),
    info('ruy', 'Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5', 100),
  ];
  const hvit = (trekk: string[], san: string, tid = 0): Svar => ({ ...svar(epd(spill(trekk)), tid, 'riktig', san), farge: 'hvit', apning: 'it' });

  it('foreslår den mest spilte varianten videre, så den andre fargen', () => {
    const s = [hvit(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'], 'Ng5')];
    expect(byggVidere(liste, s, [{ apning: 'it', farge: 'hvit' }], 3).map((v) => `${v.apning.id} ${v.farge} ${v.grunn}`)).toEqual([
      'gp hvit variant',
    ]);
    // Den andre fargen er i samme familie, så den kommer bare når familien ikke alt har et forslag.
    expect(byggVidere(liste.slice(0, 1), s, [{ apning: 'it', farge: 'hvit' }], 3).map((v) => `${v.apning.id} ${v.farge} ${v.grunn}`)).toEqual([
      'it sort farge',
    ]);
  });

  it('hopper over varianter som bryter med trekkene brukeren spiller', () => {
    // Sort i trekket etter 5...Bc5 er ikke brukerens; men som sort har brukeren valgt 3...Nf6, ikke 3...Bc5.
    const sort: Svar = { ...svar(epd(spill(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])), 0, 'riktig', 'Nf6'), farge: 'sort', apning: 'it' };
    const v = byggVidere(liste, [sort], [{ apning: 'it', farge: 'sort' }], 3);
    expect(v.map((x) => x.apning.id)).toEqual(['tk']);
  });

  it('hopper over varianter med samme navn som åpningen de går videre fra', () => {
    const s = [hvit(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'], 'Ng5')];
    const medSamme = [...liste, info('it2', 'Italian Game', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3', 900)];
    expect(byggVidere(medSamme, s, [{ apning: 'it', farge: 'hvit' }], 3).map((v) => v.apning.id)).toEqual(['gp']);
  });

  it('foreslår ikke det brukeren alt trener', () => {
    const s = [hvit(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'], 'Ng5'), { ...hvit(['e4'], 'x'), apning: 'gp' }, { ...hvit(['e4'], 'x'), apning: 'tk' }];
    // Variantene trenes alt som hvit, så det som er igjen, er den andre fargen.
    expect(byggVidere(liste, s, [{ apning: 'it', farge: 'hvit' }], 3).map((v) => `${v.apning.id} ${v.farge}`)).toEqual(['it sort']);
    expect(byggVidere(liste, [...s, { ...hvit(['e4'], 'x'), farge: 'sort' }], [{ apning: 'it', farge: 'hvit' }], 3)).toEqual([]);
  });
});

describe('anbefalinger', () => {
  const info = (navn: string, start: string, partier: number): Apningsinfo => ({
    id: navn,
    eco: 'A00',
    navn,
    start: start.split(' '),
    startEpd: '',
    partier,
  });
  const liste = [
    info("King's Pawn Game", 'e4', 1000),
    info("King's Pawn Game", 'e4 e5', 500),
    info('Italian Game', 'e4 e5 Nf3 Nc6 Bc4', 300),
    info('Italian Game: Two Knights Defense', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 200),
    info('Sicilian Defense', 'e4 c5', 400),
    info('French Defense', 'e4 e6', 250),
    info('Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5', 100),
  ];

  it('tar de mest spilte familiene, uten knutepunkter og ettrekksåpninger, med annenhver farge', () => {
    expect(anbefalinger(liste, 4).map((a) => `${a.apning.navn} ${a.farge}`)).toEqual([
      'Sicilian Defense sort',
      'Italian Game hvit',
      'French Defense sort',
      'Ruy Lopez hvit',
    ]);
    expect(anbefalinger(liste, 1)).toHaveLength(1);
  });
});

describe('fremdrift', () => {
  // Startstilling etter 1. e4, bruker spiller sort. Hvit svarer 2. Nf3 (80 %) eller 2. Bc4 (20 %) på 1...e5.
  // Spiller sort heller 1...c5, svarer hvit alltid 2. Nf3.
  const etterE4 = epd(spill(['e4']));
  const etterNf3 = epd(spill(['e4', 'e5', 'Nf3']));
  const etterBc4 = epd(spill(['e4', 'e5', 'Bc4']));
  const etterC5Nf3 = epd(spill(['e4', 'c5', 'Nf3']));
  const stillinger: Record<string, Stillingsdata> = {
    [etterE4]: { t: [0, 1500, 0, 0], m: [trekk('e5', 1000), trekk('c5', 500)] },
    [epd(spill(['e4', 'e5']))]: { t: [0, 1000, 0, 0], m: [trekk('Nf3', 800), trekk('Bc4', 200)] },
    [etterNf3]: { t: [0, 800, 0, 0], m: [trekk('Nc6', 800)] },
    [etterBc4]: { t: [0, 200, 0, 0], m: [trekk('Nf6', 200)] },
    [epd(spill(['e4', 'c5']))]: { t: [0, 500, 0, 0], m: [trekk('Nf3', 500)] },
    [etterC5Nf3]: { t: [0, 500, 0, 0], m: [trekk('d6', 500)] },
  };
  const apning: Apning = {
    id: 'a',
    eco: 'B00',
    navn: 'Test',
    start: ['e4'],
    startEpd: etterE4,
    partier: 1000,
    stilling: (e) => stillinger[e],
    tekst: () => undefined,
  };
  const s = (e: string, tid: number, t: string): Svar => ({ ...svar(e, tid, 'riktig', t), farge: 'sort' });

  it('er null uten svar', () => {
    expect(fremdrift(apning, 'sort', 1, 0, new Map())).toEqual({ dekning: 0, mestring: 0, sett: 0, avkortet: false });
  });

  it('vekter dekning etter hvor ofte stillingen oppstår', () => {
    const rep = repetisjoner([s(etterE4, 0, 'e5'), s(etterNf3, 1, 'Nc6')]);
    // Tre stillinger med vekt 1, 0,8 og 0,2: to av dem er sett.
    expect(fremdrift(apning, 'sort', 1, 0, rep).dekning).toBeCloseTo(1.8 / 2);
    expect(fremdrift(apning, 'sort', 1, 0, rep).mestring).toBe(0);
  });

  it('vekter mestring etter hvor ofte stillingen oppstår', () => {
    const rep = repetisjoner([s(etterE4, 0, 'e5'), s(etterNf3, 1, 'Nc6'), s(etterNf3, DAG + 1, 'Nc6')]);
    // Bare 2...Nc6 (vekt 0,8) sitter, av sett vekt 1,8.
    expect(fremdrift(apning, 'sort', 1, 0, rep).mestring).toBeCloseTo(0.8 / 1.8);
  });

  it('følger trekkene brukeren spiller, ikke det man aldri spiller', () => {
    const rep = repetisjoner([s(etterE4, 0, 'c5'), s(etterC5Nf3, 1, 'd6')]);
    expect(fremdrift(apning, 'sort', 1, 0, rep).dekning).toBe(1);
  });

  it('regnes langs det nye trekket når brukeren får et annet trekk godkjent, så dekningen kan falle', () => {
    // Med 1...e5 er 1...e5 og 2...Nc6 sett (vekt 1,8 av 2). Spiller brukeren 1...c5, følger dekningen
    // det: 1...c5 er sett, men ikke stillingen etter 2. Nf3, så dekningen faller til 1 av 2.
    const forst = [s(etterE4, 0, 'e5'), s(etterNf3, 1, 'Nc6')];
    expect(fremdrift(apning, 'sort', 1, 0, repetisjoner(forst)).dekning).toBeCloseTo(0.9);
    expect(fremdrift(apning, 'sort', 1, 0, repetisjoner([...forst, s(etterE4, 2, 'c5')])).dekning).toBeCloseTo(0.5);
    // Svarene etter 1...e5 er ikke borte: går brukeren tilbake til 1...e5, er dekningen der igjen.
    expect(fremdrift(apning, 'sort', 1, 0, repetisjoner([...forst, s(etterE4, 2, 'c5'), s(etterE4, 3, 'e5')])).dekning).toBeCloseTo(0.9);
  });

  it('følger det siste godkjente trekket også etter et feil svar', () => {
    const feil = { ...svar(etterE4, 2, 'feil', 'Ke7'), farge: 'sort' as const };
    const rep = repetisjoner([s(etterE4, 0, 'c5'), s(etterC5Nf3, 1, 'd6'), feil]);
    expect(fremdrift(apning, 'sort', 1, 0, rep).dekning).toBe(1);
  });

  it('låser opp neste trinn når dekning og mestring er høye nok', () => {
    const tre = [etterE4, etterNf3, etterBc4].flatMap((e, i) => [
      s(e, i, stillinger[e].m[0].s),
      s(e, DAG + i, stillinger[e].m[0].s),
    ]);
    // Linjene er kortere enn startdybden, så de går alt så dypt dataene rekker.
    expect(opplasing(apning, 'sort', 1, repetisjoner(tre.slice(0, 2)))).toEqual({ trinn: 0, dybde: Infinity });
    expect(opplasing(apning, 'sort', 1, repetisjoner(tre))).toEqual({ trinn: 3, dybde: Infinity });
  });

  it('tegner linjekartet med samme vekt som dekningen', () => {
    const rep = repetisjoner([s(etterE4, 0, 'e5'), s(etterNf3, 1, 'Nc6'), s(etterNf3, DAG + 1, 'Nc6')]);
    const kart = linjekart(apning, 'sort', 1, 0, rep);
    expect(kart.map(({ epd: e, ring, fra, til, status }) => ({ e, ring, fra, til: Number(til.toFixed(3)), status }))).toEqual([
      { e: etterE4, ring: 0, fra: 0, til: 1, status: 'sett' },
      { e: etterNf3, ring: 1, fra: 0, til: 0.8, status: 'sitter' },
      { e: etterBc4, ring: 1, fra: 0.8, til: 1, status: 'usett' },
    ]);
    expect(kart[1].sti).toEqual(['e5', 'Nf3']);
    // Bak dybden står stillingene videre, merket som utenfor.
    expect(linjekart(apning, 'sort', 1, 0, rep, 1).map((b) => b.utenfor)).toEqual([false, true, true]);
  });

  it('teller ikke stillinger dypere enn dybden', () => {
    const rep = repetisjoner([s(etterE4, 0, 'e5')]);
    expect(fremdrift(apning, 'sort', 1, 0, rep, 1)).toEqual({ dekning: 1, mestring: 0, sett: 1, avkortet: true });
  });
});

describe('dybde', () => {
  // Én lang linje der sort svarer med ett trekk hver gang: ni stillinger med sort i trekket.
  const linje = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4', 'Bd2', 'Bxd2', 'Nbxd2', 'd5', 'exd5', 'Nxd5'];
  const stillinger: Record<string, Stillingsdata> = {};
  for (let i = 1; i < linje.length; i++)
    stillinger[epd(spill(linje.slice(0, i)))] = { t: [0, 100, 0, 0], m: [trekk(linje[i], 100)] };
  const apning: Apning = {
    id: 'a',
    eco: 'C54',
    navn: 'Test',
    start: ['e4'],
    startEpd: epd(spill(['e4'])),
    partier: 100,
    stilling: (e) => stillinger[e],
    tekst: () => undefined,
  };
  // Sort sine stillinger på linjen, med to godkjente svar hver, så de sitter.
  const sitter = (antall: number) =>
    repetisjoner(
      Array.from({ length: antall }, (_, k) => {
        const i = 2 * k + 1;
        const e = epd(spill(linje.slice(0, i)));
        return [0, DAG].map((tid) => ({ ...svar(e, tid + k, 'riktig', linje[i]), farge: 'sort' as const }));
      }).flat(),
    );

  it('begynner med de første trekkene', () => {
    expect(opplasing(apning, 'sort', 1, new Map())).toEqual({ trinn: 0, dybde: START_DYBDE });
  });

  it('går dypere når de første trekkene sitter', () => {
    expect(opplasing(apning, 'sort', 1, sitter(START_DYBDE - 1)).dybde).toBe(START_DYBDE);
    expect(opplasing(apning, 'sort', 1, sitter(START_DYBDE)).dybde).toBe(START_DYBDE + DYBDE_STEG);
  });

  it('går hele linjen når alt sitter, og låser så opp sjeldnere mottrekk', () => {
    expect(opplasing(apning, 'sort', 1, sitter(9))).toEqual({ trinn: 3, dybde: Infinity });
  });

  it('sier hva neste steg er, og hvor langt brukeren er kommet mot det', () => {
    // Uten svar: første steg er å kartlegge åpningen, og det teller bare dekningen.
    expect(nesteSteg(milepaeler(apning, 'sort', 1, new Map()))).toEqual({ steg: 'k', andel: 0, mangler: 'dekning', dybde: START_DYBDE });
    const sett = (antall: number) =>
      repetisjoner(
        Array.from({ length: antall }, (_, k) => {
          const i = 2 * k + 1;
          return { ...svar(epd(spill(linje.slice(0, i))), k, 'riktig', linje[i]), farge: 'sort' as const };
        }),
      );
    // To av fire sett: halvveis mot 80 %.
    expect(nesteSteg(milepaeler(apning, 'sort', 1, sett(2)))).toMatchObject({ steg: 'k', mangler: 'dekning' });
    expect(nesteSteg(milepaeler(apning, 'sort', 1, sett(2)))?.andel).toBeCloseTo(0.5 / 0.8);
    // Alle fire sett, ingen sitter ennå: kartlagt samme dag, og mestringen er det som mangler.
    const alle = milepaeler(apning, 'sort', 1, sett(START_DYBDE));
    expect(alle.kartlagt).toBe(true);
    expect(nesteSteg(alle)).toEqual({ steg: 'd1', andel: 0.5, mangler: 'mestring', dybde: START_DYBDE + DYBDE_STEG });
    // Halvparten sitter: dekningen teller fullt, mestringen 0,5 av 0,8.
    const halve = milepaeler(apning, 'sort', 1, sitter(START_DYBDE / 2));
    expect(nesteSteg(halve)?.mangler).toBe('dekning');
    expect(nesteSteg(milepaeler(apning, 'sort', 1, sitter(START_DYBDE)))?.steg).toBe('d2');
  });

  it('går over til sjeldnere mottrekk når linjene går hele veien, og er null når alt er mestret', () => {
    const m = milepaeler(apning, 'sort', 1, sitter(9));
    expect(m.ferdig).toBe(true);
    expect(nesteSteg(m)).toBeNull();
    const neste = nesteSteg({ ...m, ferdig: false, trinn: 1, dekning: 0.4, mestring: 1 });
    expect(neste).toMatchObject({ steg: 't2', mangler: 'dekning' });
    expect(neste?.andel).toBeCloseTo(0.75);
    expect(nesteSteg({ ...m, ferdig: false, trinn: 3 })?.steg).toBe('ferdig');
  });

  it('teller brukerens egne trekk etter utgangsstillingen', () => {
    expect(egneTrekk(['e4'], ['e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], 0, 'sort')).toBe(3);
    expect(egneTrekk(['e4'], ['e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], 2, 'sort')).toBe(2);
    expect(egneTrekk(['e4'], ['e5', 'Nf3', 'Nc6'], 0, 'hvit')).toBe(1);
  });
});

describe('navnetre', () => {
  const a = (id: string, navn: string, partier: number): Apningsinfo => ({
    id,
    eco: 'C50',
    navn,
    start: [],
    startEpd: id,
    partier,
  });

  it('samler variantene under familien, flest partier først', () => {
    const tre = navnetre([
      a('evans', 'Italian Game: Evans Gambit', 50),
      a('italiensk', 'Italian Game', 300),
      a('avslatt', 'Italian Game: Evans Gambit Declined', 40),
      a('to', 'Italian Game: Two Knights Defense', 200),
      a('angrep', 'Italian Game: Two Knights Defense, Knight Attack', 100),
      a('fransk', 'French Defense', 400),
    ]);
    expect(tre.map((n) => [n.navn, n.partier])).toEqual([
      ['Italian Game', 690],
      ['French Defense', 400],
    ]);
    const italiensk = tre[0];
    expect(italiensk.apninger.map((x) => x.id)).toEqual(['italiensk']);
    expect(italiensk.barn.map((n) => n.navn)).toEqual(['Two Knights Defense', 'Evans Gambit', 'Evans Gambit Declined']);
    expect(italiensk.barn[0].barn.map((n) => [n.navn, n.fullt])).toEqual([
      ['Knight Attack', 'Italian Game: Two Knights Defense, Knight Attack'],
    ]);
  });

  it('lager en overskrift for en familie uten egen åpning', () => {
    const [familie] = navnetre([a('x', 'Sicilian Defense: Najdorf Variation', 10)]);
    expect(familie.navn).toBe('Sicilian Defense');
    expect(familie.apninger).toEqual([]);
    expect(familie.barn[0].apninger.map((x) => x.id)).toEqual(['x']);
  });

  it('deler navnet i familie og varianter', () => {
    expect(navneledd('Italian Game')).toEqual(['Italian Game']);
    expect(navneledd('Sicilian Defense: Najdorf Variation, English Attack')).toEqual([
      'Sicilian Defense',
      'Najdorf Variation',
      'English Attack',
    ]);
  });
});

describe('rekke', () => {
  const dag = (n: number) => new Date(2026, 10, n, 12).getTime();
  // En dag med nok svar til å telle.
  const trent = (n: number, antall = DAGSKRAV) => Array.from({ length: antall }, () => svar('p', dag(n), 'riktig'));
  const dagene = (fra: number, til: number) =>
    Array.from({ length: til - fra + 1 }, (_, i) => trent(fra + i)).flat();

  it('teller dager på rad', () => {
    const alle = dagene(25, 27);
    expect(rekke(alle, dag(27))).toBe(3);
    expect(rekke(alle, dag(28))).toBe(3);
    expect(rekke(alle, dag(29))).toBe(0);
  });

  it('teller ikke en dag med for få svar', () => {
    const alle = [...trent(25), ...trent(26, DAGSKRAV - 1), ...trent(27)];
    expect(rekkestatus(alle, dag(27))).toEqual({ dager: 1, fridager: 0, lengst: 1, idag: DAGSKRAV, paSpill: false });
    expect(rekkestatus(alle, dag(26)).idag).toBe(DAGSKRAV - 1);
  });

  it('tjener opp en fridag etter sju dager og bruker den på et hull', () => {
    const uke = dagene(1, 7);
    expect(rekkestatus(uke, dag(7))).toMatchObject({ dager: 7, fridager: 1 });
    // Dag 8 mangler: fridagen dekker den, og rekken står.
    expect(rekkestatus(uke, dag(9))).toMatchObject({ dager: 7, fridager: 0 });
    expect(rekkestatus([...uke, ...trent(9)], dag(9))).toMatchObject({ dager: 8, fridager: 0 });
    // To dager mangler: én fridag er ikke nok.
    expect(rekkestatus(uke, dag(10))).toMatchObject({ dager: 0, fridager: 0, lengst: 7 });
  });

  it('sparer ikke flere fridager enn grensen', () => {
    expect(rekkestatus(dagene(1, 28), dag(28))).toMatchObject({ dager: 28, fridager: MAKS_FRIDAGER });
  });

  it('husker den lengste rekken etter at den er brutt', () => {
    const alle = [...dagene(1, 5), ...dagene(10, 11)];
    expect(rekkestatus(alle, dag(11))).toMatchObject({ dager: 2, lengst: 5 });
  });

  it('viser de siste dagene på brettet, med rekken, fridagene og treningen før', () => {
    // Dag 1–2 trent, så et brudd. Dag 5–11 er en uke som gir en fridag, dag 12 dekkes av den.
    const alle = [...dagene(1, 2), ...dagene(5, 11), ...trent(13)];
    const brett = rekkebrett(alle, dag(14));
    expect(brett).toHaveLength(BRETTDAGER);
    const siste = brett.slice(-14); // dag 1 til dag 14
    expect(siste).toEqual([
      'trent', 'trent', null, null,
      'rekke', 'rekke', 'rekke', 'rekke', 'rekke', 'rekke', 'rekke',
      'fridag', 'rekke', null,
    ]);
  });

  it('setter rekken på spill om kvelden når dagen ikke teller og ingen fridag dekker den', () => {
    const kveld = (n: number) => new Date(2026, 10, n, KVELD, 30).getTime();
    const tre = dagene(1, 3);
    expect(rekkestatus(tre, dag(4)).paSpill).toBe(false); // midt på dagen
    expect(rekkestatus(tre, kveld(4)).paSpill).toBe(true);
    expect(rekkestatus([...tre, ...trent(4)], kveld(4)).paSpill).toBe(false); // dagen teller
    expect(rekkestatus(dagene(1, 7), kveld(8)).paSpill).toBe(false); // en fridag dekker
    expect(rekkestatus([], kveld(4)).paSpill).toBe(false); // ingen rekke å miste
  });

  it('glemmer fridagene i en rekke som har røket', () => {
    const alle = [...dagene(1, 7), ...trent(9), ...trent(13)];
    const siste = rekkebrett(alle, dag(13)).slice(-13);
    expect(siste.slice(0, 9)).toEqual(Array(7).fill('trent').concat([null, 'trent']));
    expect(siste[12]).toBe('rekke');
  });
});

it('skriver norsk notasjon', () => {
  expect(norskSan('Nf3')).toBe('Sf3');
  expect(norskSan('Bxc6')).toBe('Lxc6');
  expect(norskSan('e8=Q')).toBe('e8=D');
  expect(norskSan('O-O')).toBe('O-O');
});

describe('plasser', () => {
  const info = (id: string, start: string[]): Apningsinfo => ({
    id,
    eco: 'X',
    navn: id,
    start,
    startEpd: epd(spill(start)),
    partier: 0,
  });
  const register = lagApningsregister([
    info('kongebonde', ['e4']),
    info('siciliansk', ['e4', 'c5']),
    info('najdorf', ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']),
    info('dronningbonde', ['d4', 'd5']),
    info('dronninggambit', ['d4', 'd5', 'c4']),
  ]);

  it('finner den dypeste åpningen som starter på veien, og trekkene etter den', () => {
    expect(plasser(['e4', 'c5', 'Nf3', 'Nc6'], register)).toEqual({
      apning: expect.objectContaining({ id: 'siciliansk' }),
      fra: ['Nf3', 'Nc6'],
    });
    expect(plasser(['e4'], register)?.fra).toEqual([]);
  });

  it('går etter stillingen, ikke trekkfølgen', () => {
    // 1.c4 d5 2.d4 er dronninggambit med en annen trekkfølge.
    expect(plasser(['c4', 'd5', 'd4', 'e6'], register)).toEqual({
      apning: expect.objectContaining({ id: 'dronninggambit' }),
      fra: ['e6'],
    });
  });

  it('gir ingenting uten åpning på veien eller med ulovlige trekk', () => {
    expect(plasser([], register)).toBeNull();
    expect(plasser(['a3'], register)).toBeNull();
    expect(plasser(['e4', 'e4'], register)).toBeNull();
  });

  it('vet hvilke åpninger som går gjennom en stilling', () => {
    expect(register.gjennom(epd(spill(['e4', 'c5']))).map((a) => a.id)).toEqual(['siciliansk', 'najdorf']);
    expect(register.gjennom(epd(spill(['d4']))).map((a) => a.id)).toEqual(['dronningbonde', 'dronninggambit']);
  });
});

describe('apningsnavn', () => {
  const liste: Navneliste = {
    [epd(spill(['e4', 'c5']))]: ['B20', 'Sicilian Defense'],
    [epd(spill(['e4', 'c5', 'Nf3']))]: ['B27', 'Sicilian Defense: Modern Variations'],
    [epd(spill(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']))]: [
      'B90',
      'Sicilian Defense: Najdorf Variation',
    ],
    [epd(spill(['d4', 'd5', 'c4']))]: ['D06', "Queen's Gambit"],
  };

  it('gir navnet på den siste navngitte stillingen på veien', () => {
    expect(apningsnavn(['e4', 'c5', 'Nf3', 'Nc6'], liste)).toEqual({ eco: 'B27', navn: 'Sicilian Defense: Modern Variations' });
    expect(apningsnavn(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3'], liste)?.eco).toBe('B90');
  });

  it('går etter stillingen, ikke trekkfølgen', () => {
    expect(apningsnavn(['c4', 'd5', 'd4'], liste)?.navn).toBe("Queen's Gambit");
  });

  it('gir ingenting før første navngitte stilling, og stopper ved ulovlige trekk', () => {
    expect(apningsnavn([], liste)).toBeNull();
    expect(apningsnavn(['e4'], liste)).toBeNull();
    expect(apningsnavn(['e4', 'c5', 'e4', 'Nf3'], liste)?.eco).toBe('B20');
  });

  it('slår opp én stilling', () => {
    expect(navnI(epd(spill(['e4', 'c5'])), liste)?.navn).toBe('Sicilian Defense');
    expect(navnI(epd(spill(['e4'])), liste)).toBeNull();
  });
});

it('korter ned et nytt navn til det som er nytt', () => {
  const najdorf = 'Sicilian Defense: Najdorf Variation';
  expect(nyttNavn(`${najdorf}, English Attack`, najdorf)).toBe('English Attack');
  expect(nyttNavn('Sicilian Defense: Dragon Variation', najdorf)).toBe('Dragon Variation');
  expect(nyttNavn("Queen's Gambit", najdorf)).toBe("Queen's Gambit");
  expect(nyttNavn(najdorf, najdorf)).toBeNull();
  expect(nyttNavn(najdorf, null)).toBe(najdorf);
});

describe('tolkTrekk', () => {
  const italiensk = spill(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);

  it('leser norske og engelske brikkebokstaver', () => {
    expect(tolkTrekk(italiensk, 'De2')).toBe('Qe2');
    expect(tolkTrekk(italiensk, 'Qe2')).toBe('Qe2');
    expect(tolkTrekk(italiensk, 'Sc3')).toBe('Nc3');
    expect(tolkTrekk(italiensk, 'Lxf7+')).toBe('Bxf7');
    expect(tolkTrekk(italiensk, ' d3 ')).toBe('d3');
    expect(tolkTrekk(italiensk, '0-0')).toBe('O-O');
  });

  it('gir null for ulovlige eller uleselige trekk', () => {
    expect(tolkTrekk(italiensk, 'Dd8')).toBeNull();
    expect(tolkTrekk(italiensk, 'hei')).toBeNull();
    expect(tolkTrekk(italiensk, '')).toBeNull();
  });
});
