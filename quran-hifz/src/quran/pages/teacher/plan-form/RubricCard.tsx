import type { PlanForm } from "./usePlanForm";
import {
  DEFAULT_GRADE_RUBRIC,
  RUBRIC_TOTAL_DEGREES,
  totalMaxOf,
  criterionKey,
} from "../../../lib/evaluationRubric";
import { Card } from "../../../components/common/Card";
import { RUBRIC_BAR_COLORS } from "./helpers";
import { NdButton, NdInput, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";

export function RubricCard({ form, sf }: Pick<PlanForm, "form" | "sf">) {
  const sum = totalMaxOf(form.gradeRubric);
  const diff = Math.round((sum - RUBRIC_TOTAL_DEGREES) * 100) / 100;
  const ok = diff === 0;
  const setRow = (i: number, patch: Partial<(typeof form.gradeRubric)[number]>) => {
    const next = [...form.gradeRubric];
    next[i] = { ...next[i], ...patch };
    sf("gradeRubric", next);
  };
  // Phones: name on its own line, then score · mode · delete. sm+: one row.
  const rowCls =
    "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_92px_116px_44px]";

  return (
    <Card
      icon="ti-list-numbers"
      title="تقسيمة الدرجات اليومية"
      headerExtra={
        // Status is icon + wording + colour together, never colour alone.
        <span
          role="status"
          aria-live="polite"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums",
            ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
          )}
        >
          <Ti name={ok ? "ti-circle-check" : "ti-alert-circle"} />
          المجموع {sum}/{RUBRIC_TOTAL_DEGREES}
          {!ok && <span>({diff > 0 ? `زائد ${diff}` : `ناقص ${-diff}`})</span>}
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[13px] leading-7 text-muted-foreground">
          حدّد بنود التقييم اليومي ودرجة كل بند. الافتراضي هو التقسيمة المعتادة (حضور ٣ + حفظ ٤ +
          تجويد ٢ + تلاوة ١). المجموع يجب أن يساوي ١٠ دائماً، وتُصفَّر كل البنود عند غياب الطالب.
        </p>

        {/* Weight distribution — shows at a glance how the degrees are balanced,
            which is the actual decision the teacher is making. */}
        {sum > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-border">
              {form.gradeRubric.map((c, i) => (
                <div
                  key={c.key}
                  title={`${c.label || "بند"} — ${c.max}`}
                  style={{
                    width: `${(c.max / sum) * 100}%`,
                    background: RUBRIC_BAR_COLORS[i % RUBRIC_BAR_COLORS.length],
                  }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {form.gradeRubric.map((c, i) => (
                <span key={c.key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className="size-2 rounded-sm"
                    style={{ background: RUBRIC_BAR_COLORS[i % RUBRIC_BAR_COLORS.length] }}
                  />
                  {c.label || "بند بلا اسم"} · {c.max}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          {/* Column headers — stated once instead of a label on every row. */}
          <div className={cn(rowCls, "hidden border-b border-border pb-2 text-xs font-bold text-muted-foreground sm:grid")}>
            <span>البند</span>
            <span className="text-center">الدرجة</span>
            <span className="text-center">الاحتساب</span>
            <span />
          </div>

          {form.gradeRubric.map((c, i) => {
            const isOnly = form.gradeRubric.length === 1;
            return (
              <div key={c.key} className={cn(rowCls, "border-b border-border py-2.5")}>
                <NdInput
                  className="col-span-3 sm:col-span-1"
                  value={c.label}
                  placeholder="اسم البند"
                  aria-label={`اسم البند ${i + 1}`}
                  onChange={(e) => setRow(i, { label: e.target.value })}
                />
                <NdInput
                  type="number"
                  min={0.01}
                  step={0.01}
                  inputMode="decimal"
                  className="text-center tabular-nums"
                  value={c.max}
                  aria-label={`درجة بند ${c.label || i + 1}`}
                  onChange={(e) => setRow(i, { max: Number(e.target.value) })}
                />
                {/* On/off is carried by fill + icon + text, never by text alone. */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={c.auto}
                  aria-label={`احتساب بند ${c.label || i + 1} تلقائياً`}
                  title={
                    c.auto
                      ? "يبدأ كاملاً عند الحضور — يمكن للمعلم تعديله لكل طالب"
                      : "يبدأ من صفر — يُدخله المعلم يدوياً لكل طالب"
                  }
                  onClick={() => setRow(i, { auto: !c.auto })}
                  className={cn(
                    "flex min-h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors",
                    c.auto
                      ? "border-success bg-success-soft text-success"
                      : "border-border text-muted-foreground hover:border-gold-400",
                  )}
                >
                  <Ti name={c.auto ? "ti-bolt" : "ti-pencil"} />
                  {c.auto ? "تلقائي" : "يدوي"}
                </button>
                <NdButton
                  variant="ghost"
                  iconOnly
                  icon="ti-trash"
                  className="text-danger disabled:opacity-35"
                  aria-label={`حذف بند ${c.label || i + 1}`}
                  title={isOnly ? "لا يمكن حذف البند الوحيد" : "حذف البند"}
                  disabled={isOnly}
                  onClick={() =>
                    sf(
                      "gradeRubric",
                      form.gradeRubric.filter((_, n) => n !== i),
                    )
                  }
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <NdButton
            variant="outline"
            icon="ti-plus"
            onClick={() =>
              sf("gradeRubric", [
                ...form.gradeRubric,
                {
                  key: criterionKey(
                    "بند",
                    form.gradeRubric.map((x) => x.key),
                  ),
                  label: "",
                  max: 1,
                  auto: false,
                },
              ])
            }
          >
            إضافة بند
          </NdButton>
          <NdButton
            variant="ghost"
            icon="ti-restore"
            className="text-muted-foreground"
            onClick={() =>
              sf(
                "gradeRubric",
                DEFAULT_GRADE_RUBRIC.map((x) => ({ ...x })),
              )
            }
          >
            استعادة الافتراضي
          </NdButton>
        </div>
      </div>
    </Card>
  );
}
