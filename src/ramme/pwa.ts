// Registrerer service workeren (sw.js), så appen virker uten nett og kan installeres, og sier fra
// når en ny versjon er klar (docs/adr/0011-appen-virker-uten-nett.md).

import { useSyncExternalStore } from 'react';

let venter: ServiceWorker | null = null;
const lyttere = new Set<() => void>();

function nyVersjon(sw: ServiceWorker) {
  venter = sw;
  for (const lytter of lyttere) lytter();
}

/** Bare i det bygde nettstedet: under `npm run dev` finnes det ingen sw.js. */
export function registrerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', async () => {
    const sw = navigator.serviceWorker;
    let registrering: ServiceWorkerRegistration;
    try {
      registrering = await sw.register(`${import.meta.env.BASE_URL}sw.js`);
    } catch {
      return; // Appen virker som før, bare ikke uten nett.
    }

    // Uten en som styrer siden er dette første installasjon, ikke en ny versjon.
    if (registrering.waiting && sw.controller) nyVersjon(registrering.waiting);
    registrering.addEventListener('updatefound', () => {
      const ny = registrering.installing;
      ny?.addEventListener('statechange', () => {
        if (ny.state === 'installed' && sw.controller) nyVersjon(ny);
      });
    });

    // En installert app kan ligge åpen i dagevis, så se etter ny versjon hver gang den vises igjen.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registrering.update().catch(() => {});
    });

    (await sw.ready).active?.postMessage('hent-store-filer');
  });
}

/** Om en ny versjon av appen er lastet ned og venter på at siden lastes inn på nytt. */
export const useNyVersjon = () =>
  useSyncExternalStore(
    (lytter) => {
      lyttere.add(lytter);
      return () => lyttere.delete(lytter);
    },
    () => venter !== null,
  );

/** Tar i bruk den nye versjonen og laster siden inn på nytt med den. */
export function brukNyVersjon() {
  if (!venter) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  venter.postMessage('hopp-over-venting');
}
