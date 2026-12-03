import { useMemo } from "react";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { AyahBar } from "../../components/common/AyahBar";
import { StatsRow } from "../../components/common/StatsRow";
import { Card } from "../../components/common/Card";
import {
  NdAlert,
  NdAreaTrend,
  NdBadge,
  NdBentoTile,
  NdEmpty,
  NdInfoRow,
  NdJuzGrid,
  NdProgress,
  NdTimeline,
  splitHalqaTitle,
  type NdTimelineItem,
} from "@/redesign/components";
import { SkeletonStatsRow, SkeletonCard } from "../../components/common/Skeleton";
import { useStudent } from "../../api/students";
import { useHomework } from "../../api/homework";
import { useEvaluations } from "../../api/evaluations";
import { useStudentJuz } from "../../lib/useStudentJuz";
import { totalPctOf } from "../../lib/studentReport";
import { surahName } from "../../lib/quranRange/schedule";
import { nextSessionDate, relativeDay, activeDays } from "../../lib/sessions";
import { toAr, pct, AR_LOCALE } from "../../../lib/format";

/** Juz target of each memorisation path. */
const PATH_GOAL: Record<string, number> = {
  "حفظ كامل": 30,
  "عشرون جزءاً": 20,
  "عشرة أجزاء": 10,
  "خمسة أجزاء": 5,
};

function getField(v: unknown, field: string): string | undefined {
  if (v && typeof v === "object" && field in v) {
    const x = (v as Record<string, unknown>)[field];
    return x ? String(x) : undefined;
  }
  return undefined;
}
function getId(v: unknown): string | undefined {
  if (v && typeof v === "object" && "_id" in v) return (v as { _id: string })._id;
  return typeof v === "string" ? v : undefined;
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(AR_LOCALE, { day: "numeric", month: "short" });
}

export function StudentDashboard() {
  const { user } = usePortal();
  const { data: student, isLoading } = useStudent(user?.profileId);
  const { data: homework = [] } = useHomework({ student: user?.profileId });
  const trackId = getId(student?.track);
  const juz = useStudentJuz(user?.profileId, trackId);
  const { data: evaluations = [] } = useEvaluations(
    user?.profileId ? { student: user.profileId } : undefined,
  );

  useTopbar("ti-home", "لوحتي");

  const sortedEvals = useMemo(
    () => [...evaluations].sort((a, b) => a.date.localeCompare(b.date)),
    [evaluations],
  );

  // Real activity: submitted homework + recorded evaluations, newest first.
  const activity = useMemo<(NdTimelineItem & { at: string })[]>(() => {
    const hw = homework
      .filter((h) => h.submittedAt)
      .map((h) => ({
        id: `hw-${h._id}`,
        at: h.submittedAt!,
        icon: "ti-microphone",
        tone: (h.status === "مراجع" ? "success" : "info") as NdTimelineItem["tone"],
        title: `أرسلت واجب ${h.type}${h.segment ? ` — ${h.segment}` : ""}`,
        meta: shortDate(h.submittedAt!),
        body: h.rating ? `تقدير الأستاذ: ${h.rating}` : undefined,
      }));
    const ev = evaluations.map((e) => ({
      id: `ev-${e._id}`,
      at: e.date,
      icon: e.attendanceStatus === "حاضر" ? "ti-star" : "ti-calendar-x",
      tone: (e.attendanceStatus === "حاضر"
        ? "gold"
        : e.attendanceStatus === "غائب"
          ? "danger"
          : "neutral") as NdTimelineItem["tone"],
      title:
        e.attendanceStatus === "حاضر"
          ? `حضرت الحلقة — التقييم ${pct(totalPctOf(e))}`
          : e.attendanceStatus === "غائب"
            ? "غياب عن الحلقة"
            : "غياب بعذر",
      meta: shortDate(e.date),
      body: e.note,
    }));
    return [...hw, ...ev].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  }, [homework, evaluations]);

  if (isLoading) {
    return (
      <>
        <SkeletonStatsRow />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </div>
        <SkeletonCard lines={4} />
      </>
    );
  }

  const goal = PATH_GOAL[student?.path ?? ""] ?? 30;
  const doneJuz = juz.summary.done;
  const goalPct = Math.min(100, (doneJuz / goal) * 100);
  const submittedCount = homework.filter((h) => h.submittedAt).length;

  const trackName = getField(student?.track, "title");
  const masjidName = getField(
    student?.track && typeof student.track === "object" ? student.track.masjid : undefined,
    "name",
  );
  const trackTime = getField(student?.track, "timeSlot");
  const trackDays = activeDays(juz.plans);
  const next = nextSessionDate(juz.plans);
  const juzRanges = Object.fromEntries(
    juz.rows.map((r) => [
      r.juz,
      {
        from: `${surahName(r.from.surahNumber)} ${toAr(r.from.ayah)}`,
        to: `${surahName(r.to.surahNumber)} ${toAr(r.to.ayah)}`,
      },
    ]),
  );

  // Absent and excused (مستأذن) sessions both count as 0 in the average.
  const gradedMax = evaluations.reduce((a, e) => a + (e.totalMax ?? 10), 0);
  const gradeAvg =
    gradedMax > 0 ? (evaluations.reduce((a, e) => a + e.total, 0) / gradedMax) * 100 : null;
  const trend = sortedEvals
    .filter((e) => e.attendanceStatus === "حاضر")
    .slice(-12)
    .map((e) => ({ date: shortDate(e.date), pct: Math.round(totalPctOf(e)) }));
  const excelling = (student?.attendancePct ?? 0) >= 90 && (gradeAvg ?? 0) >= 85;

  return (
    <>
      <AyahBar />
      <StatsRow
        items={[
          { num: toAr(doneJuz), label: "جزءاً أتممت حفظه", icon: "ti-book" },
          {
            num: pct(student?.attendancePct ?? 0),
            label: "نسبة حضوري",
            icon: "ti-calendar-check",
            variant: "gold",
          },
          {
            num: gradeAvg === null ? "—" : pct(gradeAvg),
            label: "معدل تقييمي",
            icon: "ti-star",
            variant: "blue",
          },
          {
            num: toAr(submittedCount),
            label: "واجبات أرسلتها",
            icon: "ti-microphone",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
        {/* Progress hero: juz done against the path's goal */}
        <NdBentoTile
          feature
          label="رحلة حفظي"
          icon="ti-book"
          badge={
            <NdBadge tone="gold" dot={false}>
              {student?.path ?? "حفظ كامل"}
            </NdBadge>
          }
        >
          <div className="flex h-full flex-col justify-between gap-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-gold-50/70">أتممت حفظه</p>
                <p className="mt-1 text-5xl font-extrabold text-gold-50 tabular-nums">
                  {toAr(doneJuz)}
                  <span className="ms-2 text-xl font-bold text-gold-300">/ {toAr(goal)} جزءاً</span>
                </p>
              </div>
              <p className="text-2xl font-extrabold text-gold-300 tabular-nums">{pct(goalPct)}</p>
            </div>
            <NdProgress pct={goalPct} variant="gold" className="bg-white/15" />
            <div className="grid grid-cols-1 gap-2 rounded-xl bg-white/[0.06] p-3 text-sm sm:grid-cols-2">
              <div>
                <span className="block text-xs text-gold-50/60">آخر حفظ</span>
                <b className="font-bold text-gold-50">{student?.lastMemorization || "—"}</b>
              </div>
              <div>
                <span className="block text-xs text-gold-50/60">الحلقة القادمة</span>
                <b className="font-bold text-gold-50">
                  {next
                    ? `${relativeDay(next)}${trackTime ? ` · ${trackTime}` : ""}`
                    : "لا يوجد موعد مجدول"}
                </b>
              </div>
            </div>
          </div>
        </NdBentoTile>

        {/* معلومات حلقتي */}
        <Card icon="ti-building-mosque" title="حلقتي">
          {trackName ? (
            <div className="flex flex-col">
              <NdInfoRow
                icon="ti-route"
                label="الحلقة"
                value={splitHalqaTitle(trackName, masjidName).name}
                valueClassName="text-brand"
              />
              {masjidName && <NdInfoRow icon="ti-map-pin" label="المسجد" value={masjidName} />}
              {trackDays.length > 0 && (
                <NdInfoRow icon="ti-calendar" label="الأيام" value={trackDays.join("، ")} />
              )}
              {trackTime && <NdInfoRow icon="ti-clock" label="الوقت" value={trackTime} />}
            </div>
          ) : (
            <NdEmpty icon="ti-building-mosque">لم تُسجَّل في حلقة بعد.</NdEmpty>
          )}
          {excelling && (
            <div className="mt-4">
              <NdAlert tone="success" icon="ti-star">
                أداء ممتاز — حضورك وتقييمك فوق المعدل، واصل!
              </NdAlert>
            </div>
          )}
        </Card>
      </div>

      {/* خريطة الأجزاء */}
      <Card
        icon="ti-layout-grid"
        title="خريطة الأجزاء"
        headerExtra={
          juz.summary.inProgress > 0 && (
            <NdBadge tone="gold" dot={false}>
              قيد الحفظ: {toAr(juz.summary.inProgress)}
            </NdBadge>
          )
        }
      >
        {doneJuz + juz.summary.inProgress === 0 ? (
          <NdEmpty icon="ti-book">
            لا توجد أجزاء في خطتك بعد. تظهر هنا حين يضيف أستاذك خطة حفظ.
          </NdEmpty>
        ) : (
          <NdJuzGrid done={juz.done} current={juz.current} ranges={juzRanges} />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* درجاتي */}
        <Card
          icon="ti-chart-area-line"
          title="تطور تقييمي"
          headerExtra={
            gradeAvg !== null && (
              <NdBadge tone="gold" dot={false}>
                المعدل: {pct(gradeAvg)}
              </NdBadge>
            )
          }
        >
          {trend.length < 2 ? (
            <NdEmpty icon="ti-chart-line">يظهر هنا منحنى تقييمك بعد حضور حلقتين على الأقل.</NdEmpty>
          ) : (
            <NdAreaTrend
              data={trend}
              xKey="date"
              yKey="pct"
              label="التقييم"
              unit="٪"
              domain={[0, 100]}
            />
          )}
          {/* Every session's grade, newest first */}
          {evaluations.length > 0 && (
            <ul className="mt-4 flex max-h-[260px] flex-col divide-y divide-dashed divide-input overflow-y-auto border-t border-input">
              {[...sortedEvals].reverse().map((e) => (
                <li key={e._id} className="flex items-center gap-3 py-2.5 text-sm">
                  <time className="min-w-[64px] text-xs text-muted-foreground tabular-nums">
                    {shortDate(e.date)}
                  </time>
                  <NdBadge
                    tone={
                      e.attendanceStatus === "حاضر"
                        ? "success"
                        : e.attendanceStatus === "غائب"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {e.attendanceStatus === "مستأذن" ? "بعذر" : e.attendanceStatus}
                  </NdBadge>
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                    {e.note}
                  </span>
                  <b className="font-extrabold whitespace-nowrap text-brand tabular-nums">
                    {e.attendanceStatus === "مستأذن"
                      ? "—"
                      : `${toAr(e.total)} / ${toAr(e.totalMax ?? 10)}`}
                  </b>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* آخر الأنشطة */}
        <Card icon="ti-history" title="آخر الأنشطة">
          {activity.length === 0 ? (
            <NdEmpty icon="ti-history">
              لا توجد أنشطة بعد. تظهر هنا واجباتك وتقييماتك أولاً بأول.
            </NdEmpty>
          ) : (
            <NdTimeline items={activity} />
          )}
        </Card>
      </div>
    </>
  );
}
