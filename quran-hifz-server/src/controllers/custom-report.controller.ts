import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { Masjid, type MasjidGender } from '../models/Masjid.model';
import { Track } from '../models/Track.model';
import { Student } from '../models/Student.model';
import { Teacher } from '../models/Teacher.model';
import { Evaluation } from '../models/Evaluation.model';
import { DailyReport } from '../models/DailyReport.model';
import { supervisorGenderOf } from '../lib/supervisorScope';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ids = (v: unknown) => String(v ?? '').split(',').filter((x) => Types.ObjectId.isValid(x));

/**
 * GET /admin/custom-report?gender=&masjid=a,b&track=a,b&from=&to=
 * Rows for the «تقرير مخصّص» builder: one per student (with period
 * attendance / average / struggling marks) and one per teacher. The page
 * picks sections and columns from these; the per-student rules match the
 * KPIs (absence > 25%, excellent = average 9/10+, excused days excluded).
 * A supervisor is held to their own section.
 */
export async function getCustomReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const own = supervisorGenderOf(req);
    const g = req.query.gender;
    const gender: MasjidGender | undefined = own ?? (g === 'male' || g === 'female' ? g : undefined);
    const today = new Date().toISOString().slice(0, 10);
    const to = DATE_RE.test(String(req.query.to)) ? String(req.query.to) : today;
    const from = DATE_RE.test(String(req.query.from)) && String(req.query.from) <= to ? String(req.query.from) : `${to.slice(0, 7)}-01`;

    const masjidFilter: Record<string, unknown> = { deletedAt: null };
    if (gender) masjidFilter.gender = gender;
    const masjidIds = ids(req.query.masjid);
    if (masjidIds.length) masjidFilter._id = { $in: masjidIds };
    const masajid = await Masjid.find(masjidFilter).select('name gender').lean();

    const trackFilter: Record<string, unknown> = { masjid: { $in: masajid.map((m) => m._id) }, deletedAt: null };
    const trackIds = ids(req.query.track);
    if (trackIds.length) trackFilter._id = { $in: trackIds };
    const tracks = await Track.find(trackFilter).select('title masjid teachers').lean();
    const inTracks = { $in: tracks.map((t) => t._id) };

    const start = new Date(from);
    const end = new Date(new Date(to).getTime() + 86_400_000);
    const [students, teachers, evals, reports] = await Promise.all([
      Student.find({ track: inTracks, deletedAt: null }).select('name nationalId track status').sort({ name: 1 }).lean(),
      Teacher.find({ _id: { $in: tracks.flatMap((t) => t.teachers) }, deletedAt: null }).select('name phone').sort({ name: 1 }).lean(),
      Evaluation.aggregate<{ _id: { student: Types.ObjectId; status: string }; total: number; totalMax: number; count: number }>([
        { $match: { track: inTracks, date: { $gte: start, $lt: end } } },
        {
          $group: {
            _id: { student: '$student', status: '$attendanceStatus' },
            total: { $sum: { $ifNull: ['$total', 0] } },
            totalMax: { $sum: { $ifNull: ['$totalMax', 10] } },
            count: { $sum: 1 },
          },
        },
      ]),
      DailyReport.find({ track: inTracks, date: { $gte: from, $lte: to } }).select('struggling.student').lean(),
    ]);

    const masjidOf = new Map(masajid.map((m) => [String(m._id), m]));
    const trackOf = new Map(tracks.map((t) => [String(t._id), t]));
    const per = new Map<string, { present: number; absent: number; score: number; max: number }>();
    for (const e of evals) {
      if (e._id.status === 'مستأذن') continue;
      const id = String(e._id.student);
      const a = per.get(id) ?? { present: 0, absent: 0, score: 0, max: 0 };
      if (e._id.status === 'غائب') a.absent += e.count;
      else { a.present += e.count; a.score += e.total; a.max += e.totalMax; }
      per.set(id, a);
    }
    const struggled = new Map<string, number>();
    for (const r of reports) for (const l of r.struggling ?? []) {
      struggled.set(String(l.student), (struggled.get(String(l.student)) ?? 0) + 1);
    }

    const studentRows = students.map((s) => {
      const t = trackOf.get(String(s.track));
      const m = t ? masjidOf.get(String(t.masjid)) : undefined;
      const a = per.get(String(s._id)) ?? { present: 0, absent: 0, score: 0, max: 0 };
      const days = a.present + a.absent;
      return {
        id: String(s._id),
        name: s.name,
        nationalId: s.nationalId ?? '',
        trackId: String(s.track),
        track: t?.title ?? '',
        masjid: m?.name ?? '',
        gender: m?.gender ?? null,
        presentDays: a.present,
        absentDays: a.absent,
        attendancePct: days ? Math.round((a.present / days) * 100) : null,
        avg10: a.max ? Math.round((a.score / a.max) * 100) / 10 : null,
        strugglingMarks: struggled.get(String(s._id)) ?? 0,
      };
    });

    const teacherRows = teachers.map((te) => {
      const own = tracks.filter((t) => t.teachers.some((x) => String(x) === String(te._id)));
      return {
        id: String(te._id),
        name: te.name,
        phone: te.phone ?? '',
        tracks: own.map((t) => t.title),
        masajid: [...new Set(own.map((t) => masjidOf.get(String(t.masjid))?.name ?? '').filter(Boolean))],
        students: studentRows.filter((s) => own.some((t) => String(t._id) === s.trackId)).length,
      };
    });

    res.json({ success: true, data: { from, to, students: studentRows, teachers: teacherRows } });
  } catch (err) {
    next(err);
  }
}
