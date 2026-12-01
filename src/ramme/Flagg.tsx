import { type JSX, useId } from 'react';
import type { Sprak } from '../tekst';

// Flaggene i språkvalget, tegnet som SVG fordi flagg-emoji ikke vises på Windows.
// Begge tegnes i samme 3:2-ramme, så knappene blir like store.

function Norge() {
  return (
    <svg className="flagg" viewBox="0 0 22 16" width="24" height="16" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="22" height="16" fill="#ba0c2f" />
      <path d="M6 0h4v16H6zM0 6h22v4H0z" fill="#fff" />
      <path d="M7 0h2v16H7zM0 7h22v2H0z" fill="#00205b" />
    </svg>
  );
}

function Storbritannia() {
  // Uten tegn som ikke tåles i url(#…).
  const id = `uk${useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg className="flagg" viewBox="0 0 60 30" width="24" height="16" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <clipPath id={id}>
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
      <path d="M0 0l60 30m0-30L0 30" clipPath={`url(#${id})`} stroke="#c8102e" strokeWidth="4" />
      <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
    </svg>
  );
}

export const FLAGG: Record<Sprak, () => JSX.Element> = { nb: Norge, en: Storbritannia };
