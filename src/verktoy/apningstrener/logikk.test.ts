import { describe, expect, it } from 'vitest';
import {
  type Apning,
  type Apningsinfo,
  type Navneliste,
  type Stillingsdata,
  type Svar,
  apningsnavn,
  bedreTeori,
  epd,
  forfalte,
  forslag,
  fremdrift,
  mottrekk,
  navnI,
  nyttNavn,
  norskSan,
  opplasingstrinn,
  lagApning,
  lagApningsregister,
  plasser,
  rekke,
  repetisjoner,
  spill,
  velgMottrekk,
  vurderTrekk,
} from './logikk';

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

  it('repeterer en stilling på nytt når brukeren bytter til et teoritrekk', () => {
    const rep = repetisjoner([svar('p', 0, 'utenfor', 'a3'), { ...svar('p', 1, 'riktig', 'Nf3'), byttet: true }]);
    expect(rep.get('hvit p')).toMatchObject({ trinn: 0, godkjent: 'Nf3' });
    expect(rep.get('hvit p')!.forfall - 1).toBeLessThan(DAG / 24);
  });

  it('finner forfalte stillinger, eldste først', () => {
    const rep = repetisjoner([svar('p', 0, 'riktig'), svar('q', 100, 'feil'), svar('r', 2 * DAG, 'riktig')]);
    expect(forfalte(rep, 'a', 'hvit', 2 * DAG).map((r) => r.siste.epd)).toEqual(['q', 'p']);
    expect(forfalte(rep, 'a', 'sort', 2 * DAG)).toEqual([]);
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
    expect(fremdrift(apning, 'sort', 1, 0, new Map())).toEqual({ dekning: 0, mestring: 0, sett: 0 });
  });

  it('vekter dekning etter hvor ofte stillingen oppstår', () => {
    const rep = repetisjoner([s(etterE4, 0, 'e5'), s(etterNf3, 1, 'Nc6')]);
    // Tre stillinger med vekt 1, 0,8 og 0,2: to av dem er sett.
    expect(fremdrift(apning, 'sort', 1, 0, rep).dekning).toBeCloseTo(1.8 / 2);
    expect(fremdrift(apning, 'sort', 1, 0, rep).mestring).toBe(0);
  });

  it('vekter mestring etter hvor ofte stillingen oppstår', () => {
    const rep = repetisjoner([s(etterE4, 0, 'e5'), s(etterNf3, 1, 'Nc6'), s(etterNf3, DAG, 'Nc6')]);
    // Bare 2...Nc6 (vekt 0,8) sitter, av sett vekt 1,8.
    expect(fremdrift(apning, 'sort', 1, 0, rep).mestring).toBeCloseTo(0.8 / 1.8);
  });

  it('følger trekkene brukeren spiller, ikke det man aldri spiller', () => {
    const rep = repetisjoner([s(etterE4, 0, 'c5'), s(etterC5Nf3, 1, 'd6')]);
    expect(fremdrift(apning, 'sort', 1, 0, rep).dekning).toBe(1);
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
    expect(opplasingstrinn(apning, 'sort', 1, repetisjoner(tre.slice(0, 2)))).toBe(0);
    expect(opplasingstrinn(apning, 'sort', 1, repetisjoner(tre))).toBe(3);
  });
});

describe('rekke', () => {
  const dag = (n: number) => new Date(2026, 10, n, 12).getTime();
  it('teller dager på rad', () => {
    const alle = [dag(25), dag(26), dag(27)].map((t) => svar('p', t, 'riktig'));
    expect(rekke(alle, dag(27))).toBe(3);
    expect(rekke(alle, dag(28))).toBe(3);
    expect(rekke(alle, dag(29))).toBe(0);
  });
});

it('pakker ut en stilling fra lageret, og bare når den trengs', () => {
  const lager = { stillinger: { x: ['e5', 1, 2, 3, 4, 5, 3, 7, 'c5', 0, 1, 0, 0, 1, 0, 2] }, tekster: {} };
  const a = lagApning({ id: 'a', eco: 'C20', navn: 'Test', start: ['e4'], startEpd: 'x', partier: 10 }, lager);
  expect(a.stilling('x')).toEqual({
    t: [1, 3, 3, 4],
    k: 9,
    m: [
      { s: 'e5', n: [1, 2, 3, 4], r: [5, 3, 2], k: 7 },
      { s: 'c5', n: [0, 1, 0, 0], r: [1, 0, 0], k: 2 },
    ],
  });
  expect(a.stilling('x')).toBe(a.stilling('x'));
  expect(a.stilling('y')).toBeUndefined();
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
