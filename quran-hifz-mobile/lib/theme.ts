export type ThemeMode = 'light' | 'dark';

/*
 * تحفيظ العماير brand — the SAME values as the web app
 * (quran-hifz/src/redesign/theme.css + tokens.css). Change them there first.
 * Brand guide: Pantone 19-1725 burgundy (#582c36) / 14-1026 gold (#c9b183).
 */

/** Brand scales (mode-independent) — verbatim from tokens.css. */
const burgundy = {
  50: '#f8f1f2', 100: '#efe0e3', 200: '#dcc0c6', 300: '#c096a0', 400: '#9c6875',
  500: '#7e4655', 600: '#6a3743', 700: '#582c36', 800: '#47222b', 900: '#381a21', 950: '#2e1419',
} as const;
const goldScale = {
  50: '#fbf8f2', 100: '#f4ede0', 200: '#e9dcc2', 300: '#dac8a3', 400: '#c9b183',
  500: '#b59868', 600: '#9a7d52', 700: '#7c6443', 800: '#5f4d35', 900: '#3f3424',
} as const;

const base = {
  burgundy,
  goldScale,
  paper: '#faf7f2',

  /** Gold-400 — the accent on burgundy / dark surfaces in both modes. */
  gold:       goldScale[400],

  // Surfaces (mode-independent)
  white:      '#FFFFFF',

  // Shape (web: --radius 0.875rem; buttons/inputs rounded-xl; tiles rounded-2xl)
  radius:   14,
  radiusSm: 12,
  radiusLg: 16,
  radiusFull: 999,

  // Spacing scale
  space: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  pagePadding: 16,
  sidebarW:    260,

  // Typography scale (font sizes — kept separate from the `text` color token below)
  fontSize: {
    xs: 11,
    sm: 12,
    base: 13,
    md: 14,
    lg: 16,
    xl: 20,
    xxl: 28,
  },

  // Elevation (web cards are flat; keep shadows soft and warm)
  shadow: {
    sm: { shadowColor: '#2e1419', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 },
    md: { shadowColor: '#2e1419', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
    lg: { shadowColor: '#2e1419', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 6 },
  },

  // Font families — Almarai, as on the web (Android ignores fontWeight with
  // custom fonts, so weight is chosen by family; <Text weight> does it).
  fontLight:      'Almarai_300Light',
  fontRegular:    'Almarai_400Regular',
  fontBold:       'Almarai_700Bold',
  fontExtraBold:  'Almarai_800ExtraBold',
  fontQuran:      'Amiri_400Regular',
  fontQuranBold:  'Amiri_700Bold',
  /** Legacy names → Almarai (removed in the final sweep). */
  fontCairo:      'Almarai_400Regular',
  fontCairoBold:  'Almarai_700Bold',
  fontAmiri:      'Amiri_400Regular',
  fontAmiriBold:  'Amiri_700Bold',
} as const;

/** Builds the mode map from the web's semantic values, then derives the legacy names. */
function surfaces(v: {
  background: string; foreground: string; card: string; primary: string; primaryFg: string;
  secondary: string; secondaryFg: string; muted: string; mutedFg: string; accent: string;
  destructive: string; border: string; input: string; ring: string;
  brand: string; brandSoft: string; goldInk: string; surface2: string;
  success: string; successSoft: string; warning: string; warningSoft: string;
  danger: string; dangerSoft: string; info: string; infoSoft: string;
  deep: string; deeper: string; deepGlow: string; liftGlow: string;
  series: readonly [string, string, string, string];
  seq: readonly [string, string, string, string];
  grid: string; overlay: string; greenLight: string; goldBorder: string;
  /** Legacy fill behind WHITE text (old screens): must stay dark enough for white in both modes. */
  fillOnWhite: string;
}) {
  /** 40% alpha of a #rrggbb colour — status chip borders. */
  const a40 = (hex: string) => `${hex}66`;
  return {
    // ── Web semantic tokens (use these in new code) ──
    primary: v.primary,
    primaryFg: v.primaryFg,
    secondary: v.secondary,
    secondaryFg: v.secondaryFg,
    muted: v.muted,
    mutedFg: v.mutedFg,
    accent: v.accent,
    destructive: v.destructive,
    input: v.input,
    ring: v.ring,
    brand: v.brand,
    brandSoft: v.brandSoft,
    goldInk: v.goldInk,
    surface2: v.surface2,
    success: v.success,
    successSoft: v.successSoft,
    warning: v.warning,
    warningSoft: v.warningSoft,
    danger: v.danger,
    dangerSoft: v.dangerSoft,
    info: v.info,
    infoSoft: v.infoSoft,
    /** Hero / feature / header bands: burgundy in light, deep wine in dark. */
    deep: v.deep,
    deeper: v.deeper,
    deepGlow: v.deepGlow,
    liftGlow: v.liftGlow,
    /** Chart palette (validated on the web with the dataviz checker). */
    series: v.series,
    seq: v.seq,
    grid: v.grid,

    // ── Surfaces ──
    bg:         v.background,
    card:       v.card,
    /** Recessed surface inside a card: table headers, chip rows, inset panels. */
    cardAlt:    v.surface2,
    /** Field fill for TextInput/Select. */
    inputBg:    v.card,
    /** Scrim behind modals and sheets. */
    overlay:    v.overlay,
    text:       v.foreground,
    textMuted:  v.mutedFg,
    /** Text on `deep` bands. */
    textLight:  'rgba(251,248,242,0.85)',
    textFaint:  'rgba(251,248,242,0.5)',
    border:         v.border,
    dividerOnGreen: 'rgba(201,177,131,0.15)',

    // ── Legacy names (aliases of the brand; removed in the final sweep) ──
    green:       v.primary,
    greenDark:   v.primary,
    greenLight:  v.greenLight,
    /** Legacy brand fill behind `theme.white` text. In dark mode `primary` is
     *  gold (it pairs with dark text), so this stays a burgundy white can sit on. */
    greenAccent: v.fillOnWhite,
    /** Pull-to-refresh spinner ink, drawn straight on `bg`. */
    spinner:     v.primary,
    brown:       v.goldInk,
    red:         v.danger,
    blue:        v.info,
    amber:       v.warning,
    cream:      v.secondary,
    greenPale:  v.brandSoft,
    goldPale:   v.secondary,
    redPale:    v.dangerSoft,
    bluePale:   v.infoSoft,
    amberPale:  v.warningSoft,
    redBorder:  a40(v.danger),

    /** Semantic bg/border/text triples shared by Badge, Alert and every status chip. */
    tone: {
      green: { bg: v.successSoft, border: a40(v.success), text: v.success },
      gold:  { bg: v.secondary,   border: v.goldBorder,   text: v.goldInk },
      red:   { bg: v.dangerSoft,  border: a40(v.danger),  text: v.danger },
      blue:  { bg: v.infoSoft,    border: a40(v.info),    text: v.info },
      gray:  { bg: v.muted,       border: v.border,       text: v.mutedFg },
    },
  };
}

/** theme.css `html:has(.nd-root)` */
const lightSurfaces = surfaces({
  background: '#faf7f2', foreground: '#2a171c', card: '#ffffff',
  primary: '#582c36', primaryFg: '#fbf8f2',
  secondary: '#f4ede0', secondaryFg: '#5f4d35',
  muted: '#f3ede4', mutedFg: '#76605f', accent: '#f4ede0', destructive: '#a3323a',
  border: '#ebe2d4', input: '#ddd0bd', ring: '#c9b183',
  brand: '#582c36', brandSoft: '#f8f1f2', goldInk: '#7c6443', surface2: '#f6f1e8',
  success: '#3f6b4a', successSoft: '#e8f0e9', warning: '#a86a12', warningSoft: '#fbf0dc',
  danger: '#a3323a', dangerSoft: '#f9e6e7', info: '#3c5a7a', infoSoft: '#e6edf4',
  deep: '#47222b', deeper: '#2e1419', deepGlow: '#582c36', liftGlow: '#7a4250',
  series: ['#93384f', '#c08a1e', '#3a6fc0', '#13907a'],
  seq: ['#d2b277', '#b8934c', '#957130', '#6e5420'],
  grid: '#ece5da',
  overlay: 'rgba(46,20,25,0.45)',
  greenLight: burgundy[500],
  goldBorder: goldScale[300],
  fillOnWhite: '#582c36',
});

/** theme.css `html.dark:has(.nd-root)` — wine-black. */
const darkSurfaces = surfaces({
  background: '#1b1013', foreground: '#f2efe9', card: '#26171b',
  primary: '#c9b183', primaryFg: '#1b1013',
  secondary: '#3a2a24', secondaryFg: '#e9dcc2',
  muted: '#2e1d22', mutedFg: '#bba9a8', accent: '#35222a', destructive: '#e58b91',
  border: '#3e2a30', input: '#4d363d', ring: '#c9b183',
  brand: '#dac8a3', brandSoft: '#3a2229', goldInk: '#dac8a3', surface2: '#301e23',
  success: '#8dbb98', successSoft: '#22302a', warning: '#e0ad5c', warningSoft: '#3a2f1f',
  danger: '#e58b91', dangerSoft: '#3a2427', info: '#9ab8d6', infoSoft: '#232d3a',
  deep: '#3d1d26', deeper: '#36161e', deepGlow: '#4f2430', liftGlow: '#62303c',
  series: ['#d06781', '#c4922c', '#6890d8', '#2aa087'],
  seq: ['#6b5427', '#8e6e31', '#b48b3c', '#dcb66a'],
  grid: '#3e2a30',
  overlay: 'rgba(0,0,0,0.65)',
  greenLight: goldScale[300],
  goldBorder: goldScale[700],
  fillOnWhite: burgundy[500],
});

export function buildTheme(mode: ThemeMode) {
  return {
    ...base,
    ...(mode === 'dark' ? darkSurfaces : lightSurfaces),
  };
}

export type Theme = ReturnType<typeof buildTheme>;

/**
 * There is deliberately NO module-level `theme` export.
 *
 * A `const theme = buildTheme('light')` frozen at import time is what broke dark
 * mode across the app: a component that read it inside a module-scope
 * `StyleSheet.create({...})` baked the LIGHT surfaces into its styles once, at
 * first import, and no amount of toggling the mode could ever repaint it — which
 * is why cards, sheets and inputs stayed white in dark mode.
 *
 * Read colours through `useAppTheme()` instead, and build the sheet inside the
 * component so it rebuilds when the mode flips:
 *
 *   const theme = useAppTheme();
 *   const styles = useMemo(() => StyleSheet.create({ ... }), [theme]);
 *
 * Only mode-independent constants (`textStart` / `textEnd` below) may be imported
 * at module scope.
 */

/**
 * Text alignment under this app's forced RTL (`I18nManager.forceRTL(true)` in
 * app/_layout.tsx).
 *
 * React Native swaps left/right **text** alignment whenever the view's layout
 * direction is RTL — see `effectiveParagraphStyle` in
 * node_modules/react-native/Libraries/Text/RCTTextAttributes.mm, which turns
 * NSTextAlignmentRight into NSTextAlignmentLeft and vice versa. So on a <Text>,
 * `textAlign: 'right'` renders visually LEFT: the exact opposite of how it reads.
 * Leaving it off is no better — an unset alignment resolves visually left here too.
 *
 * Use these tokens on <Text> styles instead of a literal. components/ui/Text.tsx
 * already applies `textStart` to every <Text> in the app, so a style only needs
 * one of these when it wants something other than the default.
 *
 * <TextInput> does NOT get the swap (its alignment is applied to the native field
 * directly) — keep writing `textAlign: 'right'` there, as FormInput/FormTextarea do.
 */
export const textStart = 'left' as const;  // visually RIGHT — where an Arabic line starts
export const textEnd = 'right' as const;   // visually LEFT — where an Arabic line ends
