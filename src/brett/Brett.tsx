import { useEffect, useRef } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { DrawBrushes, DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import './brett.css';

type Props = {
  fen: string;
  /** hvilken farge som står nederst */
  nederst: 'white' | 'black';
  iTrekket: 'white' | 'black';
  /** lovlige trekk for den som er i trekket; utelates når brettet ikke skal kunne betjenes */
  lovlige?: Map<string, string[]>;
  sisteTrekk?: [string, string];
  /**
   * `styrke` fra 0 til 1: hvor tykk og tydelig pilen tegnes. Utelatt gir en vanlig pil. `farge`: grønn
   * for et godt trekk (som standard), rød for en feil, messing for å fremheve et trekk, blå for det
   * motstanderen truer med.
   */
  piler?: Pil[];
  /** felt som fremheves, f.eks. brikken et hint peker på */
  markerte?: string[];
  onTrekk?: (fra: string, til: string) => void;
  /** økes for å tegne stillingen på nytt selv om den er uendret, f.eks. etter et avvist trekk */
  versjon?: number;
};

export type Pil = { fra: string; til: string; styrke?: number; farge?: Pilfarge };
export type Pilfarge = 'god' | 'feil' | 'fremhevet' | 'trussel';

// Pilene tegnes i SVG, der CSS-variablene ikke når inn, så fargene står her. Grønt og rødt er
// --aksent og --feil fra det lyse temaet, messing er --messing og blått er --obs (docs/design.md).
const FARGER: Record<Pilfarge, string> = { god: '#15781B', feil: '#ad2a1c', fremhevet: '#b0801f', trussel: '#1f5a80' };
/** Chessground bruker nøkkelen til id-en på pilhodet, så den må være ulik for hver farge. */
const NOKLER: Record<Pilfarge, string> = { god: 'g', feil: 'r', fremhevet: 'm', trussel: 't' };

// Piler med styrke tegnes med en av ti pensler per farge, fra svak til tydelig. Nøklene er bokstaver,
// fordi chessground setter linjebredden som tall bak nøkkelen.
const STYRKER = 'abcdefghij';
const pensel = (styrke: number, farge: Pilfarge) => `${farge}-${STYRKER[Math.round(Math.min(Math.max(styrke, 0), 1) * 9)]}`;
// Chessground fletter disse inn i sine egne pensler, så standardpenslene trengs ikke her.
const pensler = Object.fromEntries(
  (Object.keys(FARGER) as Pilfarge[]).flatMap((farge) =>
    [...STYRKER].map((k, i) => [
      `${farge}-${k}`,
      { key: `${NOKLER[farge]}${k}`, color: FARGER[farge], opacity: 0.3 + (0.7 * i) / 9, lineWidth: 10 },
    ]),
  ),
) as unknown as DrawBrushes;
// Pilhodet vokser med linjebredden, så på et trekk til nabofeltet (d2–d3) dekker et tykt hode hele
// feltet. Korte piler tegnes derfor tynnere, og den tykkeste pilen er smalere enn chessground sin.
const avstand = (fra: string, til: string) =>
  Math.max(Math.abs(fra.charCodeAt(0) - til.charCodeAt(0)), Math.abs(fra.charCodeAt(1) - til.charCodeAt(1)));
const bredde = (p: Pil) =>
  Math.round((4 + 7 * (p.styrke ?? 0.8)) * (avstand(p.fra, p.til) <= 1 ? 0.7 : 1));
const pil = (p: Pil): DrawShape => ({
  orig: p.fra as Key,
  dest: p.til as Key,
  brush: pensel(p.styrke ?? 1, p.farge ?? 'god'),
  modifiers: { lineWidth: bredde(p) },
});

/** Det felles sjakkbrettet. Verktøyet bestemmer hva som vises og hva et trekk betyr. */
export function Brett({ fen, nederst, iTrekket, lovlige, sisteTrekk, piler, markerte, onTrekk, versjon }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const trekk = useRef(onTrekk);
  trekk.current = onTrekk;

  useEffect(() => {
    api.current = Chessground(element.current!, {
      animation: { duration: 180 },
      movable: { free: false, events: { after: (fra, til) => trekk.current?.(fra, til) } },
      premovable: { enabled: false },
      drawable: { enabled: false, brushes: pensler },
    });
    return () => api.current?.destroy();
  }, []);

  useEffect(() => {
    api.current?.set({
      fen,
      orientation: nederst,
      turnColor: iTrekket,
      lastMove: sisteTrekk as Key[] | undefined,
      highlight: { custom: new Map((markerte ?? []).map((k) => [k as Key, 'markert'])) },
      movable: {
        color: lovlige ? iTrekket : undefined,
        dests: (lovlige ?? new Map()) as Map<Key, Key[]>,
      },
    });
    // De svakeste tegnes først, så de tydeligste ligger øverst der pilene krysser hverandre.
    api.current?.setAutoShapes(
      [...(piler ?? [])].sort((a, b) => (a.styrke ?? 1) - (b.styrke ?? 1)).map(pil),
    );
  }, [fen, nederst, iTrekket, lovlige, sisteTrekk, piler, markerte, versjon]);

  return (
    <div className="brett">
      <div ref={element} />
    </div>
  );
}
