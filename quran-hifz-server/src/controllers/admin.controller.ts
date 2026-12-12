import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { User } from '../models/User.model';
import { Student } from '../models/Student.model';
import { ParentStudent } from '../models/ParentStudent.model';
import { Teacher } from '../models/Teacher.model';
import { Track } from '../models/Track.model';
import { Masjid } from '../models/Masjid.model';
import { AppError } from '../middleware/error';
import { supervisorGenderOf, trackIdsForGender } from '../lib/supervisorScope';

const updateParentSchema = z.object({
  name:        z.string().min(2, 'الاسم مطلوب').optional(),
  email:       z.string().email('البريد الإلكتروني غير صحيح').optional(),
  newPassword: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل').optional(),
});

const createParentSchema = z.object({
  name:     z.string().min(2, 'الاسم مطلوب'),
  email:    z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
  phone:    z.string().optional(),
});

const createSupervisorSchema = z.object({
  name:     z.string().min(2, 'الاسم مطلوب'),
  email:    z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
  gender:   z.enum(['male', 'female'], { error: 'يجب تحديد الفئة (بنين/بنات)' }),
});

export async function getParents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // A supervisor is scoped to one gender's masajid — restrict to parents
    // with at least one child in a track under that scope, same boundary
    // student.controller.ts/track.controller.ts already enforce.
    // Parents, links and (for a supervisor) in-scope students are small sets:
    // load them side by side and narrow here — one round trip, not up to four.
    const supervisorGender = supervisorGenderOf(req);
    const allowedTrackIds = supervisorGender ? await trackIdsForGender(supervisorGender) : null;
    const [allParents, everyLink, scopedStudents] = await Promise.all([
      User.find({ role: 'parent', deletedAt: null }).sort({ name: 1 }),
      // Sorted like the old per-parent query's {parent, student} index order.
      ParentStudent.find({}).sort({ parent: 1, student: 1 }).populate('student', 'name path'),
      allowedTrackIds ? Student.find({ track: { $in: allowedTrackIds }, deletedAt: null }).select('_id').lean() : null,
    ]);
    const studentIdOf = (l: (typeof everyLink)[number]) => {
      const st = l.student as unknown as { _id?: unknown } | null;
      return st?._id ? String(st._id) : '';
    };
    let parents = allParents;
    if (scopedStudents) {
      const inScope = new Set(scopedStudents.map((s) => String(s._id)));
      const scopedParentIds = new Set(everyLink.filter((l) => inScope.has(studentIdOf(l))).map((l) => String(l.parent)));
      parents = allParents.filter((p) => scopedParentIds.has(String(p._id)));
    }
    const parentIds = new Set(parents.map((p) => String(p._id)));
    const allLinks = everyLink.filter((l) => parentIds.has(String(l.parent)));
    const linksByParent = new Map<string, typeof allLinks>();
    for (const l of allLinks) {
      const key = String(l.parent);
      if (!linksByParent.has(key)) linksByParent.set(key, []);
      linksByParent.get(key)!.push(l);
    }
    const enriched = parents.map((p) => {
        const links = linksByParent.get(String(p._id)) ?? [];
        return {
          _id:      p._id,
          name:     p.name,
          email:    p.email,
          isActive: p.isActive,
          // `student` populates to null when the link is stale (its Student was
          // deleted without cleaning up ParentStudent) — drop those rather than
          // sending null into a list the client renders `.name` off of.
          children: links.map((l) => l.student).filter(Boolean),
        };
    });
    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createParent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = createParentSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email });
    if (existing) throw new AppError('البريد الإلكتروني مستخدم بالفعل', 400);
    const parent = await User.create({ name: data.name, email: data.email, password: data.password, role: 'parent' });
    res.status(201).json({
      success: true,
      data: { _id: parent._id, name: parent.name, email: parent.email },
      credentials: { email: data.email, password: data.password },
    });
  } catch (err) {
    next(err);
  }
}

export async function getSupervisors(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const supervisors = await User.find({ role: 'supervisor', deletedAt: null }).sort({ name: 1 });
    res.json({
      success: true,
      count: supervisors.length,
      data: supervisors.map((s) => ({
        _id: s._id, name: s.name, email: s.email, isActive: s.isActive, gender: s.supervisorGender,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createSupervisor(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = createSupervisorSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email });
    if (existing) throw new AppError('البريد الإلكتروني مستخدم بالفعل', 400);
    const supervisor = await User.create({
      name: data.name, email: data.email, password: data.password,
      role: 'supervisor', supervisorGender: data.gender,
    });
    res.status(201).json({
      success: true,
      data: { _id: supervisor._id, name: supervisor.name, email: supervisor.email, gender: supervisor.supervisorGender },
      credentials: { email: data.email, password: data.password },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSupervisor(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const supervisor = await User.findOneAndUpdate(
      { _id: req.params.supervisorId, role: 'supervisor', deletedAt: null },
      { deletedAt: new Date(), isActive: false, $unset: { pushToken: 1 } },
    );
    if (!supervisor) throw new AppError('المشرف غير موجود', 404);
    res.json({ success: true, message: 'تم حذف حساب المشرف بنجاح' });
  } catch (err) {
    next(err);
  }
}

export async function linkChild(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { parentId, studentId } = req.params;
    const parent = await User.findOne({ _id: parentId, role: 'parent' });
    if (!parent) throw new AppError('ولي الأمر غير موجود', 404);
    const student = await Student.findById(studentId);
    if (!student) throw new AppError('الطالب غير موجود', 404);
    await ParentStudent.findOneAndUpdate(
      { parent: parentId, student: studentId },
      { parent: parentId, student: studentId },
      { upsert: true, new: true },
    );
    res.json({ success: true, message: 'تم ربط الطالب بولي الأمر' });
  } catch (err) {
    next(err);
  }
}

export async function unlinkChild(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { parentId, studentId } = req.params;
    await ParentStudent.findOneAndDelete({ parent: parentId, student: studentId });
    res.json({ success: true, message: 'تم إلغاء الربط' });
  } catch (err) {
    next(err);
  }
}

export async function updateParent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, newPassword } = updateParentSchema.parse(req.body);
    const parent = await User.findOne({ _id: req.params.parentId, role: 'parent' });
    if (!parent) throw new AppError('ولي الأمر غير موجود', 404);

    if (name)  parent.name = name;
    if (email && email !== parent.email) {
      const conflict = await User.findOne({ email, _id: { $ne: parent._id } });
      if (conflict) throw new AppError('البريد الإلكتروني مستخدم بالفعل', 400);
      parent.email = email;
    }
    if (newPassword) parent.password = newPassword;
    await parent.save();

    res.json({ success: true, data: { _id: parent._id, name: parent.name, email: parent.email } });
  } catch (err) {
    next(err);
  }
}

export async function getStudentParent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const link = await ParentStudent.findOne({ student: req.params.studentId })
      .populate('parent', 'name email');
    res.json({ success: true, data: link ? link.parent : null });
  } catch (err) {
    next(err);
  }
}

export async function setStudentParent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { studentId } = req.params;
    const { parentId } = req.body as { parentId: string };

    if (parentId) {
      const parent = await User.findOne({ _id: parentId, role: 'parent' });
      if (!parent) throw new AppError('ولي الأمر غير موجود', 404);
      await ParentStudent.findOneAndUpdate(
        { student: studentId },
        { parent: parentId, student: studentId },
        { upsert: true, new: true },
      );
    } else {
      await ParentStudent.findOneAndDelete({ student: studentId });
    }

    res.json({ success: true, message: 'تم تحديث ولي الأمر' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /admin/drafts — everything deleted from the UI, newest first, grouped by
 * type. View only: restoring is done by a developer, not from the app.
 */
export async function getDrafts(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = { deletedAt: { $ne: null } };
    const newest = { deletedAt: -1 as const };
    const [tracks, masajid, students, teachers, users] = await Promise.all([
      Track.find(deleted).sort(newest).select('title masjid deletedAt').populate('masjid', 'name').lean(),
      Masjid.find(deleted).sort(newest).select('name location gender deletedAt').lean(),
      Student.find(deleted).sort(newest).select('name track deletedAt').populate('track', 'title').lean(),
      Teacher.find(deleted).sort(newest).select('name deletedAt').lean(),
      User.find({ ...deleted, role: { $in: ['parent', 'supervisor'] } }).sort(newest).select('name email role deletedAt').lean(),
    ]);
    res.json({
      success: true,
      data: {
        tracks,
        masajid,
        students,
        teachers,
        parents: users.filter((u) => u.role === 'parent'),
        supervisors: users.filter((u) => u.role === 'supervisor'),
      },
    });
  } catch (err) {
    next(err);
  }
}
