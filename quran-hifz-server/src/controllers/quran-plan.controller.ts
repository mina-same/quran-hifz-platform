import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { QuranPlan } from '../models/QuranPlan.model';
import { AppError } from '../middleware/error';
import {
  computeScheduleBreakdown, toFlatIndex, pageOfFlatIndex, juzOfFlatIndex, segmentOccurrenceCounts,
  type PlanSegmentInput,
} from '../lib/quranRange';
import { OpenWardEntry } from '../models/OpenWardEntry.model';
import { deletedTrackIds } from '../lib/deletedTracks';
import { SURAH_BY_NUMBER, quranPlanUpdateSchema, checkSegmentRanges, quranPlanCreateSchema } from '../services/quranPlan/planSchemas';
import { normalizePlanSegments, withPlanComputed } from '../services/quranPlan/planView';

export async function getPlans(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { teacher, student, track } = req.query;
    const filter: Record<string, unknown> = {};
    if (teacher) filter.teacher  = teacher;
    if (student) filter.students = student;
    if (track)   filter.track    = track;
    // Plans of an archived track stay in the DB for history, never in lists.
    const archived = await deletedTrackIds();
    if (archived.length) filter.$and = [{ track: { $nin: archived } }];

    const plans = await QuranPlan.find(filter)
      .populate('teacher', 'name')
      .populate('students', 'name')
      .populate('track', 'title')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: plans.length, data: plans.map(withPlanComputed) });
  } catch (err) {
    next(err);
  }
}

export async function getPlan(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const plan = await QuranPlan.findById(req.params.id)
      .populate('teacher', 'name')
      .populate('students', 'name')
      .populate('track', 'title');
    if (!plan) throw new AppError('الخطة غير موجودة', 404);
    res.json({ success: true, data: withPlanComputed(plan) });
  } catch (err) {
    next(err);
  }
}

/** A track runs on one active plan at a time — grading resolves its rubric
 *  from that single plan, so a second one would silently fall back to the
 *  default rubric. */
async function assertNoOtherActiveTrackPlan(track: unknown, excludeId?: string): Promise<void> {
  const clash = await QuranPlan.exists({
    track,
    targetType: 'track',
    status: 'نشطة',
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (clash) throw new AppError('يوجد خطة نشطة لهذا المسار بالفعل — أوقف الخطة الحالية أو عدّلها بدلاً من إنشاء خطة جديدة', 409);
}

export async function createPlan(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = quranPlanCreateSchema.parse(req.body);
    if (data.targetType === 'track') await assertNoOtherActiveTrackPlan(data.track);
    const plan = await QuranPlan.create({
      ...data,
      startDate: data.startDate ? new Date(data.startDate) : new Date(),
      endDate:   data.endDate ? new Date(data.endDate) : undefined,
    });
    res.status(201).json({ success: true, data: withPlanComputed(plan) });
  } catch (err) {
    next(err);
  }
}

export async function updatePlan(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = quranPlanUpdateSchema.parse(req.body);

    // `.partial()` skips the create-only superRefine, so an update that flips
    // targetType (or clears track/students) could otherwise leave the plan
    // targeting nothing — merge onto the existing document to check the same
    // consistency the create schema enforces.
    const existing = await QuranPlan.findById(req.params.id);
    if (!existing) throw new AppError('الخطة غير موجودة', 404);
    if (data.openWard !== undefined && data.openWard !== Boolean(existing.openWard)) {
      throw new AppError('لا يمكن تغيير نوع الخطة (بمقطع / بدون مقطع) بعد إنشائها', 400);
    }
    if (data.segments) {
      const rangeError = checkSegmentRanges(data.segments, Boolean(existing.openWard));
      if (rangeError) throw new AppError(rangeError, 400);
    }
    delete (data as { openWard?: boolean }).openWard;
    const targetType = data.targetType ?? existing.targetType;
    const track    = data.track !== undefined ? data.track : existing.track;
    const students = data.students !== undefined ? data.students : existing.students;
    if (targetType === 'track' && !track) {
      throw new AppError('يجب اختيار المسار', 400);
    }
    if (targetType === 'students' && (!students || students.length === 0)) {
      throw new AppError('يجب اختيار طالب واحد على الأقل', 400);
    }
    if (targetType === 'track' && existing.status === 'نشطة') {
      await assertNoOtherActiveTrackPlan(track, String(existing._id));
    }

    const update: Record<string, unknown> = { ...data };
    if (data.startDate) update.startDate = new Date(data.startDate);
    if (data.endDate)   update.endDate   = new Date(data.endDate);

    const plan = await QuranPlan.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true })
      .populate('teacher', 'name')
      .populate('students', 'name')
      .populate('track', 'title');
    if (!plan) throw new AppError('الخطة غير موجودة', 404);
    res.json({ success: true, data: withPlanComputed(plan) });
  } catch (err) {
    next(err);
  }
}

/** Freezes the plan's live-computed day-by-day schedule into `plan.schedule`
 * so it's a real, persisted record instead of a value re-derived on every
 * fetch — any authenticated teacher may do this (not just the plan's creator,
 * so co-teachers on a shared halqa/track can all manage it). Re-running this
 * while a schedule is already persisted re-freezes from the current live
 * computation, discarding any earlier persisted version (including
 * hand-edits) — the caller decides when that's appropriate. */
export async function generateSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const plan = await QuranPlan.findById(req.params.id);
    if (!plan) throw new AppError('الخطة غير موجودة', 404);
    if (plan.openWard) throw new AppError('الخطة بدون مقطع محدد لا تحتوي على تقسيمة يومية', 400);

    // Freeze every segment. A legacy document is normalized into segments
    // first, so this is also what migrates it in place on first generate.
    // Read off `.toObject()`, not the live document — spreading a Mongoose
    // subdocument below (`{ ...seg, schedule: ... }`) would otherwise save
    // `type`/`days`/`rangeStart`/`rangeEnd` as undefined.
    const segments = normalizePlanSegments(plan.toObject());
    if (segments.length === 0) throw new AppError('لا توجد أنواع مُعرَّفة لهذه الخطة', 400);

    const segmentInputs: PlanSegmentInput[] = segments.map((s) => ({
      type: s.type, days: s.days, rangeStart: s.rangeStart, rangeEnd: s.rangeEnd,
    }));
    const counts = segmentOccurrenceCounts({
      startDate: plan.startDate, holidays: plan.holidays,
      endType: plan.endType, activeDaysCount: plan.activeDaysCount, endDate: plan.endDate,
      segments: segmentInputs,
    });

    plan.segments = segments.map((seg) => ({
      ...seg,
      schedule: computeScheduleBreakdown({
        days: seg.days, startDate: plan.startDate, holidays: plan.holidays,
        endType: 'activeDays', activeDaysCount: counts.get(seg.type) ?? 0,
        rangeStart: seg.rangeStart!, rangeEnd: seg.rangeEnd!,
      }).map((s) => ({ ...s, date: new Date(s.date) })),
    }));
    // The legacy top-level copy would otherwise shadow the segments on a later
    // read via normalizePlanSegments' fallback — clear it once migrated.
    plan.schedule = undefined;
    await plan.save();

    const populated = await QuranPlan.findById(plan._id)
      .populate('teacher', 'name')
      .populate('students', 'name')
      .populate('track', 'title');
    res.json({ success: true, data: withPlanComputed(populated!) });
  } catch (err) {
    next(err);
  }
}

const scheduleEntryUpdateSchema = z.object({
  surahStart: z.number().int().min(1).max(114),
  ayahStart:  z.number().int().min(1),
  surahEnd:   z.number().int().min(1).max(114),
  ayahEnd:    z.number().int().min(1),
  // Optional manual overrides — when omitted, derived from the ayah range as
  // before; when given, the teacher's own page/juz' number wins outright
  // (e.g. to correct a mushaf edition mismatch), no cross-check against the
  // ayah range.
  pageStart: z.number().int().min(1).max(604).optional(),
  pageEnd:   z.number().int().min(1).max(604).optional(),
  juz:       z.number().int().min(1).max(30).optional(),
  /** Which segment the day belongs to. `occurrenceIndex` is 1-based within a
   * segment, so it no longer identifies a day on its own. Optional only so a
   * single-segment plan can keep working with older clients. */
  type:      z.enum(['حفظ', 'مراجعة', 'ختمة']).optional(),
});

/** Hand-edits one day's assigned range within an already-persisted schedule
 * (see generateSchedule). Page range and juz' default to being recomputed
 * server-side from the new ayah range, but the teacher may override either
 * with their own number (e.g. to correct a mushaf edition mismatch) via the
 * optional `pageStart`/`pageEnd`/`juz` fields. */
export async function updateScheduleEntry(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const occurrenceIndex = Number(req.params.occurrenceIndex);
    const data = scheduleEntryUpdateSchema.parse(req.body);

    const startsBeforeEnd =
      data.surahStart < data.surahEnd ||
      (data.surahStart === data.surahEnd && data.ayahStart <= data.ayahEnd);
    if (!startsBeforeEnd) throw new AppError('نقطة البداية يجب أن تسبق نقطة النهاية', 400);

    for (const [surahNumber, ayah] of [
      [data.surahStart, data.ayahStart],
      [data.surahEnd, data.ayahEnd],
    ] as const) {
      const surah = SURAH_BY_NUMBER.get(surahNumber);
      if (surah && ayah > surah.ayahCount) {
        throw new AppError(`سورة ${surah.name} تحتوي على ${surah.ayahCount} آية فقط`, 400);
      }
    }

    const plan = await QuranPlan.findById(req.params.id);
    if (!plan) throw new AppError('الخطة غير موجودة', 404);
    if (plan.openWard) throw new AppError('الخطة بدون مقطع محدد لا تحتوي على تقسيمة يومية', 400);

    if (!plan.segments || plan.segments.length === 0) {
      throw new AppError('يجب حفظ توزيع الأيام أولاً', 404);
    }
    // With one segment the type is unambiguous; with several it is required,
    // because occurrenceIndex restarts at 1 inside each of them.
    const segment = data.type
      ? plan.segments.find((s) => s.type === data.type)
      : plan.segments.length === 1 ? plan.segments[0] : undefined;
    if (!segment) {
      throw new AppError(
        data.type ? `لا يوجد "${data.type}" في هذه الخطة` : 'يجب تحديد نوع اليوم المراد تعديله',
        400,
      );
    }

    const entry = segment.schedule.find((s) => s.occurrenceIndex === occurrenceIndex);
    if (!entry) throw new AppError('لم يتم العثور على هذا اليوم — يجب حفظ توزيع الأيام أولاً', 404);

    if (data.pageStart != null && data.pageEnd != null && data.pageStart > data.pageEnd) {
      throw new AppError('صفحة البداية يجب أن تسبق صفحة النهاية', 400);
    }

    const startFlat = toFlatIndex({ surahNumber: data.surahStart, ayah: data.ayahStart });
    const endFlat = toFlatIndex({ surahNumber: data.surahEnd, ayah: data.ayahEnd });

    entry.surahStart = data.surahStart;
    entry.ayahStart = data.ayahStart;
    entry.surahEnd = data.surahEnd;
    entry.ayahEnd = data.ayahEnd;
    entry.pageStart = data.pageStart ?? pageOfFlatIndex(startFlat);
    entry.pageEnd = data.pageEnd ?? pageOfFlatIndex(endFlat);
    entry.juz = data.juz ?? juzOfFlatIndex(startFlat);

    await plan.save();

    const populated = await QuranPlan.findById(plan._id)
      .populate('teacher', 'name')
      .populate('students', 'name')
      .populate('track', 'title');
    res.json({ success: true, data: withPlanComputed(populated!) });
  } catch (err) {
    next(err);
  }
}

export async function deletePlan(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const plan = await QuranPlan.findByIdAndDelete(req.params.id);
    if (!plan) throw new AppError('الخطة غير موجودة', 404);
    await OpenWardEntry.deleteMany({ plan: req.params.id });
    res.json({ success: true, message: 'تم الحذف بنجاح' });
  } catch (err) {
    next(err);
  }
}
