import PortalStack from '@/components/layout/PortalStack';

/** Teacher navigation: tabs at the root (./(tabs)), every other page pushed with a native header. */
const PAGES: Record<string, string> = {
  'plans': 'الخطط القرآنية',
  'plan-detail': 'تفاصيل الخطة',
  'reports': 'التقارير',
  'recordlesson': 'سجّل درس المسار',
  'grouphomework': 'واجبات المسار',
  'track-detail': 'تفاصيل المسار',
  'dailyreport': 'التقرير اليومي',
  'messages': 'الرسائل',
  'thread': 'محادثة',
  'settings': 'الملف الشخصي',
  'students': 'طلابي',
};

const FORMS: Record<string, string> = {
  'plan-form': 'خطة حفظ',
};

export default function TeacherStackLayout() {
  return <PortalStack pages={PAGES} forms={FORMS} />;
}
