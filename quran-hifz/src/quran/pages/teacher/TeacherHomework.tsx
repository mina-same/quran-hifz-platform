import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { Badge, type BadgeTone } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { useHomework } from "../../api/homework";
import { useGradeHomework } from "../../api/homework";
import { AR_LOCALE } from "@/lib/format";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import { NdEmpty, NdSelect } from "@/redesign/components";

/** Radix Select can't hold "" — stands in for the «اختر التقييم» (no rating) option. */
const RATING_NONE = "__none";

function getName(v: unknown): string {
  if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
  return "";
}

const STATUS_TONE: Record<string, BadgeTone> = {
  مراجع: "green",
  معلق: "gold",
  متأخر: "red",
};

export function TeacherHomework() {
  const { user } = usePortal();
  const { data: homework = [], isLoading } = useHomework({ teacher: user?.profileId });
  const gradeHW = useGradeHomework();

  const t = useTableControls(homework, {
    search: (hw) => [getName(hw.student), hw.type, hw.segment, hw.status, hw.rating],
    sorters: {
      student: (hw) => getName(hw.student),
      type: (hw) => hw.type,
      segment: (hw) => hw.segment,
      due: (hw) => (hw.dueDate ? new Date(hw.dueDate).getTime() : null),
      status: (hw) => hw.status,
    },
    filters: {
      status: (hw, v) => hw.status === v,
      type: (hw, v) => hw.type === v,
    },
  });
  const statusOptions = Array.from(new Set(homework.map((hw) => hw.status).filter(Boolean)))
    .map((v) => ({ value: v, label: v }));
  const typeOptions = Array.from(new Set(homework.map((hw) => hw.type).filter(Boolean)))
    .map((v) => ({ value: v, label: v }));

  useTopbar("ti-microphone", "مراجعة الواجبات الصوتية");

  return (
    <>
      <Alert tone="info">
        يمكنك تقييم الواجبات المعلقة مباشرة من الجدول أدناه.
      </Alert>
      <Card>
        <TableToolbar
          t={t}
          placeholder="البحث باسم الطالب أو نوع الواجب أو المقطع..."
          noun="واجب"
          sortOptions={[
            { key: "student", label: "الطالب" },
            { key: "type", label: "نوع الواجب" },
            { key: "segment", label: "المقطع" },
            { key: "due", label: "تاريخ الاستحقاق" },
            { key: "status", label: "الحالة" },
          ]}
        >
          <TableFilter t={t} k="status" label="كل الحالات" options={statusOptions} />
          <TableFilter t={t} k="type" label="كل الأنواع" options={typeOptions} />
        </TableToolbar>

        {isLoading && (
          <SkeletonTable cols={6} rows={5} />
        )}
        {!isLoading && (
          <>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <SortTh t={t} k="student">الطالب</SortTh>
                    <SortTh t={t} k="type">نوع الواجب</SortTh>
                    <SortTh t={t} k="segment">المقطع</SortTh>
                    <SortTh t={t} k="due">تاريخ الاستحقاق</SortTh>
                    <SortTh t={t} k="status">الحالة</SortTh>
                    <th>التقييم</th>
                  </tr>
                </thead>
                <tbody>
                  {t.pageRows.map((hw) => (
                    <tr key={hw._id}>
                      <td className="font-semibold">{getName(hw.student)}</td>
                      <td>
                        <Badge tone="blue">{hw.type}</Badge>
                      </td>
                      <td className="text-xs">{hw.segment}</td>
                      <td className="text-xs text-muted-foreground tabular-nums">
                        {hw.dueDate ? new Date(hw.dueDate).toLocaleDateString(AR_LOCALE) : "—"}
                      </td>
                      <td>
                        <Badge tone={STATUS_TONE[hw.status] ?? "gray"}>{hw.status}</Badge>
                      </td>
                      <td>
                        <NdSelect
                          aria-label="التقييم"
                          className="w-auto min-w-[120px] px-2 text-xs"
                          value={hw.rating || RATING_NONE}
                          onChange={(v) => {
                            if (v === RATING_NONE) return;
                            gradeHW.mutate({ id: hw._id, rating: v, status: "مراجع" }, { onError: (err) => toast.error((err as Error).message) });
                          }}
                          options={[
                            { value: RATING_NONE, label: "اختر التقييم" },
                            { value: "ممتاز", label: "ممتاز" },
                            { value: "جيد جداً", label: "جيد جداً" },
                            { value: "جيد", label: "جيد" },
                            { value: "مقبول", label: "مقبول" },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                  {homework.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <NdEmpty icon="ti-microphone-off">لا توجد واجبات. تظهر هنا الواجبات الصوتية فور إرسالها من الطلاب.</NdEmpty>
                      </td>
                    </tr>
                  )}
                  {homework.length > 0 && t.total === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <NdEmpty icon="ti-search">لا توجد نتائج مطابقة لبحثك. جرّب كلمة أخرى أو امسح عوامل التصفية.</NdEmpty>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3">
              <Pagination page={t.page} pageSize={t.pageSize} total={t.total} onChange={t.setPage} />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
