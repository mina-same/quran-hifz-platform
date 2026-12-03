import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import FormGroup from '@/components/forms/FormGroup';
import SurahAyahPicker from '@/components/domain/SurahAyahPicker';
import { isReversedRange, countRangeAyahs, pageRangeOfAyahRange, WEEK_DAYS } from '@/lib/quranRange';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { View } from 'react-native';
import { usePlanFormStyles } from './styles';
import type { PlanFormState } from './usePlanForm';

export default function SegmentCards({ pf }: { pf: PlanFormState }) {
  const s = usePlanFormStyles();
  const { form, toggleSegmentDay, updateSegment } = pf;
  return (
    <>
        {form.segments.map((seg) => {
          const segReversed = isReversedRange(seg.rangeStart, seg.rangeEnd);
          const segPages = pageRangeOfAyahRange(seg.rangeStart, seg.rangeEnd);
          return (
            <Card key={seg.type}>
              <CardHeader title={seg.type} />
              <FormGroup label="الأيام" required>
                <View style={s.chipRow}>
                  {WEEK_DAYS.map((d) => {
                    const mine = seg.days.includes(d);
                    return (
                      <Pressable
                        haptic="select"
                        key={d}
                        style={[s.chip, mine && s.chipActive]}
                        onPress={() => toggleSegmentDay(seg.type, d)}
                        accessibilityLabel={d}
                      >
                        <Text style={[s.chipText, mine && s.chipTextActive]}>{d}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </FormGroup>

              {!form.openWard && (<>
              <View style={{ height: 12 }} />
              <Text style={s.segRangeLabel}>نطاق {seg.type} (من - إلى)</Text>
              <FormGroup label="من">
                <SurahAyahPicker
                  value={seg.rangeStart}
                  onChange={(v) => updateSegment(seg.type, { rangeStart: v })}
                />
              </FormGroup>
              <View style={{ height: 12 }} />
              <FormGroup label="إلى">
                <SurahAyahPicker
                  value={seg.rangeEnd}
                  onChange={(v) => updateSegment(seg.type, { rangeEnd: v })}
                />
              </FormGroup>
              <View style={s.segInfo}>
                <Text style={s.segInfoText}>
                  عدد الآيات: {countRangeAyahs(seg.rangeStart, seg.rangeEnd)} — عدد الصفحات: {segPages.pageCount}
                  {' '}(صفحة {segPages.pageStart}{segPages.pageEnd !== segPages.pageStart ? ` إلى ${segPages.pageEnd}` : ''})
                </Text>
                {segReversed && (
                  <Text style={s.reverseHint}>⟲ نطاق بالعكس — من نهاية المصحف نحو البداية.</Text>
                )}
              </View>
              </>)}
            </Card>
          );
        })}
    </>
  );
}
