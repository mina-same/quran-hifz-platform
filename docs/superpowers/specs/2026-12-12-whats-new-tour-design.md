# «ما الجديد» — intro + guided walk (web, new-design)

## Intent
The first time an admin (or supervisor) opens the new-design dashboard, they should
(1) feel the new design is polished and new ("wow"), and (2) know where the new things
live. Replaces the current slide-deck popup.

## Goals / non-goals / anti-goals
- Goals: ~1 minute end to end; points at the **real** interface, not pictures; works in
  light and dark; RTL; replayable.
- Non-goals: mobile app; teacher/parent/student portals; tours on other pages.
- Anti-goals: blocking the admin (always skippable); breaking when an element is missing
  or the sidebar is collapsed; motion for users who asked for reduced motion.

## Approaches considered
- **A. Intro + guided walk on the real screen — chosen.** Only option that gives both the
  wow and the real locations.
- B. Better slide deck with miniature screens — polished, but teaches from pictures.
- C. Intro + discovery checklist across pages — best hands-on, most work, spread out.

## Design
**1. Intro (~3 s, skippable by click/Esc):** full-screen layer in the brand's deep
burgundy. The mihrab arch logo rises (existing `animate-arch-rise`), then «تصميم جديد
لمنصة التحفيظ» and one subtitle line fade up. The layer then opens like a curtain
(clip-path) to reveal the dashboard, whose cards rise in with a stagger and whose numbers
count up. Button «ابدأ الجولة» (+ «تخطي»).

**2. Guided walk:** page dims; a spotlight (rounded cut-out with a soft gold ring) glides
between real elements; a caption card sits beside each, with step dots, «السابق / التالي
/ تخطي», arrow keys (RTL). Stops (admin):
1. Period picker — choose اليوم / ٧ / ٣٠ / مخصص.
2. Count cards — students, halqas, teachers, attendance.
3. «مهام اليوم» — what needs action today.
4. Sidebar «إدارة الطلاب» — transfer with/without grades + student profile & «سجل المسارات».
5. Sidebar «التقارير» — customize the achievement report.
6. Sidebar «مؤشرات الأداء» — absence, struggling, excellence by period.
7. Sidebar «المسودات» — deleted items, view only (admin only).
8. Top-bar «ما الجديد» — replay any time.
Supervisors skip stop 7 and the transfer line in 4.

**3. Ending:** spotlight fades, a small celebration (gold sparkle burst) and «ابدأ الاستخدام».

## Behaviour
- Opens automatically once per user per browser (existing localStorage key, bumped
  version); top-bar «ما الجديد» replays it. Temporary floating button is removed.
- Elements are found by `data-tour="…"` markers (added to sidebar items, period picker,
  cards row, tasks tile, top-bar button). Missing element → that stop shows as a centered
  card instead of failing.
- Phones (sidebar hidden): sidebar stops point at the menu button with the caption naming
  the item.
- Spotlight follows scroll/resize; target is scrolled into view first.
- Reduced motion: no curtain/glide/count-up; instant moves.
- New nav items (المسودات) get the existing gold «جديد» dot until the tour is seen.

## Left to the builder
Exact timings/easings, caption wording polish, celebration visuals, z-index layering
with the existing dialogs/sheets.
