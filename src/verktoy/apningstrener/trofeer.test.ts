import { describe, expect, it } from 'vitest';
import { type Farge, type Svar, type Utfall, DAGSKRAV } from './logikk';
import { BILDEKRAV, bildeFor, bildesvar, bildetittel, fraBilder, funnI } from './trofeer';
import { apningstrofe, bildenavn, figur, fraMilepaeler, fraSvar, gradFor, nesteFigur, nye, stiger } from './trofeer';

const dag = (n: number) => new Date(2026, 9, n, 12).getTime();
let lopenr = 0;
const svar = (apning: string, farge: Farge, tid: number, utfall: Utfall = 'riktig'): Svar => ({
  id: String(lopenr++),
  tid,
  apning,
  farge,
  niva: 1,
  epd: `e${lopenr}`,
  sti: [],
  trekk: 'e4',
  utfall,
});
const trent = (n: number) => Array.from({ length: DAGSKRAV }, () => svar('a', 'hvit', dag(n)));

describe('fraSvar', () => {
  it('gir rekke-trofeer etter den lengste rekken, også etter at den er brutt', () => {
    const alle = [1, 2, 3, 10].flatMap(trent);
    expect(fraSvar(alle, dag(10))).toContain('rekke:3');
    expect(fraSvar(alle, dag(10))).not.toContain('rekke:7');
  });

  it('teller godkjente svar, men ikke feil', () => {
    const godkjente = Array.from({ length: 99 }, () => svar('a', 'hvit', dag(1)));
    const feil = svar('a', 'hvit', dag(1), 'feil');
    expect(fraSvar([...godkjente, feil], dag(1))).not.toContain('svar:100');
    expect(fraSvar([...godkjente, feil, svar('a', 'hvit', dag(1), 'utenfor')], dag(1))).toContain('svar:100');
  });

  it('teller ulike åpninger, og ser når en åpning er trent med begge farger', () => {
    const fem = ['a', 'b', 'c', 'd', 'e'].map((a) => svar(a, 'hvit', dag(1)));
    expect(fraSvar(fem, dag(1))).toContain('apninger:5');
    expect(fraSvar(fem, dag(1))).not.toContain('farger');
    expect(fraSvar([...fem, svar('c', 'sort', dag(1))], dag(1))).toContain('farger');
  });
});

describe('trofeene i en åpning', () => {
  it('gir ett trofé for hvert steg på stigen', () => {
    const ider = fraMilepaeler('italian:game', 'sort', { dybdesteg: 2, trinn: 1, hele: true, ferdig: false });
    expect(ider).toEqual(['apning:sort:d1:italian:game', 'apning:sort:d2:italian:game', 'apning:sort:t1:italian:game']);
    expect(apningstrofe(ider[2])).toEqual({ apning: 'italian:game', farge: 'sort', steg: 't1' });
    expect(apningstrofe('rekke:7')).toBeNull();
  });

  it('setter graden etter hvor høyt steget er', () => {
    expect(['d1', 'd2', 'd5', 't1', 'ferdig'].map(gradFor)).toEqual(['bronse', 'solv', 'solv', 'gull', 'krone']);
  });

  it('samler trofeene til stiger med høyeste grad', () => {
    const trofeer = [
      { id: 'apning:hvit:d1:x', tid: 1 },
      { id: 'apning:hvit:t1:x', tid: 3 },
      { id: 'apning:hvit:d2:x', tid: 2 },
      { id: 'apning:sort:d1:y', tid: 5 },
      { id: 'rekke:3', tid: 9 },
    ];
    expect(stiger(trofeer)).toEqual([
      { apning: 'y', farge: 'sort', steg: 1, grad: 'bronse', sist: 5 },
      { apning: 'x', farge: 'hvit', steg: 3, grad: 'gull', sist: 3 },
    ]);
  });
});

it('deler bare ut trofeer som ikke er vunnet før', () => {
  expect(nye(['rekke:3'], ['rekke:3', 'rekke:7', 'rekke:7'], 42)).toEqual([{ id: 'rekke:7', tid: 42 }]);
});

it('bytter rekke-figur på de riktige dagene', () => {
  expect([0, 1, 2, 3, 7, 14, 30, 100, 400].map((d) => figur(d).brikke)).toEqual([
    'bonde', 'bonde', 'bonde', 'springer', 'loper', 'tarn', 'dronning', 'konge', 'konge',
  ]);
  expect(nesteFigur(5)).toEqual({ brikke: 'loper', om: 2 });
  expect(nesteFigur(100)).toBeNull();
});

it('kjenner igjen funn på åpningsnavnet', () => {
  expect(funnI('Italian Game: Two Knights Defense, Fried Liver Attack')).toEqual(['funn:fried-liver']);
  expect(funnI('Italian Game: Anti-Fried Liver Defense')).toEqual([]);
  expect(funnI('Sicilian Defense: Accelerated Dragon')).toEqual(['funn:dragon']);
  expect(funnI('Englund Gambit Declined')).toEqual([]);
  expect(funnI("King's Pawn Game: Clam Variation, King's Gambit Reversed")).toEqual([]);
  expect(funnI("King's Gambit Accepted")).toEqual(['funn:kings-gambit']);
});

it('lar London-systemet og dronninggambiten dele bilde på tvers av familier', () => {
  expect(bildeFor("Queen's Pawn Game: Accelerated London System")).toBe('london-system');
  expect(bildeFor("Queen's Gambit Declined: Marshall Defense")).toBe('queen-s-gambit');
  expect(bildeFor('Sicilian Defense: Najdorf Variation')).toBe('sicilian-defense');
});

describe('åpningsbilder', () => {
  const navn = (id: string) =>
    ({ a: 'Italian Game', b: 'Italian Game: Evans Gambit', l: "Queen's Pawn Game: London System", p: 'Pirc Defense' })[id];
  const mange = (apning: string, antall: number, farge: Farge = 'hvit', utfall: Utfall = 'riktig') =>
    Array.from({ length: antall }, () => svar(apning, farge, dag(1), utfall));

  it('teller godkjente svar på tvers av farge og av åpningene som deler bildet', () => {
    const alle = [...mange('a', 6), ...mange('b', 5, 'sort'), ...mange('a', 3, 'hvit', 'feil'), ...mange('ukjent', 9)];
    expect([...bildesvar(alle, navn)]).toEqual([['italian-game', 11]]);
  });

  it('gir bildet når kravet er nådd, og bare for bilder som finnes', () => {
    const finnes = new Set(['italian-game', 'london-system']);
    const alle = [...mange('a', BILDEKRAV - 1), ...mange('l', BILDEKRAV), ...mange('p', BILDEKRAV)];
    expect(fraBilder(alle, navn, finnes)).toEqual(['bilde:london-system']);
    expect(fraBilder([...alle, ...mange('b', 1)], navn, finnes).sort()).toEqual(['bilde:italian-game', 'bilde:london-system']);
  });

  it('gir bildet navn etter det åpningene har felles', () => {
    expect(bildetittel('Indian Defense: Accelerated London System')).toBe('London System');
    expect(bildetittel("Queen's Gambit Accepted")).toBe("Queen's Gambit");
    expect(bildetittel('Sicilian Defense: Najdorf Variation')).toBe('Sicilian Defense');
  });
});

it('lager bildenavn av åpningsfamilien', () => {
  expect(bildenavn("King's Indian Defense: Sämisch Variation")).toBe('king-s-indian-defense');
  expect(bildenavn('Grünfeld Defense')).toBe('grunfeld-defense');
});
