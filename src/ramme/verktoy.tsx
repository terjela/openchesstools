import { lazy, type ComponentType } from 'react';
import { tekst } from '../tekst';

export type Verktoy = {
  id: string;
  navn: string;
  beskrivelse: string;
  /** Verktøyet eier alle adresser under /<id>. Det bygges på nytt når brukeren bytter profil. */
  Komponent: ComponentType<{ profil: string }>;
  /** Verktøyets egne valg for profilen, vist på innstillingssiden. */
  Innstillinger?: ComponentType<{ profil: string }>;
  /** Verktøyets egne lagrede data for en profil, til sikkerhetskopi i rammen. */
  eksporter: (profil: string) => Promise<unknown>;
  importer: (profil: string, data: unknown) => Promise<void>;
  /** Sletter alt verktøyet har lagret for profilen. */
  slett: (profil: string) => Promise<void>;
  /**
   * Sender det som venter på å komme frem til kontoen profilen er koblet til, for eksempel før utlogging.
   * Gir true når alt har kommet frem (docs/adr/0010-frivillig-konto-med-clerk.md).
   */
  send: (profil: string) => Promise<boolean>;
};

/** Alle verktøy i verktøykassen. Et nytt verktøy legges til her og trenger ingen andre endringer i rammen. */
export const verktoy: Verktoy[] = [
  {
    id: 'apningstrener',
    // Getterne leser teksten på nytt hver gang, så navnet følger språket.
    get navn() {
      return tekst.apningstrener.navn;
    },
    get beskrivelse() {
      return tekst.apningstrener.beskrivelse;
    },
    Komponent: lazy(() => import('../verktoy/apningstrener/Apningstrener')),
    Innstillinger: lazy(() => import('../verktoy/apningstrener/Innstillinger')),
    eksporter: async (profil) => (await import('../verktoy/apningstrener/lager')).eksporter(profil),
    importer: async (profil, data) => (await import('../verktoy/apningstrener/lager')).importer(profil, data),
    slett: async (profil) => (await import('../verktoy/apningstrener/lager')).slett(profil),
    send: async (profil) => (await import('../verktoy/apningstrener/lager')).sendAlt(profil),
  },
];
