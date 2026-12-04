import { describe, expect, it } from 'vitest';
import type { Kritisk } from './logikk';
import { GRADER, type Grad, KRAV, MAKS_ELO, MIN_ELO, STIGE_STEG, type Stigeparti, endring, stigen } from './stige';

/**
 * Et parti spilt manuelt på stigen med `stoppet` av `kritiske` bukker, noen falske alarmer, og `tid`
 * millisekunder til hvert stopp.
 */
const parti = (elo: number, grad: Grad, stoppet: number, kritiske = 3, falske = 0, tid = 3000): Stigeparti => ({
  elo,
  grad,
  tempo: 'manuelt',
  stige: true,
  falske,
  kritiske: Array.from({ length: kritiske }, (_, i): Kritisk => (i < stoppet ? { utfall: 'treff', tid } : { utfall: 'bom' })),
});
const gode = (elo: number, grad: Grad, antall = 3) => Array.from({ length: antall }, () => parti(elo, grad, 3));
const darlige = (elo: number, grad: Grad, antall = 3) => Array.from({ length: antall }, () => parti(elo, grad, 0));

describe('stigen', () => {
  it('begynner på bronse på ratingen brukeren valgte', () => {
    const s = stigen([], 1200);
    expect(s).toMatchObject({ elo: 1200, grad: 'bronse', avgjort: false, begynt: false });
  });

  it('begynner på ratingen til det første partiet på stigen', () => {
    expect(stigen([parti(1000, 'bronse', 1)], 1200).elo).toBe(1000);
  });

  it('avgjør ingenting før det er nok partier og bukker', () => {
    // To gode partier er for få, og tre partier med to bukker hver gir for få bukker.
    expect(stigen(gode(1200, 'bronse', 2), 1200).grad).toBe('bronse');
    expect(stigen([1, 2, 3].map(() => parti(1200, 'bronse', 2, 2)), 1200).grad).toBe('bronse');
  });

  it('går en grad opp når kravet er nådd', () => {
    const s = stigen(gode(1200, 'bronse'), 1200);
    expect(s).toMatchObject({ elo: 1200, grad: 'solv', beste: { 1200: 'bronse' } });
    expect(s.vindu.partier).toBe(0);
  });

  it('flytter ratingen opp etter kronen', () => {
    const s = stigen(GRADER.flatMap((g) => gode(1200, g)), 1200);
    expect(s).toMatchObject({ elo: 1200 + STIGE_STEG, grad: 'bronse', beste: { 1200: 'krone' } });
  });

  it('teller presisjonen: mange falske alarmer holder graden igjen', () => {
    const s = stigen([1, 2, 3].map(() => parti(1200, 'bronse', 3, 3, 3)), 1200);
    expect(s.grad).toBe('bronse');
  });

  it('krever tid til stopp fra sølv, men ikke på bronse', () => {
    const trege = (grad: Grad) => [1, 2, 3].map(() => parti(1200, grad, 3, 3, 0, 12000));
    expect(stigen(trege('bronse'), 1200).grad).toBe('solv');
    const s = stigen([...gode(1200, 'bronse'), ...trege('solv')], 1200);
    expect(s).toMatchObject({ grad: 'solv', avgjort: true });
    expect(s.vindu.tid).toBe(12000);
    // Under 10 sekunder holder for sølv, men ikke for gull.
    const middels = (grad: Grad) => [1, 2, 3].map(() => parti(1200, grad, 3, 3, 0, 7000));
    expect(stigen([...gode(1200, 'bronse'), ...middels('solv'), ...middels('gull')], 1200).grad).toBe('gull');
  });

  it('går en grad ned når årvåkenheten er lav', () => {
    const s = stigen([...gode(1200, 'bronse'), ...darlige(1200, 'solv')], 1200);
    expect(s).toMatchObject({ elo: 1200, grad: 'bronse', beste: { 1200: 'bronse' } });
  });

  it('flytter ratingen ned fra bronse, men aldri under bunnen', () => {
    expect(stigen(darlige(1200, 'bronse'), 1200).elo).toBe(1200 - STIGE_STEG);
    expect(stigen(darlige(MIN_ELO, 'bronse'), MIN_ELO).elo).toBe(MIN_ELO);
  });

  it('står stille på toppen med kronen', () => {
    const s = stigen(GRADER.flatMap((g) => gode(MAKS_ELO, g)), MAKS_ELO);
    expect(s).toMatchObject({ elo: MAKS_ELO, grad: 'krone', beste: { [MAKS_ELO]: 'krone' } });
  });

  it('ser på de siste partiene, så et dårlig parti tidlig kan tas igjen', () => {
    const tre = [parti(1200, 'bronse', 0), parti(1200, 'bronse', 1), parti(1200, 'bronse', 3)];
    // Etter tre partier er årvåkenheten 4 av 9: under kravet, men ikke lav nok til å gå ned.
    expect(stigen(tre, 1200)).toMatchObject({ grad: 'bronse', avgjort: true });
    // Det fjerde partiet gjør de tre siste gode nok.
    expect(stigen([...tre, parti(1200, 'bronse', 3)], 1200).grad).toBe('solv');
  });

  it('hopper over partier fra et annet trinn, utenfor stigen eller fra før stigen gikk manuelt', () => {
    const s = stigen(
      [
        ...gode(1200, 'solv'),
        ...gode(1200, 'bronse').map((p) => ({ ...p, stige: false })),
        ...gode(1200, 'bronse').map((p) => ({ ...p, tempo: 'rolig' as const, grad: undefined })),
      ],
      1200,
    );
    expect(s.grad).toBe('bronse');
    expect(s.vindu.partier).toBe(0);
  });

  it('kronen krever mer enn de andre gradene', () => {
    expect(KRAV.krone.arvakenhet).toBeGreaterThan(KRAV.gull.arvakenhet);
  });
});

describe('endringen etter et parti', () => {
  it('er en ny grad, et trinn ned eller ingenting', () => {
    const for_ = stigen(gode(1200, 'bronse', 2), 1200);
    expect(endring(for_, stigen(gode(1200, 'bronse', 3), 1200))).toEqual({ slag: 'opp', grad: 'bronse', elo: 1200 });
    expect(endring(for_, stigen(darlige(1200, 'bronse', 3), 1200))).toEqual({ slag: 'ned' });
    expect(endring(for_, for_)).toBeNull();
  });
});
