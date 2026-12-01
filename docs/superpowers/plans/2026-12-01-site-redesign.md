# Tahfiz Web App Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move every screen of the tahfiz web app (`quran-hifz`) to the new تحفيظ العماير design, page by page, using the components already built in `src/redesign/`.

**Architecture:** Three layers, in this order. (1) Turn the brand on app-wide: tokens, font, and a CSS bridge that re-points the old `quran.css` variables and the most-used raw classes at the brand, so all 45 pages change colour and type on day one. (2) Re-implement the ~20 shared `components/common/*` files to render the new `Nd*` components *with their existing props*, so every page that uses them upgrades without page edits. (3) Go portal by portal and replace the remaining hand-written markup in each page with `Nd*` components. Logic, data fetching and API calls never change.

**Tech Stack:** TanStack Start + React 19, Tailwind v4, shadcn/ui (Radix), recharts, Tabler icon font, Playwright (screenshots only).

**Spec:** the approved preview pages — `/components`, `/components/landing`, `/components/login` — and their source in `quran-hifz/src/redesign/` (tokens in `src/redesign/theme.css`, components in `src/redesign/components/*`). Brand values: `plan.md` §A2 of the main site.

## Global Constraints

- Branch `new-design` only. Never push to the branch Lovable is connected to (see `quran-hifz/AGENTS.md`); never rewrite pushed history.
- No behaviour change: hooks, API calls, query keys, state, handlers, validation and permissions stay byte-for-byte; only JSX structure and styling change. If a page needs a logic change to look right, stop and ask.
- Arabic, RTL. Copy stays as it is today unless a task says otherwise.
- Colours only through tokens (`bg-primary`, `text-muted-foreground`, `bg-deep`, `var(--nd-*)`); no raw hex in pages. Charts use `var(--nd-series-1…4)` / `var(--nd-seq-1…4)` (validated palette).
- Dark mode = the existing `ThemeContext` (`.dark` on `<html>`); it must look like the preview's wine-black theme.
- `.wolf/cerebrum.md` rules apply: guard any `window`/`localStorage` in render/`useState` init (SSR); do date arithmetic in UTC only; never run `npm run seed` (the `.env` points at the shared Atlas DB).
- Verification against the shared DB is read-only: open pages, never click save/delete/send.
- Disk: the Mac is nearly full — screenshots go to the scratchpad, never into the repo.

## Review Focus

1. **Long real names** (four-part Arabic names, masjid and track titles) in badges, table cells, sidebar and cards: must truncate or wrap, never push the page sideways. Owning test: the check script's overflow assertion on every page task.
2. **Phone width (360px) with wide tables**: the table scrolls inside its own wrapper; the page itself never scrolls sideways. Owning test: Task 3's 360px run on `students` / `attendance`.
3. **Legacy dark-mode rules**: `quran.css` has hard-coded `.dark .att-row`, `.dark .track-card` … colours that will clash with wine-black. Owning test: Task 1 greps them and the bridge overrides each; every page task screenshots dark mode.
4. **Loading and empty states**: pages show `Skeleton` while fetching and empty text when a list is empty; both must use the new look, not just the filled state. Owning test: each page task captures one screenshot with the network throttled (script flag `--slow`).
5. **Dialogs and selects inside dialogs**: Radix portals render outside `#app`; they must get the font, tokens, Esc-to-close and focus return. Owning test: Task 2 opens `Modal` on `admin/parents` and checks font + Esc.

---

## File Map

| File | Responsibility |
|---|---|
| `src/quran/brand-bridge.css` (new) | Re-points `quran.css` variables + raw classes (`topbar-btn`, `btn-*`, `form-*`, `tbl*`, `card`, `skl`) at brand tokens; dark overrides |
| `src/quran/QuranApp.tsx` | Adds `nd-root` to the app root; imports `theme.css` + bridge |
| `src/routes/__root.tsx` | Loads Almarai + Amiri (Cairo removed in Task 17) |
| `scripts/redesign-check.mjs` (new) | Logs in, visits page ids, screenshots 390/1280 × light/dark, fails on page overflow or console errors |
| `src/quran/components/common/*.tsx` | Same exports and props, bodies render `Nd*` |
| `src/quran/components/{Sidebar,Topbar,PortalScreen,ChildSelector,ParentChildSwitch}.tsx` | Shell, rendered with `NdSidebar` / `NdTopbar` / `NdPortalScreen` |
| `src/quran/pages/**` | Page markup → `Nd*`; logic untouched |

---

### Task 1: Brand on the whole app + the check script

**Files:**
- Create: `quran-hifz/src/quran/brand-bridge.css`, `quran-hifz/scripts/redesign-check.mjs`
- Modify: `quran-hifz/src/quran/QuranApp.tsx` (root `div#app` gets `nd-root`; import `../redesign/theme.css` and `./brand-bridge.css` after `./quran.css`), `quran-hifz/src/routes/__root.tsx` (add Almarai 300/400/700/800 to the Google Fonts link), `quran-hifz/package.json` (devDependency `@playwright/test@1.63.0`)

**Interfaces:**
- Produces: `node scripts/redesign-check.mjs --role <student|teacher|admin|parent> --pages <id,id> [--slow] [--out <dir>]` — reads `QH_EMAIL` / `QH_PASSWORD` from env, logs in at `http://localhost:8080`, visits `/#<id>` for each id at 390 and 1280px in light and dark, writes `<out>/<role>-<id>-<w>-<mode>.jpg`, prints one line per page `id w mode overflow=<px> errors=<n>`, exits 1 if any overflow > 0 or any console error.

- [ ] **Step 1:** Write `redesign-check.mjs` (pattern: `src/redesign` previews were checked with the same overflow probe — `document.documentElement.scrollWidth - innerWidth`; dark mode = click the theme toggle, which sets `localStorage["qh-theme"]`).
- [ ] **Step 2:** Run it against today's app for `student: dashboard,myhifz`, save as baseline. Expected: runs, screenshots show the old green design.
- [ ] **Step 3:** In `brand-bridge.css`, re-declare under `:root` every variable `quran.css` defines (`--green`, `--green2`, `--green3`, `--green-pale`, `--gold`, `--gold-pale`, `--brown`, `--cream`, `--white`, `--surface`, `--text`, `--text2`, `--text3`, `--border`, `--border2`, `--radius`) as the matching `var(--primary)`, `var(--nd-brand-soft)`, `var(--background)` … and the same under `.dark`; set `body { font-family: var(--font-almarai) }`. Then `grep -n "^\.dark" src/quran/quran.css` and override every hard-coded dark colour it lists.
- [ ] **Step 4:** Run the check for the same pages. Expected: burgundy/gold, Almarai, overflow 0, no errors, dark mode wine-black.
- [ ] **Step 5:** `npx tsc --noEmit` clean for touched files; commit `redesign(foundation): brand tokens app-wide + check script`.

### Task 2: Shared primitives render the new components

**Files:** Modify `src/quran/components/common/{Badge,Card,BentoTile,StatsRow,HalqaRow,ProgressBar,AyahBar,Alert,ScopeTabs,Skeleton,Modal,Pagination,TableTools,FormSection}.tsx`

**Interfaces:**
- Consumes: `NdBadge, NdCard, NdBentoTile, NdStatsRow, NdInfoRow, NdProgress, NdAyahBar, NdAlert, NdSegmented, NdSkeleton, NdModal, NdPagination, NdSearch` from `@/redesign/components`.
- Produces: unchanged exports and prop types of every file listed (callers must compile with zero edits).

- [ ] **Step 1:** For each file, keep the exported signature and replace the body with the `Nd*` equivalent. Mappings already exist: Badge tones `green/gold/blue/red/brown/gray` (NdBadge accepts them); StatsRow `variant ""/gold/blue/red` (NdStatsRow accepts them); Modal `open/onClose/title/maxWidth/footer`. `ProgressBar.variant` is a free string today — map `"gold"` → `gold`, anything else → `brand`. Read `Pagination`, `TableTools`, `Skeleton`, `FormSection` before mapping; where an old prop has no `Nd` equivalent, add it to the `Nd*` component rather than drop it.
- [ ] **Step 2:** `npx tsc --noEmit` — zero new errors anywhere in `src/quran/**` (proves no caller changed).
- [ ] **Step 3:** Check script: `admin: dashboard,students,parents,teachers` and `student: dashboard,attendance`. Then on `admin/parents` open a modal: font is Almarai, Esc closes it, focus returns to the trigger.
- [ ] **Step 4:** Commit `redesign(common): shared primitives on Nd components`.

### Task 3: Raw class layer (buttons, forms, tables)

**Files:** Modify `src/quran/brand-bridge.css`

The five raw groups account for most hand-written markup (`topbar-btn` 137 uses, `form-input` 98, `btn-ghost` 81, `form-group` 69, `form-label` 66, `btn-primary` 55, `tbl*` ~47, `card` 17, `skl` 10). Restyle them in CSS to match `NdButton` / `fieldCls` / `NdTable` exactly (heights 40/44px, radius 12px, gold focus ring, header row `bg-surface-2`, hover `gold-50`), so 400+ call sites match before any page is edited.

- [ ] **Step 1:** Add the rules; `.tbl-wrap` must be `overflow-x:auto` so wide tables scroll inside themselves.
- [ ] **Step 2:** Check script at 360/390/1280 for `admin: students,teachers,masajid` and `teacher: attendance,students`. Expected: overflow 0 at 360px, buttons/inputs/tables match the preview.
- [ ] **Step 3:** Commit `redesign(common): raw button/form/table classes match the new design`.

### Task 4: Data components

**Files:** Modify `src/quran/components/common/{Leaderboard,HonorBoard,Donut,ScoreInput,DaysOfWeekPicker,SurahRangePicker}.tsx`
**Interfaces:** Consumes `NdLeaderboard, NdHonorBoard, NdDonut, NdScoreInput, NdDaysPicker, NdSurahPoint`; produces unchanged exports/props. `SurahRangePicker` exports `SurahPointFields` + `RangePoint` — keep both names.

- [ ] **Step 1:** Swap bodies as in Task 2. `Donut` slice colours arrive as `var(--green)` etc. from callers — those now resolve through the bridge, so no caller edits.
- [ ] **Step 2:** tsc; check `student: leaderboard`, `teacher: attendance,planform` (score inputs, day picker, surah picker).
- [ ] **Step 3:** Commit `redesign(common): leaderboard, donut, score and picker components`.

### Task 5: App shell

**Files:** Modify `src/quran/components/{Sidebar,Topbar,ParentChildSwitch,ChildSelector,PortalScreen,PageOutlet}.tsx`, `src/quran/QuranApp.tsx` (layout wrappers)
**Interfaces:** Consumes `NdSidebar({nav, active, onSelect, portalBadge, user, dark, onToggleTheme, onLogout})`, `NdTopbar({title, crumb, icon, actions})`, `NdPortalScreen({onSelect})`. Data from `usePortal()`, `useTheme()`, `PORTALS` exactly as today.

- [ ] **Step 1:** Sidebar renders `NdSidebar`; keep the admin gender-scope `<select>` (as `NdSelect`) above the nav and the mobile open/close (`sidebar-open`, overlay, `closeSidebar`) — below `md` use the shadcn `Sheet` driven by the same `isSidebarOpen`.
- [ ] **Step 2:** Topbar → `NdTopbar` with the menu button (below `md` only) and `ParentChildSwitch` in `actions`.
- [ ] **Step 3:** Check script for one page in each portal at 390 and 1280, light and dark; open/close the sidebar at 390.
- [ ] **Step 4:** Commit `redesign(shell): sidebar, topbar, portal screen`.

### Task 6: Landing and login

**Files:** Modify `src/quran/pages/LandingPage.tsx`, `src/quran/pages/LoginPage.tsx`; delete `src/quran/components/LoginIntro.tsx` once unused.
**Interfaces:** Consumes the landing blocks (`NdLandingHeader`, `NdLandingHero`, `NdLandingStats`, `NdFeatureRow`, `NdPortalFeatures`, `NdTracks`, `NdSteps`, `NdTestimonials`, `NdAppPromo`, `NdNewsCards`, `NdFaq`, `NdCtaBanner`, `NdLandingFooter`) and `NdLoginPage({onLogin, onBack, dark, onToggleTheme})`.

- [ ] **Step 1:** `LoginPage` keeps `useAuth().login`, `ApiError` message mapping and the zod messages; it passes `onLogin={(e,p) => login(e,p)}` and lets `NdLoginPage` show the thrown message. "Forgot password" / OTP stages are design-only today: hide them behind a prop `showRecovery={false}` until a backend exists (ask the user before enabling).
- [ ] **Step 2:** `LandingPage` keeps its content arrays and `onLogin`; news/app-promo/FAQ sections need real content from the user — leave them out until provided.
- [ ] **Step 3:** Check both logged-out pages at 360/390/1280, light/dark; log in with a bad password → Arabic error shown; good password → dashboard.
- [ ] **Step 4:** Commit `redesign(public): landing and login`.

### Tasks 7–16: Pages, portal by portal

Every page task has the same four steps, and the same rule: change JSX/styling only.

- [ ] **Step 1:** Baseline screenshots with the check script for the task's page ids.
- [ ] **Step 2:** Replace remaining hand-written markup: section containers → `NdCard`; ad-hoc stat boxes → `NdStatsRow`/`NdSparkStat`; `<table className="tbl">` → `NdTable` (or shadcn `Table` when rows are expandable); `<select>` with > 7 options → `NdCombobox`, ≤ 7 → `NdSelect`; multi-choice chips → `NdMultiSelect`/`ToggleGroup`; date inputs → `NdDatePicker`; row "…" buttons → `NdActionsMenu`; status text → `NdBadge`; empty lists → `NdEmpty` with a next-step action; charts → `charts.tsx` components.
- [ ] **Step 3:** tsc clean; check script for the page ids incl. `--slow`; overflow 0 at 390 and 1280; no console errors; dark mode correct.
- [ ] **Step 4:** Commit `redesign(<portal>): <page ids>`.

| Task | Role | Page ids (files under `src/quran/pages/`) | Shared components finished in this task |
|---|---|---|---|
| 7 | student | `dashboard, points, store, schedule, homework` | — |
| 8 | student | `myhifz, attendance, leaderboard, messages, tracks` | — |
| 9 | parent | `ParentDashboard, ParentAttendance, ParentHomeworkView, ParentRecordings, ParentTimeline` | `NdTimeline` for the timeline |
| 10 | all | `common/AccountSettings, common/ConversationsPage` | — |
| 11 | teacher | `TeacherDashboard, TeacherStudents, TeacherHomework, TeacherGroupHomework, TeacherTracks, TeacherPlans, TeacherRecordLesson, TeacherDailyReport` | `ContextPicker`, `DailyReportComposer`, `DailyReportCard` (→ `NdDailyReportSheet`) |
| 12 | teacher | `TeacherPlanDetail, TeacherPlanForm` (1,267 lines) | `IndividualPlanPanel`, `OpenWardLog` |
| 13 | teacher | `TeacherAttendance` (1,551 lines) | `OpenWardPicker`, `DailyReportPrompt` |
| 14 | teacher | `TeacherTrackDetail` (2,322 lines), `TeacherReports` | `TrackStudentsPanel`, `MessageParentsModal`, `StudentPointsModal`, `ReportsDashboard`, `StudentReportPanel` |
| 15 | admin | `AdminStudents, AdminTeachers, AdminParents, AdminSupervisors, AdminMasajid, AdminTracks` | — |
| 16 | admin | `AdminDashboard, AdminKpis, AdminReports, AdminDailyReports, AdminGradeChanges, AdminRegister, AdminTrackForm` | `PromoReport`, `PromoReportSection`, `ReportChangesBox` |

Use the real page ids from `src/quran/config/portals.ts` (`nav[].items[].id`) when running the script; the file names above are for finding the code. The three largest pages (Tasks 12–14) may be split into one commit per visible section if a single diff gets hard to review.

### Task 17: Clean-up and full sweep

**Files:** Modify `src/quran/quran.css` (delete rules no longer referenced), `src/routes/__root.tsx` (drop Cairo), `public/quran/logo.png` usages → brand logo; keep `/components*` preview routes (team reference) but add `noindex` (already set).

- [ ] **Step 1:** For each class in `quran.css`, `grep -r` under `src/quran`; delete rules with zero hits. Expected: file shrinks substantially; tsc and build pass.
- [ ] **Step 2:** `npm run build` succeeds.
- [ ] **Step 3:** Check script over every page id of all four portals at 360/390/1280, light and dark: overflow 0, errors 0.
- [ ] **Step 4:** Commit `redesign: remove legacy styles`; report to the user with before/after screenshots and ask before any push.

---

## Before you start (needs the user)

- **API server:** `quran-hifz-server` must run on port 5001 (`npm run dev` in that folder) — it uses the shared Atlas DB, so browsing only.
- **Test logins:** one account per role, provided by the user as `QH_EMAIL` / `QH_PASSWORD` env vars. The plan never reads `ACCOUNTS.md`.
- **Disk space:** builds and screenshots need a few GB free.
