import { describe, expect, it } from 'vitest';
import { norskApningsnavn } from './apningsnavn-nb';
import { en } from './en';
import { nb } from './nb';
import { nettleserSprak } from '../tekst';

describe('norske åpningsnavn', () => {
  it('bruker etablerte norske navn på familier og varianter', () => {
    expect(norskApningsnavn('Ruy Lopez: Morphy Defense, Marshall Attack')).toBe('Spansk åpning: Morphy-forsvaret, Marshall-angrepet');
    expect(norskApningsnavn("Queen's Gambit Declined: Orthodox Defense")).toBe('Avslått dronninggambit: Ortodoks forsvar');
    expect(norskApningsnavn('Danish Gambit')).toBe('Nordisk gambit');
  });

  it('gir varianter etter personer bindestrek og bestemt form', () => {
    expect(norskApningsnavn('Sicilian Defense: Polugaevsky Variation')).toBe('Siciliansk forsvar: Polugaevsky-varianten');
    expect(norskApningsnavn('Philidor Defense: Bird Gambit')).toBe('Philidors forsvar: Bird-gambiten');
  });

  it('skriver trekk i navnet med norske brikkebokstaver', () => {
    expect(norskApningsnavn('London System, with Bd3')).toBe('London-systemet, med Ld3');
  });

  it('lar navn uten etablert norsk navn stå på engelsk', () => {
    expect(norskApningsnavn('Hippopotamus Defense')).toBe('Hippopotamus Defense');
    expect(norskApningsnavn('Italian Game: Two Knights Defense, Fried Liver Attack')).toBe(
      'Italiensk åpning: Tospringerspill, Fried Liver Attack',
    );
    expect(norskApningsnavn('Sicilian Defense: Closed Variation')).toBe('Siciliansk forsvar: Lukket variant');
    expect(norskApningsnavn('Philidor Defense: Lion Variation')).toBe('Philidors forsvar: Lion Variation');
  });

  it('oversetter også deler av et navn', () => {
    expect(norskApningsnavn('Najdorf Variation, English Attack')).toBe('Najdorf-varianten, Engelsk angrep');
  });
});

describe('språkene', () => {
  it('viser trekk med brikkebokstavene på språket', () => {
    expect(nb.apningstrener.san('Nf3')).toBe('Sf3');
    expect(en.apningstrener.san('Nf3')).toBe('Nf3');
  });

  it('skriver rokade med null på norsk', () => {
    expect(nb.apningstrener.san('O-O')).toBe('0-0');
    expect(nb.apningstrener.san('O-O-O+')).toBe('0-0-0+');
    expect(en.apningstrener.san('O-O')).toBe('O-O');
  });

  it('bøyer bonde etter antallet', () => {
    expect(nb.apningstrener.tvilsomt('Sf3', 0.2, 50, null)).toContain('taper 0,5 bonde');
    expect(nb.apningstrener.tvilsomt('Sf3', 0.2, 100, null)).toContain('taper 1 bonde');
    expect(nb.apningstrener.tabbe('Sf3', 250)).toContain('taper 2,5 bønder');
  });

  it('velger språket etter nettleseren', () => {
    expect(nettleserSprak(['nb-NO', 'en'])).toBe('nb');
    expect(nettleserSprak(['nn'])).toBe('nb');
    expect(nettleserSprak(['de-DE', 'no'])).toBe('nb');
    expect(nettleserSprak(['en-GB', 'nb'])).toBe('en');
    expect(nettleserSprak(['de-DE', 'fr'])).toBe('en');
    expect(nettleserSprak([])).toBe('en');
  });

  it('har engelske navn uendret på engelsk', () => {
    expect(en.apningstrener.apningsnavn('Ruy Lopez: Berlin Defense')).toBe('Ruy Lopez: Berlin Defense');
  });
});
