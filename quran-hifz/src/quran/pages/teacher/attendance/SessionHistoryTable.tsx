import { useMemo } from "react";
import { Badge } from "../../../components/common/Badge";
import { type EvaluationRecord } from "../../../api/evaluations";
import { Pagination } from "../../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../../components/common/TableTools";
import { useTableControls } from "../../../lib/useTableControls";
import { MAX_SCORES, TOTAL_MAX, legacyScoresOf } from "../../../lib/evaluationRubric";
import { toAr, AR_LOCALE } from "../../../../lib/format";

/** «سجل الجلسات» — every session in this context, searchable/sortable/paged. */
export function SessionHistoryTable({ history }: { history: EvaluationRecord[] }) {
  const nameOf = (r: EvaluationRecord) =>
    typeof r.student === "string" ? r.student : (r.student?.name ?? "طالب محذوف");
  const t = useTableControls(history, {
    search: (r) => [nameOf(r)],
    sorters: {
      date: (r) => new Date(r.date).getTime(),
      student: nameOf,
      status: (r) => r.attendanceStatus,
      attendance: (r) => legacyScoresOf(r).attendance,
      hifz: (r) => legacyScoresOf(r).hifz,
      tajweed: (r) => legacyScoresOf(r).tajweed,
      talawah: (r) => legacyScoresOf(r).talawah,
      total: (r) => r.total,
    },
    filters: {
      status: (r, v) => r.attendanceStatus === v,
      student: (r, v) => nameOf(r) === v,
    },
    pageSize: 20,
  });
  const studentNames = useMemo(
    () => [...new Set(history.map(nameOf))].sort((x, y) => x.localeCompare(y, "ar")),

    [history],
  );
  return (
    <>
      <TableToolbar
        t={t}
        placeholder="البحث باسم الطالب..."
        noun="جلسة"
        sortOptions={[
          { key: "date", label: "التاريخ" },
          { key: "student", label: "الطالب" },
          { key: "total", label: "المجموع" },
        ]}
      >
        <TableFilter
          t={t}
          k="status"
          label="كل الحالات"
          options={[
            { value: "حاضر", label: "حاضر" },
            { value: "غائب", label: "غائب" },
            { value: "مستأذن", label: "مستأذن" },
          ]}
        />
        {studentNames.length > 1 && (
          <TableFilter
            t={t}
            k="student"
            label="كل الطلاب"
            options={studentNames.map((n) => ({ value: n, label: n }))}
          />
        )}
      </TableToolbar>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <SortTh t={t} k="date">
                التاريخ
              </SortTh>
              <SortTh t={t} k="student">
                الطالب
              </SortTh>
              <SortTh t={t} k="status">
                الحالة
              </SortTh>
              <SortTh t={t} k="attendance">
                حضور
              </SortTh>
              <SortTh t={t} k="hifz">
                حفظ
              </SortTh>
              <SortTh t={t} k="tajweed">
                تجويد
              </SortTh>
              <SortTh t={t} k="talawah">
                تلاوة
              </SortTh>
              <SortTh t={t} k="total">
                المجموع
              </SortTh>
            </tr>
          </thead>
          <tbody>
            {t.pageRows.map((r) => (
              <tr key={r._id}>
                <td>{toAr(new Date(r.date).toLocaleDateString(AR_LOCALE))}</td>
                <td>
                  {typeof r.student === "string" ? r.student : (r.student?.name ?? "طالب محذوف")}
                </td>
                <td>
                  <Badge
                    tone={
                      r.attendanceStatus === "حاضر"
                        ? "green"
                        : r.attendanceStatus === "مستأذن"
                          ? "blue"
                          : "red"
                    }
                  >
                    {r.attendanceStatus}
                  </Badge>
                </td>
                <td>
                  {toAr(legacyScoresOf(r).attendance)}/{toAr(MAX_SCORES.attendance)}
                </td>
                <td>
                  {toAr(legacyScoresOf(r).hifz)}/{toAr(MAX_SCORES.hifz)}
                </td>
                <td>
                  {toAr(legacyScoresOf(r).tajweed)}/{toAr(MAX_SCORES.tajweed)}
                </td>
                <td>
                  {toAr(legacyScoresOf(r).talawah)}/{toAr(MAX_SCORES.talawah)}
                </td>
                <td>
                  <strong>
                    {toAr(r.total)}/{toAr(TOTAL_MAX)}
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tbl-pager">
        <Pagination page={t.page} pageSize={t.pageSize} total={t.total} onChange={t.setPage} />
      </div>
    </>
  );
}
