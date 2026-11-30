// Lydene i åpningstreneren, laget med Web Audio så det ikke trengs lydfiler.

export type Lyd = 'godkjent' | 'feil' | 'kombo' | 'linje' | 'trofe';

type Tone = { frekvens: number; start: number; varighet: number; form?: OscillatorType };

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const E6 = 1318.5;

const TONER: Record<Lyd, Tone[]> = {
  godkjent: [
    { frekvens: G5, start: 0, varighet: 0.09 },
    { frekvens: C6, start: 0.07, varighet: 0.14 },
  ],
  // Mykt og lavt: et feil svar skal ikke kjennes som en straff.
  feil: [{ frekvens: 220, start: 0, varighet: 0.22, form: 'sine' }],
  kombo: [
    { frekvens: C6, start: 0, varighet: 0.08 },
    { frekvens: E6, start: 0.06, varighet: 0.16 },
  ],
  linje: [
    { frekvens: C5, start: 0, varighet: 0.12 },
    { frekvens: E5, start: 0.1, varighet: 0.12 },
    { frekvens: G5, start: 0.2, varighet: 0.22 },
  ],
  trofe: [
    { frekvens: C5, start: 0, varighet: 0.12 },
    { frekvens: E5, start: 0.1, varighet: 0.12 },
    { frekvens: G5, start: 0.2, varighet: 0.12 },
    { frekvens: C6, start: 0.3, varighet: 0.4 },
    { frekvens: E6, start: 0.34, varighet: 0.36 },
  ],
};

let kontekst: AudioContext | null = null;

/** Spiller en lyd. Gjør ingenting der nettleseren ikke har lyd, eller ikke slipper den til ennå. */
export function spillLyd(lyd: Lyd) {
  try {
    kontekst ??= new AudioContext();
    const k = kontekst;
    if (k.state === 'suspended') void k.resume();
    const na = k.currentTime;
    for (const t of TONER[lyd]) {
      const o = k.createOscillator();
      const styrke = k.createGain();
      o.type = t.form ?? 'triangle';
      o.frequency.value = t.frekvens;
      // Rask inn og myk ut, så tonene ikke klikker.
      styrke.gain.setValueAtTime(0, na + t.start);
      styrke.gain.linearRampToValueAtTime(0.12, na + t.start + 0.01);
      styrke.gain.exponentialRampToValueAtTime(0.001, na + t.start + t.varighet);
      o.connect(styrke).connect(k.destination);
      o.start(na + t.start);
      o.stop(na + t.start + t.varighet + 0.02);
    }
  } catch {
    // Lyd er pynt; treneren virker uten.
  }
}
