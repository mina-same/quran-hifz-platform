import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { PLAN_TYPES } from "./helpers";

export function HeaderCard({
  showPage,
  planRecord,
  form,
  formError,
  sf,
  toggleType,
  setOpenWard,
  handleSubmit,
  isPending,
  headerTypeCfg,
}: Pick<
  PlanForm,
  | "showPage"
  | "planRecord"
  | "form"
  | "formError"
  | "sf"
  | "toggleType"
  | "setOpenWard"
  | "handleSubmit"
  | "isPending"
  | "headerTypeCfg"
>) {
  return (
    <>
      {/* ── Header card — mirrors TeacherPlanDetail's header ── */}
      <Card>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 240 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                flexShrink: 0,
                background: headerTypeCfg.bg,
                color: headerTypeCfg.fg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
              }}
            >
              <i className={`ti ${headerTypeCfg.icon}`} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <input
                className="form-input"
                style={{
                  display: "block",
                  width: "100%",
                  fontSize: 19,
                  fontWeight: 800,
                  color: "var(--text)",
                  border: "none",
                  padding: "2px 0",
                  background: "transparent",
                }}
                placeholder="اسم الخطة *"
                value={form.name}
                onChange={(e) => sf("name", e.target.value)}
              />
              <textarea
                className="form-input"
                style={{
                  display: "block",
                  width: "100%",
                  fontSize: 13,
                  color: "var(--text2)",
                  border: "none",
                  padding: "2px 0",
                  background: "transparent",
                  resize: "none",
                  minHeight: "auto",
                }}
                placeholder="الوصف (اختياري)"
                rows={1}
                value={form.description}
                onChange={(e) => sf("description", e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="topbar-btn btn-ghost" onClick={() => showPage("plans")}>
              إلغاء
            </button>
            <button className="topbar-btn btn-primary" onClick={handleSubmit} disabled={isPending}>
              {isPending ? (
                <>
                  <i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} />{" "}
                  جارٍ الحفظ...
                </>
              ) : (
                <>
                  <i className="ti ti-check" /> حفظ الخطة
                </>
              )}
            </button>
          </div>
        </div>

        {formError && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#ef4444",
              fontSize: 13,
              marginTop: 16,
              padding: "10px 14px",
              background: "#fef2f2",
              borderRadius: 10,
              border: "1px solid rgba(239,68,68,0.2)",
            }}
          >
            <i className="ti ti-alert-circle" style={{ flexShrink: 0 }} /> {formError}
          </div>
        )}

        <label
          style={{
            marginTop: 20,
            padding: "12px 14px",
            borderRadius: 12,
            border: `2px solid ${form.openWard ? "var(--green)" : "var(--border)"}`,
            background: form.openWard ? "var(--cream)" : "transparent",
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            cursor: planRecord ? "not-allowed" : "pointer",
            opacity: planRecord ? 0.75 : 1,
          }}
        >
          <input
            type="checkbox"
            checked={form.openWard}
            disabled={Boolean(planRecord)}
            onChange={(e) => setOpenWard(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <strong style={{ fontSize: 14, color: "var(--text)" }}>بدون مقطع محدد</strong>
            <span style={{ fontSize: 12, color: "var(--text2)" }}>
              لا يُحدَّد ورد مسبقاً؛ يُسجِّل المعلم في كل حلقة ما حفظه الطالب من أين إلى أين، ثم
              يقيّمه.
              {planRecord && " (لا يمكن تغيير هذا الخيار بعد إنشاء الخطة)"}
            </span>
          </span>
        </label>

        <div style={{ marginTop: 20, paddingTop: 18, borderTop: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700, marginBottom: 10 }}>
            أنواع الخطة
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {PLAN_TYPES.filter((t) => !form.openWard || t.value !== "ختمة").map((t) => {
              const active = form.segments.some((sg) => sg.type === t.value);
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => toggleType(t.value)}
                  style={{
                    flex: "1 1 120px",
                    padding: "12px 0",
                    borderRadius: 12,
                    cursor: "pointer",
                    border: `2px solid ${active ? t.fg : "var(--border)"}`,
                    background: active ? t.bg : "var(--cream)",
                    color: active ? t.fg : "var(--text2)",
                    fontWeight: active ? 700 : 400,
                    fontSize: 13,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 5,
                    transition: "all .15s",
                  }}
                >
                  <i className={`ti ${t.icon}`} style={{ fontSize: 18 }} />
                  {t.label}
                </button>
              );
            })}
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 11, color: "var(--text3)" }}>
            {form.openWard
              ? "اختر نوعاً أو أكثر — لكل نوع أيامه، والمدة واحدة للجميع."
              : "اختر نوعاً أو أكثر — لكل نوع أيامه ونطاقه، والمدة واحدة للجميع."}
          </p>
        </div>
      </Card>
    </>
  );
}
