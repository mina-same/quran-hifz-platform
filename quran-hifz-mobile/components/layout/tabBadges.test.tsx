import { render } from '@testing-library/react-native';

const mockScreens: { name: string; options?: Record<string, unknown> }[] = [];
jest.mock('expo-router', () => {
  const C = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  C.Screen = ({ name, options }: { name: string; options?: Record<string, unknown> }) => { mockScreens.push({ name, options }); return null; };
  return { Tabs: C, Stack: C, useRouter: () => ({ push: jest.fn() }) };
});
jest.mock('@/components/layout/MoreSheet', () => () => null);
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
let mockPending: unknown[] = [];
jest.mock('@/lib/queries/homework', () => ({ useHomework: () => ({ data: mockPending }) }));

const badge = (name: string) => mockScreens.find((s) => s.name === name)?.options?.tabBarBadge;

beforeEach(() => { mockScreens.length = 0; });

test('teacher: homework badge = real pending count; no fixed «!» on attendance', async () => {
  mockPending = [{ _id: 'a' }, { _id: 'b' }];
  const Tabs = require('@/app/(portal)/teacher/(tabs)/_layout').default;
  await render(<Tabs />);
  expect(badge('homework')).toBe(2);
  expect(badge('attendance')).toBeUndefined();
});

test('teacher: nothing pending → no homework badge', async () => {
  mockPending = [];
  const Tabs = require('@/app/(portal)/teacher/(tabs)/_layout').default;
  await render(<Tabs />);
  expect(badge('homework')).toBeUndefined();
});

test('parent: no fixed «!» on the lessons tab', async () => {
  const Tabs = require('@/app/(portal)/parent/(tabs)/_layout').default;
  await render(<Tabs />);
  expect(badge('recordings')).toBeUndefined();
});
