import { Types } from 'mongoose';
import { User } from '../models/User.model';
import { Student } from '../models/Student.model';
import { ParentStudent } from '../models/ParentStudent.model';
import { getScope } from './scope';

/** Live (non-archived) track ids a teacher user teaches. */
async function teacherTrackIds(teacherUserId: string): Promise<Types.ObjectId[]> {
  const me = await User.findById(teacherUserId).select('role profileId').lean();
  if (me?.role !== 'teacher' || !me.profileId) return [];
  // From the cached scope rather than a tracks query (one round trip fewer).
  const pid = String(me.profileId);
  return (await getScope()).tracks
    .filter((t) => t.deletedAt === null && t.teachers.some((id) => String(id) === pid))
    .map((t) => t._id as Types.ObjectId);
}

/**
 * The student that links a teacher and a parent — a child of the parent who
 * sits in one of the teacher's live halqas — or null when they aren't linked.
 * Teacher↔parent conversations are only allowed while such a child exists.
 */
export async function linkingStudent(teacherUserId: string, parentUserId: string): Promise<string | null> {
  const trackIds = await teacherTrackIds(teacherUserId);
  if (!trackIds.length) return null;
  const childIds = (await ParentStudent.find({ parent: parentUserId }).select('student').lean()).map((l) => l.student);
  if (!childIds.length) return null;
  const child = await Student.findOne({ _id: { $in: childIds }, track: { $in: trackIds }, deletedAt: null }).select('_id').lean();
  return child ? String(child._id) : null;
}

/**
 * linkingStudent() for one user against many at once: a predicate telling
 * whether `other` may talk with me (same rules — a live child of the parent in
 * one of the teacher's live halqas). Costs 3–4 queries in total, not per user.
 */
export async function linkedWith(meId: string, role: string): Promise<(other: { _id: unknown; role: string; profileId?: unknown }) => boolean> {
  if (role === 'teacher') {
    const trackIds = await teacherTrackIds(meId);
    if (!trackIds.length) return () => false;
    const students = await Student.find({ track: { $in: trackIds }, deletedAt: null }).select('_id').lean();
    const parents = new Set((await ParentStudent.find({ student: { $in: students.map((s) => s._id) } }).select('parent').lean())
      .map((l) => String(l.parent)));
    return (o) => o.role === 'parent' && parents.has(String(o._id));
  }
  if (role === 'parent') {
    const childIds = (await ParentStudent.find({ parent: meId }).select('student').lean()).map((l) => l.student);
    if (!childIds.length) return () => false;
    const kids = await Student.find({ _id: { $in: childIds }, deletedAt: null }).select('track').lean();
    const kidTracks = new Set(kids.map((k) => String(k.track)));
    const tracks = (await getScope()).tracks.filter((t) => t.deletedAt === null && kidTracks.has(String(t._id)));
    const profiles = new Set(tracks.flatMap((t) => t.teachers.map(String)));
    return (o) => o.role === 'teacher' && !!o.profileId && profiles.has(String(o.profileId));
  }
  return () => false;
}

export type Contact = { userId: string; name: string; role: 'teacher' | 'parent'; subtitle: string };

/** Teacher → parents of their students; parent → teachers of their children. */
export async function contactsFor(userId: string, role: string): Promise<Contact[]> {
  if (role === 'teacher') {
    const trackIds = await teacherTrackIds(userId);
    const students = await Student.find({ track: { $in: trackIds }, deletedAt: null }).select('name').lean();
    const links = await ParentStudent.find({ student: { $in: students.map((s) => s._id) } }).lean();
    const parents = await User.find({ _id: { $in: links.map((l) => l.parent) } }).select('name').lean();
    const studentName = new Map(students.map((s) => [String(s._id), s.name]));
    const children = new Map<string, string[]>();
    for (const l of links) {
      const k = String(l.parent);
      children.set(k, [...(children.get(k) ?? []), studentName.get(String(l.student)) ?? '']);
    }
    return parents.map((p) => ({
      userId: String(p._id), name: p.name, role: 'parent' as const,
      subtitle: `ولي أمر ${(children.get(String(p._id)) ?? []).filter(Boolean).join('، ')}`,
    }));
  }
  if (role === 'parent') {
    const childIds = (await ParentStudent.find({ parent: userId }).lean()).map((l) => l.student);
    const kids = await Student.find({ _id: { $in: childIds } }).select('name track').lean();
    const kidTracks = new Set(kids.map((k) => String(k.track)));
    const tracks = (await getScope()).tracks.filter((t) => t.deletedAt === null && kidTracks.has(String(t._id)));
    const teacherProfileIds = tracks.flatMap((t) => t.teachers);
    const users = await User.find({ role: 'teacher', profileId: { $in: teacherProfileIds } }).select('name profileId').lean();
    return users.map((u) => {
      const t = tracks.find((tr) => tr.teachers.some((id) => String(id) === String(u.profileId)));
      return { userId: String(u._id), name: u.name, role: 'teacher' as const, subtitle: t ? `معلم ${t.title}` : 'معلم' };
    });
  }
  return [];
}
