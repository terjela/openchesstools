import { useEffect } from 'react';

/**
 * Et verktøy kan be Rammen vike, så verktøyet får hele skjermen: toppen og bunnteksten skjules, og
 * siden ruller ikke (se `data-fullskjerm` i index.css). Brukes av økten på mobil, som tegner sin
 * egen topplinje. Rammen kommer tilbake når verktøyet ikke lenger ber om det.
 */
export function useFullskjerm(aktiv: boolean) {
  useEffect(() => {
    if (!aktiv) return;
    const rot = document.documentElement;
    rot.dataset.fullskjerm = '';
    return () => {
      delete rot.dataset.fullskjerm;
    };
  }, [aktiv]);
}
