import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTopbar } from "../../context/useTopbar";
import { useAuth } from "../../context/AuthContext";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { NdButton, NdField, NdInput, NdSkeleton } from "@/redesign/components";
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

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card icon="ti-id-badge" title="البيانات الشخصية">
          <div className="flex flex-col gap-4">
            <NdSkeleton className="h-11" />
            <NdSkeleton className="h-11" />
          </div>
        </Card>
        <Card icon="ti-lock" title="تغيير كلمة المرور">
          <div className="flex flex-col gap-4">
            <NdSkeleton className="h-11" />
            <NdSkeleton className="h-11" />
            <NdSkeleton className="h-11" />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card icon="ti-id-badge" title="البيانات الشخصية">
        <form onSubmit={handleProfileSubmit(onProfileSubmit)} noValidate className="flex flex-col gap-4">
          <NdField label="البريد الإلكتروني">
            {(id) => <NdInput id={id} value={me?.email ?? ""} disabled ltr />}
          </NdField>
          <NdField label={<>الاسم الكامل <Req /></>} error={profileErrors.name?.message}>
            {(id) => <NdInput id={id} aria-invalid={!!profileErrors.name} {...registerProfile("name")} />}
          </NdField>

          <NdButton type="submit" size="lg" icon="ti-device-floppy" className="mt-1 w-full" disabled={profileSubmitting}>
            {profileSubmitting ? "جارٍ الحفظ..." : "حفظ الاسم"}
          </NdButton>

          {profileSaved && (
            <Alert tone="success" icon="ti-circle-check">تم تحديث الاسم بنجاح</Alert>
          )}
          {updateProfile.isError && (
            <Alert tone="warning">{(updateProfile.error as ApiError).message}</Alert>
          )}
        </form>
      </Card>

      <Card icon="ti-lock" title="تغيير كلمة المرور">
        <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} noValidate className="flex flex-col gap-4">
          <NdField label={<>كلمة المرور الحالية <Req /></>} error={passwordErrors.currentPassword?.message}>
            {(id) => <NdInput id={id} type="password" ltr aria-invalid={!!passwordErrors.currentPassword} {...registerPassword("currentPassword")} />}
          </NdField>
          <NdField label={<>كلمة المرور الجديدة <Req /></>} error={passwordErrors.newPassword?.message}>
            {(id) => <NdInput id={id} type="password" ltr placeholder="٦ أحرف على الأقل" aria-invalid={!!passwordErrors.newPassword} {...registerPassword("newPassword")} />}
          </NdField>
          <NdField label={<>تأكيد كلمة المرور الجديدة <Req /></>} error={passwordErrors.confirmPassword?.message}>
            {(id) => <NdInput id={id} type="password" ltr aria-invalid={!!passwordErrors.confirmPassword} {...registerPassword("confirmPassword")} />}
          </NdField>

          <NdButton type="submit" size="lg" icon="ti-key" className="mt-1 w-full" disabled={passwordSubmitting}>
            {passwordSubmitting ? "جارٍ التغيير..." : "تغيير كلمة المرور"}
          </NdButton>

          {passwordSaved && (
            <Alert tone="success" icon="ti-circle-check">تم تغيير كلمة المرور بنجاح</Alert>
          )}
          {changePassword.isError && (
            <Alert tone="warning">{(changePassword.error as ApiError).message}</Alert>
          )}
        </form>
      </Card>
    </div>
  );
}
