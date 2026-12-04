import PortalStack from '@/components/layout/PortalStack';

/** Student navigation: tabs at the root (./(tabs)), every other page pushed with a native header. */
const PAGES: Record<string, string> = {
  'homework': 'الواجب',
  'schedule': 'المواعيد',
  'points': 'نقاطي',
  'leaderboard': 'لوحة الشرف',
  'store': 'المكافآت',
  'tracks': 'مساري',
  'settings': 'الملف الشخصي',
};

export default function StudentStackLayout() {
  return <PortalStack pages={PAGES} />;
}
