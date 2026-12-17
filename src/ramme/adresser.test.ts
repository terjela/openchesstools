import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fargeFraAdresse, fargeIAdresse, nyAdresse, ren } from './adresser';
import { verktoy } from './verktoy';

const fil = (navn: string) => readFileSync(new URL(`../../public/${navn}`, import.meta.url), 'utf8');

describe('de gamle norske adressene', () => {
  it('sendes til de engelske', () => {
    expect(nyAdresse('/innstillinger')).toBe('/settings');
    expect(nyAdresse('/personvern')).toBe('/privacy');
    expect(nyAdresse('/apningstrener')).toBe('/opening-trainer');
    expect(nyAdresse('/apningstrener/')).toBe('/opening-trainer');
    expect(nyAdresse('/apningstrener/trofeer')).toBe('/opening-trainer/trophies');
    expect(nyAdresse('/apningstrener/italian-game/hvit')).toBe('/opening-trainer/italian-game/white');
    expect(nyAdresse('/apningstrener/italian-game/sort')).toBe('/opening-trainer/italian-game/black');
    expect(nyAdresse('/partianalyse')).toBe('/game-analysis');
    expect(nyAdresse('/vaktpost')).toBe('/blunder-check');
  });

  it('lar andre adresser være', () => {
    expect(nyAdresse('/')).toBeNull();
    expect(nyAdresse('/opening-trainer')).toBeNull();
    expect(nyAdresse('/finnes-ikke')).toBeNull();
  });

  it('har en regel i public/_redirects for hvert verktøy', () => {
    const regler = fil('_redirects');
    for (const v of verktoy) expect(regler).toMatch(new RegExp(`^/${v.id}\\s+/${v.sti}\\s+301$`, 'm'));
  });
});

describe('adressene', () => {
  it('har fargen på engelsk, og godtar den gamle', () => {
    expect(fargeIAdresse('hvit')).toBe('white');
    expect(fargeIAdresse('sort')).toBe('black');
    expect(fargeFraAdresse('black')).toBe('sort');
    expect(fargeFraAdresse('sort')).toBe('sort');
    expect(fargeFraAdresse('white')).toBe('hvit');
  });

  it('er uten skråstrek til slutt i canonical-lenken', () => {
    expect(ren('/')).toBe('/');
    expect(ren('/opening-trainer/')).toBe('/opening-trainer');
    expect(ren('/opening-trainer')).toBe('/opening-trainer');
  });

  it('står i sitemap.xml for hvert verktøy', () => {
    const kart = fil('sitemap.xml');
    for (const v of verktoy) expect(kart).toContain(`<loc>https://openchesstools.com/${v.sti}</loc>`);
  });
});
