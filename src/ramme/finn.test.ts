import { describe, expect, it } from 'vitest';
import { finnVerktoy } from './finn';
import { planlagte, verktoy } from './verktoy';

const alle = [
  { navn: 'Partianalyse', beskrivelse: 'Gå gjennom et parti.', rute: 'a1' },
  { navn: 'Vaktposten', beskrivelse: 'Følg et parti.', rute: 'a2' },
  { navn: 'Åpningstrener', beskrivelse: 'Øv på åpninger.', rute: 'a3' },
];
const navn = (tekst: string) => finnVerktoy(alle, tekst).map((v) => v.navn);

describe('søket etter verktøy', () => {
  it('går rett til verktøyet på ruta', () => {
    expect(navn('a3')).toEqual(['Åpningstrener']);
    expect(navn(' A1 ')).toEqual(['Partianalyse']);
  });

  it('finner navn før beskrivelser', () => {
    expect(navn('parti')).toEqual(['Partianalyse', 'Vaktposten']);
    expect(navn('post')).toEqual(['Vaktposten']);
  });

  it('viser alle uten tekst, og ingen når ingenting passer', () => {
    expect(navn('')).toHaveLength(3);
    expect(navn('h8')).toEqual([]);
  });
});

describe('rutene', () => {
  const rader = { for: '3', under: '2', etter: '1' };

  it('er forskjellige, og står på raden til gruppen', () => {
    const med = [...verktoy, ...planlagte];
    expect(new Set(med.map((v) => v.rute)).size).toBe(med.length);
    for (const v of med) expect(v.rute).toMatch(new RegExp(`^[a-h]${rader[v.fase]}$`));
  });
});
