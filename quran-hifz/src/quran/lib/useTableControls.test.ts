import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useTableControls } from "./useTableControls";

type Row = { id: number; name: string; city: string; score: number | null };

// 40 rows → 3 pages at the default page size of 15.
const ROWS: Row[] = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  name: i === 0 ? "أحمد" : `طالب ${i + 1}`,
  city: i % 2 ? "الرياض" : "جدة",
  score: i === 5 ? null : i,
}));

const OPTS = {
  search: (r: Row) => [r.name],
  sorters: { name: (r: Row) => r.name, score: (r: Row) => r.score },
  filters: { city: (r: Row, v: string) => r.city === v },
};

const setup = (rows = ROWS) => renderHook(({ rows }) => useTableControls(rows, OPTS), { initialProps: { rows } });

describe("useTableControls", () => {
  it("paginates 15 rows per page", () => {
    const { result } = setup();
    expect(result.current.pageRows).toHaveLength(15);
    act(() => result.current.setPage(3));
    expect(result.current.pageRows.map((r) => r.id)).toEqual([31, 32, 33, 34, 35, 36, 37, 38, 39, 40]);
  });

  it("searches Arabic-aware: «احمد» finds «أحمد»", () => {
    const { result } = setup();
    act(() => result.current.setQuery("احمد"));
    expect(result.current.rows.map((r) => r.id)).toEqual([1]);
    expect(result.current.total).toBe(1);
    expect(result.current.all).toBe(40);
  });

  it("applies a filter only when its value is non-empty", () => {
    const { result } = setup();
    act(() => result.current.setFilter("city", "جدة"));
    expect(result.current.total).toBe(20);
    act(() => result.current.setFilter("city", ""));
    expect(result.current.total).toBe(40);
  });

  it("toggleSort cycles asc → desc → off and puts empty values last", () => {
    const { result } = setup();
    act(() => result.current.toggleSort("score"));
    expect(result.current.sort).toEqual({ key: "score", dir: "asc" });
    expect(result.current.rows[0].score).toBe(0);
    expect(result.current.rows.at(-1)!.score).toBeNull();

    act(() => result.current.toggleSort("score"));
    expect(result.current.sort).toEqual({ key: "score", dir: "desc" });
    expect(result.current.rows[0].score).toBe(39);
    expect(result.current.rows.at(-1)!.score).toBeNull();

    act(() => result.current.toggleSort("score"));
    expect(result.current.sort).toBeNull();
    expect(result.current.rows[0].id).toBe(1);
  });

  it.each([
    ["setQuery", (t: ReturnType<typeof useTableControls<Row>>) => t.setQuery("طالب")],
    ["setFilter", (t: ReturnType<typeof useTableControls<Row>>) => t.setFilter("city", "جدة")],
    ["setSort", (t: ReturnType<typeof useTableControls<Row>>) => t.setSort({ key: "name", dir: "desc" })],
    ["toggleSort", (t: ReturnType<typeof useTableControls<Row>>) => t.toggleSort("name")],
    ["clearAll", (t: ReturnType<typeof useTableControls<Row>>) => t.clearAll()],
  ])("%s jumps back to page 1", (_, change) => {
    const { result } = setup();
    act(() => result.current.setPage(2));
    expect(result.current.page).toBe(2);
    act(() => change(result.current));
    expect(result.current.page).toBe(1);
  });

  it("resets the page in the same render as the change (no second render)", () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useTableControls(ROWS, OPTS);
    });
    act(() => result.current.setPage(2));
    renders = 0;
    act(() => result.current.setQuery("طالب"));
    expect(result.current.page).toBe(1);
    expect(renders).toBe(1);
  });

  it("clearAll empties the query and filters", () => {
    const { result } = setup();
    act(() => {
      result.current.setQuery("x");
      result.current.setFilter("city", "جدة");
    });
    expect(result.current.active).toBe(true);
    act(() => result.current.clearAll());
    expect(result.current.query).toBe("");
    expect(result.current.filterValues).toEqual({});
    expect(result.current.active).toBe(false);
  });

  it("clamps the page when rows shrink (e.g. after a refetch)", () => {
    const { result, rerender } = setup();
    act(() => result.current.setPage(3));
    rerender({ rows: ROWS.slice(0, 20) });
    expect(result.current.page).toBe(2);
  });
});
