import { useMemo } from "react";
import { useHomework, type Homework } from "../../../api/homework";
import { NdBadge, NdCard, NdEmpty, NdLoader } from "@/redesign/components";
import { dayLabel } from "./profileStats";

const STATUS_TONE: Record<Homework["status"], "success" | "warning" | "danger"> = {
  مراجع: "success",
  معلق: "warning",
  متأخر: "danger",
};

export function HomeworkTab({ studentId }: { studentId: string }) {
  const { data = [], isLoading } = useHomework({ student: studentId });
  const rows = useMemo(() => [...data].sort((a, b) => b.dueDate.localeCompare(a.dueDate)), [data]);

  if (isLoading)
    return (
      <div className="grid place-items-center py-10">
        <NdLoader />
      </div>
    );
  if (rows.length === 0) return <NdEmpty icon="ti-checklist">لا توجد واجبات لهذا الطالب</NdEmpty>;
  return (
    <NdCard icon="ti-checklist" title="الواجبات">
      <ul className="flex flex-col divide-y divide-border">
        {rows.map((h) => (
          <li
            key={h._id}
            className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:px-5"
          >
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-bold">
                {h.type} — {h.segment}
              </p>
              <p className="text-xs text-muted-foreground">
                التسليم: {dayLabel(h.dueDate)}
                {h.rating ? ` · التقدير: ${h.rating}` : ""}
              </p>
            </div>
            <NdBadge tone={STATUS_TONE[h.status] ?? "neutral"}>{h.status}</NdBadge>
          </li>
        ))}
      </ul>
    </NdCard>
  );
}
