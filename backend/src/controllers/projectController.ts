import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middleware/auth';
import { getRepoDetails, getRepoReadme } from '../utils/github';

const projectCreateSchema = z.object({
  githubRepoId: z.string(),
  githubOwner: z.string(),
  githubRepoName: z.string(),
  githubUrl: z.string().url(),
  defaultBranch: z.string().default('main'),
  title: z.string().min(3).max(100),
  description: z.string().min(10).max(1000),
  thumbnailUrl: z.string().url().or(z.literal('')).optional(),
  liveUrl: z.string().url().or(z.literal('')).optional(),
  categoryId: z.string().optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  allowComments: z.boolean().default(true),
  allowDownload: z.boolean().default(true),
  technologies: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
});

export const createProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const data = projectCreateSchema.parse(req.body);

  // Check if project already exists for this owner and repo
  const existing = await prisma.project.findFirst({
    where: {
      ownerId: req.user.userId,
      githubOwner: data.githubOwner,
      githubRepoName: data.githubRepoName,
    },
  });

  if (existing) {
    return res.status(400).json({ message: 'You have already imported this GitHub repository' });
  }

  const project = await prisma.project.create({
    data: {
      ownerId: req.user.userId,
      githubRepoId: data.githubRepoId,
      githubOwner: data.githubOwner,
      githubRepoName: data.githubRepoName,
      githubUrl: data.githubUrl,
      defaultBranch: data.defaultBranch,
      title: data.title,
      description: data.description,
      thumbnailUrl: data.thumbnailUrl || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
      liveUrl: data.liveUrl || '',
      categoryId: data.categoryId || null,
      visibility: data.visibility,
      allowComments: data.allowComments,
      allowDownload: data.allowDownload,
      technologies: {
        create: (data.technologies || []).map(tech => ({ name: tech })),
      },
    },
    include: {
      owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      category: true,
      technologies: true,
    },
  });

  return res.status(201).json({ project });
};

export const listProjects = async (req: AuthenticatedRequest, res: Response) => {
  const page = parseInt((req.query.page as string) || '1', 10);
  const limit = parseInt((req.query.limit as string) || '12', 10);
  const search = req.query.search as string;
  const category = req.query.category as string;
  const technology = req.query.technology as string;
  const sort = (req.query.sort as string) || 'latest';
  const ownerId = req.query.ownerId as string;

  const skip = (page - 1) * limit;

  const whereClause: any = {
    visibility: 'PUBLIC',
  };

  if (ownerId) {
    whereClause.ownerId = ownerId;
    // If viewing own projects, allow private
    if (req.user && req.user.userId === ownerId) {
      delete whereClause.visibility;
    }
  }

  if (category) {
    whereClause.category = { slug: category };
  }

  if (technology) {
    whereClause.technologies = {
      some: { name: { equals: technology } },
    };
  }

  if (search) {
    const q = search.toLowerCase();
    whereClause.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { githubRepoName: { contains: q } },
      { owner: { username: { contains: q } } },
      { owner: { displayName: { contains: q } } },
    ];
  }

  let orderBy: any = { createdAt: 'desc' };

  if (sort === 'popular') {
    orderBy = { viewCount: 'desc' };
  } else if (sort === 'featured') {
    whereClause.featured = true;
  }

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where: whereClause,
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        category: true,
        technologies: true,
        _count: { select: { likes: true, bookmarks: true, comments: true } },
      },
      orderBy,
      skip,
      take: limit,
    }),
    prisma.project.count({ where: whereClause }),
  ]);

  // Compute trending score if requested
  let sortedProjects = projects;
  if (sort === 'trending') {
    sortedProjects = [...projects].sort((a, b) => {
      const scoreA = a.viewCount * 1 + a._count.likes * 5 + a._count.bookmarks * 3 + a._count.comments * 2;
      const scoreB = b.viewCount * 1 + b._count.likes * 5 + b._count.bookmarks * 3 + b._count.comments * 2;
      return scoreB - scoreA;
    });
  }

  // Attach user like/bookmark flag if logged in
  let userLikes: Set<string> = new Set();
  let userBookmarks: Set<string> = new Set();

  if (req.user) {
    const projectIds = sortedProjects.map(p => p.id);
    const [likes, bookmarks] = await Promise.all([
      prisma.like.findMany({
        where: { userId: req.user.userId, projectId: { in: projectIds } },
      }),
      prisma.bookmark.findMany({
        where: { userId: req.user.userId, projectId: { in: projectIds } },
      }),
    ]);

    userLikes = new Set(likes.map(l => l.projectId));
    userBookmarks = new Set(bookmarks.map(b => b.projectId));
  }

  const formatted = sortedProjects.map(p => ({
    ...p,
    isLiked: userLikes.has(p.id),
    isBookmarked: userBookmarks.has(p.id),
    likeCount: p._count.likes,
    bookmarkCount: p._count.bookmarks,
    commentCount: p._count.comments,
  }));

  return res.json({
    projects: formatted,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getProject = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true, websiteUrl: true } },
      category: true,
      technologies: true,
      _count: { select: { likes: true, bookmarks: true, comments: true } },
    },
  });

  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }

  // Check access for private projects
  if (project.visibility === 'PRIVATE') {
    if (!req.user || (req.user.userId !== project.ownerId && req.user.role !== 'ADMIN')) {
      return res.status(403).json({ message: 'This project is private' });
    }
  }

  // Increment view count (throttled)
  await prisma.project.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });

  // Fetch GitHub README
  let readme = '';
  try {
    readme = await getRepoReadme(project.githubOwner, project.githubRepoName);
  } catch (err) {
    readme = '# ' + project.title + '\n\nSource code repository: ' + project.githubUrl;
  }

  // Check user interaction
  let isLiked = false;
  let isBookmarked = false;

  if (req.user) {
    const [like, bookmark] = await Promise.all([
      prisma.like.findUnique({
        where: { userId_projectId: { userId: req.user.userId, projectId: id } },
      }),
      prisma.bookmark.findUnique({
        where: { userId_projectId: { userId: req.user.userId, projectId: id } },
      }),
    ]);
    isLiked = !!like;
    isBookmarked = !!bookmark;
  }

  return res.json({
    project: {
      ...project,
      readme,
      isLiked,
      isBookmarked,
      likeCount: project._count.likes,
      bookmarkCount: project._count.bookmarks,
      commentCount: project._count.comments,
    },
  });
};

export const updateProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const { id } = req.params;

  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  if (project.ownerId !== req.user.userId && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Not authorized to update this project' });
  }

  const updateSchema = z.object({
    title: z.string().min(3).max(100).optional(),
    description: z.string().min(10).max(1000).optional(),
    thumbnailUrl: z.string().url().or(z.literal('')).optional(),
    liveUrl: z.string().url().or(z.literal('')).optional(),
    categoryId: z.string().nullable().optional(),
    visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
    allowComments: z.boolean().optional(),
    allowDownload: z.boolean().optional(),
    technologies: z.array(z.string()).optional(),
  });

  const data = updateSchema.parse(req.body);

  if (data.technologies) {
    await prisma.projectTechnology.deleteMany({ where: { projectId: id } });
    await prisma.projectTechnology.createMany({
      data: data.technologies.map(t => ({ projectId: id, name: t })),
    });
  }

  const updated = await prisma.project.update({
    where: { id },
    data: {
      ...(data.title && { title: data.title }),
      ...(data.description && { description: data.description }),
      ...(data.thumbnailUrl !== undefined && { thumbnailUrl: data.thumbnailUrl }),
      ...(data.liveUrl !== undefined && { liveUrl: data.liveUrl }),
      ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
      ...(data.visibility && { visibility: data.visibility }),
      ...(data.allowComments !== undefined && { allowComments: data.allowComments }),
      ...(data.allowDownload !== undefined && { allowDownload: data.allowDownload }),
    },
    include: {
      category: true,
      technologies: true,
    },
  });

  return res.json({ message: 'Project updated successfully', project: updated });
};

export const syncProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const { id } = req.params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  if (project.ownerId !== req.user.userId && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Not authorized to sync this project' });
  }

  try {
    const details = await getRepoDetails(project.githubOwner, project.githubRepoName);

    // Merge detected tech
    const existingTech = await prisma.projectTechnology.findMany({ where: { projectId: id } });
    const techSet = new Set(existingTech.map(t => t.name));
    details.detectedTechnologies.forEach((t: string) => techSet.add(t));

    await prisma.projectTechnology.deleteMany({ where: { projectId: id } });
    await prisma.projectTechnology.createMany({
      data: Array.from(techSet).map(name => ({ projectId: id, name })),
    });

    const updated = await prisma.project.update({
      where: { id },
      data: {
        defaultBranch: details.defaultBranch,
        lastSyncedAt: new Date(),
      },
      include: {
        technologies: true,
      },
    });

    return res.json({ message: 'Project metadata synchronized with GitHub', project: updated });
  } catch (err: any) {
    return res.status(500).json({ message: 'Failed to sync repository with GitHub: ' + err.message });
  }
};

export const deleteProject = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const { id } = req.params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  if (project.ownerId !== req.user.userId && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Not authorized to delete this project' });
  }

  await prisma.project.delete({ where: { id } });
  return res.json({ message: 'Project deleted successfully' });
};

export const getCategories = async (req: Request, res: Response) => {
  const categories = await prisma.category.findMany({
    include: {
      _count: { select: { projects: true } },
    },
  });
  return res.json({ categories });
};

export const getHomeFeed = async (req: AuthenticatedRequest, res: Response) => {
  const whereClause: any = { visibility: 'PUBLIC' };

  const [featured, trendingRaw, latest, categories] = await Promise.all([
    prisma.project.findMany({
      where: { ...whereClause, featured: true },
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        category: true,
        technologies: true,
        _count: { select: { likes: true, bookmarks: true, comments: true } },
      },
      take: 3,
    }),
    prisma.project.findMany({
      where: whereClause,
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        category: true,
        technologies: true,
        _count: { select: { likes: true, bookmarks: true, comments: true } },
      },
      take: 8,
    }),
    prisma.project.findMany({
      where: whereClause,
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        category: true,
        technologies: true,
        _count: { select: { likes: true, bookmarks: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.category.findMany({
      include: {
        _count: { select: { projects: true } },
      },
    }),
  ]);

  const trending = [...trendingRaw].sort((a, b) => {
    const scoreA = a.viewCount * 1 + a._count.likes * 5 + a._count.bookmarks * 3 + a._count.comments * 2;
    const scoreB = b.viewCount * 1 + b._count.likes * 5 + b._count.bookmarks * 3 + b._count.comments * 2;
    return scoreB - scoreA;
  });

  let userLikes: Set<string> = new Set();
  let userBookmarks: Set<string> = new Set();

  if (req.user) {
    const allIds = Array.from(new Set([...featured.map(p => p.id), ...trending.map(p => p.id), ...latest.map(p => p.id)]));
    if (allIds.length > 0) {
      const [likes, bookmarks] = await Promise.all([
        prisma.like.findMany({ where: { userId: req.user.userId, projectId: { in: allIds } } }),
        prisma.bookmark.findMany({ where: { userId: req.user.userId, projectId: { in: allIds } } }),
      ]);
      userLikes = new Set(likes.map(l => l.projectId));
      userBookmarks = new Set(bookmarks.map(b => b.projectId));
    }
  }

  const format = (p: any) => ({
    ...p,
    isLiked: userLikes.has(p.id),
    isBookmarked: userBookmarks.has(p.id),
    likeCount: p._count.likes,
    bookmarkCount: p._count.bookmarks,
    commentCount: p._count.comments,
  });

  return res.json({
    featured: featured.map(format),
    trending: trending.map(format),
    latest: latest.map(format),
    categories,
  });
};

