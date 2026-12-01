import { useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { NdSelect, NdField, NdInput, NdButton, NdModal } from "@/redesign/components";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { useTeachers, useCreateTeacher, useUpdateTeacher, useDeleteTeacher, type Teacher } from "../../api/teachers";
import { useTracks } from "../../api/tracks";
import { toAr } from "../../../lib/format";
import { usePortal } from "../../context/PortalContext";
import { teacherIdsInScope, matchesGenderScope } from "../../lib/genderScope";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";

type ModalState = null | { mode: "add" } | { mode: "edit"; item: Teacher };

type FormFields = {
  name: string;
  specialty: string;
  phone: string;
  rating: string;
  status: "active" | "inactive";
  email: string;
  password: string;
  newPassword: string;
};
const EMPTY_FORM: FormFields = { name: "", specialty: "", phone: "", rating: "", status: "active", email: "", password: "", newPassword: "" };

type CreatedCredentials = { email: string; password: string };

const OVERLAY: React.CSSProperties = {
  position: "fixed", inset: 0, zIndex: 1000,
  background: "rgba(0,0,0,0.45)",
  display: "flex", alignItems: "center", justifyContent: "center",
  padding: 16,
};
const DIALOG: React.CSSProperties = {
  background: "white", borderRadius: 12, padding: 24, width: "100%", maxWidth: 440,
  boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
};

export function AdminTeachers() {
  const { genderScope, readOnly } = usePortal();
  const { data: allTeachers = [], isLoading, error } = useTeachers();
  const { data: tracks = [] } = useTracks();
  const scopedTeacherIds = teacherIdsInScope(tracks, genderScope);
  const teachers = genderScope === "all"
    ? allTeachers
    : allTeachers.filter((t) => scopedTeacherIds.has(t._id));
  const createTeacher = useCreateTeacher();
  const updateTeacher = useUpdateTeacher();
  const deleteTeacher = useDeleteTeacher();

  const [modal, setModal] = useState<ModalState>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<FormFields>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);

  function openAdd() {
    setForm(EMPTY_FORM);
    setFormError("");
    setModal({ mode: "add" });
  }

  function openEdit(item: Teacher) {
    setForm({
      name:        item.name,
      specialty:   item.specialty ?? "",
      phone:       item.phone ?? "",
      rating:      item.rating ?? "",
      status:      item.status,
      email:       item.email ?? "",
      password:    "",
      newPassword: "",
    });
    setFormError("");
    setModal({ mode: "edit", item });
  }

  function setField<K extends keyof FormFields>(key: K, value: FormFields[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit() {
    if (!form.name.trim()) { setFormError("اسم المعلم مطلوب"); return; }
    if (modal?.mode === "add" && form.email && !form.password) {
      setFormError("يرجى إدخال كلمة المرور مع البريد الإلكتروني");
      return;
    }
    setFormError("");
    const body: Record<string, unknown> = {
      name:      form.name.trim(),
      specialty: form.specialty.trim() || undefined,
      phone:     form.phone.trim() || undefined,
      rating:    form.rating.trim() || undefined,
      status:    form.status,
    };
    if (modal?.mode === "add") {
      if (form.email.trim()) body.email    = form.email.trim();
      if (form.password)     body.password = form.password;
    } else if (modal?.mode === "edit") {
      if (form.email.trim())      body.email       = form.email.trim();
      if (form.newPassword.trim()) body.newPassword = form.newPassword.trim();
    }
    try {
      if (modal?.mode === "add") {
        const res = await createTeacher.mutateAsync(body);
        setModal(null);
        if (res.credentials) setCredentials(res.credentials);
      } else if (modal?.mode === "edit") {
        await updateTeacher.mutateAsync({ id: modal.item._id, ...body });
        setModal(null);
      }
    } catch (e) {
      setFormError((e as Error).message);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteTeacher.mutateAsync(deleteId);
      setDeleteId(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  useTopbar(
    "ti-chalkboard",
    "المعلمون",
    !readOnly && (
      <button className="topbar-btn btn-primary" onClick={openAdd}>
        <i className="ti ti-plus" /> إضافة معلم
      </button>
    ),
  );

  const isPending = createTeacher.isPending || updateTeacher.isPending;

  // Teachers carry no masjid of their own — join through the tracks they teach.
  const tracksByTeacher = new Map<string, { trackId: string; masjidId: string }[]>();
  const masjidOptions = new Map<string, string>();
  const trackOptions = new Map<string, string>();
  for (const tr of tracks) {
    const masjidId = typeof tr.masjid === "string" ? tr.masjid : tr.masjid._id;
    const inScope = matchesGenderScope(tr.masjid, genderScope);
    if (inScope && typeof tr.masjid !== "string") masjidOptions.set(tr.masjid._id, tr.masjid.name);
    for (const teacher of tr.teachers) {
      const id = typeof teacher === "string" ? teacher : teacher._id;
      const list = tracksByTeacher.get(id) ?? [];
      list.push({ trackId: tr._id, masjidId });
      tracksByTeacher.set(id, list);
      if (inScope) trackOptions.set(tr._id, tr.title);
    }
  }
  const byLabel = (a: [string, string], b: [string, string]) => a[1].localeCompare(b[1], "ar");
  const specialties = [...new Set(teachers.map((x) => x.specialty?.trim()).filter(Boolean) as string[])]
    .sort((a, b) => a.localeCompare(b, "ar"));
  const ratingNum = (r: string | undefined) => {
    const n = parseFloat(String(r ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
    return Number.isFinite(n) ? n : null;
  };

  const t = useTableControls(teachers, {
    search: (x) => [x.name, x.specialty, x.phone, x.email],
    sorters: {
      name: (x) => x.name,
      specialty: (x) => x.specialty,
      phone: (x) => x.phone,
      tracks: (x) => x.tracksCount ?? 0,
      students: (x) => x.studentCount ?? 0,
      rating: (x) => ratingNum(x.rating),
      status: (x) => (x.status === "active" ? 0 : 1),
    },
    filters: {
      masjid: (x, v) => (tracksByTeacher.get(x._id) ?? []).some((l) => l.masjidId === v),
      track: (x, v) => (tracksByTeacher.get(x._id) ?? []).some((l) => l.trackId === v),
      specialty: (x, v) => (x.specialty ?? "").trim() === v,
      status: (x, v) => x.status === v,
    },
  });

  return (
    <>
      <Card>
        <TableToolbar
          t={t}
          placeholder="البحث بالاسم أو التخصص أو الجوال أو البريد..."
          noun="معلم"
          sortOptions={[
            { key: "name", label: "الاسم" },
            { key: "tracks", label: "المسارات" },
            { key: "students", label: "الطلاب" },
            { key: "rating", label: "التقييم" },
            { key: "status", label: "الحالة" },
          ]}
        >
          <TableFilter t={t} k="masjid" label="كل المساجد" options={[...masjidOptions].sort(byLabel).map(([value, label]) => ({ value, label }))} />
          <TableFilter t={t} k="track" label="كل المسارات" options={[...trackOptions].sort(byLabel).map(([value, label]) => ({ value, label }))} />
          {specialties.length > 0 && (
            <TableFilter t={t} k="specialty" label="كل التخصصات" options={specialties.map((v) => ({ value: v, label: v }))} />
          )}
          <TableFilter t={t} k="status" label="كل الحالات" options={[{ value: "active", label: "نشط" }, { value: "inactive", label: "غير نشط" }]} />
        </TableToolbar>

        {isLoading && <SkeletonTable cols={8} rows={5} />}
        {error && (
          <div style={{ color: "#ef4444", padding: 12, fontSize: 13 }}>تعذّر تحميل بيانات المعلمين</div>
        )}
        {!isLoading && !error && (
          <>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <SortTh t={t} k="name">الاسم</SortTh>
                  <SortTh t={t} k="specialty">التخصص</SortTh>
                  <SortTh t={t} k="phone">الجوال</SortTh>
                  <SortTh t={t} k="tracks">المسارات</SortTh>
                  <SortTh t={t} k="students">الطلاب</SortTh>
                  <SortTh t={t} k="rating">التقييم</SortTh>
                  <SortTh t={t} k="status">الحالة</SortTh>
                  <th />
                </tr>
              </thead>
              <tbody>
                {t.pageRows.map((tc) => (
                  <tr key={tc._id}>
                    <td style={{ fontWeight: 600 }}>{tc.name}</td>
                    <td><Badge tone="blue">{tc.specialty || "—"}</Badge></td>
                    <td style={{ fontSize: 12, direction: "ltr" }}>{tc.phone || "—"}</td>
                    <td>{toAr(tc.tracksCount ?? 0)}</td>
                    <td>{toAr(tc.studentCount ?? 0)}</td>
                    <td>{tc.rating || "—"}</td>
                    <td>
                      <Badge tone={tc.status === "active" ? "green" : "gray"}>
                        {tc.status === "active" ? "نشط" : "غير نشط"}
                      </Badge>
                    </td>
                    <td>
                      {!readOnly && (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="topbar-btn btn-ghost"
                            style={{ padding: "3px 9px", fontSize: 12 }}
                            onClick={() => openEdit(tc)}
                            title="تعديل"
                          >
                            <i className="ti ti-pencil" />
                          </button>
                          <button
                            className="topbar-btn btn-ghost"
                            style={{ padding: "3px 9px", fontSize: 12, color: "#ef4444", borderColor: "rgba(239,68,68,0.3)" }}
                            onClick={() => setDeleteId(tc._id)}
                            title="حذف"
                          >
                            <i className="ti ti-trash" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {teachers.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                      لا يوجد معلمون مسجلون
                    </td>
                  </tr>
                )}
                {teachers.length > 0 && t.total === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                      لا توجد نتائج مطابقة لبحثك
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

      {/* Add / Edit Sheet */}
      <Sheet open={!!modal} onOpenChange={(o) => { if (!o) setModal(null); }}>
        <SheetContent
          side="left"
          dir="rtl"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-md [&>button:first-child]:right-auto [&>button:first-child]:left-3 [&>button:first-child]:top-3 [&>button:first-child]:grid [&>button:first-child]:size-11 [&>button:first-child]:place-items-center"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pe-16 text-start sm:text-start">
            <SheetTitle className="text-lg font-extrabold">
              {modal?.mode === "add" ? "إضافة معلم جديد" : "تعديل بيانات المعلم"}
            </SheetTitle>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
            {formError && (
              <div className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
                {formError}
              </div>
            )}

            <NdField label={<>الاسم الكامل <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} placeholder="اسم المعلم" value={form.name} onChange={(e) => setField("name", e.target.value)} />}
            </NdField>
            <NdField label="التخصص">
              {(id) => <NdInput id={id} placeholder="تجويد، حفظ، قراءات" value={form.specialty} onChange={(e) => setField("specialty", e.target.value)} />}
            </NdField>
            <NdField label="رقم الجوال">
              {(id) => <NdInput id={id} type="tel" placeholder="05XXXXXXXX" ltr value={form.phone} onChange={(e) => setField("phone", e.target.value)} />}
            </NdField>
            <NdField label="التقييم">
              {(id) => <NdInput id={id} placeholder="مثال: 4.5/5" ltr value={form.rating} onChange={(e) => setField("rating", e.target.value)} />}
            </NdField>
            <NdField label="الحالة">
              {(id) => (
                <NdSelect
                  id={id}
                  value={form.status}
                  onChange={(v) => setField("status", v as "active" | "inactive")}
                  options={[
                    { value: "active", label: "نشط" },
                    { value: "inactive", label: "غير نشط" },
                  ]}
                />
              )}
            </NdField>

            {modal?.mode === "add" && (
              <>
                <p className="m-0 border-t border-border pt-3 text-xs font-semibold text-muted-foreground">
                  <i className="ti ti-lock me-1" />
                  بيانات الدخول (اختياري — لمنح المعلم حساباً في النظام)
                </p>
                <NdField label="البريد الإلكتروني">
                  {(id) => <NdInput id={id} type="email" placeholder="teacher@example.com" ltr value={form.email} onChange={(e) => setField("email", e.target.value)} />}
                </NdField>
                <NdField label="كلمة المرور">
                  {(id) => <NdInput id={id} type="password" placeholder="6 أحرف على الأقل" ltr value={form.password} onChange={(e) => setField("password", e.target.value)} />}
                </NdField>
              </>
            )}

            {modal?.mode === "edit" && (
              <>
                <p className="m-0 border-t border-border pt-3 text-xs font-semibold text-muted-foreground">
                  <i className="ti ti-lock me-1" />
                  بيانات الدخول
                  {!form.email && <span className="ms-1.5 font-normal">— لا يوجد حساب بعد</span>}
                </p>
                <NdField label="البريد الإلكتروني">
                  {(id) => <NdInput id={id} type="email" placeholder="teacher@example.com" ltr value={form.email} onChange={(e) => setField("email", e.target.value)} />}
                </NdField>
                <NdField label="كلمة مرور جديدة">
                  {(id) => <NdInput id={id} type="password" placeholder="اتركه فارغاً إن لم تُرد تغييرها" ltr value={form.newPassword} onChange={(e) => setField("newPassword", e.target.value)} />}
                </NdField>
              </>
            )}
          </div>

          <div className="flex gap-2.5 border-t border-border bg-surface-2 px-5 py-4">
            <NdButton
              icon="ti-check"
              className="h-11 flex-1"
              onClick={handleSubmit}
              disabled={isPending}
            >
              {isPending ? "جارٍ الحفظ..." : "حفظ"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setModal(null)}>
              إلغاء
            </NdButton>
          </div>
        </SheetContent>
      </Sheet>

      {/* Credentials Success Modal */}
      {credentials && (
        <div style={OVERLAY} onClick={() => setCredentials(null)}>
          <div style={{ ...DIALOG, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <i className="ti ti-circle-check" style={{ fontSize: 44, color: "#22c55e", display: "block" }} />
              <h3 style={{ margin: "12px 0 4px", fontSize: 16 }}>تم إنشاء حساب المعلم</h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text2)" }}>
                احتفظ ببيانات الدخول وأرسلها للمعلم
              </p>
            </div>
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: 16, marginBottom: 20 }}>
              <div style={{ marginBottom: 10 }}>
                <p style={{ margin: "0 0 4px", fontSize: 11, color: "var(--text2)", fontWeight: 600 }}>البريد الإلكتروني</p>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, direction: "ltr", textAlign: "left" }}>{credentials.email}</p>
              </div>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: 11, color: "var(--text2)", fontWeight: 600 }}>كلمة المرور</p>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, direction: "ltr", textAlign: "left" }}>{credentials.password}</p>
              </div>
            </div>
            <button
              className="topbar-btn btn-primary"
              style={{ width: "100%", justifyContent: "center", padding: 10 }}
              onClick={() => setCredentials(null)}
            >
              <i className="ti ti-check" /> حسناً
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <NdModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        maxWidth={360}
        footer={
          <div className="flex w-full gap-2.5">
            <NdButton
              variant="danger"
              icon="ti-trash"
              className="h-11 flex-1"
              onClick={handleDelete}
              disabled={deleteTeacher.isPending}
            >
              {deleteTeacher.isPending ? "جارٍ الحذف..." : "حذف نهائياً"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setDeleteId(null)}>
              إلغاء
            </NdButton>
          </div>
        }
      >
        <div className="text-center">
          <i className="ti ti-alert-triangle block text-[40px] text-danger" />
          <h3 className="mt-3 mb-1.5 text-base font-bold">حذف المعلم</h3>
          <p className="m-0 text-[13px] text-muted-foreground">
            سيتم حذف المعلم نهائياً. هذا الإجراء لا يمكن التراجع عنه.
          </p>
        </div>
      </NdModal>
    </>
  );
}
