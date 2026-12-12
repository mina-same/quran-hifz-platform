/**
 * Server-side twin of the web's `useTableControls` (quran-hifz/src/quran/lib/
 * useTableControls.ts): text search, filters, column sort and pagination,
 * applied in that order with the SAME normalisation and comparison, so a paged
 * list returns exactly the rows the client-side table showed. Keep the two in
 * step if either changes.
 */
export type SortValue = string | number | null | undefined;
export type SortDir = 'asc' | 'desc';

export type ListSpec<T> = {
  search?: (row: T) => SortValue[];
  sorters?: Record<string, (row: T) => SortValue>;
  filters?: Record<string, (row: T, value: string) => boolean>;
};

export type ListParams = {
  q: string;
  filters: Record<string, string>;
  sort: { key: string; dir: SortDir } | null;
  page: number;
  pageSize: number;
};

/** Lower-case and fold Arabic letter variants so «احمد» finds «أحمد». */
export function normalize(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '') // harakat + tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

/** `dir` applies to real values only: empty values stay last in both directions. */
function compare(a: SortValue, b: SortValue, dir: 1 | -1): number {
  const aNil = a == null || a === '';
  const bNil = b == null || b === '';
  if (aNil || bNil) return aNil === bNil ? 0 : aNil ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return (a - b) * dir;
  return String(a).localeCompare(String(b), 'ar', { numeric: true }) * dir;
}

/** Reads `page`, `pageSize` (≤100), `q`, `sort`, `dir` and `f.<key>` filters off a query string. */
export function parseListParams(query: Record<string, unknown>, filterKeys: string[], defaultPageSize = 15): ListParams {
  const num = (v: unknown, d: number) => (Number.isFinite(Number(v)) && Number(v) >= 1 ? Math.floor(Number(v)) : d);
  const filters: Record<string, string> = {};
  for (const k of filterKeys) {
    const v = query[`f.${k}`];
    if (typeof v === 'string' && v) filters[k] = v;
  }
  const key = typeof query.sort === 'string' ? query.sort : '';
  return {
    q: typeof query.q === 'string' ? query.q : '',
    filters,
    sort: key ? { key, dir: query.dir === 'desc' ? 'desc' : 'asc' } : null,
    page: num(query.page, 1),
    pageSize: Math.min(num(query.pageSize, defaultPageSize), 100),
  };
}

/** Search → filter → sort → page, exactly as useTableControls does. */
export function applyList<T>(rows: T[], spec: ListSpec<T>, p: ListParams) {
  const q = normalize(p.q);
  const filtered = rows.filter((r) => {
    if (q && spec.search && !spec.search(r).some((v) => v != null && normalize(String(v)).includes(q))) return false;
    for (const [key, pred] of Object.entries(spec.filters ?? {})) {
      const v = p.filters[key];
      if (v && !pred(r, v)) return false;
    }
    return true;
  });
  const get = p.sort && spec.sorters?.[p.sort.key];
  const sorted = get ? [...filtered].sort((a, b) => compare(get(a), get(b), p.sort!.dir === 'asc' ? 1 : -1)) : filtered;
  const pages = Math.max(1, Math.ceil(sorted.length / p.pageSize));
  const page = Math.min(p.page, pages); // like the hook's clamp to the last page
  return {
    total: sorted.length,
    all: rows.length,
    page,
    pageSize: p.pageSize,
    data: sorted.slice((page - 1) * p.pageSize, page * p.pageSize),
  };
}
