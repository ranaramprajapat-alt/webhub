import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { config } from '../config';
import {
  exchangeOAuthCode,
  getAuthenticatedGithubUser,
  getUserRepositories,
  getRepoDetails,
  getRepoReadme,
  getRepoFileTree,
  getRepoFileContent,
} from '../utils/github';
import { AuthenticatedRequest } from '../middleware/auth';

export const getConnectUrl = async (req: Request, res: Response) => {
  const scope = 'read:user,repo';
  const url = `https://github.com/login/oauth/authorize?client_id=${config.github.clientId}&redirect_uri=${encodeURIComponent(
    config.github.callbackUrl
  )}&scope=${scope}`;
  return res.redirect(url);
};

export const handleCallback = async (req: Request, res: Response) => {
  const { code } = req.query;
  if (!code || typeof code !== 'string') {
    return res.status(400).redirect(`${config.frontendUrl}/dashboard/github?error=missing_code`);
  }

  try {
    const { access_token, scope } = await exchangeOAuthCode(code);
    const ghUser = await getAuthenticatedGithubUser(access_token);

    // If logged in user exists in token session, link to that user
    const token = req.cookies?.token;
    if (token) {
      const { verifyToken } = require('../utils/jwt');
      try {
        const decoded = verifyToken(token);
        await prisma.githubAccount.upsert({
          where: { userId: decoded.userId },
          update: {
            githubUserId: ghUser.id.toString(),
            githubUsername: ghUser.login,
            accessToken: access_token,
            scope: scope || null,
          },
          create: {
            userId: decoded.userId,
            githubUserId: ghUser.id.toString(),
            githubUsername: ghUser.login,
            accessToken: access_token,
            scope: scope || null,
          },
        });
        return res.redirect(`${config.frontendUrl}/dashboard/github?success=connected`);
      } catch (e) {
        // Fallthrough if token invalid
      }
    }

    return res.redirect(`${config.frontendUrl}/dashboard/github?success=connected`);
  } catch (err: any) {
    console.error('GitHub Callback Error:', err);
    return res.redirect(`${config.frontendUrl}/dashboard/github?error=${encodeURIComponent(err.message)}`);
  }
};

export const connectPAT = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { githubUsername, token } = req.body;

  if (!githubUsername || !token) {
    return res.status(400).json({ message: 'GitHub username and Personal Access Token are required' });
  }

  try {
    const ghUser = await getAuthenticatedGithubUser(token);
    await prisma.githubAccount.upsert({
      where: { userId: req.user.userId },
      update: {
        githubUserId: ghUser.id.toString(),
        githubUsername: ghUser.login,
        accessToken: token,
      },
      create: {
        userId: req.user.userId,
        githubUserId: ghUser.id.toString(),
        githubUsername: ghUser.login,
        accessToken: token,
      },
    });

    return res.json({ message: 'GitHub connected successfully', githubUsername: ghUser.login });
  } catch (err: any) {
    return res.status(400).json({ message: 'Failed to verify GitHub token: ' + err.message });
  }
};

export const disconnectGithub = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  await prisma.githubAccount.deleteMany({
    where: { userId: req.user.userId },
  });

  return res.json({ message: 'GitHub account disconnected' });
};

export const getRepositories = async (req: AuthenticatedRequest, res: Response) => {
  const search = req.query.search as string;
  let accessToken: string | undefined;

  if (req.user) {
    const ghAcc = await prisma.githubAccount.findUnique({ where: { userId: req.user.userId } });
    if (ghAcc) accessToken = ghAcc.accessToken;
  }

  try {
    const repos = await getUserRepositories(accessToken, search);
    return res.json({ repositories: repos });
  } catch (err: any) {
    return res.status(500).json({ message: 'Failed to fetch GitHub repositories: ' + err.message });
  }
};

export const getRepoByName = async (req: AuthenticatedRequest, res: Response) => {
  const { owner, repo } = req.params;
  let accessToken: string | undefined;

  if (req.user) {
    const ghAcc = await prisma.githubAccount.findUnique({ where: { userId: req.user.userId } });
    if (ghAcc) accessToken = ghAcc.accessToken;
  }

  try {
    const details = await getRepoDetails(owner, repo, accessToken);
    const readme = await getRepoReadme(owner, repo, accessToken);
    return res.json({ ...details, readme });
  } catch (err: any) {
    return res.status(404).json({ message: 'Repository not found on GitHub: ' + err.message });
  }
};

export const getFileTree = async (req: AuthenticatedRequest, res: Response) => {
  const { owner, repo } = req.params;
  const branch = (req.query.branch as string) || 'main';
  let accessToken: string | undefined;

  if (req.user) {
    const ghAcc = await prisma.githubAccount.findUnique({ where: { userId: req.user.userId } });
    if (ghAcc) accessToken = ghAcc.accessToken;
  }

  try {
    const tree = await getRepoFileTree(owner, repo, branch, accessToken);
    return res.json({ tree });
  } catch (err: any) {
    return res.status(500).json({ message: 'Failed to fetch repository file tree' });
  }
};

export const getFileContent = async (req: AuthenticatedRequest, res: Response) => {
  const { owner, repo } = req.params;
  const filePath = req.query.path as string;

  if (!filePath) {
    return res.status(400).json({ message: 'File path query parameter required' });
  }

  let accessToken: string | undefined;
  if (req.user) {
    const ghAcc = await prisma.githubAccount.findUnique({ where: { userId: req.user.userId } });
    if (ghAcc) accessToken = ghAcc.accessToken;
  }

  try {
    const content = await getRepoFileContent(owner, repo, filePath, accessToken);
    return res.json({ content, path: filePath });
  } catch (err: any) {
    return res.status(404).json({ message: 'File not found or unreadable' });
  }
};
