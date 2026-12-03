// Lydene i åpningstreneren, laget med Web Audio så det ikke trengs lydfiler.

export type Lyd = 'godkjent' | 'feil' | 'kombo' | 'linje' | 'trofe' | 'dagen' | 'forfremmet';

type Tone = { frekvens: number; start: number; varighet: number; form?: OscillatorType; styrke?: number };
/** En brikke som settes ned på brettet: et kort slag av tre. `tone`: 1 er vanlig, lavere er dypere. */
type Klakk = { start: number; tone: number };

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
  // Dagen teller: bare klakket.
  dagen: [],
  // Ny rekkefigur: klakket og en klang av messing etter. Delene står ikke i harmoni, som i en klokke.
  forfremmet: [
    { frekvens: 880, start: 0.22, varighet: 1.4, form: 'sine', styrke: 0.1 },
    { frekvens: 880 * 2.41, start: 0.22, varighet: 0.9, form: 'sine', styrke: 0.05 },
    { frekvens: 880 * 3.93, start: 0.22, varighet: 0.5, form: 'sine', styrke: 0.03 },
  ],
};

const KLAKK: Partial<Record<Lyd, Klakk[]>> = {
  dagen: [{ start: 0, tone: 1 }],
  forfremmet: [
    { start: 0, tone: 1 },
    { start: 0.12, tone: 0.8 },
  ],
};

let stoy: AudioBuffer | null = null;

/** Klakket: et kort sus gjennom et smalt filter, som treverket, og et dypt dunk under, som brettet. */
function klakk(k: AudioContext, start: number, tone: number) {
  stoy ??= (() => {
    const b = k.createBuffer(1, Math.ceil(k.sampleRate * 0.06), k.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return b;
  })();
  const sus = k.createBufferSource();
  sus.buffer = stoy;
  const filter = k.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2000 * tone;
  filter.Q.value = 4;
  const susStyrke = k.createGain();
  susStyrke.gain.setValueAtTime(0.5, start);
  susStyrke.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
  sus.connect(filter).connect(susStyrke).connect(k.destination);
  sus.start(start);

  const dunk = k.createOscillator();
  dunk.type = 'sine';
  dunk.frequency.setValueAtTime(190 * tone, start);
  dunk.frequency.exponentialRampToValueAtTime(110 * tone, start + 0.08);
  const dunkStyrke = k.createGain();
  dunkStyrke.gain.setValueAtTime(0.25, start);
  dunkStyrke.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
  dunk.connect(dunkStyrke).connect(k.destination);
  dunk.start(start);
  dunk.stop(start + 0.1);
}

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
      styrke.gain.linearRampToValueAtTime(t.styrke ?? 0.12, na + t.start + 0.01);
      styrke.gain.exponentialRampToValueAtTime(0.001, na + t.start + t.varighet);
      o.connect(styrke).connect(k.destination);
      o.start(na + t.start);
      o.stop(na + t.start + t.varighet + 0.02);
    }
    for (const kl of KLAKK[lyd] ?? []) klakk(k, na + kl.start, kl.tone);
  } catch {
    // Lyd er pynt; treneren virker uten.
  }
}
