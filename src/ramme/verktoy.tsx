import { lazy, type ComponentType } from 'react';
import { tekst } from '../tekst';

export type Verktoy = {
  id: string;
  navn: string;
  beskrivelse: string;
  /** Verktøyet eier alle adresser under /<id>. */
  Komponent: ComponentType;
  /** Verktøyets egne lagrede data, til sikkerhetskopi i rammen. */
  eksporter: () => Promise<unknown>;
  importer: (data: unknown) => Promise<void>;
};

/** Alle verktøy i verktøykassen. Et nytt verktøy legges til her og trenger ingen andre endringer i rammen. */
export const verktoy: Verktoy[] = [
  {
    id: 'apningstrener',
    navn: tekst.apningstrener.navn,
    beskrivelse: tekst.apningstrener.beskrivelse,
    Komponent: lazy(() => import('../verktoy/apningstrener/Apningstrener')),
    eksporter: async () => (await import('../verktoy/apningstrener/lager')).eksporter(),
    importer: async (data) => (await import('../verktoy/apningstrener/lager')).importer(data),
  },
];
