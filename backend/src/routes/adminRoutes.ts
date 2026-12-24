import { Router } from 'express';
import {
  getAdminStats,
  getAdminUsers,
  updateUserStatus,
  getAdminProjects,
  toggleFeaturedProject,
  getReports,
  resolveReport,
} from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/stats', getAdminStats);
router.get('/users', getAdminUsers);
router.patch('/users/:id/status', updateUserStatus);

router.get('/projects', getAdminProjects);
router.patch('/projects/:id/featured', toggleFeaturedProject);

router.get('/reports', getReports);
router.patch('/reports/:id/status', resolveReport);

export default router;
