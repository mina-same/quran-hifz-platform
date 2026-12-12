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

const OVERLAY: React.CSSProperties = {
  position: "fixed", inset: 0, zIndex: 1000,
  background: "rgba(0,0,0,0.45)",
  display: "flex", alignItems: "center", justifyContent: "center",
  padding: 16,
};
const DIALOG: React.CSSProperties = {
  background: "white", borderRadius: 12, padding: 24, width: "100%", maxWidth: 480,
  maxHeight: "90vh", overflowY: "auto",
  boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
};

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
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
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

      {/* Edit Modal */}
      {editItem && (
        <div style={OVERLAY} onClick={() => setEditItem(null)}>
          <div style={DIALOG} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--text)" }}>
                تعديل بيانات الطالب
              </h3>
              <button className="topbar-btn btn-ghost" style={{ padding: "4px 8px" }} onClick={() => setEditItem(null)}>
                <i className="ti ti-x" />
              </button>
            </div>

            {formError && (
              <div style={{ color: "#ef4444", fontSize: 13, marginBottom: 14, padding: "8px 12px", background: "#fef2f2", borderRadius: 8 }}>
                {formError}
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">الاسم الكامل <span>*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setField("name", e.target.value)} />
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">الحالة</label>
                <select className="form-input" value={form.status} onChange={(e) => setField("status", e.target.value as EditFormFields["status"])}>
                  <option value="active">نشط</option>
                  <option value="new">جديد</option>
                  <option value="inactive">غير نشط</option>
                </select>
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">المسار</label>
                <select className="form-input" value={form.track} onChange={(e) => setField("track", e.target.value)}>
                  <option value="">اختر المسار</option>
                  {tracks.map((t) => (
                    <option key={t._id} value={t._id}>{t.title}</option>
                  ))}
                </select>
              </div>

              {trackChanged && (
                <div className="form-group" style={{ gridColumn: "1 / -1" }} role="radiogroup" aria-label="درجات الطالب عند النقل">
                  <label className="form-label">درجات الطالب عند النقل</label>
                  <label style={{ display: "block" }}>
                    <input type="radio" checked={form.carryScores} onChange={() => setField("carryScores", true)} /> نقل مع الدرجات
                  </label>
                  <label style={{ display: "block" }}>
                    <input type="radio" checked={!form.carryScores} onChange={() => setField("carryScores", false)} /> نقل بدون الدرجات (يبدأ من صفر في المسار الجديد)
                  </label>
                </div>
              )}

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">جوال ولي الأمر</label>
                <input className="form-input" type="tel" dir="ltr" placeholder="05XXXXXXXX" value={form.guardianPhone} onChange={(e) => setField("guardianPhone", e.target.value)} />
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">جوال الطالب <small style={{ color: "var(--text3)", fontWeight: 400 }}>(اختياري)</small></label>
                <input className="form-input" type="tel" dir="ltr" placeholder="05XXXXXXXX" value={form.phone} onChange={(e) => setField("phone", e.target.value)} />
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">رقم الهوية</label>
                <input
                  className="form-input"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={10}
                  placeholder="١٠ أرقام"
                  value={form.nationalId}
                  // Digits only — strips pasted spaces/dashes before they hit validation.
                  onChange={(e) => setField("nationalId", e.target.value.replace(/[^0-9]/g, ""))}
                />
                <small style={{ fontSize: 11, color: "var(--text3)" }}>
                  هوية وطنية (تبدأ بـ ١) أو إقامة (تبدأ بـ ٢)
                </small>
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <div style={{ borderTop: "1px solid var(--border)", margin: "4px 0 12px", paddingTop: 12 }}>
                  <p style={{ margin: "0 0 10px", fontSize: 12, color: "var(--text2)", fontWeight: 600 }}>
                    <i className="ti ti-lock" style={{ marginLeft: 4 }} />
                    بيانات الدخول
                    {!form.email && <span style={{ fontWeight: 400, marginRight: 6 }}>— لا يوجد حساب بعد</span>}
                  </p>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">البريد الإلكتروني</label>
                <input className="form-input" type="email" placeholder="student@example.com" dir="ltr" value={form.email} onChange={(e) => setField("email", e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">{editItem?.email ? "كلمة مرور جديدة" : "كلمة المرور"}</label>
                <input className="form-input" type="password" placeholder={editItem?.email ? "اتركه فارغاً إن لم تُرد تغييرها" : "6 أحرف على الأقل"} dir="ltr" value={form.password} onChange={(e) => setField("password", e.target.value)} />
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <div style={{ borderTop: "1px solid var(--border)", margin: "4px 0 12px", paddingTop: 12 }}>
                  <label className="form-label" style={{ fontWeight: 600 }}>
                    <i className="ti ti-user-heart" style={{ marginLeft: 4 }} />
                    ولي الأمر في النظام
                  </label>
                </div>
                {parentLoading ? (
                  <div style={{ fontSize: 12, color: "var(--text2)" }}>جارٍ التحميل...</div>
                ) : (
                  <>
                    {currentParent && selectedParentId === "" && (
                      <div style={{ marginBottom: 8, padding: "6px 10px", background: "var(--bg2)", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                        <i className="ti ti-user-check" style={{ color: "var(--green)" }} />
                        <span>{currentParent.name}</span>
                        <span style={{ fontSize: 11, color: "var(--text2)", direction: "ltr" }}>({currentParent.email})</span>
                      </div>
                    )}
                    <select
                      className="form-input"
                      value={selectedParentId}
                      onChange={(e) => setSelectedParentId(e.target.value)}
                    >
                      <option value="">— {currentParent ? "الإبقاء على الحالي" : "لا يوجد ولي أمر"} —</option>
                      <option value="null">بدون ولي أمر</option>
                      {parents.map((p) => (
                        <option key={p._id} value={p._id}>{p.name} ({p.email})</option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button
                className="topbar-btn btn-primary"
                style={{ flex: 1, justifyContent: "center", padding: 10 }}
                onClick={handleUpdate}
                disabled={updateStudent.isPending}
              >
                <i className="ti ti-check" />
                {updateStudent.isPending ? "جارٍ الحفظ..." : "حفظ التعديلات"}
              </button>
              <button className="topbar-btn btn-ghost" style={{ padding: "10px 20px" }} onClick={() => setEditItem(null)}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (() => {
        const target = students.find((s) => s._id === deleteId);
        const linkedParent = target?.parentName;
        return (
          <div style={OVERLAY} onClick={() => setDeleteId(null)}>
            <div style={{ ...DIALOG, maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ textAlign: "center", marginBottom: 20 }}>
                <i className="ti ti-alert-triangle" style={{ fontSize: 40, color: "#ef4444", display: "block" }} />
                <h3 style={{ margin: "12px 0 6px", fontSize: 16 }}>حذف الطالب</h3>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text2)" }}>
                  سيتم حذف الطالب ونقله إلى المسودات، ولا يمكن استرجاعه من التطبيق.
                </p>
                {linkedParent && (
                  <p style={{ margin: "10px 0 0", fontSize: 12, color: "#b45309", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, padding: "8px 10px" }}>
                    لهذا الطالب ولي أمر مرتبط ({linkedParent}). اختر هل تريد حذف حساب ولي الأمر معه أم الإبقاء عليه.
                  </p>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button
                  className="topbar-btn btn-primary"
                  style={{ justifyContent: "center", background: "#ef4444", padding: 10 }}
                  onClick={() => handleDelete(false)}
                  disabled={deleteStudent.isPending}
                >
                  <i className="ti ti-trash" />
                  {deleteStudent.isPending ? "جارٍ الحذف..." : linkedParent ? "حذف الطالب فقط (الإبقاء على ولي الأمر)" : "حذف نهائياً"}
                </button>
                {linkedParent && (
                  <button
                    className="topbar-btn btn-primary"
                    style={{ justifyContent: "center", background: "#b91c1c", padding: 10 }}
                    onClick={() => handleDelete(true)}
                    disabled={deleteStudent.isPending}
                  >
                    <i className="ti ti-trash" />
                    حذف الطالب وولي أمره معاً
                  </button>
                )}
                <button className="topbar-btn btn-ghost" style={{ padding: "10px 20px" }} onClick={() => setDeleteId(null)}>
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
