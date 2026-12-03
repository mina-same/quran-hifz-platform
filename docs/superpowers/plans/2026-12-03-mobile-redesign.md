# Tahfiz Mobile App Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Expo app (`quran-hifz-mobile`) the same تحفيظ العماير design as the redesigned web app (`quran-hifz`, branch `new-design`): the same brand colours, font, logo and component look, and the same content on every page, laid out for a phone.

**Architecture:** Four layers, in this order. (1) **Brand on day one:** rewrite `lib/theme.ts` with the web's token values while keeping every old key name as an alias (`green` → brand burgundy, `gold` → gold-400 …), swap Cairo for Almarai, ship the official logo files. Every screen already reads colours through `useAppTheme()` (≈1,900 token reads, only 8 files with raw hex), so all ~65 screens change colour and type with no page edits. (2) **Primitives:** re-implement `components/ui/*` and `components/forms/*` to look like the web's `Nd*` components *with their existing props*, so callers compile unchanged. (3) **Shell + public screens:** tab bars, "المزيد" sheet (the phone version of `NdSidebar`), a shared screen header (`NdTopbar`), login/onboarding/lock screens. (4) **Pages, portal by portal:** for each screen, open the matching web page, list its sections, and make the phone screen show the same sections, in the new components. Hooks, queries, API calls and store logic never change.

**Tech Stack:** Expo SDK 56, React Native 0.85, expo-router 56, NativeWind 4 + Tailwind 3, `@tabler/icons-react-native`, react-native-svg, Reanimated 4, `@gorhom/bottom-sheet`, Jest (`jest-expo`).

**Spec (the design to copy — read before every task):**
- Tokens: `quran-hifz/src/redesign/theme.css` (light + wine-black dark values) and `quran-hifz/src/redesign/tokens.css` (burgundy/gold scales, `arch-top`, `arch-rise` loader).
- Components: `quran-hifz/src/redesign/components/*.tsx` (`NdButton`, `NdCard`, `NdBentoTile`, `NdStatsRow`, `NdLogo`, `NdLoader`, `NdLoginPage`, `NdPortalScreen`, `NdSidebar`, …).
- Page content: `quran-hifz/src/quran/pages/**` and `quran-hifz/src/quran/router/pageRegistry.ts`.
- Live preview to compare against: web dev server `/components`, `/components/landing`, `/components/login`.
- Logo files: `quran-hifz/public/brand/*.png` (official artwork).

## Global Constraints

- Branch `new-design` (monorepo root `tahfiz.alamayr-quran.org.sa`). Never push without asking; never rewrite pushed history.
- **No behaviour change:** hooks, query keys, mutations, store actions, navigation targets, validation and permissions stay as they are; only JSX structure and styles change. If a screen needs a logic change to match the web, stop and ask. Exception: Task 13 adds the screens the web has and mobile lacks.
- Arabic, RTL (`I18nManager.forceRTL`). Use `textStart`/`textEnd` from `lib/theme.ts` on `<Text>`, never a literal `'right'` (RN swaps it under RTL); `<TextInput>` keeps `textAlign: 'right'`.
- Colours only through `useAppTheme()` tokens; no raw hex outside `lib/theme.ts` and `components/brand/*`. Build styles inside the component (`useMemo(() => StyleSheet.create(...), [theme])`) — no module-scope theme (see the note in `lib/theme.ts`).
- Dark mode = the existing `usePortalStore` `themeMode`; it must look like the web's wine-black theme.
- Logo rule (brand guide, same as `NdLogo`): never recolour, stretch, rotate or add effects; only height is set; gold artwork on burgundy/dark backgrounds, colour artwork on light.
- Mobile bar from `.wolf/cerebrum.md`: no wide multi-column tables on the phone — wide data goes into a bottom sheet of compact cards behind a `SheetTriggerRow`. "Like web" means same sections and fields, re-laid out for a phone, not a copy of the desktop grid.
- Copy stays as it is today unless the web page's copy differs — then the web copy wins (it is the spec).
- `.wolf/cerebrum.md` rules apply: UTC-only date maths; never run `npm run seed` (shared Atlas DB). Verification against the shared DB is read-only: open screens, never tap save/delete/send.
- Read `https://docs.expo.dev/versions/v56.0.0/` before using any Expo API you have not used in this repo (`quran-hifz-mobile/AGENTS.md`).
- Disk is nearly full: screenshots go to the scratchpad, never into the repo.

## Review Focus

1. **Long real names** (four-part Arabic names, masjid and track titles) in badges, list rows, tab labels, the header and stat tiles: must truncate (`numberOfLines`) or wrap, never push a row past the screen. Owning test: every page task's screenshot step at 360pt width (Android small) with a real long-name account.
2. **Dark mode surfaces:** pastel tints left in light values glow white in dark (the bug `lib/theme.ts` already warns about). Owning test: Task 1's `theme.test.ts` asserts every key exists in both modes and that no dark surface equals its light value; every page task screenshots dark mode.
3. **Font weights on Android:** Android ignores `fontWeight` with custom fonts — bold text silently renders regular unless the *family* changes. Owning test: Task 2's `Text` test asserts `weight="bold"` resolves to `Almarai_700Bold`, and Task 2's screenshot step checks headings on Android.
4. **Loading, empty and error states:** each screen shows skeleton/loader while fetching, empty text when a list is empty, and an error alert with retry. All three must use the new look. Owning test: each page task captures one screenshot with the API stopped (error) and one on an account with no data (empty) where one exists.
5. **Keyboard + bottom sheets:** forms inside the restyled `BottomSheet` must keep the focused field and the footer button above the keyboard and the home indicator. Owning test: Task 5 opens `admin/parents` add-parent sheet on iOS and Android and types in the last field.

---

## File Map

| File | Responsibility |
|---|---|
| `lib/theme.ts` | Brand token values (light + dark), old key names kept as aliases, new keys added |
| `lib/theme.test.ts` (new) | Token completeness + dark/light difference + alias mapping |
| `tailwind.config.js` | Same colours/fonts for NativeWind classes |
| `app/_layout.tsx` | Loads Almarai + Amiri, drops Cairo |
| `components/ui/Text.tsx` | Default family Almarai; `weight` prop → family |
| `assets/brand/*.png` (new) | Official logo files copied from `quran-hifz/public/brand` |
| `components/brand/{Logo,Loader,ArchCard,Pattern}.tsx` (new) | `NdLogo`, `NdLoader`, arch-top shape, background pattern |
| `app.json` | Icon, splash, adaptive-icon and notification colours → brand |
| `components/ui/*.tsx`, `components/forms/*.tsx` | Same exports and props; look of the matching `Nd*` |
| `components/ui/{Avatar,Empty,Segmented,InfoRow,SparkStat}.tsx` (new) | Phone versions of `NdAvatar`, `NdEmpty`, `NdSegmented`, `NdInfoRow`, `NdSparkStat` |
| `components/layout/{ScreenHeader,useTabBarOptions,MoreSheet}.tsx` | `NdTopbar` and `NdSidebar` for the phone |
| `app/(portal)/*/_layout.tsx` | Tab bars via `useTabBarOptions()` |
| `app/{index,onboarding}.tsx`, `components/domain/{BiometricLockScreen,ChildSelector}.tsx` | Public screens in the new look |
| `app/(portal)/**`, `components/domain/**` | Page markup → new components, content matched to the web page |
| `scripts/brand-check.mjs` (new) | Fails on raw hex outside allowed files, any `Cairo` reference, any `theme.green*`/`greenPale` use after Task 14 |

---

### Task 1: Brand tokens

**Files:**
- Modify: `quran-hifz-mobile/lib/theme.ts`, `quran-hifz-mobile/tailwind.config.js`
- Test: `quran-hifz-mobile/lib/theme.test.ts`

**Interfaces:**
- Produces: `buildTheme(mode)` returns every key it returns today **plus** these new keys (later tasks use only the new names; old names are aliases until Task 14 removes them):
  - Scales (mode-independent, in `base`): `burgundy: {50…950}`, `goldScale: {50…900}` — values verbatim from `tokens.css` (`burgundy[700] = '#582c36'`, `goldScale[400] = '#c9b183'`).
  - Semantic (in light/dark maps, values verbatim from `theme.css` light / `html.dark` blocks): `primary`, `primaryFg`, `secondary`, `secondaryFg`, `muted`, `mutedFg`, `accent`, `destructive`, `input`, `ring`, `brand`, `brandSoft`, `goldInk`, `surface2`, `success`, `successSoft`, `warning`, `warningSoft`, `danger`, `dangerSoft`, `info`, `infoSoft`, `deep`, `deeper`, `deepGlow`, `series: [4]`, `seq: [4]`, `grid`.
  - Radius: `radius: 14` (web `--radius: 0.875rem`), `radiusSm: 12` (buttons/inputs), `radiusLg: 16` (tiles, `rounded-2xl`), `radiusFull: 999`.
- Alias mapping (old key → new value), both modes: `bg` → background, `card` → card, `cardAlt` → `surface2`, `inputBg` → card, `text` → foreground, `textMuted` → `mutedFg`, `border` → border, `green`/`greenDark`/`greenAccent` → `primary` (light `#582c36`, dark `#c9b183`), `greenLight` → `burgundy[500]` light / `goldScale[300]` dark, `gold` → `goldScale[400]`, `brown` → `goldInk`, `red` → `danger`, `blue` → `info`, `amber` → `warning`, `spinner` → `primary`, `greenPale` → `brandSoft`, `goldPale`/`cream` → `secondary`, `redPale` → `dangerSoft`, `bluePale` → `infoSoft`, `amberPale` → `warningSoft`, `tone.green` → `{bg: successSoft, border: success@40%, text: success}`, `tone.gold` → `{secondary, goldScale[300], goldInk}`, `tone.red` → danger triple, `tone.blue` → info triple, `tone.gray` → `{muted, border, mutedFg}`. `white` stays `#FFFFFF`; `dividerOnGreen` → `rgba(201,177,131,0.15)`.

- [ ] **Step 1: Write the failing test** `lib/theme.test.ts`:
  - `test('light primary is brand burgundy')`: `expect(buildTheme('light').primary).toBe('#582c36')`; `expect(buildTheme('light').green).toBe('#582c36')`.
  - `test('dark is wine-black')`: `buildTheme('dark').bg === '#1b1013'`, `.card === '#26171b'`, `.primary === '#c9b183'`.
  - `test('every key exists in both modes')`: `Object.keys(light).sort()` equals `Object.keys(dark).sort()`.
  - `test('no dark surface reuses its light value')`: for `bg, card, cardAlt, inputBg, text, border, brandSoft, surface2, successSoft, warningSoft, dangerSoft, infoSoft, greenPale, goldPale, cream` — dark !== light.
  - `test('tailwind config matches theme')`: `require('../tailwind.config.js').theme.extend.colors.burgundy[700] === '#582c36'`.
- [ ] **Step 2:** `npx jest lib/theme.test.ts` → FAIL (primary undefined).
- [ ] **Step 3:** Implement the keys and aliases above in `lib/theme.ts`; keep the existing doc comments (they explain the dark-mode trap and `textStart`). In `tailwind.config.js` replace `green/gold/brown` with `burgundy`, `gold` (scale), `paper: '#faf7f2'`, and radii `card: '16px'`, `btn: '12px'`.
- [ ] **Step 4:** `npx jest lib/theme.test.ts` → PASS; `npx tsc --noEmit` → no new errors.
- [ ] **Step 5:** Run the app on the iOS simulator (`npx expo run:ios`, see "Before you start"), log in as each role, screenshot `dashboard` light + dark to the scratchpad. Expected: burgundy/gold everywhere, dark mode wine-black, nothing white-on-white.
- [ ] **Step 6:** Commit `redesign(mobile): brand tokens`.

### Task 2: Typography

**Files:**
- Modify: `quran-hifz-mobile/package.json` (add `@expo-google-fonts/almarai`, remove `@expo-google-fonts/cairo` in Task 14), `app/_layout.tsx`, `components/ui/Text.tsx`, `lib/theme.ts`
- Test: `components/ui/Text.test.tsx`

**Interfaces:**
- Produces: theme keys `fontLight: 'Almarai_300Light'`, `fontRegular: 'Almarai_400Regular'`, `fontBold: 'Almarai_700Bold'`, `fontExtraBold: 'Almarai_800ExtraBold'`, `fontQuran: 'Amiri_400Regular'`, `fontQuranBold: 'Amiri_700Bold'`. Aliases: `fontCairo` → `fontRegular`, `fontCairoBold` → `fontBold`, `fontAmiri*` unchanged.
- Produces: `<Text weight?: 'light' | 'regular' | 'bold' | 'extrabold'>` (default `regular`) — picks the family; any `fontWeight` in a passed style is dropped on Android.
- Type scale (web sizes → phone): body 14/line 24 (web `line-height: 1.8`), small 12, caption 11, section title 16 extrabold, screen title 20 extrabold, stat number 26 extrabold (`NdStatsRow`), hero 28. Put these in `theme.fontSize` (replace values, keep keys `xs…xxl`: 11, 12, 13, 14, 16, 20, 28).

- [ ] **Step 1: Write the failing test:** render `<Text weight="bold">x</Text>` and assert the flattened style has `fontFamily: 'Almarai_700Bold'`; render `<Text style={{fontWeight:'700'}}>` with `weight="extrabold"` and assert family `Almarai_800ExtraBold`.
- [ ] **Step 2:** `npx jest components/ui/Text.test.tsx` → FAIL.
- [ ] **Step 3:** `npx expo install @expo-google-fonts/almarai`; load the four Almarai weights + Amiri in `app/_layout.tsx` `useFonts` (Cairo dropped from the load); implement `weight` in `Text.tsx` keeping its existing `textStart` default.
- [ ] **Step 4:** Test → PASS. `grep -rn "fontWeight" app components | wc -l` — note the count; each page task converts its own `fontWeight` uses to `weight`.
- [ ] **Step 5:** Simulator + Android emulator screenshot of `student/dashboard`: headings visibly bold on both.
- [ ] **Step 6:** Commit `redesign(mobile): Almarai typography`.

### Task 3: Logo, loader, app icon and splash

**Files:**
- Create: `assets/brand/{logo-horizontal-color,logo-horizontal-gold,logo-stacked-color,symbol-color,symbol-gold}.png` (byte copies of `quran-hifz/public/brand/*`), `assets/brand/pattern-horizontal.svg`, `components/brand/Logo.tsx`, `components/brand/Loader.tsx`, `components/brand/ArchCard.tsx`, `components/brand/Pattern.tsx`
- Modify: `app.json`, `assets/icon.png`, `assets/android-icon-*.png`, `assets/splash-icon.png`, `lib/reportLogo.ts` (PDF logo → brand logo)
- Test: `components/brand/Logo.test.tsx`

**Interfaces:**
- Produces: `Logo({ variant?: 'horizontal'|'stacked'|'symbol' = 'horizontal', tone?: 'color'|'gold' = 'color', height?: number = 48 })` — `expo-image`, width = height × aspect (horizontal 1414/480, stacked 583/900, symbol 537/600), `accessibilityLabel="جمعية تحفيظ القرآن بالعماير"` except symbol. Stacked has colour only (as on web).
- Produces: `Loader({ size?: number = 40, tone?: 'color'|'gold' })` — symbol rising from its base, 2.4s loop (clip from bottom 100%→0, opacity 0→1 by 15%, hold 55–80%, fade out), easing `Easing.bezier(0.22,1,0.36,1)`; without `tone`: colour in light, gold in dark; reduce-motion → opacity pulse. Replaces `ActivityIndicator` full-screen loaders.
- Produces: `ArchCard({ children, style, archHeight?: number = 88 })` — the mihrab arch top (`borderTopLeftRadius`/`borderTopRightRadius` = half width, measured with `onLayout`, capped by `archHeight`), the one signature shape; used only on login, portal/onboarding cards and the feature tile.
- Produces: `Pattern({ opacity?: number = 0.05 })` — repeating `pattern-horizontal.svg` via `react-native-svg`, absolutely filling its parent (for `deep` backgrounds).

- [ ] **Step 1: Write the failing test:** `Logo` with `height={30}` horizontal → style width ≈ `30*1414/480` (±1); `tone="gold"` → source is the gold file; `variant="symbol"` has no accessibility label.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement the four components.
- [ ] **Step 4:** `app.json`: icon = symbol-color on `#faf7f2` 1024² (generate with `sips`/ImageMagick into `assets/icon.png`); adaptive icon background `#582c36`, foreground = symbol-gold with 30% safe padding, monochrome = symbol silhouette; splash background `#47222b` (`deep`) with `./assets/brand/symbol-gold.png`, `imageWidth: 120` (gold artwork on burgundy, per the logo rule); notification `color: '#582c36'`; `userInterfaceStyle: 'automatic'`; keep the app name (cerebrum: «المنصة التعليمية لجمعية التحفيظ بالعماير»).
- [ ] **Step 5:** Test → PASS. Replace every full-screen `ActivityIndicator` (`grep -rn "ActivityIndicator" app components`) with `Loader`; keep small inline button spinners as `ActivityIndicator color={theme.primaryFg}`.
- [ ] **Step 6:** `npx expo prebuild --clean` is needed for icon/splash — **ask the user first** (it rewrites `ios/` and `android/`; `release.jks` signing must survive). After approval: build, screenshot cold start (splash) and home-screen icon.
- [ ] **Step 7:** Commit `redesign(mobile): brand logo, loader, icon and splash`.

### Task 4: Core primitives

**Files:** Modify `components/ui/{Button,IconButton,Badge,Card,CardHeader,Tile,StatBox,StatsRow,ProgressBar,AyahBar,Alert,ScopeTabs,Skeleton,Pressable}.tsx`. Create `components/ui/{Avatar,Empty,Segmented,InfoRow,SparkStat}.tsx`. Test: `components/ui/primitives.test.tsx`.

**Interfaces:**
- Consumes: Task 1 tokens, Task 2 `Text weight`, Task 3 `Logo`.
- Produces: every existing export and prop unchanged (callers compile with zero edits), plus:
  - `Button` gains `variant: 'primary'|'gold'|'outline'|'ghost'|'danger'` (old variant names map: `green`/`default` → primary, `secondary` → outline). Height 44 (sm 36), radius 12, primary = `primary`/`primaryFg`, gold = `goldScale[400]`/`burgundy[950]`, outline = 1px `input` border + `brand` text, ghost = `mutedFg` text, danger = `dangerSoft`/`danger`. Pressed: opacity 0.85 + scale 0.98.
  - `Badge` tones `green|gold|blue|red|brown|gray` (existing) + `brand|success|warning|danger|info` → soft bg + ink text, radius full, 12px bold.
  - `Card`: `card` bg, 1px `border`, radius 16, padding 20, no shadow (web cards are flat). `CardHeader`: 16 extrabold title + optional Tabler icon in `goldInk`.
  - `Tile` (= `NdBentoTile`): props `label, icon, feature, badge, children`; `feature` = `deep` bg, gold text, `symbol-gold` watermark at 12% bottom-left.
  - `StatsRow` (= `NdStatsRow`): 2-column grid; each stat = icon chip 32 (radius 8, tone soft bg) + 13 bold muted label + 26 extrabold number (`fontVariant: ['tabular-nums']`) + optional trend; tones `''|gold|blue|red|info|danger|success` as `STAT_TONE` in `primitives.tsx`.
  - `ProgressBar`: track `muted`, fill `brand` (or `goldScale[400]` for `variant="gold"`), height 8, radius full.
  - `AyahBar`: `deep` bg + `Pattern`, Amiri 20 `goldScale[300]` text (as `NdAyahBar`).
  - `Alert` tones `info|success|warning|danger` (+ old `green|gold|red|blue`) → soft bg, 1px tone border at 30%, tone icon.
  - `ScopeTabs` → renders `Segmented({ options: {value,label}[], value, onChange })`: `muted` track, active pill `card` + bold `foreground`, radius 12.
  - `Skeleton`: `muted` → `surface2` shimmer (Reanimated), radius 8.
  - New: `Avatar({ name, size=40 })` initials on `brandSoft`/`brand`; `Empty({ icon, title, hint?, action? })`; `InfoRow({ label, value, icon? })`; `SparkStat({ label, value, data: number[] })` (svg polyline in `series[0]`).

- [ ] **Step 1: Write the failing tests** in `primitives.test.tsx`: `Button variant="gold"` background `#c9b183`; `Badge tone="green"` text = `theme.success`; `StatsRow` with 3 items renders 3 numbers and the `red` tone icon bg = `dangerSoft`; `Tile feature` background = `deep`; `Segmented` press calls `onChange` with the option value.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; `npx tsc --noEmit` zero new errors (proves no caller changed).
- [ ] **Step 5:** Screenshot `student/dashboard`, `teacher/dashboard`, `admin/dashboard` light/dark; compare side-by-side with web `/components` (same tile, stat and badge look).
- [ ] **Step 6:** Commit `redesign(mobile): core primitives`.

### Task 5: Forms, sheets, dialogs, lists

**Files:** Modify `components/forms/{FormGroup,FormInput,FormTextarea,FormSelect,FormDatePicker,DecimalInput}.tsx`, `components/ui/{BottomSheet,ConfirmDialog,CredentialsDialog,Toast,SheetTriggerRow,DataTable,FormPage}.tsx`, `components/domain/{SurahAyahPicker,DaySlider}.tsx`.

**Interfaces:**
- Produces: unchanged exports/props. Look: label 13 bold `foreground` + optional hint `mutedFg`; field height 44, radius 12, 1px `input` border, `card` fill, focused border `ring` (`#c9b183`) 2px; error border + text `danger`. `BottomSheet`: `card` bg, top radius 24, grabber `border`, title 16 extrabold, footer above safe area. `ConfirmDialog` destructive = `Button variant="danger"`. `Toast`: `deep` bg, gold icon, `goldScale[50]` text. `SheetTriggerRow`: `InfoRow` look with chevron. `DataTable` header `surface2`, rows divided by `border`, numbers tabular.

- [ ] **Step 1:** Restyle; keep keyboard handling exactly as today.
- [ ] **Step 2:** `npx tsc --noEmit` clean.
- [ ] **Step 3 (Review Focus 5):** On iOS and Android open `admin/parents` → add-parent sheet, focus the last field, type: field and footer button stay visible above the keyboard; close with swipe; ConfirmDialog on delete appears (cancel it — read-only DB).
- [ ] **Step 4:** Screenshot `admin/student-form`, `teacher/plan-form` top section, light/dark.
- [ ] **Step 5:** Commit `redesign(mobile): forms, sheets and dialogs`.

### Task 6: Data and chart components

**Files:** Modify `components/ui/{Donut,Leaderboard,HonorBoard}.tsx`, `components/domain/ReportChartLine.tsx`. Create `components/ui/{AttendanceCalendar,JuzGrid,GoalRing,Timeline,WeekSchedule,RewardCard,HalqaCard}.tsx`.

**Interfaces:**
- Consumes: `theme.series` / `theme.seq` (web's validated palette — do not invent colours), `Avatar`, `Badge`.
- Produces (phone versions of the web widgets, props mirror the web ones in `charts.tsx`/`heatmap.tsx`/`widgets.tsx`):
  - `AttendanceCalendar({ days: {date: string; status: 'present'|'absent'|'excused'|'late'|null}[], month })` ← `NdAttendanceCalendar`.
  - `JuzGrid({ juz: {n: number; pct: number}[] })` 6×5 grid, fill `seq[0..3]` by pct bucket ← `NdJuzGrid`.
  - `GoalRing({ value, max, label })` ← `NdGoalRing`.
  - `Timeline({ items: {date, title, body?, tone?}[] })` ← `NdTimeline`.
  - `WeekSchedule({ days: {day: string; slots: {time, title}[]}[] })` ← `NdWeekSchedule`.
  - `RewardCard({ title, cost, icon, affordable, onRedeem })` ← `NdRewardCard`.
  - `HalqaCard({ title, subtitle, students, badge?, onPress })` ← `NdHalqaCard`.
  - `Donut` slices default to `series`; `Leaderboard`/`HonorBoard` podium: gold/silver/bronze = `goldScale[400]`, `#b8b8c0`, `goldScale[700]`; rank-1 centred (keep the cerebrum RTL ordering rule: rank by index in the sorted array, not the display array).
- [ ] **Step 1:** Write `components/ui/data.test.tsx`: `JuzGrid` with pct 0/30/60/100 → fills `muted`, `seq[0]`, `seq[2]`, `seq[3]`; `AttendanceCalendar` `absent` cell bg `dangerSoft`; `HonorBoard` puts rank 1 in the middle column.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Screenshot `student/leaderboard`, `teacher/reports`, `admin/reports` light/dark.
- [ ] **Step 6:** Commit `redesign(mobile): data and chart components`.

### Task 7: App shell — header, tab bars, "المزيد" sheet

**Files:** Create `components/layout/ScreenHeader.tsx`, `components/layout/useTabBarOptions.ts`. Modify `components/layout/{MoreSheet,MoreTabButton,iconMap}.ts(x)`, `app/(portal)/{student,teacher,admin,parent}/_layout.tsx`, `lib/constants/portals.ts`.

**Interfaces:**
- Produces: `ScreenHeader({ title: string; icon?: TablerIcon; back?: boolean; actions?: ReactNode; subtitle?: string })` ← `NdTopbar`: height 56 + safe-area top, `card` bg at 92%, bottom 1px `border`, title 18 extrabold (one line, ellipsis), icon chip `brandSoft`/`brand`, back chevron (RTL: `IconChevronRight`) calls `router.back()`.
- Produces: `useTabBarOptions(): BottomTabNavigationOptions` — `tabBarActiveTintColor: theme.brand`, inactive `mutedFg`, bar `card` bg + top `border`, label `fontBold` 11, height 64 + inset, active indicator = 3×24 pill `goldScale[400]` above the icon; badge bg `danger`. All four `_layout.tsx` use it (their current inline `screenOptions` styling is removed; tab lists, `href: null` screens and `MORE_IDS` stay as they are).
- Produces: `MoreSheet` ← `NdSidebar` on a phone: header = `deep` band with `Logo tone="gold" height={36}` + portal badge (`PORTALS[portal].badge`) + `Pattern`; user card (`Avatar` + name + role from `authUser`); nav groups exactly as `PORTALS[portal].nav` groups (group title 11 bold `mutedFg`, rows 48 high with icon chip, `dot` → `danger` dot); footer: theme toggle (`usePortalStore.toggleTheme`) + logout (existing action). `hiddenIds` behaviour unchanged.
- `lib/constants/portals.ts`: nav groups, ids, labels and icons copied from `quran-hifz/src/quran/config/portals.ts` (keep mobile's `desc` and the `settings` id where web says `account`; add the `supervisor` entry so the sheet shows the supervisor badge/groups when `role === 'supervisor'`).

- [ ] **Step 1:** Write `components/layout/shell.test.tsx`: `MoreSheet portal="teacher"` renders every group title from web `PORTALS.teacher.nav` in order; `ScreenHeader back` press calls the mocked `router.back`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Replace each screen's hand-made top header with `ScreenHeader` **only in this task's sweep for the header block** (`grep -rn "SafeAreaView" app/(portal)` lists them; the header is the first `View` under it) — nothing else on the screen changes here.
- [ ] **Step 4:** Run → PASS; tsc clean.
- [ ] **Step 5:** Each role: screenshot tab bar + open "المزيد" (light/dark); tap every row → correct screen; logout works; theme toggle flips.
- [ ] **Step 6:** Commit `redesign(mobile): shell — header, tabs, more sheet`.

### Task 8: Public screens — login, onboarding, lock, child picker

**Files:** Modify `app/index.tsx`, `app/onboarding.tsx`, `components/domain/{BiometricLockScreen,ChildSelector}.tsx`; replace `assets/onboarding/{1,2,3}.png` usage.

**Interfaces:**
- Consumes: `Logo`, `ArchCard`, `Pattern`, `Loader`, `Button`, `FormInput`.
- Login ← `NdLoginPage` (`quran-hifz/src/redesign/components/auth.tsx`): `deep` → `deeper` radial background + `Pattern`, gold horizontal logo (height 56), Amiri basmala in `goldScale[300]`, one `ArchCard` (card bg) holding title «تسجيل الدخول», email + password (show/hide) fields, primary submit, theme toggle top-left. Keep `onSubmit`, `ApiError` mapping, `sessionExpired` alert and parent child-selector flow byte-for-byte. Do **not** add the web's design-only "forgot password/OTP" stages.
- Onboarding ← the web landing (`quran-hifz/src/quran/pages/LandingPage.tsx` content arrays): 3 slides = hero (platform name + tagline from `NdLandingHero` usage), portal features (4 arch cards from `NdPortalFeatures`, one per portal), steps (`NdSteps` copy). Images → `ArchCard` with Tabler icon + gold chip instead of the old PNGs. Pager logic and `hasOnboarded` handling unchanged.
- Lock screen: `deep` bg, gold symbol, biometric button gold.
- ChildSelector: `HalqaCard`-style rows with `Avatar`.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Logged-out flow on iOS + Android, 360pt and 430pt widths, light/dark: onboarding → login; wrong password → Arabic error shown; parent login → child picker → parent dashboard; background app with biometric on → lock screen.
- [ ] **Step 3:** Delete `assets/onboarding/*.png` if unreferenced (`grep -rn "onboarding/" app components`).
- [ ] **Step 4:** Commit `redesign(mobile): login, onboarding, lock screen`.

### Tasks 9–12: Pages, portal by portal (same content as the web)

Every page in these tasks follows the same steps. Rule: change JSX/styles only, and the screen ends up with **the same sections, fields, actions and empty/error states as its web page**.

- [ ] **Step 1 — Parity list:** open the web page (column 3), write in the commit body a checklist of its sections top to bottom (title, every card/tile, every stat, every action button, every filter, every dialog/sheet). Mark each: ✅ already on mobile / ➕ missing / ✏️ different copy.
- [ ] **Step 2 — Baseline:** screenshot the mobile screen light + dark to the scratchpad.
- [ ] **Step 3 — Rebuild the layout** with the new components, in the web's section order: hero/feature info → `Tile feature`; stat groups → `StatsRow`; section containers → `Card`; lists → `Card` rows with `Avatar`/`Badge`; wide tables → `SheetTriggerRow` + sheet of compact cards (cerebrum rule); web dropdown menus (`NdActionsMenu`) → `BottomSheet` action list; web modals → `BottomSheet`; web `NdSegmented`/tabs → `Segmented`; loading → `Skeleton`/`Loader`; empty → `Empty`. Every ➕ item whose data already comes from a hook the screen (or `lib/queries/*`) has → add it. A ➕ item that needs a new query or endpoint → stop and list it for the user (do not add API calls silently). ✏️ → use the web copy.
- [ ] **Step 4 — Verify:** `npx tsc --noEmit` clean; iOS 430pt + Android 360pt, light + dark; long-name account (Review Focus 1); API stopped → error state with retry; tap each action up to the confirm step and cancel (read-only DB).
- [ ] **Step 5 — Commit** `redesign(mobile/<portal>): <screens>` with the parity checklist in the body.

| Task | Mobile screens (`app/(portal)/…`) | Web page = spec (`quran-hifz/src/quran/pages/…`) | Shared domain components finished here |
|---|---|---|---|
| 9 | `student/{dashboard, myhifz, homework, attendance, schedule, tracks, points, leaderboard, store, messages, settings}` | `student/Student{Dashboard,Hifz,Homework,Attendance,Schedule,Tracks,Points,Leaderboard,Store,Messages}.tsx`, `common/AccountSettings.tsx` | `AccountSettingsScreen`, `MessagesScreen`, `ConversationsScreen`, `ThreadScreen`, `ScheduleSheet`, `AudioRecorder` |
| 10 | `parent/{dashboard, timeline, recordings, homework_view, attendance, messages, thread}` | `parent/Parent{Dashboard,Timeline,Recordings,HomeworkView,Attendance}.tsx`, `common/ConversationsPage.tsx` | `ChildSelector` header switch (← `ParentChildSwitch`), `Timeline` |
| 11a | `teacher/{dashboard, tracks, students, homework, grouphomework, recordlesson, dailyreport, messages, thread, settings}` | `teacher/Teacher{Dashboard,Tracks,Students,Homework,GroupHomework,RecordLesson,DailyReport}.tsx` | `ContextCard` (← `ContextPicker`/`NdHalqaCard`), `DailyReportComposer`, `DailyReportCard` (← `NdDailyReportSheet`), `DailyReportPrompt` |
| 11b | `teacher/{attendance, plans, plan-form, plan-detail}` | `teacher/TeacherAttendance.tsx` + `teacher/attendance/*`, `TeacherPlans.tsx`, `TeacherPlanForm.tsx` + `plan-form/*`, `TeacherPlanDetail.tsx` | `EvaluationRoster`, `OpenWardPicker`, `OpenWardLogSheet`, `IndividualPlanPanel`, `PlanStudentPicker`, `PlanStudentScheduleSheet`, `TeacherStudentPlanToggle` |
| 11c | `teacher/{track-detail, reports}` | `TeacherTrackDetail.tsx` + `track-detail/*`, `TeacherReports.tsx`, `common/ReportsDashboard.tsx` + `reports-dashboard/*` | `TrackDetail`, `TrackDetailScheduleSheet`, `TrackStudentsPanel`, `MessageParentsSheet`, `StudentPointsSheet`, `ReportsScreen`, `StudentReportPanel` |
| 12a | `admin/{students, student-form, register, teachers, teacher-form, parents, supervisors}` | `admin/Admin{Students,Register,Teachers,Parents,Supervisors}.tsx` | `AdminDeleteStudentDialog`, `CredentialsDialog` |
| 12b | `admin/{masajid, masjid-form, tracks, track-form, track-detail, plan-form}` | `admin/AdminMasajid.tsx`, `AdminTracks.tsx` + `tracks/*`, `AdminTrackForm.tsx` | `MasjidAccordion` |
| 12c | `admin/{dashboard, kpis, reports, dailyreports, gradechanges, messages}` | `admin/AdminDashboard.tsx` + `dashboard/{OverviewBento,FollowUpStudents,BottomRow}.tsx`, `AdminKpis`, `AdminReports`, `AdminDailyReports`, `AdminGradeChanges` | `PromoReportSection`, `ReportPromoPdfExport` |

Notes for these tasks:
- `admin/*` screens also serve `supervisor` (`app/(portal)/_layout.tsx`); the web hides write actions for supervisor — keep mobile's existing guards and check each screen as a supervisor account too.
- The web dashboards are bento grids (4 columns). On the phone: one `Tile feature` first, then `StatsRow` (2 columns), then one card per remaining tile in the web's order.
- 11b/11c are the largest screens (`plan-form` 1,004 lines, `EvaluationRoster` 734, `TrackDetail` 701): one commit per visible section is fine; if a file passes 500 lines after the change, split it by section like the web did (`plan-form/*`, `attendance/*`, `track-detail/*`) — same folder names.

### Task 13: Screens the web has and mobile lacks

**Files:** Create `components/domain/student-profile/{StudentProfileScreen,ProfileHeader,OverviewTab,HifzTab,AttendanceTab,EvaluationsTab,HomeworkTab}.tsx`, `app/(portal)/teacher/student-profile.tsx`, `app/(portal)/admin/student-profile.tsx`; modify `teacher/_layout.tsx`, `admin/_layout.tsx` (`href: null` screens), the student rows in `teacher/students`, `admin/students`, `TrackStudentsPanel`, `EvaluationRoster` (name → profile link).

**Interfaces:**
- Spec: `quran-hifz/src/quran/pages/common/student-profile/*` (`StudentProfile.tsx`, its 5 tabs, `profileStats.ts`, `useStudentProfileData.ts`) — registered for teacher, admin and supervisor in `pageRegistry.ts`.
- Produces: route `/<teacher|admin>/student-profile?id=<studentId>`; `useStudentProfileData(id)` ported to `lib/queries/studentProfile.ts` using only endpoints the mobile `lib/queries/*` already call (students, attendance, evaluations, homework, hifz); `profileStats.ts` ported as pure `lib/profileStats.ts`.
- Tabs → `Segmented` under a `ProfileHeader` (`Avatar` 64, name, track, badges); `JuzGrid` in the Hifz tab; `AttendanceCalendar` in the attendance tab.

- [ ] **Step 1:** Copy the web `profileStats.ts` tests idea: write `lib/profileStats.test.ts` with the same inputs/expected values as the web's logic (read the web file; assert attendance %, pages memorised, average grade for a fixture of 3 evaluations + 4 attendance rows).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Port `profileStats.ts` → PASS.
- [ ] **Step 4:** Build the screen + routes; link student names from the four places above.
- [ ] **Step 5:** If any web profile section needs an endpoint mobile does not call yet, stop and list it for the user.
- [ ] **Step 6:** Verify as teacher, admin, supervisor; light/dark; 360pt. Commit `feat(mobile): student profile (web parity)`.

### Task 14: Remove legacy names and full sweep

**Files:** Modify `lib/theme.ts` (delete aliases), every file still using an alias, `package.json` (remove `@expo-google-fonts/cairo`), create `scripts/brand-check.mjs`; update `.wolf/anatomy.md`, `.wolf/cerebrum.md` (Decision Log: mobile redesign tokens/aliases), `.wolf/memory.md`.

**Interfaces:**
- Produces: `node scripts/brand-check.mjs` — exits 1 and prints `file:line` for: any `#[0-9a-fA-F]{3,8}` outside `lib/theme.ts`, `components/brand/*`, `tailwind.config.js`; any `Cairo`; any `theme.(green|greenDark|greenLight|greenAccent|greenPale|cream|goldPale|brown|fontCairo|fontCairoBold)`.

- [ ] **Step 1:** Write the script; run it → lists the remaining uses (expected: FAIL).
- [ ] **Step 2:** Rename each remaining alias use to its new key (mapping in Task 1); delete the aliases from `lib/theme.ts`; update `theme.test.ts` (old keys absent).
- [ ] **Step 3:** `node scripts/brand-check.mjs` → exit 0; `npx jest` → all pass; `npx tsc --noEmit` → clean.
- [ ] **Step 4:** Full sweep: every screen of all four portals + supervisor, iOS 430pt + Android 360pt, light + dark, into the scratchpad; spot-compare 1 screen per portal next to its web page at 390px.
- [ ] **Step 5:** `eas build --profile preview` for both platforms — **ask the user first** (uses EAS credits).
- [ ] **Step 6:** Commit `redesign(mobile): remove legacy theme names`; report to the user with before/after screenshots; ask before any push.

---

## Before you start (needs the user)

- **Dependencies:** `quran-hifz-mobile/node_modules` is missing — run `npm install` in `quran-hifz-mobile` (needs network + disk).
- **API server:** `quran-hifz-server` on port 5001 (`npm run dev`) with the shared Atlas DB — browsing only. `.env.local` must point `EXPO_PUBLIC_API_URL` at it (simulator: `http://localhost:5001`, Android emulator: `http://10.0.2.2:5001`).
- **Dev build:** the app uses native modules (secure-store, bottom-sheet, local-authentication), so it runs as a dev client: `npx expo run:ios` / `npx expo run:android`, not Expo Go.
- **Test logins:** one account per role (student, teacher, admin, supervisor, parent) with a long four-part name where possible, given as env vars. The plan never reads `ACCOUNTS.md`.
- **Native rebuild:** Task 3 (icon/splash) needs `expo prebuild --clean` — ask first; back up `android/app` signing config and `release.jks`.
- **Disk space:** native builds need several GB free.
