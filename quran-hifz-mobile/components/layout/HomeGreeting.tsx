import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import { greeting } from '@/components/domain/admin-home/inbox';
import { hijriAr, weekdayAr } from '@/components/domain/daily-report/text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { todayIso } from '@/lib/date';
import { textStart } from '@/lib/theme';

/**
 * Home-screen header for every portal: time-of-day greeting, the user's name
 * as a large title on the page background, then weekday · Hijri date.
 * No bar, border or icon chip — a mobile home, not a web top bar.
 */
export default function HomeGreeting({ name, trailing }: { name: string; trailing?: React.ReactNode }) {
  const theme = useAppTheme();
  const today = todayIso();
  return (
    <View style={s.row}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[s.hello, { color: theme.textMuted, fontFamily: theme.fontRegular }]}>{greeting()}</Text>
        <Text accessibilityRole="header" style={[s.name, { color: theme.text, fontFamily: theme.fontExtraBold }]} numberOfLines={1}>{name}</Text>
        <Text style={[s.date, { color: theme.textMuted, fontFamily: theme.fontRegular }]}>{`${weekdayAr(today)} · ${hijriAr(today)} هـ`}</Text>
      </View>
      {trailing}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { fontSize: 13, textAlign: textStart },
  name: { fontSize: 24, lineHeight: 34, textAlign: textStart },
  date: { fontSize: 12, marginTop: 2, textAlign: textStart },
});
