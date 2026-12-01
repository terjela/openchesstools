import { describe, expect, it } from 'vitest';
import { profilForKonto, type Profil } from './profiler';

const meg: Profil = { id: 'meg', navn: 'Meg' };
const ola: Profil = { id: 'ola', navn: 'Ola', konto: 'user_ola' };

describe('kobling av konto til profil', () => {
  it('gjør ingenting når en profil alt er koblet til kontoen', () => {
    expect(profilForKonto([meg, ola], 'meg', 'user_ola')).toEqual({ type: 'koblet', id: 'ola' });
    expect(profilForKonto([meg, ola], undefined, 'user_ola')).toEqual({ type: 'koblet', id: 'ola' });
  });

  it('kobler profilen brukeren logget inn fra', () => {
    expect(profilForKonto([meg, ola], 'meg', 'user_kari')).toEqual({ type: 'koble', id: 'meg' });
  });

  it('gir kontoen en ny profil når profilen det ble logget inn fra hører til en annen konto', () => {
    expect(profilForKonto([meg, ola], 'ola', 'user_kari')).toEqual({ type: 'ny' });
  });

  it('kobler ikke kontoen til en tilfeldig profil når ingen logget inn herfra', () => {
    expect(profilForKonto([meg, ola], undefined, 'user_kari')).toEqual({ type: 'logg ut' });
    expect(profilForKonto([meg, ola], 'slettet', 'user_kari')).toEqual({ type: 'logg ut' });
  });
});
