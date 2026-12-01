import type { Dispatch, SetStateAction } from "react";
import type { Track } from "../../../api/tracks";
import { NdButton, NdCombobox, NdIconInput, NdSelect } from "@/redesign/components";
import { ALL, FILTER_CELL } from "./helpers";

export function TracksFilterBar({
  search,
  setSearch,
  masjidFilter,
  setMasjidFilter,
  teacherFilter,
  setTeacherFilter,
  typeFilter,
  setTypeFilter,
  modeFilter,
  setModeFilter,
  statusFilter,
  setStatusFilter,
  options,
  isFiltered,
  clearFilters,
  filtered,
  tracks,
}: {
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  masjidFilter: string;
  setMasjidFilter: Dispatch<SetStateAction<string>>;
  teacherFilter: string;
  setTeacherFilter: Dispatch<SetStateAction<string>>;
  typeFilter: string;
  setTypeFilter: Dispatch<SetStateAction<string>>;
  modeFilter: "" | "online" | "onsite";
  setModeFilter: Dispatch<SetStateAction<"" | "online" | "onsite">>;
  statusFilter: "" | Track["status"];
  setStatusFilter: Dispatch<SetStateAction<"" | Track["status"]>>;
  options: { masajid: string[]; teachers: [string, string][]; types: string[] };
  isFiltered: boolean;
  clearFilters: () => void;
  filtered: Track[];
  tracks: Track[];
}) {
  return (
    <div className="grid grid-cols-2 items-center gap-2 rounded-2xl border border-border bg-card p-2.5 sm:flex sm:flex-wrap">
      <div className="col-span-2 min-w-0 sm:flex-[1_1_220px]">
        <NdIconInput
          icon="ti-search"
          className="w-full"
          placeholder="ابحث باسم المسار أو المسجد أو المعلم..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="بحث في المسارات"
        />
      </div>
      <div className={FILTER_CELL} aria-label="تصفية حسب المسجد">
        <NdCombobox
          value={masjidFilter}
          onChange={setMasjidFilter}
          placeholder="كل المساجد"
          options={[
            { value: "", label: "كل المساجد" },
            ...options.masajid.map((m) => ({ value: m, label: m })),
          ]}
        />
      </div>
      <div className={FILTER_CELL} aria-label="تصفية حسب المعلم">
        <NdCombobox
          value={teacherFilter}
          onChange={setTeacherFilter}
          placeholder="كل المعلمين"
          options={[
            { value: "", label: "كل المعلمين" },
            ...options.teachers.map(([id, name]) => ({ value: id, label: name })),
          ]}
        />
      </div>
      <div className={FILTER_CELL} aria-label="تصفية حسب النوع">
        <NdCombobox
          value={typeFilter}
          onChange={setTypeFilter}
          placeholder="كل الأنواع"
          options={[
            { value: "", label: "كل الأنواع" },
            ...options.types.map((ty) => ({ value: ty, label: ty })),
          ]}
        />
      </div>
      <div className={FILTER_CELL} aria-label="حضوري أو أونلاين">
        <NdSelect
          value={modeFilter || ALL}
          onChange={(v) => setModeFilter((v === ALL ? "" : v) as typeof modeFilter)}
          options={[
            { value: ALL, label: "حضوري وأونلاين" },
            { value: "onsite", label: "حضوري" },
            { value: "online", label: "أونلاين" },
          ]}
        />
      </div>
      <div className={FILTER_CELL} aria-label="تصفية حسب الحالة">
        <NdSelect
          value={statusFilter || ALL}
          onChange={(v) => setStatusFilter((v === ALL ? "" : v) as typeof statusFilter)}
          options={[
            { value: ALL, label: "كل الحالات" },
            { value: "active", label: "نشط" },
            { value: "upcoming", label: "قادم" },
            { value: "ended", label: "منتهي" },
          ]}
        />
      </div>
      {isFiltered && (
        <NdButton
          variant="ghost"
          icon="ti-x"
          className="col-span-2 sm:col-span-1"
          onClick={clearFilters}
        >
          مسح ({filtered.length} من {tracks.length})
        </NdButton>
      )}
    </div>
  );
}
