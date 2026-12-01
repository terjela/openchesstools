import { describe, expect, it } from 'vitest';
import { fraProfiler } from './lagring';

describe('fremdriften fra da det fantes profiler', () => {
  const meg = { id: 'standard', navn: 'Meg' };
  const ola = { id: 'ola', navn: 'Ola', konto: 'user_ola' };
  const kari = { id: 'kari', navn: 'Kari' };

  it('beholder profilen som var koblet til en konto, også når en annen var i bruk', () => {
    expect(fraProfiler([meg, ola, kari], 'kari')).toEqual({ id: 'ola', konto: 'user_ola' });
  });

  it('beholder profilen som var i bruk når ingen var koblet til en konto', () => {
    expect(fraProfiler([meg, kari], 'kari')).toEqual({ id: 'kari' });
  });

  it('foretrekker den koblede profilen som var i bruk når flere var koblet', () => {
    const per = { id: 'per', navn: 'Per', konto: 'user_per' };
    expect(fraProfiler([ola, per], 'per')).toEqual({ id: 'per', konto: 'user_per' });
  });

  it('bruker standard uten profiler fra før, og tåler rot', () => {
    expect(fraProfiler(null, null)).toEqual({ id: 'standard' });
    expect(fraProfiler([{ navn: 'uten id' }, 'tull'], 'x')).toEqual({ id: 'standard' });
    expect(fraProfiler([meg], 'finnes ikke')).toEqual({ id: 'standard' });
  });
});
