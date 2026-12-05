import { render } from '@testing-library/react-native';

/* Capture what the admin layouts declare, without mounting a navigator. */
const mockScreens: { nav: string; name: string; options?: Record<string, unknown> }[] = [];
jest.mock('expo-router', () => {
  const make = (nav: string) => {
    const C = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
    C.Screen = ({ name, options }: { name: string; options?: Record<string, unknown> }) => {
      mockScreens.push({ nav, name, options });
      return null;
    };
    return C;
  };
  return { Stack: make('stack'), Tabs: make('tabs'), useRouter: () => ({ push: jest.fn() }) };
});
jest.mock('@/components/layout/MoreSheet', () => () => null);
jest.mock('@/lib/queries/homework', () => ({ useHomework: () => ({ data: [] }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

beforeEach(() => { mockScreens.length = 0; });

test('admin = a native Stack: the tab group + every sub-page pushed with a titled header', async () => {
  const AdminStack = require('@/app/(portal)/admin/_layout').default;
  await render(<AdminStack />);
  const stack = mockScreens.filter((s) => s.nav === 'stack');
  expect(stack.find((s) => s.name === '(tabs)')?.options?.headerShown).toBe(false);
  for (const page of ['teachers', 'parents', 'masajid', 'supervisors', 'messages', 'dailyreports', 'gradechanges', 'kpis', 'track-detail']) {
    const s = stack.find((x) => x.name === page);
    expect(s).toBeTruthy();
    expect(typeof s!.options!.title).toBe('string');
  }
  for (const form of ['register', 'student-form', 'teacher-form', 'masjid-form', 'track-form', 'plan-form']) {
    expect(stack.find((x) => x.name === form)?.options).toMatchObject({ presentation: 'modal', headerShown: false }); // FormPage draws its own header
  }
});

test('admin tab bar has exactly 5 tabs: home, students, tracks, reports, more', async () => {
  const AdminTabs = require('@/app/(portal)/admin/(tabs)/_layout').default;
  await render(<AdminTabs />);
  const tabs = mockScreens.filter((s) => s.nav === 'tabs');
  expect(tabs.map((t) => t.name)).toEqual(['dashboard', 'students', 'tracks', 'reports', 'more']);
  expect(tabs[0].options!.title).toBe('الرئيسية');
});

describe.each([
  ['student', ['homework', 'schedule', 'points', 'leaderboard', 'store', 'tracks', 'settings'], []],
  ['teacher', ['plans', 'plan-detail', 'reports', 'recordlesson', 'grouphomework', 'track-detail', 'dailyreport', 'messages', 'thread', 'settings', 'students'], ['plan-form']],
  ['parent', ['homework_view', 'thread'], []],
])('%s portal = native Stack over ≤5 tabs', (portal, pages, forms) => {
  test('sub-pages pushed with titles; forms as sheets; tab bar ≤ 5', async () => {
    const PortalStackLayout = require(`@/app/(portal)/${portal}/_layout`).default;
    await render(<PortalStackLayout />);
    const stack = mockScreens.filter((s) => s.nav === 'stack');
    expect(stack.find((s) => s.name === '(tabs)')?.options?.headerShown).toBe(false);
    for (const page of pages) expect(typeof stack.find((x) => x.name === page)?.options?.title).toBe('string');
    for (const form of forms) expect(stack.find((x) => x.name === form)?.options?.presentation).toBe('modal');
    mockScreens.length = 0;
    const Tabs = require(`@/app/(portal)/${portal}/(tabs)/_layout`).default;
    await render(<Tabs />);
    const tabs = mockScreens.filter((s) => s.nav === 'tabs');
    expect(tabs.length).toBeLessThanOrEqual(5);
    expect(tabs.filter((t) => (t.options as { href?: unknown } | undefined)?.href === null)).toEqual([]);
  });
});
