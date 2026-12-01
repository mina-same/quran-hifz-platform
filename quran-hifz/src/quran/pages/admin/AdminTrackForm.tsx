import { useState } from "react";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import {
  useCreateTrack, useUpdateTrack,
  TRACK_FORM_HANDOFF_KEY,
  type TrackFormHandoff, type Track, type TrackTeacher,
} from "../../api/tracks";
import { useTeachers } from "../../api/teachers";
import { useMasajid } from "../../api/masajid";
import { Card } from "../../components/common/Card";
import { FormSection } from "../../components/common/FormSection";
import { TrackStudentsPanel } from "../../components/common/TrackStudentsPanel";
import { cn } from "@/lib/utils";
import { NdAlert, NdAvatar, NdCombobox, NdEmpty, NdSelect } from "@/redesign/components";

function getTeacherId(v: TrackTeacher | string)   { return typeof v === "object" ? v._id  : v; }
function avatarInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? "").join("");
}

type FormFields = {
  title: string; type: string; timeSlot: string;
  masjid: string;
  isOnline: boolean; meetLink: string;
  teachers: string[];
  maxStudents: string;
  status: Track["status"];
  notes: string;
};
const EMPTY: FormFields = {
  title: "", type: "", timeSlot: "",
  masjid: "",
  isOnline: false, meetLink: "",
  teachers: [], maxStudents: "30",
  status: "upcoming", notes: "",
};
/** Radix Select can't hold "" — NdSelect gets this sentinel, mapped back to "" on change. */
const NONE = "__none";
const TYPE_OPTS = ["حفظ","مراجعة","حفظ و مراجعة","ختمة","دورة مكثفة"];

function fieldsFromTrack(t: Track): FormFields {
  return {
    title: t.title, type: t.type, timeSlot: t.timeSlot,
    masjid: typeof t.masjid === "object" ? t.masjid._id : t.masjid,
    isOnline: t.isOnline ?? false, meetLink: t.meetLink ?? "",
    teachers: t.teachers.map(getTeacherId),
    maxStudents: String(t.maxStudents),
    status: t.status, notes: t.notes ?? "",
  };
}

/** Full-page create/edit form for a track (was a popup modal) — lets the
 * admin fill in every field, then (once the track is saved and has an id)
 * add students to it right here via `TrackStudentsPanel`, same as
 * TeacherPlanForm's "save first, then manage the roster" pattern. */
export function AdminTrackForm() {
  const { showPage } = usePortal();

  const [handoff] = useState<TrackFormHandoff | null>(() => {
    const raw = sessionStorage.getItem(TRACK_FORM_HANDOFF_KEY);
    sessionStorage.removeItem(TRACK_FORM_HANDOFF_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as TrackFormHandoff;
    } catch {
      return null;
    }
  });

  const { data: teachers = [] } = useTeachers();
  const { data: masajid  = [] } = useMasajid();

  const createTrack = useCreateTrack();
  const updateTrack = useUpdateTrack();

  const [trackRecord, setTrackRecord] = useState<Track | null>(handoff?.mode === "edit" ? handoff.track : null);
  const [form, setForm] = useState<FormFields>(() =>
    handoff?.mode === "edit" ? fieldsFromTrack(handoff.track) : EMPTY,
  );
  const [formError, setFormError] = useState("");

  function sf<K extends keyof FormFields>(k: K, v: FormFields[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }
  function toggleTeacher(id: string) {
    setForm((p) => ({
      ...p,
      teachers: p.teachers.includes(id)
        ? p.teachers.filter((x) => x !== id)
        : [...p.teachers, id],
    }));
  }

  async function handleSubmit() {
    const { title, type, timeSlot, isOnline, masjid,
            meetLink, teachers: tids, maxStudents } = form;

    if (!title.trim())        { setFormError("اسم المسار مطلوب"); return; }
    if (!type.trim())         { setFormError("نوع المسار مطلوب"); return; }
    if (tids.length === 0)    { setFormError("يرجى اختيار معلم واحد على الأقل"); return; }
    if (!timeSlot.trim())     { setFormError("وقت الجلسة مطلوب"); return; }
    if (isOnline && !meetLink.trim()) { setFormError("رابط الجلسة مطلوب"); return; }
    if (!masjid) { setFormError("يرجى اختيار المسجد"); return; }

    setFormError("");
    const body = {
      title: title.trim(), type: type.trim(), status: form.status,
      timeSlot: timeSlot.trim(), masjid, isOnline,
      meetLink: isOnline ? meetLink.trim() : "",
      teachers: tids, maxStudents: Number(maxStudents) || 30,
      notes: form.notes.trim(),
    };
    try {
      const result = trackRecord
        ? await updateTrack.mutateAsync({ id: trackRecord._id, ...body })
        : await createTrack.mutateAsync(body);
      setTrackRecord(result.data);
      toast.success("تم حفظ المسار");
    } catch (e) {
      setFormError((e as Error).message);
    }
  }

  useTopbar("ti-calendar-event", trackRecord ? "تعديل المسار" : "مسار جديد",
    <button className="topbar-btn btn-ghost" onClick={() => showPage("tracks")}>
      <i className="ti ti-arrow-right" /> المسارات
    </button>,
  );

  const isPending = createTrack.isPending || updateTrack.isPending;

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl text-brand">
              <i className="ti ti-calendar-event" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[17px] font-extrabold text-foreground">
                {trackRecord ? "تعديل المسار" : "مسار جديد"}
              </h3>
              <p className="text-xs text-muted-foreground">أدخل بيانات المسار بالكامل</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="topbar-btn btn-ghost" onClick={() => showPage("tracks")}>إلغاء</button>
            <button className="topbar-btn btn-primary" onClick={handleSubmit} disabled={isPending}>
              {isPending
                ? <><i className="ti ti-loader-2 inline-block animate-spin" /> جارٍ الحفظ...</>
                : <><i className="ti ti-check" /> حفظ المسار</>
              }
            </button>
          </div>
        </div>

        {formError && (
          <div className="mt-4">
            <NdAlert tone="danger" icon="ti-alert-circle">{formError}</NdAlert>
          </div>
        )}
      </Card>

      <Card>
        <FormSection label="نوع الجلسة" icon="ti-device-laptop">
          <div className="flex gap-2">
            {([false, true] as const).map((online) => (
              <button
                key={String(online)}
                type="button"
                onClick={() => sf("isOnline", online)}
                className={cn(
                  "flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 py-2.5 text-sm transition-colors",
                  form.isOnline === online
                    ? "border-brand bg-brand-soft font-bold text-brand"
                    : "border-border bg-surface-2 text-muted-foreground hover:border-gold-300",
                )}
              >
                <i className={`ti ${online ? "ti-video" : "ti-building-mosque"}`} />
                {online ? "أونلاين" : "حضوري"}
              </button>
            ))}
          </div>
        </FormSection>

        <FormSection label="المعلومات الأساسية" icon="ti-info-circle">
          <div className="form-grid-2">
            <div className="form-group col-span-full">
              <label className="form-label">اسم المسار <span>*</span></label>
              <input className="form-input" placeholder="مثال: دورة المراجعة الصيفية ١٤٤٧" value={form.title} onChange={(e) => sf("title", e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="track-type">النوع <span>*</span></label>
              <NdSelect
                id="track-type"
                value={form.type || NONE}
                onChange={(v) => sf("type", v === NONE ? "" : v)}
                options={[{ value: NONE, label: "— اختر —" }, ...TYPE_OPTS.map((o) => ({ value: o, label: o }))]}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="track-status">الحالة</label>
              <NdSelect
                id="track-status"
                value={form.status}
                onChange={(v) => sf("status", v as Track["status"])}
                options={[
                  { value: "upcoming", label: "قادم" },
                  { value: "active", label: "نشط" },
                  { value: "ended", label: "منتهي" },
                ]}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="track-masjid">المسجد <span>*</span></label>
              <NdCombobox
                id="track-masjid"
                value={form.masjid}
                onChange={(v) => sf("masjid", v)}
                placeholder="— اختر مسجداً —"
                options={[{ value: "", label: "— اختر مسجداً —" }, ...masajid.map((m) => ({ value: m._id, label: m.name }))]}
              />
            </div>
            <div className="form-group">
              <label className="form-label">الحد الأقصى للطلاب</label>
              <input className="form-input" type="number" min={1} value={form.maxStudents} onChange={(e) => sf("maxStudents", e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">ملاحظات</label>
              <input className="form-input" placeholder="أي معلومات إضافية..." value={form.notes} onChange={(e) => sf("notes", e.target.value)} />
            </div>
          </div>
        </FormSection>

        <FormSection label="المعلمون المسؤولون" icon="ti-chalkboard">
          {form.teachers.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {form.teachers.map((id) => {
                const t = teachers.find((x) => x._id === id);
                return (
                  <div key={id} className="flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-brand-soft py-1 ps-1.5 pe-2.5 text-xs font-bold text-brand">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[8px] font-extrabold text-primary-foreground">
                      {avatarInitials(t?.name ?? "")}
                    </span>
                    <span className="min-w-0 truncate">{t?.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleTeacher(id)}
                      className="ms-0.5 shrink-0 cursor-pointer leading-none text-current hover:opacity-70"
                    >
                      <i className="ti ti-x text-[11px]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <div className="max-h-44 divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {teachers.length === 0 && (
              <div className="p-3 text-center text-xs text-muted-foreground">
                لا يوجد معلمون مسجّلون
              </div>
            )}
            {teachers.map((tc) => {
              const selected = form.teachers.includes(tc._id);
              return (
                <label
                  key={tc._id}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 px-3 py-2 transition-colors",
                    selected ? "bg-brand-soft" : "hover:bg-surface-2",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleTeacher(tc._id)}
                    className="size-4 shrink-0 accent-brand"
                  />
                  <NdAvatar name={tc.name} className="size-7 shrink-0 [&>span]:text-[10px]" />
                  <span className={cn("min-w-0 truncate text-sm", selected ? "font-bold text-brand" : "text-foreground")}>
                    {tc.name}
                  </span>
                </label>
              );
            })}
          </div>
        </FormSection>

        <FormSection label="الجدول" icon="ti-map-pin">
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">الوقت <span>*</span></label>
              <input className="form-input" placeholder="بعد الفجر | ٦:١٠ – ٧:٣٠" value={form.timeSlot} onChange={(e) => sf("timeSlot", e.target.value)} />
            </div>
            {form.isOnline && (
              <div className="form-group col-span-full">
                <label className="form-label">رابط الجلسة <span>*</span></label>
                <input className="form-input" dir="ltr" placeholder="https://meet.google.com/xxx-xxxx-xxx" value={form.meetLink} onChange={(e) => sf("meetLink", e.target.value)} />
              </div>
            )}
          </div>
        </FormSection>
      </Card>

      <Card icon="ti-users" title="طلاب المسار">
        {!trackRecord ? (
          <NdEmpty icon="ti-users-plus">احفظ المسار أولاً لتتمكن من إضافة الطلاب إليه</NdEmpty>
        ) : (
          <TrackStudentsPanel track={trackRecord} />
        )}
      </Card>
    </>
  );
}
