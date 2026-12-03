import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { IconFilter, IconX } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Card from '@/components/ui/Card';
import FormInput from '@/components/forms/FormInput';
import FormSelect from '@/components/forms/FormSelect';
import { type Track } from '@/lib/queries/tracks';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { getTeacherId, getTeacherName, masjidNameOf, STATUS_LABEL, STATUS_ORDER } from './helpers';
import { useTracksStyles } from './styles';

/** Search + the web's filter set (masjid, teacher, type, mode, status). */
export function useTrackFilters(tracks: Track[]) {
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [masjidFilter, setMasjidFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modeFilter, setModeFilter] = useState<'' | 'online' | 'onsite'>('');
  const [statusFilter, setStatusFilter] = useState<'' | Track['status']>('');

  const options = useMemo(() => {
    const masajid = new Set<string>(), teachers = new Map<string, string>(), types = new Set<string>();
    for (const t of tracks) {
      const m = masjidNameOf(t);
      if (m) masajid.add(m);
      if (t.type) types.add(t.type);
      for (const tc of t.teachers) teachers.set(getTeacherId(tc), getTeacherName(tc));
    }
    const ar = (a: string, b: string) => a.localeCompare(b, 'ar');
    return {
      masajid: [...masajid].sort(ar),
      teachers: [...teachers].sort((a, b) => ar(a[1], b[1])),
      types: [...types].sort(ar),
    };
  }, [tracks]);

  const q = search.trim();
  const filtered = tracks.filter((t) =>
    (!q || [t.title, masjidNameOf(t), ...t.teachers.map(getTeacherName)].some((v) => v?.includes(q)))
    && (!masjidFilter || masjidNameOf(t) === masjidFilter)
    && (!teacherFilter || t.teachers.some((tc) => getTeacherId(tc) === teacherFilter))
    && (!typeFilter || t.type === typeFilter)
    && (!modeFilter || (modeFilter === 'online') === !!t.isOnline)
    && (!statusFilter || t.status === statusFilter));
  const isFiltered = !!(q || masjidFilter || teacherFilter || typeFilter || modeFilter || statusFilter);
  function clearFilters() {
    setSearch(''); setMasjidFilter(''); setTeacherFilter(''); setTypeFilter(''); setModeFilter(''); setStatusFilter('');
  }
  return {
    showFilters, setShowFilters, search, setSearch, masjidFilter, setMasjidFilter, teacherFilter, setTeacherFilter,
    typeFilter, setTypeFilter, modeFilter, setModeFilter, statusFilter, setStatusFilter,
    options, q, filtered, isFiltered, clearFilters,
  };
}

export type TrackFilters = ReturnType<typeof useTrackFilters>;

/** Web TracksFilterBar: search field, filter toggle, the filter sheet and «مسح». */
export default function TracksFilterCard({ f, total }: { f: TrackFilters; total: number }) {
  const theme = useAppTheme();
  const s = useTracksStyles();
  const {
    showFilters, setShowFilters, search, setSearch, masjidFilter, setMasjidFilter, teacherFilter, setTeacherFilter,
    typeFilter, setTypeFilter, modeFilter, setModeFilter, statusFilter, setStatusFilter, options, filtered, isFiltered, clearFilters,
  } = f;
  const tracks = { length: total };
  function chip(label: string, active: boolean, onPress: () => void) {
    return (
      <Pressable key={label} haptic="select" style={[s.filterChip, active && s.filterChipActive]} onPress={onPress}>
        <Text style={[s.filterChipText, active && s.filterChipTextActive]}>{label}</Text>
      </Pressable>
    );
  }

  return (
          <Card>
            <View style={s.searchRow}>
              <View style={s.flex1}>
                <FormInput placeholder="ابحث باسم المسار أو المسجد أو المعلم..." value={search} onChangeText={setSearch} />
              </View>
              <Pressable
                haptic="select"
                style={[s.filterToggle, showFilters && s.filterChipActive]}
                onPress={() => setShowFilters((o) => !o)}
              >
                <IconFilter size={18} color={showFilters ? theme.tone.green.text : theme.textMuted} />
              </Pressable>
            </View>

            {showFilters && (
              <View style={s.filters}>
                <FormSelect
                  value={masjidFilter}
                  onChange={setMasjidFilter}
                  options={[{ value: '', label: 'كل المساجد' }, ...options.masajid.map((m) => ({ value: m, label: m }))]}
                  placeholder="كل المساجد"
                  title="تصفية حسب المسجد"
                />
                <FormSelect
                  value={teacherFilter}
                  onChange={setTeacherFilter}
                  options={[{ value: '', label: 'كل المعلمين' }, ...options.teachers.map(([id, name]) => ({ value: id, label: name }))]}
                  placeholder="كل المعلمين"
                  title="تصفية حسب المعلم"
                  searchable
                />
                <FormSelect
                  value={typeFilter}
                  onChange={setTypeFilter}
                  options={[{ value: '', label: 'كل الأنواع' }, ...options.types.map((ty) => ({ value: ty, label: ty }))]}
                  placeholder="كل الأنواع"
                  title="تصفية حسب النوع"
                />
                <View style={s.chipRow}>
                  {chip('حضوري وأونلاين', modeFilter === '', () => setModeFilter(''))}
                  {chip('حضوري', modeFilter === 'onsite', () => setModeFilter('onsite'))}
                  {chip('أونلاين', modeFilter === 'online', () => setModeFilter('online'))}
                </View>
                <View style={s.chipRow}>
                  {chip('كل الحالات', statusFilter === '', () => setStatusFilter(''))}
                  {STATUS_ORDER.map((st) => chip(STATUS_LABEL[st], statusFilter === st, () => setStatusFilter(st)))}
                </View>
              </View>
            )}

            {isFiltered && (
              <Pressable haptic="select" style={s.clearBtn} onPress={clearFilters}>
                <IconX size={14} color={theme.textMuted} />
                <Text style={s.clearText}>مسح ({filtered.length} من {tracks.length})</Text>
              </Pressable>
            )}
          </Card>
  );
}
