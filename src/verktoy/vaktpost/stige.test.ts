import { describe, expect, it } from 'vitest';
import type { Tempo } from './lager';
import type { Kritisk } from './logikk';
import { KRAV, MAKS_ELO, MIN_ELO, STIGE_STEG, type Stigeparti, endring, stigen } from './stige';

/** Et parti på stigen med `stoppet` av `kritiske` kritiske stillinger og noen falske alarmer. */
const parti = (elo: number, tempo: Tempo, stoppet: number, kritiske = 3, falske = 0): Stigeparti => ({
  elo,
  tempo,
  stige: true,
  falske,
  kritiske: Array.from({ length: kritiske }, (_, i): Kritisk => ({ art: 'trussel', utfall: i < stoppet ? 'treff' : 'bom' })),
});
const gode = (elo: number, tempo: Tempo, antall = 3) => Array.from({ length: antall }, () => parti(elo, tempo, 3));
const darlige = (elo: number, tempo: Tempo, antall = 3) => Array.from({ length: antall }, () => parti(elo, tempo, 0));

describe('stigen', () => {
  it('begynner på bronse i rolig tempo på ratingen brukeren valgte', () => {
    const s = stigen([], 1200);
    expect(s).toMatchObject({ elo: 1200, grad: 'bronse', tempo: 'rolig', avgjort: false, begynt: false });
  });

  it('begynner på ratingen til det første partiet på stigen', () => {
    expect(stigen([parti(1000, 'rolig', 1)], 1200).elo).toBe(1000);
  });

  it('avgjør ingenting før det er nok partier og kritiske stillinger', () => {
    // To gode partier er for få, og tre partier med to kritiske stillinger hver gir for få stillinger.
    expect(stigen(gode(1200, 'rolig', 2), 1200).grad).toBe('bronse');
    expect(stigen([1, 2, 3].map(() => parti(1200, 'rolig', 2, 2)), 1200).grad).toBe('bronse');
  });

  it('går en grad opp og over i neste tempo når kravet er nådd', () => {
    const s = stigen(gode(1200, 'rolig'), 1200);
    expect(s).toMatchObject({ elo: 1200, grad: 'solv', tempo: 'vanlig', beste: { 1200: 'bronse' } });
    expect(s.vindu.partier).toBe(0);
  });

  it('flytter ratingen opp etter kronen', () => {
    const s = stigen([...gode(1200, 'rolig'), ...gode(1200, 'vanlig'), ...gode(1200, 'raskt'), ...gode(1200, 'raskt')], 1200);
    expect(s).toMatchObject({ elo: 1200 + STIGE_STEG, grad: 'bronse', tempo: 'rolig', beste: { 1200: 'krone' } });
  });

  it('teller presisjonen: mange falske alarmer holder graden igjen', () => {
    const s = stigen([1, 2, 3].map(() => parti(1200, 'rolig', 3, 3, 3)), 1200);
    expect(s.grad).toBe('bronse');
  });

  it('går en grad ned når årvåkenheten er lav', () => {
    const s = stigen([...gode(1200, 'rolig'), ...darlige(1200, 'vanlig')], 1200);
    expect(s).toMatchObject({ elo: 1200, grad: 'bronse', beste: { 1200: 'bronse' } });
  });

  it('flytter ratingen ned fra bronse, men aldri under bunnen', () => {
    expect(stigen(darlige(1200, 'rolig'), 1200).elo).toBe(1200 - STIGE_STEG);
    expect(stigen(darlige(MIN_ELO, 'rolig'), MIN_ELO).elo).toBe(MIN_ELO);
  });

  it('står stille på toppen med kronen', () => {
    const tempoer: Tempo[] = ['rolig', 'vanlig', 'raskt', 'raskt'];
    const s = stigen(tempoer.flatMap((t) => gode(MAKS_ELO, t)), MAKS_ELO);
    expect(s).toMatchObject({ elo: MAKS_ELO, grad: 'krone', beste: { [MAKS_ELO]: 'krone' } });
  });

  it('ser på de siste partiene, så et dårlig parti tidlig kan tas igjen', () => {
    const tre = [parti(1200, 'rolig', 0), parti(1200, 'rolig', 1), parti(1200, 'rolig', 3)];
    // Etter tre partier er årvåkenheten 4 av 9: under kravet, men ikke lav nok til å gå ned.
    expect(stigen(tre, 1200)).toMatchObject({ grad: 'bronse', avgjort: true });
    // Det fjerde partiet gjør de tre siste gode nok.
    expect(stigen([...tre, parti(1200, 'rolig', 3)], 1200).grad).toBe('solv');
  });

  it('hopper over partier fra et annet trinn og partier utenfor stigen', () => {
    const s = stigen([...gode(1200, 'vanlig'), ...gode(1200, 'rolig').map((p) => ({ ...p, stige: false }))], 1200);
    expect(s.grad).toBe('bronse');
    expect(s.vindu.partier).toBe(0);
  });

  it('kronen krever mer enn de andre gradene', () => {
    expect(KRAV.krone.arvakenhet).toBeGreaterThan(KRAV.gull.arvakenhet);
  });
});

describe('endringen etter et parti', () => {
  it('er en ny grad, et trinn ned eller ingenting', () => {
    const for_ = stigen(gode(1200, 'rolig', 2), 1200);
    expect(endring(for_, stigen(gode(1200, 'rolig', 3), 1200))).toEqual({ slag: 'opp', grad: 'bronse', elo: 1200 });
    expect(endring(for_, stigen(darlige(1200, 'rolig', 3), 1200))).toEqual({ slag: 'ned' });
    expect(endring(for_, for_)).toBeNull();
  });
});
