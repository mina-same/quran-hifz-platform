import { Router } from 'express';
import { getDashboardStats, getDashboardAlerts, getAttendanceTrend, getAttendanceByMasjid } from '../controllers/stats.controller';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/role';
import { cacheJson } from '../lib/cache';

const router = Router();

router.use(authenticate);
router.get('/dashboard', cacheJson, getDashboardStats);
router.get('/alerts', authorize('admin', 'supervisor'), cacheJson, getDashboardAlerts);
router.get('/attendance-trend', authorize('admin', 'supervisor'), cacheJson, getAttendanceTrend);
router.get('/attendance-by-masjid', authorize('admin', 'supervisor'), cacheJson, getAttendanceByMasjid);

export default router;
