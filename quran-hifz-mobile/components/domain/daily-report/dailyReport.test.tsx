import { render, screen } from '@testing-library/react-native';
import {
  reportText, combinedReportText, reportSheetHtml, combinedSheetHtml, reportFileName,
  DailyReportCard, DailyReportCombinedCard, ReportChangesBox, REPORT_CLOSING,
} from '@/components/domain/DailyReportCard';
import type { DailyReport } from '@/lib/queries/dailyReports';

jest.mock('@/lib/pdf', () => ({ sharePdf: jest.fn(), esc: (s: string) => s }));

const R: DailyReport = {
  track: 't1', date: '2026-11-20', trackTitle: 'حلقة النور', masjidName: 'جامع العماير', teacherName: 'أ. سالم',
  struggling: [{ student: 's1', name: 'أحمد', area: 'الملك ١-٥', note: 'تكرار' }],
  absent: [{ student: 's2', name: 'خالد' }],
  excused: [],
  presentCount: 8, totalCount: 10, notes: 'تأخر بعض الطلاب',
};

test('text + html builders are unchanged', () => {
  expect(reportText(R)).toMatchSnapshot();
  expect(combinedReportText('أ. سالم', '2026-11-20', [R, { ...R, trackTitle: 'حلقة الفجر' }], ['حلقة العصر'])).toMatchSnapshot();
  expect(reportSheetHtml(R)).toMatchSnapshot();
  expect(combinedSheetHtml('أ. سالم', '2026-11-20', [R], ['حلقة العصر'])).toMatchSnapshot();
  expect(reportFileName(R)).toMatchSnapshot();
  expect(reportText(R)).toContain(REPORT_CLOSING);
});

test('card renders sheet sections + actions; combined card lists halqas', async () => {
  await render(<DailyReportCard report={R} />);
  for (const t of ['أحمد', 'خالد', 'نسخ النص', 'واتساب', 'تحميل PDF']) expect(screen.getAllByText(new RegExp(t)).length).toBeGreaterThan(0);
  await render(<DailyReportCombinedCard teacher="أ. سالم" date="2026-11-20" reports={[R]} pending={['حلقة العصر']} />);
  expect(screen.getAllByText(/حلقة العصر/).length).toBeGreaterThan(0);
});

test('changes box lists added/removed/changed', async () => {
  await render(<ReportChangesBox changes={{ sections: [{ key: 'absent', added: ['سعد'], removed: ['خالد'], changed: [{ name: 'أحمد', from: '2.5', to: '4' }] }], present: { from: 8, to: 9 } }} />);
  expect(screen.getByText('عُدّلت التقييمات أو الحضور بعد إرسال التقرير')).toBeTruthy();
  expect(screen.getByText(/أُضيف سعد/)).toBeTruthy();
  expect(screen.getByText(/خرج خالد/)).toBeTruthy();
});
