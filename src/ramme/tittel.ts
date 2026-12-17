import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { tekst } from '../tekst';
import { NETTSTED, ren } from './adresser';
import { verktoy } from './verktoy';

// Fanetittelen følger siden: «Italian Game – Åpningstrener – Openchesstools». Uten deler står bare navnet på nettstedet.
export function useTittel(...deler: (string | undefined | null | false)[]) {
  const tittel = [...deler.filter(Boolean), tekst.navn].join(' – ');
  useEffect(() => {
    document.title = tittel;
  }, [tittel]);
}

/** Finner (eller lager) et element i <head>, så det kan oppdateres når siden byttes. */
function hode<T extends HTMLElement>(velger: string, lag: () => T): T {
  let el = document.head.querySelector<T>(velger);
  if (!el) {
    el = lag();
    document.head.append(el);
  }
  return el;
}

/**
 * Canonical-adressen og beskrivelsen til siden som vises, for søkemotorene. Alle adressene sender den samme
 * index.html, så uten disse ser sidene like ut, og Google velger selv hvilken som gjelder.
 * Canonical-adressen er alltid på openchesstools.com, uten spørring og uten skråstrek til slutt.
 */
export function useSideinfo() {
  const { pathname } = useLocation();
  const forste = pathname.split('/')[1];
  const beskrivelse = verktoy.find((v) => v.sti === forste)?.beskrivelse ?? tekst.hjem.beskrivelse;
  useEffect(() => {
    const lenke = hode('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }));
    lenke.href = NETTSTED + ren(pathname);
    const meta = hode('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }));
    meta.content = beskrivelse;
  }, [pathname, beskrivelse]);
}

/** Ber søkemotorene la siden være, så lenge den vises: innstillingene, trofehylla og sider som ikke finnes. */
export function useIkkeIndekser() {
  useEffect(() => {
    const meta = hode('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' }));
    meta.content = 'noindex';
    return () => meta.remove();
  }, []);
}
