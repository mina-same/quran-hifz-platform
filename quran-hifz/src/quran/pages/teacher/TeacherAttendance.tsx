import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import {
  ContextPicker,
  trackToContext,
  type TeachingContext,
} from "../../components/common/ContextPicker";
import { SkeletonCard, SkeletonTable } from "../../components/common/Skeleton";
import { Leaderboard } from "../../components/common/Leaderboard";
import {
  IndividualPlanPanel,
  planCoversStudent,
} from "../../components/common/IndividualPlanPanel";
import { useTracks } from "../../api/tracks";
import { useStudents } from "../../api/students";
import { ATTENDANCE_PREFILL_TRACK_KEY } from "../../api/attendance";
import {
  useQuranPlans,
  type ScheduleEntry,
  type RangePoint,
  segmentReversed,
  isOpenPlan,
  type PlanType,
} from "../../api/quran-plans";
import { useOpenWardEntries, useUpsertOpenWard, useDeleteOpenWard, entryStudentId, type OpenWardType } from "../../api/open-ward";
import { inferWardDirection, savedOpenWardTypes, type WardDirection } from "../../lib/openWard";
import { OpenWardPicker, openWardComplete, type OpenWardValue } from "../../components/common/OpenWardPicker";
import { ScoreInput } from "../../components/common/ScoreInput";
import { OpenWardLog } from "../../components/common/OpenWardLog";
import {
  useEvaluations,
  useRubric,
  useBulkEvaluate,
  type BulkEvaluateRecord,
  type EvaluationRecord,
} from "../../api/evaluations";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import {
  useRecordStudentOccurrence,
  useStudentPlanProgressList,
} from "../../api/student-plan-progress";
import {
  MAX_SCORES,
  TOTAL_MAX,
  legacyScoresOf,
  totalMaxOf,
  DEFAULT_GRADE_RUBRIC,
  type GradeCriterion,
} from "../../lib/evaluationRubric";
import { SURAHS } from "../../data/surahs";
import {
  toFlatIndex,
  fromFlatIndex,
  isReversedSchedule,
  dayFinishPoint,
  dayDeltaAyahs,
  planFinishPoint,
  nextWardStart,
} from "../../lib/quranRange";
import { toAr, pct, AR_LOCALE } from "../../../lib/format";
import { DailyReportPrompt } from "../../components/common/DailyReportPrompt";

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}

const compactInputStyle = { fontSize: 12, padding: "6px 8px" };

/** Compact surah+ayah picker for the "actual completion" input — duplicated
 * from TeacherTrackDetail.tsx's copy (per-file convention in this codebase).
 *
 * `bounds`, when given, restricts BOTH selects to only the surahs/ayat that
 * actually fall inside the day's assigned slice. Without this, the surah
 * select listed all 114 surahs but any pick outside the assignment's own
 * range was silently snapped back by the caller's clamp — on a day whose
 * whole slice sits inside a single surah (the common case), every surah
 * except that one appeared to do nothing when picked, since the value bounced
 * straight back on the next render. Pre-filtering the options means every
 * choice the teacher can see is one that actually sticks. */
function CompactSurahAyah({
  value,
  onChange,
  disabled,
  bounds,
}: {
  value: RangePoint;
  onChange: (v: RangePoint) => void;
  disabled?: boolean;
  bounds?: { lo: RangePoint; hi: RangePoint };
}) {
  const surah = SURAHS.find((s) => s.number === value.surahNumber) ?? SURAHS[0];
  const loFlat = bounds ? toFlatIndex(bounds.lo) : undefined;
  const hiFlat = bounds ? toFlatIndex(bounds.hi) : undefined;
  function ayahsOf(s: typeof surah): number[] {
    const all = Array.from({ length: s.ayahCount }, (_, i) => i + 1);
    if (loFlat == null || hiFlat == null) return all;
    return all.filter((n) => {
      const f = toFlatIndex({ surahNumber: s.number, ayah: n });
      return f >= loFlat && f <= hiFlat;
    });
  }
  const surahs =
    loFlat == null || hiFlat == null ? SURAHS : SURAHS.filter((s) => ayahsOf(s).length > 0);
  const ayahs = ayahsOf(surah);
  function setSurah(surahNumber: number) {
    const s = SURAHS.find((x) => x.number === surahNumber) ?? SURAHS[0];
    const opts = ayahsOf(s);
    const ayah = opts.length
      ? opts.includes(value.ayah)
        ? value.ayah
        : opts[0]
      : Math.min(value.ayah, s.ayahCount);
    onChange({ surahNumber, ayah });
  }
  function setAyah(ayah: number) {
    onChange({ ...value, ayah: Math.max(1, Math.min(ayah || 1, surah.ayahCount)) });
  }
  return (
    <div style={{ display: "flex", gap: 5 }}>
      <select
        className="form-input"
        style={{ ...compactInputStyle, flex: "1 1 auto", minWidth: 90 }}
        value={value.surahNumber}
        disabled={disabled}
        onChange={(e) => setSurah(Number(e.target.value))}
      >
        {surahs.map((s) => (
          <option key={s.number} value={s.number}>
            {s.number}. {s.name}
          </option>
        ))}
      </select>
      <select
        className="form-input"
        style={{ ...compactInputStyle, width: 62, flexShrink: 0 }}
        value={value.ayah}
        disabled={disabled}
        onChange={(e) => setAyah(Number(e.target.value))}
      >
        {ayahs.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  );
}
function avatarInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");
}

// Matches the server's ARABIC_WEEKDAYS (attendance.controller.ts), indexed by
// Date.getDay(): 0=الأحد (Sunday) … 6=السبت (Saturday).
const ARABIC_WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function weekdayOf(iso: string): string {
  return ARABIC_WEEKDAYS[new Date(iso + "T00:00:00").getDay()];
}
/** Add `n` calendar days to a bare YYYY-MM-DD string using pure UTC arithmetic.
 *  Building the Date via local midnight (`new Date(iso + "T00:00:00")`) then
 *  reading it back via `toISOString()` (UTC) is NOT a no-op round trip for any
 *  timezone ahead of UTC (e.g. Cairo/Riyadh, UTC+2/+3): local midnight of day X
 *  converts to UTC as day X-1 at (24-offset):00, so `addDays(X, 1)` silently
 *  returned X again — a fixed point that froze the entire day-slider on one
 *  repeated date. Date.UTC(...) sidesteps local time entirely so the result
 *  never depends on the browser's offset. */
function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().split("T")[0];
}
/** Normalize any date-ish string (full ISO timestamp OR bare YYYY-MM-DD) to a
 *  bare `YYYY-MM-DD` so date math + set keys are consistent. The server stores
 *  schedule dates as full ISO timestamps, so without this `new Date(iso + "T00:00:00")`
 *  double-appends a time component and yields an Invalid Date → page crash. */
function toDateOnly(s: string): string {
  return String(s).slice(0, 10);
}
function fmtDate(iso: string): string {
  return toAr(
    new Date(iso + "T00:00:00").toLocaleDateString(AR_LOCALE, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );
}

type DayChip = { iso: string; weekday: string; dayNum: number; isToday: boolean };
function buildDayChips(minIso: string, maxIso: string, today: string): DayChip[] {
  const out: DayChip[] = [];
  let cur = minIso;
  let guard = 0;
  while (cur <= maxIso && guard < 1095) {
    const d = new Date(cur + "T00:00:00");
    out.push({ iso: cur, weekday: weekdayOf(cur), dayNum: d.getDate(), isToday: cur === today });
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

/** Scores are keyed by the active plan's rubric, so the categories are not
 *  known at compile time any more. */
type StudentEval = {
  attendanceStatus: "حاضر" | "غائب" | "مستأذن";
  scores: Record<string, number>;
};

/** Default eval for a present student — manual scores start at 0 so the
 *  teacher consciously awards points rather than every student defaulting to
 *  full marks. `auto` criteria (حضور) start at full marks — same starting
 *  point as the old forced-max behavior — but the teacher can lower it like
 *  any other chip; it's just a default now, not enforced. */
function blankEval(rubric: GradeCriterion[]): StudentEval {
  return {
    attendanceStatus: "حاضر",
    scores: Object.fromEntries(rubric.filter((c) => c.auto).map((c) => [c.key, c.max])),
  };
}

/** Absent / excused → 0 across the board. Present: every criterion (`auto` included)
 *  takes whatever the teacher entered, mirroring the server's bulkEvaluate. */
function totalOf(e: StudentEval, rubric: GradeCriterion[]): number {
  if (e.attendanceStatus !== "حاضر") return 0;
  // Rounded: fractional grades (2.5 + 1.1) mustn't show float noise.
  return Math.round(rubric.reduce((a, c) => a + Math.min(e.scores[c.key] ?? 0, c.max), 0) * 100) / 100;
}

export function TeacherAttendance() {
  const { user, readOnly } = usePortal();
  const teacherId = user?.profileId as string | undefined;
  const [selected, setSelected] = useState<TeachingContext | null>(null);

  const { data: tracks = [], isLoading: loadingTracks } = useTracks(undefined, teacherId);

  const contexts: TeachingContext[] = tracks.map(trackToContext);

  // Deep link from the Special Tracks page's "تسجيل الحضور" button.
  // Applied at most once (ref-guarded) so the teacher's explicit "رجوع" click
  // (which sets selected=null) isn't overridden by the effect re-running and
  // re-selecting the deep-linked track.
  const [pendingTrackId] = useState(() => {
    const id = sessionStorage.getItem(ATTENDANCE_PREFILL_TRACK_KEY);
    if (id) sessionStorage.removeItem(ATTENDANCE_PREFILL_TRACK_KEY);
    return id;
  });
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current || !pendingTrackId) return;
    const track = tracks.find((t) => t._id === pendingTrackId);
    if (track) {
      setSelected(trackToContext(track));
      prefillApplied.current = true;
    }
  }, [pendingTrackId, tracks]);

  const contextFilter = selected ? { track: selected.id } : undefined;

  // The grading split now comes from the plan governing this halqa/track. If
  // none resolves (or several do), the server hands back the default split so
  // the screen always has something coherent to render.
  const { data: rubricData } = useRubric(contextFilter);
  const rubric = rubricData?.rubric ?? DEFAULT_GRADE_RUBRIC;
  const rubricTotalMax = totalMaxOf(rubric);

  const { data: students = [], isLoading: loadingStudents } = useStudents(contextFilter);
  const bulkEvaluate = useBulkEvaluate();
  const recordOccurrence = useRecordStudentOccurrence();

  // Local calendar date, not UTC (`toISOString()` lags a day behind local wall-clock
  // time for the first `offset` hours of each day in any UTC+ timezone).
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // All active memorization plans for this context. Each plan carries a
  // `schedule` (server-computed list of every occurrence's date + ayah slice +
  // juz'), which is the source of truth for which days have an assignment.
  const { data: plans = [], isLoading: loadingPlans } = useQuranPlans(contextFilter);
  // The plan whose target actually matches this context (a halqa/track can
  // still carry other stray plans) — the one individual per-student plans
  // (below) hang off of, same "one linked plan" model as TeacherTrackDetail.
  const linkedPlan =
    plans.find((p) => p.targetType === "track") ?? plans[0];

  // A reverse-direction plan (rangeStart sits after rangeEnd in mushaf order):
  // the day's assignment is still recited/stored low→high internally, but the
  // Day slider state — "" means "not yet chosen", falls back to defaultDate.
  const [selectedDate, setSelectedDate] = useState("");

  const { scheduledSet, scheduledSorted, assignmentByDate, dayChips, effectiveDate } =
    useMemo(() => {
      // The day-slider needs every plan in context (a stray unrelated plan
      // sharing a weekday still makes that day selectable), but the actual
      // per-date assignment lookup must only ever come from `linkedPlan` —
      // otherwise a stray plan's entries pile into the same date bucket
      // (colliding React keys, colliding completion-override keys, and
      // `recordOccurrence` calls sent with `occurrenceIndex` values that
      // belong to a plan other than the one they're tagged with).
      const set = new Set<string>();
      for (const p of plans) {
        for (const e of p.schedule ?? []) {
          if (!e.date) continue;
          set.add(toDateOnly(e.date));
        }
      }
      const byDate = new Map<string, (ScheduleEntry & { type: PlanType })[]>();
      for (const e of linkedPlan?.schedule ?? []) {
        if (!e.date) continue;
        const d = toDateOnly(e.date);
        const list = byDate.get(d) ?? [];
        list.push(e);
        byDate.set(d, list);
      }
      const sorted = Array.from(set).sort();
      const chips = sorted.length ? buildDayChips(sorted[0], sorted[sorted.length - 1], today) : [];
      // Default to the latest scheduled day ≤ today; if none past, the first
      // upcoming scheduled day. Always lands on a planned day so the roster
      // opens with a real assignment instead of a "no plan" warning.
      let dflt = sorted.length ? sorted[0] : today;
      if (sorted.length) {
        const pastOrToday = sorted.filter((d) => d <= today);
        dflt = pastOrToday.length ? pastOrToday[pastOrToday.length - 1] : sorted[0];
      }
      const effective = selectedDate && set.has(selectedDate) ? selectedDate : dflt;
      return {
        scheduledSet: set,
        scheduledSorted: sorted,
        assignmentByDate: byDate,
        dayChips: chips,
        effectiveDate: effective,
      };
    }, [plans, linkedPlan, selectedDate, today]);

  // A day can now carry up to one entry per type (حفظ/مراجعة) when both
  // share the same weekday — each entry decides its own ward, its own
  // "من/إلى" direction, and which segment a shortfall reflows into.
  const dayAssignments = assignmentByDate.get(effectiveDate) ?? [];

  // ── Open-ward plan (no fixed range) ──────────────────────────────────
  // The day's entries carry only a type; for each present student and each
  // type due, the teacher records what was actually memorized.
  const openPlan = isOpenPlan(linkedPlan);
  const openTypes = openPlan ? dayAssignments.map((a) => a.type as OpenWardType) : [];
  const { data: openEntries = [] } = useOpenWardEntries(openPlan ? linkedPlan?._id : undefined);
  const upsertOpenWard = useUpsertOpenWard();
  const deleteOpenWard = useDeleteOpenWard();
  // Unsaved per-student edits, keyed `${studentId}::${type}`.
  const [openWardEdits, setOpenWardEdits] = useState<Record<string, OpenWardValue>>({});
  // Direction the teacher flipped to by hand, same keys — beats any guess.
  const [wardDirEdits, setWardDirEdits] = useState<Record<string, WardDirection>>({});

  /** The teacher's unsaved edit, else what was already saved for this day. */
  function openWardFor(studentId: string, type: OpenWardType): OpenWardValue | undefined {
    const edit = openWardEdits[`${studentId}::${type}`];
    if (edit) return edit;
    const saved = openEntries.find(
      (e) => entryStudentId(e) === studentId && e.type === type && e.date === effectiveDate,
    );
    if (!saved) return undefined;
    return saved.status === "none" || !saved.from || !saved.to
      ? { status: "none" }
      : { status: "recorded", from: saved.from, to: saved.to };
  }

  /** This student's earlier records of this type, newest first. */
  function wardHistory(studentId: string, type: OpenWardType) {
    return openEntries.filter((e) => entryStudentId(e) === studentId && e.type === type && e.date < effectiveDate);
  }

  /** Which way the student goes through the Mushaf: the teacher's flip, else
   * guessed from the records (today's range included once there is one). */
  function wardDirectionFor(studentId: string, type: OpenWardType, withToday = false): WardDirection | undefined {
    const chosen = wardDirEdits[`${studentId}::${type}`];
    if (chosen) return chosen;
    const history = wardHistory(studentId, type);
    if (!withToday) return inferWardDirection(history);
    const v = openWardFor(studentId, type);
    const saved = openEntries.find(
      (e) => entryStudentId(e) === studentId && e.type === type && e.date === effectiveDate,
    );
    const today = v?.status === "recorded" ? { ...v, direction: openWardEdits[`${studentId}::${type}`] ? undefined : saved?.direction } : undefined;
    return inferWardDirection(today ? [today, ...history] : history);
  }

  /** Continue from where this student last stopped for this type, in their
   * direction — a finished surah leads to the one before it when reverse. */
  function suggestedFromFor(studentId: string, type: OpenWardType): RangePoint {
    const reverse = wardDirectionFor(studentId, type) === "reverse";
    const last = wardHistory(studentId, type).find((e) => e.status === "recorded");
    if (last?.from && last?.to) return nextWardStart(last.from, last.to, reverse);
    return reverse ? { surahNumber: 114, ayah: 1 } : { surahNumber: 1, ayah: 1 };
  }

  // Each covered student can have their own effective schedule (absence/
  // shortfall reflow, manual per-student overrides) once they have an
  // individual plan overlay — fetch every covered student's own progress in
  // one batched hook call, same as TeacherTrackDetail's students tab.
  const coveredStudentIds = useMemo(() => {
    if (!linkedPlan) return [];
    return students.map((s) => s._id).filter((id) => planCoversStudent(linkedPlan, id));
  }, [students, linkedPlan]);
  const progressByStudentId = useStudentPlanProgressList(linkedPlan?._id, coveredStudentIds);

  // Which student's row is expanded — collapsed rows show only avatar/name/status
  // summary, matching the roster list on the Special Track detail page's "الطلاب" tab.
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  function toggleStudent(id: string) {
    setExpandedStudentId((prev) => (prev === id ? null : id));
  }
  // Which student's individual-plan panel is open (at most one at a time).
  const [planPanelStudentId, setPlanPanelStudentId] = useState<string | null>(null);
  function togglePlanPanel(id: string) {
    setPlanPanelStudentId((cur) => (cur === id ? null : id));
  }

  // Reset per-student edits when the effective day changes so Monday's edits
  // don't leak into Tuesday's roster for the same students.
  useEffect(() => {
    setOverrides({});
    setCompletionOverrides({});
    setOpenWardEdits({});
    setWardDirEdits({});
    setDayNotice(null);
    setUnlockedIds(new Set());
    setExpandedStudentId(null);
  }, [effectiveDate]);

  // Once a student's save succeeds, re-lock their row automatically —
  // reopening it again requires an explicit "تعديل" tap, same "sent once"
  // guard as before but scoped to a single student instead of the whole day.
  useEffect(() => {
    if (bulkEvaluate.isSuccess && lastSavedId) {
      setUnlockedIds((prev) => {
        if (!prev.has(lastSavedId)) return prev;
        const next = new Set(prev);
        next.delete(lastSavedId);
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkEvaluate.isSuccess]);

  // Auto-scroll the active day chip into view whenever the effective day changes
  // (the slider can span months — without this the selected day stays off-screen).
  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = trackRef.current?.querySelector(".day-chip.active") as HTMLElement | null;
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [effectiveDate, dayChips]);

  // Already-saved evaluations for the selected day, so re-opening the same
  // halqa/track/day shows what was actually recorded.
  const { data: savedToday = [], isFetched: savedTodayReady } = useEvaluations(
    contextFilter ? { ...contextFilter, from: effectiveDate, to: effectiveDate } : undefined,
  );
  const savedById: Record<string, StudentEval> = {};
  for (const r of savedToday) {
    const id = typeof r.student === "string" ? r.student : (r.student?._id ?? "");
    savedById[id] = {
      attendanceStatus: r.attendanceStatus,
      scores: Object.fromEntries((r.criteria ?? []).map((c) => [c.key, c.value])),
    };
  }

  // Full session history for this context (all dates), for the log below.
  const { data: history = [] } = useEvaluations(contextFilter);

  // Per-student rollup from the same history — top score + best attendance,
  // no extra API calls.
  const { topScoreRows, topAttendanceRows } = useMemo(() => {
    type Agg = { id: string; name: string; totalSum: number; sessions: number; present: number; attSessions: number };
    const byStudent = new Map<string, Agg>();
    for (const r of history) {
      // Excused (مستأذن) sessions score 0 in the average (like absent) but
      // are not held against attendance.
      const id = typeof r.student === "string" ? r.student : (r.student?._id ?? "");
      const name = typeof r.student === "string" ? r.student : (r.student?.name ?? "طالب محذوف");
      const agg = byStudent.get(id) ?? { id, name, totalSum: 0, sessions: 0, present: 0, attSessions: 0 };
      agg.totalSum += r.total;
      agg.sessions += 1;
      if (r.attendanceStatus !== "مستأذن") agg.attSessions += 1;
      if (r.attendanceStatus === "حاضر") agg.present += 1;
      byStudent.set(id, agg);
    }
    const all = Array.from(byStudent.values());

    const byScore = [...all]
      .sort((a, b) => b.totalSum / b.sessions - a.totalSum / a.sessions)
      .slice(0, 3)
      .map((a) => {
        const avg = a.totalSum / a.sessions;
        return {
          id: a.id,
          name: a.name,
          subtitle: a.sessions === 1 ? "جلسة واحدة" : `متوسط ${toAr(a.sessions)} جلسات`,
          meter: (avg / TOTAL_MAX) * 100,
          display: `${toAr(Math.round(avg))}/${toAr(TOTAL_MAX)}`,
        };
      });

    const attRate = (a: Agg) => (a.attSessions ? a.present / a.attSessions : 0);
    const byAttendance = [...all]
      .filter((a) => a.attSessions > 0)
      .sort((a, b) => attRate(b) - attRate(a))
      .slice(0, 3)
      .map((a) => {
        const rate = attRate(a) * 100;
        return {
          id: a.id,
          name: a.name,
          subtitle: `${toAr(a.present)} من ${toAr(a.attSessions)} جلسة`,
          meter: rate,
          display: pct(rate),
        };
      });

    return { topScoreRows: byScore, topAttendanceRows: byAttendance };
  }, [history]);

  const [overrides, setOverrides] = useState<Record<string, StudentEval>>({});
  // Which surah+ayah each student actually reached today, per ward type —
  // defaults to that ward's full assigned end point (i.e. "finished it all")
  // until the teacher pulls it back for a student who fell short. Keyed by
  // `${studentId}::${type}` since a student can now have two independent
  // wards (حفظ and مراجعة) due the same day.
  const [completionOverrides, setCompletionOverrides] = useState<Record<string, RangePoint>>({});
  // Transient message when the teacher taps a day-chip that isn't part of the
  // plan — those chips are visually disabled but still clickable so the click
  // can explain *why*, instead of silently doing nothing.
  const [dayNotice, setDayNotice] = useState<string | null>(null);
  // Per-student re-open guard — a saved student's row stays read-only until
  // the teacher explicitly taps "تعديل" for that student.
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);

  const evalFor = (studentId: string): StudentEval =>
    overrides[studentId] ?? savedById[studentId] ?? blankEval(rubric);

  function setAttendance(studentId: string, status: "حاضر" | "غائب" | "مستأذن") {
    setOverrides((prev) => ({
      ...prev,
      [studentId]: { ...evalFor(studentId), attendanceStatus: status },
    }));
  }
  function setScore(studentId: string, key: string, value: number) {
    setOverrides((prev) => {
      const current = evalFor(studentId);
      return {
        ...prev,
        [studentId]: { ...current, scores: { ...current.scores, [key]: value } },
      };
    });
  }
  function unlockStudent(studentId: string) {
    setUnlockedIds((prev) => new Set(prev).add(studentId));
  }
  /** Direction of this student's own ward, for one type. Their individual
   * overlay can run the opposite way to the shared plan (a custom-range
   * individual plan), so infer it from their own schedule first and only
   * fall back to the base plan's own direction for that type. Filtered to
   * `type` because `occurrenceIndex` — what `isReversedSchedule` sorts by —
   * restarts at 1 within each type's own segment; mixing both types' entries
   * together would scramble that ordering. */
  function reversedForStudent(studentId: string, type: PlanType): boolean {
    const ownSchedule = progressByStudentId[studentId]?.effectiveSchedule.filter(
      (o) => o.type === type,
    );
    return isReversedSchedule(ownSchedule) ?? segmentReversed(linkedPlan, type);
  }
  function completedPointFor(
    studentId: string,
    forAssignment: ScheduleEntry & { type: PlanType },
  ): RangePoint {
    return (
      completionOverrides[`${studentId}::${forAssignment.type}`] ??
      dayFinishPoint(forAssignment, reversedForStudent(studentId, forAssignment.type))
    );
  }
  function setCompletedPoint(studentId: string, type: PlanType, point: RangePoint) {
    setCompletionOverrides((prev) => ({ ...prev, [`${studentId}::${type}`]: point }));
  }
  /** Clamps a teacher-picked completion point to what the student could
   * plausibly have reached: no earlier than the start of the day's own ward,
   * and no further than the end of their whole plan — a keen student may
   * recite past today's ward into the following days, but never past the plan
   * itself. Both bounds are read in the plan's own direction, then applied
   * low→high the way slices are always stored. */
  function clampReached(
    point: RangePoint,
    assignment: ScheduleEntry & { type: PlanType },
    studentId: string,
  ): RangePoint {
    const reversed = reversedForStudent(studentId, assignment.type);
    const dayStart = reversed
      ? { surahNumber: assignment.surahEnd, ayah: assignment.ayahEnd }
      : { surahNumber: assignment.surahStart, ayah: assignment.ayahStart };
    const ownSchedule = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter(
      (o) => o.type === assignment.type,
    );
    const finish = planFinishPoint(ownSchedule, reversed) ?? dayFinishPoint(assignment, reversed);
    const loFlat = Math.min(toFlatIndex(dayStart), toFlatIndex(finish));
    const hiFlat = Math.max(toFlatIndex(dayStart), toFlatIndex(finish));
    return fromFlatIndex(Math.max(loFlat, Math.min(hiFlat, toFlatIndex(point))));
  }
  /** The picker's own selectable window — the same bounds as `clampReached`,
   * obtained by clamping the mushaf's own extremes. */
  function reachedBounds(assignment: ScheduleEntry & { type: PlanType }, studentId: string) {
    return {
      lo: clampReached({ surahNumber: 1, ayah: 1 }, assignment, studentId),
      hi: clampReached({ surahNumber: 114, ayah: 6 }, assignment, studentId),
    };
  }
  // Each student's own assigned portion(s) for the selected day — falls back
  // to the shared plan schedule (dayAssignments) for anyone with no
  // individual overlay yet, matching the API's own graceful-degradation
  // behavior. Plural: a day can now carry up to one entry per type (حفظ and
  // مراجعة) when both share the same weekday, instead of always exactly one.
  function assignmentsForStudent(studentId: string): (ScheduleEntry & { type: PlanType })[] {
    const perStudent = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter(
      (o) => toDateOnly(o.date) === effectiveDate,
    );
    return perStudent.length > 0 ? perStudent : dayAssignments;
  }

  const isFutureDay = effectiveDate > today;

  function saveStudent(studentId: string, studentName: string) {
    if (isFutureDay || !selected) return;
    const e = evalFor(studentId);
    // Open-ward plan: a present student's day can't be saved until every type
    // due has a range or an explicit «لم يُسمِّع اليوم».
    if (openPlan && e.attendanceStatus === "حاضر" && linkedPlan && planCoversStudent(linkedPlan, studentId)) {
      const missing = openTypes.filter((t) => !openWardComplete(openWardFor(studentId, t)));
      if (missing.length > 0) {
        toast.error(`حدّد ما حفظه ${studentName} (${missing.join("، ")}) أو اختر «لم يُسمِّع اليوم»`);
        return;
      }
    }
    const records: BulkEvaluateRecord[] = [
      {
        student: studentId,
        attendanceStatus: e.attendanceStatus,
        scores: e.scores,
      },
    ];
    setLastSavedId(studentId);
    const toastId = toast.loading("جاري حفظ الحضور والتقييم...");
    bulkEvaluate.mutate(
      {
        teacher: teacherId!,
        track: selected.id,
        date: effectiveDate,
        records,
      },
      {
        onSuccess: () => {
          if (openPlan && linkedPlan) {
            // An absent student has no ward record — the evaluation holds the
            // absence. A day first saved as present and then switched to absent
            // still carries its entries, so those are removed here.
            if (e.attendanceStatus !== "حاضر" && planCoversStudent(linkedPlan, studentId)) {
              const stale = savedOpenWardTypes(openEntries, studentId, effectiveDate);
              (async () => {
                for (const t of stale) {
                  try {
                    await deleteOpenWard.mutateAsync({ planId: linkedPlan._id, studentId, type: t, date: effectiveDate });
                  } catch (err) {
                    toast.error(`${t} — ${studentName}: ${(err as Error).message}`, { id: toastId });
                    return;
                  }
                }
                toast.success("تم الحفظ بنجاح", { id: toastId });
              })();
              return;
            }
            if (e.attendanceStatus !== "حاضر" || openTypes.length === 0 || !planCoversStudent(linkedPlan, studentId)) {
              toast.success("تم الحفظ بنجاح", { id: toastId });
              return;
            }
            (async () => {
              for (const t of openTypes) {
                const v = openWardFor(studentId, t)!;
                try {
                  const res = await upsertOpenWard.mutateAsync({
                    planId: linkedPlan._id,
                    studentId,
                    type: t,
                    date: effectiveDate,
                    status: v.status,
                    ...(v.status === "recorded"
                      ? { from: v.from, to: v.to, direction: wardDirectionFor(studentId, t, true) }
                      : {}),
                  });
                  if (res.overlapWarning) {
                    toast.warning(`${t}: هذا المقطع أو جزء منه مسجَّل من قبل لـ ${studentName}`);
                  }
                } catch (err) {
                  // Leave the edits in place so the teacher can retry.
                  toast.error(`${t} — ${studentName}: ${(err as Error).message}`, { id: toastId });
                  return;
                }
              }
              setOpenWardEdits((prev) => {
                const next = { ...prev };
                for (const t of openTypes) delete next[`${studentId}::${t}`];
                return next;
              });
              setWardDirEdits((prev) => {
                const next = { ...prev };
                for (const t of openTypes) delete next[`${studentId}::${t}`];
                return next;
              });
              toast.success("تم حفظ الحضور والتقييم والورد", { id: toastId });
            })();
            return;
          }

          // Feed the day's outcome into each of the student's individual plan
          // overlays so an absence or a partial completion gets redistributed
          // across their remaining days — one `record` call per ward due today
          // (usually one, but up to two when حفظ/مراجعة share the weekday), only
          // meaningful when there's an assigned portion. The first (and, on a
          // normal single-type day, only) assignment resolves through the same
          // shared toast the save action started with; any further assignment
          // gets its own toast labeled by type, since more than one ward outcome
          // no longer fits in a single message.
          const studentAssignments =
            linkedPlan && planCoversStudent(linkedPlan, studentId)
              ? assignmentsForStudent(studentId)
              : [];
          if (!linkedPlan || studentAssignments.length === 0) {
            toast.success("تم الحفظ بنجاح", { id: toastId });
            return;
          }

          // Awaited sequentially (not fired in parallel via .forEach) so that
          // two never-before-seen-progress-doc assignments for the same
          // student (e.g. حفظ + مراجعة sharing this weekday) don't race the
          // server's findOne→create init path in the same tick.
          (async () => {
            for (let i = 0; i < studentAssignments.length; i++) {
              const studentAssignment = studentAssignments[i];
              const thisToastId = i === 0 ? toastId : toast.loading("جاري حفظ الحضور والتقييم...");
              const typeLabel = studentAssignments.length > 1 ? `${studentAssignment.type} — ` : "";
              const completedPoint = completedPointFor(studentId, studentAssignment);
              // Signed in the plan's own direction — for a reverse plan the undone part
              // is the low side of the day's slice, not the high one. Negative = fell
              // short of the day's ward, positive = recited past it.
              const delta = dayDeltaAyahs(
                studentAssignment,
                reversedForStudent(studentId, studentAssignment.type),
                completedPoint,
              );
              const status =
                e.attendanceStatus !== "حاضر" ? "absent" : delta < 0 ? "partial" : "done";

              if (status === "done" && delta === 0) {
                toast.success(`${typeLabel}تم حفظ الحضور والتقييم بنجاح`, { id: thisToastId });
                try {
                  await recordOccurrence.mutateAsync({
                    planId: linkedPlan._id,
                    studentId,
                    type: studentAssignment.type,
                    occurrenceIndex: studentAssignment.occurrenceIndex,
                    status,
                  });
                } catch {
                  // Matches prior behavior for this branch: no onError was
                  // attached, so a failure here was silent — just don't let
                  // it block recording the remaining assignments.
                }
                continue;
              }

              toast.loading(
                typeLabel +
                  (status === "absent"
                    ? `جاري إضافة الورد الغائب إلى خطة ${studentName}...`
                    : delta > 0
                      ? `جاري تعديل باقي أيام خطة ${studentName} بعد التسميع الإضافي...`
                      : `جاري إضافة الورد الناقص إلى خطة ${studentName}...`),
                { id: thisToastId },
              );
              try {
                const res = await recordOccurrence.mutateAsync({
                  planId: linkedPlan._id,
                  studentId,
                  type: studentAssignment.type,
                  occurrenceIndex: studentAssignment.occurrenceIndex,
                  status,
                  // Sent for an over-achievement too (status "done"), so the server can
                  // take the surplus off the student's remaining days.
                  completedThroughSurah: status === "absent" ? undefined : completedPoint.surahNumber,
                  completedThroughAyah: status === "absent" ? undefined : completedPoint.ayah,
                });
                toast.success(
                  typeLabel +
                    (status === "absent"
                      ? `تم الحفظ، وتم توزيع الورد الغائب على باقي أيام خطة ${studentName}`
                      : delta > 0
                        ? `تم الحفظ، وتم خصم الورد الإضافي من باقي أيام خطة ${studentName}`
                        : `تم الحفظ، وتم توزيع الورد الناقص على باقي أيام خطة ${studentName}`),
                  { id: thisToastId },
                );
                if (res.data.overflowPages > 0) {
                  toast.warning(
                    `${typeLabel}لا يوجد مكان كافٍ لتوزيع كل الورد الناقص — أضف يومًا جديدًا لخطة ${studentName}`,
                  );
                }
              } catch (err) {
                toast.error((err as Error).message, { id: thisToastId });
              }
            }
          })();
        },
        onError: (err) => toast.error((err as Error).message, { id: toastId }),
      },
    );
  }

  useTopbar(
    "ti-calendar-check",
    selected ? `الحضور والتقييم — ${selected.title}` : "الحضور والتقييم",
    selected ? (
      <button
        className="topbar-btn btn-ghost"
        onClick={() => {
          setSelected(null);
          setOverrides({});
          setSelectedDate("");
        }}
      >
        <i className="ti ti-arrow-right" /> المسارات
      </button>
    ) : undefined,
  );

  // ── View 1: context selector ──────────────────────────────────────
  if (!selected) {
    if (loadingTracks) {
      return <SkeletonCard lines={2} />;
    }
    return (
      <ContextPicker
        contexts={contexts}
        onSelect={setSelected}
        emptyLabel="لا توجد حلقات أو مسارات مسجلة لهذا المعلم"
        heading="اختر الحلقة أو المسار لتسجيل حضور وتقييم اليوم"
        actionLabel="أخذ الحضور والتقييم"
        actionIcon="ti-calendar-check"
      />
    );
  }

  // ── View 2: day slider + per-student attendance/evaluation/plan roster ──
  return (
    <>
      {/* Day slider — only when there are scheduled days for this context */}
      {loadingPlans ? (
        <SkeletonCard lines={1} />
      ) : scheduledSorted.length > 0 ? (
        <div className="day-slider" role="tablist" aria-label="اختر اليوم">
          <button
            type="button"
            className="day-slider-arrow"
            onClick={() => {
              const i = scheduledSorted.indexOf(effectiveDate);
              if (i > 0) setSelectedDate(scheduledSorted[i - 1]);
            }}
            disabled={scheduledSorted.indexOf(effectiveDate) <= 0}
            aria-label="اليوم السابق"
          >
            <i className="ti ti-chevron-right" />
          </button>
          <div className="day-slider-track" ref={trackRef}>
            {dayChips.map((d) => {
              const enabled = scheduledSet.has(d.iso);
              const isSel = d.iso === effectiveDate;
              return (
                <button
                  key={d.iso}
                  type="button"
                  role="tab"
                  aria-selected={isSel}
                  aria-disabled={!enabled}
                  className={`day-chip ${isSel ? "active" : ""} ${d.isToday ? "is-today" : ""} ${!enabled ? "not-planned" : ""}`}
                  onClick={() => {
                    if (!enabled) {
                      setDayNotice(`${fmtDate(d.iso)} — هذا اليوم غير مشمول بخطة الحفظ الحالية`);
                      return;
                    }
                    setDayNotice(null);
                    setSelectedDate(d.iso);
                  }}
                  title={enabled ? fmtDate(d.iso) : "لا يوجد خطة لهذا اليوم"}
                >
                  <span className="day-chip-wd">{d.weekday}</span>
                  <span className="day-chip-num">{toAr(d.dayNum)}</span>
                  {d.isToday && <span className="day-chip-today-dot" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="day-slider-arrow"
            onClick={() => {
              const i = scheduledSorted.indexOf(effectiveDate);
              if (i >= 0 && i < scheduledSorted.length - 1) setSelectedDate(scheduledSorted[i + 1]);
            }}
            disabled={scheduledSorted.indexOf(effectiveDate) >= scheduledSorted.length - 1}
            aria-label="اليوم التالي"
          >
            <i className="ti ti-chevron-left" />
          </button>
        </div>
      ) : null}

      {dayNotice && (
        <Alert tone="warning" icon="ti-calendar-off">
          {dayNotice}
        </Alert>
      )}

      {!loadingPlans && scheduledSorted.length === 0 && (
        <Alert tone="warning">
          لا يوجد خطة حفظ نشطة لهذا المسار — لا يمكن
          تحديد يوم محدد لتسجيل الحضور والتقييم، لكن يمكنك تسجيل حضور اليوم مباشرة أدناه. أضف خطة من
          صفحة "الخطط القرآنية" أولاً لتفعيل التقويم.
        </Alert>
      )}

      {isFutureDay && (
        <Alert tone="warning" icon="ti-clock">
          هذا اليوم لم يحن بعد — لا يمكن تسجيل الحضور والتقييم مسبقًا لجلسة لم تُعقد.
        </Alert>
      )}

      {!readOnly && scheduledSorted.length > 0 && (
        <DailyReportPrompt
          trackId={selected.id}
          date={effectiveDate}
          total={students.length}
          recorded={students.filter((st) => !!savedById[st._id]).length}
          ready={savedTodayReady}
          disabled={isFutureDay}
        />
      )}

      {(loadingPlans || scheduledSorted.length > 0) && (
        <Card
          icon="ti-calendar-event"
          title={selected.title}
          headerExtra={
            <span style={{ fontSize: 12, color: "var(--text2)" }}>{fmtDate(effectiveDate)}</span>
          }
        >
          {loadingStudents ? (
            <SkeletonTable cols={3} rows={5} />
          ) : students.length === 0 ? (
            <div style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
              لا يوجد طلاب
            </div>
          ) : (
            <div className="att-list">
              {students.map((s) => {
                const e = evalFor(s._id);
                // Absent and excused both mean "not present" — no grades, no ward.
                const isAbsent = e.attendanceStatus !== "حاضر";
                const isExcused = e.attendanceStatus === "مستأذن";
                const total = totalOf(e, rubric);
                const isExpanded = expandedStudentId === s._id;
                const hasSaved = !!savedById[s._id];
                const isUnlocked = unlockedIds.has(s._id);
                const controlsLocked = isFutureDay || (hasSaved && !isUnlocked);
                const hasIndividualPlan = !!linkedPlan && planCoversStudent(linkedPlan, s._id);
                const assignments = hasIndividualPlan ? assignmentsForStudent(s._id) : [];
                return (
                  <div
                    key={s._id}
                    className={`att-row ${isAbsent && isExpanded ? "is-absent" : ""}`}
                  >
                    <div
                      className="att-row-top"
                      style={{ cursor: "pointer" }}
                      onClick={() => toggleStudent(s._id)}
                    >
                      <div className="att-avatar">{avatarInitials(s.name)}</div>
                      <div className="att-info">
                        <div className="att-name">{s.name}</div>
                        <div className="att-sub">
                          {hasSaved
                            ? `${e.attendanceStatus} — ${toAr(total)}/${toAr(TOTAL_MAX)}${isUnlocked ? " (وضع التعديل)" : ""}`
                            : "لم يُسجَّل لهذا اليوم بعد"}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="topbar-btn btn-ghost"
                        style={{ padding: "6px 10px" }}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          toggleStudent(s._id);
                        }}
                        aria-label={isExpanded ? "طي" : "توسيع"}
                      >
                        <i className={`ti ${isExpanded ? "ti-chevron-up" : "ti-chevron-down"}`} />
                      </button>
                    </div>

                    {isExpanded && (
                      <div style={{ padding: "10px 2px 4px" }}>
                        {openPlan ? (
                          <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 10 }}>
                            {openTypes.length > 0 && hasIndividualPlan
                              ? <><i className="ti ti-pencil" style={{ marginLeft: 4 }} />خطة بدون مقطع محدد — سجّل ما حفظه الطالب اليوم ({openTypes.join("، ")})</>
                              : "لا يوجد ورد لهذا اليوم"}
                          </div>
                        ) : assignments.length > 0 ? (
                          assignments.map((assignment) => {
                            // Swap the displayed endpoints for a reverse plan so the
                            // banner reads in the plan's own direction (back→front).
                            const reversed = reversedForStudent(s._id, assignment.type);
                            const from = reversed
                              ? {
                                  surah: assignment.surahEnd,
                                  ayah: assignment.ayahEnd,
                                  page: assignment.pageEnd,
                                }
                              : {
                                  surah: assignment.surahStart,
                                  ayah: assignment.ayahStart,
                                  page: assignment.pageStart,
                                };
                            const to = reversed
                              ? {
                                  surah: assignment.surahStart,
                                  ayah: assignment.ayahStart,
                                  page: assignment.pageStart,
                                }
                              : {
                                  surah: assignment.surahEnd,
                                  ayah: assignment.ayahEnd,
                                  page: assignment.pageEnd,
                                };
                            return (
                              <div
                                key={assignment.type}
                                className="assignment-banner"
                                style={{ marginBottom: 10 }}
                              >
                                <div className="assignment-icon">
                                  <i className="ti ti-book-2" />
                                </div>
                                <div className="assignment-body">
                                  <div className="assignment-label">
                                    <i className="ti ti-clipboard-text" /> الورد المقرر
                                    {assignments.length > 1 && (
                                      <span style={{ marginRight: 6 }}>
                                        <Badge tone={assignment.type === "حفظ" ? "green" : "gold"}>
                                          {assignment.type}
                                        </Badge>
                                      </span>
                                    )}
                                    {reversed && (
                                      <span style={{ fontWeight: 400, color: "var(--text3)" }}>
                                        {" "}
                                        · بالعكس
                                      </span>
                                    )}
                                  </div>
                                  <div className="assignment-range">
                                    <span>
                                      {surahName(from.surah)} : {toAr(from.ayah)}
                                    </span>
                                    <i className="ti ti-arrow-left assignment-arrow" />
                                    <span>
                                      {surahName(to.surah)} : {toAr(to.ayah)}
                                    </span>
                                  </div>
                                </div>
                                <div className="assignment-meta">
                                  <span className="assignment-pill">
                                    <i className="ti ti-file-text" />
                                    {from.page !== to.page
                                      ? `من صفحة ${toAr(from.page)} إلى صفحة ${toAr(to.page)}`
                                      : `صفحة ${toAr(from.page)}`}
                                  </span>
                                  <span className="assignment-pill">
                                    <i className="ti ti-bookmark" />
                                    الجزء {toAr(assignment.juz)}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 10 }}>
                            لا يوجد جزء مخصص لهذا اليوم
                          </div>
                        )}

                        {hasSaved && !isUnlocked && !isFutureDay && (
                          <Alert tone="success" icon="ti-lock" style={{ marginBottom: 10 }}>
                            تم تسجيل حضور وتقييم {s.name} لهذا اليوم. اضغط "تعديل" لتصحيح البيانات.
                          </Alert>
                        )}

                        <div
                          className="att-toggle"
                          style={{ display: "inline-flex", marginBottom: 10 }}
                        >
                          <button
                            type="button"
                            disabled={controlsLocked}
                            className={!isAbsent ? "active present" : ""}
                            onClick={() => setAttendance(s._id, "حاضر")}
                          >
                            <i className="ti ti-check" /> حاضر
                          </button>
                          <button
                            type="button"
                            disabled={controlsLocked}
                            className={isAbsent && !isExcused ? "active absent" : ""}
                            onClick={() => setAttendance(s._id, "غائب")}
                          >
                            <i className="ti ti-x" /> غائب
                          </button>
                          <button
                            type="button"
                            disabled={controlsLocked}
                            className={isExcused ? "active excused" : ""}
                            onClick={() => setAttendance(s._id, "مستأذن")}
                          >
                            <i className="ti ti-user-exclamation" /> مستأذن
                          </button>
                        </div>

                        {openPlan && !isAbsent && hasIndividualPlan &&
                          openTypes.map((t) => (
                            <OpenWardPicker
                              key={t}
                              type={t}
                              showType={openTypes.length > 1}
                              value={openWardFor(s._id, t)}
                              suggestedFrom={suggestedFromFor(s._id, t)}
                              disabled={controlsLocked}
                              SurahAyah={CompactSurahAyah}
                              onChange={(v) => setOpenWardEdits((prev) => ({ ...prev, [`${s._id}::${t}`]: v }))}
                              direction={wardDirectionFor(s._id, t, true) ?? "forward"}
                              onDirectionChange={(d) => setWardDirEdits((prev) => ({ ...prev, [`${s._id}::${t}`]: d }))}
                            />
                          ))}

                        {!openPlan && !isAbsent &&
                          assignments.map((assignment) => {
                            // "وصل إلى" and the leftover are both measured in the plan's
                            // own direction: a reverse day is worked from its high end
                            // down, so it's complete once the student reaches its low end.
                            const reversedHere = reversedForStudent(s._id, assignment.type);
                            const actualPoint = completedPointFor(s._id, assignment);
                            const delta = dayDeltaAyahs(assignment, reversedHere, actualPoint);
                            const isFull = delta === 0;
                            return (
                              <div
                                key={assignment.type}
                                style={{
                                  border: "1px dashed var(--border)",
                                  borderRadius: 10,
                                  padding: "10px 12px",
                                  marginBottom: 10,
                                }}
                              >
                                <label
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: "var(--text2)",
                                    display: "block",
                                    marginBottom: 6,
                                  }}
                                >
                                  <i
                                    className="ti ti-bookmark"
                                    style={{ marginLeft: 4, color: "var(--green)" }}
                                  />{" "}
                                  الورد الفعلي — السورة والآية التي وصل إليها الطالب
                                  {assignments.length > 1 && (
                                    <span style={{ marginRight: 6 }}>
                                      <Badge tone={assignment.type === "حفظ" ? "green" : "gold"}>
                                        {assignment.type}
                                      </Badge>
                                    </span>
                                  )}
                                </label>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <CompactSurahAyah
                                    value={actualPoint}
                                    disabled={controlsLocked}
                                    bounds={reachedBounds(assignment, s._id)}
                                    onChange={(v) =>
                                      setCompletedPoint(
                                        s._id,
                                        assignment.type,
                                        clampReached(v, assignment, s._id),
                                      )
                                    }
                                  />
                                  <span style={{ fontSize: 11, color: "var(--text3)" }}>
                                    {reversedHere ? (
                                      <>
                                        من {surahName(assignment.surahEnd)} :{" "}
                                        {toAr(assignment.ayahEnd)} إلى{" "}
                                        {surahName(assignment.surahStart)} :{" "}
                                        {toAr(assignment.ayahStart)}
                                      </>
                                    ) : (
                                      <>
                                        من {surahName(assignment.surahStart)} :{" "}
                                        {toAr(assignment.ayahStart)} إلى{" "}
                                        {surahName(assignment.surahEnd)} :{" "}
                                        {toAr(assignment.ayahEnd)}
                                      </>
                                    )}
                                  </span>
                                  {!isFull && !controlsLocked && (
                                    <button
                                      type="button"
                                      className="topbar-btn btn-ghost"
                                      style={{ fontSize: 11, padding: "4px 10px" }}
                                      onClick={() =>
                                        setCompletedPoint(
                                          s._id,
                                          assignment.type,
                                          dayFinishPoint(assignment, reversedHere),
                                        )
                                      }
                                    >
                                      الورد كامل
                                    </button>
                                  )}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    marginTop: 6,
                                    color: isFull || delta > 0 ? "var(--green)" : "#b45309",
                                  }}
                                >
                                  {isFull ? (
                                    <>
                                      <i className="ti ti-check" style={{ marginLeft: 3 }} />
                                      سيُسجَّل كمكتمل
                                    </>
                                  ) : delta > 0 ? (
                                    <>
                                      <i className="ti ti-arrow-down" style={{ marginLeft: 3 }} />
                                      سمّع {toAr(delta)} آية إضافية — سيتم خصمها من باقي أيام خطته
                                    </>
                                  ) : (
                                    <>
                                      <i
                                        className="ti ti-arrow-forward-up"
                                        style={{ marginLeft: 3 }}
                                      />
                                      سيتم تعويض {toAr(-delta)} آية في باقي أيام خطته
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}

                        <div className="eval-scores">
                          {rubric.map((cat) => (
                            <div key={cat.key} className="eval-cat">
                              <span className="eval-cat-label">{cat.label}</span>
                              <ScoreInput
                                value={isAbsent ? 0 : (e.scores[cat.key] ?? 0)}
                                max={cat.max}
                                label={cat.label}
                                disabled={isAbsent || controlsLocked}
                                onChange={(n) => setScore(s._id, cat.key, n)}
                              />
                            </div>
                          ))}
                          <span className={`eval-total ${total === 0 ? "zero" : ""}`}>
                            {toAr(total)}/{toAr(rubricTotalMax)}
                          </span>
                        </div>

                        {hasIndividualPlan && (
                          <button
                            type="button"
                            className="topbar-btn btn-ghost"
                            style={{ fontSize: 11, padding: "5px 10px", marginBottom: 4 }}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              togglePlanPanel(s._id);
                            }}
                          >
                            {planPanelStudentId === s._id ? (
                              <>
                                <i className="ti ti-chevron-up" /> {openPlan ? "إخفاء سجل الورد" : "إخفاء الخطة الفردية"}
                              </>
                            ) : openPlan ? (
                              <>
                                <i className="ti ti-notebook" /> سجل ورد الطالب
                              </>
                            ) : progressByStudentId[s._id]?.progressIsPersisted ? (
                              <>
                                <i className="ti ti-list-details" /> عرض الخطة الفردية
                              </>
                            ) : (
                              <>
                                <i className="ti ti-plus" /> أنشئ خطة فردية
                              </>
                            )}
                          </button>
                        )}

                        {hasIndividualPlan && linkedPlan && planPanelStudentId === s._id && (
                          openPlan
                            ? <OpenWardLog planId={linkedPlan._id} studentId={s._id} />
                            : linkedPlan.segments.length > 1
                            ? linkedPlan.segments.map((seg) => (
                              <IndividualPlanPanel
                                key={seg.type}
                                planId={linkedPlan._id}
                                studentId={s._id}
                                studentName={s.name}
                                basePlan={linkedPlan}
                                type={seg.type}
                              />
                            ))
                            : (
                              <IndividualPlanPanel
                                planId={linkedPlan._id}
                                studentId={s._id}
                                studentName={s.name}
                                basePlan={linkedPlan}
                              />
                            )
                        )}

                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
                          {isFutureDay ? (
                            <button
                              className="topbar-btn btn-ghost"
                              style={{ padding: "8px 18px" }}
                              disabled
                            >
                              <i className="ti ti-clock" /> اليوم لم يحن بعد
                            </button>
                          ) : hasSaved && !isUnlocked ? (
                            <button
                              className="topbar-btn btn-ghost"
                              style={{ padding: "8px 18px" }}
                              onClick={() => unlockStudent(s._id)}
                            >
                              <i className="ti ti-edit" /> تعديل
                            </button>
                          ) : (
                            <button
                              className="topbar-btn btn-primary"
                              style={{ padding: "8px 18px" }}
                              onClick={() => saveStudent(s._id, s.name)}
                              disabled={bulkEvaluate.isPending}
                            >
                              {bulkEvaluate.isPending && lastSavedId === s._id ? (
                                <>
                                  <i
                                    className="ti ti-loader-2"
                                    style={{ animation: "spin 1s linear infinite" }}
                                  />{" "}
                                  جارٍ الحفظ...
                                </>
                              ) : isUnlocked ? (
                                <>
                                  <i className="ti ti-device-floppy" /> حفظ التعديلات
                                </>
                              ) : (
                                <>
                                  <i className="ti ti-device-floppy" /> حفظ لهذا الطالب
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {history.length > 0 && (
        <Card icon="ti-history" title="سجل الجلسات">
          <SessionHistoryTable history={history} />
        </Card>
      )}

      {(topScoreRows.length > 0 || topAttendanceRows.length > 0) && (
        <Card icon="ti-medal" title="أبرز الطلاب">
          <div className="reports-grid grid-collapse">
            <div className="spotlight-col">
              <div className="spotlight-col-title">
                <i className="ti ti-trophy" /> الأعلى تقييمًا
              </div>
              <Leaderboard rows={topScoreRows} emptyText="لا يوجد بيانات كافية بعد" />
            </div>
            <div className="spotlight-col">
              <div className="spotlight-col-title">
                <i className="ti ti-calendar-check" /> الأعلى حضورًا
              </div>
              <Leaderboard rows={topAttendanceRows} emptyText="لا يوجد بيانات كافية بعد" />
            </div>
          </div>
        </Card>
      )}
    </>
  );
}

/** «سجل الجلسات» — every session in this context, searchable/sortable/paged. */
function SessionHistoryTable({ history }: { history: EvaluationRecord[] }) {
  const nameOf = (r: EvaluationRecord) => (typeof r.student === "string" ? r.student : (r.student?.name ?? "طالب محذوف"));
  const t = useTableControls(history, {
    search: (r) => [nameOf(r)],
    sorters: {
      date: (r) => new Date(r.date).getTime(),
      student: nameOf,
      status: (r) => r.attendanceStatus,
      attendance: (r) => legacyScoresOf(r).attendance,
      hifz: (r) => legacyScoresOf(r).hifz,
      tajweed: (r) => legacyScoresOf(r).tajweed,
      talawah: (r) => legacyScoresOf(r).talawah,
      total: (r) => r.total,
    },
    filters: {
      status: (r, v) => r.attendanceStatus === v,
      student: (r, v) => nameOf(r) === v,
    },
    pageSize: 20,
  });
  const studentNames = useMemo(
    () => [...new Set(history.map(nameOf))].sort((x, y) => x.localeCompare(y, "ar")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history],
  );
  return (
    <>
      <TableToolbar
        t={t}
        placeholder="البحث باسم الطالب..."
        noun="جلسة"
        sortOptions={[
          { key: "date", label: "التاريخ" },
          { key: "student", label: "الطالب" },
          { key: "total", label: "المجموع" },
        ]}
      >
        <TableFilter
          t={t}
          k="status"
          label="كل الحالات"
          options={[
            { value: "حاضر", label: "حاضر" },
            { value: "غائب", label: "غائب" },
            { value: "مستأذن", label: "مستأذن" },
          ]}
        />
        {studentNames.length > 1 && (
          <TableFilter t={t} k="student" label="كل الطلاب" options={studentNames.map((n) => ({ value: n, label: n }))} />
        )}
      </TableToolbar>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <SortTh t={t} k="date">التاريخ</SortTh>
              <SortTh t={t} k="student">الطالب</SortTh>
              <SortTh t={t} k="status">الحالة</SortTh>
              <SortTh t={t} k="attendance">حضور</SortTh>
              <SortTh t={t} k="hifz">حفظ</SortTh>
              <SortTh t={t} k="tajweed">تجويد</SortTh>
              <SortTh t={t} k="talawah">تلاوة</SortTh>
              <SortTh t={t} k="total">المجموع</SortTh>
            </tr>
          </thead>
          <tbody>
            {t.pageRows.map((r) => (
              <tr key={r._id}>
                <td>{toAr(new Date(r.date).toLocaleDateString(AR_LOCALE))}</td>
                <td>{typeof r.student === "string" ? r.student : (r.student?.name ?? "طالب محذوف")}</td>
                <td>
                  <Badge tone={r.attendanceStatus === "حاضر" ? "green" : r.attendanceStatus === "مستأذن" ? "blue" : "red"}>
                    {r.attendanceStatus}
                  </Badge>
                </td>
                <td>
                  {toAr(legacyScoresOf(r).attendance)}/{toAr(MAX_SCORES.attendance)}
                </td>
                <td>
                  {toAr(legacyScoresOf(r).hifz)}/{toAr(MAX_SCORES.hifz)}
                </td>
                <td>
                  {toAr(legacyScoresOf(r).tajweed)}/{toAr(MAX_SCORES.tajweed)}
                </td>
                <td>
                  {toAr(legacyScoresOf(r).talawah)}/{toAr(MAX_SCORES.talawah)}
                </td>
                <td>
                  <strong>
                    {toAr(r.total)}/{toAr(TOTAL_MAX)}
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tbl-pager">
        <Pagination page={t.page} pageSize={t.pageSize} total={t.total} onChange={t.setPage} />
      </div>
    </>
  );
}
