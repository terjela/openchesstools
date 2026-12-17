import { lazy, type ComponentType } from 'react';
import { tekst } from '../tekst';

export type Verktoy = {
  /** Fast nøkkel for verktøyet i sikkerhetskopier og kontodata. Endres aldri. */
  id: string;
  /** Adressen verktøyet har på nettstedet, på engelsk: /<sti> (docs/adr/0017-engelske-adresser.md). */
  sti: string;
  navn: string;
  beskrivelse: string;
  /**
   * Verktøyet eier alle adresser under /<sti>. Det bygges på nytt når fremdriften i nettleseren byttes ut,
   * for eksempel ved innlogging og utlogging.
   */
  Komponent: ComponentType;
  /** Verktøyets egne valg, vist på innstillingssiden. */
  Innstillinger?: ComponentType;
  /** Verktøyets egne lagrede data, til sikkerhetskopi i rammen. */
  eksporter: () => Promise<unknown>;
  importer: (data: unknown) => Promise<void>;
  /** Sletter alt verktøyet har lagret i denne nettleseren. */
  slett: () => Promise<void>;
  /**
   * Sender det som venter på å komme frem til kontoen, for eksempel før utlogging.
   * Gir true når alt har kommet frem (docs/adr/0010-frivillig-konto-med-clerk.md).
   */
  send: () => Promise<boolean>;
};

/** Alle verktøy i verktøykassen. Et nytt verktøy legges til her og trenger ingen andre endringer i rammen. */
export const verktoy: Verktoy[] = [
  {
    id: 'apningstrener',
    sti: 'opening-trainer',
    // Getterne leser teksten på nytt hver gang, så navnet følger språket.
    get navn() {
      return tekst.apningstrener.navn;
    },
    get beskrivelse() {
      return tekst.apningstrener.beskrivelse;
    },
    Komponent: lazy(() => import('../verktoy/apningstrener/Apningstrener')),
    Innstillinger: lazy(() => import('../verktoy/apningstrener/Innstillinger')),
    eksporter: async () => (await import('../verktoy/apningstrener/lager')).eksporter(),
    importer: async (data) => (await import('../verktoy/apningstrener/lager')).importer(data),
    slett: async () => (await import('../verktoy/apningstrener/lager')).slett(),
    send: async () => (await import('../verktoy/apningstrener/lager')).sendAlt(),
  },
  {
    id: 'partianalyse',
    sti: 'game-analysis',
    get navn() {
      return tekst.partianalyse.navn;
    },
    get beskrivelse() {
      return tekst.partianalyse.beskrivelse;
    },
    Komponent: lazy(() => import('../verktoy/partianalyse/Partianalyse')),
    // Partianalysen lagrer ingenting (ADR 0015).
    eksporter: async () => null,
    importer: async () => {},
    slett: async () => {},
    send: async () => true,
  },
  {
    id: 'vaktpost',
    sti: 'blunder-check',
    get navn() {
      return tekst.vaktpost.navn;
    },
    get beskrivelse() {
      return tekst.vaktpost.beskrivelse;
    },
    Komponent: lazy(() => import('../verktoy/vaktpost/Vaktpost')),
    eksporter: async () => (await import('../verktoy/vaktpost/lager')).eksporter(),
    importer: async (data) => (await import('../verktoy/vaktpost/lager')).importer(data),
    slett: async () => (await import('../verktoy/vaktpost/lager')).slett(),
    send: async () => (await import('../verktoy/vaktpost/lager')).sendAlt(),
  },
];
