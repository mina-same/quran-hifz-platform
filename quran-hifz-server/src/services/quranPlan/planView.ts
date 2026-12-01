import { QuranPlan } from '../../models/QuranPlan.model';
import {
  computeTodayAssignment, computePlanProgress, computeJuzProgress, computeScheduleBreakdown,
  pageRangeOfAyahRange, segmentOccurrenceCounts, unionDays, computeOpenScheduleDates, dateKey,
  type PlanSegmentInput, type MultiPlanInput,
} from '../../lib/quranRange';
import type { IPlanSegment, IQuranPlan } from '../../models/QuranPlan.model';

/**
 * A plan's segments, migrating a legacy single-track document on the fly.
 *
 * Documents written before segments existed carry `type`/`days`/`rangeStart`/
 * `rangeEnd`/`schedule` at the top level. They are never rewritten in place —
 * every read path funnels through here, so the rest of the codebase only ever
 * sees the segment shape and no downtime migration is needed.
 */
export function normalizePlanSegments(plan: IQuranPlan): IPlanSegment[] {
  if (plan.segments && plan.segments.length > 0) return plan.segments;
  if (!plan.type || !plan.days || !plan.rangeStart || !plan.rangeEnd) return [];
  return [{
    type:       plan.type,
    days:       plan.days,
    rangeStart: plan.rangeStart,
    rangeEnd:   plan.rangeEnd,
    schedule:   plan.schedule ?? [],
  }];
}

/**
 * Shapes a plan for the wire: each segment carries its own live-or-frozen
 * schedule and progress, and the plan carries rollups across all of them.
 *
 * The rollups (`todayAssignment`, `progress`, `schedule`, `days`, `type`) are
 * deliberately kept at the top level even though the data is now per-segment:
 * roughly twenty read-only screens across the two clients render those fields
 * as a label or a bar, and keeping them meaningful means those screens need no
 * change. Screens that actually schedule read `segments` instead.
 */
export function withPlanComputed(plan: InstanceType<typeof QuranPlan>) {
  const obj = plan.toObject();
  // Read segments off the already-plain `obj`, never the live document —
  // spreading a Mongoose subdocument (each segment, each schedule entry)
  // drops its real field values (occurrenceIndex, surahStart, ...), leaving
  // them `undefined` on the wire. See the studentPlanReflow.ts precedent.
  const segments = normalizePlanSegments(obj);

  const window: Omit<MultiPlanInput, 'segments'> = {
    startDate:       plan.startDate,
    holidays:        plan.holidays,
    endType:         plan.endType,
    activeDaysCount: plan.activeDaysCount,
    endDate:         plan.endDate,
  };

  // Open-ward plan: no range, no slice — just which types are due on which
  // days. Range-derived fields are null so no client can mistake them for a
  // real ward; what was actually memorized lives in OpenWardEntry.
  if (obj.openWard) {
    const openInputs: PlanSegmentInput[] = segments.map((s) => ({ type: s.type, days: s.days }));
    const openSchedule = computeOpenScheduleDates({ ...window, segments: openInputs });
    const todayKey = dateKey(new Date());
    const shaped = segments.map((seg) => {
      const schedule = openSchedule.filter((e) => e.type === seg.type);
      const done = schedule.filter((e) => e.date.slice(0, 10) <= todayKey).length;
      return {
        type: seg.type,
        days: seg.days,
        rangeStart: null,
        rangeEnd: null,
        todayAssignment: schedule.some((e) => e.date.slice(0, 10) === todayKey)
          ? { type: seg.type, open: true as const } : null,
        progress: schedule.length > 0
          ? { completed: done, total: schedule.length, percent: Math.round((done / schedule.length) * 100) }
          : null,
        juzProgress: null,
        pageRange: null,
        schedule,
        scheduleIsPersisted: false,
      };
    });
    const todayAssignments = shaped.map((s) => s.todayAssignment).filter((a): a is NonNullable<typeof a> => a != null);
    const dates = Array.from(new Set(openSchedule.map((e) => e.date))).sort();
    const completedDays = dates.filter((d) => d.slice(0, 10) <= todayKey).length;
    return {
      ...obj,
      openWard: true,
      segments: shaped,
      types: shaped.map((s) => s.type),
      type: todayAssignments[0]?.type ?? shaped[0]?.type ?? plan.type,
      days: unionDays(openInputs),
      todayAssignment: todayAssignments[0] ?? null,
      todayAssignments,
      progress: dates.length > 0
        ? { completed: completedDays, total: dates.length, percent: Math.round((completedDays / dates.length) * 100) }
        : null,
      juzProgress: null,
      pageRange: null,
      schedule: openSchedule,
      scheduleIsPersisted: false,
    };
  }

  const segmentInputs: PlanSegmentInput[] = segments.map((s) => ({
    type: s.type, days: s.days, rangeStart: s.rangeStart, rangeEnd: s.rangeEnd,
  }));
  const counts = segmentOccurrenceCounts({ ...window, segments: segmentInputs });

  const shaped = segments.map((seg) => {
    // Pin the occurrence count from the SHARED window so this segment's walk
    // stops where the plan says it should, not where its own days run out.
    const scheduleInput = {
      days: seg.days, startDate: plan.startDate, holidays: plan.holidays,
      endType: 'activeDays' as const,
      activeDaysCount: counts.get(seg.type) ?? 0,
      rangeStart: seg.rangeStart!, rangeEnd: seg.rangeEnd!,
    };
    const progress = computePlanProgress(scheduleInput);
    // A frozen schedule wins over live recomputation — that's the point of
    // freezing: it survives later config edits and carries hand-edited days.
    const persisted = seg.schedule && seg.schedule.length > 0;
    const schedule = persisted
      ? seg.schedule.map((s) => ({ ...s, date: new Date(s.date).toISOString(), type: seg.type }))
      : computeScheduleBreakdown(scheduleInput).map((s) => ({ ...s, type: seg.type }));

    return {
      type:       seg.type,
      days:       seg.days,
      rangeStart: seg.rangeStart,
      rangeEnd:   seg.rangeEnd,
      todayAssignment: (() => {
        const slice = computeTodayAssignment(scheduleInput);
        return slice ? { ...slice, type: seg.type } : null;
      })(),
      progress,
      juzProgress: computeJuzProgress(scheduleInput, progress),
      pageRange:   pageRangeOfAyahRange(seg.rangeStart!, seg.rangeEnd!),
      schedule,
      scheduleIsPersisted: persisted,
    };
  });

  // A day can now fund more than one segment (حفظ + مراجعة sharing a
  // weekday) — every segment due today is exposed via `todayAssignments`.
  // `todayAssignment` (singular) is kept as a best-effort first-match for
  // screens that only ever render one type; new/updated screens should read
  // `todayAssignments` instead.
  const todayAssignments = shaped.map((s) => s.todayAssignment).filter((a): a is NonNullable<typeof a> => a != null);
  const todayAssignment = todayAssignments[0] ?? null;

  // Day-count progress ("X / Y يوم" on ~20 read-only screens) has to be
  // distinct calendar days across the whole plan, not summed per-segment
  // occurrence counts — a day حفظ and مراجعة share must only count once.
  // Derived straight from the already-shaped per-segment schedules (which
  // already account for page-shortfall truncation etc.) rather than
  // recomputed, so this can't drift from what `schedule` itself shows.
  const scheduleDates = Array.from(new Set(shaped.flatMap((s) => s.schedule.map((e) => e.date)))).sort();
  const totalDays = scheduleDates.length;
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const completedDays = scheduleDates.filter((d) => new Date(d).getTime() <= todayMidnight.getTime()).length;

  const totals = shaped.reduce(
    (acc, s) => {
      if (s.juzProgress) { acc.juzCompleted += s.juzProgress.completed; acc.juzTotal += s.juzProgress.total; }
      return acc;
    },
    { juzCompleted: 0, juzTotal: 0 },
  );

  const pageStarts = shaped.map((s) => s.pageRange.pageStart);
  const pageEnds   = shaped.map((s) => s.pageRange.pageEnd);

  return {
    ...obj,
    openWard: false,
    segments: shaped,

    // ── rollups, so display-only screens keep working ──
    types: shaped.map((s) => s.type),
    /** The single most representative type — the one due today when there is
     * one, else the first segment. Legacy `plan.type` consumers read this. */
    type: todayAssignment?.type ?? shaped[0]?.type ?? plan.type,
    days: unionDays(segmentInputs),
    todayAssignment,
    todayAssignments,
    progress: totalDays > 0
      ? { completed: completedDays, total: totalDays, percent: Math.round((completedDays / totalDays) * 100) }
      : null,
    juzProgress: totals.juzTotal > 0
      ? { completed: totals.juzCompleted, total: totals.juzTotal }
      : null,
    pageRange: pageStarts.length > 0
      ? {
          pageStart: Math.min(...pageStarts),
          pageEnd:   Math.max(...pageEnds),
          pageCount: Math.max(...pageEnds) - Math.min(...pageStarts) + 1,
        }
      : null,
    /** Every segment's days merged and sorted — each entry carries its `type`. */
    schedule: shaped.flatMap((s) => s.schedule).sort((a, b) => String(a.date).localeCompare(String(b.date))),
    scheduleIsPersisted: shaped.length > 0 && shaped.every((s) => s.scheduleIsPersisted),
  };
}
