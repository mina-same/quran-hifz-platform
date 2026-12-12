import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, View, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '@/components/ui/Text';
import Alert from '@/components/ui/Alert';
import Empty from '@/components/ui/Empty';
import type { DoodleName } from '@/components/brand/Doodle';
import { SkeletonRows } from '@/components/ui/Skeleton';
import SearchBar from './SearchBar';
import Fab from './Fab';
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type Props<T> = {
  /** Large page title — tab roots only; pushed pages get the native header. */
  title?: string;
  items: T[];
  keyOf: (item: T) => string;
  renderRow: (item: T, index: number) => ReactElement;
  /**
   * Pinned search, debounced (300ms). `matches` filters `items` on the device;
   * `onQuery` instead hands the text to the caller (server-side search).
   */
  search?: { placeholder: string; matches?: (item: T, q: string) => boolean; onQuery?: (q: string) => void };
  /** Server-paged lists: load the next page near the end, spinner while it loads. */
  onEndReached?: () => void;
  loadingMore?: boolean;
  /** Server-paged lists: rows before search/filters (decides empty vs no-match). */
  allCount?: number;
  /** Extra pinned controls under the search (e.g. FilterChips). */
  filters?: ReactNode;
  isLoading: boolean;
  isError?: boolean;
  errorText?: string;
  isRefetching?: boolean;
  onRefresh?: () => void;
  emptyTitle: string;
  emptyHint?: string;
  emptyDoodle?: DoodleName;
  noMatchTitle?: string;
  fab?: { label: string; onPress: () => void };
  /** Screen-level overlays (dialogs). */
  children?: ReactNode;
};

/**
 * The admin list pattern, shared by every list page: pinned search (+filters)
 * over a virtualised list of compact rows, pull-to-refresh, skeleton, error,
 * empty and no-match states, and a floating create button in thumb reach.
 */
export default function AdminList<T>(p: Props<T>) {
  const theme = useAppTheme();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim(), 300);
  const onQuery = p.search?.onQuery;
  useEffect(() => { onQuery?.(q); }, [q, onQuery]);
  const matches = p.search?.matches;
  const rows = matches && q ? p.items.filter((it) => matches(it, q)) : p.items;
  const isEmpty = (p.allCount ?? p.items.length) === 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={p.title ? ['top'] : []}>
      {(p.title || p.search || p.filters) && (
        <View style={styles.top}>
          {p.title ? <Text style={[styles.title, { color: theme.text, fontFamily: theme.fontExtraBold }]} accessibilityRole="header">{p.title}</Text> : null}
          {p.search ? <SearchBar value={search} onChangeText={setSearch} placeholder={p.search.placeholder} /> : null}
          {p.filters}
        </View>
      )}

      {p.isError && <View style={styles.pad}><Alert variant="error">{p.errorText ?? 'تعذّر تحميل البيانات'}</Alert></View>}

      {p.isLoading ? (
        <View style={styles.pad}><SkeletonRows count={8} /></View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={p.keyOf}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: p.fab ? 96 : 24 }}
          refreshControl={p.onRefresh ? <RefreshControl refreshing={!!p.isRefetching} onRefresh={p.onRefresh} colors={[theme.spinner]} tintColor={theme.spinner} /> : undefined}
          ListEmptyComponent={
            p.isError ? null : isEmpty
              ? <Empty title={p.emptyTitle} hint={p.emptyHint} doodle={p.emptyDoodle} />
              : <Empty title={p.noMatchTitle ?? 'لا توجد نتائج'} hint="جرّب كلمة أخرى" doodle="search" />
          }
          renderItem={({ item, index }) => p.renderRow(item, index)}
          onEndReached={p.onEndReached}
          onEndReachedThreshold={0.5}
          ListFooterComponent={p.loadingMore ? <ActivityIndicator style={styles.more} color={theme.spinner} /> : null}
        />
      )}

      {p.fab && <Fab label={p.fab.label} onPress={p.fab.onPress} />}
      {p.children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, gap: 10 },
  title: { fontSize: 24, lineHeight: 34 },
  pad: { paddingHorizontal: 16 },
  more: { paddingVertical: 16 },
});
