import { Router } from 'express';
import { getUserByUsername, getUserProjects, getUserBookmarks } from '../controllers/userController';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/bookmarks/me', authenticate, getUserBookmarks);
router.get('/:username', getUserByUsername);
router.get('/:username/projects', optionalAuth, getUserProjects);

export default router;
