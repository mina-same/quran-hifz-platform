import type { EvaluationRecord } from "../../../api/evaluations";
import { useTableControls } from "../../../lib/useTableControls";
import { Pagination } from "../../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../../components/common/TableTools";
import { NdBadge, NdCard, NdEmpty } from "@/redesign/components";
import { ATT_TONE, dayLabel, num } from "./profileStats";

/** Daily evaluations table — mirrors StudentPointsModal's table (copied, not
 * extracted, so the modal stays untouched), over the student's full history. */
export function EvaluationsTab({ evaluations }: { evaluations: EvaluationRecord[] }) {
  const t = useTableControls(evaluations, {
    search: (d) => [dayLabel(d.date), d.attendanceStatus],
    sorters: { date: (d) => d.date, status: (d) => d.attendanceStatus, total: (d) => d.total },
    filters: { status: (d, v) => d.attendanceStatus === v },
    pageSize: 10,
  });
  const criteria = evaluations.find((d) => d.criteria?.length)?.criteria ?? [];

  if (evaluations.length === 0)
    return <NdEmpty icon="ti-clipboard-off">لا توجد تقييمات بعد</NdEmpty>;
  return (
    <NdCard icon="ti-clipboard-list" title="التقييمات اليومية">
      <div className="p-3 sm:p-4">
        <TableToolbar
          t={t}
          placeholder="بحث باليوم"
          noun="يوم"
          sortOptions={[
            { key: "date", label: "اليوم" },
            { key: "status", label: "الحالة" },
            { key: "total", label: "المجموع" },
          ]}
        >
          <TableFilter
            t={t}
            k="status"
            label="كل الحالات"
            options={["حاضر", "غائب", "مستأذن"].map((v) => ({ value: v, label: v }))}
          />
        </TableToolbar>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <SortTh t={t} k="date">
                  اليوم
                </SortTh>
                <SortTh t={t} k="status">
                  الحالة
                </SortTh>
                {criteria.map((c) => (
                  <th key={c.key}>
                    {c.label} <small>/{num(c.max)}</small>
                  </th>
                ))}
                <SortTh t={t} k="total">
                  المجموع
                </SortTh>
              </tr>
            </thead>
            <tbody>
              {t.pageRows.map((d) => {
                const byKey = new Map((d.criteria ?? []).map((c) => [c.key, c.value]));
                return (
                  <tr key={d._id}>
                    <td className="whitespace-nowrap">{dayLabel(d.date)}</td>
                    <td>
                      <NdBadge tone={ATT_TONE[d.attendanceStatus]}>{d.attendanceStatus}</NdBadge>
                    </td>
                    {criteria.map((c) => (
                      <td key={c.key}>{byKey.has(c.key) ? num(byKey.get(c.key)!) : "—"}</td>
                    ))}
                    <td>
                      <b>{num(d.total)}</b>
                      <small className="text-muted-foreground">/{num(d.totalMax ?? 10)}</small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2 + criteria.length}>مجموع النقاط</td>
                <td>
                  <b>{num(evaluations.reduce((n, d) => n + d.total, 0))}</b>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="tbl-pager">
          <Pagination page={t.page} pageSize={t.pageSize} total={t.total} onChange={t.setPage} />
        </div>
      </div>
    </NdCard>
  );
}
