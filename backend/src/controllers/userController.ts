import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middleware/auth';

export const getUserByUsername = async (req: Request, res: Response) => {
  const { username } = req.params;

  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      bio: true,
      websiteUrl: true,
      role: true,
      createdAt: true,
      githubAccount: {
        select: {
          githubUsername: true,
        },
      },
      _count: {
        select: {
          projects: true,
        },
      },
    },
  });

  if (!user) {
    return res.status(404).json({ message: 'User profile not found' });
  }

  // Calculate total views for this user's projects
  const totalViews = await prisma.project.aggregate({
    where: { ownerId: user.id, visibility: 'PUBLIC' },
    _sum: { viewCount: true },
  });

  return res.json({
    user: {
      ...user,
      totalViews: totalViews._sum.viewCount || 0,
      githubUsername: user.githubAccount?.githubUsername || null,
    },
  });
};

export const getUserProjects = async (req: AuthenticatedRequest, res: Response) => {
  const { username } = req.params;

  const targetUser = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
  });

  if (!targetUser) {
    return res.status(404).json({ message: 'User not found' });
  }

  const isOwner = req.user?.userId === targetUser.id;

  const projects = await prisma.project.findMany({
    where: {
      ownerId: targetUser.id,
      ...(!isOwner && { visibility: 'PUBLIC' }),
    },
    include: {
      category: true,
      technologies: true,
      _count: {
        select: { likes: true, bookmarks: true, comments: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ projects });
};

export const getUserBookmarks = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: req.user.userId },
    include: {
      project: {
        include: {
          owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          category: true,
          technologies: true,
          _count: { select: { likes: true, bookmarks: true, comments: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ bookmarks: bookmarks.map(b => b.project) });
};
