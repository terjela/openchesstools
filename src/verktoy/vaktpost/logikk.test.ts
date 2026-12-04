import { describe, expect, it } from 'vitest';
import { stilling, vinningILinjen } from '../../brett/trekk';
import type { Menneskelig } from '../../motor/maiakoding';
import type { Motorvurdering } from '../../motor/rekkevidde';
import {
  AVGJORT_ETTER,
  MAKS_HALVTREKK,
  arvakenhet,
  LITEN_FEIL,
  RASK,
  bedom,
  erAvgjort,
  etterAlarm,
  gevinstAv,
  holderTrekket,
  median,
  presisjon,
  sammendrag,
  sluttIStillingen,
  straffensLengde,
  straffer,
  tomTelling,
  trekkFra,
  vurder,
} from './logikk';

const mennesker = (trekk: [string, number][]): Menneskelig => ({
  trekk: trekk.map(([uci, andel]) => ({ uci, andel })),
  gevinst: 0.4,
  remis: 0.2,
  tap: 0.4,
});
const vurdert = (trekk: [string, number][]) => new Map<string, Motorvurdering>(trekk.map(([uci, cp]) => [uci, { cp }]));

describe('stillingen', () => {
  // Motstanderen har latt en løper stå: å ta den vinner, alt annet er en feil.
  const beste = { uci: 'd1d5', cp: 300 };
  const vurderinger = vurdert([
    ['d1d5', 300],
    ['g1f3', 0],
    ['b1c3', -10],
  ]);

  it('regner ut hvor mange på nivået som går feil, og det beste trekket innen rekkevidde', () => {
    const v = vurder(beste, vurderinger, mennesker([['g1f3', 0.5], ['d1d5', 0.3], ['b1c3', 0.2]]))!;
    expect(v.feiler).toBeCloseTo(0.7);
    expect(v.holder).toBeCloseTo(0.3);
    expect(v.godt?.uci).toBe('d1d5');
    expect(v.kritisk).toBe(false);
  });

  it('har ikke noe godt trekk når trekket som holder er utenfor rekkevidde', () => {
    const v = vurder(beste, vurderinger, mennesker([['g1f3', 0.6], ['b1c3', 0.35], ['d1d5', 0.05]]))!;
    expect(v.godt).toBeNull();
  });

  it('har ingen vurdering når stillingen ikke har trekk', () => {
    expect(vurder({ uci: '', cp: -10000 }, new Map(), mennesker([]))).toBeNull();
  });

  it('bedømmer svaret etter om trekket holder', () => {
    const v = vurder(beste, vurderinger, mennesker([['g1f3', 0.5], ['d1d5', 0.3], ['b1c3', 0.2]]))!;
    expect(holderTrekket(v, { cp: 280 })).toBe(true);
    expect(holderTrekket(v, { cp: 0 })).toBe(false);
  });
});

describe('bukker', () => {
  // Sort har nettopp satt damen på d2, der hvit slår den.
  const forFen = '3qk3/8/8/8/8/8/8/3QK3 b - - 0 1';
  const fen = '4k3/8/8/8/8/8/3q4/3QK3 w - - 1 2';
  const slaDamen = ['d1d2', 'e8e7'];
  const her = (cp: number, pv = slaDamen, andel = 0.5) =>
    vurder(
      { uci: pv[0], cp, pv },
      new Map<string, Motorvurdering>([
        [pv[0], { cp, pv }],
        ['e1f1', { cp: -900 }],
      ]),
      // Maia gir de vanligste trekkene først.
      mennesker(([[pv[0], andel], ['e1f1', 1 - andel]] as [string, number][]).sort((x, y) => y[1] - x[1])),
    )!;
  /** Stillingen før, sett fra sort, med vurderingen `cp`. */
  const for_ = (cp: number) => vurder({ uci: 'd8d7', cp }, vurdert([['d8d7', cp]]), mennesker([['d8d7', 1]]))!;

  it('er kritisk når motstanderens trekk var en feil som kan straffes med materiell', () => {
    const v = bedom(her(900), fen, forFen, for_(0));
    expect(v).toMatchObject({ kritisk: true, gevinst: 9 });
    expect(v.fall).toBeGreaterThan(0.3);
    expect(etterAlarm(v, { cp: 900 })).toBe('treff');
    expect(etterAlarm(v, { cp: 0 })).toBe('sett');
    expect(etterAlarm(v, null)).toBe('sett');
  });

  it('er ikke kritisk når trekket før ikke var en feil, selv om noe kan vinnes', () => {
    const v = bedom(her(900), fen, forFen, for_(-900));
    expect(v).toMatchObject({ kritisk: false, fall: 0, gevinst: null });
    expect(etterAlarm(v, { cp: 900 })).toBe('falsk');
  });

  it('er ikke kritisk i den første stillingen, der det ikke er noe trekk før', () => {
    expect(bedom(her(900), fen, null, null).kritisk).toBe(false);
  });

  it('er en feil, men ingen bukk, når den ikke kan straffes med materiell eller matt', () => {
    // Det beste trekket er stille: stillingen er bedre, men ingenting vinnes.
    const v = bedom(her(300, ['e1e2', 'e8e7']), fen, forFen, for_(0));
    expect(v).toMatchObject({ kritisk: false, gevinst: null });
    // Den som straffer feilen, får en bonus; den som ikke gjør det, en falsk alarm.
    expect(etterAlarm(v, { cp: 300 })).toBe('bonus');
    expect(etterAlarm(v, { cp: 0 })).toBe('falsk');
    expect(etterAlarm(v, null)).toBe('falsk');
  });

  it('gir bonus for å straffe en liten feil, men ikke for en minimal posisjonell forskjell', () => {
    // Fra 0 til +60 for den som er i trekket: rundt 5,5 prosentpoeng, en liten feil.
    const liten = bedom(her(60, ['e1e2', 'e8e7']), fen, forFen, for_(0));
    expect(liten.fall).toBeGreaterThanOrEqual(LITEN_FEIL);
    expect(straffer(liten, { cp: 60 })).toBe(true);
    expect(straffer(liten, { cp: 35 })).toBe(true);
    // Svaret må beholde minst halvparten av det feilen ga.
    expect(straffer(liten, { cp: 20 })).toBe(false);
    // Som 1.e4 mot 1.d4: noen hundredels bonde gir ingenting, uansett svar.
    const minimal = bedom(her(15, ['e1e2', 'e8e7']), fen, forFen, for_(0));
    expect(minimal.fall).toBeLessThan(LITEN_FEIL);
    expect(etterAlarm(minimal, { cp: 15 })).toBe('falsk');
  });

  it('er ingen bukk når trekket som straffer den, er utenfor rekkevidde', () => {
    const v = bedom(her(900, slaDamen, 0.01), fen, forFen, for_(0));
    expect(v).toMatchObject({ gevinst: 9, kritisk: false });
  });

  it('regner ikke det å slå tilbake i et avbytte som å vinne noe', () => {
    // Sort slo nettopp damen på d2 med sin egen: å slå tilbake vinner ingenting.
    const etterSlag = '4k3/8/8/8/8/8/3q4/3RK3 w - - 0 2';
    const forSlag = '3qk3/8/8/8/8/8/3Q4/3RK3 b - - 0 1';
    expect(gevinstAv(etterSlag, { cp: 500, pv: slaDamen }, forSlag)).toBeNull();
    expect(gevinstAv(etterSlag, { cp: 500, pv: slaDamen })).toBe(9);
    expect(vinningILinjen(etterSlag, slaDamen, 10, forSlag)).toBe(0);
  });

  it('regner matt som straff, og en gevinst bare når den står seg etter svaret', () => {
    expect(gevinstAv(fen, { cp: 10000, matt: 3, pv: ['e1e2'] })).toBe('matt');
    expect(gevinstAv(fen, { cp: 900, pv: ['d1d2'] })).toBeNull();
  });
});

describe('straffens lengde', () => {
  it('spiller til gevinsten står seg etter svaret', () => {
    // Hvit slår damen, og sort svarer: to halvtrekk, ikke resten av linjen.
    const fen = '4k3/8/8/8/8/8/3q4/3QK3 w - - 1 2';
    expect(straffensLengde(fen, ['d1d2', 'e8e7', 'd2d7', 'e7f6'], 9)).toBe(2);
    // En matt spilles helt ut.
    expect(straffensLengde(fen, ['d1d2', 'e8e7', 'd2d7'], 'matt')).toBe(3);
  });

  it('stopper når gevinsten står seg, også midt i et lengre avbytte', () => {
    // Hvit slår damen på d7 med tårnet, og sort slår tilbake: dama mot tårnet er vunnet, og resten av
    // avbyttet endrer ikke det.
    const fen = '3rk3/3q4/8/8/8/8/3R4/3RK3 w - - 0 1';
    const linje = ['d2d7', 'd8d7', 'd1d7', 'e8d7', 'e1e2'];
    expect(vinningILinjen(fen, linje)).toBe(4);
    expect(straffensLengde(fen, linje, 4)).toBe(2);
  });

  it('spiller hele linjen når gevinsten ikke finnes i den', () => {
    const fen = '3rk3/3r4/8/8/8/8/3R4/3RK3 w - - 0 1';
    expect(straffensLengde(fen, ['d2d7', 'd8d7', 'd1d7', 'e8d7'], 5)).toBe(4);
  });
});

describe('årvåkenhet', () => {
  it('er andelen av bukkene brukeren stoppet etter', () => {
    expect(arvakenhet(tomTelling())).toBeNull();
    expect(arvakenhet({ treff: 2, sett: 1, bonus: 4, bom: 1, falsk: 5 })).toBe(0.75);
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

describe('presisjon og sammendrag', () => {
  it('presisjon er andelen av alarmene som var riktige', () => {
    expect(presisjon(tomTelling())).toBeNull();
    expect(presisjon({ treff: 2, sett: 1, bonus: 0, bom: 4, falsk: 1 })).toBe(0.75);
    // En bonus var et riktig stopp.
    expect(presisjon({ treff: 0, sett: 0, bonus: 3, bom: 4, falsk: 1 })).toBe(0.75);
  });

  it('regner flere partier som ett, og hvor ofte straffen ble funnet', () => {
    const s = sammendrag([
      { kritiske: [{ utfall: 'treff' }, { utfall: 'bom' }], falske: 1 },
      { kritiske: [{ utfall: 'sett' }, { utfall: 'bom' }], falske: 0 },
    ]);
    expect(s).toMatchObject({ partier: 2, kritiske: 4, arvakenhet: 0.5, stoppet: 2, funnet: 0.5 });
    expect(s.presisjon).toBeCloseTo(2 / 3);
  });

  it('regner bonuser som riktige i presisjonen, men ikke i årvåkenheten', () => {
    const s = sammendrag([{ kritiske: [{ utfall: 'bom' }], falske: 1, bonuser: 3 }]);
    expect(s.arvakenhet).toBe(0);
    expect(s.presisjon).toBe(0.75);
    expect(s.funnet).toBeNull();
  });

  it('tar medianen av tiden til stopp, og teller tidsbonusene', () => {
    const s = sammendrag([
      { kritiske: [{ utfall: 'treff', tid: 2000 }, { utfall: 'sett', tid: 9000 }, { utfall: 'bom' }], falske: 0 },
      { kritiske: [{ utfall: 'treff', tid: 60000 }, { utfall: 'treff' }], falske: 0 },
    ]);
    // Den lange pausen på ett minutt trekker ikke snittet opp, og et treff uten tid teller ikke.
    expect(s.tid).toBe(9000);
    expect(s.tidsbonuser).toBe(1);
    expect(sammendrag([{ kritiske: [{ utfall: 'treff', tid: RASK }], falske: 0 }]).tidsbonuser).toBe(1);
    expect(sammendrag([{ kritiske: [{ utfall: 'bom' }], falske: 0 }]).tid).toBeNull();
  });

  it('median', () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
  });

  it('har ingen tall uten kritiske stillinger og alarmer', () => {
    expect(sammendrag([{ kritiske: [], falske: 0 }])).toMatchObject({ arvakenhet: null, presisjon: null });
  });
});
