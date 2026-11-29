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
  /** `styrke` fra 0 til 1: hvor tykk og tydelig pilen tegnes. Utelatt gir en vanlig pil. */
  piler?: { fra: string; til: string; styrke?: number }[];
  onTrekk?: (fra: string, til: string) => void;
  /** økes for å tegne stillingen på nytt selv om den er uendret, f.eks. etter et avvist trekk */
  versjon?: number;
};

// Piler med styrke tegnes med en av ti pensler fra svak til tydelig grønn. Nøklene er bokstaver,
// fordi chessground setter linjebredden som tall bak nøkkelen.
const STYRKER = 'abcdefghij';
const pensel = (styrke: number) => `styrke-${STYRKER[Math.round(Math.min(Math.max(styrke, 0), 1) * 9)]}`;
// Chessground fletter disse inn i sine egne pensler, så standardpenslene trengs ikke her.
const pensler = Object.fromEntries(
  [...STYRKER].map((k, i) => [`styrke-${k}`, { key: `s${k}`, color: '#15781B', opacity: 0.3 + (0.7 * i) / 9, lineWidth: 10 }]),
) as unknown as DrawBrushes;
const pil = (p: { fra: string; til: string; styrke?: number }): DrawShape =>
  p.styrke === undefined
    ? { orig: p.fra as Key, dest: p.til as Key, brush: 'green' }
    : { orig: p.fra as Key, dest: p.til as Key, brush: pensel(p.styrke), modifiers: { lineWidth: 4 + 12 * p.styrke } };

/** Det felles sjakkbrettet. Verktøyet bestemmer hva som vises og hva et trekk betyr. */
export function Brett({ fen, nederst, iTrekket, lovlige, sisteTrekk, piler, onTrekk, versjon }: Props) {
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
      movable: {
        color: lovlige ? iTrekket : undefined,
        dests: (lovlige ?? new Map()) as Map<Key, Key[]>,
      },
    });
    // De svakeste tegnes først, så de tydeligste ligger øverst der pilene krysser hverandre.
    api.current?.setAutoShapes(
      [...(piler ?? [])].sort((a, b) => (a.styrke ?? 1) - (b.styrke ?? 1)).map(pil),
    );
  }, [fen, nederst, iTrekket, lovlige, sisteTrekk, piler, versjon]);

  return (
    <div className="brett">
      <div ref={element} />
    </div>
  );
}
