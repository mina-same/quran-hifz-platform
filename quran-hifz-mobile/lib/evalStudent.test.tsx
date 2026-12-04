import { evalStudentId } from './queries/evaluations';

test('evalStudentId: id string, populated object, or null for a deleted student (no crash)', () => {
  expect(evalStudentId({ student: 's1' } as never)).toBe('s1');
  expect(evalStudentId({ student: { _id: 's2', name: 'x' } } as never)).toBe('s2');
  expect(evalStudentId({ student: null } as never)).toBeUndefined();
});

describe('track detail daily-report prompt with a deleted student on the day', () => {
  const { render } = require('@testing-library/react-native');
  const { QueryClient, QueryClientProvider } = require('@tanstack/react-query');
  test('renders instead of crashing on student: null', async () => {
    jest.doMock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
    jest.doMock('@/lib/queries/evaluations', () => ({
      ...jest.requireActual('@/lib/queries/evaluations'),
      useEvaluations: () => ({ data: [{ _id: 'e1', student: null }, { _id: 'e2', student: 's1' }], isSuccess: true }),
    }));
    jest.doMock('@/lib/queries/dailyReports', () => ({ ...jest.requireActual('@/lib/queries/dailyReports'), useDailyReportDraft: () => ({ data: undefined }) }));
    const DailyReportPrompt = require('@/components/domain/DailyReportPrompt').default;
    await expect(render(
      <QueryClientProvider client={new QueryClient()}><DailyReportPrompt trackId="t" date="2026-12-04" studentIds={['s1', 's2']} /></QueryClientProvider>,
    )).resolves.toBeTruthy();
  });
});
