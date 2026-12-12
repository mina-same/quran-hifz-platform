import { useEffect, useState } from "react";
import type { SortDir, TableControls } from "./useTableControls";

/**
 * useTableControls for a table the SERVER searches, filters, sorts and pages
 * (quran-hifz-server/src/lib/listQuery.ts). Same state and the same object
 * shape, so TableToolbar / TableFilter / SortTh / Pagination work unchanged:
 *
 *   const ctl = useServerTableControls();
 *   const q = useStudentsPage({ ...ctl.params, scope });
 *   const t = ctl.withPage(q.data);
 *
 * `params` is the request: page, pageSize, q (debounced), sort, dir, f.<key>.
 */
export function useServerTableControls(opts: { pageSize?: number; debounceMs?: number } = {}) {
  const { pageSize = 15, debounceMs = 300 } = opts;
  const [query, setQueryState] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSortState] = useState<{ key: string; dir: SortDir } | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), debounceMs);
    return () => clearTimeout(id);
  }, [query, debounceMs]);

  // Back to page 1 whenever the result set changes shape (as useTableControls).
  const setQuery = (q: string) => {
    setQueryState(q);
    setPage(1);
  };
  const setSort = (s: { key: string; dir: SortDir } | null) => {
    setSortState(s);
    setPage(1);
  };

  const params: Record<string, string> = { page: String(page), pageSize: String(pageSize) };
  if (debounced.trim()) params.q = debounced;
  if (sort) {
    params.sort = sort.key;
    params.dir = sort.dir;
  }
  for (const [k, v] of Object.entries(filterValues)) if (v) params[`f.${k}`] = v;

  const controls = {
    query,
    setQuery,
    filterValues,
    setFilter: (key: string, value: string) => {
      setFilterValues((f) => ({ ...f, [key]: value }));
      setPage(1);
    },
    clearAll: () => {
      setQuery("");
      setFilterValues({});
    },
    active: !!query.trim() || Object.values(filterValues).some(Boolean),
    sort,
    setSort,
    toggleSort: (key: string) => {
      setSortState((s) =>
        s?.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null,
      );
      setPage(1);
    },
    page,
    setPage,
    pageSize,
  };

  return {
    params,
    /** Full TableControls once the server's page is in (empty while loading). */
    withPage<T>(res: { total: number; all: number; page: number; data: T[] } | undefined) {
      return {
        ...controls,
        total: res?.total ?? 0,
        all: res?.all ?? 0,
        rows: res?.data ?? [],
        pageRows: res?.data ?? [],
        // The server clamps an out-of-range page (e.g. after a delete); follow it.
        page: res && res.page !== page ? res.page : page,
      } satisfies Omit<TableControls, "rows" | "pageRows"> & { rows: T[]; pageRows: T[] };
    },
  };
}
