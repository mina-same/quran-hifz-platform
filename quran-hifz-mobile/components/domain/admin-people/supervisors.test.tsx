import { fireEvent, render, screen } from '@testing-library/react-native';
import AdminSupervisors from '@/app/(portal)/admin/supervisors';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@/components/ui/BottomSheet', () => ({ children, visible }: { children: React.ReactNode; visible: boolean }) => (visible ? <>{children}</> : null));
jest.mock('@/lib/queries/adminSupervisors', () => ({
  useAdminSupervisors: () => ({ data: [{ _id: 's1', name: 'مشرف البنين', email: 'boys@x.com', isActive: true, gender: 'male' }], isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() }),
  useCreateSupervisor: () => ({ mutateAsync: jest.fn(), isPending: false }),
  useDeleteSupervisor: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

test('supervisors: compact row (email under name, gender badge), FAB opens the add sheet', async () => {
  await render(<AdminSupervisors />);
  expect(screen.getByRole('button', { name: 'مشرف البنين، boys@x.com' })).toBeTruthy();
  expect(screen.getByText('بنين')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('إضافة مشرف'));
  expect(screen.getByText('إضافة مشرف جديد')).toBeTruthy();
});
