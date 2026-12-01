import { type Student } from "../../../api/students";
import { type TrackDetailData } from "./useTrackDetailData";

/* ─── session: searchable student list (presentational) ─── */
export function StudentList({
  d,
  sessionStatusOf,
  selectSessionStudent,
  sel,
  listed,
}: {
  d: TrackDetailData;
  sessionStatusOf: (sid: string) => { label: string; icon: string; chip: string };
  selectSessionStudent: (sid: string) => void;
  sel: Student;
  listed: Student[];
}) {
  const { studentSearch, setStudentSearch, overrides } = d;
  return (
    <div className="flex min-h-0 flex-col gap-2">
      <div className="relative">
        <i className="ti ti-search pointer-events-none absolute inset-y-0 start-3 grid place-items-center text-muted-foreground" />
        <input
          type="search"
          value={studentSearch}
          onChange={(ev) => setStudentSearch(ev.target.value)}
          placeholder="ابحث عن طالب"
          aria-label="ابحث عن طالب"
          className="h-11 w-full rounded-xl border border-border bg-surface-2 ps-9 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <ul className="flex min-h-0 flex-col gap-1 overflow-y-auto">
        {listed.length === 0 && (
          <li className="p-4 text-center text-sm text-muted-foreground">لا نتائج</li>
        )}
        {listed.map((st) => {
          const ss = sessionStatusOf(st._id);
          const isSel = st._id === sel._id;
          return (
            <li key={st._id}>
              <button
                type="button"
                onClick={() => selectSessionStudent(st._id)}
                aria-current={isSel ? "true" : undefined}
                className={`flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 text-start transition-colors ${isSel ? "bg-primary/10 ring-1 ring-primary" : "hover:bg-surface-2"}`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${ss.chip}`}
                  title={ss.label}
                  aria-label={ss.label}
                >
                  <i className={`ti ${ss.icon}`} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-foreground">
                  {st.name}
                </span>
                {overrides[st._id] && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-gold-ink"
                    title="تعديلات غير محفوظة"
                  >
                    <span className="size-2 rounded-full bg-gold-500" />
                    غير محفوظ
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
