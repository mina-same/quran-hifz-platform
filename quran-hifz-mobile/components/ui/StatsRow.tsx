import { View, StyleSheet } from 'react-native';
import StatBox, { type StatBoxProps } from './StatBox';

interface Props {
  stats: StatBoxProps[];
}

/** Web NdStatsRow on a phone: a 2-column grid (a lone last stat spans the row). */
export default function StatsRow({ stats }: Props) {
  return (
    <View style={styles.grid}>
      {stats.map((s, i) => (
        <StatBox key={i} {...s} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});
