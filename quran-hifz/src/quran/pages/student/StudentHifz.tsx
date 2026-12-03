import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Badge, type BadgeTone } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { useHifz } from "../../api/hifz";
import { useStudent } from "../../api/students";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import { toAr, AR_LOCALE } from "../../../lib/format";
import { HifzJourney } from "../../components/common/HifzJourney";

function getId(v: unknown): string | undefined {
  if (v && typeof v === "object" && "_id" in v) return (v as { _id: string })._id;
  return typeof v === "string" ? v : undefined;
}

function tone(status: string): BadgeTone {
  if (status === "مكتمل") return "green";
  if (status === "جارٍ") return "gold";
  return "gray";
}

const STATUS_ORDER: Record<string, number> = { مكتمل: 0, جارٍ: 1, "لم يبدأ": 2 };

/** «YYYY-MM» of a date (local time) — the month filter's value. */
function monthKey(d: string): string {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

/** Month options present in the data, newest first. */
function monthOptions(dates: string[]): { value: string; label: string }[] {
  return Array.from(new Set(dates.map(monthKey)))
    .sort()
    .reverse()
    .map((k) => {
      const [y, m] = k.split("-").map(Number);
      return {
        value: k,
        label: new Date(y, m - 1, 1).toLocaleDateString(AR_LOCALE, {
          month: "long",
          year: "numeric",
        }),
      };
    });
}

export function StudentHifz() {
  const { user } = usePortal();
  const { data: hifzEntries = [], isLoading } = useHifz(user?.profileId);
  const { data: student } = useStudent(user?.profileId);

  useTopbar("ti-book", "خطة حفظي");

  const t = useTableControls(hifzEntries, {
    search: (e) => [
      e.surah,
      e.surahNumber,
      toAr(e.surahNumber),
      e.status,
      e.completionDate ? new Date(e.completionDate).toLocaleDateString(AR_LOCALE) : "",
      e.notes,
    ],
    sorters: {
      num: (e) => e.surahNumber,
      surah: (e) => e.surah,
      status: (e) => STATUS_ORDER[e.status] ?? 3,
      date: (e) => e.completionDate,
    },
    filters: {
      status: (e, v) => e.status === v,
      month: (e, v) => !!e.completionDate && monthKey(e.completionDate) === v,
    },
    initialSort: { key: "num", dir: "asc" },
  });

  return (
    <div className="flex flex-col gap-5">
      <HifzJourney
        studentId={user?.profileId}
        trackId={getId(student?.track)}
        path={student?.path}
        self
      />

      {/* Legacy per-surah log — only when the teacher recorded one */}
      {hifzEntries.length > 0 && (
        <Card icon="ti-list" title="السور المسجّلة">
          <TableToolbar
            t={t}
            placeholder="البحث باسم السورة أو رقمها أو الحالة..."
            noun="سورة"
            sortOptions={[
              { key: "num", label: "رقم السورة" },
              { key: "surah", label: "السورة" },
              { key: "status", label: "الحالة" },
              { key: "date", label: "تاريخ الختم" },
            ]}
          >
            <TableFilter
              t={t}
              k="status"
              label="كل الحالات"
              options={[
                { value: "مكتمل", label: "مكتمل" },
                { value: "جارٍ", label: "جارٍ" },
                { value: "لم يبدأ", label: "لم يبدأ" },
              ]}
            />
            <TableFilter
              t={t}
              k="month"
              label="شهر الختم: الكل"
              options={monthOptions(
                hifzEntries.flatMap((e) => (e.completionDate ? [e.completionDate] : [])),
              )}
            />
          </TableToolbar>

          {isLoading && <SkeletonTable cols={4} rows={6} />}
          {!isLoading && (
            <>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <SortTh t={t} k="num">
                        #
                      </SortTh>
                      <SortTh t={t} k="surah">
                        السورة
                      </SortTh>
                      <SortTh t={t} k="status">
                        الحالة
                      </SortTh>
                      <SortTh t={t} k="date">
                        تاريخ الختم
                      </SortTh>
                    </tr>
                  </thead>
                  <tbody>
                    {t.pageRows.map((e) => (
                      <tr key={e._id}>
                        <td style={{ color: "var(--text3)", fontSize: 12 }}>
                          {toAr(e.surahNumber)}
                        </td>
                        <td style={{ fontWeight: 600 }}>{e.surah}</td>
                        <td>
                          <Badge tone={tone(e.status)}>{e.status}</Badge>
                        </td>
                        <td style={{ fontSize: 12, color: "var(--text2)" }}>
                          {e.completionDate
                            ? new Date(e.completionDate).toLocaleDateString(AR_LOCALE)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                    {hifzEntries.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}
                        >
                          لا توجد سور مسجلة بعد
                        </td>
                      </tr>
                    )}
                    {hifzEntries.length > 0 && t.total === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}
                        >
                          لا توجد نتائج مطابقة لبحثك
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="tbl-pager">
                <Pagination
                  page={t.page}
                  pageSize={t.pageSize}
                  total={t.total}
                  onChange={t.setPage}
                />
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
