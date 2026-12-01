import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Alert } from "../../components/common/Alert";
import { ScopeTabs } from "../../components/common/ScopeTabs";
import { SkeletonCard } from "../../components/common/Skeleton";
import {
  useTracks,
  useAddTeacherToTrack,
  TRACK_DETAIL_ID_KEY,
  type Track,
  type TrackTeacher,
} from "../../api/tracks";
import { useTeachers } from "../../api/teachers";
import { useStudents, type Student } from "../../api/students";
import {
  useQuranPlans,
  useUpdateQuranPlan,
  useGenerateSchedule,
  useUpdateScheduleEntry,
  PLAN_FORM_HANDOFF_KEY,
  type QuranPlan,
  type RangePoint,
  type ScheduleEntry,
  type PlanType,
  segmentReversed,
  planScheduleRangeLabel,
  isOpenPlan,
  isSlice,
} from "../../api/quran-plans";
import { useOpenWardEntries, useUpsertOpenWard, useDeleteOpenWard, entryStudentId, type OpenWardType } from "../../api/open-ward";
import { inferWardDirection, savedOpenWardTypes, type WardDirection } from "../../lib/openWard";
import { OpenWardPicker, openWardComplete, type OpenWardValue } from "../../components/common/OpenWardPicker";
import { OpenWardLog } from "../../components/common/OpenWardLog";
import { ATTENDANCE_PREFILL_TRACK_KEY } from "../../api/attendance";
import { useEvaluations, useRubric, useBulkEvaluate, type BulkEvaluateRecord } from "../../api/evaluations";
import { DailyReportPrompt } from "../../components/common/DailyReportPrompt";
import {
  useRecordStudentOccurrence,
  useStudentPlanProgressList,
} from "../../api/student-plan-progress";
import {
  IndividualPlanPanel,
  planCoversStudent,
} from "../../components/common/IndividualPlanPanel";
import { TrackStudentsPanel } from "../../components/common/TrackStudentsPanel";
import { ScoreInput } from "../../components/common/ScoreInput";
import { MessageParentsModal } from "../../components/common/MessageParentsModal";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import {
  MAX_SCORES, TOTAL_MAX, legacyScoresOf, totalMaxOf,
  DEFAULT_GRADE_RUBRIC, type GradeCriterion,
} from "../../lib/evaluationRubric";
import { SURAHS } from "../../data/surahs";
import {
  fractionalPage,
  toFlatIndex,
  fromFlatIndex,
  isReversedRange,
  orientSlice,
  isReversedSchedule,
  dayFinishPoint,
  dayDeltaAyahs,
  planFinishPoint,
  nextWardStart,
} from "../../lib/quranRange";
import { toAr, AR_LOCALE } from "../../../lib/format";
import { NdLoader } from "@/redesign/components";

/** Formats a schedule day's page position: a clean page boundary shows as a
 * plain integer, a partial (mid-page) position shows one decimal, e.g. `٢.٧`
 * for a day that only covers 70% of page 2. */
function pageLabel(point: { surahNumber: number; ayah: number }, edge: "start" | "end"): string {
  const { value, isPartial } = fractionalPage(point, edge);
  return isPartial ? toAr(value.toFixed(1)) : toAr(value);
}

const compactInputStyle = { fontSize: 12, padding: "6px 8px" };

/** Compact surah+ayah picker for the schedule table's inline row edit — no
 * built-in label (the table column header already says "من"/"إلى"), just the
 * two selects side by side, sized to sit comfortably inside a table cell.
 *
 * `bounds`, when given (the "actual completion" usage below), restricts BOTH
 * selects to only the surahs/ayat that actually fall inside the day's
 * assigned slice. Without this, the surah select listed all 114 surahs but
 * any pick outside the assignment's own range was silently snapped back by
 * the caller's clamp — on a day whose whole slice sits inside a single surah
 * (the common case), every surah except that one appeared to do nothing when
 * picked, since the value bounced straight back on the next render. The raw
 * schedule row edit (rangeStart/rangeEnd, further below) has no such bound
 * and keeps offering the full list. */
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

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}
function getTeacherName(v: TrackTeacher | string) {
  return typeof v === "object" ? v.name : v;
}
function getTeacherId(v: TrackTeacher | string) {
  return typeof v === "object" ? v._id : v;
}
function fmtTrackDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
function avatarInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");
}
const AV = [
  { bg: "var(--green-pale)", fg: "var(--green)" },
  { bg: "var(--gold-pale)", fg: "#92400e" },
  { bg: "#eff6ff", fg: "#1d4ed8" },
  { bg: "#fde8f0", fg: "#9d174d" },
];
const STATUS_CFG = {
  active: { label: "نشط", tone: "green" as const, color: "var(--green)" },
  upcoming: { label: "قادم", tone: "gold" as const, color: "#d97706" },
  ended: { label: "منتهي", tone: "gray" as const, color: "var(--text3)" },
};

/* ─── day-slider helpers, mirrored from TeacherAttendance.tsx ─── */
const ARABIC_WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function weekdayOf(iso: string): string {
  return ARABIC_WEEKDAYS[new Date(iso + "T00:00:00").getDay()];
}
function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().split("T")[0];
}
function toDateOnly(s: string): string {
  return String(s).slice(0, 10);
}
function fmtDayLabel(iso: string): string {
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

/** Scores are keyed by the active plan's rubric — categories are not known at
 *  compile time any more. */
type StudentEval = {
  attendanceStatus: "حاضر" | "غائب" | "مستأذن";
  scores: Record<string, number>;
};
/** A never-touched row starts at full marks for `auto` criteria (حضور) — same
 * default as the old forced-max behavior — but the teacher can still lower it
 * like any other chip; it's just a starting point now, not enforced. */
function blankEval(rubric: GradeCriterion[]): StudentEval {
  return {
    attendanceStatus: "حاضر",
    scores: Object.fromEntries(rubric.filter((c) => c.auto).map((c) => [c.key, c.max])),
  };
}
/** Absent → 0. Every criterion (`auto` included) takes whatever the teacher
 * entered, bounded by its max — mirrors the server's bulkEvaluate. */
function totalOf(e: StudentEval, rubric: GradeCriterion[]): number {
  if (e.attendanceStatus !== "حاضر") return 0;
  // Rounded: fractional grades (2.5 + 1.1) mustn't show float noise.
  return Math.round(rubric.reduce((a, c) => a + Math.min(e.scores[c.key] ?? 0, c.max), 0) * 100) / 100;
}

type TabKey = "teachers" | "students" | "plan";
const TABS: { value: TabKey; label: string; icon: string }[] = [
  { value: "teachers", label: "المعلمون", icon: "ti-users-group" },
  { value: "students", label: "الطلاب", icon: "ti-users" },
  { value: "plan", label: "الخطة", icon: "ti-target" },
];

/* ─── inline panel (no popup): pick an already-existing plan (of this teacher's) to link to a track ─── */
function LinkPlanPanel({
  track,
  teacherId,
  onLinked,
  onCreateNew,
}: {
  track: Track;
  teacherId?: string;
  onLinked: () => void;
  onCreateNew: () => void;
}) {
  const { data: myPlans = [], isLoading } = useQuranPlans({ teacher: teacherId });
  const updatePlan = useUpdateQuranPlan();

  const linkable = myPlans.filter(
    (p) =>
      p.track !== track._id &&
      (typeof p.track !== "object" || p.track?._id !== track._id),
  );

  function link(plan: QuranPlan) {
    updatePlan.mutate(
      { id: plan._id, targetType: "track", track: track._id },
      { onSuccess: onLinked },
    );
  }

  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: 12,
        padding: "14px 16px",
        marginTop: 12,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>
        <i className="ti ti-link" style={{ marginLeft: 4 }} />
        ربط خطة موجودة بـ"{track.title}"
      </div>

      {isLoading && <NdLoader size={28} className="py-2" />}

      {!isLoading && linkable.length === 0 && (
        <p style={{ margin: "0 0 12px", fontSize: 12, color: "var(--text3)" }}>
          لا توجد خطط أخرى يمكن ربطها بهذا المسار.
        </p>
      )}

      {!isLoading && linkable.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            marginBottom: 14,
            maxHeight: 320,
            overflowY: "auto",
          }}
        >
          {linkable.map((p) => (
            <div
              key={p._id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "10px 12px",
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{p.name}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{p.type}</div>
              </div>
              <button
                className="topbar-btn btn-primary"
                style={{ fontSize: 11, padding: "5px 12px" }}
                disabled={updatePlan.isPending}
                onClick={() => link(p)}
              >
                {updatePlan.isPending ? "جارٍ الربط..." : "ربط"}
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        className="topbar-btn btn-ghost"
        style={{ width: "100%", justifyContent: "center", fontSize: 12 }}
        onClick={onCreateNew}
      >
        <i className="ti ti-plus" /> إنشاء خطة جديدة بدلاً من ذلك
      </button>
    </div>
  );
}

export function TeacherTrackDetail() {
  const { user, showPage, readOnly } = usePortal();
  // Changing the plan or moving students into the halqa is the admin's call;
  // teachers (and read-only supervisors) only see the roster and the plan.
  const isAdmin = user?.role === "admin";
  const teacherId = user?.profileId as string | undefined;
  const [trackId] = useState(() => sessionStorage.getItem(TRACK_DETAIL_ID_KEY));

  // No GET /tracks/:id endpoint used here — reuse the same teacher-scoped list
  // the Tracks page already fetches (small list, cheap) and find this one
  // client-side, exactly as before.
  const { data: tracks = [], isLoading: loadingTracks } = useTracks(undefined, teacherId);
  const { data: allTeachers = [] } = useTeachers();
  const addTeacherToTrack = useAddTeacherToTrack();
  const [addTeacherId, setAddTeacherId] = useState("");
  const track = tracks.find((t) => t._id === trackId);

  // `Student.track` is now the sole membership mechanism — the roster is a
  // direct query, no more halqa-mediated derivation.
  const { data: rosterStudents = [] } = useStudents(
    { track: track?._id },
    { enabled: !!track },
  );
  const roster: Student[] = rosterStudents;
  const [messageParentsOpen, setMessageParentsOpen] = useState(false);

  const [tab, setTab] = useState<TabKey>("students");
  // Only one of the plan tab's expandable sections (link-another-plan /
  // schedule table) can be open at once — opening one closes the others.
  // ("Edit" now navigates to the dedicated plan form page instead.)
  const [openPlanSection, setOpenPlanSection] = useState<"link" | "schedule" | null>(null);
  function togglePlanSection(section: "link" | "schedule") {
    if (!guardDiscardDayEdit()) return;
    setOpenPlanSection((cur) => (cur === section ? null : section));
    setEditingDay(null);
  }
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, StudentEval>>({});
  // Which surah+ayah each student actually reached today, per ward type —
  // defaults to that ward's full assigned end point (i.e. "finished it all")
  // until the teacher pulls it back for a student who fell short. Keyed by
  // `${studentId}::${type}` since a student can now have two independent
  // wards (حفظ and مراجعة) due the same day.
  const [completionOverrides, setCompletionOverrides] = useState<Record<string, RangePoint>>({});
  const recordOccurrence = useRecordStudentOccurrence();
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const [dayNotice, setDayNotice] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [planPanelStudentId, setPlanPanelStudentId] = useState<string | null>(null);

  const { data: linkedPlans = [] } = useQuranPlans(track ? { track: track._id } : undefined);
  // A plan can carry a stale `track` field left over from before its
  // targetType was switched to "students" (see planCoversStudent above), so
  // useQuranPlans({track}) can return several plans for this track — prefer
  // the one actually targeting the whole track (targetType: "track") over a
  // narrower students-only plan that merely still points at it, regardless of
  // which was created/updated more recently.
  const linkedPlan = linkedPlans.find((p) => p.targetType === "track") ?? linkedPlans[0];
  // Reverse-direction plan → display the assigned ward in the plan's own
  // direction ("من" nearer the plan's start). Display-only; storage stays low→high.
  const rangeReversed = !!linkedPlan && segmentReversed(linkedPlan, linkedPlan?.todayAssignments?.[0]?.type);

  // Each student can now have their own effective schedule (absence/shortfall
  // reflow, manual per-student overrides), so "today's assigned portion" is
  // no longer one shared value for the whole track — fetch every covered
  // student's own progress in one batched hook call.
  // Depends on `rosterStudents` (the stable react-query reference), not the
  // derived `roster` array — `roster` is a brand-new array every render, so
  // without `rosterStudents` here this locked onto whatever roster existed at
  // the moment `track`/`linkedPlan` first settled (often still empty, since
  // useStudents resolves later) and never recomputed once the real roster
  // arrived, leaving every student's progress permanently empty.
  const coveredStudentIds = useMemo(() => {
    if (!track || !linkedPlan) return [];
    return roster.map((s) => s._id).filter((id) => planCoversStudent(linkedPlan, id));
  }, [track, linkedPlan, rosterStudents]);
  const progressByStudentId = useStudentPlanProgressList(linkedPlan?._id, coveredStudentIds);

  // Open-ward plan (no fixed range): the teacher records each day what the
  // student actually memorized — see openWardFor/saveStudent below.
  const openPlan = isOpenPlan(linkedPlan);
  const { data: openEntries = [] } = useOpenWardEntries(openPlan ? linkedPlan?._id : undefined);
  const upsertOpenWard = useUpsertOpenWard();
  const deleteOpenWard = useDeleteOpenWard();
  // Unsaved per-student edits, keyed `${studentId}::${type}`.
  const [openWardEdits, setOpenWardEdits] = useState<Record<string, OpenWardValue>>({});
  // Direction the teacher flipped to by hand, same keys — beats any guess.
  const [wardDirEdits, setWardDirEdits] = useState<Record<string, WardDirection>>({});

  const generateSchedule = useGenerateSchedule();
  const updateScheduleEntry = useUpdateScheduleEntry();
  const [editingDay, setEditingDay] = useState<ScheduleEntry | null>(null);
  const [dayRangeStart, setDayRangeStart] = useState<RangePoint>({ surahNumber: 1, ayah: 1 });
  const [dayRangeEnd, setDayRangeEnd] = useState<RangePoint>({ surahNumber: 1, ayah: 1 });
  const [dayPageStart, setDayPageStart] = useState(1);
  const [dayPageEnd, setDayPageEnd] = useState(1);
  const [dayJuz, setDayJuz] = useState(1);
  const [dayError, setDayError] = useState("");

  // Search/filter/sort/pagination for the plan schedule table. Row editing is
  // keyed by `editingDay.occurrenceIndex`, not by visible position, so an open
  // edit survives paging/sorting.
  const scheduleRows = useMemo(() => linkedPlan?.schedule ?? [], [linkedPlan]);
  const scheduleTypes = useMemo(() => [...new Set(scheduleRows.map((s) => s.type))], [scheduleRows]);
  const schedTbl = useTableControls(scheduleRows, {
    search: (s) => [surahName(s.surahStart), surahName(s.surahEnd), s.juz, s.type],
    sorters: {
      idx: (s) => s.occurrenceIndex,
      date: (s) => toDateOnly(s.date),
      juz: (s) => s.juz,
      pages: (s) => Math.min(s.pageStart, s.pageEnd),
    },
    filters: {
      type: (s, v) => s.type === v,
      when: (s, v) => {
        const d = toDateOnly(s.date);
        const nowD = new Date();
        const todayIso = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}-${String(nowD.getDate()).padStart(2, "0")}`;
        return v === "past" ? d < todayIso : v === "today" ? d === todayIso : d > todayIso;
      },
    },
    pageSize: 20,
  });

  // True while the day-edit panel is open and its fields differ from the day
  // it was opened with — i.e. there's something that would be silently lost
  // by switching tabs/sections, editing a different day, or regenerating.
  function isDayEditDirty(): boolean {
    if (!editingDay) return false;
    return (
      dayRangeStart.surahNumber !== editingDay.surahStart ||
      dayRangeStart.ayah !== editingDay.ayahStart ||
      dayRangeEnd.surahNumber !== editingDay.surahEnd ||
      dayRangeEnd.ayah !== editingDay.ayahEnd ||
      dayPageStart !== editingDay.pageStart ||
      dayPageEnd !== editingDay.pageEnd ||
      dayJuz !== editingDay.juz
    );
  }
  /** Asks for confirmation before discarding an in-progress, unsaved day edit.
   * Returns true when it's safe to proceed (nothing to lose, or the teacher
   * confirmed discarding it). */
  function guardDiscardDayEdit(): boolean {
    if (!isDayEditDirty()) return true;
    return window.confirm(
      "لديك تعديل غير محفوظ على توزيع أحد الأيام — سيتم فقده إذا واصلت. هل تريد تجاهل التعديل والمتابعة؟",
    );
  }

  // First time anyone opens the schedule table, freeze it into the DB
  // automatically so it's a real record from that point on (see
  // generateSchedule in quran-plan.controller.ts).
  function handleScheduleToggle() {
    if (!guardDiscardDayEdit()) return;
    const opening = openPlanSection !== "schedule";
    setOpenPlanSection(opening ? "schedule" : null);
    setEditingDay(null);
    if (opening && linkedPlan && !linkedPlan.scheduleIsPersisted) {
      generateSchedule.mutate(linkedPlan._id, { onError: (e) => toast.error((e as Error).message) });
    }
  }

  function startEditDay(entry: ScheduleEntry) {
    if (editingDay?.occurrenceIndex === entry.occurrenceIndex) return;
    if (!guardDiscardDayEdit()) return;
    setEditingDay(entry);
    setDayRangeStart({ surahNumber: entry.surahStart, ayah: entry.ayahStart });
    setDayRangeEnd({ surahNumber: entry.surahEnd, ayah: entry.ayahEnd });
    setDayPageStart(entry.pageStart);
    setDayPageEnd(entry.pageEnd);
    setDayJuz(entry.juz);
    setDayError("");
  }

  function handleRegenerateSchedule() {
    if (!linkedPlan || !guardDiscardDayEdit()) return;
    setEditingDay(null);
    generateSchedule.mutate(linkedPlan._id, { onError: (e) => toast.error((e as Error).message) });
  }

  async function saveEditDay() {
    if (!linkedPlan || !editingDay) return;
    const startsBeforeEnd =
      dayRangeStart.surahNumber < dayRangeEnd.surahNumber ||
      (dayRangeStart.surahNumber === dayRangeEnd.surahNumber &&
        dayRangeStart.ayah <= dayRangeEnd.ayah);
    if (!startsBeforeEnd) {
      setDayError("نقطة البداية يجب أن تسبق نقطة النهاية");
      return;
    }
    if (dayPageStart > dayPageEnd) {
      setDayError("صفحة البداية يجب أن تسبق صفحة النهاية");
      return;
    }
    setDayError("");
    try {
      await updateScheduleEntry.mutateAsync({
        id: linkedPlan._id,
        occurrenceIndex: editingDay.occurrenceIndex,
        surahStart: dayRangeStart.surahNumber,
        ayahStart: dayRangeStart.ayah,
        surahEnd: dayRangeEnd.surahNumber,
        ayahEnd: dayRangeEnd.ayah,
        pageStart: dayPageStart,
        pageEnd: dayPageEnd,
        juz: dayJuz,
      });
      setEditingDay(null);
    } catch (e) {
      setDayError((e as Error).message);
    }
  }

  // Local calendar date, not UTC (`toISOString()` lags a day behind local
  // wall-clock time for the first `offset` hours of each day in any UTC+ tz).
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const { scheduledSet, scheduledSorted, assignmentByDate, dayChips, effectiveDate } =
    useMemo(() => {
      const set = new Set<string>();
      const byDate = new Map<string, (ScheduleEntry & { type: PlanType })[]>();
      for (const e of linkedPlan?.schedule ?? []) {
        if (!e.date) continue;
        const d = toDateOnly(e.date);
        set.add(d);
        const list = byDate.get(d) ?? [];
        list.push(e);
        byDate.set(d, list);
      }
      const sorted = Array.from(set).sort();
      const chips = sorted.length ? buildDayChips(sorted[0], sorted[sorted.length - 1], today) : [];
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
    }, [linkedPlan, selectedDate, today]);

  // No active plan (no scheduled days) → attendance/evaluation can't be saved
  // until a plan is added, so the save controls are disabled.
  const noActivePlan = scheduledSorted.length === 0;

  // Block an actual tab close/refresh/URL navigation while a day edit is
  // unsaved — browsers show their own built-in confirmation text (custom
  // messages are ignored by modern browsers), but it does stop the leave.
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (isDayEditDirty()) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingDay, dayRangeStart, dayRangeEnd]);

  // Reset per-student edits when the effective day changes, so one day's
  // edits don't leak into another day for the same students.
  useEffect(() => {
    setOverrides({});
    setUnlockedIds(new Set());
    setCompletionOverrides({});
    setOpenWardEdits({});
    setWardDirEdits({});
    setExpandedStudentId(null);
    setDayNotice(null);
  }, [effectiveDate]);

  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = trackRef.current?.querySelector(".day-chip.active") as HTMLElement | null;
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [effectiveDate, dayChips]);

  const { data: savedForDay = [], isFetched: savedForDayReady } = useEvaluations(
    track ? { track: track._id, from: effectiveDate, to: effectiveDate } : undefined,
  );
  const savedById: Record<string, StudentEval> = {};
  for (const r of savedForDay) {
    const id = typeof r.student === "string" ? r.student : r.student._id;
    savedById[id] = {
      attendanceStatus: r.attendanceStatus,
      scores: Object.fromEntries((r.criteria ?? []).map((c) => [c.key, c.value])),
    };
  }
  // Grading split comes from the plan governing this track; falls back to the
  // historical default when no single plan resolves.
  const { data: rubricData } = useRubric(track ? { track: track._id } : undefined);
  const rubric = rubricData?.rubric ?? DEFAULT_GRADE_RUBRIC;
  const rubricTotalMax = totalMaxOf(rubric);

  const bulkEvaluate = useBulkEvaluate();

  // Once a student's save succeeds, re-lock their row automatically — reopening
  // it again requires an explicit "تعديل" tap, same "sent once" guard as
  // TeacherAttendance but scoped to a single student instead of the whole day.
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

  const isFutureDay = effectiveDate > today;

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
  function toggleStudent(studentId: string) {
    setExpandedStudentId((cur) => (cur === studentId ? null : studentId));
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

  // The types due on the selected day of an open-ward plan (its date-only schedule).
  const openTypes: OpenWardType[] = openPlan
    ? (assignmentByDate.get(effectiveDate) ?? []).map((a) => a.type as OpenWardType)
    : [];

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

  function saveStudent(studentId: string, studentName: string) {
    if (!track || isFutureDay) return;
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
      { teacher: teacherId!, track: track._id, date: effectiveDate, records },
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
              const status = e.attendanceStatus !== "حاضر" ? "absent" : delta < 0 ? "partial" : "done";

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

  function togglePlanPanel(studentId: string) {
    setPlanPanelStudentId((cur) => (cur === studentId ? null : studentId));
  }

  function takeAttendance() {
    if (!track) return;
    sessionStorage.setItem(ATTENDANCE_PREFILL_TRACK_KEY, track._id);
    showPage("attendance");
  }
  function createNewPlan() {
    if (!track) return;
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "create", trackId: track._id }));
    showPage("planform");
  }
  // A track's students are always exactly its own roster now (single-track-
  // per-student), so there's no per-student ambiguity to resolve — the
  // handoff is identical to createNewPlan's.
  function editLinkedPlan() {
    if (!linkedPlan) return;
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "edit", plan: linkedPlan }));
    showPage("planform");
  }
  function createPlanForStudent(_studentId: string) {
    if (!track) return;
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "create", trackId: track._id }));
    showPage("planform");
  }

  useTopbar(
    "ti-calendar-event",
    track?.title ?? "تفاصيل المسار",
    <div style={{ display: "flex", gap: 8 }}>
      <button
        className="topbar-btn btn-ghost"
        onClick={() => {
          if (guardDiscardDayEdit()) showPage("tracks");
        }}
      >
        <i className="ti ti-arrow-right" /> المسارات
      </button>
      {track && (
        <button
          className="topbar-btn btn-primary"
          onClick={() => {
            if (guardDiscardDayEdit()) takeAttendance();
          }}
        >
          <i className="ti ti-calendar-check" /> تسجيل الحضور
        </button>
      )}
    </div>,
  );

  if (!trackId) {
    return (
      <Alert tone="warning">
        لم يتم تحديد مسار. عد إلى صفحة المسارات واختر مساراً لعرض تفاصيله.
      </Alert>
    );
  }
  if (loadingTracks) return <SkeletonCard lines={4} />;
  if (!track) return <Alert tone="danger">هذا المسار غير موجود أو لم تعد مُسنَداً إليه.</Alert>;

  const cfg = STATUS_CFG[track.status];
  const enrolled = roster.length;
  const pct = Math.min(100, Math.round((enrolled / track.maxStudents) * 100));
  const barClr = pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "var(--green)";
  // Each student's own assigned portion(s) for the selected day — falls back
  // to the shared plan schedule (assignmentByDate) for anyone with no
  // individual overlay yet, matching the API's own graceful-degradation
  // behavior. Plural: a day can now carry up to one entry per type (حفظ and
  // مراجعة) when both share the same weekday, instead of always exactly one.
  function assignmentsForStudent(studentId: string): (ScheduleEntry & { type: PlanType })[] {
    const perStudent = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter(
      (o) => toDateOnly(o.date) === effectiveDate,
    );
    return perStudent.length > 0 ? perStudent : (assignmentByDate.get(effectiveDate) ?? []);
  }

  return (
    <>
      <Card
        icon="ti-calendar-event"
        title={track.title}
        headerExtra={<Badge tone={cfg.tone}>{cfg.label}</Badge>}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          <span
            style={{
              fontSize: 11,
              background: "var(--cream)",
              color: "var(--text2)",
              borderRadius: 6,
              padding: "2px 8px",
            }}
          >
            {track.type}
          </span>
          {track.isOnline && (
            <span
              style={{
                fontSize: 11,
                background: "#eff6ff",
                color: "#1d4ed8",
                borderRadius: 6,
                padding: "2px 8px",
              }}
            >
              <i className="ti ti-wifi" style={{ marginLeft: 3 }} />
              أونلاين
            </span>
          )}
        </div>

        <div
          className="grid-collapse"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px 14px",
            fontSize: 12,
            marginBottom: track.isOnline && track.meetLink ? 14 : 0,
          }}
        >
          {[
            { icon: "ti-clock", label: "الوقت", val: track.timeSlot },
            { icon: "ti-calendar-repeat", label: "الأيام", val: linkedPlan ? (linkedPlan.days.join("، ") || "—") : "لم تُحدَّد خطة بعد" },
            { icon: "ti-calendar", label: "مدة الخطة", val: linkedPlan ? planScheduleRangeLabel(linkedPlan, fmtTrackDate) : "لم تُحدَّد خطة بعد" },
          ].map(({ icon, label, val }) => (
            <div key={label} style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
              <i
                className={`ti ${icon}`}
                style={{ color: "var(--green)", marginTop: 1, flexShrink: 0 }}
              />
              <div>
                <div style={{ fontSize: 10, color: "var(--text3)", lineHeight: 1 }}>{label}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginTop: 1 }}>
                  {val}
                </div>
              </div>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 6, gridColumn: "1 / -1" }}>
            <i
              className={`ti ${track.isOnline ? "ti-video" : "ti-map-pin"}`}
              style={{ color: "var(--green)", marginTop: 1, flexShrink: 0 }}
            />
            <div>
              <div style={{ fontSize: 10, color: "var(--text3)", lineHeight: 1 }}>المسجد</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginTop: 1 }}>
                {track.isOnline ? "أونلاين" : (typeof track.masjid === "object" ? track.masjid.name : track.masjid)}
              </div>
            </div>
          </div>
        </div>

        {track.isOnline && track.meetLink && (
          <a
            href={track.meetLink}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              color: "#1d4ed8",
              background: "#eff6ff",
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid rgba(29,78,216,0.2)",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            <i className="ti ti-video" /> انضم للجلسة
          </a>
        )}
      </Card>

      <div style={{ margin: "14px 0" }}>
        <ScopeTabs
          options={TABS}
          value={tab}
          onChange={(v) => {
            if (guardDiscardDayEdit()) setTab(v as TabKey);
          }}
        />
      </div>

      {tab === "teachers" && (
        <Card
          icon="ti-users-group"
          title="المعلمون"
          headerExtra={
            <span style={{ fontSize: 12, color: "var(--text2)" }}>
              {track.teachers.length} معلم
            </span>
          }
        >
          {track.teachers.length === 0 ? (
            <div style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
              لا يوجد معلمون مُسنَدون لهذا المسار
            </div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {track.teachers.map((tc, i) => {
                const c = AV[i % AV.length];
                return (
                  <div
                    key={getTeacherName(tc) + i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      background: c.bg,
                      color: c.fg,
                      borderRadius: 99,
                      padding: "6px 14px 6px 6px",
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: c.fg,
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 800,
                      }}
                    >
                      {avatarInitials(getTeacherName(tc))}
                    </div>
                    {getTeacherName(tc)}
                  </div>
                );
              })}
            </div>
          )}
          {(() => {
            const availableTeachers = allTeachers.filter(
              (t) => !track.teachers.some((tc) => getTeacherId(tc) === t._id),
            );
            return (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "var(--text2)" }}>
                  <i className="ti ti-user-plus" style={{ marginLeft: 5, color: "var(--green)" }} />
                  إضافة معلم إلى هذا المسار
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <select
                    className="form-input"
                    style={{ flex: 1, fontSize: 13 }}
                    value={addTeacherId}
                    onChange={(e) => setAddTeacherId(e.target.value)}
                  >
                    <option value="">— اختر معلماً —</option>
                    {availableTeachers.map((t) => (
                      <option key={t._id} value={t._id}>{t.name}</option>
                    ))}
                  </select>
                  <button
                    className="topbar-btn btn-primary"
                    style={{ padding: "0 16px", whiteSpace: "nowrap", fontSize: 13 }}
                    disabled={!addTeacherId || addTeacherToTrack.isPending}
                    onClick={async () => {
                      if (!addTeacherId) return;
                      try {
                        await addTeacherToTrack.mutateAsync({ id: track._id, teacherId: addTeacherId });
                        setAddTeacherId("");
                        toast.success("تمت إضافة المعلم");
                      } catch (e) {
                        toast.error((e as Error).message);
                      }
                    }}
                  >
                    {addTeacherToTrack.isPending
                      ? <i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} />
                      : <><i className="ti ti-plus" /> إضافة</>}
                  </button>
                </div>
                {availableTeachers.length === 0 && (
                  <p style={{ margin: "8px 0 0", fontSize: 11, color: "var(--text3)" }}>
                    كل المعلمين المسجّلين مُسنَدون بالفعل لهذا المسار.
                  </p>
                )}
              </div>
            );
          })()}
        </Card>
      )}

      {tab === "students" && (
        <>
          <Card
            icon="ti-user-check"
            title="عدد الطلاب"
            headerExtra={
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {!readOnly && roster.length > 0 && (
                  <button
                    type="button"
                    className="topbar-btn btn-ghost"
                    style={{ fontSize: 12, padding: "5px 10px" }}
                    onClick={() => setMessageParentsOpen(true)}
                  >
                    <i className="ti ti-message-2" /> مراسلة أولياء الأمور
                  </button>
                )}
                <span style={{ fontSize: 12, fontWeight: 700, color: barClr }}>
                  {enrolled} / {track.maxStudents}
                </span>
              </span>
            }
          >
            <TrackStudentsPanel track={track} canTransfer={isAdmin} />
          </Card>
          <MessageParentsModal
            open={messageParentsOpen}
            onClose={() => setMessageParentsOpen(false)}
            trackId={track._id}
            students={roster}
          />

          {scheduledSorted.length > 0 && (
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
                          setDayNotice(
                            `${fmtDayLabel(d.iso)} — هذا اليوم غير مشمول بخطة الحفظ الحالية`,
                          );
                          return;
                        }
                        setDayNotice(null);
                        setSelectedDate(d.iso);
                      }}
                      title={enabled ? fmtDayLabel(d.iso) : "لا يوجد خطة لهذا اليوم"}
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
                  if (i >= 0 && i < scheduledSorted.length - 1)
                    setSelectedDate(scheduledSorted[i + 1]);
                }}
                disabled={scheduledSorted.indexOf(effectiveDate) >= scheduledSorted.length - 1}
                aria-label="اليوم التالي"
              >
                <i className="ti ti-chevron-left" />
              </button>
            </div>
          )}

          {dayNotice && (
            <Alert tone="warning" icon="ti-calendar-off">
              {dayNotice}
            </Alert>
          )}

          {scheduledSorted.length === 0 && (
            <Alert tone="warning">
              لا يوجد خطة حفظ نشطة لهذا المسار — لا يمكن تسجيل الحضور والتقييم قبل إضافة خطة. أضف
              خطة من تبويب "الخطة" أولاً لتفعيل التسجيل والتقويم.
            </Alert>
          )}

          {isFutureDay && (
            <Alert tone="warning" icon="ti-clock">
              هذا اليوم لم يحن بعد — لا يمكن تسجيل الحضور والتقييم مسبقًا لجلسة لم تُعقد.
            </Alert>
          )}

          {!readOnly && track && (
            <DailyReportPrompt
              trackId={track._id}
              date={effectiveDate}
              total={roster.length}
              recorded={roster.filter((st) => !!savedById[st._id]).length}
              ready={savedForDayReady}
              disabled={isFutureDay}
            />
          )}

          <Card
            icon="ti-users"
            title="طلاب المسار"
            headerExtra={
              <span style={{ fontSize: 12, color: "var(--text2)" }}>
                {fmtDayLabel(effectiveDate)}
              </span>
            }
          >
            {enrolled === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                لا يوجد طلاب مسجّلون بعد
              </div>
            ) : (
              <div className="att-list">
                {roster.map((s) => {
                  const name = s.name;
                  const id = s._id;
                  const e = evalFor(id);
                  // Absent and excused both mean "not present" — no grades, no ward.
                  const isAbsent = e.attendanceStatus !== "حاضر";
                  const isExcused = e.attendanceStatus === "مستأذن";
                  const isExpanded = expandedStudentId === id;
                  const hasSaved = !!savedById[id];
                  const isUnlocked = unlockedIds.has(id);
                  const controlsLocked = isFutureDay || (hasSaved && !isUnlocked);
                  const hasIndividualPlan = !!linkedPlan && planCoversStudent(linkedPlan, id);
                  const assignments = hasIndividualPlan ? assignmentsForStudent(id) : [];
                  return (
                    <div
                      key={id}
                      className={`att-row ${isAbsent && isExpanded ? "is-absent" : ""}`}
                    >
                      <div
                        className="att-row-top"
                        style={{ cursor: "pointer" }}
                        onClick={() => toggleStudent(id)}
                      >
                        <div className="att-avatar">{avatarInitials(name)}</div>
                        <div className="att-info">
                          <div className="att-name">{name}</div>
                          <div className="att-sub">
                            {hasSaved
                              ? `${e.attendanceStatus} — ${toAr(totalOf(e, rubric))}/${toAr(rubricTotalMax)}${isUnlocked ? " (وضع التعديل)" : ""}`
                              : "لم يُسجَّل لهذا اليوم بعد"}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="topbar-btn btn-ghost"
                          style={{ padding: "6px 10px" }}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            toggleStudent(id);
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
                              const reversed = reversedForStudent(id, assignment.type);
                              const a = orientSlice(assignment, reversed);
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
                                          <Badge
                                            tone={assignment.type === "حفظ" ? "green" : "gold"}
                                          >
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
                                        {surahName(a.surahStart)} : {toAr(a.ayahStart)}
                                      </span>
                                      <i className="ti ti-arrow-left assignment-arrow" />
                                      <span>
                                        {surahName(a.surahEnd)} : {toAr(a.ayahEnd)}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="assignment-meta">
                                    <span className="assignment-pill">
                                      <i className="ti ti-file-text" />
                                      {a.pageEnd !== a.pageStart
                                        ? `من صفحة ${toAr(a.pageStart)} إلى صفحة ${toAr(a.pageEnd)}`
                                        : `صفحة ${toAr(a.pageStart)}`}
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
                              تم تسجيل حضور وتقييم {name} لهذا اليوم. اضغط "تعديل" لتصحيح البيانات.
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
                              onClick={() => setAttendance(id, "حاضر")}
                            >
                              <i className="ti ti-check" /> حاضر
                            </button>
                            <button
                              type="button"
                              disabled={controlsLocked}
                              className={isAbsent && !isExcused ? "active absent" : ""}
                              onClick={() => setAttendance(id, "غائب")}
                            >
                              <i className="ti ti-x" /> غائب
                            </button>
                            <button
                              type="button"
                              disabled={controlsLocked}
                              className={isExcused ? "active excused" : ""}
                              onClick={() => setAttendance(id, "مستأذن")}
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
                                value={openWardFor(id, t)}
                                suggestedFrom={suggestedFromFor(id, t)}
                                disabled={controlsLocked}
                                SurahAyah={CompactSurahAyah}
                                onChange={(v) => setOpenWardEdits((prev) => ({ ...prev, [`${id}::${t}`]: v }))}
                                direction={wardDirectionFor(id, t, true) ?? "forward"}
                                onDirectionChange={(d) => setWardDirEdits((prev) => ({ ...prev, [`${id}::${t}`]: d }))}
                              />
                            ))}

                          {!openPlan && !isAbsent &&
                            assignments.map((assignment) => {
                              // "وصل إلى" and the leftover are both measured in the plan's
                              // own direction: a reverse day is worked from its high end
                              // down, so it's complete once the student reaches its low end.
                              const reversedHere = reversedForStudent(id, assignment.type);
                              const actualPoint = completedPointFor(id, assignment);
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
                                      bounds={reachedBounds(assignment, id)}
                                      onChange={(v) =>
                                        setCompletedPoint(
                                          id,
                                          assignment.type,
                                          clampReached(v, assignment, id),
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
                                            id,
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
                                  onChange={(n) => setScore(id, cat.key, n)}
                                />
                              </div>
                            ))}
                            <span className={`eval-total ${totalOf(e, rubric) === 0 ? "zero" : ""}`}>
                              {toAr(totalOf(e, rubric))}/{toAr(rubricTotalMax)}
                            </span>
                          </div>

                          {hasIndividualPlan && (
                            <button
                              type="button"
                              className="topbar-btn btn-ghost"
                              style={{ fontSize: 11, padding: "5px 10px", marginBottom: 4 }}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                togglePlanPanel(id);
                              }}
                            >
                              {planPanelStudentId === id ? (
                                <>
                                  <i className="ti ti-chevron-up" /> {openPlan ? "إخفاء سجل الورد" : "إخفاء الخطة الفردية"}
                                </>
                              ) : openPlan ? (
                                <>
                                  <i className="ti ti-notebook" /> سجل ورد الطالب
                                </>
                              ) : progressByStudentId[id]?.progressIsPersisted ? (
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

                          {hasIndividualPlan && linkedPlan && planPanelStudentId === id && (
                            openPlan
                              ? <OpenWardLog planId={linkedPlan._id} studentId={id} />
                              : linkedPlan.segments.length > 1
                              ? linkedPlan.segments.map((seg) => (
                                <IndividualPlanPanel
                                  key={seg.type}
                                  planId={linkedPlan._id}
                                  studentId={id}
                                  studentName={name}
                                  basePlan={linkedPlan}
                                  type={seg.type}
                                />
                              ))
                              : (
                                <IndividualPlanPanel
                                  planId={linkedPlan._id}
                                  studentId={id}
                                  studentName={name}
                                  basePlan={linkedPlan}
                                />
                              )
                          )}

                          {!hasIndividualPlan && (
                            <button
                              type="button"
                              className="topbar-btn btn-ghost"
                              style={{
                                fontSize: 11,
                                padding: "5px 10px",
                                marginBottom: 4,
                                color: "var(--green)",
                                borderColor: "rgba(26,92,42,0.25)",
                              }}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                createPlanForStudent(id);
                              }}
                            >
                              <i className="ti ti-plus" /> أضف خطة للمسار
                            </button>
                          )}

                          <div
                            style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}
                          >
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
                                onClick={() => unlockStudent(id)}
                              >
                                <i className="ti ti-edit" /> تعديل
                              </button>
                            ) : (
                              <button
                                className="topbar-btn btn-primary"
                                style={{ padding: "8px 18px" }}
                                onClick={() => saveStudent(id, name)}
                                disabled={bulkEvaluate.isPending || noActivePlan}
                                title={noActivePlan ? "أضف خطة أولاً لتفعيل الحفظ" : undefined}
                              >
                                {bulkEvaluate.isPending && lastSavedId === id ? (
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
        </>
      )}

      {tab === "plan" && (
        <Card
          icon="ti-target"
          title="الخطة القرآنية"
          headerExtra={
            linkedPlan?.progress ? (
              <Badge tone="green">{linkedPlan.progress.percent}%</Badge>
            ) : undefined
          }
        >
          {linkedPlan ? (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
                {linkedPlan.name}
              </div>
              {linkedPlan.progress && (
                <div style={{ margin: "6px 0 12px" }}>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${linkedPlan.progress.percent}%` }}
                    />
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
                    {linkedPlan.juzProgress
                      ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء`
                      : ""}
                    {" · "}
                    {linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                  </div>
                </div>
              )}
              <div
                style={{
                  borderRadius: 10,
                  padding: "10px 12px",
                  background: linkedPlan.todayAssignments.length > 0 ? "var(--green-pale)" : "var(--cream)",
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: linkedPlan.todayAssignments.length > 0 ? "var(--green)" : "var(--text3)",
                    marginBottom: linkedPlan.todayAssignments.length > 0 ? 4 : 0,
                  }}
                >
                  <i className="ti ti-calendar-star" style={{ marginLeft: 4 }} />
                  الجزء المطلوب اليوم
                </div>
                {linkedPlan.todayAssignments.length > 0 ? (
                  linkedPlan.todayAssignments.map((entry, idx) => {
                    if (!isSlice(entry)) {
                      return (
                        <div key={idx} style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, marginTop: idx > 0 ? 4 : 0 }}>
                          {linkedPlan.todayAssignments.length > 1 && (
                            <span style={{ fontWeight: 400, color: "var(--text2)" }}>{entry.type} · </span>
                          )}
                          ورد حر — يُسجَّل في الحلقة
                        </div>
                      );
                    }
                    const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                    return (
                      <div key={idx} style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, marginTop: idx > 0 ? 4 : 0 }}>
                        {linkedPlan.todayAssignments.length > 1 && (
                          <span style={{ fontWeight: 400, color: "var(--text2)" }}>{entry.type} · </span>
                        )}
                        {surahName(a.surahStart)} : {a.ayahStart}
                        {" — "}
                        {surahName(a.surahEnd)} : {a.ayahEnd} (صفحة {a.pageStart}
                        {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
                      </div>
                    );
                  })
                ) : (
                  <div style={{ fontSize: 11, color: "var(--text3)" }}>لا يوجد جزء مخصص لليوم</div>
                )}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {isAdmin && (
                  <>
                    <button className="topbar-btn btn-primary" onClick={editLinkedPlan}>
                      <i className="ti ti-pencil" /> تعديل الخطة
                    </button>
                    <button className="topbar-btn btn-ghost" onClick={() => togglePlanSection("link")}>
                      <i className={`ti ${openPlanSection === "link" ? "ti-x" : "ti-refresh"}`} />{" "}
                      {openPlanSection === "link" ? "إلغاء" : "ربط خطة أخرى"}
                    </button>
                  </>
                )}
                {!openPlan && linkedPlan.schedule.length > 0 && (
                  <button className="topbar-btn btn-ghost" onClick={handleScheduleToggle}>
                    <i
                      className={`ti ${openPlanSection === "schedule" ? "ti-chevron-up" : "ti-calendar-stats"}`}
                    />{" "}
                    {openPlanSection === "schedule"
                      ? "إخفاء توزيع الأيام"
                      : "عرض توزيع الأيام والصفحات"}
                  </button>
                )}
              </div>

              {openPlan && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", marginBottom: 8 }}>
                    <i className="ti ti-notebook" style={{ marginLeft: 4 }} />سجل الورد
                  </div>
                  <OpenWardLog planId={linkedPlan._id} />
                </div>
              )}

              {!openPlan && openPlanSection === "schedule" && (
                <div style={{ marginTop: 14 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: 11, color: "var(--text3)" }}>
                      {generateSchedule.isPending ? (
                        <>
                          <i
                            className="ti ti-loader-2"
                            style={{ animation: "spin 1s linear infinite", marginLeft: 4 }}
                          />
                          جارٍ حفظ التوزيع...
                        </>
                      ) : linkedPlan.scheduleIsPersisted ? (
                        <>
                          <i
                            className="ti ti-database-check"
                            style={{ marginLeft: 4, color: "var(--green)" }}
                          />
                          توزيع محفوظ في قاعدة البيانات
                        </>
                      ) : (
                        <>
                          <i className="ti ti-refresh" style={{ marginLeft: 4 }} />
                          توزيع محسوب مؤقتًا (غير محفوظ)
                        </>
                      )}
                    </span>
                    <button
                      className="topbar-btn btn-ghost"
                      style={{ fontSize: 11, padding: "5px 10px" }}
                      onClick={handleRegenerateSchedule}
                      disabled={generateSchedule.isPending}
                    >
                      <i className="ti ti-device-floppy" />{" "}
                      {linkedPlan.scheduleIsPersisted
                        ? "إعادة الحفظ من الإعدادات الحالية"
                        : "حفظ التوزيع في قاعدة البيانات"}
                    </button>
                  </div>
                  <TableToolbar
                    t={schedTbl}
                    placeholder="البحث باسم السورة أو رقم الجزء..."
                    noun="يوم"
                    sortOptions={[
                      { key: "idx", label: "#" },
                      { key: "date", label: "التاريخ" },
                      { key: "juz", label: "الجزء" },
                      { key: "pages", label: "الصفحات" },
                    ]}
                  >
                    <TableFilter
                      t={schedTbl}
                      k="when"
                      label="كل الأيام"
                      options={[
                        { value: "past", label: "أيام سابقة" },
                        { value: "today", label: "اليوم" },
                        { value: "upcoming", label: "قادمة" },
                      ]}
                    />
                    {scheduleTypes.length > 1 && (
                      <TableFilter
                        t={schedTbl}
                        k="type"
                        label="كل الأنواع"
                        options={scheduleTypes.map((ty) => ({ value: ty, label: ty }))}
                      />
                    )}
                  </TableToolbar>
                  <div className="tbl-wrap" style={{ maxHeight: "50vh" }}>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <SortTh t={schedTbl} k="idx">#</SortTh>
                          <SortTh t={schedTbl} k="date">التاريخ</SortTh>
                          <SortTh t={schedTbl} k="juz">الجزء</SortTh>
                          <th>من</th>
                          <th>إلى</th>
                          <SortTh t={schedTbl} k="pages">الصفحات</SortTh>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {schedTbl.pageRows.map((s) => {
                          const isEditingRow = editingDay?.occurrenceIndex === s.occurrenceIndex;
                          if (!isEditingRow) {
                            return (
                              <tr key={s.occurrenceIndex}>
                                <td>{toAr(s.occurrenceIndex)}</td>
                                <td>{fmtDayLabel(toDateOnly(s.date))}</td>
                                <td>
                                  <Badge tone="green">جزء {toAr(s.juz)}</Badge>
                                </td>
                                <td>
                                  {surahName(rangeReversed ? s.surahEnd : s.surahStart)} :{" "}
                                  {toAr(rangeReversed ? s.ayahEnd : s.ayahStart)}
                                </td>
                                <td>
                                  {surahName(rangeReversed ? s.surahStart : s.surahEnd)} :{" "}
                                  {toAr(rangeReversed ? s.ayahStart : s.ayahEnd)}
                                </td>
                                <td>
                                  {rangeReversed ? (
                                    <>
                                      {pageLabel(
                                        { surahNumber: s.surahEnd, ayah: s.ayahEnd },
                                        "end",
                                      )}
                                      {" - "}
                                      {pageLabel(
                                        { surahNumber: s.surahStart, ayah: s.ayahStart },
                                        "start",
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {pageLabel(
                                        { surahNumber: s.surahStart, ayah: s.ayahStart },
                                        "start",
                                      )}
                                      {" - "}
                                      {pageLabel(
                                        { surahNumber: s.surahEnd, ayah: s.ayahEnd },
                                        "end",
                                      )}
                                    </>
                                  )}
                                </td>
                                <td>
                                  {linkedPlan.scheduleIsPersisted && (
                                    <button
                                      className="topbar-btn btn-ghost"
                                      style={{ padding: "4px 9px", fontSize: 11 }}
                                      onClick={() => startEditDay(s)}
                                    >
                                      <i className="ti ti-pencil" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          }
                          return (
                            <tr key={s.occurrenceIndex} style={{ background: "var(--green-pale)" }}>
                              <td>{toAr(s.occurrenceIndex)}</td>
                              <td>{fmtDayLabel(toDateOnly(s.date))}</td>
                              <td>
                                <input
                                  type="number"
                                  min={1}
                                  max={30}
                                  className="form-input"
                                  style={{ ...compactInputStyle, width: 52 }}
                                  value={dayJuz}
                                  onChange={(e) =>
                                    setDayJuz(
                                      Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                                    )
                                  }
                                />
                              </td>
                              <td style={{ minWidth: 170 }}>
                                <CompactSurahAyah
                                  value={dayRangeStart}
                                  onChange={setDayRangeStart}
                                />
                              </td>
                              <td style={{ minWidth: 170 }}>
                                <CompactSurahAyah value={dayRangeEnd} onChange={setDayRangeEnd} />
                              </td>
                              <td>
                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                  <input
                                    type="number"
                                    min={1}
                                    max={604}
                                    className="form-input"
                                    style={{ ...compactInputStyle, width: 56 }}
                                    value={dayPageStart}
                                    onChange={(e) =>
                                      setDayPageStart(
                                        Math.max(1, Math.min(604, Number(e.target.value) || 1)),
                                      )
                                    }
                                  />
                                  <span style={{ color: "var(--text3)" }}>-</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={604}
                                    className="form-input"
                                    style={{ ...compactInputStyle, width: 56 }}
                                    value={dayPageEnd}
                                    onChange={(e) =>
                                      setDayPageEnd(
                                        Math.max(1, Math.min(604, Number(e.target.value) || 1)),
                                      )
                                    }
                                  />
                                </div>
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button
                                    className="topbar-btn btn-primary"
                                    style={{ padding: "6px 10px", fontSize: 11 }}
                                    onClick={saveEditDay}
                                    disabled={updateScheduleEntry.isPending}
                                    title="حفظ"
                                  >
                                    {updateScheduleEntry.isPending ? (
                                      <i
                                        className="ti ti-loader-2"
                                        style={{ animation: "spin 1s linear infinite" }}
                                      />
                                    ) : (
                                      <i className="ti ti-check" />
                                    )}
                                  </button>
                                  <button
                                    className="topbar-btn btn-ghost"
                                    style={{ padding: "6px 10px", fontSize: 11 }}
                                    onClick={() => {
                                      if (guardDiscardDayEdit()) setEditingDay(null);
                                    }}
                                    title="إلغاء"
                                  >
                                    <i className="ti ti-x" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="tbl-pager">
                    <Pagination
                      page={schedTbl.page}
                      pageSize={schedTbl.pageSize}
                      total={schedTbl.total}
                      onChange={schedTbl.setPage}
                    />
                  </div>

                  {editingDay && dayError && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        color: "#ef4444",
                        fontSize: 13,
                        marginTop: 10,
                        padding: "10px 14px",
                        background: "#fef2f2",
                        borderRadius: 10,
                        border: "1px solid rgba(239,68,68,0.2)",
                      }}
                    >
                      <i className="ti ti-alert-circle" style={{ flexShrink: 0 }} /> {dayError}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "28px 0" }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: "var(--cream)",
                  color: "var(--text3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 24,
                  margin: "0 auto 14px",
                }}
              >
                <i className="ti ti-target-off" />
              </div>
              <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
                لا توجد خطة حفظ مرتبطة بهذا المسار بعد
              </p>
              <p style={{ margin: "0 0 16px", fontSize: 12, color: "var(--text3)" }}>
                اربط خطة موجودة أو أنشئ خطة جديدة لتفعيل التقويم والتقييم
              </p>
              <button className="topbar-btn btn-primary" onClick={() => togglePlanSection("link")}>
                <i className={`ti ${openPlanSection === "link" ? "ti-x" : "ti-plus"}`} />{" "}
                {openPlanSection === "link" ? "إلغاء" : "ربط خطة"}
              </button>
            </div>
          )}

          {openPlanSection === "link" && (
            <LinkPlanPanel
              track={track}
              teacherId={teacherId}
              onLinked={() => setOpenPlanSection(null)}
              onCreateNew={() => {
                setOpenPlanSection(null);
                createNewPlan();
              }}
            />
          )}
        </Card>
      )}
    </>
  );
}
