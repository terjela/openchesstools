import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { chessgroundDests } from 'chessops/compat';
import { Brett, type Pil } from '../../brett/Brett';
import { type Partitrekk, nulltrekk, sanAv, spillFraBrettet, stilling } from '../../brett/trekk';
import { fraHvit } from '../../brett/vurdering';
import { type Motorvurdering, etterTrekk, snu } from '../../motor/rekkevidde';
import { analyser } from '../../motor/stockfish';
import { useTittel } from '../../ramme/tittel';
import { prosent, tekst } from '../../tekst';
import { useVaktparti } from './kjoring';
import { type Lagretparti, type Modus, type Tempo, type Valg, allePartier, hentValg, lagreParti, lagreValg, nyId, synkroniser } from './lager';
import {
  type Art,
  type Partiutfall,
  type Stillingsvurdering,
  type Telling,
  type Utfall,
  type Motorlinje,
  artAv,
  arvakenhet,
  ekteTrussel,
  etterAlarm,
  holderTrekket,
  paSpill,
  presisjon,
  sammendrag,
  tapUansett,
  tomTelling,
} from './logikk';
import {
  GRADER,
  type Grad,
  MAKS_ELO,
  MIN_ELO,
  STIGE_KRITISKE,
  STIGE_NED,
  STIGE_PARTIER,
  STIGE_STEG,
  type Stigestand,
  endring,
  stigen,
} from './stige';
import './vaktpost.css';

/** Hvor lenge hver stilling står, i millisekunder. */
const TEMPO: Record<Tempo, number> = { rolig: 5000, vanlig: 3000, raskt: 1500 };

type Oppsett = Valg;
/** Vaktboka viser sammendraget av så mange av de siste partiene … */
const VAKTBOK_SAMMENDRAG = 20;
/** … og så mange av dem rad for rad. */
const VAKTBOK_RADER = 8;

const UTFALL: Utfall[] = ['treff', 'sett', 'lett', 'bom', 'falsk'];

const hvitITrekket = (fen: string) => fen.split(' ')[1] === 'w';

/** Det motstanderen truer med i en stilling: trekket, og stillingen det spilles i. */
type Trussel = { uci: string; fen: string };

/**
 * Trekket Stockfish ville spilt for motstanderen i stillingen `fen` hvis den som er i trekket sto over,
 * med stillingen det spilles i. Null når den som er i trekket står i sjakk, eller Stockfish ikke svarer.
 */
async function nullsok(fen: string): Promise<Motorlinje | null> {
  const motstander = nulltrekk(fen);
  if (!motstander) return null;
  const [beste] = await analyser(motstander, 1).catch(() => []);
  return beste?.uci ? { ...beste, pv: beste.pv ?? [beste.uci], fen: motstander } : null;
}

/**
 * Det motstanderen truer med i stillingen `fen`: trekket fra `nullsok`, når det koster en feil å la
 * det skje. Null til det er regnet ut, og når det ikke koster noe å stå over.
 */
function useTrussel(fen: string | null, vurdering: Stillingsvurdering | null | undefined): Trussel | null {
  const [funnet, setFunnet] = useState<{ for_: string; trussel: Trussel | null } | null>(null);
  useEffect(() => {
    if (!fen || !vurdering) return;
    let aktuell = true;
    void nullsok(fen).then((beste) => {
      if (!aktuell) return;
      setFunnet({ for_: fen, trussel: beste?.pv && ekteTrussel(vurdering, beste) ? { uci: beste.pv[0], fen: beste.fen } : null });
    });
    return () => {
      aktuell = false;
    };
  }, [fen, vurdering]);
  return fen && funnet?.for_ === fen ? funnet.trussel : null;
}

/** Det et parti på stigen trenger: standen før partiet, og det som skal til for å regne ut standen etter. */
type Stigeparti = { for_: Stigestand; partier: Lagretparti[]; start: number };

/** Vaktposten: se et parti på ditt nivå og slå alarm når det gjelder (ADR 0016). */
export default function Vaktpost() {
  const t = tekst.vaktpost;
  const [oppsett, setOppsett] = useState<Oppsett>(hentValg);
  const [partier, setPartier] = useState<Lagretparti[]>(allePartier);
  // Hvert parti får sin egen visning, med en ny nøkkel.
  const [parti, setParti] = useState<number | null>(null);
  useTittel(t.navn);
  useEffect(() => {
    void synkroniser().then((byttet) => {
      if (!byttet) return;
      setPartier(allePartier());
      setOppsett(hentValg());
    });
  }, []);
  const endre = (o: Oppsett) => {
    setOppsett(o);
    lagreValg(o);
  };
  // På stigen er det stigen som velger rating og tempo.
  const stand = useMemo(() => stigen(partier, oppsett.elo), [partier, oppsett.elo]);
  const paStigen = oppsett.modus === 'stige';
  if (parti === null)
    return <Oppsettside oppsett={oppsett} stand={stand} partier={partier} onEndre={endre} onStart={() => setParti(Date.now())} />;
  return (
    <Partivisning
      key={parti}
      oppsett={paStigen ? { ...oppsett, elo: stand.elo, tempo: stand.tempo } : oppsett}
      stige={paStigen ? { for_: stand, partier, start: oppsett.elo } : null}
      onNytt={() => {
        setPartier(allePartier());
        setParti(Date.now());
      }}
      onAvslutt={() => {
        setPartier(allePartier());
        setParti(null);
      }}
    />
  );
}

function Oppsettside({
  oppsett,
  stand,
  partier,
  onEndre,
  onStart,
}: {
  oppsett: Oppsett;
  stand: Stigestand;
  partier: Lagretparti[];
  onEndre: (o: Oppsett) => void;
  onStart: () => void;
}) {
  const t = tekst.vaktpost;
  const [elo, setElo] = useState(String(oppsett.elo));
  const bruk = () => {
    const tall = Number(elo);
    const ny = Number.isFinite(tall) && elo.trim() ? Math.min(MAKS_ELO, Math.max(MIN_ELO, Math.round(tall / 50) * 50)) : oppsett.elo;
    setElo(String(ny));
    if (ny !== oppsett.elo) onEndre({ ...oppsett, elo: ny });
    return ny;
  };
  const paStigen = oppsett.modus === 'stige';
  // På stigen velges ratingen bare før det første partiet; siden er det stigen som flytter den.
  const visRating = !paStigen || !stand.begynt;
  return (
    <div className="vakt-start smal">
      <header>
        <p className="stikk">{t.navn}</p>
        <h1 className="tittel">{t.tittel}</h1>
      </header>
      <p className="ingress">{t.forklaring}</p>
      <form
        className="kort vakt-skjema"
        onSubmit={(e) => {
          e.preventDefault();
          onEndre({ ...oppsett, elo: visRating ? bruk() : oppsett.elo });
          onStart();
        }}
      >
        <fieldset className="vakt-valg">
          <legend className="felt">{t.modus}</legend>
          <div className="vakt-segment">
            {(['stige', 'fritt'] as Modus[]).map((modus) => (
              <label key={modus} className={`vakt-segmentknapp${oppsett.modus === modus ? ' valgt' : ''}`}>
                <input
                  type="radio"
                  name="vakt-modus"
                  checked={oppsett.modus === modus}
                  onChange={() => onEndre({ ...oppsett, modus })}
                />
                {t.modi[modus]}
              </label>
            ))}
          </div>
          <p className="dempet vakt-hjelp">{t.modusHjelp[oppsett.modus]}</p>
        </fieldset>

        {paStigen && <Stigekort stand={stand} />}

        {visRating && (
          <>
            <label className="felt">
              {paStigen ? t.begynnPa : t.rating}
              <input
                type="number"
                inputMode="numeric"
                min={MIN_ELO}
                max={MAKS_ELO}
                step={50}
                value={elo}
                onChange={(e) => setElo(e.target.value)}
                onBlur={bruk}
                aria-describedby="vakt-rating-hjelp"
              />
            </label>
            <p id="vakt-rating-hjelp" className="dempet vakt-hjelp">
              {t.ratingHjelp}
            </p>
          </>
        )}

        <fieldset className="vakt-valg">
          <legend className="felt">{t.farge}</legend>
          <div className="vakt-segment">
            {(['white', 'black'] as const).map((farge) => (
              <label key={farge} className={`vakt-segmentknapp${oppsett.nederst === farge ? ' valgt' : ''}`}>
                <input
                  type="radio"
                  name="vakt-farge"
                  checked={oppsett.nederst === farge}
                  onChange={() => onEndre({ ...oppsett, nederst: farge })}
                />
                <span className={`vakt-prikk ${farge}`} aria-hidden="true" />
                {farge === 'white' ? t.hvit : t.sort}
              </label>
            ))}
          </div>
          <p className="dempet vakt-hjelp">{t.fargeHjelp}</p>
        </fieldset>

        {!paStigen && (
          <fieldset className="vakt-valg">
            <legend className="felt">{t.tempo}</legend>
            <div className="vakt-segment">
              {(Object.keys(TEMPO) as Tempo[]).map((tempo) => (
                <label key={tempo} className={`vakt-segmentknapp${oppsett.tempo === tempo ? ' valgt' : ''}`}>
                  <input
                    type="radio"
                    name="vakt-tempo"
                    checked={oppsett.tempo === tempo}
                    onChange={() => onEndre({ ...oppsett, tempo })}
                  />
                  <span>
                    {t.tempoer[tempo]}
                    <small>{t.sekunder(TEMPO[tempo] / 1000)}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="knapperad">
          <button type="submit" className="knapp">
            {t.start}
          </button>
        </div>
      </form>
      <Vaktbok partier={partier} />
      <p className="dempet vakt-kreditering">{t.kreditering}</p>
    </div>
  );
}

/** Det brukeren svarte med i en stilling, og om det holder. */
type Svar = { trekk: Partitrekk; holdt: boolean };

/**
 * Et øyeblikk i partiet som teller: en alarm eller en kritisk stilling som gikk forbi. `art` er null
 * når ingenting sto på spill.
 */
type Oyeblikk = {
  i: number;
  utfall: Utfall;
  art: Art | null;
  svar: Svar | null;
};

/** Det som teller fra øyeblikkene i et parti. */
const utfallAv = (oyeblikk: Oyeblikk[]): Partiutfall => ({
  kritiske: oyeblikk.flatMap((o) =>
    o.art && o.utfall !== 'falsk' && o.utfall !== 'lett' ? [{ art: o.art, utfall: o.utfall }] : [],
  ),
  falske: oyeblikk.filter((o) => o.utfall === 'falsk').length,
  lette: oyeblikk.filter((o) => o.utfall === 'lett').length,
});

type Fase =
  | { navn: 'spiller' }
  /** Brukeren skal spille et trekk: etter en alarm, eller etter en kritisk stilling som gikk forbi. */
  | { navn: 'svar'; hvorfor: 'alarm' | 'bom' }
  | { navn: 'avslort'; oyeblikk: Oyeblikk }
  /** Partiet er slutt. `valgt` er øyeblikket som vises, eller null for sluttstillingen. */
  | { navn: 'slutt'; valgt: number | null };

function Partivisning({
  oppsett,
  stige,
  onNytt,
  onAvslutt,
}: {
  oppsett: Oppsett;
  /** Stigen når partiet spilles på den, ellers null. */
  stige: Stigeparti | null;
  onNytt: () => void;
  onAvslutt: () => void;
}) {
  const t = tekst.vaktpost;
  const { elo, nederst, tempo } = oppsett;
  const [vist, setVist] = useState(0);
  const [fase, setFase] = useState<Fase>({ navn: 'spiller' });
  const [oyeblikk, setOyeblikk] = useState<Oyeblikk[]>([]);
  /** Trekket brukeren nettopp spilte, mens Stockfish vurderer det. */
  const [vurderes, setVurderes] = useState<Partitrekk | null>(null);
  /** Mens Stockfish ser etter om noe står på spill, etter at brukeren trakk alarmen tilbake. */
  const [tenker, setTenker] = useState(false);
  const parti = useVaktparti(elo, vist);
  /** Arten til stillingen på brettet, når den er kritisk. */
  const artHer = (v: Stillingsvurdering): Art | null => (v.kritisk ? artAv(parti.vurderinger[vist - 1], v) : null);
  /**
   * Utfallet av en alarm i stillingen på brettet. Er stillingen ikke kritisk, ser Stockfish etter om
   * noe likevel står på spill, så en alarm for en ekte trussel ikke blir en falsk alarm.
   */
  const alarmutfall = async (
    stillingen: string,
    v: Stillingsvurdering,
    holdt: boolean,
  ): Promise<Pick<Oyeblikk, 'utfall' | 'art'>> => {
    if (v.kritisk) return { utfall: etterAlarm(v, holdt, false), art: artHer(v) };
    const forrige = parti.vurderinger[vist - 1];
    const lett = paSpill(stillingen, forrige, v, await nullsok(stillingen));
    return lett ? { utfall: 'lett', art: artAv(forrige, v) } : { utfall: 'falsk', art: null };
  };
  // Når stillingen kom på brettet. Tiden for den første stillingen telles fra den er vurdert.
  const visTid = useRef(0);
  const klar = parti.vurderinger[0] !== undefined;
  useEffect(() => {
    visTid.current = performance.now();
  }, [klar]);

  const ga = (i: number) => {
    visTid.current = performance.now();
    setVist(i);
    setFase({ navn: 'spiller' });
  };
  const sist = parti.fens.length - 1;
  const ferdig = () => setFase({ navn: 'slutt', valgt: null });
  /** Videre etter en stilling: til neste, eller til slutten når partiet er over. */
  const videre = () => (vist < parti.trekk.length ? ga(vist + 1) : parti.slutt ? ferdig() : undefined);

  // Klokka: hver stilling står i tempoet, og så går partiet videre. En kritisk stilling som går forbi
  // uten alarm, stopper partiet. I utgangsstillingen er det ingenting å se, så første trekk kommer straks.
  const vurdering = parti.vurderinger[vist];
  const harNeste = vist < parti.trekk.length || (parti.slutt !== null && vist === sist);
  useEffect(() => {
    if (fase.navn !== 'spiller' || vurdering === undefined || !harNeste || parti.feil) return;
    const igjen = vist === 0 ? 0 : TEMPO[tempo] - (performance.now() - visTid.current);
    const id = setTimeout(() => {
      if (vurdering?.kritisk) {
        setOyeblikk((o) => [...o, { i: vist, utfall: 'bom', art: artHer(vurdering), svar: null }]);
        setFase({ navn: 'svar', hvorfor: 'bom' });
      } else videre();
    }, Math.max(0, igjen));
    return () => clearTimeout(id);
  });

  // I sluttstillingen er det ingenting å svare med.
  const kanAlarm = klar && vurdering !== null && !parti.feil;
  const alarm = () => fase.navn === 'spiller' && kanAlarm && setFase({ navn: 'svar', hvorfor: 'alarm' });

  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
      if (e.key === 'Escape') return void trekkTilbake();
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (fase.navn === 'spiller' && e.key === ' ') {
        e.preventDefault();
        alarm();
      } else if (fase.navn === 'avslort') {
        e.preventDefault();
        videre();
      }
    };
    window.addEventListener('keydown', tast);
    return () => window.removeEventListener('keydown', tast);
  });

  const fen = fase.navn === 'slutt' && fase.valgt !== null ? parti.fens[oyeblikk[fase.valgt].i] : parti.fens[vist];
  const i = fase.navn === 'slutt' ? (fase.valgt === null ? sist : oyeblikk[fase.valgt].i) : vist;
  const hvit = hvitITrekket(fen);
  const lovlige = useMemo(() => chessgroundDests(stilling(fen)), [fen]);

  async function svar(fra: string, til: string) {
    if (fase.navn !== 'svar' || !vurdering || vurderes) return;
    const trekk = spillFraBrettet(fen, fra, til);
    if (!trekk) return;
    setVurderes(trekk);
    const v = vurdering.vurderinger.get(trekk.uci) ?? (await etterTrekk(fen, trekk.uci).catch(() => null));
    const holdt = v ? holderTrekket(vurdering, v) : false;
    const utfall = fase.hvorfor === 'bom' ? { utfall: 'bom' as const, art: artHer(vurdering) } : await alarmutfall(fen, vurdering, holdt);
    setVurderes(null);
    const nytt: Oyeblikk = { i: vist, ...utfall, svar: { trekk, holdt } };
    // Etter en bom er øyeblikket alt talt; svaret legges bare til.
    setOyeblikk((o) => (fase.hvorfor === 'bom' ? [...o.slice(0, -1), nytt] : [...o, nytt]));
    setFase({ navn: 'avslort', oyeblikk: nytt });
  }

  /**
   * Brukeren trekker alarmen tilbake uten å spille noe. Var det ingenting der, teller det som en falsk
   * alarm, og partiet går videre. Var det noe der, var alarmen riktig: den teller som sett eller lett,
   * og svaret vises.
   */
  async function trekkTilbake() {
    if (fase.navn !== 'svar' || fase.hvorfor !== 'alarm' || !vurdering || vurderes || tenker) return;
    setTenker(true);
    const nytt: Oyeblikk = { i: vist, ...(await alarmutfall(fen, vurdering, false)), svar: null };
    setTenker(false);
    setOyeblikk((o) => [...o, nytt]);
    if (nytt.utfall === 'falsk') videre();
    else setFase({ navn: 'avslort', oyeblikk: nytt });
  }

  const visning: Oyeblikk | null =
    fase.navn === 'avslort' ? fase.oyeblikk : fase.navn === 'slutt' && fase.valgt !== null ? oyeblikk[fase.valgt] : null;
  const vurderingHer = parti.vurderinger[i];
  const trussel = useTrussel(visning?.art === 'trussel' ? fen : null, vurderingHer);
  const piler: Pil[] = visning && vurderingHer ? pilerFor(vurderingHer, visning.svar, trussel) : [];
  const forrige = vurderes ? null : parti.trekk[i - 1];
  // Partiet lagres i vaktboka når det er slutt, eller når brukeren går fra det, om noe har skjedd.
  const lagret = useRef(false);
  const lagre = (slutt: Lagretparti['slutt']) => {
    if (lagret.current || (oyeblikk.length === 0 && slutt === null)) return;
    lagret.current = true;
    lagreParti({
      id: nyId(),
      tid: Date.now(),
      elo,
      tempo,
      halvtrekk: vist,
      slutt,
      ...utfallAv(oyeblikk),
      ...(stige && { stige: true }),
    });
  };
  const sisteLagre = useRef(lagre);
  useEffect(() => {
    sisteLagre.current = lagre;
  });
  useEffect(() => () => sisteLagre.current(null), []);
  useEffect(() => {
    if (fase.navn === 'slutt') sisteLagre.current(parti.slutt);
  }, [fase.navn, parti.slutt]);

  const telling = useMemo(() => {
    const tell = tomTelling();
    for (const o of oyeblikk) tell[o.utfall]++;
    return tell;
  }, [oyeblikk]);

  const brettklasse = [
    'vakt-brett',
    fase.navn === 'spiller' && klar && vist > 0 ? 'gar' : '',
    fase.navn === 'svar' ? `svar ${fase.hvorfor}` : '',
    visning ? `vist ${visning.utfall}` : '',
  ].join(' ');

  return (
    <div className="vakt">
      <header className="vakt-topp">
        <div>
          <p className="stikk">
            {t.navn}
            {stige && ` · ${t.paStigen}: ${t.grader[stige.for_.grad].toLowerCase()}, ${t.tempoer[tempo].toLowerCase()}`}
          </p>
          <h1 className="tittel">{t.spillere(elo)}</h1>
        </div>
        <div className="knapperad">
          <button
            type="button"
            className="knapp sekundar liten"
            onClick={() => {
              lagre(null);
              onAvslutt();
            }}
          >
            {t.avslutt}
          </button>
          <button
            type="button"
            className="knapp sekundar liten"
            onClick={() => {
              lagre(null);
              onNytt();
            }}
          >
            {t.nyttParti}
          </button>
        </div>
      </header>

      <div className="vakt-flate">
        <div className="vakt-brettside">
          <div className={brettklasse} style={{ '--tempo': `${TEMPO[tempo]}ms` } as CSSProperties}>
            <Brett
              fen={vurderes ? vurderes.fenEtter : fen}
              nederst={nederst}
              iTrekket={hvit ? 'white' : 'black'}
              lovlige={fase.navn === 'svar' && vurdering && !vurderes ? lovlige : undefined}
              sisteTrekk={vurderes ? [vurderes.fra, vurderes.til] : forrige ? [forrige.fra, forrige.til] : undefined}
              piler={piler}
              onTrekk={svar}
            />
            {/* Lunta under brettet brenner ned mens stillingen står. Den starter på nytt for hver stilling. */}
            <span key={`${vist}-${fase.navn}`} className="vakt-lunte" aria-hidden="true" />
          </div>
          {fase.navn === 'spiller' && (
            <div className="vakt-alarmrad">
              <button type="button" className="vakt-alarm" onClick={alarm} disabled={!kanAlarm}>
                {t.stopp}
                <kbd className="vakt-tast">{t.tast}</kbd>
              </button>
              <p className="dempet vakt-hjelp">
                {klar ? (
                  <>
                    <span className={`vakt-prikk ${hvit ? 'white' : 'black'}`} aria-hidden="true" /> {t.iTrekket(hvit)}
                  </>
                ) : (
                  t.gjorKlar
                )}
              </p>
            </div>
          )}
        </div>

        <div className="vakt-panel">
          {parti.feil && (
            <p className="vakt-feil" role="alert">
              {t.motorFeil}
            </p>
          )}
          {fase.navn === 'svar' && (
            <section className={`kort vakt-oppgave ${fase.hvorfor}`} aria-live="polite">
              <p>{fase.hvorfor === 'alarm' ? t.svarStopp(hvit) : t.svarBom(hvit)}</p>
              {(!vurdering || vurderes || tenker) && <p className="dempet">{t.venter}</p>}
              {fase.hvorfor === 'alarm' && (
                <div className="knapperad">
                  <button type="button" className="knapp sekundar liten" onClick={() => void trekkTilbake()} disabled={!vurdering || !!vurderes || tenker}>
                    {t.ingentingLikevel}
                    <kbd className="vakt-tast">Esc</kbd>
                  </button>
                </div>
              )}
              {fase.hvorfor === 'bom' && vurdering && (
                <div className="knapperad">
                  <button
                    type="button"
                    className="knapp sekundar liten"
                    onClick={() =>
                      setFase({
                        navn: 'avslort',
                        oyeblikk: oyeblikk[oyeblikk.length - 1],
                      })
                    }
                    disabled={!!vurderes}
                  >
                    {t.visSvaret}
                  </button>
                </div>
              )}
            </section>
          )}
          {visning && vurderingHer && (
            <Avsloring
              oyeblikk={visning}
              vurdering={vurderingHer}
              trussel={trussel}
              fen={fen}
              elo={elo}
              spilt={parti.trekk[visning.i]}
              etter={parti.vurderinger[visning.i + 1]}
              onFortsett={fase.navn === 'avslort' ? videre : undefined}
            />
          )}
          {fase.navn === 'slutt' && (
            <Oppsummering
              stige={stige}
              elo={elo}
              tempo={tempo}
              telling={telling}
              oyeblikk={oyeblikk}
              parti={parti}
              valgt={fase.valgt}
              onVelg={(valgt) => setFase({ navn: 'slutt', valgt })}
            />
          )}
          {fase.navn !== 'slutt' && <Tellelinje telling={telling} />}
          <Trekkliste trekk={parti.trekk.slice(0, Math.min(vist, parti.trekk.length))} oyeblikk={oyeblikk} />
          <p className="dempet vakt-kreditering">{t.kreditering}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Trekkene innen rekkevidde i grønt eller rødt etter om de holder, brukerens trekk i messing og det
 * motstanderen truer med i blått.
 */
function pilerFor(v: Stillingsvurdering, svar: Svar | null, trussel: Trussel | null): Pil[] {
  const storst = Math.max(...v.kandidater.map((k) => k.andel), 0.01);
  return [
    ...v.kandidater
      .filter((k) => k.holder !== null && k.uci !== svar?.trekk.uci)
      .map((k) => ({ fra: k.uci.slice(0, 2), til: k.uci.slice(2, 4), styrke: k.andel / storst, farge: k.holder ? 'god' : 'feil' }) as Pil),
    ...(svar ? [{ fra: svar.trekk.fra, til: svar.trekk.til, styrke: 1, farge: 'fremhevet' } as Pil] : []),
    ...(trussel ? [{ fra: trussel.uci.slice(0, 2), til: trussel.uci.slice(2, 4), styrke: 0.8, farge: 'trussel' } as Pil] : []),
  ];
}

/** Hva det var i stillingen: utfallet, trekkene innen rekkevidde og hva som ble spilt i partiet. */
function Avsloring({
  oyeblikk,
  vurdering,
  trussel,
  fen,
  elo,
  spilt,
  etter,
  onFortsett,
}: {
  oyeblikk: Oyeblikk;
  vurdering: Stillingsvurdering;
  trussel: Trussel | null;
  fen: string;
  elo: number;
  spilt?: Partitrekk;
  /** Vurderingen av stillingen etter trekket i partiet, om den er kjent. */
  etter?: Stillingsvurdering | null;
  onFortsett?: () => void;
}) {
  const t = tekst.vaktpost;
  const hvit = hvitITrekket(fen);
  const pos = stilling(fen);
  const san = (uci: string) => t.san(sanAv(pos, uci) ?? uci);
  const { utfall, svar } = oyeblikk;
  const ditt = svar ? t.san(svar.trekk.san) : '';
  // Står alle trekk til å tape noe, er det beste det som taper minst, og det sies rett ut.
  const tap = vurdering.kritisk ? tapUansett(fen, vurdering) : 0;
  const truer_ = trussel ? sanAv(stilling(trussel.fen), trussel.uci) : null;
  // Trekket i partiet: vurdert i stillingen hvis det er et av de vanlige, ellers fra stillingen etter.
  const spiltVurdering: Motorvurdering | null = spilt
    ? (vurdering.vurderinger.get(spilt.uci) ?? (etter ? snu(etter.beste) : null))
    : null;
  const fortsett = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    fortsett.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section className={`kort vakt-avsloring ${utfall}`} aria-live="polite">
      <h2 className="vakt-avsloring-tittel">
        <span className={`vakt-lapp ${utfall}`}>{t.utfall[utfall]}</span>
        {oyeblikk.art && (
          <span className="vakt-art" title={t.artHjelp[oyeblikk.art]}>
            {t.arter[oyeblikk.art]}
          </span>
        )}
        <span className="notasjon dempet">{t.stilling(pos.fullmoves, hvit)}</span>
      </h2>
      <p>
        {utfall === 'treff' && t.treff(ditt, tap > 0)}
        {utfall === 'sett' && (svar ? t.sett(ditt) : t.settUtenTrekk)}
        {utfall === 'bom' && t.bom}
        {utfall === 'bom' && svar && ` ${t.bomProvd(ditt, svar.holdt)}`}
        {utfall === 'lett' && t.lett(elo, svar ? ditt : null, svar?.holdt ?? false)}
        {utfall === 'falsk' && t.falsk(ditt, svar?.holdt ?? false)}
      </p>
      {vurdering.kritisk && <p className="dempet">{t.feiler(vurdering.feiler, elo)}</p>}
      {truer_ && (
        <p className="vakt-trussel">
          <span className="vakt-pilmerke trussel" aria-hidden="true" />
          {t.trussel(hvit, t.san(`${hvit ? '…' : ''}${truer_}`))}
        </p>
      )}
      {tap > 0 && <p>{t.taperMinst(hvit, san(vurdering.beste.uci), tap)}</p>}
      <h3 className="liten-tittel vakt-underoverskrift">{t.innenRekkevidde(elo)}</h3>
      <ul className="vakt-kandidater">
        {vurdering.kandidater.map((k) => (
          <li key={k.uci} className={k.holder === null ? undefined : k.holder ? 'holder' : 'feil'}>
            <span className="vakt-kandidat-tegn" aria-hidden="true">
              {k.holder === null ? '·' : k.holder ? '✓' : '✗'}
            </span>
            <span className="notasjon">{san(k.uci)}</span>
            <span className="vakt-andel" style={{ '--andel': k.andel } as CSSProperties} aria-hidden="true" />
            <span className="vakt-prosent">{prosent(k.andel)}</span>
            <span className="kun-skjermleser">{k.holder === null ? '' : k.holder ? t.holder : t.feil}</span>
            <span className="vakt-kandidat-lapper">
              {k === vurdering.godt && <span className="vakt-lapp treff">{t.besteInnenRekkevidde}</span>}
              {k.uci === svar?.trekk.uci && <span className="vakt-lapp ditt">{t.ditt}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="dempet vakt-hjelp">{t.pilene(truer_ !== null)}</p>
      <p className="dempet vakt-hjelp">
        {t.stockfish(san(vurdering.beste.uci), fraHvit(vurdering.beste, hvit))}{' '}
        {spilt && t.iPartiet(t.san(spilt.san), spiltVurdering ? holderTrekket(vurdering, spiltVurdering) : null)}
      </p>
      {onFortsett && (
        <div className="knapperad">
          <button ref={fortsett} type="button" className="knapp" onClick={onFortsett}>
            {t.fortsett}
          </button>
        </div>
      )}
    </section>
  );
}

function Tellelinje({ telling }: { telling: Telling }) {
  const t = tekst.vaktpost;
  const andel = arvakenhet(telling);
  const treffsikker = presisjon(telling);
  return (
    <div className="vakt-telling" role="status">
      {UTFALL.map((u) => (
        <span key={u} className={`vakt-teller ${u}`} title={t.utfallHjelp[u]}>
          <strong>{telling[u]}</strong> {t.utfall[u].toLowerCase()}
        </span>
      ))}
      {(andel !== null || treffsikker !== null) && (
        <span className="vakt-andeler">
          {andel !== null && (
            <span className="vakt-teller" title={t.arvakenhetHjelp}>
              {t.arvakenhet} <strong>{prosent(andel)}</strong>
            </span>
          )}
          {treffsikker !== null && (
            <span className="vakt-teller" title={t.presisjonHjelp}>
              {t.presisjon} <strong>{prosent(treffsikker)}</strong>
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function Oppsummering({
  stige,
  elo,
  tempo,
  telling,
  oyeblikk,
  parti,
  valgt,
  onVelg,
}: {
  stige: Stigeparti | null;
  elo: number;
  tempo: Tempo;
  telling: Telling;
  oyeblikk: Oyeblikk[];
  parti: ReturnType<typeof useVaktparti>;
  valgt: number | null;
  onVelg: (valgt: number | null) => void;
}) {
  const t = tekst.vaktpost;
  const s = sammendrag([utfallAv(oyeblikk)]);
  // Stigen etter partiet regnes ut av partiene før og dette, så den ikke venter på at partiet er lagret.
  const etter = useMemo(
    () => (stige ? stigen([...stige.partier, { ...utfallAv(oyeblikk), elo, tempo, stige: true }], stige.start) : null),
    [stige, oyeblikk, elo, tempo],
  );
  return (
    <section className="kort vakt-oppsummering">
      <h2>{t.oppsummering}</h2>
      {parti.slutt && <p className="dempet">{t.slutt[parti.slutt]}</p>}
      <Sammendragstall s={s} />
      <p>{UTFALL.filter((u) => telling[u] > 0).map((u) => t.antall[u](telling[u])).join(' · ')}</p>
      {stige && etter && <Stigeendring for_={stige.for_} etter={etter} />}
      {oyeblikk.length === 0 ? (
        <p className="dempet">{t.ingenOyeblikk}</p>
      ) : (
        <>
          <h3 className="liten-tittel vakt-underoverskrift">{t.oyeblikk}</h3>
          <ul className="vakt-oyeblikk">
            <li>
              <button type="button" aria-current={valgt === null ? 'true' : undefined} onClick={() => onVelg(null)}>
                {t.sluttstilling}
              </button>
            </li>
            {oyeblikk.map((o, n) => {
              const fen = parti.fens[o.i];
              const spilt = parti.trekk[o.i];
              return (
                <li key={n}>
                  <button type="button" aria-current={valgt === n ? 'true' : undefined} onClick={() => onVelg(n)}>
                    <span className="notasjon">
                      {t.stilling(stilling(fen).fullmoves, hvitITrekket(fen))} {spilt ? t.san(spilt.san) : ''}
                    </span>
                    <span className={`vakt-lapp ${o.utfall}`}>{t.utfall[o.utfall]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

/** Årvåkenhet og presisjon som store tall, og sjanser og trusler hver for seg. */
function Sammendragstall({ s }: { s: ReturnType<typeof sammendrag> }) {
  const t = tekst.vaktpost;
  if (s.arvakenhet === null && s.presisjon === null) return null;
  return (
    <>
      <div className="vakt-tall">
        <p title={t.arvakenhetHjelp}>
          <span>{s.arvakenhet === null ? '–' : prosent(s.arvakenhet)}</span>
          {t.arvakenhet}
        </p>
        <p title={t.presisjonHjelp}>
          <span>{s.presisjon === null ? '–' : prosent(s.presisjon)}</span>
          {t.presisjon}
        </p>
      </div>
      {s.kritiske > 0 && (
        <ul className="vakt-arter">
          {(['sjanse', 'trussel'] as const).map((art) => {
            const andel = art === 'sjanse' ? s.sjanser : s.trusler;
            const antall = art === 'sjanse' ? s.antallSjanser : s.antallTrusler;
            return (
              <li key={art} title={t.artHjelp[art]}>
                <span>{t.arterFlertall[art]}</span>
                <span className="vakt-art-stolpe" style={{ '--andel': andel ?? 0 } as CSSProperties} aria-hidden="true" />
                <span className="vakt-art-tall">{andel === null ? '–' : t.settAv(Math.round(andel * antall), antall)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/** En grad på stigen som en liten medalje. Kronen har en krone over. `vunnet`: ellers er den bare omrisset. */
function Medalje({ grad, vunnet, storrelse = 32 }: { grad: Grad; vunnet: boolean; storrelse?: number }) {
  return (
    <svg
      className={`vakt-medalje grad-${grad}${vunnet ? ' vunnet' : ''}`}
      viewBox="0 0 40 40"
      width={storrelse}
      height={storrelse}
      aria-hidden="true"
    >
      <circle className="vakt-medalje-ring" cx="20" cy="23" r="14" />
      <circle className="vakt-medalje-flate" cx="20" cy="23" r="9.5" />
      {grad === 'krone' && <path className="vakt-medalje-krone" d="M11 9 L13 2 L17 6 L20 0.5 L23 6 L27 2 L29 9 Z" />}
    </svg>
  );
}

/** En måler mot et krav: hvor langt brukeren er kommet, med en strek der kravet går. */
function Kravmaler({ navn, verdi, mal, hjelp }: { navn: string; verdi: number | null; mal: number; hjelp: string }) {
  const t = tekst.vaktpost;
  const nadd = verdi !== null && verdi >= mal;
  return (
    <div className={`vakt-krav${nadd ? ' nadd' : ''}`} title={hjelp}>
      <span>{navn}</span>
      <span
        className="vakt-krav-stolpe"
        role="meter"
        aria-label={navn}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round((verdi ?? 0) * 100)}
        aria-valuetext={t.malt(verdi, mal)}
        style={{ '--andel': verdi ?? 0, '--mal': mal } as CSSProperties}
      />
      <span className="vakt-krav-tall">{t.malt(verdi, mal)}</span>
    </div>
  );
}

/** Hvor langt brukeren er kommet mot graden: årvåkenhet og presisjon mot kravet, og partiene som trengs. */
function Fremdrift({ stand }: { stand: Stigestand }) {
  const t = tekst.vaktpost;
  const { vindu, krav } = stand;
  return (
    <div className="vakt-fremdrift">
      <Kravmaler navn={t.arvakenhet} verdi={vindu.arvakenhet} mal={krav.arvakenhet} hjelp={t.arvakenhetHjelp} />
      <Kravmaler navn={t.presisjon} verdi={vindu.presisjon} mal={krav.presisjon} hjelp={t.presisjonHjelp} />
      {!stand.avgjort && (
        <p className="dempet vakt-hjelp">
          {t.partierPaTrinnet(vindu.partier, STIGE_PARTIER)} · {t.kritiskePaTrinnet(vindu.kritiske, STIGE_KRITISKE)}
        </p>
      )}
    </div>
  );
}

const paToppen = (s: Stigestand) => s.elo >= MAKS_ELO && s.beste[s.elo] === 'krone';

/** **Stigen** på oppsettsiden: ratingen, gradene på den, og hvor langt det er til neste. */
function Stigekort({ stand }: { stand: Stigestand }) {
  const t = tekst.vaktpost;
  const vunnet = stand.beste[stand.elo];
  const tempo = t.tempoer[stand.tempo];
  return (
    <section className="vakt-stige" aria-label={t.stigen}>
      <div className="vakt-stige-topp">
        <p className="vakt-stige-elo">
          <span>{stand.elo}</span>
          {t.rating}
        </p>
        <ol className="vakt-grader">
          {GRADER.map((grad) => {
            const er = (vunnet ? GRADER.indexOf(vunnet) : -1) >= GRADER.indexOf(grad);
            return (
              <li key={grad} className={grad === stand.grad && !paToppen(stand) ? 'aktiv' : undefined}>
                <Medalje grad={grad} vunnet={er} />
                <span>{t.grader[grad]}</span>
              </li>
            );
          })}
        </ol>
      </div>
      {paToppen(stand) ? (
        <p>{t.toppen}</p>
      ) : (
        <>
          <p className="vakt-stige-neste">
            {t.motGrad(t.grader[stand.grad], tempo)}
            {stand.grad === 'krone' && stand.elo < MAKS_ELO && ` · ${t.kroneGir(stand.elo + STIGE_STEG)}`}
          </p>
          <Fremdrift stand={stand} />
          <p className="dempet vakt-hjelp">
            {t.stigeKrav(stand.krav.arvakenhet, stand.krav.presisjon, STIGE_PARTIER, STIGE_KRITISKE, STIGE_NED)}
          </p>
        </>
      )}
    </section>
  );
}

/** Hva partiet gjorde med stigen: en ny grad, ett trinn ned, eller hvor langt det er igjen. */
function Stigeendring({ for_, etter }: { for_: Stigestand; etter: Stigestand }) {
  const t = tekst.vaktpost;
  const e = endring(for_, etter);
  const neste = t.nesteParti(etter.elo, t.grader[etter.grad], t.tempoer[etter.tempo]);
  if (e?.slag === 'opp')
    return (
      <div className="vakt-stigeendring opp" role="status">
        <Medalje grad={e.grad} vunnet storrelse={56} />
        <div>
          <p className="stikk">{t.nyGrad}</p>
          <p className="vakt-stigeendring-tittel">{t.gradIRating(t.grader[e.grad], e.elo)}</p>
          {!paToppen(etter) && <p className="dempet">{neste}</p>}
        </div>
      </div>
    );
  if (e?.slag === 'ned')
    return (
      <div className="vakt-stigeendring ned" role="status">
        <div>
          <p className="stikk">{t.nedTrinn}</p>
          <p className="dempet">{t.nedForklaring(etter.elo, t.grader[etter.grad], t.tempoer[etter.tempo])}</p>
        </div>
      </div>
    );
  if (paToppen(etter)) return null;
  return (
    <div className="vakt-stigeendring">
      <div>
        <p className="stikk">{t.stigen}</p>
        <p className="vakt-stige-neste">{t.motGrad(t.grader[etter.grad], t.tempoer[etter.tempo])}</p>
        <Fremdrift stand={etter} />
      </div>
    </div>
  );
}

/** **Vaktboka**: sammendraget av de siste partiene, og de siste partiene rad for rad. */
function Vaktbok({ partier }: { partier: Lagretparti[] }) {
  const t = tekst.vaktpost;
  if (partier.length === 0) return null;
  const siste = partier.slice(-VAKTBOK_SAMMENDRAG);
  const s = sammendrag(siste);
  return (
    <section className="kort vakt-vaktbok">
      <h2>{t.vaktbok}</h2>
      <p className="dempet vakt-hjelp">{t.vaktbokHjelp(siste.length)}</p>
      <Sammendragstall s={s} />
      <h3 className="liten-tittel vakt-underoverskrift">{t.sistePartier}</h3>
      <table className="vakt-logg">
        <thead>
          <tr>
            <th scope="col">{t.dato}</th>
            <th scope="col">{t.rating}</th>
            <th scope="col">{t.tempo}</th>
            <th scope="col">{t.arvakenhet}</th>
            <th scope="col">{t.presisjon}</th>
          </tr>
        </thead>
        <tbody>
          {partier
            .slice(-VAKTBOK_RADER)
            .reverse()
            .map((p) => {
              const r = sammendrag([p]);
              return (
                <tr key={p.id}>
                  <td>
                    {t.dag(p.tid)}
                    {p.slutt === null && <span className="dempet"> · {t.avbrutt}</span>}
                  </td>
                  <td>{p.elo}</td>
                  <td>{t.tempoer[p.tempo]}</td>
                  <td>{r.arvakenhet === null ? '–' : prosent(r.arvakenhet)}</td>
                  <td>{r.presisjon === null ? '–' : prosent(r.presisjon)}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </section>
  );
}

/** Trekkene som er spilt så langt. De kritiske stillingene brukeren stoppet i eller gikk forbi, er merket. */
function Trekkliste({ trekk, oyeblikk }: { trekk: Partitrekk[]; oyeblikk: Oyeblikk[] }) {
  const t = tekst.vaktpost;
  const liste = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = liste.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [trekk.length]);
  if (trekk.length === 0) return null;
  const merke = new Map(oyeblikk.map((o) => [o.i, o.utfall]));
  return (
    <ol ref={liste} className="vakt-trekkliste notasjon" aria-label={t.trekkliste}>
      {trekk.map((tr, n) => (
        <li key={n} className={merke.get(n)}>
          {(tr.farge === 'white' || n === 0) && (
            <span className="vakt-nummer">
              {tr.nummer}
              {tr.farge === 'white' ? '.' : '…'}
            </span>
          )}
          {t.san(tr.san)}
        </li>
      ))}
    </ol>
  );
}
