import { describe, expect, it } from 'vitest';
import { type Farge, type Svar, type Utfall, DAGSKRAV } from './logikk';
import { BILDEKRAV, bildeFor, bildestillinger, bildetittel, fraBilder, funnI } from './trofeer';
import { apningstrofe, bildenavn, figur, fraMilepaeler, fellesPaHylla, fraSvar, gradFor, nesteFigur, nye, stiger } from './trofeer';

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
    const m = { dybdesteg: 2, trinn: 1, hele: true, ferdig: false, kartlagt: true, dekning: 0.5, mestring: 0.5 };
    const ider = fraMilepaeler('italian:game', 'sort', m);
    expect(ider).toEqual([
      'apning:sort:k:italian:game',
      'apning:sort:d1:italian:game',
      'apning:sort:d2:italian:game',
      'apning:sort:t1:italian:game',
    ]);
    expect(apningstrofe(ider[3])).toEqual({ apning: 'italian:game', farge: 'sort', steg: 't1' });
    // Kartlagt kan komme alene, før noe sitter.
    expect(fraMilepaeler('x', 'hvit', { ...m, dybdesteg: 0, trinn: 0, hele: false })).toEqual(['apning:hvit:k:x']);
    expect(fraMilepaeler('x', 'hvit', { ...m, dybdesteg: 0, trinn: 0, kartlagt: false })).toEqual([]);
    expect(apningstrofe('rekke:7')).toBeNull();
  });

  it('setter graden etter hvor høyt steget er', () => {
    expect(['k', 'd1', 'd2', 'd5', 't1', 'ferdig'].map(gradFor)).toEqual(['bronse', 'bronse', 'solv', 'solv', 'gull', 'krone']);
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
  // Stillinger som sitter: klart dag 1 og igjen dagen etter, da repetisjonen har forfalt.
  const sitter = (apning: string, antall: number, farge: Farge = 'hvit') =>
    Array.from({ length: antall }, () => {
      const forste = svar(apning, farge, dag(1));
      return [forste, { ...svar(apning, farge, dag(2)), epd: forste.epd }];
    }).flat();
  const bareIdag = (apning: string, antall: number) =>
    Array.from({ length: antall }, () => {
      const forste = svar(apning, 'hvit', dag(1));
      return [forste, { ...svar(apning, 'hvit', dag(1) + 60000), epd: forste.epd }];
    }).flat();

  it('teller stillinger som sitter, på tvers av farge og av åpningene som deler bildet', () => {
    const feilIGar = (apning: string) => {
      const forste = svar(apning, 'hvit', dag(1), 'feil');
      return [forste, { ...svar(apning, 'hvit', dag(2)), epd: forste.epd }];
    };
    const alle = [...sitter('a', 4), ...sitter('b', 3, 'sort'), ...bareIdag('a', 5), ...feilIGar('a'), ...sitter('ukjent', 9)];
    expect([...bildestillinger(alle, navn)]).toEqual([['italian-game', 7]]);
  });

  it('teller ikke svar på samme stilling i samme økt', () => {
    expect(bildestillinger(bareIdag('a', BILDEKRAV * 3), navn).size).toBe(0);
  });

  it('gir bildet når kravet er nådd, og bare for bilder som finnes', () => {
    const finnes = new Set(['italian-game', 'london-system']);
    const alle = [...sitter('a', BILDEKRAV - 1), ...sitter('l', BILDEKRAV), ...sitter('p', BILDEKRAV)];
    expect(fraBilder(alle, navn, finnes)).toEqual(['bilde:london-system']);
    expect(fraBilder([...alle, ...sitter('b', 1)], navn, finnes).sort()).toEqual(['bilde:italian-game', 'bilde:london-system']);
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

it('teller ulike tabber som er straffet, ikke samme tabbe flere ganger', () => {
  const straff = (e: string): Svar => ({ ...svar('a', 'hvit', dag(1)), epd: e, straff: true });
  const samme = Array.from({ length: 12 }, () => straff('samme'));
  expect(fraSvar(samme, dag(1))).not.toContain('straff:3');
  const tre = Array.from({ length: 3 }, (_, i) => straff(`tabbe${i}`));
  expect(fraSvar(tre, dag(1))).toContain('straff:3');
  expect(fraSvar(tre, dag(1))).not.toContain('straff:10');
  const ulike = Array.from({ length: 10 }, (_, i) => straff(`tabbe${i}`));
  expect(fraSvar(ulike, dag(1))).toContain('straff:10');
});

it('viser et utgått trofé på hylla bare hos den som vant det, foran det som tok over', () => {
  const uten = fellesPaHylla(() => false);
  expect(uten).not.toContain('straff:1');
  const med = fellesPaHylla((id) => id === 'straff:1');
  expect(med.indexOf('straff:1')).toBe(med.indexOf('straff:3') - 1);
  expect(med.length).toBe(uten.length + 1);
});
