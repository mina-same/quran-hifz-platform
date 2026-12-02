import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { NdCombobox, NdSegmented } from "@/redesign/components";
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
        <div className="flex flex-col gap-5">
        {TARGET_TYPES.length > 1 && (
          <NdSegmented
            options={TARGET_TYPES}
            value={form.targetType}
            onChange={(v) => sf("targetType", v as PlanForm["form"]["targetType"])}
          />
        )}

        {form.targetType === "track" && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-bold" htmlFor="plan-track">
              المسار <span className="text-danger">*</span>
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
            <p className="text-xs text-muted-foreground">
              يُضاف طلاب المسار إلى الخطة تلقائياً، ويمكن تخصيص خطة فردية لكل طالب بعد الحفظ.
            </p>
          </div>
        )}
        {!teacherId && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-bold" htmlFor="plan-teacher">
              المعلم <span className="text-danger">*</span>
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
        </div>
      </Card>
    </>
  );
}
