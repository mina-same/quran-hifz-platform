import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { KPI } from '../models/KPI.model';
import { AppError } from '../middleware/error';
import type { MasjidGender } from '../models/Masjid.model';
import { Evaluation } from '../models/Evaluation.model';
import { Attendance } from '../models/Attendance.model';
import { DailyReport } from '../models/DailyReport.model';
import { supervisorGenderOf } from '../lib/supervisorScope';
import { liveTracksWhere } from '../lib/scope';
import { computeKpis, type KpiStudent } from '../lib/kpis';

const kpiSchema = z.object({
  indicator: z.string().min(1),
  target:    z.string().min(1),
  actual:    z.string().min(1),
  rating:    z.enum(['ممتاز', 'جيد', 'مقبول', 'ضعيف']),
  period:    z.string().optional(),
});

/**
 * GET /kpis?gender=&from=YYYY-MM-DD&today=YYYY-MM-DD — from→today (default: this month's) performance indicators,
 * computed from real records (lib/kpis.ts) for the caller's scope: a
 * supervisor's own section, else the optional gender filter, else everything.
 * Archived halqas are left out. (The stored KPI rows were hand-typed seed data.)
 */
export async function getKPIs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const genderParam = req.query.gender;
    const gender: MasjidGender | undefined = supervisorGenderOf(req) ?? (
      genderParam === 'male' || genderParam === 'female' ? genderParam : undefined
    );
    const t = String(req.query.today ?? '');
    const today = /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : new Date().toISOString().slice(0, 10);
    // Optional start date (YYYY-MM-DD, not after `today`); defaults to the month's first day.
    const f = String(req.query.from ?? '');
    const monthStart = /^\d{4}-\d{2}-\d{2}$/.test(f) && f <= today ? f : `${today.slice(0, 7)}-01`;
    const from = new Date(monthStart);
    const to = new Date(new Date(today).getTime() + 86_400_000);

    const trackIds = (await liveTracksWhere((m) => m.deletedAt === null && (!gender || m.gender === gender))).map((x) => x._id);

    // Summed in the database — only a row per student crosses the wire, not every record.
    const status = (v: string) => ({ $eq: ['$attendanceStatus', v] });
    const counts = { $and: [{ $not: [status('مستأذن')] }, { $not: [status('غائب')] }] }; // present/late days
    const total = { $ifNull: ['$total', 0] };
    // `totalMax || 10`: missing, null and 0 all count as 10.
    const max = { $let: { vars: { m: { $ifNull: ['$totalMax', 10] } }, in: { $cond: [{ $eq: ['$$m', 0] }, 10, '$$m'] } } };
    const [students, [attendance], [reports]] = await Promise.all([
      Evaluation.aggregate<KpiStudent>([
        { $match: { track: { $in: trackIds }, date: { $gte: from, $lt: to } } },
        { $group: {
          _id: '$student',
          days: { $sum: { $cond: [status('مستأذن'), 0, 1] } },
          absent: { $sum: { $cond: [status('غائب'), 1, 0] } },
          presentDays: { $sum: { $cond: [counts, 1, 0] } },
          score: { $sum: { $cond: [counts, total, 0] } },
          max: { $sum: { $cond: [counts, max, 0] } },
          presentScore: { $sum: { $cond: [status('حاضر'), total, 0] } },
          presentMax: { $sum: { $cond: [status('حاضر'), max, 0] } },
        } },
      ]),
      Attendance.aggregate<{ counted: number; present: number }>([
        { $match: { track: { $in: trackIds }, date: { $gte: from, $lt: to } } },
        { $group: {
          _id: null,
          counted: { $sum: { $cond: [{ $eq: ['$status', 'مستأذن'] }, 0, 1] } },
          present: { $sum: { $cond: [{ $eq: ['$status', 'حاضر'] }, 1, 0] } },
        } },
      ]),
      DailyReport.aggregate<{ n: number }>([
        { $match: { track: { $in: trackIds }, date: { $gte: monthStart, $lte: today } } },
        { $group: { _id: null, n: { $sum: { $size: { $ifNull: ['$struggling', []] } } } } },
      ]),
    ]);

    const data = computeKpis({
      students,
      attendance: attendance ?? { counted: 0, present: 0 },
      strugglingMarks: reports?.n ?? 0,
    });
    res.json({ success: true, count: data.length, period: { from: monthStart, to: today }, data });
  } catch (err) {
    next(err);
  }
}

export async function createKPI(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = kpiSchema.parse(req.body);
    const kpi = await KPI.create(data);
    res.status(201).json({ success: true, data: kpi });
  } catch (err) {
    next(err);
  }
}

export async function updateKPI(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = kpiSchema.partial().parse(req.body);
    const kpi = await KPI.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!kpi) throw new AppError('مؤشر الأداء غير موجود', 404);
    res.json({ success: true, data: kpi });
  } catch (err) {
    next(err);
  }
}
