import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { Attendance } from '../models/Attendance.model';
import { Student } from '../models/Student.model';
import { AppError } from '../middleware/error';
import { notifyParents } from '../lib/notify';
import { supervisorGenderOf, trackIdsForGender, restrictTrackFilter } from '../lib/supervisorScope';

const recordSchema = z.object({
  student: z.string().min(1),
  track:   z.string().min(1),
  date:    z.string().refine((d) => !isNaN(Date.parse(d)), 'تاريخ غير صالح'),
  status:  z.enum(['حاضر', 'غائب', 'متأخر', 'مستأذن']),
});

const bulkSchema = z.object({
  track:   z.string().min(1),
  date:    z.string().refine((d) => !isNaN(Date.parse(d)), 'تاريخ غير صالح'),
  records: z.array(z.object({
    student: z.string().min(1),
    status:  z.enum(['حاضر', 'غائب', 'متأخر', 'مستأذن']),
  })),
});

// The client only knows the calendar date it's marking attendance for — day-of-week
// and time-of-recording are derived here rather than trusted from the request body.
const ARABIC_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function deriveDayAndTime(date: Date): { day: string; time: string } {
  const now = new Date();
  return {
    day: ARABIC_WEEKDAYS[date.getDay()],
    time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  };
}

/**
 * Upserts one Attendance doc per {student, date} and recalculates each
 * student's attendancePct. Shared by the plain attendance bulk-save endpoint
 * and the merged evaluation bulk-save endpoint (which saves attendance status
 * alongside scores from the same "الحضور والتقييم" page in one request).
 */
export async function upsertAttendanceRecords(
  track: string,
  dateObj: Date,
  records: { student: string; status: 'حاضر' | 'غائب' | 'متأخر' | 'مستأذن' }[],
): Promise<void> {
  const { day, time } = deriveDayAndTime(dateObj);
  const trackId = new Types.ObjectId(track);

  const ops = records.map(({ student, status }) => ({
    updateOne: {
      filter: { student: new Types.ObjectId(student), date: dateObj },
      update: { $set: { student: new Types.ObjectId(student), track: trackId, date: dateObj, day, time, status } },
      upsert: true,
    },
  }));

  await Attendance.bulkWrite(ops);
  await recalcAttendancePct(records.map((r) => r.student));
}

export async function getAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { student, track, from, to } = req.query;
    const filter: Record<string, unknown> = {};
    if (student) filter.student = student;
    if (track)   filter.track   = track;
    if (from || to) {
      filter.date = {};
      if (from) (filter.date as Record<string, Date>).$gte = new Date(from as string);
      if (to)   (filter.date as Record<string, Date>).$lte = new Date(to as string);
    }

    const supervisorGender = supervisorGenderOf(req);
    if (supervisorGender) {
      filter.track = restrictTrackFilter(filter.track, await trackIdsForGender(supervisorGender));
    }

    const records = await Attendance.find(filter)
      .populate('student', 'name')
      .populate('track', 'title')
      .sort({ date: -1 })
      .lean(); // thousands of rows; same JSON as hydrated documents

    res.json({ success: true, count: records.length, data: records });
  } catch (err) {
    next(err);
  }
}

export async function recordAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = recordSchema.parse(req.body);
    const dateObj = new Date(data.date);
    const existing = await Attendance.findOne({ student: data.student, date: dateObj });
    if (existing) {
      existing.status = data.status;
      await existing.save();
      await recalcAttendancePct([data.student]);
      res.json({ success: true, data: existing });
      return;
    }
    const { day, time } = deriveDayAndTime(dateObj);
    const record = await Attendance.create({ ...data, date: dateObj, day, time });
    await recalcAttendancePct([data.student]);
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

export async function bulkAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { track, date, records } = bulkSchema.parse(req.body);
    const dateObj = new Date(date);
    const { day } = deriveDayAndTime(dateObj);

    await upsertAttendanceRecords(track, dateObj, records);

    const { notified, unnotified } = await notifyParents(
      records.filter((r) => r.status === 'غائب').map((r) => r.student),
      (name) => `الطالب ${name} غائب اليوم (${day}، ${date}).`,
      { senderId: req.user!.id, senderName: req.user!.name, senderRole: req.user!.role, system: true },
    );

    res.json({ success: true, message: 'تم تسجيل الحضور بنجاح', notified, unnotified });
  } catch (err) {
    next(err);
  }
}

// Every DB round trip is expensive here (the API and Atlas are far apart), so
// this recounts all the given students in one aggregate + one bulk write
// instead of three sequential queries per student.
async function recalcAttendancePct(studentIds: string[]): Promise<void> {
  const ids = [...new Set(studentIds)].map((id) => new Types.ObjectId(id));
  if (ids.length === 0) return;

  // Excused (مستأذن) sessions don't count against the student — excluded from
  // both numerator and denominator.
  const counts = await Attendance.aggregate<{ _id: Types.ObjectId; total: number; present: number }>([
    { $match: { student: { $in: ids } } },
    {
      $group: {
        _id: '$student',
        total:   { $sum: { $cond: [{ $ne: ['$status', 'مستأذن'] }, 1, 0] } },
        present: { $sum: { $cond: [{ $eq: ['$status', 'حاضر'] }, 1, 0] } },
      },
    },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));

  await Student.bulkWrite(ids.map((id) => {
    const c = byId.get(String(id));
    const pct = c && c.total > 0 ? Math.round((c.present / c.total) * 100) : 0;
    return { updateOne: { filter: { _id: id }, update: { $set: { attendancePct: pct } } } };
  }), { ordered: false });
}
