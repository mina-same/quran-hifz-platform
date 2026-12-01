import { useTopbar } from "../../context/useTopbar";
import { useParentContext } from "../../context/ParentContext";
import { useChildHifz } from "../../api/parent";
import { Card } from "../../components/common/Card";
import { SkeletonList } from "../../components/common/Skeleton";
import { Badge } from "../../components/common/Badge";
import { NdEmpty, NdTimeline, type NdTone } from "@/redesign/components";
import { AR_LOCALE } from "@/lib/format";

const STATUS_TONE: Record<string, { tone: NdTone; icon: string; badge: "green" | "gold" | "gray" }> = {
  "مكتمل": { tone: "success", icon: "ti-check", badge: "green" },
  "جارٍ":  { tone: "gold", icon: "ti-player-play", badge: "gold" },
  "لم يبدأ": { tone: "neutral", icon: "ti-circle-dashed", badge: "gray" },
};

export function ParentTimeline() {
  const { activeChild } = useParentContext();
  const { data: hifzEntries, isLoading } = useChildHifz(activeChild?._id);

  useTopbar("ti-timeline", `مسيرة حفظ ${activeChild?.name ?? "—"}`, <></>);

  return (
    <Card icon="ti-route" title="رحلة الحفظ من البداية حتى الآن">
      {isLoading ? (
        <SkeletonList rows={5} avatar={true} />
      ) : (hifzEntries ?? []).length === 0 ? (
        <NdEmpty icon="ti-route">لا توجد سجلات حفظ بعد.</NdEmpty>
      ) : (
        <NdTimeline
          items={(hifzEntries ?? []).map((ev, i) => {
            const st = STATUS_TONE[ev.status];
            return {
              id: String(ev._id ?? i),
              icon: st?.icon ?? "ti-check",
              tone: st?.tone ?? "success",
              title: (
                <span className="inline-flex flex-wrap items-center gap-2">
                  سورة {ev.surah}
                  {st && <Badge tone={st.badge}>{ev.status}</Badge>}
                </span>
              ),
              meta: ev.completionDate ? new Date(ev.completionDate).toLocaleDateString(AR_LOCALE) : "",
              body: ev.notes || undefined,
            };
          })}
        />
      )}
    </Card>
  );
}
