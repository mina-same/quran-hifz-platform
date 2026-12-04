import { buildInbox, greeting } from './inbox';

const NONE = { absent: [], nearCapacity: [], excellent: [], reportMissing: [], gradeEdits: 0 };

describe('admin home inbox — what needs the admin today, most urgent first', () => {
  test('nothing pending → empty inbox', () => {
    expect(buildInbox({ alerts: NONE, kpis: [], unread: 0 })).toEqual([]);
  });

  test('orders items by urgency and links each to the page that resolves it', () => {
    const items = buildInbox({
      alerts: {
        ...NONE,
        reportMissing: ['الإتقان أ', 'التميز', 'الفجر', 'النور'],
        absent: [{ name: 'أحمد', pct: 40 }],
        gradeEdits: 2,
        nearCapacity: [{ title: 'التميز', pct: 95 }],
      },
      kpis: [{ _id: 'k', indicator: 'نسبة الحضور', status: 'below' }, { _id: 'k2', indicator: 'x', status: 'achieved' }] as never,
      unread: 25,
    });
    expect(items.map((i) => i.id)).toEqual(['reports', 'absent', 'kpis', 'edits', 'messages', 'capacity']);
    expect(items.map((i) => i.route)).toEqual([
      '/(portal)/admin/dailyreports', '/(portal)/admin/students', '/(portal)/admin/kpis',
      '/(portal)/admin/gradechanges', '/(portal)/admin/messages', '/(portal)/admin/tracks',
    ]);
    expect(items[0].title).toBe('٤ حلقات لم ترسل تقرير اليوم');
    expect(items[0].sub).toBe('الإتقان أ، التميز، الفجر و١ أخرى');
    expect(items[1].title).toBe('طالب واحد تجاوز غيابه ٢٥٪');
    expect(items[2].title).toBe('مؤشر واحد دون الهدف');
    expect(items[4].title).toBe('٢٥ رسالة غير مقروءة');
    expect(items[0].tone).toBe('red');
  });
});

test('greeting follows the time of day', () => {
  expect(greeting(new Date('2026-12-04T08:00:00'))).toBe('صباح الخير');
  expect(greeting(new Date('2026-12-04T19:00:00'))).toBe('مساء الخير');
});
