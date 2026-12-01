import { useState } from "react";
import type { DashboardAlerts } from "../../../api/stats";
import { STUDENT_PROFILE_ID_KEY } from "../../../api/students";
import { TRACK_DETAIL_ID_KEY } from "../../../api/tracks";
import { pct, toAr } from "../../../../lib/format";
import {
  NdCard,
  NdPagination,
  NdPersonCell,
  NdProgress,
  NdSegmented,
  NdSkeleton,
  NdTable,
  Ti,
  type NdColumn,
} from "@/redesign/components";

const PER_PAGE = 6;

type AbsentRow = DashboardAlerts["absent"][number] & { id: string; studentId?: string };
type ExcellentRow = { id: string; name: string };

/** «من ١ حصة واحدة / حصتين / ٣ حصص / ١١ حصة» — the noun after «من». */
function sessionsOf(n: number): string {
  if (n === 1) return "حصة واحدة";
  if (n === 2) return "حصتين";
  return `${toAr(n)} ${n <= 10 ? "حصص" : "حصة"}`;
}

/** «طلاب يحتاجون متابعة»: frequent absence and excellent students, one table each. */
export function FollowUpStudents({
  alerts,
  onOpen,
}: {
  alerts?: DashboardAlerts;
  onOpen: (page: string) => void;
}) {
  const [tab, setTab] = useState<"absent" | "excellent" | null>(null);
  const [page, setPage] = useState(1);

  if (!alerts) {
    return (
      <NdCard title="طلاب يحتاجون متابعة" icon="ti-user-search">
        <NdSkeleton className="h-48 w-full" />
      </NdCard>
    );
  }

  const absent: AbsentRow[] = alerts.absent.map((a, i) => ({
    ...a,
    studentId: a.id,
    id: a.id ?? `${a.name}-${i}`,
  }));
  const excellent: ExcellentRow[] = alerts.excellent.map((name, i) => ({
    id: `${name}-${i}`,
    name,
  }));
  const active = tab ?? (absent.length || !excellent.length ? "absent" : "excellent");

  const openRow = (a: AbsentRow) => {
    if (a.studentId) {
      sessionStorage.setItem(STUDENT_PROFILE_ID_KEY, a.studentId);
      onOpen("studentprofile");
    } else if (a.trackId) {
      sessionStorage.setItem(TRACK_DETAIL_ID_KEY, a.trackId);
      onOpen("trackdetail");
    }
  };

  const absentCols: NdColumn<AbsentRow>[] = [
    {
      key: "name",
      header: "الطالب",
      render: (a) => <NdPersonCell name={a.name} sub={a.trackTitle || undefined} />,
    },
    {
      key: "pct",
      header: "نسبة الغياب",
      className: "min-w-36",
      render: (a) => (
        <div className="flex items-center gap-2">
          <NdProgress pct={a.pct} variant="danger" className="h-1.5 flex-1" />
          <span className="shrink-0 text-sm font-extrabold text-danger tabular-nums">
            {pct(a.pct)}
          </span>
        </div>
      ),
    },
    {
      key: "sessions",
      header: "الحصص",
      className: "whitespace-nowrap",
      render: (a) =>
        a.total ? (
          <span className="text-sm text-muted-foreground tabular-nums">
            غاب {toAr(a.absent ?? 0)} من {sessionsOf(a.total)}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "action",
      header: <span className="sr-only">إجراء</span>,
      className: "w-12",
      render: (a) =>
        a.studentId || a.trackId ? (
          <button
            type="button"
            onClick={() => openRow(a)}
            aria-label={`عرض ${a.name}`}
            className="grid size-11 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <Ti name="ti-chevron-left" className="text-lg" />
          </button>
        ) : null,
    },
  ];

  const excellentCols: NdColumn<ExcellentRow>[] = [
    {
      key: "name",
      header: "الطالب",
      render: (e) => <NdPersonCell name={e.name} sub="متوسط ٩/١٠+ هذا الشهر" />,
    },
  ];

  const total = active === "absent" ? absent.length : excellent.length;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const current = Math.min(page, pages);
  const slice = <T,>(rows: T[]) => rows.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <NdCard title="طلاب يحتاجون متابعة" icon="ti-user-search">
      <div className="flex flex-col gap-4">
        <NdSegmented
          value={active}
          onChange={(v) => {
            setTab(v as "absent" | "excellent");
            setPage(1);
          }}
          options={[
            { value: "absent", label: `غياب متكرر (${toAr(absent.length)})`, icon: "ti-user-x" },
            { value: "excellent", label: `متميزون (${toAr(excellent.length)})`, icon: "ti-star" },
          ]}
        />
        {active === "absent" ? (
          <NdTable
            columns={absentCols}
            rows={slice(absent)}
            empty="لا يوجد طلاب تجاوز غيابهم ٢٥٪"
          />
        ) : (
          <NdTable
            columns={excellentCols}
            rows={slice(excellent)}
            empty="لا يوجد متميزون هذا الشهر بعد"
          />
        )}
        <div className="flex justify-center">
          <NdPagination page={current} pages={pages} onChange={setPage} />
        </div>
      </div>
    </NdCard>
  );
}
