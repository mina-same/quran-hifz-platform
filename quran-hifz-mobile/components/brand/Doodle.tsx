import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/* ── Empty-state doodles ──────────────────────────────────────
 * Port of the web's quran-hifz/src/redesign/components/doodles.tsx (same
 * paths): round ink strokes in the brand colour, a solid gold offset shadow,
 * small motion marks. Keep the two files in step. */

export type DoodleName =
  | 'search' | 'people' | 'calendar' | 'clipboard' | 'chart' | 'message'
  | 'book' | 'award' | 'mic' | 'mosque' | 'box';

type C = { ink: string; paper: string; shadow: string; gold: string; moon: string };

const ink = (c: C, w = 4.5) => ({ fill: 'none', stroke: c.ink, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });
const paper = (c: C, w = 4.5) => ({ ...ink(c, w), fill: c.paper });
const shadow = (c: C) => ({ fill: c.shadow, transform: 'translate(6 6)' });

function Sparks({ c, x, y, flip }: { c: C; x: number; y: number; flip?: boolean }) {
  const s = flip ? -1 : 1;
  return (
    <G {...ink(c, 3)}>
      <Path d={`M${x} ${y} l${7 * s} -7`} />
      <Path d={`M${x + 4 * s} ${y + 9} l${10 * s} -2`} />
      <Path d={`M${x - 6 * s} ${y - 4} l${1 * s} -10`} />
    </G>
  );
}
function Squiggle({ c, x, y }: { c: C; x: number; y: number }) {
  return <Path {...ink(c, 2.5)} d={`M${x} ${y} c4 -8 12 -2 6 4 c-6 6 4 10 8 2`} />;
}

const MESSAGE_PATH = 'M42 28 h76 a10 10 0 0 1 10 10 v34 a10 10 0 0 1 -10 10 h-44 l-16 15 v-15 h-16 a10 10 0 0 1 -10 -10 v-34 a10 10 0 0 1 10 -10z';
const BOOK_PATH = 'M80 72 q-18 -12 -40 -5 v-36 q22 -7 40 5 q18 -12 40 -5 v36 q-22 -7 -40 5z';
const STAR_PATH = 'M80 16 l11 22 l24 3 l-18 17 l5 24 l-22 -12 l-22 12 l5 -24 l-18 -17 l24 -3z';

export const DOODLES: Record<DoodleName, (c: C) => ReactNode> = {
  search: (c) => (
    <>
      <Path d="M96 80 l22 22" stroke={c.ink} strokeWidth={11} strokeLinecap="round" />
      <Path d="M100 84 l14 14" stroke={c.gold} strokeWidth={3} strokeDasharray="3 5" strokeLinecap="round" />
      <Circle cx="72" cy="56" r="30" {...shadow(c)} />
      <Circle cx="72" cy="56" r="30" {...paper(c)} />
      <Path {...ink(c, 2.5)} d="M60 42 l9 9 -7 7 12 7 M69 51 l10 -4" />
      <Sparks c={c} x={112} y={26} />
      <Squiggle c={c} x={30} y={90} />
    </>
  ),
  people: (c) => (
    <>
      <Circle cx="80" cy="40" r="15" {...ink(c)} strokeDasharray="6 7" />
      <Path {...ink(c)} strokeDasharray="6 7" d="M52 84 q28 -38 56 0" />
      <Rect x="44" y="82" width="72" height="20" rx="10" {...shadow(c)} />
      <Rect x="44" y="82" width="72" height="20" rx="10" {...paper(c)} />
      <Path {...ink(c)} d="M114 22 q8 -9 15 -1 q4 8 -7 13 v6" />
      <Circle cx="122" cy="48" r="2.5" fill={c.ink} />
      <Sparks c={c} x={34} y={34} flip />
    </>
  ),
  calendar: (c) => (
    <>
      <Rect x="42" y="26" width="72" height="72" rx="9" {...shadow(c)} />
      <Rect x="42" y="26" width="72" height="72" rx="9" {...paper(c)} />
      <Path d="M42 44 v-9 a9 9 0 0 1 9 -9 h54 a9 9 0 0 1 9 9 v9z" fill={c.ink} />
      <Path {...ink(c)} d="M60 18 v16 M96 18 v16" />
      <G fill={c.ink}>
        {[56, 72, 88].flatMap((y) => [58, 78].map((x) => <Circle key={`${x}-${y}`} cx={x} cy={y} r="3" />))}
      </G>
      <Path {...ink(c, 3)} d="M93 82 l10 10 M103 82 l-10 10" />
      <Path {...paper(c, 3)} d="M120 40 l16 -4 l3 14 l-4 -2 l-3 3 l-3 -3 l-4 3 z" />
      <Squiggle c={c} x={24} y={92} />
    </>
  ),
  clipboard: (c) => (
    <>
      <Rect x="48" y="24" width="64" height="82" rx="9" {...shadow(c)} />
      <Rect x="48" y="24" width="64" height="82" rx="9" {...paper(c)} />
      <Rect x="64" y="16" width="32" height="14" rx="5" fill={c.ink} />
      {[48, 66, 84].map((y) => (
        <G key={y}>
          <Rect x="60" y={y - 5} width="10" height="10" rx="2.5" {...ink(c, 3)} />
          <Path {...ink(c, 3)} strokeDasharray="7 6" d={`M78 ${y} h22`} />
        </G>
      ))}
      <Sparks c={c} x={122} y={30} />
      <Squiggle c={c} x={26} y={84} />
    </>
  ),
  chart: (c) => (
    <>
      {[{ x: 56, h: 18 }, { x: 78, h: 34 }, { x: 100, h: 10 }].map((b) => (
        <G key={b.x}>
          <Rect x={b.x} y={94 - b.h} width="16" height={b.h} rx="3" {...shadow(c)} />
          <Rect x={b.x} y={94 - b.h} width="16" height={b.h} rx="3" {...paper(c)} />
        </G>
      ))}
      <Path {...ink(c)} d="M42 20 v76 h86" />
      <Path {...ink(c, 3)} strokeDasharray="6 6" d="M52 50 q14 -10 26 0 t26 0 t20 -4" />
      <Sparks c={c} x={120} y={28} />
      <Squiggle c={c} x={22} y={40} />
    </>
  ),
  message: (c) => (
    <>
      <Path {...shadow(c)} d={MESSAGE_PATH} />
      <Path {...paper(c)} d={MESSAGE_PATH} />
      <G fill={c.ink}><Circle cx="62" cy="55" r="4" /><Circle cx="80" cy="55" r="4" /><Circle cx="98" cy="55" r="4" /></G>
      <Path {...ink(c, 2.5)} d="M126 12 h8 l-8 9 h8 M140 4 h5 l-5 6 h5" />
      <Squiggle c={c} x={20} y={20} />
    </>
  ),
  book: (c) => (
    <>
      {/* Open mushaf on a رحل (book stand) */}
      <Path {...ink(c, 5)} d="M54 108 L106 70 M106 108 L54 70" />
      <Path {...shadow(c)} d={BOOK_PATH} />
      <Path {...paper(c)} d={BOOK_PATH} />
      <Path {...ink(c)} d="M80 36 v36" />
      <Path {...ink(c, 2.5)} strokeDasharray="5 5" d="M48 42 q12 -3 24 2 M48 52 q12 -3 24 2 M88 44 q12 -5 24 -2 M88 54 q12 -5 24 -2" />
      <G {...ink(c, 3)}><Path d="M80 18 v-8" /><Path d="M64 22 l-4 -6" /><Path d="M96 22 l4 -6" /></G>
    </>
  ),
  award: (c) => (
    <>
      <Path {...ink(c)} d="M66 78 l-8 30 l10 -6 l6 9 l6 -30 M94 78 l8 30 l-10 -6 l-6 9 l-6 -30" />
      <Path {...shadow(c)} d={STAR_PATH} />
      <Path {...paper(c)} d={STAR_PATH} />
      <Circle cx="80" cy="50" r="7" fill={c.ink} />
      <Sparks c={c} x={126} y={22} />
      <Sparks c={c} x={34} y={22} flip />
    </>
  ),
  mic: (c) => (
    <>
      <Rect x="66" y="16" width="28" height="50" rx="14" {...shadow(c)} />
      <Rect x="66" y="16" width="28" height="50" rx="14" {...paper(c)} />
      <Path {...ink(c, 3)} d="M72 32 h16 M72 42 h16 M72 52 h16" />
      <Path {...ink(c)} d="M54 50 v4 a26 26 0 0 0 52 0 v-4 M80 80 v16 M64 98 h32" />
      <Path {...ink(c, 3)} strokeDasharray="4 6" d="M40 30 q-10 18 0 36 M120 30 q10 18 0 36" />
      <Path {...ink(c, 3)} d="M28 24 q-14 26 0 52 M132 24 q14 26 0 52" opacity={0.5} />
    </>
  ),
  mosque: (c) => (
    <>
      <Path {...shadow(c)} d="M46 62 h68 v40 h-68z M54 62 q0 -30 26 -38 q26 8 26 38z" />
      <Path {...paper(c)} d="M54 62 q0 -30 26 -38 q26 8 26 38z" />
      <Rect x="46" y="62" width="68" height="40" {...paper(c)} />
      <Path d="M72 102 v-16 a8 8 0 0 1 16 0 v16z" fill={c.ink} />
      <Path {...ink(c)} d="M80 24 v-8" />
      <Path d="M84 8 a6 6 0 1 0 0 10 a5 5 0 1 1 0 -10z" fill={c.moon} />
      <Rect x="120" y="44" width="12" height="58" {...paper(c)} />
      <Path {...paper(c)} d="M120 44 l6 -16 l6 16z" />
      <Squiggle c={c} x={22} y={86} />
      <Sparks c={c} x={34} y={30} flip />
    </>
  ),
  box: (c) => (
    <>
      <Path {...shadow(c)} d="M44 58 h72 v42 h-72z" />
      <Path {...paper(c)} d="M44 58 h72 v42 h-72z" />
      <Path {...paper(c)} d="M44 58 l-14 -18 h40 l10 18z" />
      <Path {...paper(c)} d="M116 58 l14 -18 h-40 l-10 18z" />
      <Path {...ink(c, 3)} strokeDasharray="6 6" d="M62 80 h36" />
      <Sparks c={c} x={124} y={22} />
      <Squiggle c={c} x={20} y={22} />
    </>
  ),
};

/** A web empty-state doodle, 96pt tall (web `h-24`). */
export default function Doodle({ name, height = 96 }: { name: DoodleName; height?: number }) {
  const theme = useAppTheme();
  const g = theme.goldScale;
  const dark = theme.mode === 'dark';
  const c: C = {
    ink: dark ? g[200] : theme.brand,
    paper: theme.card,
    shadow: dark ? 'rgba(201,177,131,0.4)' : g[300],
    gold: g[300],
    moon: g[400],
  };
  return (
    // Decorative (web: aria-hidden). The a11y props live on a View — on web the
    // Svg would forward them to the DOM <svg> and React warns.
    <View testID={`doodle-${name}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg viewBox="0 0 160 120" width={(height * 160) / 120} height={height}>
        {DOODLES[name](c)}
      </Svg>
    </View>
  );
}
