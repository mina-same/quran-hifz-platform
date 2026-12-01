import { useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { NdSelect, NdField, NdInput, NdButton, NdModal } from "@/redesign/components";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { Modal } from "../../components/common/Modal";
import {
  useAdminSupervisors, useCreateSupervisor, useDeleteSupervisor,
  type SupervisorUser,
} from "../../api/admin-supervisors";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";

type AddForm = { name: string; email: string; password: string; gender: "male" | "female" };
const EMPTY_ADD: AddForm = { name: "", email: "", password: "", gender: "male" };
type CreatedCredentials = { email: string; password: string };

const GENDER_LABEL: Record<"male" | "female", string> = { male: "بنين", female: "بنات" };

export function AdminSupervisors() {
  const { data: supervisors = [], isLoading, error } = useAdminSupervisors();
  const createSupervisor = useCreateSupervisor();
  const deleteSupervisor = useDeleteSupervisor();

  const [showAdd, setShowAdd]         = useState(false);
  const [addForm, setAddForm]         = useState<AddForm>(EMPTY_ADD);
  const [addError, setAddError]       = useState("");
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);
  const [deleteItem, setDeleteItem]   = useState<SupervisorUser | null>(null);

  function setAddField<K extends keyof AddForm>(key: K, value: AddForm[K]) {
    setAddForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate() {
    if (!addForm.name.trim())  { setAddError("الاسم مطلوب"); return; }
    if (!addForm.email.trim()) { setAddError("البريد الإلكتروني مطلوب"); return; }
    if (!addForm.password)     { setAddError("كلمة المرور مطلوبة"); return; }
    setAddError("");
    try {
      const res = await createSupervisor.mutateAsync({
        name:     addForm.name.trim(),
        email:    addForm.email.trim(),
        password: addForm.password,
        gender:   addForm.gender,
      });
      setShowAdd(false);
      setAddForm(EMPTY_ADD);
      setCredentials(res.credentials);
    } catch (e) {
      setAddError((e as Error).message);
    }
  }

  async function handleDelete() {
    if (!deleteItem) return;
    try {
      await deleteSupervisor.mutateAsync(deleteItem._id);
      setDeleteItem(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const t = useTableControls(supervisors, {
    search: (s) => [s.name, s.email, GENDER_LABEL[s.gender]],
    sorters: {
      name: (s) => s.name,
      email: (s) => s.email,
      gender: (s) => GENDER_LABEL[s.gender],
      status: (s) => (s.isActive ? 0 : 1),
    },
    filters: {
      gender: (s, v) => s.gender === v,
      status: (s, v) => (v === "active" ? s.isActive : !s.isActive),
    },
  });

  useTopbar(
    "ti-eye-check",
    "المشرفون",
    <button className="topbar-btn btn-primary" onClick={() => { setAddForm(EMPTY_ADD); setAddError(""); setShowAdd(true); }}>
      <i className="ti ti-plus" /> إضافة مشرف
    </button>,
  );

  return (
    <>
      <Card>
        <TableToolbar
          t={t}
          placeholder="البحث بالاسم أو البريد الإلكتروني..."
          noun="مشرف"
          sortOptions={[
            { key: "name", label: "الاسم" },
            { key: "gender", label: "النطاق" },
            { key: "status", label: "الحالة" },
          ]}
        >
          <TableFilter t={t} k="gender" label="كل النطاقات" options={[{ value: "male", label: "بنين" }, { value: "female", label: "بنات" }]} />
          <TableFilter t={t} k="status" label="كل الحالات" options={[{ value: "active", label: "نشط" }, { value: "inactive", label: "غير نشط" }]} />
        </TableToolbar>

        {isLoading && <SkeletonTable cols={4} rows={5} />}
        {error && (
          <div style={{ color: "#ef4444", padding: 12, fontSize: 13 }}>تعذّر تحميل بيانات المشرفين</div>
        )}
        {!isLoading && !error && (
          <>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <SortTh t={t} k="name">الاسم</SortTh>
                  <SortTh t={t} k="email">البريد الإلكتروني</SortTh>
                  <SortTh t={t} k="gender">النطاق</SortTh>
                  <SortTh t={t} k="status">الحالة</SortTh>
                  <th />
                </tr>
              </thead>
              <tbody>
                {t.pageRows.map((s) => (
                  <tr key={s._id}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td style={{ fontSize: 12, direction: "ltr" }}>{s.email}</td>
                    <td><Badge tone={s.gender === "male" ? "blue" : "gold"}>{GENDER_LABEL[s.gender]}</Badge></td>
                    <td>
                      <Badge tone={s.isActive ? "green" : "gray"}>{s.isActive ? "نشط" : "غير نشط"}</Badge>
                    </td>
                    <td>
                      <button
                        className="topbar-btn btn-ghost"
                        style={{ padding: "3px 9px", fontSize: 12, color: "#ef4444", borderColor: "rgba(239,68,68,0.3)" }}
                        onClick={() => setDeleteItem(s)}
                        title="حذف"
                      >
                        <i className="ti ti-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
                {supervisors.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                      لا يوجد مشرفون مسجلون بعد
                    </td>
                  </tr>
                )}
                {supervisors.length > 0 && t.total === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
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

      {/* Add Supervisor Sheet */}
      <Sheet open={showAdd} onOpenChange={(o) => { if (!o) setShowAdd(false); }}>
        <SheetContent
          side="left"
          dir="rtl"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-md [&>button:first-child]:right-auto [&>button:first-child]:left-3 [&>button:first-child]:top-3 [&>button:first-child]:grid [&>button:first-child]:size-11 [&>button:first-child]:place-items-center"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pe-16 text-start sm:text-start">
            <SheetTitle className="text-lg font-extrabold">إضافة مشرف جديد</SheetTitle>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
            {addError && (
              <div className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
                {addError}
              </div>
            )}

            <NdField label={<>الاسم الكامل <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} placeholder="اسم المشرف" value={addForm.name} onChange={(e) => setAddField("name", e.target.value)} />}
            </NdField>
            <NdField label={<>البريد الإلكتروني <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} type="email" placeholder="supervisor@example.com" ltr value={addForm.email} onChange={(e) => setAddField("email", e.target.value)} />}
            </NdField>
            <NdField label={<>كلمة المرور <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} type="password" placeholder="6 أحرف على الأقل" ltr value={addForm.password} onChange={(e) => setAddField("password", e.target.value)} />}
            </NdField>
            <NdField
              label={<>النطاق <span className="text-danger">*</span></>}
              hint="هذا النطاق ثابت ولا يمكن تغييره بعد إنشاء الحساب"
            >
              {(id) => (
                <NdSelect
                  id={id}
                  value={addForm.gender}
                  onChange={(v) => setAddField("gender", v as AddForm["gender"])}
                  options={[
                    { value: "male", label: "بنين" },
                    { value: "female", label: "بنات" },
                  ]}
                />
              )}
            </NdField>
          </div>

          <div className="flex gap-2.5 border-t border-border bg-surface-2 px-5 py-4">
            <NdButton
              icon="ti-check"
              className="h-11 flex-1"
              onClick={handleCreate}
              disabled={createSupervisor.isPending}
            >
              {createSupervisor.isPending ? "جارٍ الإنشاء..." : "إنشاء الحساب"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setShowAdd(false)}>
              إلغاء
            </NdButton>
          </div>
        </SheetContent>
      </Sheet>

      {/* Credentials Success Modal */}
      <Modal open={!!credentials} onClose={() => setCredentials(null)} maxWidth={400}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <i className="ti ti-circle-check" style={{ fontSize: 44, color: "#22c55e", display: "block" }} />
          <h3 style={{ margin: "12px 0 4px", fontSize: 16 }}>تم إنشاء حساب المشرف</h3>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text2)" }}>احتفظ ببيانات الدخول وأرسلها للمشرف</p>
        </div>
        {credentials && (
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
        )}
        <button
          className="topbar-btn btn-primary"
          style={{ width: "100%", justifyContent: "center", padding: 10 }}
          onClick={() => setCredentials(null)}
        >
          <i className="ti ti-check" /> حسناً
        </button>
      </Modal>

      {/* Delete Confirmation */}
      <NdModal
        open={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        maxWidth={360}
        footer={
          <div className="flex w-full gap-2.5">
            <NdButton
              variant="danger"
              icon="ti-trash"
              className="h-11 flex-1"
              onClick={handleDelete}
              disabled={deleteSupervisor.isPending}
            >
              {deleteSupervisor.isPending ? "جارٍ الحذف..." : "حذف نهائياً"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setDeleteItem(null)}>
              إلغاء
            </NdButton>
          </div>
        }
      >
        <div className="text-center">
          <i className="ti ti-alert-triangle block text-[40px] text-danger" />
          <h3 className="mt-3 mb-1.5 text-base font-bold">حذف المشرف</h3>
          <p className="m-0 text-[13px] text-muted-foreground">
            سيتم حذف حساب المشرف "{deleteItem?.name}" نهائياً. هذا الإجراء لا يمكن التراجع عنه.
          </p>
        </div>
      </NdModal>
    </>
  );
}
