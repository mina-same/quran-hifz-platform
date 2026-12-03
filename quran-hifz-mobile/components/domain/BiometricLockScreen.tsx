import { useMemo, useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { IconFaceId, IconFingerprint } from '@tabler/icons-react-native';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import Logo from '@/components/brand/Logo';
import DeepSurface from '@/components/brand/DeepSurface';

import { success, error as errorHaptic } from '@/lib/haptics';

type AppTheme = ReturnType<typeof useAppTheme>;

/** Shown after a stored session resumes silently, when the user has opted into
 * biometric re-auth (Account Settings). Requires Face ID/Touch ID before any
 * portal screen renders — "logout" falls back to the normal password login. */
export default function BiometricLockScreen() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const unlock = usePortalStore((s) => s.unlock);
  const logout = usePortalStore((s) => s.logout);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [faceId, setFaceId] = useState(true);

  async function attempt() {
    setChecking(true);
    setError('');
    try {
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      setFaceId(types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION));

      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        // Nothing to authenticate against on this device — don't strand the user.
        unlock();
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'أثبت هويتك للمتابعة',
        cancelLabel: 'إلغاء',
        disableDeviceFallback: false,
      });
      if (result.success) {
        success();
        unlock();
      } else {
        errorHaptic();
        setError('لم يتم التحقق من الهوية — حاول مرة أخرى');
      }
    } catch {
      errorHaptic();
      setError('تعذّر التحقق — حاول مرة أخرى');
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    attempt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Icon = faceId ? IconFaceId : IconFingerprint;

  return (
    <DeepSurface testID="lock-screen">
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Logo variant="symbol" tone="gold" height={72} style={styles.logo} />
        <Text style={styles.title}>الجلسة مقفلة</Text>
        <Text style={styles.sub}>تحقق من هويتك للمتابعة إلى حسابك</Text>

        <Pressable haptic="medium" style={styles.unlockBtn} onPress={attempt} disabled={checking} accessibilityRole="button">
          <Icon size={22} color={theme.burgundy[950]} />
          <Text style={styles.unlockText}>{checking ? 'جارٍ التحقق...' : 'فتح'}</Text>
        </Pressable>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable onPress={logout} hitSlop={10} style={{ marginTop: 24 }}>
          <Text style={styles.logoutLink}>تسجيل الخروج والدخول بكلمة المرور</Text>
        </Pressable>
      </View>
    </SafeAreaView>
    </DeepSurface>
  );
}

function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  return StyleSheet.create({
    safe: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 6 },
    logo: { marginBottom: 20 },
    title: { fontSize: 20, fontFamily: theme.fontExtraBold, color: g[50] },
    sub: { fontSize: 13, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)', marginBottom: 28, textAlign: 'center' },
    // Web NdButton variant="gold".
    unlockBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: g[400],
      borderRadius: 12, paddingHorizontal: 28, minHeight: 48,
    },
    unlockText: { fontSize: 15, fontFamily: theme.fontBold, color: theme.burgundy[950] },
    error: { fontSize: 12, fontFamily: theme.fontRegular, color: '#f3b4b4', marginTop: 14, textAlign: 'center' },
    logoutLink: { fontSize: 12, fontFamily: theme.fontRegular, color: 'rgba(218,200,163,0.75)', textDecorationLine: 'underline' },
  });
}
