import { useTopbar } from "../../context/useTopbar";
import { useParentContext } from "../../context/ParentContext";
import { useChildHomework } from "../../api/parent";
import { Alert } from "../../components/common/Alert";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { SkeletonList } from "../../components/common/Skeleton";
import { AR_LOCALE } from "@/lib/format";
import { NdEmpty, Ti } from "@/redesign/components";

export function ParentHomeworkView() {
  const { activeChild } = useParentContext();
  const { data: hwData, isLoading } = useChildHomework(activeChild?._id);

  useTopbar("ti-list-check", `واجبات ${activeChild?.name ?? "—"}`, <></>);

  const groupHWs    = hwData?.group    ?? [];
  const individualHWs = hwData?.individual ?? [];

  return (
    <>
      <Alert tone="info">واجبات ابنك الجماعية والفردية المُكلَّف بها من المعلم.</Alert>

      <Card icon="ti-users" title="الواجبات الجماعية">
        {isLoading ? (
          <SkeletonList rows={4} avatar={true} />
        ) : groupHWs.length === 0 ? (
          <NdEmpty icon="ti-list-check">لا توجد واجبات جماعية</NdEmpty>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {groupHWs.map((hw, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Ti name="ti-list-check" className="text-lg" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold break-words">{hw.title}</p>
                  <p className="mt-0.5 mb-1.5 text-[13px] leading-6 break-words text-muted-foreground">{hw.description}</p>
                  <Badge tone="gold">الموعد: {hw.dueDay}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card icon="ti-user" title={`واجبات خاصة بـ ${activeChild?.name ?? "—"}`}>
        {individualHWs.length === 0 ? (
          <NdEmpty icon="ti-circle-check">لا توجد واجبات فردية حالياً — ممتاز!</NdEmpty>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {individualHWs.map((hw, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-gold-ink">
                  <Ti name="ti-star" className="text-lg" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold break-words">{hw.segment}</p>
                  <p className="mt-0.5 mb-1.5 text-[13px] leading-6 break-words text-muted-foreground">{hw.notes ?? hw.type}</p>
                  <Badge tone="gold">الموعد: {new Date(hw.dueDate).toLocaleDateString(AR_LOCALE)}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
