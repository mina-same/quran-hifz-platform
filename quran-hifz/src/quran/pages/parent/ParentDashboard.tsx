import { useMemo } from "react";
import { useTopbar } from "../../context/useTopbar";
import { useParentContext } from "../../context/ParentContext";
import { useChildAttendance, useChildHomework } from "../../api/parent";
import { useEvaluations } from "../../api/evaluations";
import { useTrack } from "../../api/tracks";
import { AyahBar } from "../../components/common/AyahBar";
import { StatsRow } from "../../components/common/StatsRow";
import { Card } from "../../components/common/Card";
import {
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
import { useStudentJuz } from "../../lib/useStudentJuz";
import { totalPctOf } from "../../lib/studentReport";
import { levelOf, num } from "../../lib/points";
import { activeDays, nextSessionDate, relativeDay } from "../../lib/sessions";
import { toAr, pct, AR_LOCALE } from "../../../lib/format";

const PATH_GOAL: Record<string, number> = {
  "حفظ كامل": 30,
  "عشرون جزءاً": 20,
  "عشرة أجزاء": 10,
  "خمسة أجزاء": 5,
};

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(AR_LOCALE, { day: "numeric", month: "short" });
}

export function ParentDashboard() {
  const { activeChild } = useParentContext();
  const childId = activeChild?._id;
  const trackId =
    typeof activeChild?.track === "object" ? activeChild.track._id : activeChild?.track;
  const { data: track } = useTrack(trackId);
  const { data: evaluations = [] } = useEvaluations(childId ? { student: childId } : undefined);
  const { data: attendance = [] } = useChildAttendance(childId);
  const { data: homework } = useChildHomework(childId);
  const juz = useStudentJuz(childId, trackId);

  const childName = activeChild?.name ?? "—";
  // Switching child lives in the header for every parent page (ParentChildSwitch).
  useTopbar("ti-home", `لوحتي — متابعة ${childName}`, <></>);

  const sortedEvals = useMemo(
    () => [...evaluations].sort((a, b) => a.date.localeCompare(b.date)),
    [evaluations],
  );

  // Real recent activity: graded sessions, absences, submitted homework.
  const activity = useMemo<(NdTimelineItem & { at: string })[]>(() => {
    const ev = evaluations.map((e) => ({
      id: `ev-${e._id}`,
      at: e.date,
      icon:
        e.attendanceStatus === "حاضر"
          ? "ti-star"
          : e.attendanceStatus === "غائب"
            ? "ti-calendar-x"
            : "ti-file-text",
      tone: (e.attendanceStatus === "حاضر"
        ? "gold"
        : e.attendanceStatus === "غائب"
          ? "danger"
          : "neutral") as NdTimelineItem["tone"],
      title:
        e.attendanceStatus === "حاضر"
          ? `حضر الحلقة — التقييم ${pct(totalPctOf(e))}`
          : e.attendanceStatus === "غائب"
            ? "غاب عن الحلقة"
            : "غياب بعذر",
      meta: shortDate(e.date),
      body: e.note,
    }));
    const hw = (homework?.individual ?? [])
      .filter((h) => h.submittedAt)
      .map((h) => ({
        id: `hw-${h._id}`,
        at: h.submittedAt!,
        icon: "ti-microphone",
        tone: "info" as NdTimelineItem["tone"],
        title: `أرسل واجب ${h.type}${h.segment ? ` — ${h.segment}` : ""}`,
        meta: shortDate(h.submittedAt!),
        body: h.rating ? `تقدير الأستاذ: ${h.rating}` : undefined,
      }));
    return [...ev, ...hw].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  }, [evaluations, homework]);

  if (!activeChild) {
    return (
      <Card icon="ti-users" title="أبنائي">
        <NdEmpty icon="ti-users">لا يوجد أبناء مرتبطون بحسابك بعد. تواصل مع إدارة الحلقات.</NdEmpty>
      </Card>
    );
  }

  const goal = PATH_GOAL[activeChild.path] ?? 30;
  const doneJuz = juz.summary.done;
  const goalPct = Math.min(100, (doneJuz / goal) * 100);
  const points = evaluations.reduce((a, e) => a + e.total, 0);
  const level = levelOf(points);
  const gradedMax = evaluations.reduce((a, e) => a + (e.totalMax ?? 10), 0);
  const gradeAvg = gradedMax > 0 ? (points / gradedMax) * 100 : null;
  const marked = attendance.filter((a) => a.status !== "مستأذن");
  const attPct = marked.length
    ? (marked.filter((a) => a.status === "حاضر" || a.status === "متأخر").length / marked.length) *
      100
    : activeChild.attendancePct;
  const masjid = track?.masjid && typeof track.masjid === "object" ? track.masjid.name : undefined;
  const halqa = track?.title ? splitHalqaTitle(track.title, masjid).name : undefined;
  const next = nextSessionDate(juz.plans);
  const days = activeDays(juz.plans);
  const trend = sortedEvals
    .filter((e) => e.attendanceStatus === "حاضر")
    .slice(-12)
    .map((e) => ({ date: shortDate(e.date), pct: Math.round(totalPctOf(e)) }));

  return (
    <>
      <AyahBar />
      <StatsRow
        items={[
          { num: toAr(doneJuz), label: "جزءاً أتمّ حفظه", icon: "ti-book" },
          { num: pct(attPct), label: "نسبة الحضور", icon: "ti-calendar-check", variant: "gold" },
          {
            num: gradeAvg === null ? "—" : pct(gradeAvg),
            label: "معدل التقييم",
            icon: "ti-star",
            variant: "blue",
          },
          { num: level.current.label, label: `المستوى · ${num(points)} نقطة`, icon: "ti-award" },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
        <NdBentoTile
          feature
          label={`رحلة حفظ ${childName.split(" ")[0]}`}
          icon="ti-book"
          badge={
            <NdBadge tone="gold" dot={false}>
              {activeChild.path || "حفظ كامل"}
            </NdBadge>
          }
        >
          <div className="flex h-full flex-col justify-between gap-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-gold-50/70">أتمّ حفظه</p>
                <p className="mt-1 text-5xl font-extrabold text-gold-50 tabular-nums">
                  {toAr(doneJuz)}
                  <span className="ms-2 text-xl font-bold text-gold-300">/ {toAr(goal)} جزءاً</span>
                </p>
              </div>
              <p className="text-2xl font-extrabold text-gold-300 tabular-nums">{pct(goalPct)}</p>
            </div>
            <NdProgress pct={goalPct} variant="gold" className="bg-white/15" />
            <div className="grid grid-cols-1 gap-2 rounded-xl bg-white/[0.06] p-3 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <span className="block text-xs text-gold-50/60">يحفظ الآن</span>
                <b className="block truncate font-bold text-gold-50">
                  {juz.current.length ? juz.current.map((j) => `الجزء ${toAr(j)}`).join("، ") : "—"}
                </b>
              </div>
              <div className="min-w-0">
                <span className="block text-xs text-gold-50/60">الحلقة القادمة</span>
                <b className="block font-bold text-gold-300">
                  {next
                    ? `${relativeDay(next)}${track?.timeSlot ? ` · ${track.timeSlot}` : ""}`
                    : "لا يوجد موعد مجدول"}
                </b>
              </div>
            </div>
          </div>
        </NdBentoTile>

        <Card icon="ti-building-mosque" title="حلقته">
          {halqa ? (
            <div className="flex flex-col">
              <NdInfoRow icon="ti-route" label="الحلقة" value={halqa} valueClassName="text-brand" />
              {masjid && <NdInfoRow icon="ti-map-pin" label="المسجد" value={masjid} />}
              {days.length > 0 && (
                <NdInfoRow icon="ti-calendar" label="الأيام" value={days.join("، ")} />
              )}
              {track?.timeSlot && (
                <NdInfoRow icon="ti-clock" label="الوقت" value={track.timeSlot} />
              )}
            </div>
          ) : (
            <NdEmpty icon="ti-building-mosque">لم يُسجَّل في حلقة بعد.</NdEmpty>
          )}
        </Card>
      </div>

      <Card icon="ti-layout-grid" title="خريطة الأجزاء">
        {doneJuz + juz.summary.inProgress === 0 ? (
          <NdEmpty icon="ti-book">
            لا توجد أجزاء في خطته بعد. تظهر هنا حين يضيف الأستاذ خطة الحفظ.
          </NdEmpty>
        ) : (
          <NdJuzGrid done={juz.done} current={juz.current} />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          icon="ti-chart-area-line"
          title="تطور تقييمه"
          headerExtra={
            gradeAvg !== null && (
              <NdBadge tone="gold" dot={false}>
                المعدل: {pct(gradeAvg)}
              </NdBadge>
            )
          }
        >
          {trend.length < 2 ? (
            <NdEmpty icon="ti-chart-line">
              يظهر هنا منحنى تقييمه بعد حضوره حلقتين على الأقل.
            </NdEmpty>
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
        </Card>

        <Card icon="ti-bell" title="آخر الأخبار">
          {activity.length === 0 ? (
            <NdEmpty icon="ti-bell">
              لا توجد أخبار بعد. يظهر هنا حضوره وتقييمه وواجباته أولاً بأول.
            </NdEmpty>
          ) : (
            <NdTimeline items={activity} />
          )}
        </Card>
      </div>
    </>
  );
}
