import { useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { Modal } from "../../components/common/Modal";
import { NdField, NdInput, NdButton } from "@/redesign/components";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  useAdminParents, useCreateParent, useUpdateParent, useLinkChild, useUnlinkChild,
  type ParentUser,
} from "../../api/admin-parents";
import { useStudents } from "../../api/students";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";

/** A student's halqa title (the track may come back as just an id). */
function trackTitleOf(s: { track?: string | { title: string } }): string {
  return typeof s.track === "object" && s.track ? s.track.title : "";
}

type AddForm = { name: string; email: string; password: string };
const EMPTY_ADD: AddForm = { name: "", email: "", password: "" };

type EditForm = { name: string; email: string; newPassword: string };
type CreatedCredentials = { email: string; password: string };

function ChildChip({ name, onRemove }: { name: string; onRemove?: () => void }) {
  return (
    <span className="child-chip">
      {name}
      {onRemove && (
        <button
          type="button"
          className="child-chip-remove"
          title="إلغاء الربط"
          aria-label={`إلغاء ربط ${name}`}
          onClick={onRemove}
        >
          <i className="ti ti-x" />
        </button>
      )}
    </span>
  );
}

export function AdminParents() {
  const { readOnly } = usePortal();
  const { data: parents = [], isLoading, error } = useAdminParents();
  const { data: students = [] } = useStudents();
  const createParent = useCreateParent();
  const updateParent = useUpdateParent();
  const linkChild    = useLinkChild();
  const unlinkChild  = useUnlinkChild();

  const [showAdd, setShowAdd]         = useState(false);
  const [addForm, setAddForm]         = useState<AddForm>(EMPTY_ADD);
  const [addError, setAddError]       = useState("");
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);

  const [editItem, setEditItem]   = useState<ParentUser | null>(null);
  const [editForm, setEditForm]   = useState<EditForm>({ name: "", email: "", newPassword: "" });
  const [editError, setEditError] = useState("");

  const [linkParent, setLinkParent]           = useState<ParentUser | null>(null);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [linkQuery, setLinkQuery] = useState("");


  function setAddField<K extends keyof AddForm>(key: K, value: string) {
    setAddForm((prev) => ({ ...prev, [key]: value }));
  }
  function setEditField<K extends keyof EditForm>(key: K, value: string) {
    setEditForm((prev) => ({ ...prev, [key]: value }));
  }

  function openEdit(p: ParentUser) {
    setEditForm({ name: p.name, email: p.email, newPassword: "" });
    setEditError("");
    setEditItem(p);
  }

  async function handleCreate() {
    if (!addForm.name.trim())  { setAddError("الاسم مطلوب"); return; }
    if (!addForm.email.trim()) { setAddError("البريد الإلكتروني مطلوب"); return; }
    if (!addForm.password)     { setAddError("كلمة المرور مطلوبة"); return; }
    setAddError("");
    try {
      const res = await createParent.mutateAsync({
        name:     addForm.name.trim(),
        email:    addForm.email.trim(),
        password: addForm.password,
      });
      setShowAdd(false);
      setAddForm(EMPTY_ADD);
      setCredentials(res.credentials);
    } catch (e) {
      setAddError((e as Error).message);
    }
  }

  async function handleUpdate() {
    if (!editForm.name.trim()) { setEditError("الاسم مطلوب"); return; }
    setEditError("");
    try {
      await updateParent.mutateAsync({
        parentId:    editItem!._id,
        name:        editForm.name.trim(),
        email:       editForm.email.trim() || undefined,
        newPassword: editForm.newPassword.trim() || undefined,
      });
      setEditItem(null);
    } catch (e) {
      setEditError((e as Error).message);
    }
  }

  async function handleLink() {
    if (!linkParent || !selectedStudent) return;
    try {
      await linkChild.mutateAsync({ parentId: linkParent._id, studentId: selectedStudent });
      setSelectedStudent("");
    } catch { /* already linked */ }
  }

  async function handleUnlink(parentId: string, studentId: string) {
    try {
      await unlinkChild.mutateAsync({ parentId, studentId });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const linkedStudentIds   = new Set(linkParent?.children.map((c) => c._id) ?? []);
  const availableStudents  = students.filter((s) => !linkedStudentIds.has(s._id));

  const t = useTableControls(parents, {
    search: (p) => [p.name, p.email, ...p.children.map((c) => c.name)],
    sorters: {
      name: (p) => p.name,
      email: (p) => p.email,
      children: (p) => p.children.length,
      status: (p) => (p.isActive ? 0 : 1),
    },
    filters: {
      status: (p, v) => (v === "active" ? p.isActive : !p.isActive),
      children: (p, v) => (v === "linked" ? p.children.length > 0 : p.children.length === 0),
    },
  });

  useTopbar(
    "ti-user-heart",
    "أولياء الأمور",
    !readOnly && (
      <button className="topbar-btn btn-primary" onClick={() => { setAddForm(EMPTY_ADD); setAddError(""); setShowAdd(true); }}>
        <i className="ti ti-plus" /> إضافة ولي أمر
      </button>
    ),
  );

  return (
    <>
      <Card>
        <TableToolbar
          t={t}
          placeholder="البحث بالاسم أو البريد الإلكتروني أو اسم الابن..."
          noun="ولي أمر"
          sortOptions={[
            { key: "name", label: "الاسم" },
            { key: "children", label: "عدد الأبناء" },
            { key: "status", label: "الحالة" },
          ]}
        >
          <TableFilter t={t} k="status" label="كل الحالات" options={[{ value: "active", label: "نشط" }, { value: "inactive", label: "غير نشط" }]} />
          <TableFilter t={t} k="children" label="الأبناء: الكل" options={[{ value: "linked", label: "لديه أبناء مرتبطون" }, { value: "none", label: "بدون أبناء" }]} />
        </TableToolbar>

        {isLoading && <SkeletonTable cols={5} rows={5} />}
        {error && (
          <div style={{ color: "#ef4444", padding: 12, fontSize: 13 }}>تعذّر تحميل بيانات أولياء الأمور</div>
        )}
        {!isLoading && !error && (
          <>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <SortTh t={t} k="name">الاسم</SortTh>
                    <SortTh t={t} k="email">البريد الإلكتروني</SortTh>
                    <SortTh t={t} k="children">الأبناء المرتبطون</SortTh>
                    <SortTh t={t} k="status">الحالة</SortTh>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {t.pageRows.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="att-avatar">{p.name.trim().charAt(0)}</div>
                          <span style={{ fontWeight: 600 }}>{p.name}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 12, direction: "ltr" }}>{p.email}</td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {p.children.length === 0 && (
                            <span style={{ fontSize: 12, color: "var(--text3)" }}>لا يوجد أبناء</span>
                          )}
                          {p.children.map((c) => (
                            <ChildChip key={c._id} name={c.name} onRemove={readOnly ? undefined : () => handleUnlink(p._id, c._id)} />
                          ))}
                        </div>
                      </td>
                      <td>
                        <Badge tone={p.isActive ? "green" : "gray"}>
                          {p.isActive ? "نشط" : "غير نشط"}
                        </Badge>
                      </td>
                      <td>
                        {!readOnly && (
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              className="topbar-btn btn-ghost"
                              style={{ padding: "3px 9px", fontSize: 12 }}
                              onClick={() => openEdit(p)}
                              title="تعديل"
                              aria-label="تعديل"
                            >
                              <i className="ti ti-pencil" />
                            </button>
                            <button
                              className="topbar-btn btn-ghost"
                              style={{ padding: "3px 9px", fontSize: 12 }}
                              onClick={() => { setLinkParent(p); setSelectedStudent(""); setLinkQuery(""); }}
                              title="ربط ابن"
                            >
                              <i className="ti ti-user-plus" /> ربط
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {parents.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
                        لا يوجد أولياء أمور مسجلون بعد
                      </td>
                    </tr>
                  )}
                  {parents.length > 0 && t.total === 0 && (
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

      {/* Add Parent Sheet */}
      <Sheet open={showAdd} onOpenChange={(o) => { if (!o) setShowAdd(false); }}>
        <SheetContent
          side="left"
          dir="rtl"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-md [&>button:first-child]:right-auto [&>button:first-child]:left-3 [&>button:first-child]:top-3 [&>button:first-child]:grid [&>button:first-child]:size-11 [&>button:first-child]:place-items-center"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pe-16 text-start sm:text-start">
            <SheetTitle className="text-lg font-extrabold">إضافة ولي أمر جديد</SheetTitle>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
            {addError && (
              <div className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
                {addError}
              </div>
            )}
            <NdField label={<>الاسم الكامل <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} placeholder="اسم ولي الأمر" value={addForm.name} onChange={(e) => setAddField("name", e.target.value)} />}
            </NdField>
            <NdField label={<>البريد الإلكتروني <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} type="email" placeholder="parent@example.com" ltr value={addForm.email} onChange={(e) => setAddField("email", e.target.value)} />}
            </NdField>
            <NdField label={<>كلمة المرور <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} type="password" placeholder="6 أحرف على الأقل" ltr value={addForm.password} onChange={(e) => setAddField("password", e.target.value)} />}
            </NdField>
          </div>

          <div className="flex gap-2.5 border-t border-border bg-surface-2 px-5 py-4">
            <NdButton
              icon="ti-check"
              className="h-11 flex-1"
              onClick={handleCreate}
              disabled={createParent.isPending}
            >
              {createParent.isPending ? "جارٍ الإنشاء..." : "إنشاء الحساب"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setShowAdd(false)}>
              إلغاء
            </NdButton>
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Parent Sheet */}
      <Sheet open={!!editItem} onOpenChange={(o) => { if (!o) setEditItem(null); }}>
        <SheetContent
          side="left"
          dir="rtl"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-md [&>button:first-child]:right-auto [&>button:first-child]:left-3 [&>button:first-child]:top-3 [&>button:first-child]:grid [&>button:first-child]:size-11 [&>button:first-child]:place-items-center"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pe-16 text-start sm:text-start">
            <SheetTitle className="text-lg font-extrabold">تعديل بيانات ولي الأمر</SheetTitle>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
            {editError && (
              <div className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
                {editError}
              </div>
            )}
            <NdField label={<>الاسم الكامل <span className="text-danger">*</span></>}>
              {(id) => <NdInput id={id} value={editForm.name} onChange={(e) => setEditField("name", e.target.value)} />}
            </NdField>
            <NdField label="البريد الإلكتروني">
              {(id) => <NdInput id={id} type="email" ltr value={editForm.email} onChange={(e) => setEditField("email", e.target.value)} />}
            </NdField>
            <NdField label="كلمة مرور جديدة">
              {(id) => <NdInput id={id} type="password" placeholder="اتركه فارغاً إن لم تُرد تغييرها" ltr value={editForm.newPassword} onChange={(e) => setEditField("newPassword", e.target.value)} />}
            </NdField>
          </div>

          <div className="flex gap-2.5 border-t border-border bg-surface-2 px-5 py-4">
            <NdButton
              icon="ti-check"
              className="h-11 flex-1"
              onClick={handleUpdate}
              disabled={updateParent.isPending}
            >
              {updateParent.isPending ? "جارٍ الحفظ..." : "حفظ التعديلات"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setEditItem(null)}>
              إلغاء
            </NdButton>
          </div>
        </SheetContent>
      </Sheet>

      {/* Credentials Success Modal */}
      <Modal open={!!credentials} onClose={() => setCredentials(null)} maxWidth={400}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <i className="ti ti-circle-check" style={{ fontSize: 44, color: "#22c55e", display: "block" }} />
          <h3 style={{ margin: "12px 0 4px", fontSize: 16 }}>تم إنشاء حساب ولي الأمر</h3>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text2)" }}>احتفظ ببيانات الدخول وأرسلها لولي الأمر</p>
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

      {/* Link Child Sheet */}
      <Sheet open={!!linkParent} onOpenChange={(o) => { if (!o) setLinkParent(null); }}>
        <SheetContent
          side="left"
          dir="rtl"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-md [&>button:first-child]:right-auto [&>button:first-child]:left-3 [&>button:first-child]:top-3 [&>button:first-child]:grid [&>button:first-child]:size-11 [&>button:first-child]:place-items-center"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pe-16 text-start sm:text-start">
            <SheetTitle className="text-lg font-extrabold">
              {linkParent ? `ربط طالب بـ ${linkParent.name}` : ""}
            </SheetTitle>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
            {linkParent && linkParent.children.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>الأبناء الحاليون:</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {linkParent.children.map((c) => (
                    <ChildChip key={c._id} name={c.name} onRemove={() => handleUnlink(linkParent._id, c._id)} />
                  ))}
                </div>
              </div>
            )}
            <NdField label="اختر الطالب">
              {(id) => (
                <NdInput
                  id={id}
                  autoFocus
                  placeholder="ابحث باسم الطالب أو الحلقة…"
                  value={linkQuery}
                  onChange={(e) => setLinkQuery(e.target.value)}
                  aria-label="بحث عن طالب"
                />
              )}
            </NdField>
            <div className="link-pick" role="listbox" aria-label="الطلاب">
              {(() => {
                const q = linkQuery.trim();
                const matches = availableStudents.filter((s) =>
                  !q || s.name.includes(q) || trackTitleOf(s).includes(q));
                if (!matches.length) return <p className="link-pick-empty">لا يوجد طالب بهذا الاسم</p>;
                return matches.slice(0, 50).map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    role="option"
                    aria-selected={selectedStudent === s._id}
                    className={`link-pick-row ${selectedStudent === s._id ? "on" : ""}`}
                    onClick={() => setSelectedStudent(s._id)}
                  >
                    <b>{s.name}</b>
                    {trackTitleOf(s) && <span>{trackTitleOf(s)}</span>}
                  </button>
                ));
              })()}
            </div>
          </div>

          <div className="flex gap-2.5 border-t border-border bg-surface-2 px-5 py-4">
            <NdButton
              icon="ti-link"
              className="h-11 flex-1"
              onClick={handleLink}
              disabled={!selectedStudent || linkChild.isPending}
            >
              {linkChild.isPending ? "جارٍ الربط..." : "ربط"}
            </NdButton>
            <NdButton variant="outline" className="h-11" onClick={() => setLinkParent(null)}>
              إغلاق
            </NdButton>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
