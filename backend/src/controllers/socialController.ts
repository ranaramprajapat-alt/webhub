import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middleware/auth';

export const likeProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  try {
    await prisma.like.create({
      data: {
        userId: req.user.userId,
        projectId: id,
      },
    });
    return res.json({ message: 'Project liked', isLiked: true });
  } catch (err) {
    return res.status(400).json({ message: 'Project already liked' });
  }
};

export const unlikeProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  await prisma.like.deleteMany({
    where: {
      userId: req.user.userId,
      projectId: id,
    },
  });
  return res.json({ message: 'Like removed', isLiked: false });
};

export const bookmarkProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  try {
    await prisma.bookmark.create({
      data: {
        userId: req.user.userId,
        projectId: id,
      },
    });
    return res.json({ message: 'Project bookmarked', isBookmarked: true });
  } catch (err) {
    return res.status(400).json({ message: 'Project already bookmarked' });
  }
};

export const unbookmarkProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  await prisma.bookmark.deleteMany({
    where: {
      userId: req.user.userId,
      projectId: id,
    },
  });
  return res.json({ message: 'Bookmark removed', isBookmarked: false });
};

export const getComments = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const comments = await prisma.comment.findMany({
    where: { projectId: id },
    include: {
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ comments });
};

export const addComment = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  const schema = z.object({
    content: z.string().min(1).max(500),
  });

  const { content } = schema.parse(req.body);

  const comment = await prisma.comment.create({
    data: {
      userId: req.user.userId,
      projectId: id,
      content,
    },
    include: {
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });

  return res.status(201).json({ comment });
};

export const deleteComment = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  const comment = await prisma.comment.findUnique({
    where: { id },
    include: { project: true },
  });

  if (!comment) return res.status(404).json({ message: 'Comment not found' });

  if (comment.userId !== req.user.userId && comment.project.ownerId !== req.user.userId && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Not authorized to delete this comment' });
  }

  await prisma.comment.delete({ where: { id } });
  return res.json({ message: 'Comment deleted' });
};

export const reportProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  const { id } = req.params;

  const schema = z.object({
    reason: z.string().min(3),
    description: z.string().optional(),
  });

  const data = schema.parse(req.body);

  const report = await prisma.report.create({
    data: {
      reporterId: req.user.userId,
      projectId: id,
      reason: data.reason,
      description: data.description || null,
    },
  });

  return res.status(201).json({ message: 'Report submitted successfully', report });
};
