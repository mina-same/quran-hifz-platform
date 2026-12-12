import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Student, NATIONAL_ID_RE } from '../models/Student.model';
import { User } from '../models/User.model';
import { Track } from '../models/Track.model';
import { ParentStudent } from '../models/ParentStudent.model';
import { TrackTransfer } from '../models/TrackTransfer.model';
import { AppError } from '../middleware/error';
import { applyList, parseListParams } from '../lib/listQuery';
import { getScope } from '../lib/scope';
import { supervisorGenderOf, trackIdsForGender, restrictTrackFilter } from '../lib/supervisorScope';

const studentSchema = z.object({
  name:             z.string().min(2, 'الاسم مطلوب'),
  /** Required on create; `.partial()` keeps it optional on update. Empty
   *  string is normalised to undefined so a blank field reads as missing. */
  nationalId:       z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string({ error: (iss) => (iss.input === undefined ? 'رقم الهوية مطلوب' : undefined) }).regex(NATIONAL_ID_RE, 'رقم الهوية يجب أن يكون ١٠ أرقام ويبدأ بـ ١ أو ٢'),
  ),
  path:             z.enum(['حفظ كامل', 'عشرون جزءاً', 'عشرة أجزاء', 'خمسة أجزاء']),
  track:            z.string().min(1, 'المسار مطلوب'),
  guardian:         z.string().optional(),
  guardianPhone:    z.string().optional(),
  /** The student's own mobile — optional; blank clears it. */
  phone:            z.union([z.literal(''), z.string().trim().regex(/^05\d{8}$/, 'صيغة جوال الطالب: 05XXXXXXXX')]).optional(),
  lastMemorization: z.string().optional(),
  level:            z.coerce.number().int().min(1, 'المستوى بين ١ و١٠').max(10, 'المستوى بين ١ و١٠').optional(),
  totalPages:       z.number().optional(),
  status:           z.enum(['active', 'inactive', 'new']).optional(),
  email:            z.string().email('البريد الإلكتروني غير صحيح').optional(),
  password:         z.string().min(6, 'كلمة المرور 6 أحرف على الأقل').optional(),
});

export async function getStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { track, masjid, status, search } = req.query;
    const filter: Record<string, unknown> = { deletedAt: null };

    if (track) {
      const ids = String(track).split(',').filter(Boolean);
      filter.track = ids.length > 1 ? { $in: ids } : ids[0];
    }
    if (status)  filter.status = status;
    if (search)  filter.name   = { $regex: search, $options: 'i' };

    // `masjid` filters by the student's track's masjid — Student itself no
    // longer stores masjid directly, so this needs a two-step resolve.
    if (masjid) {
      const masjidTrackIds = (await getScope()).tracks
        .filter((t) => t.deletedAt === null && String(t.masjid) === String(masjid))
        .map((t) => String(t._id));
      if (filter.track) {
        const requestedIds = typeof filter.track === 'string'
          ? [filter.track]
          : (filter.track as { $in: string[] }).$in.map(String);
        filter.track = { $in: requestedIds.filter((id) => masjidTrackIds.includes(id)) };
      } else {
        filter.track = { $in: masjidTrackIds };
      }
    }

    const supervisorGender = supervisorGenderOf(req);
    if (supervisorGender) {
      filter.track = restrictTrackFilter(filter.track, await trackIdsForGender(supervisorGender));
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });

    // Track→masjid populate and the account/parent lookups only need the
    // student ids, so they run side by side (3 round trips, not 5 in a row).
    const studentIds = students.map((s) => s._id);
    const paged = req.query.page !== undefined;
    const [, userDocs, [links, parentUserDocs], activeParents] = await Promise.all([
      Student.populate(students, { path: 'track', select: 'title masjid', populate: { path: 'masjid', select: 'name location gender' } }),
      User.find({ role: 'student', profileId: { $in: studentIds } }).select('profileId email'),
      ParentStudent.find({ student: { $in: studentIds } }).select('parent student').then(async (ls) =>
        [ls, await User.find({ role: 'parent', _id: { $in: ls.map((l) => l.parent) } }).select('name email')] as const),
      // Paged mode shows the parent the admin parents list would (see pagedStudents).
      paged ? User.find({ role: 'parent', deletedAt: null }).sort({ name: 1 }).select('_id').lean() : null,
    ]);
    const emailMap = new Map(userDocs.map((u) => [String(u.profileId), u.email]));

    const parentUserMap = new Map(parentUserDocs.map((u) => [String(u._id), { name: u.name, email: u.email }]));
    const parentMap = new Map(
      links
        .map((l) => [String(l.student), parentUserMap.get(String(l.parent))] as const)
        .filter((pair): pair is [string, { name: string; email: string }] => !!pair[1]),
    );

    const enriched = students.map((s) => {
      const parent = parentMap.get(String(s._id));
      return {
        ...s.toObject(),
        email: emailMap.get(String(s._id)) ?? null,
        parentName: parent?.name ?? null,
        parentEmail: parent?.email ?? null,
      };
    });

    if (paged) {
      res.json(pagedStudents(enriched, req.query, links, parentUserDocs, activeParents ?? []));
      return;
    }
    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * GET /students?page=… — one page of the Admin → Students table, with the
 * search / filters / sort the web table used to apply client-side
 * (pages/admin/AdminStudents.tsx), via lib/listQuery.ts. Params: page,
 * pageSize, q, sort (name|track|masjid|parent|status), dir, scope
 * (male|female: the portal's gender scope), f.masjid, f.track, f.gender,
 * f.status, f.parent (linked|none). Also returns `all` (rows before search and
 * filters), the masjid/track filter options and per-status counts, all built
 * from every scoped row (before search and filters).
 */
function pagedStudents(
  rows: any[], query: Record<string, unknown>,
  links: { parent: unknown; student: unknown }[], parentUsers: { _id: unknown; name: string; email: string }[],
  activeParents: { _id: unknown }[],
) {
  // Parent per student as the admin parents list maps it: active parents in
  // name order, the later one winning when a student has several.
  const rank = new Map(activeParents.map((p, i) => [String(p._id), i]));
  const userOf = new Map(parentUsers.map((u) => [String(u._id), u]));
  const best = new Map<string, number>();
  const parentOf = new Map<string, { name: string; email: string }>();
  for (const l of links) {
    const r = rank.get(String(l.parent));
    const u = userOf.get(String(l.parent));
    if (r === undefined || !u) continue;
    const sid = String(l.student);
    if ((best.get(sid) ?? -1) < r) { best.set(sid, r); parentOf.set(sid, { name: u.name, email: u.email }); }
  }

  const trackOf = (s: any) => (s.track && typeof s.track === 'object' ? s.track : null);
  const masjidOf = (s: any) => { const m = trackOf(s)?.masjid; return m && typeof m === 'object' ? m : null; };
  const trackId = (s: any) => (trackOf(s) ? String(trackOf(s)._id) : s.track ? String(s.track) : '');
  const parent = (s: any) => parentOf.get(String(s._id));

  const scope = query.scope === 'male' || query.scope === 'female' ? query.scope : null;
  const scoped = scope ? rows.filter((s) => { const m = masjidOf(s); return !m || m.gender === scope; }) : rows;

  const masjids = new Map<string, string>();
  const tracks = new Map<string, string>();
  const statusCounts: Record<string, number> = {};
  for (const s of scoped) {
    statusCounts[s.status] = (statusCounts[s.status] ?? 0) + 1;
    const m = masjidOf(s);
    if (m) masjids.set(String(m._id), m.name);
    const title = trackOf(s)?.title;
    if (trackId(s) && title) tracks.set(trackId(s), title);
  }

  const result = applyList(scoped, {
    search: (s) => [
      s.name, trackOf(s)?.title, s.path, masjidOf(s)?.name,
      parent(s)?.email, parent(s)?.name, s.guardianPhone, s.phone, s.nationalId, s.email,
    ],
    sorters: {
      name: (s) => s.name,
      track: (s) => trackOf(s)?.title || s.path || '',
      masjid: (s) => masjidOf(s)?.name,
      parent: (s) => parent(s)?.email,
      status: (s) => (s.status === 'active' ? 0 : s.status === 'new' ? 1 : 2),
    },
    filters: {
      masjid: (s, v) => String(masjidOf(s)?._id ?? '') === v,
      track: (s, v) => trackId(s) === v,
      gender: (s, v) => masjidOf(s)?.gender === v,
      status: (s, v) => s.status === v,
      parent: (s, v) => (v === 'linked' ? parentOf.has(String(s._id)) : !parentOf.has(String(s._id))),
    },
  }, parseListParams(query, ['masjid', 'track', 'gender', 'status', 'parent']));

  return {
    success: true, count: result.data.length, ...result,
    options: { masjids: [...masjids], tracks: [...tracks], statusCounts },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function getStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const student = await Student.findById(req.params.id)
      .populate({ path: 'track', select: 'title daysPerWeek timeSlot masjid', populate: { path: 'masjid', select: 'name location gender' } });

    if (!student) throw new AppError('الطالب غير موجود', 404);

    const supervisorGender = supervisorGenderOf(req);
    const studentMasjidGender = (student.track as unknown as { masjid?: { gender?: string } })?.masjid?.gender;
    if (supervisorGender && studentMasjidGender && studentMasjidGender !== supervisorGender) {
      throw new AppError('الطالب غير موجود', 404);
    }

    res.json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, ...studentData } = studentSchema.parse(req.body);
    const student = await Student.create(studentData);

    let userCredentials: { email: string; password: string } | undefined;
    if (email && password) {
      const existing = await User.findOne({ email });
      if (existing) {
        await Student.findByIdAndDelete(student._id);
        throw new AppError('البريد الإلكتروني مستخدم بالفعل', 400);
      }
      await User.create({ name: studentData.name, email, password, role: 'student', profileId: student._id });
      userCredentials = { email, password };
    }

    res.status(201).json({ success: true, data: student, credentials: userCredentials });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, ...studentData } = studentSchema.partial().parse(req.body);
    // Only read on a track change: whether the old track's scores follow the student.
    const carryScores = req.body?.carryScores === true;
    const before = await Student.findById(req.params.id).select('track');
    if (!before) throw new AppError('الطالب غير موجود', 404);
    const student = await Student.findByIdAndUpdate(req.params.id, studentData, { new: true, runValidators: true });
    if (!student) throw new AppError('الطالب غير موجود', 404);

    if (studentData.track && String(before.track) !== String(student.track)) {
      await TrackTransfer.create({
        student: student._id, fromTrack: before.track, toTrack: student.track, carryScores,
        by: req.user?.id, byName: req.user?.name,
      });
    }

    if (email || password) {
      const userDoc = await User.findOne({ role: 'student', profileId: student._id });
      if (userDoc) {
        if (email && email !== userDoc.email) {
          const conflict = await User.findOne({ email, _id: { $ne: userDoc._id } });
          if (conflict) throw new AppError('البريد الإلكتروني مستخدم بالفعل', 400);
          userDoc.email = email;
        }
        if (password) userDoc.password = password;
        await userDoc.save();
      } else if (email && password) {
        const existing = await User.findOne({ email });
        if (existing) throw new AppError('البريد الإلكتروني مستخدم بالفعل', 400);
        await User.create({ name: student.name, email, password, role: 'student', profileId: student._id });
      }
    }

    const userDoc = await User.findOne({ role: 'student', profileId: student._id }).select('email');
    res.json({ success: true, data: { ...student.toObject(), email: userDoc?.email ?? null } });
  } catch (err) {
    next(err);
  }
}

/** GET /students/:id/transfers — the student's track moves, newest first. */
export async function getStudentTransfers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const transfers = await TrackTransfer.find({ student: req.params.id })
      .sort({ createdAt: -1 })
      .populate('fromTrack', 'title')
      .populate('toTrack', 'title')
      .lean();
    res.json({ success: true, data: transfers });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const studentId = req.params.id;
    const links = await ParentStudent.find({ student: studentId });

    const now = new Date();
    const student = await Student.findOneAndUpdate({ _id: studentId, deletedAt: null }, { deletedAt: now });
    if (!student) throw new AppError('الطالب غير موجود', 404);

    // The student goes to the draft center; their login is closed and their
    // parent links removed so parents no longer see them.
    await User.updateMany({ role: 'student', profileId: studentId }, { deletedAt: now, isActive: false, $unset: { pushToken: 1 } });
    await ParentStudent.deleteMany({ student: studentId });

    // Deleting the parent account itself is opt-in (?withParent=true): a parent
    // can have other children, and removing their login is not implied by
    // removing one student.
    if (req.query.withParent === 'true') {
      for (const link of links) {
        const remaining = await ParentStudent.countDocuments({ parent: link.parent });
        if (remaining === 0) {
          await User.updateOne({ _id: link.parent, role: 'parent' }, { deletedAt: now, isActive: false, $unset: { pushToken: 1 } });
        }
      }
    }

    res.json({ success: true, message: 'تم حذف الطالب بنجاح' });
  } catch (err) {
    next(err);
  }
}
