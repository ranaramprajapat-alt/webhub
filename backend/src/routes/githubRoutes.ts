import { Router } from 'express';
import {
  getConnectUrl,
  handleCallback,
  connectPAT,
  disconnectGithub,
  getRepositories,
  getRepoByName,
  getFileTree,
  getFileContent,
} from '../controllers/githubController';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/connect', getConnectUrl);
router.get('/callback', handleCallback);
router.post('/connect-pat', authenticate, connectPAT);
router.delete('/disconnect', authenticate, disconnectGithub);

router.get('/repos', optionalAuth, getRepositories);
router.get('/repos/:owner/:repo', optionalAuth, getRepoByName);
router.get('/repos/:owner/:repo/tree', optionalAuth, getFileTree);
router.get('/repos/:owner/:repo/file', optionalAuth, getFileContent);

export default router;
