import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middleware/auth';

export const getAdminStats = async (req: AuthenticatedRequest, res: Response) => {
  const [totalUsers, connectedGithub, totalProjects, publicProjects, totalViews, totalLikes, totalComments, pendingReports] =
    await Promise.all([
      prisma.user.count(),
      prisma.githubAccount.count(),
      prisma.project.count(),
      prisma.project.count({ where: { visibility: 'PUBLIC' } }),
      prisma.project.aggregate({ _sum: { viewCount: true } }),
      prisma.like.count(),
      prisma.comment.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
    ]);

  return res.json({
    stats: {
      totalUsers,
      connectedGithub,
      totalProjects,
      publicProjects,
      privateProjects: totalProjects - publicProjects,
      totalViews: totalViews._sum.viewCount || 0,
      totalLikes,
      totalComments,
      pendingReports,
    },
  });
};

export const getAdminUsers = async (req: AuthenticatedRequest, res: Response) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      email: true,
      displayName: true,
      avatarUrl: true,
      role: true,
      status: true,
      createdAt: true,
      githubAccount: { select: { githubUsername: true } },
      _count: { select: { projects: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ users });
};

export const updateUserStatus = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body; // "ACTIVE" | "SUSPENDED"

  if (!['ACTIVE', 'SUSPENDED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value' });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { status },
  });

  return res.json({ message: `User status updated to ${status}`, user: updated });
};

export const getAdminProjects = async (req: AuthenticatedRequest, res: Response) => {
  const projects = await prisma.project.findMany({
    include: {
      owner: { select: { id: true, username: true, displayName: true } },
      category: true,
      _count: { select: { likes: true, reports: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ projects });
};

export const toggleFeaturedProject = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  const updated = await prisma.project.update({
    where: { id },
    data: { featured: !project.featured },
  });

  return res.json({ message: `Project featured status set to ${updated.featured}`, featured: updated.featured });
};

export const getReports = async (req: AuthenticatedRequest, res: Response) => {
  const reports = await prisma.report.findMany({
    include: {
      reporter: { select: { id: true, username: true } },
      project: { select: { id: true, title: true, githubUrl: true, ownerId: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ reports });
};

export const resolveReport = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body; // "RESOLVED" | "DISMISSED"

  const report = await prisma.report.update({
    where: { id },
    data: { status },
  });

  return res.json({ message: 'Report updated', report });
};
