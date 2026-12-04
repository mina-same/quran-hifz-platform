import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AdminMasajid from '@/app/(portal)/admin/masajid';
import { usePortalStore } from '@/lib/store/portalStore';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@/lib/queries/masajid', () => ({
  useMasajid: () => ({ data: [
    { _id: 'm1', name: 'جامع النور', location: 'العماير', gender: 'male', tracks: [{ _id: 't1' }, { _id: 't2' }] },
    { _id: 'm2', name: 'دار حفصة', location: 'العماير', gender: 'female', tracks: [] },
  ], isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() }),
  useDeleteMasjid: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

beforeEach(async () => {
  mockPush.mockClear();
  await act(async () => usePortalStore.setState({ readOnly: false, genderScope: 'all' } as never));
});

test('mosques: compact rows (location · halqas), gender chips, tap edits, FAB adds', async () => {
  await render(<AdminMasajid />);
  expect(screen.getByText('العماير · حلقتان')).toBeTruthy();
  expect(screen.getByText('بنين · ١')).toBeTruthy();
  await fireEvent.press(screen.getByText('بنات · ١'));
  expect(screen.queryByText('جامع النور')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /دار حفصة/ }));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(portal)/admin/masjid-form', params: { id: 'm2' } });
  await fireEvent.press(screen.getByLabelText('مسجد جديد'));
  expect(mockPush).toHaveBeenCalledWith('/(portal)/admin/masjid-form');
});
