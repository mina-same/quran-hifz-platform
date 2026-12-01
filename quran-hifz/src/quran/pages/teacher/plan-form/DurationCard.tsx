import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";

export function DurationCard({ form, sf }: Pick<PlanForm, "form" | "sf">) {
  return (
    <>
      {/* ── Duration card — start date + end condition ── */}
      <Card icon="ti-calendar-due" title="مدة الخطة">
        <div className="form-group">
          <label className="form-label">
            تاريخ البداية <span>*</span>
          </label>
          <input
            className="form-input"
            type="date"
            dir="ltr"
            value={form.startDate}
            onChange={(e) => sf("startDate", e.target.value)}
          />
          <p style={{ margin: "6px 0 0", fontSize: 11, color: "var(--text3)" }}>
            يمكن اختيار تاريخ في الماضي إذا كانت الخطة قد بدأت بالفعل
          </p>
        </div>

        <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700, margin: "16px 0 8px" }}>
          نهاية الخطة
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {[
            { value: "activeDays" as const, label: "عدد الأيام النشطة" },
            { value: "date" as const, label: "تاريخ محدد" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => sf("endType", opt.value)}
              style={{
                flex: 1,
                padding: "11px 0",
                borderRadius: 10,
                cursor: "pointer",
                border: `2px solid ${form.endType === opt.value ? "var(--green)" : "var(--border)"}`,
                background: form.endType === opt.value ? "var(--green-pale)" : "var(--cream)",
                color: form.endType === opt.value ? "var(--green)" : "var(--text2)",
                fontWeight: form.endType === opt.value ? 700 : 400,
                fontSize: 13,
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {form.endType === "activeDays" ? (
          <div className="form-group">
            <label className="form-label">
              عدد الأيام النشطة <span>*</span>
            </label>
            <input
              className="form-input"
              type="number"
              min={1}
              value={form.activeDaysCount}
              onChange={(e) => sf("activeDaysCount", e.target.value)}
            />
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">
              تاريخ الانتهاء <span>*</span>
            </label>
            <input
              className="form-input"
              type="date"
              dir="ltr"
              value={form.endDate}
              onChange={(e) => sf("endDate", e.target.value)}
            />
          </div>
        )}
      </Card>
    </>
  );
}
