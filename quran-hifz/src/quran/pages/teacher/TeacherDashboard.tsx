import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { StatsRow } from "../../components/common/StatsRow";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { NdBentoTile, NdButton, NdEmpty, Ti } from "@/redesign/components";
import { useStats } from "../../api/stats";
import { useTracks } from "../../api/tracks";
import { useHomework } from "../../api/homework";
import { toAr } from "../../../lib/format";
import { trackToContext } from "../../components/common/ContextPicker";
import { SortTh } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";

// Fixed top-3 list: sortable columns only (no search/filters/pagination).
const TOP_STUDENTS = [
  { rank: "١", name: "عبدالله الحميداني", track: "عمر بن الخطاب", pages: "٥ صفحات", attend: "١٠٠٪", rankN: 1, pagesN: 5, attendN: 100 },
  { rank: "٢", name: "فيصل العمري",       track: "عثمان بن عفان", pages: "٤ صفحات", attend: "١٠٠٪", rankN: 2, pagesN: 4, attendN: 100 },
  { rank: "٣", name: "سعد الشهري",        track: "عمر بن الخطاب", pages: "٣ صفحات", attend: "٧٥٪", rankN: 3, pagesN: 3, attendN: 75 },
];

export function TeacherDashboard() {
  const { showPage, user } = usePortal();
  const { data: stats } = useStats();
  const { data: tracks = [] } = useTracks(undefined, user?.profileId as string | undefined);
  const { data: pendingHW = [] } = useHomework({ teacher: user?.profileId, status: "معلق" });

  const top = useTableControls(TOP_STUDENTS, {
    sorters: {
      rank: (s) => s.rankN,
      name: (s) => s.name,
      track: (s) => s.track,
      pages: (s) => s.pagesN,
      attend: (s) => s.attendN,
    },
  });

  const contexts = tracks.map(trackToContext);
  const totalStudents = contexts.reduce((sum, c) => sum + (c.studentCount ?? 0), 0);

  useTopbar(
    "ti-layout-dashboard",
    "لوحة التحكم",
    <button className="topbar-btn btn-primary" onClick={() => showPage("attendance")}>
      <i className="ti ti-calendar-check" /> تسجيل الحضور
    </button>,
  );

  return (
    <>
      <StatsRow
        items={[
          { num: toAr(totalStudents), label: "طلابي الكلي", icon: "ti-users" },
          { num: toAr(contexts.length), label: "مساراتي", icon: "ti-calendar-event", variant: "gold" },
          { num: toAr(stats?.avgAttendancePct ?? 0) + "٪", label: "متوسط الحضور", icon: "ti-calendar-check", variant: "blue" },
          { num: toAr(pendingHW.length), label: "واجبات معلقة", icon: "ti-microphone", variant: "red" },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card icon="ti-school" title="حلقاتي ومساراتي">
          {contexts.length === 0 && (
            <NdEmpty icon="ti-school-off">لا توجد حلقات أو مسارات مسجلة</NdEmpty>
          )}
          {contexts.length > 0 && (
            <ul className="-mx-2 flex flex-col">
              {contexts.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2">
                  <span className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-sm font-bold">
                    <Ti name="ti-calendar-event" className="shrink-0 text-gold-ink" />
                    <span className="truncate">{c.title}</span>
                  </span>
                  <Badge tone="gold">{c.subtitle || "—"}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Ti name="ti-clock" /> {c.scheduleLabel || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                    <Ti name="ti-users" /> {toAr(c.studentCount ?? 0)} طالب
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <NdBentoTile feature label="واجبات تحتاج مراجعة" icon="ti-microphone">
          <div className="flex h-full flex-col justify-between gap-5">
            <div>
              <p className="text-5xl font-extrabold text-gold-50 tabular-nums">{toAr(pendingHW.length)}</p>
              <p className="mt-2 text-sm text-gold-300">
                {pendingHW.length > 0 ? (
                  <>
                    <b className="font-bold text-gold-50">{toAr(pendingHW.length)} واجب</b> صوتي بانتظار المراجعة
                  </>
                ) : (
                  "لا توجد واجبات معلقة"
                )}
              </p>
            </div>
            <NdButton variant="gold" icon="ti-arrow-left" className="w-full" onClick={() => showPage("homework")}>
              مراجعة الواجبات الآن
            </NdButton>
          </div>
        </NdBentoTile>
      </div>

      {/* أفضل الطلاب هذا الأسبوع */}
      <Card icon="ti-trophy" title="أفضل الطلاب هذا الأسبوع">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <SortTh t={top} k="rank">#</SortTh>
                <SortTh t={top} k="name">الطالب</SortTh>
                <SortTh t={top} k="track">الحلقة</SortTh>
                <SortTh t={top} k="pages">صفحات الحفظ</SortTh>
                <SortTh t={top} k="attend">الحضور</SortTh>
              </tr>
            </thead>
            <tbody>
              {top.rows.map((s) => (
                <tr key={s.rank}>
                  <td className="font-bold text-gold-ink tabular-nums">{s.rank}</td>
                  <td className="font-semibold">{s.name}</td>
                  <td>مسار {s.track}</td>
                  <td><Badge tone="gold">{s.pages}</Badge></td>
                  <td>{s.attend}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
