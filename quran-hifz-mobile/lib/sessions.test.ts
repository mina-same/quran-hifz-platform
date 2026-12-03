import { activeDays, nextSessionDate, relativeDay, inDays, upcomingSessions } from './sessions';
import { computeJuzRows, computeJuzSummary, totalPctOf } from './studentReport';
import { juzFlatRange, fromFlatIndex } from './quranRange';
import type { QuranPlan } from './queries/quranPlan';

const DAY = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const plusDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const plan = (p: Partial<QuranPlan>) => ({ status: 'نشطة', days: [], holidays: [], ...p }) as unknown as QuranPlan;

describe('sessions (web lib/sessions.ts)', () => {
  test('relativeDay: today, tomorrow, after tomorrow, weekday', () => {
    expect(relativeDay(plusDays(0))).toBe('اليوم');
    expect(relativeDay(plusDays(1))).toBe('غداً');
    expect(relativeDay(plusDays(2))).toBe('بعد غد');
    expect(relativeDay(plusDays(4))).toBe(DAY[plusDays(4).getDay()]);
  });

  test('inDays counts in Arabic past two days', () => {
    expect(inDays(plusDays(5))).toBe('بعد ٥ أيام');
    expect(inDays(plusDays(12))).toBe('بعد ١٢ يوماً');
  });

  test('nextSessionDate picks the first active meeting day, skipping holidays and paused plans', () => {
    const tomorrow = plusDays(1);
    const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = DAY[plusDays(0).getDay()];
    const plans = [
      plan({ days: [today], holidays: [key(plusDays(0))] }),
      plan({ days: [DAY[tomorrow.getDay()]] }),
      plan({ status: 'متوقفة' as never, days: [today] }),
    ];
    expect(nextSessionDate(plans)?.toDateString()).toBe(tomorrow.toDateString());
    expect(upcomingSessions([], 3)).toEqual([]);
  });

  test('activeDays merges active plans only', () => {
    expect(activeDays([plan({ days: ['الأحد', 'الثلاثاء'] }), plan({ days: ['الثلاثاء'] }), plan({ status: 'مكتملة' as never, days: ['الجمعة'] })]))
      .toEqual(['الأحد', 'الثلاثاء']);
  });
});

describe('studentReport (web lib/studentReport.ts)', () => {
  test('a fully covered juz at 100% is done; a partial overlap is in progress', () => {
    const j1 = juzFlatRange(1);
    const j2 = juzFlatRange(2);
    const rows = computeJuzRows([
      { segments: [{ rangeStart: fromFlatIndex(j1.start), rangeEnd: fromFlatIndex(j1.end), progress: { percent: 100 } } as never] },
      { segments: [{ rangeStart: fromFlatIndex(j2.start), rangeEnd: fromFlatIndex(j2.start + 10), progress: { percent: 100 } } as never] },
    ]);
    expect(rows[0].status).toBe('مكتمل');
    expect(rows[1].status).toBe('قيد الحفظ');
    expect(rows[2].status).toBe('غير مخصص');
    expect(computeJuzSummary(rows)).toEqual({ done: 1, inProgress: 1, notAssigned: 28 });
  });

  test('open-ward spans count as memorised', () => {
    const j3 = juzFlatRange(3);
    expect(computeJuzRows([], [[j3.start, j3.end]])[2].status).toBe('مكتمل');
  });

  test('totalPctOf uses the evaluation max, default 10', () => {
    expect(totalPctOf({ total: 15, totalMax: 20 } as never)).toBe(75);
    expect(totalPctOf({ total: 8 } as never)).toBe(80);
  });
});
