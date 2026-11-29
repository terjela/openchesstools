import { describe, expect, it } from 'vitest';
import { lagApning } from './logikk';
import { hentStillingslager, kodLager, lesLager, nokkel } from './stillingslager';

const ETTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -';
const ROKADE = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq -';
const FORVANDLING = '8/P7/8/8/8/8/8/k6K w - -';

const stillinger = {
  [ETTER_E4]: ['e5', 1, 2, 3, 4, 5, 3, 7, 'c5', 0, 1, 0, 0, 1, 0, 2],
  [ROKADE]: ['O-O', 0, 0, 0, 0, 0, 0, 300, 'O-O-O', 0, 0, 0, 0, 0, 0, 1],
  [FORVANDLING]: ['a8=Q', 200_000, 0, 0, 0, 200_000, 0, 0, 'a8=N', 0, 0, 0, 0, 0, 0, 3],
};

describe('stillingslageret', () => {
  const lager = lesLager(kodLager(stillinger), { [ETTER_E4]: { tekst: 'Kongebonde', url: 'u' } });

  it('pakker ut en stilling med tallene per trekk', () => {
    expect(lager.antall).toBe(3);
    expect(lager.stilling(ETTER_E4)).toEqual({
      t: [1, 3, 3, 4],
      k: 9,
      m: [
        { s: 'e5', n: [1, 2, 3, 4], r: [5, 3, 2], k: 7 },
        { s: 'c5', n: [0, 1, 0, 0], r: [1, 0, 0], k: 2 },
      ],
    });
  });

  it('husker rokade, forvandling og store tall', () => {
    expect(lager.stilling(ROKADE)?.m.map((m) => [m.s, m.k])).toEqual([
      ['O-O', 300],
      ['O-O-O', 1],
    ]);
    expect(lager.stilling(FORVANDLING)?.m.map((m) => [m.s, m.n[0], m.k])).toEqual([
      ['a8=Q', 200_000, 0],
      ['a8=N', 0, 3],
    ]);
  });

  it('pakker ut bare når stillingen slås opp, og bare én gang', () => {
    expect(lager.stilling(ETTER_E4)).toBe(lager.stilling(ETTER_E4));
    expect(lager.stilling('8/8/8/8/8/8/8/k6K w - -')).toBeUndefined();
  });

  it('gir åpningene stillingene og tekstene', () => {
    const a = lagApning({ id: 'a', eco: 'C20', navn: 'Test', start: ['e4'], startEpd: ETTER_E4, partier: 10 }, lager);
    expect(a.stilling(ETTER_E4)?.m[0].s).toBe('e5');
    expect(a.tekst(ETTER_E4)?.tekst).toBe('Kongebonde');
  });

  it('slår sammen samme trekk skrevet på to måter', () => {
    // Springeren på c3 er bundet, så Nge2 og Ne2 er samme trekk.
    const bundet = 'r1bqk2r/pp3ppp/1nn1p3/4P2Q/1b6/1BN5/PP3PPP/R1B1K1NR w KQkq -';
    const l = lesLager(kodLager({ [bundet]: ['Nge2', 1, 0, 0, 0, 1, 0, 4, 'h3', 3, 0, 0, 0, 0, 0, 0, 'Ne2', 4, 0, 0, 0, 0, 1, 2] }), {});
    expect(l.stilling(bundet)?.m).toEqual([
      { s: 'Ne2', n: [5, 0, 0, 0], r: [1, 1, 3], k: 6 },
      { s: 'h3', n: [3, 0, 0, 0], r: [0, 0, 3], k: 0 },
    ]);
  });

  it('nekter trekk som ikke kan lagres', () => {
    expect(() => kodLager({ [ETTER_E4]: ['e4', 1, 0, 0, 0, 0, 0, 0] })).toThrow();
  });

  it('gir forskjellige nøkler for nesten like stillinger', () => {
    expect(nokkel(ETTER_E4)).not.toEqual(nokkel(ETTER_E4.replace(' b ', ' w ')));
  });

  it('henter filen både komprimert og ukomprimert', async () => {
    const fil = kodLager(stillinger);
    const gzip = new Uint8Array(
      await new Response(new Blob([fil]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(),
    );
    for (const innhold of [gzip, fil]) {
      const opprinnelig = globalThis.fetch;
      globalThis.fetch = async () => new Response(innhold);
      try {
        const hentet = await hentStillingslager('x', {});
        expect(hentet.stilling(ROKADE)?.m[0].s).toBe('O-O');
      } finally {
        globalThis.fetch = opprinnelig;
      }
    }
  });
});
