import { useRouter } from 'expo-router';
import { ScrollView, View, KeyboardAvoidingView, Platform } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconArrowRight } from '@tabler/icons-react-native';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePlanForm } from '@/components/domain/plan-form/usePlanForm';
import { usePlanFormStyles } from '@/components/domain/plan-form/styles';
import BasicsCard from '@/components/domain/plan-form/BasicsCard';
import RosterCard from '@/components/domain/plan-form/RosterCard';
import SegmentCards from '@/components/domain/plan-form/SegmentCards';
import HolidaysCard from '@/components/domain/plan-form/HolidaysCard';
import DurationCard from '@/components/domain/plan-form/DurationCard';
import RubricCard from '@/components/domain/plan-form/RubricCard';
import SchedulePreviewCard from '@/components/domain/plan-form/SchedulePreviewCard';

/** Create / edit / duplicate a Quran plan. Sections live in components/domain/plan-form/ (same split as the web). */
export default function TeacherPlanForm() {
  const theme = useAppTheme();
  const s = usePlanFormStyles();
  const router = useRouter();
  const pf = usePlanForm();
  const { isEdit, isDuplicate, formError, handleSubmit, isPending } = pf;

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <IconArrowRight size={22} color={theme.text} />
        </Pressable>
        <Text style={s.headerTitle}>{isEdit ? 'تعديل الخطة' : isDuplicate ? 'نسخ الخطة' : 'خطة قرآنية جديدة'}</Text>
        <View style={{ width: 22 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {!!formError && (
            <Alert variant="error">{formError}</Alert>
          )}

        <BasicsCard pf={pf} />
        <RosterCard pf={pf} />
        <SegmentCards pf={pf} />
        <HolidaysCard pf={pf} />
        <DurationCard pf={pf} />
        <RubricCard pf={pf} />
        <SchedulePreviewCard pf={pf} />

        <View style={s.rowGroup}>
          <View style={s.flex1}>
            <Button label={isPending ? 'جارٍ الحفظ...' : 'حفظ الخطة'} onPress={handleSubmit} disabled={isPending} fullWidth />
          </View>
          <Button label="إلغاء" variant="ghost" onPress={() => router.back()} />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
