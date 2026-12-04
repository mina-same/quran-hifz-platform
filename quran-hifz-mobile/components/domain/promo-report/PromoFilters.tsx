import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { IconDownload } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import Pressable from '@/components/ui/Pressable';
import ScopeTabs from '@/components/ui/ScopeTabs';
import FilterChips from '@/components/ui/list/FilterChips';
import FormSelect from '@/components/forms/FormSelect';
import FormDatePicker from '@/components/forms/FormDatePicker';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { ADMIN_PERIOD_LABEL, type AdminRankPeriod } from '@/lib/queries/rankings';
import { textStart } from '@/lib/theme';

const PERIODS: AdminRankPeriod[] = ['week', 'month', 'lastMonth', 'all', 'custom'];
const fromIso = (iso: string) => new Date(`${iso}T12:00:00`);

type Opt = { value: string; label: string };

/**
 * «تقرير الإنجاز والتميّز» filters: title with a quiet export action, the
 * section switch, every period as a wrapping chip (none scrolled off-screen),
 * and the mosque / track pickers side by side.
 */
export default function PromoFilters(p: {
  sections: Opt[]; section: string; onSection: (v: string) => void;
  period: AdminRankPeriod; onPeriod: (v: AdminRankPeriod) => void;
  from: string; to: string; today: string; onFrom: (v: string) => void; onTo: (v: string) => void;
  masjidOptions: Opt[]; masjid: string; onMasjid: (v: string) => void;
  trackOptions: Opt[]; track: string; onTrack: (v: string) => void;
  onExport: () => void; exportDisabled: boolean; exporting: boolean;
}) {
  const theme = useAppTheme();
  const showMasjid = p.masjidOptions.length > 2;
  const showTrack = p.trackOptions.length > 2;

  return (
    <Card style={{ gap: 12 }}>
      <View style={s.head}>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: theme.text, fontFamily: theme.fontExtraBold }]}>تقرير الإنجاز والتميّز</Text>
          <Text style={[s.sub, { color: theme.textMuted, fontFamily: theme.fontRegular }]}>أوائل الطلاب والحلقات والمعلمين</Text>
        </View>
        <Pressable
          haptic="medium"
          accessibilityRole="button"
          accessibilityLabel="تحميل PDF"
          accessibilityState={{ disabled: p.exportDisabled, busy: p.exporting }}
          disabled={p.exportDisabled || p.exporting}
          onPress={p.onExport}
          style={[s.export, { borderColor: theme.border, backgroundColor: theme.card, opacity: p.exportDisabled ? 0.45 : 1 }]}
        >
          {p.exporting ? <ActivityIndicator size="small" color={theme.brand} /> : <IconDownload size={20} color={theme.brand} />}
        </Pressable>
      </View>

      {p.sections.length > 1 && <ScopeTabs options={p.sections} value={p.section} onChange={p.onSection} />}

      <FilterChips<AdminRankPeriod>
        wrap
        testID="promo-periods"
        value={p.period}
        onChange={p.onPeriod}
        options={PERIODS.map((id) => ({ id, label: ADMIN_PERIOD_LABEL[id] }))}
      />

      {p.period === 'custom' && (
        <View style={s.row}>
          <View style={s.col}>
            <Text style={[s.label, { color: theme.textMuted, fontFamily: theme.fontBold }]}>من</Text>
            <FormDatePicker value={p.from} onChange={(v) => v && p.onFrom(v)} maximumDate={fromIso(p.to)} title="من" />
          </View>
          <View style={s.col}>
            <Text style={[s.label, { color: theme.textMuted, fontFamily: theme.fontBold }]}>إلى</Text>
            <FormDatePicker value={p.to} onChange={(v) => v && p.onTo(v)} minimumDate={fromIso(p.from)} maximumDate={fromIso(p.today)} title="إلى" />
          </View>
        </View>
      )}

      {(showMasjid || showTrack) && (
        <View testID="promo-pickers" style={s.row}>
          {showMasjid && (
            <View style={s.col}>
              <FormSelect value={p.masjid} onChange={p.onMasjid} title="المسجد" options={p.masjidOptions} searchable />
            </View>
          )}
          {showTrack && (
            <View style={s.col}>
              <FormSelect value={p.track} onChange={p.onTrack} title="المسار" options={p.trackOptions} searchable />
            </View>
          )}
        </View>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 17, lineHeight: 26, textAlign: textStart },
  sub: { fontSize: 12, marginTop: 2, textAlign: textStart },
  export: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, minWidth: 0, gap: 6 },
  label: { fontSize: 12, textAlign: textStart },
});
