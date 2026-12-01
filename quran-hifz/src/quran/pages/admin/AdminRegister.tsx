import { useState } from "react";
import { toast } from "sonner";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTopbar } from "../../context/useTopbar";
import { NdCombobox } from "@/redesign/components";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { useCreateStudent } from "../../api/students";
import { useTracks } from "../../api/tracks";

const schema = z.object({
  name: z.string().min(2, "الاسم مطلوب (٢ أحرف على الأقل)"),
  // 10 digits; the leading digit encodes citizen (1) vs resident (2).
  nationalId: z
    .string()
    .min(1, "رقم الهوية مطلوب")
    .regex(/^[12]\d{9}$/, "رقم الهوية ١٠ أرقام ويبدأ بـ ١ أو ٢"),
  guardianPhone: z
    .string()
    .min(1, "جوال ولي الأمر مطلوب")
    .regex(/^05\d{8}$/, "صيغة الجوال: 05XXXXXXXX"),
  studentPhone: z
    .string()
    .optional()
    .refine((v) => !v || /^05\d{8}$/.test(v.trim()), "صيغة جوال الطالب: 05XXXXXXXX"),
  track: z.string().min(1, "يرجى اختيار المسار"),
  email: z.string().email("البريد الإلكتروني غير صحيح").optional().or(z.literal("")),
  password: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

type Credentials = { email: string; password: string };


function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <div className="mt-1 text-xs font-semibold text-danger">{msg}</div>;
}

export function AdminRegister() {
  useTopbar("ti-user-plus", "تسجيل طالب جديد");

  const { data: tracks = [] } = useTracks();
  const createStudent = useCreateStudent();

  const [credentials, setCredentials] = useState<Credentials | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    // track: "" mirrors the old native select, whose first option («اختر المسار») submitted "".
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { track: "" } });

  async function onSubmit(data: FormData) {
    const body: Record<string, unknown> = {
      name:          data.name,
      guardian:      "",
      guardianPhone: data.guardianPhone,
      nationalId: data.nationalId?.trim() || undefined,
      track:         data.track,
      path:          "حفظ كامل",
      status:        "new",
    };
    if (data.studentPhone?.trim()) body.phone = data.studentPhone.trim();
    if (data.email?.trim()) body.email    = data.email.trim();
    if (data.password)      body.password = data.password;

    try {
      const res = await createStudent.mutateAsync(body);
      reset();
      if (res.credentials) setCredentials(res.credentials);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Card icon="ti-id-badge" title="بيانات الطالب">
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">الاسم الكامل <span>*</span></label>
              <input className="form-input" placeholder="اسم الطالب رباعياً" {...register("name")} />
              <FieldError msg={errors.name?.message} />
            </div>
            <div className="form-group">
              <label className="form-label">رقم الهوية <span>* (مهم)</span></label>
              <input
                className="form-input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={10}
                placeholder="١٠ أرقام"
                {...register("nationalId")}
              />
              <FieldError msg={errors.nationalId?.message} />
              <small className="text-[11px] text-muted-foreground">
                هوية وطنية (تبدأ بـ ١) أو إقامة (تبدأ بـ ٢)
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">جوال ولي الأمر <span>*</span></label>
              <input className="form-input" type="tel" placeholder="05XXXXXXXX" dir="ltr" {...register("guardianPhone")} />
              <FieldError msg={errors.guardianPhone?.message} />
            </div>
            <div className="form-group">
              <label className="form-label">جوال الطالب <small className="font-normal text-muted-foreground">(اختياري)</small></label>
              <input className="form-input" type="tel" placeholder="05XXXXXXXX" dir="ltr" {...register("studentPhone")} />
              <FieldError msg={errors.studentPhone?.message} />
            </div>
          </div>

          <hr className="divider" />

          <div className="form-group">
            <label className="form-label" htmlFor="register-track">المسار <span>*</span></label>
            <Controller
              control={control}
              name="track"
              render={({ field }) => (
                <NdCombobox
                  id="register-track"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  placeholder="اختر المسار"
                  options={[{ value: "", label: "اختر المسار" }, ...tracks.map((t) => ({ value: t._id, label: t.title }))]}
                />
              )}
            />
            <FieldError msg={errors.track?.message} />
          </div>

          <hr className="divider" />

          <div className="mb-4">
            <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <i className="ti ti-lock text-gold-ink" />
              بيانات الدخول (اختياري — لمنح الطالب حساباً في النظام)
            </p>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">البريد الإلكتروني</label>
                <input className="form-input" type="email" placeholder="student@example.com" dir="ltr" {...register("email")} />
                <FieldError msg={errors.email?.message} />
              </div>
              <div className="form-group">
                <label className="form-label">كلمة المرور</label>
                <input className="form-input" type="password" placeholder="6 أحرف على الأقل" dir="ltr" {...register("password")} />
                <FieldError msg={errors.password?.message} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              className="topbar-btn btn-primary min-w-0 flex-1"
              disabled={isSubmitting}
            >
              <i className="ti ti-send" />
              {isSubmitting ? "جارٍ الحفظ..." : "حفظ التسجيل"}
            </button>
            <button type="reset" className="topbar-btn btn-ghost" onClick={() => reset()}>
              <i className="ti ti-x" /> إلغاء
            </button>
          </div>
        </Card>
      </form>

      {createStudent.isError && (
        <Alert tone="warning">{(createStudent.error as Error).message}</Alert>
      )}

      {/* Credentials Success Modal */}
      {credentials && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 p-4" onClick={() => setCredentials(null)}>
          <div className="w-full max-w-[400px] rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-success-soft text-success">
                <i className="ti ti-circle-check text-4xl" />
              </span>
              <h3 className="mt-3 mb-1 text-base font-extrabold">تم تسجيل الطالب وإنشاء حسابه</h3>
              <p className="text-sm text-muted-foreground">
                احتفظ ببيانات الدخول وأرسلها للطالب
              </p>
            </div>
            <div className="mb-5 flex flex-col gap-2.5 rounded-xl border border-success/30 bg-success-soft p-4">
              <div>
                <p className="mb-1 text-[11px] font-semibold text-muted-foreground">البريد الإلكتروني</p>
                <p className="break-all text-left text-sm font-bold" dir="ltr">{credentials.email}</p>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-semibold text-muted-foreground">كلمة المرور</p>
                <p className="break-all text-left text-sm font-bold" dir="ltr">{credentials.password}</p>
              </div>
            </div>
            <button
              className="topbar-btn btn-primary w-full"
              onClick={() => setCredentials(null)}
            >
              <i className="ti ti-check" /> حسناً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
