import { useEffect } from 'react';
import { tekst } from '../tekst';

// Fanetittelen følger siden: «Italian Game – Åpningstrener – Openchesstools». Uten deler står bare navnet på nettstedet.
export function useTittel(...deler: (string | undefined | null | false)[]) {
  const tittel = [...deler.filter(Boolean), tekst.navn].join(' – ');
  useEffect(() => {
    document.title = tittel;
  }, [tittel]);
}
