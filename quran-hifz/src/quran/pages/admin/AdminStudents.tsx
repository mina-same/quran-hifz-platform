import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Badge, type BadgeTone } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { useStudents, useUpdateStudent, useDeleteStudent, type Student } from "../../api/students";
import { useTracks } from "../../api/tracks";
import { useAdminParents, useStudentParent, useSetStudentParent } from "../../api/admin-parents";
import { matchesGenderScope } from "../../lib/genderScope";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import { NdLoader, NdField, NdInput, NdSelect, NdCombobox, NdModal, NdButton, NdAlert, NdRadioCards } from "@/redesign/components";
import { FormSheet } from "../../components/common/FormSheet";
import { StudentNameLink } from "../common/student-profile/StudentNameLink";

const PATH_TONE: Record<string, BadgeTone> = {
  "حفظ كامل": "gold",
  "عشرون جزءاً": "green",
  "عشرة أجزاء": "blue",
  "خمسة أجزاء": "blue",
};

function getObjName(h: unknown): string {
  if (h && typeof h === "object" && "name" in h) return (h as { name: string }).name;
  if (h && typeof h === "object" && "title" in h) return (h as { title: string }).title;
  return "";
}
function getTrackMasjidName(track: Student["track"]): string {
  if (!track || typeof track !== "object") return "";
  const m = track.masjid;
  if (m && typeof m === "object" && "name" in m) return (m as { name: string }).name;
  return "";
}
/** The track's populated masjid (null when the ref is a bare id). */
function getTrackMasjid(track: Student["track"]) {
  if (!track || typeof track !== "object") return null;
  const m = track.masjid;
  return m && typeof m === "object" ? m : null;
}
function getObjId(h: unknown): string {
  if (h && typeof h === "object" && "_id" in h) return (h as { _id: string })._id;
  if (typeof h === "string") return h;
  return "";
}

type EditFormFields = {
  name: string;
  track: string;
  guardianPhone: string;
  phone: string;
  nationalId: string;
  status: "active" | "inactive" | "new";
  email: string;
  password: string;
  /** Only sent when the track changes: do the old track's scores follow the student. */
  carryScores: boolean;
};

const CARRY_OPTIONS = [
  { value: "reset", label: "يبدأ من جديد", desc: "يبدأ ترتيبه من صفر في المسار الجديد، وتبقى درجاته السابقة محفوظة في سجله.", icon: "ti-refresh" },
  { value: "carry", label: "ينقل درجاته معه", desc: "تُحسب درجاته السابقة ضمن ترتيبه في المسار الجديد.", icon: "ti-transfer" },
];

export function AdminStudents() {
  const { showPage, genderScope, readOnly } = usePortal();
  const { data: allStudents = [], isLoading, error } = useStudents();
  const students = allStudents.filter((s) =>
    matchesGenderScope(typeof s.track === "string" ? undefined : s.track.masjid, genderScope),
  );
  const { data: tracks = [] } = useTracks();
  const { data: parents = [] } = useAdminParents();
  const updateStudent    = useUpdateStudent();
  const deleteStudent    = useDeleteStudent();
  const setStudentParent = useSetStudentParent();

  const [editItem, setEditItem] = useState<Student | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<EditFormFields>({ name: "", track: "", guardianPhone: "", phone: "", nationalId: "", status: "active", email: "", password: "", carryScores: false });
  const [formError, setFormError] = useState("");
  const [selectedParentId, setSelectedParentId] = useState<string>("");

  const { data: currentParent, isLoading: parentLoading } = useStudentParent(editItem?._id ?? null);

  function openEdit(s: Student) {
    setForm({
      name:          s.name,
      track:         getObjId(s.track),
      guardianPhone: s.guardianPhone,
      phone:         s.phone ?? "",
      nationalId:    s.nationalId ?? "",
      status:        s.status,
      email:         s.email ?? "",
      password:      "",
      carryScores:   false,
    });
    setSelectedParentId("");
    setFormError("");
    setEditItem(s);
  }

  function setField<K extends keyof EditFormFields>(key: K, value: EditFormFields[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const trackChanged = !!editItem && !!form.track && form.track !== getObjId(editItem.track);
  const newTrackTitle = tracks.find((t) => t._id === form.track)?.title ?? "";

  async function handleUpdate() {
    if (!form.name.trim()) { setFormError("الاسم مطلوب"); return; }
    if (form.email.trim() && !form.password && !editItem?.email) {
      setFormError("يرجى إدخال كلمة المرور لمنح الطالب حساباً جديداً");
      return;
    }
    setFormError("");
    try {
      await updateStudent.mutateAsync({
        id:            editItem!._id,
        name:          form.name.trim(),
        track:         form.track || undefined,
        ...(trackChanged && { carryScores: form.carryScores }),
        guardianPhone: form.guardianPhone.trim(),
        phone:         form.phone.trim(),
        // Blank clears the field rather than failing the 10-digit check.
        nationalId:    form.nationalId.trim() || undefined,
        status:        form.status,
        ...(form.email.trim()  && { email:    form.email.trim() }),
        ...(form.password      && { password: form.password }),
      });
      if (selectedParentId !== "") {
        await setStudentParent.mutateAsync({
          studentId: editItem!._id,
          parentId:  selectedParentId === "null" ? null : selectedParentId,
        });
      }
      setEditItem(null);
    } catch (e) {
      setFormError((e as Error).message);
    }
  }

  async function handleDelete(withParent: boolean) {
    if (!deleteId) return;
    try { await deleteStudent.mutateAsync({ id: deleteId, withParent }); }
    finally { setDeleteId(null); }
  }

  useTopbar(
    "ti-users",
    "إدارة الطلاب",
    <>
      <button className="topbar-btn btn-ghost">
        <i className="ti ti-filter" /> تصفية
      </button>
      {!readOnly && (
        <button className="topbar-btn btn-primary" onClick={() => showPage("register")}>
          <i className="ti ti-user-plus" /> تسجيل جديد
        </button>
      )}
    </>,
  );

  // Map each student id → its linked parent account (from the parents list,
  // where every parent carries its children).
  const parentByStudentId = new Map<string, { name: string; email: string }>();
  for (const p of parents) {
    for (const c of p.children) parentByStudentId.set(c._id, { name: p.name, email: p.email });
  }

  const trackLabel = (s: Student) => getObjName(s.track) || s.path || "";

  // Filter options come from the students actually listed (scope-aware).
  const masjidOptions = new Map<string, string>();
  const trackOptions = new Map<string, string>();
  for (const s of students) {
    const m = getTrackMasjid(s.track);
    if (m) masjidOptions.set(m._id, m.name);
    const tid = getObjId(s.track);
    const title = getObjName(s.track);
    if (tid && title) trackOptions.set(tid, title);
  }
  const byLabel = (a: [string, string], b: [string, string]) => a[1].localeCompare(b[1], "ar");

  const t = useTableControls(students, {
    search: (s) => [
      s.name, getObjName(s.track), s.path, getTrackMasjidName(s.track),
      parentByStudentId.get(s._id)?.email, parentByStudentId.get(s._id)?.name,
      s.guardianPhone, s.phone, s.nationalId, s.email,
    ],
    sorters: {
      name: (s) => s.name,
      track: trackLabel,
      masjid: (s) => getTrackMasjidName(s.track),
      parent: (s) => parentByStudentId.get(s._id)?.email,
      status: (s) => (s.status === "active" ? 0 : s.status === "new" ? 1 : 2),
    },
    filters: {
      masjid: (s, v) => getTrackMasjid(s.track)?._id === v,
      track: (s, v) => getObjId(s.track) === v,
      gender: (s, v) => getTrackMasjid(s.track)?.gender === v,
      status: (s, v) => s.status === v,
      parent: (s, v) => (v === "linked" ? parentByStudentId.has(s._id) : !parentByStudentId.has(s._id)),
    },
  });

  return (
    <>
      <Card>
        <TableToolbar
          t={t}
          placeholder="البحث باسم الطالب أو المسار أو المسجد أو ولي الأمر..."
          noun="طالب"
          sortOptions={[
            { key: "name", label: "الاسم" },
            { key: "track", label: "المسار" },
            { key: "masjid", label: "المسجد" },
            { key: "status", label: "الحالة" },
          ]}
        >
          <TableFilter t={t} k="masjid" label="كل المساجد" options={[...masjidOptions].sort(byLabel).map(([value, label]) => ({ value, label }))} />
          <TableFilter t={t} k="track" label="كل المسارات" options={[...trackOptions].sort(byLabel).map(([value, label]) => ({ value, label }))} />
          {genderScope === "all" && (
            <TableFilter t={t} k="gender" label="بنين وبنات" options={[{ value: "male", label: "بنين" }, { value: "female", label: "بنات" }]} />
          )}
          <TableFilter t={t} k="status" label="كل الحالات" options={[{ value: "active", label: "نشط" }, { value: "new", label: "جديد" }, { value: "inactive", label: "غير نشط" }]} />
          <TableFilter t={t} k="parent" label="ولي الأمر: الكل" options={[{ value: "linked", label: "مرتبط بولي أمر" }, { value: "none", label: "بدون ولي أمر" }]} />
        </TableToolbar>

        {isLoading && <SkeletonTable cols={6} rows={6} />}
        {error && (
          <div style={{ color: "#ef4444", padding: 12, fontSize: 13 }}>تعذّر تحميل بيانات الطلاب</div>
        )}

        {!isLoading && !error && (
          <>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <SortTh t={t} k="name">الاسم</SortTh>
                  <SortTh t={t} k="track">المسار</SortTh>
                  <SortTh t={t} k="masjid">المسجد</SortTh>
                  <SortTh t={t} k="parent">ولي الأمر</SortTh>
                  <SortTh t={t} k="status">الحالة</SortTh>
                  <th />
                </tr>
              </thead>
              <tbody>
                {t.pageRows.map((s) => (
                  <tr key={s._id}>
                    <td style={{ fontWeight: 600 }}><StudentNameLink id={s._id}>{s.name}</StudentNameLink></td>
                    <td>
                      {(() => {
                        const trackTitle = getObjName(s.track);
                        if (trackTitle) return <Badge tone="green">{trackTitle}</Badge>;
                        if (s.path) return <Badge tone={PATH_TONE[s.path] ?? "blue"}>{s.path}</Badge>;
                        return <span style={{ color: "var(--text3)" }}>—</span>;
                      })()}
                    </td>
                    <td>{getTrackMasjidName(s.track)}</td>
                    <td style={{ fontSize: 12 }}>
                      {(() => {
                        const par = parentByStudentId.get(s._id);
                        return par
                          ? <span dir="ltr" style={{ color: "var(--text2)" }}>{par.email}</span>
                          : <span style={{ color: "var(--text3)" }}>—</span>;
                      })()}
                    </td>
                    <td>
                      <Badge tone={s.status === "active" ? "green" : s.status === "new" ? "gold" : "gray"}>
                        {s.status === "active" ? "نشط" : s.status === "new" ? "جديد" : "غير نشط"}
                      </Badge>
                    </td>
                    <td>
                      {!readOnly && (
                        <div style={{ display: "flex", gap: 5 }}>
                          <button
                            className="topbar-btn btn-ghost"
                            style={{ padding: "3px 8px", fontSize: 12 }}
                            onClick={() => openEdit(s)}
                            title="تعديل"
                          >
                            <i className="ti ti-pencil" />
                          </button>
                          <button
                            className="topbar-btn btn-ghost"
                            style={{ padding: "3px 8px", fontSize: 12, color: "#ef4444", borderColor: "rgba(239,68,68,0.3)" }}
                            onClick={() => setDeleteId(s._id)}
                            title="حذف"
                          >
                            <i className="ti ti-trash" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                      لا يوجد طلاب مسجلون بعد
                    </td>
                  </tr>
                )}
                {students.length > 0 && t.total === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                      لا توجد نتائج
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="tbl-pager">
            <Pagination page={t.page} pageSize={t.pageSize} total={t.total} onChange={t.setPage} />
          </div>
          </>
        )}
      </Card>

      {/* Edit side panel */}
      <FormSheet
        open={!!editItem}
        onOpenChange={(o) => { if (!o) setEditItem(null); }}
        title="تعديل بيانات الطالب"
        footer={
          <>
            <NdButton
              icon="ti-check"
              className="h-11 flex-1"
              onClick={handleUpdate}
              disabled={updateStudent.isPending}
            >
              {updateStudent.isPending ? "جارٍ الحفظ..." : "حفظ التعديلات"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setEditItem(null)}>
              إلغاء
            </NdButton>
          </>
        }
      >
        {formError && (
          <div className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
            {formError}
          </div>
        )}

        <NdField label={<>الاسم الكامل <span className="text-danger">*</span></>}>
          {(id) => <NdInput id={id} value={form.name} onChange={(e) => setField("name", e.target.value)} />}
        </NdField>

        <NdField label="الحالة">
          {(id) => (
            <NdSelect
              id={id}
              value={form.status}
              onChange={(v) => setField("status", v as EditFormFields["status"])}
              options={[
                { value: "active", label: "نشط" },
                { value: "new", label: "جديد" },
                { value: "inactive", label: "غير نشط" },
              ]}
            />
          )}
        </NdField>

        <NdField label="المسار">
          {(id) => (
            <NdCombobox
              id={id}
              value={form.track}
              onChange={(v) => setField("track", v)}
              placeholder="اختر المسار"
              searchPlaceholder="ابحث عن مسار"
              options={[
                { value: "", label: "اختر المسار" },
                ...tracks.map((t) => ({ value: t._id, label: t.title })),
              ]}
            />
          )}
        </NdField>

        {trackChanged && (
          <>
            <NdAlert tone="info" icon="ti-arrows-exchange" title="نقل الطالب إلى مسار آخر">
              سيُنقل الطالب من «{getObjName(editItem!.track) || "مساره الحالي"}» إلى «{newTrackTitle}». سجلاته في المسار القديم تبقى كما هي.
            </NdAlert>
            <NdField label="درجات الطالب في المسار الجديد">
              {() => (
                <NdRadioCards
                  options={CARRY_OPTIONS}
                  value={form.carryScores ? "carry" : "reset"}
                  onChange={(v) => setField("carryScores", v === "carry")}
                />
              )}
            </NdField>
          </>
        )}

        <NdField label="جوال ولي الأمر">
          {(id) => <NdInput id={id} type="tel" ltr placeholder="05XXXXXXXX" value={form.guardianPhone} onChange={(e) => setField("guardianPhone", e.target.value)} />}
        </NdField>

        <NdField label={<>جوال الطالب <small className="font-normal text-muted-foreground">(اختياري)</small></>}>
          {(id) => <NdInput id={id} type="tel" ltr placeholder="05XXXXXXXX" value={form.phone} onChange={(e) => setField("phone", e.target.value)} />}
        </NdField>

        <NdField label="رقم الهوية" hint="هوية وطنية (تبدأ بـ ١) أو إقامة (تبدأ بـ ٢)">
          {(id) => (
            <NdInput
              id={id}
              type="text"
              inputMode="numeric"
              ltr
              maxLength={10}
              placeholder="١٠ أرقام"
              value={form.nationalId}
              // Digits only — strips pasted spaces/dashes before they hit validation.
              onChange={(e) => setField("nationalId", e.target.value.replace(/[^0-9]/g, ""))}
            />
          )}
        </NdField>

        <div className="border-t border-border pt-3">
          <p className="m-0 text-xs font-semibold text-muted-foreground">
            <i className="ti ti-lock ms-0 me-1" />
            بيانات الدخول
            {!form.email && <span className="ms-1.5 font-normal">— لا يوجد حساب بعد</span>}
          </p>
        </div>
        <NdField label="البريد الإلكتروني">
          {(id) => <NdInput id={id} type="email" placeholder="student@example.com" ltr value={form.email} onChange={(e) => setField("email", e.target.value)} />}
        </NdField>
        <NdField label={editItem?.email ? "كلمة مرور جديدة" : "كلمة المرور"}>
          {(id) => <NdInput id={id} type="password" placeholder={editItem?.email ? "اتركه فارغاً إن لم تُرد تغييرها" : "6 أحرف على الأقل"} ltr value={form.password} onChange={(e) => setField("password", e.target.value)} />}
        </NdField>

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <p className="m-0 text-[13px] font-bold text-foreground">
            <i className="ti ti-user-heart me-1" />
            ولي الأمر في النظام
          </p>
          {parentLoading ? (
            <NdLoader size={28} className="py-2" />
          ) : (
            <>
              {currentParent && selectedParentId === "" && (
                <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-[13px]">
                  <i className="ti ti-user-check text-success" />
                  <span className="min-w-0 break-words">{currentParent.name}</span>
                  <span dir="ltr" className="min-w-0 break-all text-[11px] text-muted-foreground">({currentParent.email})</span>
                </div>
              )}
              <NdCombobox
                aria-label="ولي الأمر في النظام"
                value={selectedParentId}
                onChange={(v) => setSelectedParentId(v)}
                searchPlaceholder="ابحث باسم ولي الأمر أو بريده"
                options={[
                  { value: "", label: `— ${currentParent ? "الإبقاء على الحالي" : "لا يوجد ولي أمر"} —` },
                  { value: "null", label: "بدون ولي أمر" },
                  ...parents.map((p) => ({ value: p._id, label: `${p.name} (${p.email})` })),
                ]}
              />
            </>
          )}
        </div>
      </FormSheet>

      {/* Delete Confirmation */}
      {(() => {
        const target = deleteId ? students.find((s) => s._id === deleteId) : undefined;
        const linkedParent = target?.parentName;
        return (
          <NdModal
            open={!!deleteId}
            onClose={() => setDeleteId(null)}
            maxWidth={380}
            footer={
              <div className="flex w-full flex-col gap-2">
                <NdButton
                  variant="danger"
                  icon="ti-trash"
                  className="h-auto min-h-11 w-full whitespace-normal"
                  onClick={() => handleDelete(false)}
                  disabled={deleteStudent.isPending}
                >
                  {deleteStudent.isPending ? "جارٍ الحذف..." : linkedParent ? "حذف الطالب فقط (الإبقاء على ولي الأمر)" : "حذف نهائياً"}
                </NdButton>
                {linkedParent && (
                  <NdButton
                    variant="danger"
                    icon="ti-trash"
                    className="h-auto min-h-11 w-full whitespace-normal bg-danger text-white hover:bg-danger/90"
                    onClick={() => handleDelete(true)}
                    disabled={deleteStudent.isPending}
                  >
                    حذف الطالب وولي أمره معاً
                  </NdButton>
                )}
                <NdButton variant="outline" className="h-11 w-full" onClick={() => setDeleteId(null)}>
                  إلغاء
                </NdButton>
              </div>
            }
          >
            <div className="text-center">
              <i className="ti ti-alert-triangle block text-[40px] text-danger" />
              <h3 className="mt-3 mb-1.5 text-base font-bold">حذف الطالب</h3>
              <p className="m-0 text-[13px] text-muted-foreground">
                سيتم حذف الطالب نهائياً. هذا الإجراء لا يمكن التراجع عنه.
              </p>
              {linkedParent && (
                <p className="mt-2.5 mb-0 rounded-xl border border-warning/40 bg-warning-soft px-2.5 py-2 text-xs text-warning">
                  لهذا الطالب ولي أمر مرتبط ({linkedParent}). اختر هل تريد حذف حساب ولي الأمر معه أم الإبقاء عليه.
                </p>
              )}
            </div>
          </NdModal>
        );
      })()}
    </>
  );
}
