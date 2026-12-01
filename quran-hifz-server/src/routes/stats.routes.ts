import { Router } from 'express';
import { getDashboardStats, getDashboardAlerts, getAttendanceTrend, getAttendanceByMasjid } from '../controllers/stats.controller';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/role';

const router = Router();

router.use(authenticate);
router.get('/dashboard', getDashboardStats);
router.get('/alerts', authorize('admin', 'supervisor'), getDashboardAlerts);
router.get('/attendance-trend', authorize('admin', 'supervisor'), getAttendanceTrend);
router.get('/attendance-by-masjid', authorize('admin', 'supervisor'), getAttendanceByMasjid);

export default router;
