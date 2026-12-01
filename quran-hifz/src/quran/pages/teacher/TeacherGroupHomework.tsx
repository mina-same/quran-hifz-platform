import { useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { useGroupHomework, useCreateGroupHomework, useDeleteGroupHomework } from "../../api/group-homework";
import { useTracks } from "../../api/tracks";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import { ContextPicker, trackToContext, type TeachingContext } from "../../components/common/ContextPicker";
import { SkeletonCard, SkeletonList } from "../../components/common/Skeleton";
import { NdAvatar, NdButton, NdCombobox, NdEmpty, NdSelect, Ti } from "@/redesign/components";

const STUDENTS = ["عبدالله الحميداني", "يوسف الزهراني", "أحمد الشهري", "فارس العسيري", "سالم الدوسري"];

type IndivHW = { student: string; title: string; dueDay: string; note: string };

function IndividualHomeworkCard() {
  const [showForm, setShowForm] = useState(false);
  const [list, setList]         = useState<IndivHW[]>([]);
  const [form, setForm]         = useState({ student: STUDENTS[0], title: "", dueDay: "", note: "" });

  function add() {
    if (!form.student || !form.title) return;
    setList((prev) => [{ ...form }, ...prev]);
    setForm({ student: STUDENTS[0], title: "", dueDay: "", note: "" });
    setShowForm(false);
  }

  return (
    <Card
      icon="ti-user"
      title="الواجبات الفردية"
      headerExtra={
        <NdButton variant="outline" size="sm" icon="ti-plus" onClick={() => setShowForm((v) => !v)}>
          واجب فردي
        </NdButton>
      }
    >
      {showForm && (
        <div className="mb-4 rounded-xl border border-border bg-surface-2 p-4">
          <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
            <div className="form-group">
              <label className="form-label" htmlFor="indiv-hw-student">الطالب</label>
              <NdCombobox
                id="indiv-hw-student"
                value={form.student}
                onChange={(v) => setForm((f) => ({ ...f, student: v }))}
                options={STUDENTS.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">الموعد</label>
              <input className="form-input" placeholder="مثال: الثلاثاء" value={form.dueDay} onChange={(e) => setForm((f) => ({ ...f, dueDay: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
            <div className="form-group">
              <label className="form-label">الواجب</label>
              <input className="form-input" placeholder="عنوان الواجب الفردي" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">ملاحظة للطالب</label>
              <input className="form-input" placeholder="سبب الواجب الفردي..." value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
            </div>
          </div>
          <NdButton icon="ti-send" className="mt-2" onClick={add}>
            إرسال للطالب وولي أمره
          </NdButton>
        </div>
      )}
      {list.length === 0 ? (
        <NdEmpty icon="ti-user">لا توجد واجبات فردية حتى الآن. اضغط «واجب فردي» لإسناد واجب لطالب بعينه.</NdEmpty>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {list.map((hw, i) => (
            <li key={i} className="flex items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2">
              <NdAvatar name={hw.student} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 truncate text-sm font-bold">{hw.student}</div>
                <div className="mb-1.5 text-xs">{hw.title}</div>
                <div className="flex flex-wrap gap-2">
                  {hw.dueDay && <Badge tone="gold">موعد: {hw.dueDay}</Badge>}
                  {hw.note && <Badge tone="gray">{hw.note}</Badge>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];

export function TeacherGroupHomework() {
  const { user } = usePortal();
  const [selected, setSelected] = useState<TeachingContext | null>(null);

  const { data: tracks = [], isLoading: loadingTracks } = useTracks(undefined, user?.profileId as string | undefined);
  const contexts: TeachingContext[] = tracks.map(trackToContext);

  const { data: homeworks, isLoading } = useGroupHomework(
    selected ? { track: selected.id } : undefined
  );
  const createHW = useCreateGroupHomework();
  const deleteHW = useDeleteGroupHomework();

  const [form, setForm]         = useState({ title: "", desc: "", dueDay: DAYS[0] });
  const [saved, setSaved]       = useState(false);
  const [showForm, setShowForm] = useState(false);

  useTopbar(
    "ti-list-check",
    selected ? `الواجبات الجماعية — ${selected.title}` : "الواجبات الجماعية",
    selected ? (
      <div className="flex flex-wrap gap-2">
        <button className="topbar-btn btn-ghost" onClick={() => setSelected(null)}>
          <i className="ti ti-arrow-right" /> المسارات
        </button>
        <button className="topbar-btn btn-primary" onClick={() => setShowForm(true)}>
          <i className="ti ti-plus" /> واجب جديد
        </button>
      </div>
    ) : undefined,
  );

  async function handleAdd() {
    if (!selected || !form.title.trim() || !form.desc.trim()) return;
    try {
      await createHW.mutateAsync({
        track:       selected.id,
        title:       form.title,
        description: form.desc,
        dueDay:      form.dueDay,
        dueDate:     new Date().toISOString(),
      });
      setForm({ title: "", desc: "", dueDay: DAYS[0] });
      setShowForm(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  // ── View 1: context selector ──────────────────────────────────────
  if (!selected) {
    if (loadingTracks) {
      return <SkeletonCard lines={3} />;
    }
    return (
      <ContextPicker
        contexts={contexts}
        onSelect={setSelected}
        emptyLabel="لا توجد حلقات أو مسارات مسجلة لهذا المعلم"
        heading="اختر الحلقة أو المسار لإسناد واجب جماعي له"
        actionLabel="إسناد واجب جماعي"
        actionIcon="ti-list-check"
      />
    );
  }

  return (
    <>
      {saved && <Alert tone="success">تم إضافة الواجب الجماعي بنجاح ✓</Alert>}
      {createHW.isError && <Alert tone="warning">فشلت الإضافة، حاول مجدداً.</Alert>}

      {showForm && (
        <Card icon="ti-plus" title="إضافة واجب جماعي">
          <div className="form-group mb-3">
            <label className="form-label">عنوان الواجب <span>*</span></label>
            <input className="form-input" placeholder="مثال: مراجعة سورة البقرة" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="form-group mb-3">
            <label className="form-label">وصف الواجب <span>*</span></label>
            <textarea className="form-input" rows={2} placeholder="تفاصيل ما يجب على الطلاب فعله..." value={form.desc} onChange={(e) => setForm((f) => ({ ...f, desc: e.target.value }))} />
          </div>
          <div className="form-group mb-4">
            <label className="form-label" htmlFor="group-hw-due">موعد التسليم</label>
            <NdSelect
              id="group-hw-due"
              value={form.dueDay}
              onChange={(v) => setForm((f) => ({ ...f, dueDay: v }))}
              options={DAYS.map((d) => ({ value: d, label: d }))}
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <NdButton icon="ti-check" onClick={handleAdd} disabled={createHW.isPending}>
              {createHW.isPending ? "جارٍ الحفظ..." : "إضافة"}
            </NdButton>
            <NdButton variant="ghost" onClick={() => setShowForm(false)}>إلغاء</NdButton>
          </div>
        </Card>
      )}

      <Card icon="ti-users" title="الواجبات الجماعية">
        {isLoading ? (
          <SkeletonList rows={4} avatar={false} />
        ) : (homeworks ?? []).length === 0 ? (
          <NdEmpty icon="ti-list-check">لا توجد واجبات جماعية بعد. اضغط «واجب جديد» لإسناد أول واجب للحلقة.</NdEmpty>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {(homeworks ?? []).map((hw) => (
              <li key={hw._id} className="flex items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Ti name="ti-list-check" className="text-lg" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 text-sm font-bold break-words">{hw.title}</div>
                  <div className="mb-1.5 text-xs leading-6 text-muted-foreground break-words">{hw.description}</div>
                  <Badge tone="gold">موعد التسليم: {hw.dueDay}</Badge>
                </div>
                <NdButton
                  variant="danger"
                  size="sm"
                  iconOnly
                  icon="ti-trash"
                  aria-label="حذف"
                  onClick={() => deleteHW.mutate(hw._id, { onError: (e) => toast.error((e as Error).message) })}
                  disabled={deleteHW.isPending}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
      <IndividualHomeworkCard />
    </>
  );
}
