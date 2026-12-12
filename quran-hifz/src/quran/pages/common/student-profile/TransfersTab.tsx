import { useStudentTransfers } from "../../../api/students";
import { NdBadge, NdCard, NdEmpty, NdLoader, Ti } from "@/redesign/components";
import { AR_LOCALE } from "@/lib/format";

const fullDate = (d: string) =>
  new Date(d).toLocaleDateString(AR_LOCALE, { day: "numeric", month: "long", year: "numeric" });

/** «سجل المسارات»: every move between tracks, newest first, and whether the points came along. */
export function TransfersTab({ studentId }: { studentId: string }) {
  const { data = [], isLoading, isError } = useStudentTransfers(studentId);

  if (isLoading)
    return (
      <div className="grid place-items-center py-10">
        <NdLoader />
      </div>
    );
  if (isError) return <NdEmpty icon="ti-alert-circle">تعذّر تحميل سجل المسارات</NdEmpty>;
  if (data.length === 0)
    return <NdEmpty icon="ti-arrows-exchange">لم يُنقل هذا الطالب بين المسارات</NdEmpty>;
  return (
    <NdCard icon="ti-arrows-exchange" title="سجل المسارات">
      <ol className="flex flex-col">
        {data.map((t, i) => (
          <li key={t._id} className="relative flex gap-3 px-4 py-4 sm:px-5">
            {/* Timeline rail: dot + line down to the next (older) move. */}
            <div className="flex flex-col items-center">
              <span className={`grid size-9 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-brand-soft text-primary" : "bg-surface-2 text-muted-foreground"}`}>
                <Ti name="ti-arrows-exchange" className="text-lg" />
              </span>
              {i < data.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 pb-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold">
                <span className="text-muted-foreground">{t.fromTrack?.title ?? "مسار محذوف"}</span>
                <Ti name="ti-arrow-left" className="text-muted-foreground" />
                <span>{t.toTrack?.title ?? "مسار محذوف"}</span>
                {i === 0 && <NdBadge tone="brand">الأحدث</NdBadge>}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <NdBadge tone={t.carryScores ? "success" : "neutral"}>
                  <Ti name={t.carryScores ? "ti-transfer" : "ti-refresh"} /> {t.carryScores ? "انتقلت درجاته معه" : "بدأ من جديد"}
                </NdBadge>
                <span className="inline-flex items-center gap-1">
                  <Ti name="ti-calendar" /> {fullDate(t.createdAt)}
                </span>
                {t.byName && (
                  <span className="inline-flex items-center gap-1">
                    <Ti name="ti-user" /> {t.byName}
                  </span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </NdCard>
  );
}
