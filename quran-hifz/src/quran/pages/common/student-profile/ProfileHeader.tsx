import type { ReactNode } from "react";
import type { Student } from "../../../api/students";
import { NdAvatar, NdBadge, NdButton, Ti } from "@/redesign/components";

const STATUS: Record<Student["status"], { label: string; tone: "success" | "neutral" | "info" }> = {
  active: { label: "نشط", tone: "success" },
  inactive: { label: "غير نشط", tone: "neutral" },
  new: { label: "جديد", tone: "info" },
};

function Meta({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Ti name={icon} className="shrink-0 text-gold-ink" />
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}

export function ProfileHeader({
  student,
  trackTitle,
  masjidName,
  teacherNames,
  parentName,
  onEdit,
}: {
  student: Student;
  trackTitle?: string;
  masjidName?: string;
  teacherNames?: string;
  parentName?: string | null;
  /** Shown only for roles that can edit (admin) — opens the students page. */
  onEdit?: () => void;
}) {
  const status = STATUS[student.status] ?? STATUS.active;
  const guardian = parentName || student.parentName || student.guardian;
  return (
    <section className="mb-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <NdAvatar name={student.name} className="size-14 shrink-0 text-base" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words text-lg leading-snug font-extrabold sm:text-xl">
              {student.name}
            </h1>
            <NdBadge tone={status.tone}>{status.label}</NdBadge>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
            <Meta icon="ti-users-group">{trackTitle || "بدون حلقة"}</Meta>
            {masjidName && <Meta icon="ti-building-mosque">{masjidName}</Meta>}
            {teacherNames && <Meta icon="ti-school">المعلم: {teacherNames}</Meta>}
            {guardian && <Meta icon="ti-user-heart">ولي الأمر: {guardian}</Meta>}
            {student.guardianPhone && (
              <Meta icon="ti-phone">
                <a
                  href={`tel:${student.guardianPhone}`}
                  className="[direction:ltr] hover:text-primary"
                >
                  {student.guardianPhone}
                </a>
              </Meta>
            )}
          </div>
        </div>
        {onEdit && (
          <NdButton variant="outline" icon="ti-edit" className="h-11 shrink-0" onClick={onEdit}>
            تعديل
          </NdButton>
        )}
      </div>
    </section>
  );
}
