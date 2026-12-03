import { StyleSheet } from 'react-native';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import ScreenHeader from './ScreenHeader';
import { useTabBarOptions } from './useTabBarOptions';
import MoreSheet, { MoreSheetFooter } from './MoreSheet';
import { PORTALS } from '@/lib/constants/portals';
import { usePortalStore } from '@/lib/store/portalStore';
import { buildTheme } from '@/lib/theme';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush, replace: mockReplace }),
}));
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const t = buildTheme('light');

beforeEach(() => jest.clearAllMocks());

test('ScreenHeader shows the title as an 18 extrabold heading', async () => {
  await render(<ScreenHeader title="نقاطي" />);
  const s = StyleSheet.flatten(screen.getByText('نقاطي').props.style);
  expect(s.fontSize).toBe(18);
  expect(s.fontFamily).toBe('Almarai_800ExtraBold');
  expect(screen.getByRole('header')).toBeTruthy();
});

test('ScreenHeader back button goes back', async () => {
  await render(<ScreenHeader title="تفاصيل" back />);
  await fireEvent.press(screen.getByLabelText('رجوع'));
  expect(mockBack).toHaveBeenCalled();
});

test('ScreenHeader has no back button unless asked', async () => {
  await render(<ScreenHeader title="لوحتي" />);
  expect(screen.queryByLabelText('رجوع')).toBeNull();
});

test('useTabBarOptions uses the brand for the active tab and the card for the bar', async () => {
  const { result } = await renderHook(() => useTabBarOptions());
  expect(result.current.tabBarActiveTintColor).toBe(t.brand);
  expect(result.current.tabBarInactiveTintColor).toBe(t.textMuted);
  expect((StyleSheet.flatten(result.current.tabBarStyle as object) as { backgroundColor?: string }).backgroundColor).toBe(t.card);
});

test('MoreSheet lists the hidden items under their web group titles, in order', async () => {
  await render(<MoreSheet visible onClose={() => {}} portal="teacher" hiddenIds={['plans', 'reports', 'messages', 'settings']} />);
  const expected = PORTALS.teacher.nav
    .filter((g) => g.items.some((i) => ['plans', 'reports', 'messages', 'settings'].includes(i.id)))
    .map((g) => g.group);
  expect(screen.getAllByTestId('more-group').map((g) => g.props.children)).toEqual(expected);
  expect(screen.getByText('الخطط القرآنية')).toBeTruthy();
  expect(screen.getByText('بوابة المعلم')).toBeTruthy();
});

test('MoreSheet row navigates to its screen', async () => {
  const onClose = jest.fn();
  await render(<MoreSheet visible onClose={onClose} portal="teacher" hiddenIds={['plans']} />);
  await fireEvent.press(screen.getByText('الخطط القرآنية'));
  expect(onClose).toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith('/(portal)/teacher/plans');
});

test('MoreSheet logout logs out and returns home', async () => {
  const logout = jest.fn();
  await act(async () => usePortalStore.setState({ logout } as never));
  const onClose = jest.fn();
  await render(<MoreSheetFooter onClose={onClose} />);
  await fireEvent.press(screen.getByLabelText('تسجيل الخروج'));
  expect(onClose).toHaveBeenCalled();
  expect(logout).toHaveBeenCalled();
  expect(mockReplace).toHaveBeenCalledWith('/');
});
