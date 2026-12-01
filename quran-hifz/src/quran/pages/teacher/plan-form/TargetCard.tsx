import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { NdCombobox } from "@/redesign/components";
import { TARGET_TYPES, getId } from "./helpers";
import { StudentPicker } from "./StudentPicker";

export function TargetCard({
  teacherId,
  tracks,
  allStudents,
  allTeachers,
  form,
  setForm,
  sf,
}: Pick<
  PlanForm,
  "teacherId" | "tracks" | "allStudents" | "allTeachers" | "form" | "setForm" | "sf"
>) {
  return (
    <>
      {/* ── Target card ── */}
      <Card icon="ti-users" title="الهدف">
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {TARGET_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => sf("targetType", opt.value)}
              style={{
                flex: "1 1 140px",
                padding: "11px 0",
                borderRadius: 10,
                cursor: "pointer",
                border: `2px solid ${form.targetType === opt.value ? "var(--green)" : "var(--border)"}`,
                background: form.targetType === opt.value ? "var(--green-pale)" : "var(--cream)",
                color: form.targetType === opt.value ? "var(--green)" : "var(--text2)",
                fontWeight: form.targetType === opt.value ? 700 : 400,
                fontSize: 13,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
              }}
            >
              <i className={`ti ${opt.icon}`} /> {opt.label}
            </button>
          ))}
        </div>

        {form.targetType === "track" && (
          <div className="form-group">
            <label className="form-label" htmlFor="plan-track">
              المسار <span>*</span>
            </label>
            <NdCombobox
              id="plan-track"
              value={form.track}
              placeholder="— اختر مساراً —"
              options={[
                { value: "", label: "— اختر مساراً —" },
                ...tracks.map((t) => ({ value: t._id, label: t.title })),
              ]}
              onChange={(v) => {
                const trackId = v;
                // A track picked from the admin portal seeds the teacher
                // picker below when the track has exactly one teacher —
                // a teacher user already has their own fixed `teacherId`.
                const picked = tracks.find((t) => t._id === trackId);
                const soleTeacher = picked?.teachers.length === 1 ? getId(picked.teachers[0]) : "";
                setForm((p) => ({
                  ...p,
                  track: trackId,
                  teacher: teacherId ? p.teacher : soleTeacher || p.teacher,
                }));
              }}
            />
          </div>
        )}
        {!teacherId && (
          <div className="form-group">
            <label className="form-label" htmlFor="plan-teacher">
              المعلم <span>*</span>
            </label>
            <NdCombobox
              id="plan-teacher"
              value={form.teacher}
              onChange={(v) => sf("teacher", v)}
              placeholder="— اختر معلماً —"
              options={[
                { value: "", label: "— اختر معلماً —" },
                ...(() => {
                  const picked =
                    form.targetType === "track"
                      ? tracks.find((t) => t._id === form.track)
                      : undefined;
                  const trackTeachers = picked?.teachers
                    .map((tc) =>
                      typeof tc === "object" ? tc : allTeachers.find((at) => at._id === tc),
                    )
                    .filter((tc): tc is { _id: string; name: string } => !!tc);
                  const options =
                    trackTeachers && trackTeachers.length > 0 ? trackTeachers : allTeachers;
                  return options.map((t) => ({ value: t._id, label: t.name }));
                })(),
              ]}
            />
          </div>
        )}
        {form.targetType === "students" && (
          <StudentPicker
            students={allStudents}
            selected={form.students}
            onChange={(students) => sf("students", students)}
          />
        )}
      </Card>
    </>
  );
}
