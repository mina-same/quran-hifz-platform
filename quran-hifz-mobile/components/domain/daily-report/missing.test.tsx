import { render, screen } from '@testing-library/react-native';
import { groupMissingByMasjid } from './missing';
import MessagesScreen from '@/components/domain/MessagesScreen';

jest.mock('@/lib/queries/messages', () => ({
  useMessages: () => ({ data: [{ _id: 'm', senderRole: 'system', senderName: 'مدير النظام', senderInitials: 'م', body: 'x', createdAt: '2026-12-01' }], isLoading: false, isRefetching: false, refetch: jest.fn() }),
  useMarkRead: () => ({ mutate: jest.fn() }),
}));

test('unsent reports group by masjid with short halqa names, biggest group first', () => {
  expect(groupMissingByMasjid([
    { title: 'الإتقان ب - دار حفصة', masjid: 'دار حفصة' },
    { title: 'التميز', masjid: 'جامع النور' },
    { title: 'التميز - دار حفصة', masjid: 'دار حفصة' },
  ])).toEqual([
    { masjid: 'دار حفصة', halqas: ['الإتقان ب', 'التميز'] },
    { masjid: 'جامع النور', halqas: ['التميز'] },
  ]);
});

test('system messages are labelled in Arabic, not «system»', async () => {
  await render(<MessagesScreen />);
  expect(screen.getByText('النظام')).toBeTruthy();
  expect(screen.queryByText('system')).toBeNull();
});
