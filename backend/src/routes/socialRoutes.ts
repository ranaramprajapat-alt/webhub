import { Router } from 'express';
import {
  likeProject,
  unlikeProject,
  bookmarkProject,
  unbookmarkProject,
  getComments,
  addComment,
  deleteComment,
  reportProject,
} from '../controllers/socialController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/projects/:id/like', authenticate, likeProject);
router.delete('/projects/:id/like', authenticate, unlikeProject);

router.post('/projects/:id/bookmark', authenticate, bookmarkProject);
router.delete('/projects/:id/bookmark', authenticate, unbookmarkProject);

router.get('/projects/:id/comments', getComments);
router.post('/projects/:id/comments', authenticate, addComment);
router.delete('/comments/:id', authenticate, deleteComment);

router.post('/projects/:id/report', authenticate, reportProject);

export default router;
