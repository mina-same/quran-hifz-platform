import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { AyahBar } from "../../components/common/AyahBar";
import { StatsRow } from "../../components/common/StatsRow";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import {
  NdAlert,
  NdBadge,
  NdBentoTile,
  NdEmpty,
  NdInfoRow,
  NdProgress,
  NdTimeline,
} from "@/redesign/components";
import { SkeletonStatsRow, SkeletonCard } from "../../components/common/Skeleton";
import { useStudent } from "../../api/students";
import { useHomework } from "../../api/homework";
import { useQuranPlans } from "../../api/quran-plans";
import { useEvaluations } from "../../api/evaluations";
import { toAr, pct, AR_LOCALE } from "../../../lib/format";

function getField(v: unknown, field: string): string {
  if (v && typeof v === "object" && field in v)
    return String((v as Record<string, unknown>)[field]);
  return "—";
}
function getId(v: unknown): string | undefined {
  if (v && typeof v === "object" && "_id" in v) return (v as { _id: string })._id;
  return typeof v === "string" ? v : undefined;
}
function getTrackMasjidName(track: unknown): string {
  if (!track || typeof track !== "object") return "—";
  const m = (track as { masjid?: unknown }).masjid;
  if (m && typeof m === "object" && "name" in m) return (m as { name: string }).name;
  return "—";
}

const ACTIVITIES = [
  { date: "أمس", text: "أرسلت واجب الحفظ", tone: "green" as const },
  { date: "الأحد", text: "حضرت حلقة الفجر", tone: "green" as const },
  { date: "السبت", text: "تقييم الأستاذ: ممتاز ⭐⭐⭐⭐⭐", tone: "gold" as const },
  { date: "الخميس", text: "أرسلت واجب المراجعة البعيدة", tone: "blue" as const },
];

export function StudentDashboard() {
  const { user } = usePortal();
  const { data: student, isLoading } = useStudent(user?.profileId);
  const { data: homework = [] } = useHomework({ student: user?.profileId });
  const trackId = getId(student?.track);
  const { data: linkedPlans = [] } = useQuranPlans(trackId ? { track: trackId } : undefined);
  const { data: evaluations = [] } = useEvaluations(
    user?.profileId ? { student: user.profileId } : undefined,
  );

  useTopbar("ti-home", "لوحتي");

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

  const submittedCount = homework.filter((h) => h.status === "مراجع").length;
  const juz = student ? Math.round((student.progressPct / 100) * 30) : 0;
  const trackName = getField(student?.track, "title");
  const masjidName = getTrackMasjidName(student?.track);
  const trackDays = linkedPlans[0]?.days.join("، ") ?? "—";
  const trackTime = getField(student?.track, "timeSlot");
  // Absent and excused (مستأذن) sessions both count as 0 in the average.
  const graded = evaluations;
  const gradedMax = graded.reduce((a, e) => a + (e.totalMax ?? 10), 0);
  const gradeAvg =
    gradedMax > 0 ? (graded.reduce((a, e) => a + e.total, 0) / gradedMax) * 100 : null;
  const isTopStudent = (student?.attendancePct ?? 0) >= 90 && (student?.progressPct ?? 0) >= 60;

  return (
    <>
      <AyahBar />
      <StatsRow
        items={[
          { num: toAr(juz), label: "جزءاً محفوظاً", icon: "ti-book" },
          {
            num: pct(student?.attendancePct ?? 0),
            label: "نسبة حضوري",
            icon: "ti-calendar-check",
            variant: "gold",
          },
          {
            num: toAr(submittedCount),
            label: "واجبات أرسلتها",
            icon: "ti-microphone",
            variant: "blue",
          },
          { num: "٢", label: "أيام للموعد القادم", icon: "ti-clock" },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
        {/* خطتي الحالية — the progress hero */}
        <NdBentoTile
          feature
          label="خطتي الحالية"
          icon="ti-book"
          badge={
            <NdBadge tone="gold" dot={false}>
              في المسار
            </NdBadge>
          }
        >
          <div className="flex h-full flex-col justify-between gap-5">
            <div>
              <p className="text-sm text-gold-50/70">التقدم نحو الهدف السنوي</p>
              <p className="mt-1 text-5xl font-extrabold text-gold-50 tabular-nums">
                {pct(student?.progressPct ?? 0)}
              </p>
              <p className="mt-1 text-sm text-gold-300">{toAr(juz)} جزءاً من ٣٠ جزءاً المستهدفة</p>
            </div>
            <NdProgress pct={student?.progressPct ?? 0} variant="gold" className="bg-white/15" />
            <div className="grid grid-cols-1 gap-2 rounded-xl bg-white/[0.06] p-3 text-sm sm:grid-cols-2">
              {student?.lastMemorization && (
                <div>
                  <span className="block text-xs text-gold-50/60">آخر حفظ</span>
                  <b className="font-bold text-gold-50">{student.lastMemorization}</b>
                </div>
              )}
              <div>
                <span className="block text-xs text-gold-50/60">الجلسة القادمة</span>
                <b className="font-bold text-gold-50">الثلاثاء بعد الفجر</b>
              </div>
            </div>
          </div>
        </NdBentoTile>

        {/* معلومات مساري */}
        <Card icon="ti-calendar-event" title="معلومات مساري">
          <div className="flex flex-col">
            <NdInfoRow
              icon="ti-route"
              label="المسار"
              value={trackName}
              valueClassName="text-brand"
            />
            <NdInfoRow icon="ti-building-mosque" label="المسجد" value={masjidName} />
            {trackDays !== "—" && (
              <NdInfoRow icon="ti-clock" label="المواعيد" value={`${trackDays} | ${trackTime}`} />
            )}
          </div>
          {isTopStudent && (
            <div className="mt-4">
              <NdAlert tone="success" icon="ti-star">
                أنت من أفضل طلاب المسار هذا الأسبوع!
              </NdAlert>
            </div>
          )}
        </Card>
      </div>

      {/* درجاتي */}
      <Card
        icon="ti-star"
        title="درجاتي"
        headerExtra={gradeAvg !== null && <Badge tone="gold">المعدل العام: {pct(gradeAvg)}</Badge>}
      >
        {evaluations.length === 0 ? (
          <NdEmpty icon="ti-star">لا توجد تقييمات بعد. تظهر هنا درجاتك بعد أول تسميع.</NdEmpty>
        ) : (
          <ul className="-mx-2 flex max-h-[360px] flex-col overflow-y-auto">
            {evaluations.map((e) => {
              const status = e.attendanceStatus as string;
              return (
                <li
                  key={e._id}
                  className="flex items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2"
                >
                  <time className="mt-0.5 min-w-[72px] text-xs text-muted-foreground tabular-nums">
                    {new Date(e.date).toLocaleDateString(AR_LOCALE)}
                  </time>
                  <div className="min-w-0 flex-1">
                    <Badge tone={status === "حاضر" ? "green" : status === "غائب" ? "red" : "gray"}>
                      {status === "مستأذن" ? "مستأذن (بعذر)" : status}
                    </Badge>
                    {e.note && (
                      <p className="mt-1 text-xs leading-6 text-muted-foreground">{e.note}</p>
                    )}
                  </div>
                  <span className="text-sm font-extrabold whitespace-nowrap text-brand tabular-nums">
                    {status === "مستأذن" ? "—" : `${toAr(e.total)} / ${toAr(e.totalMax ?? 10)}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* آخر الأنشطة */}
      <Card icon="ti-history" title="آخر الأنشطة">
        <NdTimeline
          items={ACTIVITIES.map((a, i) => ({
            id: String(i),
            icon: a.tone === "gold" ? "ti-star" : a.tone === "blue" ? "ti-microphone" : "ti-check",
            tone: a.tone === "gold" ? "gold" : a.tone === "blue" ? "info" : "success",
            title: a.text,
            meta: a.date,
          }))}
        />
      </Card>
    </>
  );
}
