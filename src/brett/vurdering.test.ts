import { describe, expect, it } from 'vitest';
import { fraHvit, hvitsAndel } from './vurdering';

describe('fraHvit', () => {
  it('beholder vurderingen når hvit er i trekket', () => {
    expect(fraHvit({ cp: 35 }, true)).toEqual({ cp: 35 });
  });

  it('snur vurderingen når sort er i trekket', () => {
    expect(fraHvit({ cp: 35 }, false)).toEqual({ cp: -35 });
    expect(fraHvit({ cp: 10000, matt: 3 }, false)).toEqual({ cp: -10000, matt: -3 });
  });

  it('gir 0, ikke −0, i lik stilling og når stillingen er matt', () => {
    expect(Object.is(fraHvit({ cp: 0 }, false).cp, 0)).toBe(true);
    expect(Object.is(fraHvit({ cp: -10000, matt: 0 }, false).matt, 0)).toBe(true);
  });
});

describe('hvitsAndel', () => {
  it('er halvparten i lik stilling', () => {
    expect(hvitsAndel({ cp: 0 })).toBe(0.5);
  });

  it('vokser med hvits fordel, og er symmetrisk', () => {
    expect(hvitsAndel({ cp: 100 })).toBeGreaterThan(0.55);
    expect(hvitsAndel({ cp: 100 })).toBeLessThan(0.65);
    expect(hvitsAndel({ cp: -100 })).toBeCloseTo(1 - hvitsAndel({ cp: 100 }));
  });

  it('fyller ikke hele stolpen før det er matt', () => {
    expect(hvitsAndel({ cp: 5000 })).toBeLessThan(0.99);
    expect(hvitsAndel({ cp: 10000, matt: 2 })).toBe(1);
    expect(hvitsAndel({ cp: -10000, matt: 0 })).toBe(0);
  });
});
