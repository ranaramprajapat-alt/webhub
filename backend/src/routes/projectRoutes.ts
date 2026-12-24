import { Router } from 'express';
import {
  createProject,
  listProjects,
  getProject,
  updateProject,
  syncProject,
  deleteProject,
  getCategories,
  getHomeFeed,
} from '../controllers/projectController';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/home', optionalAuth, getHomeFeed);
router.get('/categories', getCategories);
router.get('/', optionalAuth, listProjects);
router.post('/', authenticate, createProject);

router.get('/:id', optionalAuth, getProject);
router.patch('/:id', authenticate, updateProject);
router.post('/:id/sync', authenticate, syncProject);
router.delete('/:id', authenticate, deleteProject);

export default router;
