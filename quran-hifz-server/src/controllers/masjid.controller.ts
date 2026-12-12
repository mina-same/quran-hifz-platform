import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Masjid } from '../models/Masjid.model';
import { Track } from '../models/Track.model';
import { AppError } from '../middleware/error';
import { supervisorGenderOf } from '../lib/supervisorScope';

const masjidSchema = z.object({
  name:     z.string().min(2, 'اسم المسجد مطلوب'),
  location: z.string().min(2, 'الموقع مطلوب'),
  gender:   z.enum(['male', 'female'], { error: 'يجب تحديد جنس المسجد' }),
});

export async function getMasajid(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const supervisorGender = supervisorGenderOf(req);
    // Masajid and every live track load side by side (one round trip less);
    // tracks of other masajid are simply never grouped. `masjid` is selected
    // only to group by and stripped again so each track keeps its old shape.
    const [masajid, liveTracks] = await Promise.all([
      Masjid.find(supervisorGender ? { gender: supervisorGender, deletedAt: null } : { deletedAt: null }).sort({ name: 1 }),
      Track.find({ deletedAt: null })
        .populate('teachers', 'name')
        .select('title daysPerWeek timeSlot maxStudents status masjid'),
    ]);
    const masjidIds = new Set(masajid.map((m) => String(m._id)));
    const allTracks = liveTracks.filter((tr) => masjidIds.has(String(tr.masjid)));
    const tracksByMasjid = new Map<string, Record<string, unknown>[]>();
    for (const tr of allTracks) {
      const { masjid, ...rest } = tr.toObject();
      const key = String(masjid);
      if (!tracksByMasjid.has(key)) tracksByMasjid.set(key, []);
      tracksByMasjid.get(key)!.push(rest);
    }
    const enriched = masajid.map((m) => ({ ...m.toObject(), tracks: tracksByMasjid.get(String(m._id)) ?? [] }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
}

export async function getMasjid(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const masjid = await Masjid.findById(req.params.id);
    if (!masjid) throw new AppError('المسجد غير موجود', 404);

    const supervisorGender = supervisorGenderOf(req);
    if (supervisorGender && masjid.gender !== supervisorGender) {
      throw new AppError('المسجد غير موجود', 404);
    }

    const tracks = await Track.find({ masjid: masjid._id, deletedAt: null }).populate('teachers', 'name specialty');
    res.json({ success: true, data: { ...masjid.toObject(), tracks } });
  } catch (err) {
    next(err);
  }
}

export async function createMasjid(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = masjidSchema.parse(req.body);
    const masjid = await Masjid.create(data);
    res.status(201).json({ success: true, data: masjid });
  } catch (err) {
    next(err);
  }
}

export async function updateMasjid(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = masjidSchema.partial().parse(req.body);
    const masjid = await Masjid.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!masjid) throw new AppError('المسجد غير موجود', 404);
    res.json({ success: true, data: masjid });
  } catch (err) {
    next(err);
  }
}

export async function deleteMasjid(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Draft (deleted) tracks don't block: only tracks still in use do.
    const activeTracks = await Track.countDocuments({ masjid: req.params.id, deletedAt: null });
    if (activeTracks > 0) {
      throw new AppError('لا يمكن حذف مسجد به مسارات — احذف أو انقل المسارات أولاً', 400);
    }
    const masjid = await Masjid.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { deletedAt: new Date() });
    if (!masjid) throw new AppError('المسجد غير موجود', 404);
    res.json({ success: true, message: 'تم حذف المسجد بنجاح' });
  } catch (err) {
    next(err);
  }
}
