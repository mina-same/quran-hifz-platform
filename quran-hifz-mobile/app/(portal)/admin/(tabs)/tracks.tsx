import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, View, RefreshControl, KeyboardAvoidingView, Platform } from 'react-native';
import {
  IconCalendarEvent,
  IconChevronLeft,
  IconChevronRight,
  IconSearchOff,
  IconX,
} from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import { SkeletonRows } from '@/components/ui/Skeleton';
import TrackStudentsPanel from '@/components/domain/TrackStudentsPanel';
import { useTracks, type Track } from '@/lib/queries/tracks';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePortalStore } from '@/lib/store/portalStore';
import { matchesGenderScope } from '@/lib/constants/genderScope';
import { STATUS_ORDER, PAGE_SIZE } from '@/components/domain/admin-tracks/helpers';
import { useTracksStyles } from '@/components/domain/admin-tracks/styles';
import Fab from '@/components/ui/list/Fab';
import TrackCard from '@/components/domain/admin-tracks/TrackCard';
import TracksFilterCard, { useTrackFilters } from '@/components/domain/admin-tracks/TracksFilterCard';
import DeleteTrackDialog from '@/components/domain/admin-tracks/DeleteTrackDialog';

export default function AdminTracks() {
  const theme = useAppTheme();
  const s = useTracksStyles();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const genderScope = usePortalStore((st) => st.genderScope);
  const readOnly = usePortalStore((st) => st.readOnly);
  const { data: allTracks = [], isLoading, isRefetching, refetch } = useTracks();
  const tracks = allTracks.filter((t) => matchesGenderScope(t.masjid, genderScope));
  const [studentsPanelId, setStudentsPanelId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  function openAdd() {
    router.push('/(portal)/admin/track-form' as any);
  }
  function openEdit(t: Track) {
    router.push({ pathname: '/(portal)/admin/track-form', params: { id: t._id } } as any);
  }

  const filters = useTrackFilters(tracks);
  const { q, filtered, masjidFilter, teacherFilter, typeFilter, modeFilter, statusFilter } = filters;

  /* ── pagination — over the status-ordered list, then grouped ── */
  const [page, setPage] = useState(1);
  const filterKey = [q, masjidFilter, teacherFilter, typeFilter, modeFilter, statusFilter].join('|');
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) { setLastFilterKey(filterKey); setPage(1); }

  const ordered = STATUS_ORDER.flatMap((st) => filtered.filter((t) => t.status === st));
  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const curPage = Math.min(page, pageCount);
  const pageRows = ordered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);
  function goToPage(p: number) {
    setPage(p);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }
  const countOf = (st: Track['status']) => filtered.filter((t) => t.status === st).length;

  function renderSection(status: Track['status'], label: string, color: string, dimmed?: boolean) {
    const list = pageRows.filter((t) => t.status === status);
    if (list.length === 0) return null;
    return (
      <View style={s.section}>
        <View style={s.sectionHead}>
          <View style={[s.sectionBar, { backgroundColor: color }]} />
          <Text style={s.sectionLabel}>{label}</Text>
          <View style={[s.sectionCount, { backgroundColor: theme.cardAlt }]}>
            <Text style={[s.sectionCountText, { color }]}>{countOf(status)}</Text>
          </View>
        </View>
        <View style={[s.sectionList, dimmed && s.dimmed]}>
          {list.map((t) => (
            <TrackCard
              key={t._id}
              t={t}
              theme={theme}
              s={s}
              readOnly={readOnly}
              onOpen={() => router.push({ pathname: '/(portal)/admin/track-detail', params: { id: t._id } } as any)}
              onManageStudents={() => setStudentsPanelId((cur) => (cur === t._id ? null : t._id))}
              onEdit={() => openEdit(t)}
              onDelete={() => setDeleteId(t._id)}
            >
              {studentsPanelId === t._id && (
                <View style={s.studentsPanel}>
                  <View style={s.panelHead}>
                    <Text style={s.panelTitle}>إدارة طلاب المسار</Text>
                    <Pressable hitSlop={10} onPress={() => setStudentsPanelId(null)}>
                      <IconX size={16} color={theme.textMuted} />
                    </Pressable>
                  </View>
                  <TrackStudentsPanel track={t} />
                  <Button label="إغلاق" variant="ghost" fullWidth onPress={() => setStudentsPanelId(null)} />
                </View>
              )}
            </TrackCard>
          ))}
        </View>
      </View>
    );
  }

  const pageFrom = ordered.length === 0 ? 0 : (curPage - 1) * PAGE_SIZE + 1;
  const pageTo = Math.min(curPage * PAGE_SIZE, ordered.length);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[theme.spinner]} tintColor={theme.spinner} />}
      >
        <Text style={s.pageTitle} accessibilityRole="header">المسارات</Text>

        {isLoading && <SkeletonRows count={4} />}

        {!isLoading && tracks.length === 0 && (
          <View style={s.emptyState}>
            <View style={s.emptyIcon}>
              <IconCalendarEvent size={30} color={theme.mode === 'dark' ? theme.greenLight : theme.green} />
            </View>
            <Text style={s.emptyTitle}>لا توجد مسارات بعد</Text>
            <Text style={s.emptySub}>أضف أول مسار</Text>
            {!readOnly && <Button label="+ مسار جديد" onPress={openAdd} />}
          </View>
        )}

        {!isLoading && tracks.length > 0 && (
          <TracksFilterCard f={filters} total={tracks.length} />
        )}

        {!isLoading && tracks.length > 0 && filtered.length === 0 && (
          <View style={s.noMatch}>
            <IconSearchOff size={28} color={theme.textMuted} />
            <Text style={s.mutedInline}>لا توجد مسارات مطابقة للبحث</Text>
          </View>
        )}

        {!isLoading && renderSection('active', 'المسارات النشطة', theme.mode === 'dark' ? theme.greenLight : theme.green)}
        {!isLoading && renderSection('upcoming', 'المسارات القادمة', theme.amber)}
        {!isLoading && renderSection('ended', 'المسارات المنتهية', theme.textMuted, true)}

        {!isLoading && pageCount > 1 && (
          <View style={s.pager}>
            <Pressable style={[s.pagerBtn, curPage <= 1 && s.dimmed]} disabled={curPage <= 1} onPress={() => goToPage(curPage - 1)}>
              <IconChevronRight size={18} color={theme.text} />
            </Pressable>
            <Text style={s.pagerInfo}>{pageFrom}–{pageTo} من {ordered.length}</Text>
            <Pressable style={[s.pagerBtn, curPage >= pageCount && s.dimmed]} disabled={curPage >= pageCount} onPress={() => goToPage(curPage + 1)}>
              <IconChevronLeft size={18} color={theme.text} />
            </Pressable>
          </View>
        )}
      </ScrollView>
      {!readOnly && <Fab label="مسار جديد" onPress={openAdd} />}
      </KeyboardAvoidingView>

      <DeleteTrackDialog tracks={tracks} deleteId={deleteId} onClose={() => setDeleteId(null)} />
    </SafeAreaView>
  );
}
