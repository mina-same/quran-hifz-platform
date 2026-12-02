import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTopbar } from "../../context/useTopbar";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";
import { PORTALS } from "../../config/portals";
import { Alert } from "../../components/common/Alert";
import { NdButton, NdField, NdInput, NdSkeleton, Ti } from "@/redesign/components";
import { useMe, useUpdateProfile, useChangePassword } from "../../api/account";
import { ApiError } from "../../../lib/api";

const profileSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب (٢ أحرف على الأقل)"),
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "كلمة المرور الحالية مطلوبة"),
    newPassword:      z.string().min(6, "كلمة المرور الجديدة يجب أن تكون ٦ أحرف على الأقل"),
    confirmPassword:  z.string().min(1, "تأكيد كلمة المرور مطلوب"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirmPassword"],
  });
type PasswordForm = z.infer<typeof passwordSchema>;

function Req() {
  return <span className="text-danger">*</span>;
}

export function AccountSettings() {
  useTopbar("ti-user-circle", "الملف الشخصي");

  const { updateUser } = useAuth();
  const { portal } = usePortal();
  const { data: me, isLoading } = useMe();
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm<ProfileForm>({ resolver: zodResolver(profileSchema) });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
  } = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  useEffect(() => {
    if (me) resetProfile({ name: me.name });
  }, [me, resetProfile]);

  async function onProfileSubmit(data: ProfileForm) {
    setProfileSaved(false);
    try {
      const res = await updateProfile.mutateAsync(data.name);
      updateUser({ name: res.user.name });
      setProfileSaved(true);
    } catch {
      // surfaced below via updateProfile.error
    }
  }

  async function onPasswordSubmit(data: PasswordForm) {
    setPasswordSaved(false);
    try {
      await changePassword.mutateAsync({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      resetPassword();
      setPasswordSaved(true);
    } catch {
      // surfaced below via changePassword.error
    }
  }

  const portalBadge = portal ? PORTALS[portal].badge : undefined;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* ── Profile header ── */}
      <section className="flex flex-wrap items-center gap-5 overflow-hidden rounded-3xl bg-deep bg-[radial-gradient(100%_140%_at_100%_0%,rgb(201_177_131/0.2),transparent_60%)] px-5 py-6 text-gold-50 sm:px-7 dark:border dark:border-gold-400/20">
        <span className="grid h-20 w-16 shrink-0 place-items-center rounded-t-full rounded-b-2xl border border-gold-300/40 bg-white/10 text-3xl font-extrabold text-gold-200">
          {isLoading ? <Ti name="ti-user" /> : (me?.name.trim().charAt(0) || <Ti name="ti-user" />)}
        </span>
        <div className="min-w-0 flex-1">
          {isLoading ? (
            <div className="flex flex-col gap-2"><NdSkeleton className="h-7 w-48 bg-white/15" /><NdSkeleton className="h-4 w-64 bg-white/10" /></div>
          ) : (
            <>
              <h2 className="break-words text-xl font-extrabold text-gold-50 sm:text-2xl">{me?.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-gold-50/75">
                {portalBadge && (
                  <span className="rounded-full bg-gold-400/20 px-2.5 py-0.5 text-xs font-bold text-gold-200">{portalBadge}</span>
                )}
                <span dir="ltr" className="flex items-center gap-1.5"><Ti name="ti-mail" /> {me?.email}</span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ── Settings ── */}
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        <SettingsRow icon="ti-id-badge" title="البيانات الشخصية" hint="الاسم الذي يظهر للمشرفين والمعلمين وأولياء الأمور في المنصة.">
          {isLoading ? (
            <div className="flex flex-col gap-4"><NdSkeleton className="h-11" /><NdSkeleton className="h-11" /></div>
          ) : (
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} noValidate className="flex flex-col gap-4">
              <NdField label="البريد الإلكتروني">
                {(id) => <NdInput id={id} value={me?.email ?? ""} disabled ltr />}
              </NdField>
              <NdField label={<>الاسم الكامل <Req /></>} error={profileErrors.name?.message}>
                {(id) => <NdInput id={id} aria-invalid={!!profileErrors.name} {...registerProfile("name")} />}
              </NdField>

              <NdButton type="submit" icon="ti-device-floppy" className="self-start" disabled={profileSubmitting}>
                {profileSubmitting ? "جارٍ الحفظ..." : "حفظ الاسم"}
              </NdButton>

              {profileSaved && (
                <Alert tone="success" icon="ti-circle-check">تم تحديث الاسم بنجاح</Alert>
              )}
              {updateProfile.isError && (
                <Alert tone="warning">{(updateProfile.error as ApiError).message}</Alert>
              )}
            </form>
          )}
        </SettingsRow>

        <SettingsRow icon="ti-lock" title="تغيير كلمة المرور" hint="استخدم كلمة مرور لا تقل عن ٦ أحرف ولا تشاركها مع أحد.">
          {isLoading ? (
            <div className="flex flex-col gap-4"><NdSkeleton className="h-11" /><NdSkeleton className="h-11" /><NdSkeleton className="h-11" /></div>
          ) : (
            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} noValidate className="flex flex-col gap-4">
              <NdField label={<>كلمة المرور الحالية <Req /></>} error={passwordErrors.currentPassword?.message}>
                {(id) => <NdInput id={id} type="password" ltr aria-invalid={!!passwordErrors.currentPassword} {...registerPassword("currentPassword")} />}
              </NdField>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NdField label={<>كلمة المرور الجديدة <Req /></>} error={passwordErrors.newPassword?.message}>
                  {(id) => <NdInput id={id} type="password" ltr placeholder="٦ أحرف على الأقل" aria-invalid={!!passwordErrors.newPassword} {...registerPassword("newPassword")} />}
                </NdField>
                <NdField label={<>تأكيد كلمة المرور <Req /></>} error={passwordErrors.confirmPassword?.message}>
                  {(id) => <NdInput id={id} type="password" ltr aria-invalid={!!passwordErrors.confirmPassword} {...registerPassword("confirmPassword")} />}
                </NdField>
              </div>

              <NdButton type="submit" icon="ti-key" className="self-start" disabled={passwordSubmitting}>
                {passwordSubmitting ? "جارٍ التغيير..." : "تغيير كلمة المرور"}
              </NdButton>

              {passwordSaved && (
                <Alert tone="success" icon="ti-circle-check">تم تغيير كلمة المرور بنجاح</Alert>
              )}
              {changePassword.isError && (
                <Alert tone="warning">{(changePassword.error as ApiError).message}</Alert>
              )}
            </form>
          )}
        </SettingsRow>
      </div>
    </div>
  );
}

/** One settings section: title + explanation beside its form (stacked on phones). */
function SettingsRow({ icon, title, hint, children }: { icon: string; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-5 px-5 py-6 sm:px-7 lg:grid-cols-[260px_1fr] lg:gap-10">
      <div>
        <h3 className="flex items-center gap-2.5 text-base font-extrabold text-foreground">
          <span className="grid size-9 place-items-center rounded-lg bg-secondary text-gold-ink"><Ti name={icon} className="text-lg" /></span>
          {title}
        </h3>
        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{hint}</p>
      </div>
      <div className="min-w-0 max-w-xl">{children}</div>
    </section>
  );
}
