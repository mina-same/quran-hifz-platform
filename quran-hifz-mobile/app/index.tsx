import { useMemo, useState } from 'react';
import { View, ScrollView, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Controller, useForm } from 'react-hook-form';
import {
  IconLock,
  IconMail,
  IconEye,
  IconEyeOff,
  IconSun,
  IconMoon,
  IconClock,
  IconPresentation,
  IconLogin2,
  IconShieldX,
} from '@tabler/icons-react-native';
import { usePortalStore } from '@/lib/store/portalStore';
import { PORTAL_ROUTES } from '@/lib/constants/portals';
import type { ParentChild } from '@/lib/queries/parent';
import { ApiError } from '@/lib/api';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import ArchCard from '@/components/brand/ArchCard';
import Logo from '@/components/brand/Logo';
import DeepSurface from '@/components/brand/DeepSurface';
import ParentChildPicker from '@/components/domain/ParentChildPicker';
import { success, error } from '@/lib/haptics';

import { TRUST, LoginField, FieldError, type FormData } from '@/components/domain/login/parts';
import { createStyles } from '@/components/domain/login/styles';

export default function LoginScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const login = usePortalStore((s) => s.login);
  const toggleTheme = usePortalStore((s) => s.toggleTheme);
  const hasOnboarded = usePortalStore((s) => s.hasOnboarded);
  const sessionExpired = usePortalStore((s) => s.sessionExpired);
  const clearSessionExpired = usePortalStore((s) => s.clearSessionExpired);
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showChildSelector, setShowChildSelector] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ defaultValues: { email: '', password: '' } });

  async function onSubmit(data: FormData) {
    setServerError('');
    clearSessionExpired();
    try {
      await login(data.email, data.password);
      success();
      const role = usePortalStore.getState().authUser?.role;
      if (role === 'parent') {
        setShowChildSelector(true);
      } else if (role) {
        router.replace(PORTAL_ROUTES[role] as any);
      }
    } catch (err) {
      error();
      setServerError(err instanceof ApiError ? err.message : 'حدث خطأ غير متوقع، حاول مرة أخرى');
    }
  }

  function handleSelectChild(child: ParentChild) {
    usePortalStore.getState().setSelectedChild(child._id);
    setShowChildSelector(false);
    router.replace(PORTAL_ROUTES.parent as any);
  }

  const styles = useMemo(() => createStyles(theme), [theme]);

  // First launch shows the onboarding slides before the login form.
  if (!hasOnboarded) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <>
      <StatusBar style="light" />
      <DeepSurface>
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View style={styles.topbar}>
              {/* Dev-only shortcut back into the onboarding slides. `hasOnboarded`
                  is persisted, so once the slides have been seen the app always
                  lands straight on this screen and there is otherwise no way to
                  see them again short of clearing app storage. `__DEV__` is false
                  in any release build, so this never reaches users. */}
              {__DEV__ && (
                <Pressable
                  haptic="select"
                  onPress={() => router.push('/onboarding')}
                  hitSlop={8}
                  style={styles.iconBtn}
                  accessibilityLabel="عرض شاشات التعريف (وضع التطوير)"
                >
                  <IconPresentation size={20} color={theme.goldScale[200]} />
                </Pressable>
              )}
              <Pressable
                haptic="select"
                onPress={toggleTheme}
                hitSlop={8}
                style={styles.iconBtn}
                accessibilityLabel={theme.mode === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              >
                {theme.mode === 'dark'
                  ? <IconSun size={20} color={theme.goldScale[200]} />
                  : <IconMoon size={20} color={theme.goldScale[200]} />}
              </Pressable>
            </View>

            {/* the arch card, with the thin gold arch outline just behind it */}
            <View style={styles.archWrap}>
              <ArchCard archHeight={170} style={styles.archOutline}><View /></ArchCard>
              <ArchCard archHeight={160} style={styles.card}>
                <View style={styles.cardInner}>
                  <View style={styles.peak}>
                    <Logo variant="symbol" tone={theme.mode === 'dark' ? 'gold' : 'color'} height={64} />
                    <Text style={styles.basmala}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
                  </View>

                  <View style={styles.stageHead}>
                    <Text style={styles.title} accessibilityRole="header">مرحباً بك</Text>
                    <Text style={styles.sub}>سجّل دخولك إلى المنصة التعليمية لجمعية تحفيظ القرآن بالعماير.</Text>
                  </View>

                  <View style={styles.form}>
                    <View style={styles.field}>
                      <Text style={styles.label}>البريد الإلكتروني</Text>
                      <Controller
                        control={control}
                        name="email"
                        rules={{
                          required: 'البريد الإلكتروني مطلوب',
                          pattern: { value: /^\S+@\S+\.\S+$/, message: 'بريد إلكتروني غير صحيح' },
                        }}
                        render={({ field: { onChange, onBlur, value } }) => (
                          <LoginField
                            theme={theme}
                            error={!!errors.email}
                            icon={<IconMail size={20} color={theme.textMuted} />}
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                            placeholder="you@example.com"
                          />
                        )}
                      />
                      {errors.email && <FieldError theme={theme} text={errors.email.message} />}
                    </View>

                    <View style={styles.field}>
                      <Text style={styles.label}>كلمة المرور</Text>
                      <Controller
                        control={control}
                        name="password"
                        rules={{ required: 'كلمة المرور مطلوبة', minLength: { value: 6, message: 'كلمة المرور 6 أحرف على الأقل' } }}
                        render={({ field: { onChange, onBlur, value } }) => (
                          <LoginField
                            theme={theme}
                            error={!!errors.password}
                            icon={<IconLock size={20} color={theme.textMuted} />}
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            secureTextEntry={!showPassword}
                            autoComplete="current-password"
                            placeholder="••••••••"
                            trailing={(
                              <Pressable
                                haptic="select"
                                onPress={() => setShowPassword((v) => !v)}
                                hitSlop={8}
                                accessibilityLabel={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                              >
                                {showPassword
                                  ? <IconEyeOff size={20} color={theme.textMuted} />
                                  : <IconEye size={20} color={theme.textMuted} />}
                              </Pressable>
                            )}
                          />
                        )}
                      />
                      {errors.password && <FieldError theme={theme} text={errors.password.message} />}
                    </View>

                    {sessionExpired && !serverError && (
                      <Alert variant="warning" icon={<IconClock size={16} color={theme.warning} />}>
                        انتهت صلاحية جلستك — سجّل الدخول من جديد.
                      </Alert>
                    )}
                    {!!serverError && (
                      <Alert variant="danger" icon={<IconShieldX size={16} color={theme.danger} />}>
                        {serverError}
                      </Alert>
                    )}

                    <Button
                      label={isSubmitting ? 'جارٍ التحقق' : 'تسجيل الدخول'}
                      icon={<IconLogin2 size={20} color={theme.primaryFg} />}
                      onPress={handleSubmit(onSubmit)}
                      loading={isSubmitting}
                      fullWidth
                      size="lg"
                    />
                  </View>

                  <Text style={styles.note}>ليس لديك حساب؟ يُنشئه لك مشرف الحلقة أو إدارة الجمعية.</Text>
                </View>
              </ArchCard>
            </View>

            <View style={styles.trust}>
              {TRUST.map(({ Icon, text }) => (
                <View key={text} style={styles.trustItem}>
                  <Icon size={16} color={theme.goldScale[400]} />
                  <Text style={styles.trustText}>{text}</Text>
                </View>
              ))}
            </View>

            <View style={styles.footer}>
              <Text style={styles.ayah}>﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾</Text>
              <Text style={styles.legal}>جمعية تحفيظ القرآن الكريم بالعماير · تحت إشراف المركز الوطني لتنمية القطاع غير الربحي برقم (٣٤٥٦)</Text>
            </View>
          </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </DeepSurface>

      {/* Child selector — shown after a parent logs in (web ChildSelector) */}
      <Modal visible={showChildSelector} animationType="slide" statusBarTranslucent>
        <ParentChildPicker onSelect={handleSelectChild} />
      </Modal>
    </>
  );
}
