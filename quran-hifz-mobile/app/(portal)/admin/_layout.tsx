import { Stack } from 'expo-router';
import { useStackOptions } from '@/components/layout/useStackOptions';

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
  const options = useStackOptions();
  return (
    <Stack screenOptions={options}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {Object.entries(PAGES).map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title }} />
      ))}
      {Object.entries(FORMS).map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title, presentation: 'modal' }} />
      ))}
    </Stack>
  );
}
