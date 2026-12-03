import { describe, expect, it } from 'vitest';
import type { Menneskelig } from '../../motor/maiakoding';
import {
  FEIL_FALL,
  type Motorvurdering,
  besteInnenRekkevidde,
  dom,
  innenRekkevidde,
  lesPgn,
  maVurderes,
  sanAv,
  sjanse,
  snu,
  spillFraBrettet,
  spillUci,
} from './analyse';
import { Chess } from 'chessops/chess';

const PGN = `[Event "Klubbkveld"]
[White "Ola"]
[Black "Kari"]
[WhiteElo "1450"]
[BlackElo "?"]
[Result "1-0"]

1. e4 e5 2. Bc4 {kommentar} Nc6 (2... Nf6 3. d3) 3. Qh5 Nf6?? 4. Qxf7# 1-0`;

describe('lesing av PGN', () => {
  it('leser hovedlinjen, navnene og ratingene', () => {
    const parti = lesPgn(PGN);
    if ('feil' in parti) throw new Error(parti.feil);
    expect(parti.hvit).toBe('Ola');
    expect(parti.sort).toBe('Kari');
    expect(parti.hvitElo).toBe(1450);
    expect(parti.sortElo).toBeUndefined();
    expect(parti.resultat).toBe('1-0');
    expect(parti.trekk.map((t) => t.san)).toEqual(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']);
    expect(parti.trekk[3]).toMatchObject({ farge: 'black', nummer: 2, uci: 'b8c6', fra: 'b8', til: 'c6' });
    expect(parti.trekk[6].fenFor).toBe(parti.trekk[5].fenEtter);
  });

  it('godtar trekk uten hoder', () => {
    const parti = lesPgn('1. d4 d5 2. c4');
    expect('feil' in parti ? null : parti.trekk.length).toBe(3);
  });

  it('skriver rokade som kongen to felt', () => {
    const parti = lesPgn('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O');
    if ('feil' in parti) throw new Error(parti.feil);
    expect(parti.trekk[6]).toMatchObject({ san: 'O-O', uci: 'e1g1' });
  });

  it('sier fra om et ulovlig trekk og om tom tekst', () => {
    expect(lesPgn('1. e4 e5 2. Ke3')).toEqual({ feil: 'ulovlig', nummer: 2, farge: 'white', san: 'Ke3' });
    expect(lesPgn('')).toEqual({ feil: 'tom' });
    expect(lesPgn('[White "Ola"]')).toEqual({ feil: 'tom' });
  });

  it('gir SAN for et trekk i UCI', () => {
    const pos = Chess.default();
    expect(sanAv(pos, 'g1f3')).toBe('Nf3');
    expect(sanAv(pos, 'e1g1')).toBeNull();
  });
});

const menneskelig = (andeler: Record<string, number>): Menneskelig => ({
  trekk: Object.entries(andeler)
    .map(([uci, andel]) => ({ uci, andel }))
    .sort((a, b) => b.andel - a.andel),
  gevinst: 0.4,
  remis: 0.2,
  tap: 0.4,
});
const vurdert = (v: Record<string, number>) => new Map<string, Motorvurdering>(Object.entries(v).map(([uci, cp]) => [uci, { cp }]));

describe('vinnersjansen', () => {
  it('er halvparten i en lik stilling og helt ved matt', () => {
    expect(sjanse({ cp: 0 })).toBe(0.5);
    expect(sjanse({ cp: 10000, matt: 3 })).toBe(1);
    expect(sjanse({ cp: -10000, matt: -2 })).toBe(0);
    expect(snu({ cp: 10000, matt: 0 })).toEqual({ cp: -10000, matt: 0 });
  });

  it('faller rundt én bonde for en feil i en lik stilling, og mer i en vunnet', () => {
    expect(sjanse({ cp: 0 }) - sjanse({ cp: -120 })).toBeGreaterThan(FEIL_FALL);
    expect(sjanse({ cp: 0 }) - sjanse({ cp: -90 })).toBeLessThan(FEIL_FALL);
    expect(sjanse({ cp: 800 }) - sjanse({ cp: 600 })).toBeLessThan(FEIL_FALL);
  });
});

describe('merkingen', () => {
  it('kaller en feil de fleste på nivået unngår for en glipp', () => {
    const d = dom({ cp: 50 }, 'b', vurdert({ a: 50, b: -150, c: 30 }), menneskelig({ a: 0.6, b: 0.2, c: 0.15 }));
    expect(d).toMatchObject({ merke: 'glipp', felle: false });
    expect(d!.holder).toBeCloseTo(0.75);
    expect(d!.feiler).toBeCloseTo(0.2);
  });

  it('kaller en feil de fleste på nivået gjør for naturlig, og stillingen for en felle', () => {
    const d = dom({ cp: 50 }, 'b', vurdert({ a: 50, b: -150, c: -200 }), menneskelig({ a: 0.2, b: 0.5, c: 0.25 }));
    expect(d).toMatchObject({ merke: 'naturlig', felle: true });
  });

  it('sier godt funnet når et godt trekk unngår en felle', () => {
    const d = dom({ cp: 50 }, 'a', vurdert({ a: 50, b: -150, c: -200 }), menneskelig({ a: 0.2, b: 0.5, c: 0.25 }));
    expect(d).toMatchObject({ merke: 'funnet', felle: true });
  });

  it('merker ikke et vanlig, godt trekk', () => {
    expect(dom({ cp: 50 }, 'a', vurdert({ a: 40, b: 20 }), menneskelig({ a: 0.6, b: 0.3 }))?.merke).toBeNull();
  });

  it('gir ingen dom når det spilte trekket ikke er vurdert', () => {
    expect(dom({ cp: 50 }, 'x', vurdert({ a: 40 }), menneskelig({ a: 1 }))).toBeNull();
  });

  it('ber om vurdering av de vanligste trekkene som mangler', () => {
    expect(maVurderes(menneskelig({ a: 0.5, b: 0.3, c: 0.12, d: 0.04 }), ['a'])).toEqual(['b', 'c']);
    expect(maVurderes(menneskelig({ a: 0.9, b: 0.04 }), [])).toEqual(['a']);
  });
});

describe('innen rekkevidde', () => {
  it('viser trekkene mange nok spiller, med om de holder', () => {
    const k = innenRekkevidde(menneskelig({ a: 0.5, b: 0.3, c: 0.12, d: 0.08 }), vurdert({ a: -150, b: 40, c: 50 }), { cp: 60 });
    expect(k.map((m) => [m.uci, m.holder])).toEqual([
      ['a', false],
      ['b', true],
      ['c', true],
    ]);
    // Det beste av dem som holder, ikke det vanligste.
    expect(besteInnenRekkevidde(k)?.uci).toBe('c');
    expect(k[1].vurdering).toEqual({ cp: 40 });
  });

  it('tar alltid med det vanligste trekket, og sier fra når ingen holder', () => {
    const k = innenRekkevidde(menneskelig({ a: 0.08, b: 0.07 }), vurdert({ a: -300 }), { cp: 60 });
    expect(k.map((m) => m.uci)).toEqual(['a']);
    expect(besteInnenRekkevidde(k)).toBeNull();
  });

  it('lar trekk uten vurdering stå uten dom', () => {
    expect(innenRekkevidde(menneskelig({ a: 1 }), vurdert({}), { cp: 0 })[0].holder).toBeNull();
  });
});

describe('sidelinjer', () => {
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  it('spiller et trekk fra brettet og fra UCI', () => {
    const t = spillFraBrettet(START, 'g1', 'f3');
    expect(t).toMatchObject({ san: 'Nf3', uci: 'g1f3', farge: 'white', nummer: 1, fenFor: START });
    expect(spillUci(t!.fenEtter, 'e7e5')).toMatchObject({ san: 'e5', farge: 'black', nummer: 1 });
    expect(spillFraBrettet(START, 'e2', 'e5')).toBeNull();
  });

  it('godtar rokade begge veier og gjør bonden til dronning', () => {
    const rokade = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    expect(spillFraBrettet(rokade, 'e1', 'g1')).toMatchObject({ san: 'O-O', uci: 'e1g1' });
    expect(spillFraBrettet(rokade, 'e1', 'a1')).toMatchObject({ san: 'O-O-O', uci: 'e1c1' });
    expect(spillFraBrettet('8/P5k1/8/8/8/8/6K1/8 w - - 0 1', 'a7', 'a8')).toMatchObject({ uci: 'a7a8q' });
  });
});
