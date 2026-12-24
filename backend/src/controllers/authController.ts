import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { generateToken } from '../utils/jwt';
import { AuthenticatedRequest } from '../middleware/auth';

const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const register = async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email: data.email }, { username: data.username }],
    },
  });

  if (existingUser) {
    return res.status(400).json({ message: 'Username or email already exists' });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: {
      username: data.username.toLowerCase(),
      email: data.email.toLowerCase(),
      passwordHash,
      displayName: data.displayName || data.username,
      avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${data.username}`,
    },
  });

  const token = generateToken({ userId: user.id, username: user.username, role: user.role });

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.status(201).json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      websiteUrl: user.websiteUrl,
      role: user.role,
    },
  });
};

export const login = async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
    include: { githubAccount: true },
  });

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const validPassword = await bcrypt.compare(data.password, user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (user.status === 'SUSPENDED') {
    return res.status(403).json({ message: 'Your account has been suspended' });
  }

  const token = generateToken({ userId: user.id, username: user.username, role: user.role });

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      websiteUrl: user.websiteUrl,
      role: user.role,
      githubConnected: !!user.githubAccount,
      githubUsername: user.githubAccount?.githubUsername || null,
    },
  });
};

export const logout = async (req: Request, res: Response) => {
  res.clearCookie('token');
  return res.json({ message: 'Logged out successfully' });
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    include: { githubAccount: true },
  });

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      websiteUrl: user.websiteUrl,
      role: user.role,
      githubConnected: !!user.githubAccount,
      githubUsername: user.githubAccount?.githubUsername || null,
    },
  });
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const schema = z.object({
    displayName: z.string().min(1).max(50).optional(),
    bio: z.string().max(250).optional(),
    websiteUrl: z.string().url().or(z.literal('')).optional(),
    avatarUrl: z.string().url().or(z.literal('')).optional(),
  });

  const data = schema.parse(req.body);

  const updated = await prisma.user.update({
    where: { id: req.user.userId },
    data,
  });

  return res.json({
    message: 'Profile updated successfully',
    user: {
      id: updated.id,
      username: updated.username,
      displayName: updated.displayName,
      avatarUrl: updated.avatarUrl,
      bio: updated.bio,
      websiteUrl: updated.websiteUrl,
      role: updated.role,
    },
  });
};
