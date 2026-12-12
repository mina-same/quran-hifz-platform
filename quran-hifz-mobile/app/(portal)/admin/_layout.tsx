import PortalStack from '@/components/layout/PortalStack';

/**
 * Admin (and supervisor) navigation: the 5-tab group at the root, every other
 * page pushed on top with a native header — so back, the iOS edge-swipe and the
 * slide transition all work. Create/edit forms open as sheets (swipe down to close).
 */
const PAGES: Record<string, string> = {
  teachers: 'المعلمون',
  parents: 'أولياء الأمور',
  masajid: 'المساجد والدور النسائية',
  supervisors: 'المشرفون',
  messages: 'الرسائل',
  dailyreports: 'التقارير اليومية',
  gradechanges: 'سجل تعديل الدرجات',
  drafts: 'المسودات',
  kpis: 'مؤشرات الأداء',
  'track-detail': 'تفاصيل المسار',
};

const FORMS: Record<string, string> = {
  register: 'تسجيل طالب',
  'student-form': 'بيانات الطالب',
  'teacher-form': 'بيانات المعلم',
  'masjid-form': 'بيانات المسجد',
  'track-form': 'بيانات المسار',
  'plan-form': 'خطة الحفظ',
};

export default function AdminStackLayout() {
  return <PortalStack pages={PAGES} forms={FORMS} />;
}
