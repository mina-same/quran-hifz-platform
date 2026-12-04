import PortalStack from '@/components/layout/PortalStack';

/** Parent navigation: tabs at the root (./(tabs)), every other page pushed with a native header. */
const PAGES: Record<string, string> = {
  'attendance': 'الحضور',
  'homework_view': 'واجبات ابني',
  'thread': 'محادثة',
};

export default function ParentStackLayout() {
  return <PortalStack pages={PAGES} />;
}
