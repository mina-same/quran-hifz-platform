# Refactor plan — oversized files (2026-12-02)

> For agentic workers: one file per session; each step is its own commit on
> `new-design`. Use superpowers:executing-plans. Never push.

## Goal

No source file over 500 lines (user rule, 2026-12-02); no logic duplicated between pages. Behaviour,
API calls and saved data stay byte-for-byte the same — these are moves, not
rewrites.

## Method (applies to every step)

1. **Pure moves only.** Moved code keeps its text (add `export`, imports, and
   props only). No renames, no "improvements" in the same commit.
2. **Order inside a file:** module helpers → presentational sections (props
   in, JSX out) → data/handlers into a `useXxx` hook → page becomes layout only.
3. **Verify every step** (same checks used for track-detail R1/R2):
   - `npx tsc --noEmit -p .` — only the 2 known `sitemap[.]xml.ts` errors.
   - Multiset of `use…(`, `.mutate(`/`.mutateAsync(`, `set…(` across the page
     + its new files equals `git show HEAD:` of the page.
   - Moved JSX `diff -w` against HEAD is empty (prettier re-wrap only).
   - Untouched regions of the page diff empty against HEAD.
4. Shared production DB on localhost:8080: open pages only, never save.
5. Folder per page: `pages/<role>/<page-name>/` with `helpers.ts`, one
   component per file, `use<Page>Data.ts`.

## Inventory (lines, 2026-12-02)

| Lines | File | Tier |
|---:|---|---|
| 2016 | quran/pages/teacher/TeacherTrackDetail.tsx | 1 |
| 1544 | quran/pages/teacher/TeacherAttendance.tsx | 1 |
| 1273 | quran/pages/teacher/TeacherPlanForm.tsx | 1 |
| 865 | quran/components/common/ReportsDashboard.tsx | 2 |
| 715 | quran/pages/admin/AdminTracks.tsx | 2 |
| 655 / 657 | quran/lib/quranRange.ts (web) / server lib/quranRange.ts | 2 (duplication) |
| 613 | server controllers/quran-plan.controller.ts | 2 |
| 567 | quran/components/common/StudentReportPanel.tsx | 2 |
| 554 | quran/pages/teacher/track-detail/PlanTab.tsx | 2 |
| 505 | quran/pages/admin/AdminStudents.tsx | 3 |
| 465 | quran/pages/admin/AdminParents.tsx | 3 |
| 452 | quran/pages/admin/AdminTeachers.tsx | 3 |
| 434 / 394 | PromoReport.tsx / PromoReportSection.tsx | 3 |
| 382 | quran/components/common/IndividualPlanPanel.tsx | 3 |
| 5210 | quran/quran.css (legacy styles) | 4 |

Not refactored: `components/ui/*` (shadcn, vendored), `redesign/ComponentsPage.tsx`
(design preview), `routeTree.gen.ts` (generated), `seeds/seed.ts`.

## Tier 1 — the three giant teacher pages

### 1. TeacherTrackDetail (2016) — continue R3/R4
- Done: R1 helpers (8857fc0), R2 TeachersTab + PlanTab (cf0148c).
- **R3** `track-detail/SessionView.tsx` (+ `StudentList.tsx`,
  `StudentPanel.tsx`, `SessionActionBar.tsx`): session mode JSX as props-in.
- **R4** `track-detail/OverviewView.tsx` (hero, stat tiles, CTA, roster).
- **R5** `useTrackDetailData.ts`: queries, mutations, `saveStudent`,
  attendance/score/ward handlers. Page ≈ 150 lines of layout.
- Target: no file > 500 lines.

### 2. TeacherAttendance (1544)
- It re-implements the per-student evaluation/attendance/save flow that
  track detail also has (`bulkEvaluate`, open ward, surah/ayah picker copy).
- Steps: helpers → sections → `useTeacherAttendanceData.ts`.
- **Then (separate decision, needs the user):** have both pages use ONE
  shared `useStudentSession` hook + shared `StudentPanel`. This is the
  biggest win but changes two save paths — do it only after both pages are
  split and with an explicit review.

### 3. TeacherPlanForm (1273)
- Split by form section (basics, segments, schedule preview, students),
  `usePlanForm.ts` for state/validation/submit.
- Fix while here (separate commit, needs approval): its progress list asks
  for every roster student without `planCoversStudent` — suspected source of
  the `/progress` 404s seen 2026-12-02.

## Tier 2

4. **ReportsDashboard (865)** — shared by admin + teacher reports: split
   filters / charts / tables; keep props identical for both callers.
5. **AdminTracks (715)** — summary row, filter bar, masjid group, track card,
   details sheet → `admin/tracks/`.
6. **StudentReportPanel (567)** — move pure maths (`computeJuzRows`, radar,
   trend) to `lib/studentReport.ts` (also fixes the
   `react-refresh/only-export-components` warning); the student profile page
   then imports from there instead of its own copy.
7. **PlanTab (554)** — schedule table vs plan summary.
8. **quranRange web/server (655/657)** — same origin, drifted (428 differing
   lines). Do NOT merge across apps yet. First: a test file that runs both
   versions over all 604 pages and asserts identical results; then decide.
9. **quran-plan.controller.ts (613)** — split by route group into services.

## Tier 3 — repeated admin CRUD pattern

10. Students / Parents / Teachers / Supervisors now share the same left-sheet
    form layout (commits 6cccc4c, 190f2cc, 2b3c55b, b83bd6d). Extract ONE
    `FormSheet` (header, scrolling body, sticky footer, RTL close button) and
    use it in all four. Then split each page into list + form.
11. PromoReport / PromoReportSection, IndividualPlanPanel — split only if
    touched for other work.

## Tier 4 — legacy CSS

12. `quran.css` (5210 lines): per redesign plan Task 17 — for each class,
    grep usage under `src/quran`; delete zero-hit rules; `npm run build`.

## Duplication to remove (cross-cutting)

- Surah/ayah picker: `track-detail/CompactSurahAyah.tsx`, a copy in
  `TeacherAttendance.tsx`, a copy in `IndividualPlanPanel.tsx` → one component.
- Per-student save/attendance flow: track detail ↔ TeacherAttendance (see 2).
- Juz/radar maths: StudentReportPanel ↔ student-profile (see 6).

## Order and sizing

| Order | Item | Sessions |
|---|---|---|
| 1 | Track detail R3–R5 | 1 |
| 2 | TeacherAttendance split | 1 |
| 3 | TeacherPlanForm split (+ 404 fix, approved separately) | 1 |
| 4 | Surah/ayah picker unification | ½ |
| 5 | StudentReportPanel maths → lib | ½ |
| 6 | FormSheet + admin CRUD pages | 1 |
| 7 | ReportsDashboard, AdminTracks, PlanTab | 1 |
| 8 | quranRange equivalence test | ½ |
| 9 | quran.css cleanup | 1 |
| 10 | Shared useStudentSession (needs user decision) | 1 |

Each session ends with: tsc clean, checks above, one commit per step, a
short report, no push.
