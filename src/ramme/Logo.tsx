import { SPRINGER } from './Plakat';

// Merket: springeren på fire ruter i rødt og blekk, som et utsnitt av forsideplakaten. Samme tegning som
// public/favicon.svg. Fargene er faste, så merket er det samme i begge temaer.
export function Logo({ storrelse = 36 }: { storrelse?: number }) {
  return (
    <svg className="merke-ikon" viewBox="0 0 64 64" width={storrelse} height={storrelse} aria-hidden="true">
      <rect width="64" height="64" fill="#c2442b" />
      <path fill="#2b3561" d="M0 0h32v32H0zM32 32h32v32H32z" />
      <path fill="#fcfaf6" transform="translate(3 3) scale(1.3)" d={SPRINGER} />
    </svg>
  );
}
