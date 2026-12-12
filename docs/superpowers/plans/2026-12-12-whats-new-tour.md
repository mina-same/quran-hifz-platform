# «ما الجديد» intro + guided walk — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the slide-deck popup with a ~3 s branded intro followed by a spotlight walk over the real dashboard and sidebar.

**Architecture:** A small `tour/` module under `quran/pages/admin/dashboard/`: seen-state helpers, step data, an intro layer, a spotlight layer that measures `[data-tour="…"]` elements, and an orchestrator mounted by `AdminDashboard`. Existing components only gain `data-tour` attributes (and the sidebar a «جديد» dot).

**Tech Stack:** React 19 + TypeScript, Tailwind v4 + tw-animate-css, existing Nd* components, Tabler webfont icons.

**Spec:** `docs/superpowers/specs/2026-12-12-whats-new-tour-design.md`

## Global Constraints
- Web, new-design branch only; admin portal (admins + supervisors). RTL, light + dark.
- Supervisors (`readOnly`) skip the «المسودات» stop and the transfer line.
- Auto-open once per user per browser; key `qh_whats_new_2026_12b:<userId>` (bumped so everyone sees the new tour).
- Respect `prefers-reduced-motion` (no curtain, glide or count-up).
- The web app has **no test runner**; each task is verified with `npx tsc --noEmit` (only the 2 known sitemap errors allowed) and a Vite compile check (`curl` → 200).

## Review Focus
1. A target element missing (e.g. «مهام اليوم» tile not rendered) → that stop shows as a centred card, never a crash or an invisible spotlight.
2. Phone width (sidebar hidden) → sidebar stops spotlight the menu button (`data-tour="menu"`), caption names the item.
3. Page scrolled or window resized mid-tour → spotlight and caption follow the element.
4. Target below the fold → it is scrolled into view before the spotlight lands.
5. Closing in any way (Esc, «تخطي», last step) → marks seen, removes the «جديد» dot, restores scrolling/focus.

---

### Task 1: Seen-state + markers + «جديد» dot

**Files:**
- Create: `quran-hifz/src/quran/pages/admin/dashboard/tour/seen.ts`
- Modify: `quran-hifz/src/redesign/components/layout.tsx` (nav item button: `data-tour={item.id}`)
- Modify: `quran-hifz/src/quran/components/Topbar.tsx` (menu button: `data-tour="menu"`)
- Modify: `quran-hifz/src/quran/components/Sidebar.tsx` (dot on `drafts` while unseen)
- Modify: `quran-hifz/src/quran/pages/admin/AdminDashboard.tsx` (`data-tour="period"`, `"cards"`, `"whatsnew"`; remove TEMP floating button)
- Modify: `quran-hifz/src/quran/pages/admin/dashboard/OverviewBento.tsx` (`data-tour="tasks"` on the «مهام اليوم» tile, via a wrapper if NdBentoTile drops props)

**Interfaces — Produces:**
- `shouldShowWhatsNew(userId?: string): boolean`
- `markWhatsNewSeen(userId: string): void` — sets the key and dispatches `window` event `"qh:whats-new-seen"`
- `useWhatsNewSeen(userId?: string): boolean` — re-renders on that event

- [ ] Implement `seen.ts`; Sidebar maps `cfg.nav` adding `dot: true` to `drafts` when `!useWhatsNewSeen(user?.id)` (admin portal only).
- [ ] Add the markers listed above.
- [ ] Verify: tsc clean; Vite 200 for touched files.
- [ ] Commit `feat(tour): data-tour markers, seen state, «جديد» dot`.

### Task 2: Step data

**Files:** Create `.../dashboard/tour/steps.ts`

**Interfaces — Produces:**
`type TourStep = { target: string; icon: string; title: string; body: string; adminOnly?: boolean; navItem?: string }`
`function tourSteps(readOnly: boolean): TourStep[]` — the 8 stops of the spec in order (period, cards, tasks, students, reports, kpis, drafts[adminOnly], whatsnew); `navItem` set for sidebar stops (used for the phone fallback caption «من القائمة: <label>»). Supervisor body for «إدارة الطلاب» omits the transfer sentence.

- [ ] Write the file (Arabic copy from the spec's stop list).
- [ ] tsc clean. Commit with Task 3.

### Task 3: Intro layer

**Files:** Create `.../dashboard/tour/TourIntro.tsx`

**Interfaces — Produces:** `TourIntro({ onStart, onSkip }: { onStart(): void; onSkip(): void })`

- Fixed full-screen layer `bg-deeper`, radial `--nd-deep-glow` glow, `NdLoader`-style arch (`NdLogo` symbol + `animate-arch-rise` once), headline «تصميم جديد لمنصة التحفيظ», subtitle «واجهة أوضح وأسرع — ودقيقة واحدة تعرّفك على كل جديد», buttons «ابدأ الجولة» / «تخطي». On start: curtain exit (clip-path circle shrink, 700 ms, new `--animate-tour-curtain` keyframe in `redesign/tokens.css`), then `onStart`. Esc = skip. Reduced motion: no curtain.
- [ ] Implement; tsc; Vite 200; commit `feat(tour): branded intro`.

### Task 4: Spotlight walk + ending + orchestrator

**Files:**
- Create: `.../dashboard/tour/TourSpotlight.tsx`
- Rewrite: `.../dashboard/WhatsNewTour.tsx` (orchestrator; old slide deck removed)
- Modify: `AdminDashboard.tsx` (props unchanged: `userId`, `readOnly`, `open`, `onOpenChange`)

**Interfaces:**
- Consumes: Task 1 `markWhatsNewSeen`, Task 2 `tourSteps`, Task 3 `TourIntro`
- Produces: `WhatsNewTour({ userId, readOnly, open, onOpenChange })` (same as today); `TourSpotlight({ steps, onDone }: { steps: TourStep[]; onDone(): void })`

- Spotlight: resolve target = `[data-tour=step.target]` if visible (non-zero rect), else `[data-tour="menu"]` when `step.navItem`, else none → centred card. `scrollIntoView({block:"center"})` then measure; re-measure on `scroll` (capture) / `resize` / rAF while moving. Hole = absolutely positioned rounded div (padding 8 px) with `box-shadow: 0 0 0 9999px rgb(0 0 0 / .62)` + gold ring, `transition: all 450ms var(--ease-brand)`. Caption card (max-w 340 px) placed below target if room, else above, else beside (left of sidebar items in RTL); clamped 12 px inside viewport; enters with fade+slide. Dots, «السابق / التالي / تخطي», ArrowLeft = next, ArrowRight = prev, Esc = done. Focus moves to «التالي».
- Ending: after last step, centred card with gold sparkle burst (12 CSS-animated sparks) + «ابدأ الاستخدام» → `onDone`.
- Orchestrator: `open` → phase `intro` → `walk` → `end`; any close → `markWhatsNewSeen(userId)` + `onOpenChange(false)`.
- [ ] Implement; tsc clean; Vite 200 for all tour files.
- [ ] Manual check list for the user (no browser access here): desktop light/dark, phone width, supervisor, reduced motion.
- [ ] Commit `feat(tour): spotlight walk and ending replace the slide deck`.
