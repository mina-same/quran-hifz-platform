import { z } from 'zod';
import { RUBRIC_TOTAL_DEGREES } from '../../models/QuranPlan.model';
import { SURAHS } from '../../data/surahs';
import { WEEK_DAYS, PLAN_TYPES, validateSegmentDays } from '../../lib/quranRange';

export const SURAH_BY_NUMBER = new Map(SURAHS.map((s) => [s.number, s]));

const pointRuleSchema = z.object({
  label:  z.string().min(1),
  amount: z.number().int().positive(),
  kind:   z.enum(['خصم', 'زيادة']),
});

/** Degrees may be fractional (e.g. 2.5) — at most two decimal places. */
const hasTwoDecimals = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

/** One line of the plan's daily grading rubric: a label and its degrees. */
const gradeCriterionSchema = z.object({
  key:   z.string().min(1),
  label: z.string().min(1),
  max:   z.number().positive().refine(hasTwoDecimals, 'درجة البند تقبل منزلتين عشريتين على الأكثر'),
  auto:  z.boolean().default(false),
});

/** Rubric keys must be unique — they address the score map a teacher submits. */
const gradeRubricSchema = z
  .array(gradeCriterionSchema)
  .min(1, 'يجب إضافة بند واحد على الأقل لتقسيمة الدرجات')
  .refine((r) => new Set(r.map((c) => c.key)).size === r.length, {
    message: 'مفاتيح بنود التقييم يجب أن تكون فريدة',
  })
  // Totals are compared across plans and reports, so the denominator is fixed.
  // Compared in hundredths so 3.3 + 3.3 + 3.4 isn't lost to float error.
  .refine((r) => Math.round(r.reduce((a, c) => a + c.max, 0) * 100) === RUBRIC_TOTAL_DEGREES * 100, {
    message: `مجموع درجات البنود يجب أن يساوي ${RUBRIC_TOTAL_DEGREES} بالضبط`,
  });

const rangePointSchema = z.object({
  surahNumber: z.number().int().min(1).max(114),
  ayah:        z.number().int().min(1),
});

const planSegmentSchema = z.object({
  type:       z.enum(['حفظ', 'مراجعة', 'ختمة']),
  days:       z.array(z.enum(WEEK_DAYS)).min(1),
  // Required unless the plan is openWard — enforced by checkSegmentRanges().
  rangeStart: rangePointSchema.optional(),
  rangeEnd:   rangePointSchema.optional(),
});

export const quranPlanSchema = z.object({
  name:        z.string().min(1),
  description: z.string().optional(),
  teacher:     z.string().min(1),

  targetType: z.enum(['track', 'students']),
  students:   z.array(z.string().min(1)).optional(),
  track:      z.string().min(1).optional(),

  /** One track per type. Max two (one per type), and their days must not
   * overlap — both enforced by validateSegmentDays in the refine below. */
  segments: z.array(planSegmentSchema).min(1).max(PLAN_TYPES.length),
  /** No fixed range — the daily ward is recorded as OpenWardEntry. */
  openWard: z.boolean().optional(),

  startDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'تاريخ غير صالح').optional(),
  holidays:  z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاريخ عطلة غير صالح')).optional(),

  pointsEnabled: z.boolean().default(false),
  pointRules:    z.array(pointRuleSchema).default([]),
  /** Omitted → the model's DEFAULT_GRADE_RUBRIC (حضور 3/حفظ 4/تجويد 2/تلاوة 1). */
  gradeRubric:   gradeRubricSchema.optional(),

  endType:         z.enum(['activeDays', 'date']),
  activeDaysCount: z.number().int().min(1).optional(),
  endDate:         z.string().refine((d) => !isNaN(Date.parse(d)), 'تاريخ غير صالح').optional(),
});

type SegmentBody = z.infer<typeof planSegmentSchema>;

/** Open plans carry no range and no ختمة; fixed plans need both points. */
/** Update body: every field optional and no defaults filled in. zod 4 applies
 * `.default()` even under `.partial()`, which would reset pointsEnabled and
 * pointRules on any edit that leaves them out. */
export const quranPlanUpdateSchema = quranPlanSchema
  .extend({
    pointsEnabled: z.boolean().optional(),
    pointRules:    z.array(pointRuleSchema).optional(),
  })
  .partial();

export function checkSegmentRanges(segments: SegmentBody[], openWard: boolean): string | null {
  for (const seg of segments) {
    if (openWard) {
      if (seg.type === 'ختمة') return 'لا يمكن استخدام "ختمة" في خطة بدون مقطع محدد';
      if (seg.rangeStart || seg.rangeEnd) return 'الخطة بدون مقطع محدد لا تحتوي على بداية أو نهاية';
    } else if (!seg.rangeStart || !seg.rangeEnd) {
      return `حدد من أين وإلى أين لنوع "${seg.type}"`;
    }
  }
  return null;
}

// `.superRefine` returns a ZodEffects, which has no `.partial()` — kept as a separate
// schema (used only for create) so `updatePlan` can still call `quranPlanSchema.partial()`,
// same convention as homework.controller.ts's separate create/review schemas.
export const quranPlanCreateSchema = quranPlanSchema.superRefine((data, ctx) => {
  if (data.targetType === 'students' && (!data.students || data.students.length === 0)) {
    ctx.addIssue({ code: 'custom', message: 'يجب اختيار طالب واحد على الأقل', path: ['students'] });
  }
  if (data.targetType === 'track' && !data.track) {
    ctx.addIssue({ code: 'custom', message: 'يجب اختيار المسار', path: ['track'] });
  }
  if (data.endType === 'activeDays' && !data.activeDaysCount) {
    ctx.addIssue({ code: 'custom', message: 'يجب تحديد عدد الأيام النشطة', path: ['activeDaysCount'] });
  }
  if (data.endType === 'date' && !data.endDate) {
    ctx.addIssue({ code: 'custom', message: 'يجب تحديد تاريخ الانتهاء', path: ['endDate'] });
  }

  // One type per plan, and no weekday claimed by two types — the partition
  // that keeps a day's ward, evaluation and reflow single-valued.
  const segmentError = validateSegmentDays(data.segments);
  if (segmentError) {
    ctx.addIssue({ code: 'custom', message: segmentError, path: ['segments'] });
  }

  const rangeError = checkSegmentRanges(data.segments, data.openWard === true);
  if (rangeError) {
    ctx.addIssue({ code: 'custom', message: rangeError, path: ['segments'] });
  }

  // rangeStart is deliberately allowed to sit after rangeEnd in mushaf order —
  // a reverse-direction plan (e.g. starting at An-Nas and working backward
  // toward Al-Fatiha), handled by sliceForOccurrence/computeScheduleBreakdown.

  data.segments.forEach((seg, i) => {
    for (const [key, point] of [['rangeStart', seg.rangeStart], ['rangeEnd', seg.rangeEnd]] as const) {
      if (!point) continue;
      const surah = SURAH_BY_NUMBER.get(point.surahNumber);
      if (surah && point.ayah > surah.ayahCount) {
        ctx.addIssue({
          code: 'custom',
          message: `سورة ${surah.name} تحتوي على ${surah.ayahCount} آية فقط`,
          path: ['segments', i, key, 'ayah'],
        });
      }
    }
  });
});
