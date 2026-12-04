import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AdminParents from '@/app/(portal)/admin/parents';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@/components/ui/BottomSheet', () => ({ children, visible }: { children: React.ReactNode; visible: boolean }) => (visible ? <>{children}</> : null));
const m = () => ({ mutateAsync: jest.fn(), isPending: false });
jest.mock('@/lib/queries/adminParents', () => ({
  useAdminParents: () => ({ data: [
    { _id: 'p1', name: 'جاسر عايض', email: 'jasser@x.com', isActive: true, children: [{ _id: 's1', name: 'عايض جاسر عايض', path: '' }, { _id: 's2', name: 'فجحان جاسر', path: '' }] },
    { _id: 'p2', name: 'حزام عبدالله', email: 'hazzam@x.com', isActive: false, children: [] },
  ], isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() }),
  useCreateParent: m, useUpdateParent: m, useLinkChild: m, useUnlinkChild: m,
}));
jest.mock('@/lib/queries/students', () => ({ useStudents: () => ({ data: [], isRefetching: false, refetch: jest.fn() }) }));

beforeEach(async () => { await act(async () => usePortalStore.setState({ readOnly: false } as never)); });

test('parents: one compact row each (children in the subtitle), tap opens the children sheet', async () => {
  await render(<AdminParents />);
  expect(screen.getByText('الأبناء: عايض، فجحان')).toBeTruthy();
  expect(screen.getByText('لا يوجد أبناء مرتبطون')).toBeTruthy();
  expect(screen.getByText('غير نشط')).toBeTruthy();
  expect(screen.queryByText('ربط')).toBeNull(); // no per-row buttons
  await fireEvent.press(screen.getByRole('button', { name: /جاسر عايض/ }));
  expect(screen.getByLabelText('إلغاء ربط عايض جاسر عايض')).toBeTruthy();
});
