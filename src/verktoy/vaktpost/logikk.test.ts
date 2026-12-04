import { describe, expect, it } from 'vitest';
import { nulltrekk, stilling, tapILinjen } from '../../brett/trekk';
import type { Menneskelig } from '../../motor/maiakoding';
import type { Motorvurdering } from '../../motor/rekkevidde';
import {
  AVGJORT_ETTER,
  MAKS_HALVTREKK,
  artAv,
  arvakenhet,
  erAvgjort,
  etterAlarm,
  holderTrekket,
  presisjon,
  sammendrag,
  sluttIStillingen,
  tapUansett,
  tomTelling,
  paSpill,
  trekkFra,
  truer,
  vurder,
} from './logikk';

const mennesker = (trekk: [string, number][]): Menneskelig => ({
  trekk: trekk.map(([uci, andel]) => ({ uci, andel })),
  gevinst: 0.4,
  remis: 0.2,
  tap: 0.4,
});
const vurdert = (trekk: [string, number][]) => new Map<string, Motorvurdering>(trekk.map(([uci, cp]) => [uci, { cp }]));

describe('kritiske stillinger', () => {
  // Motstanderen har latt en løper stå: å ta den vinner, alt annet er en feil.
  const beste = { uci: 'd1d5', cp: 300 };
  const vurderinger = vurdert([
    ['d1d5', 300],
    ['g1f3', 0],
    ['b1c3', -10],
  ]);

  it('er kritisk når mange på nivået går feil og et trekk som holder er innen rekkevidde', () => {
    const v = vurder(beste, vurderinger, mennesker([['g1f3', 0.5], ['d1d5', 0.3], ['b1c3', 0.2]]))!;
    expect(v.kritisk).toBe(true);
    expect(v.feiler).toBeCloseTo(0.7);
    expect(v.holder).toBeCloseTo(0.3);
    expect(v.godt?.uci).toBe('d1d5');
  });

  it('er ikke kritisk når nesten alle finner trekket', () => {
    const v = vurder(beste, vurderinger, mennesker([['d1d5', 0.9], ['g1f3', 0.1]]))!;
    expect(v.kritisk).toBe(false);
  });

  it('er ikke kritisk når trekket som holder er utenfor rekkevidde', () => {
    const v = vurder(beste, vurderinger, mennesker([['g1f3', 0.6], ['b1c3', 0.35], ['d1d5', 0.05]]))!;
    expect(v.godt).toBeNull();
    expect(v.kritisk).toBe(false);
  });

  it('er ikke kritisk i en rolig stilling der alle trekk holder', () => {
    const v = vurder({ uci: 'g1f3', cp: 20 }, vurdert([['g1f3', 20], ['b1c3', 10], ['e2e3', 0]]), mennesker([['g1f3', 0.4], ['b1c3', 0.4], ['e2e3', 0.2]]))!;
    expect(v.kritisk).toBe(false);
    expect(v.feiler).toBe(0);
  });

  it('har ingen vurdering når stillingen ikke har trekk', () => {
    expect(vurder({ uci: '', cp: -10000 }, new Map(), mennesker([]))).toBeNull();
  });

  it('bedømmer svaret etter om trekket holder', () => {
    const v = vurder(beste, vurderinger, mennesker([['g1f3', 0.5], ['d1d5', 0.3], ['b1c3', 0.2]]))!;
    expect(holderTrekket(v, { cp: 280 })).toBe(true);
    expect(holderTrekket(v, { cp: 0 })).toBe(false);
    expect(etterAlarm(v, true, false)).toBe('treff');
    expect(etterAlarm(v, false, false)).toBe('sett');
    expect(etterAlarm({ ...v, kritisk: false }, true, false)).toBe('falsk');
    expect(etterAlarm({ ...v, kritisk: false }, true, true)).toBe('lett');
  });
});

describe('årvåkenhet', () => {
  it('er andelen av de kritiske stillingene brukeren stoppet i', () => {
    expect(arvakenhet(tomTelling())).toBeNull();
    expect(arvakenhet({ treff: 2, sett: 1, lett: 4, bom: 1, falsk: 5 })).toBe(0.75);
  });
});

describe('Maia sitt trekk', () => {
  const m = mennesker([['e2e4', 0.6], ['d2d4', 0.395], ['g2g4', 0.005]]);

  it('trekkes etter hvor ofte det spilles', () => {
    expect(trekkFra(m, 0)).toBe('e2e4');
    expect(trekkFra(m, 0.59)).toBe('e2e4');
    expect(trekkFra(m, 0.62)).toBe('d2d4');
  });

  it('er aldri et trekk nesten ingen spiller', () => {
    expect(trekkFra(m, 0.9999)).toBe('d2d4');
  });

  it('er det vanligste når alle trekk er sjeldne', () => {
    expect(trekkFra(mennesker([['a2a3', 0.004]]), 0.5)).toBe('a2a3');
  });
});

describe('slutten på partiet', () => {
  it('kjenner matt, patt og remis', () => {
    expect(sluttIStillingen(stilling('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'), 4)).toBe('matt');
    expect(sluttIStillingen(stilling('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 30)).toBe('patt');
    expect(sluttIStillingen(stilling('8/8/4k3/8/8/3K4/8/8 w - - 0 1'), 30)).toBe('remis');
    expect(sluttIStillingen(stilling('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'), 1)).toBeNull();
    expect(sluttIStillingen(stilling('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'), MAKS_HALVTREKK)).toBe('lengde');
  });

  it('er avgjort når den ene siden har stått til vinst en stund', () => {
    // Sjansene er for den som er i trekket: hvit i partall, sort i oddetall.
    const hvitVinner = Array.from({ length: AVGJORT_ETTER + 2 }, (_, i) => (i < 2 ? 0.5 : i % 2 === 0 ? 0.99 : 0.01));
    expect(erAvgjort(hvitVinner)).toBe(true);
    expect(erAvgjort(hvitVinner.slice(0, -1))).toBe(false);
    expect(erAvgjort(Array.from({ length: 10 }, () => 0.99))).toBe(false);
  });
});

describe('sjanser og trusler', () => {
  const v = (cp: number) =>
    vurder({ uci: 'e2e4', cp }, vurdert([['e2e4', cp]]), mennesker([['e2e4', 1]]))!;

  it('er en sjanse når motstanderens forrige trekk var en feil', () => {
    // Før trekket sto motstanderen likt; etter trekket står den som er i trekket tre bønder bedre.
    expect(artAv(v(0), v(300))).toBe('sjanse');
  });

  it('er en trussel når motstanderens trekk holdt', () => {
    expect(artAv(v(20), v(-20))).toBe('trussel');
    expect(artAv(undefined, v(0))).toBe('trussel');
  });
});

describe('presisjon og sammendrag', () => {
  it('presisjon er andelen av alarmene som var riktige', () => {
    expect(presisjon(tomTelling())).toBeNull();
    expect(presisjon({ treff: 2, sett: 1, lett: 0, bom: 4, falsk: 1 })).toBe(0.75);
    // En lett alarm var riktig.
    expect(presisjon({ treff: 0, sett: 0, lett: 3, bom: 4, falsk: 1 })).toBe(0.75);
  });

  it('regner flere partier som ett, og sjanser og trusler hver for seg', () => {
    const s = sammendrag([
      { kritiske: [{ art: 'sjanse', utfall: 'treff' }, { art: 'trussel', utfall: 'bom' }], falske: 1 },
      { kritiske: [{ art: 'trussel', utfall: 'sett' }, { art: 'trussel', utfall: 'bom' }], falske: 0 },
    ]);
    expect(s).toMatchObject({ partier: 2, kritiske: 4, antallSjanser: 1, antallTrusler: 3 });
    expect(s.arvakenhet).toBe(0.5);
    expect(s.presisjon).toBeCloseTo(2 / 3);
    expect(s.sjanser).toBe(1);
    expect(s.trusler).toBeCloseTo(1 / 3);
  });

  it('regner lette alarmer som riktige i presisjonen, men ikke i årvåkenheten', () => {
    const s = sammendrag([{ kritiske: [{ art: 'trussel', utfall: 'bom' }], falske: 1, lette: 3 }]);
    expect(s.arvakenhet).toBe(0);
    expect(s.presisjon).toBe(0.75);
  });

  it('har ingen tall uten kritiske stillinger og alarmer', () => {
    expect(sammendrag([{ kritiske: [], falske: 0 }])).toMatchObject({ arvakenhet: null, presisjon: null, sjanser: null });
  });
});

describe('trusselen og det som går tapt uansett', () => {
  // Fra et parti i vaktposten: Td8 binder Ld2 til kongen, og Le7 går etter g5-bonden.
  const fen = '2kr3r/1pp1bpp1/p3p1p1/4P1P1/4p3/4P2P/PPPB1P2/R2K3R w - - 0 16';
  const hovedlinje = 'd1e2 h8h5 a1g1 e7g5 g1g4 g5e7 g4e4 d8h8'.split(' ');

  it('finner motstanderens trussel ved å la den trekke igjen, men ikke når man står i sjakk', () => {
    expect(nulltrekk(fen)).toBe('2kr3r/1pp1bpp1/p3p1p1/4P1P1/4p3/4P2P/PPPB1P2/R2K3R b - - 0 16');
    expect(nulltrekk('rnb1kbnr/pppp1ppp/8/4p3/7q/5P2/PPPPP1PP/RNBQKBNR w KQkq - 1 3')).toBeNull();
  });

  it('er en trussel når det koster å la motstanderen trekke', () => {
    const her = vurder({ uci: 'd1e2', cp: -88 }, vurdert([['d1e2', -88]]), mennesker([['d1e2', 1]]))!;
    expect(truer(her, { cp: 286 })).toBe(true);
    expect(truer(her, { cp: 100 })).toBe(false);
  });

  it('noe står på spill ved en trussel som vinner materiell', () => {
    const v = (cp: number) => vurder({ uci: 'd1e2', cp }, vurdert([['d1e2', cp]]), mennesker([['d1e2', 1]]))!;
    const motstander = nulltrekk(fen)!;
    // Står hvit over, vinner sort g5-bonden med Th5 og Txg5.
    const vinner = { cp: 286, pv: 'h8h5 d1e2 h5g5 d2c3'.split(' '), fen: motstander };
    expect(paSpill(fen, v(-60), v(-88), vinner)).toBe(true);
    // Et stille trekk som bare bedrer stillingen, er ingen trussel, selv om det koster.
    const stille = { cp: 286, pv: 'h8h5 d1e2 d8h8 a1g1'.split(' '), fen: motstander };
    expect(paSpill(fen, v(-60), v(-88), stille)).toBe(false);
    // Og en trussel som koster lite, teller ikke.
    expect(paSpill(fen, v(-60), v(-88), { ...vinner, cp: 60 })).toBe(false);
    expect(paSpill(fen, v(-60), v(-88), null)).toBe(false);
    // Matt teller alltid.
    expect(paSpill(fen, v(-60), v(-88), { ...stille, cp: 10000, matt: 2 })).toBe(true);
  });

  it('noe står på spill etter en feil fra motstanderen når den kan straffes med materiell', () => {
    const dame = '4k3/8/8/8/8/8/3q4/3QK3 w - - 0 1';
    const her = (pv: string[]) => vurder({ uci: pv[0], cp: 900, pv }, vurdert([[pv[0], 900]]), mennesker([[pv[0], 1]]))!;
    const forrige = vurder({ uci: 'e2e4', cp: 0 }, vurdert([['e2e4', 0]]), mennesker([['e2e4', 1]]))!;
    expect(paSpill(dame, forrige, her(['d1d2', 'e8e7']), null)).toBe(true);
    // Feilen var bare posisjonell: det beste svaret vinner ikke noe.
    expect(paSpill(dame, forrige, her(['e1f1', 'e8e7']), null)).toBe(false);
  });

  it('regner materiellet som går tapt i hovedlinjen, også når avbyttet er halvveis', () => {
    // Sort vinner g5-bonden, men hvit tar den igjen på e4 (Txe4) i det sjuende halvtrekket.
    expect(tapILinjen(fen, hovedlinje.slice(0, 6))).toBe(1);
    expect(tapILinjen(fen, hovedlinje)).toBe(0);
    // Stopper linjen rett etter at sort slo på g5, er svaret ukjent, så tapet teller ikke ennå.
    expect(tapILinjen(fen, hovedlinje.slice(0, 4))).toBe(0);
    expect(tapILinjen(fen, hovedlinje.slice(0, 5))).toBe(1);
    expect(tapILinjen('4k3/8/8/8/8/8/3q4/3QK3 w - - 0 1', ['d1d2', 'e8d8'])).toBe(0);
    expect(tapILinjen('4k3/8/8/8/8/8/3q4/3QK3 w - - 0 1', ['d1d2'])).toBe(0);
  });

  it('sier at noe går tapt uansett bare når det er merkbart og ikke matt', () => {
    const med = (pv: string[], matt?: number) =>
      vurder({ uci: pv[0], cp: -88, pv, matt }, vurdert([[pv[0], -88]]), mennesker([[pv[0], 1]]))!;
    expect(tapUansett(fen, med(hovedlinje.slice(0, 6)))).toBe(1);
    expect(tapUansett(fen, med(hovedlinje))).toBe(0);
    expect(tapUansett(fen, med(['d1e2', 'h8h5']))).toBe(0);
    expect(tapUansett(fen, med(hovedlinje.slice(0, 6), -5))).toBe(0);
  });
});
