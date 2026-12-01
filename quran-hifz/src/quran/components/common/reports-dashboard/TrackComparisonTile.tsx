import { toAr, pct } from "../../../../lib/format";
import { Badge } from "../Badge";
import { BentoTile } from "../BentoTile";
import { Pagination } from "../Pagination";
import { SortTh, TableToolbar } from "../TableTools";
import type { useReportsDashboardData } from "./useReportsDashboardData";

type Data = ReturnType<typeof useReportsDashboardData>;

/** Track comparison table (only rendered when more than one track is in play). */
export function TrackComparisonTile({
  trackEvalStats,
  trackT,
}: Pick<Data, "trackEvalStats" | "trackT">) {
  return (
    <BentoTile
      span="4"
      icon="ti-school"
      label="مقارنة المسارات في التقييم"
      badge={<Badge tone="green">{toAr(trackEvalStats.length)} مسار</Badge>}
    >
      <TableToolbar
        t={trackT}
        placeholder="بحث باسم المسار"
        noun="مسار"
        sortOptions={[
          { key: "name", label: "المسار" },
          { key: "attendance", label: "حضور" },
          { key: "hifz", label: "حفظ" },
          { key: "tajweed", label: "تجويد" },
          { key: "talawah", label: "تلاوة" },
          { key: "total", label: "المتوسط الكلي" },
          { key: "count", label: "الجلسات" },
        ]}
      />
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <SortTh t={trackT} k="name">
                المسار
              </SortTh>
              <SortTh t={trackT} k="attendance">
                حضور
              </SortTh>
              <SortTh t={trackT} k="hifz">
                حفظ
              </SortTh>
              <SortTh t={trackT} k="tajweed">
                تجويد
              </SortTh>
              <SortTh t={trackT} k="talawah">
                تلاوة
              </SortTh>
              <SortTh t={trackT} k="total">
                المتوسط الكلي
              </SortTh>
              <SortTh t={trackT} k="count">
                الجلسات
              </SortTh>
            </tr>
          </thead>
          <tbody>
            {trackT.pageRows.map((h) => (
              <tr key={h.name}>
                <td style={{ fontWeight: 700 }}>{h.name}</td>
                <td>{pct(h.avgAttendance)}</td>
                <td>{pct(h.avgHifz)}</td>
                <td>{pct(h.avgTajweed)}</td>
                <td>{pct(h.avgTalawah)}</td>
                <td>
                  <strong>
                    {toAr(h.avgTotal)}/{toAr(10)}
                  </strong>
                </td>
                <td>{toAr(h.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tbl-pager">
        <Pagination
          page={trackT.page}
          pageSize={trackT.pageSize}
          total={trackT.total}
          onChange={trackT.setPage}
        />
      </div>
    </BentoTile>
  );
}
