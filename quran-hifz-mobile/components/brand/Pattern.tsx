import { StyleSheet } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Pattern as SvgPattern, Rect } from 'react-native-svg';
import { PATTERN_PATHS, PATTERN_VIEWBOX } from './patternPaths';

export { PATTERN_PATHS };

const [, , VB_W, VB_H] = PATTERN_VIEWBOX.split(' ').map(Number);

/**
 * The brand's repeating pattern, tiled over its parent at low opacity — the
 * same texture the web puts behind the portal screen and dark hero bands
 * (`bg-[url(/brand/pattern-horizontal.svg)] bg-[length:140px] opacity-[0.05]`).
 * Absolutely fills the parent; put it first so content draws on top.
 */
export default function Pattern({ opacity = 0.05, tile = 140 }: { opacity?: number; tile?: number }) {
  const scale = tile / VB_W;
  return (
    <Svg testID="brand-pattern" pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]} width="100%" height="100%">
      <Defs>
        <ClipPath id="nd-tile">
          <Rect width={VB_W} height={VB_H} />
        </ClipPath>
        <SvgPattern id="nd-pattern" patternUnits="userSpaceOnUse" width={tile} height={VB_H * scale}>
          <G scale={scale} clipPath="url(#nd-tile)">
            {PATTERN_PATHS.map((d, i) => (
              <Path key={i} d={d} fill="#c7ac87" />
            ))}
          </G>
        </SvgPattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#nd-pattern)" />
    </Svg>
  );
}
