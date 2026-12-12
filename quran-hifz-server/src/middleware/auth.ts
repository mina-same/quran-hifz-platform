import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';
import { cached } from '../lib/cache';
import { User } from '../models/User.model';

interface JwtPayload {
  id: string;
  role: string;
  name: string;
  supervisorGender?: 'male' | 'female';
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  const token  = header?.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    res.status(401).json({ success: false, message: 'غير مصرح: لم يتم إرسال رمز التحقق' });
    return;
  }

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, ENV.JWT_SECRET) as JwtPayload;
  } catch {
    res.status(401).json({ success: false, message: 'رمز التحقق غير صالح أو منتهي الصلاحية' });
    return;
  }

  try {
    // A deleted account (draft center) loses access when its token expires or,
    // sooner, once this check's cache entry goes (lib/cache.ts: any successful
    // write on this instance, else ≤ 2 min on other instances).
    const alive = await cached(`auth:${payload.id}`, async () => Boolean(await User.exists({ _id: payload.id, deletedAt: null })));
    if (!alive) {
      res.status(401).json({ success: false, message: 'تم حذف هذا الحساب' });
      return;
    }
    req.user = {
      id: payload.id,
      role: payload.role as never,
      name: payload.name,
      supervisorGender: payload.supervisorGender,
    };
    next();
  } catch (err) {
    next(err);
  }
}
