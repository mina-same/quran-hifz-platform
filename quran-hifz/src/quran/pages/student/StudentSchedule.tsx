import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { NdInfoRow, Ti } from "@/redesign/components";
import { SkeletonCard } from "../../components/common/Skeleton";
import { useStudent } from "../../api/students";
import { useTrack, type TrackTeacher } from "../../api/tracks";
import { useQuranPlans } from "../../api/quran-plans";

function getId(v: unknown): string {
  if (v && typeof v === "object" && "_id" in v) return (v as { _id: string })._id;
  if (typeof v === "string") return v;
  return "";
}
function getName(v: unknown): string {
  if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
  return "—";
}
function teacherNames(teachers: (TrackTeacher | string)[] | undefined): string {
  if (!teachers || teachers.length === 0) return "—";
  return teachers.map((t) => (typeof t === "object" ? t.name : t)).join(" · ");
}

export function StudentSchedule() {
  const { user } = usePortal();
  const { data: student } = useStudent(user?.profileId);
  const trackId = student ? getId(student.track) : undefined;
  const { data: track, isLoading } = useTrack(trackId);
  const { data: linkedPlans = [] } = useQuranPlans(trackId ? { track: trackId } : undefined);
  const linkedPlan = linkedPlans[0];

  useTopbar("ti-clock", "مواعيد مساري");

  if (isLoading) {
    return <SkeletonCard lines={4} />;
  }

  const days = linkedPlan?.days ?? [];

  return (
    <>
      <Card icon="ti-calendar-event" title={track?.title ?? "مساري"}>
        {days.length > 0 && (
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {days.map((day) => (
              <div key={day} className="arch-top flex flex-col items-center gap-1 rounded-b-xl border border-gold-400/40 bg-secondary px-3 pt-7 pb-4 text-center">
                <Ti name="ti-calendar" className="text-lg text-gold-ink" />
                <b className="text-base font-extrabold text-brand">{day}</b>
                {track?.timeSlot && (
                  <>
                    <span className="text-xs text-muted-foreground">بعد صلاة الفجر</span>
                    <span className="text-sm font-bold tabular-nums" dir="ltr">{track.timeSlot}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        <NdInfoRow icon="ti-building-mosque" label="الموقع" value={getName(track?.masjid)} />
        <NdInfoRow icon="ti-user" label="المعلم" value={teacherNames(track?.teachers)} />
        <NdInfoRow icon="ti-clock" label="الموعد القادم" value="الثلاثاء — بعد غد" valueClassName="text-brand" />
      </Card>
      <Alert tone="info" icon="ti-bell">
        سيصلك تذكير على الواتساب قبل كل جلسة بساعة.
      </Alert>
    </>
  );
}
