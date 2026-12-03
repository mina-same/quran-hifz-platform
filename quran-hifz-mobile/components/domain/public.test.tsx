import 'react-native-gesture-handler/jestSetup';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '@/app/index';
import OnboardingScreen from '@/app/onboarding';
import BiometricLockScreen from './BiometricLockScreen';
import ChildSelector from './ChildSelector';
import ParentChildPicker from './ParentChildPicker';
import { usePortalStore } from '@/lib/store/portalStore';
import { PORTAL_ROUTES } from '@/lib/constants/portals';
import { ApiError } from '@/lib/api';
import { buildTheme } from '@/lib/theme';
import type { ParentChild } from '@/lib/queries/parent';

const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush, back: jest.fn() }),
  Redirect: () => null,
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
jest.mock('expo-local-authentication', () => ({
  supportedAuthenticationTypesAsync: jest.fn(async () => []),
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
  authenticateAsync: jest.fn(async () => ({ success: false })),
  AuthenticationType: { FACIAL_RECOGNITION: 2 },
}));

const CHILDREN: ParentChild[] = [
  {
    _id: 'c1', name: 'عبدالله أحمد', path: 'حفظ كامل', attendancePct: 92.4, progressPct: 40, progressPages: 120,
    track: { _id: 't1', title: 'حلقة النور - جامع العماير', masjid: { name: 'جامع العماير' } },
  },
  { _id: 'c2', name: 'سارة أحمد', path: 'خمسة أجزاء', attendancePct: 80, progressPct: 10, progressPages: 20, track: 't2' },
];
jest.mock('@/lib/queries/parent', () => ({
  useParentChildren: () => ({ data: CHILDREN, isLoading: false, isError: false, error: null }),
}));

const t = buildTheme('light');
const bg = (el: { props: { style?: unknown } }) => (StyleSheet.flatten(el.props.style as object) as { backgroundColor?: string } | undefined)?.backgroundColor;

beforeEach(async () => {
  jest.clearAllMocks();
  await act(async () => usePortalStore.setState({ hasOnboarded: true, sessionExpired: false, themeMode: 'light', selectedChildId: null } as never));
});

describe('login (web NdLoginPage)', () => {
  test('shows the web copy: basmala, welcome, submit', async () => {
    await render(<LoginScreen />);
    expect(screen.getByText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')).toBeTruthy();
    expect(screen.getByText('مرحباً بك')).toBeTruthy();
    expect(screen.getByText('تسجيل الدخول')).toBeTruthy();
    expect(screen.getAllByTestId('arch-card').length).toBeGreaterThan(0);
    expect(screen.getByText('ليس لديك حساب؟ يُنشئه لك مشرف الحلقة أو إدارة الجمعية.')).toBeTruthy();
  });

  test('empty submit shows the Arabic field errors', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByText('تسجيل الدخول'));
    expect(await screen.findByText('البريد الإلكتروني مطلوب')).toBeTruthy();
    expect(screen.getByText('كلمة المرور مطلوبة')).toBeTruthy();
  });

  test('a rejected login shows the server message', async () => {
    const login = jest.fn(async () => { throw new ApiError(401, 'بيانات الدخول غير صحيحة'); });
    await act(async () => usePortalStore.setState({ login } as never));
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'a@b.co');
    await fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'secret1');
    await fireEvent.press(screen.getByText('تسجيل الدخول'));
    expect(await screen.findByText('بيانات الدخول غير صحيحة')).toBeTruthy();
    expect(login).toHaveBeenCalledWith('a@b.co', 'secret1');
  });

  test('a parent login opens the child picker; picking a child enters the parent portal', async () => {
    const login = jest.fn(async () => { usePortalStore.setState({ authUser: { role: 'parent', name: 'ولي' } } as never); });
    await act(async () => usePortalStore.setState({ login } as never));
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'p@b.co');
    await fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'secret1');
    await fireEvent.press(screen.getByText('تسجيل الدخول'));
    expect(await screen.findByText('اختر ابنك لمتابعة أدائه')).toBeTruthy();
    await fireEvent.press(screen.getByText('عبدالله أحمد'));
    expect(usePortalStore.getState().selectedChildId).toBe('c1');
    expect(mockReplace).toHaveBeenCalledWith(PORTAL_ROUTES.parent);
  });
});

test('ParentChildPicker card shows path, halqa · masjid and attendance like the web', async () => {
  await render(<ParentChildPicker onSelect={() => {}} />);
  expect(screen.getByText('حفظ كامل')).toBeTruthy();
  expect(screen.getByText('حلقة النور · جامع العماير')).toBeTruthy();
  expect(screen.getByText('٩٢٪')).toBeTruthy();
  expect(screen.getAllByTestId('avatar')).toHaveLength(2);
});

describe('onboarding (original three illustrated slides, new colors)', () => {
  test('three image slides with the original copy, then ابدأ الآن finishes', async () => {
    const completeOnboarding = jest.fn(async () => {});
    await act(async () => usePortalStore.setState({ completeOnboarding } as never));
    await render(<OnboardingScreen />);
    expect(screen.getByTestId('onboarding-image')).toBeTruthy();
    expect(screen.getByText(/حفظ القرآن الكريم/)).toBeTruthy();
    expect(screen.getByText('نساعدك على حفظ كتاب الله وتدبره خطوة بخطوة بإذن الله.')).toBeTruthy();
    await fireEvent.press(screen.getByText('التالي'));
    expect(screen.getByText(/متابعة يومية/)).toBeTruthy();
    expect(screen.getByText('خطط يومية مرنة، وإحصائيات تساعدك على الاستمرار وتحقيق أهدافك.')).toBeTruthy();
    await fireEvent.press(screen.getByText('التالي'));
    expect(screen.getByText(/اجعل القرآن/)).toBeTruthy();
    expect(screen.getByText('منصة تجمع لك الأدوات والمجتمع لتعيش رحلة حفظ مميزة.')).toBeTruthy();
    expect(screen.queryByText('بوابة الطالب')).toBeNull();
    await fireEvent.press(screen.getByText('ابدأ الآن'));
    expect(completeOnboarding).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
