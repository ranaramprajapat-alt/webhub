export interface User {
  id: string;
  username: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  websiteUrl?: string;
  role: 'USER' | 'ADMIN';
  status?: 'ACTIVE' | 'SUSPENDED';
  githubConnected?: boolean;
  githubUsername?: string | null;
  totalViews?: number;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  _count?: { projects: number };
}

export interface Technology {
  id?: string;
  name: string;
  category?: string;
}

export interface Project {
  id: string;
  ownerId: string;
  owner: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    bio?: string;
    websiteUrl?: string;
  };
  githubRepoId: string;
  githubOwner: string;
  githubRepoName: string;
  githubUrl: string;
  defaultBranch: string;
  title: string;
  description: string;
  thumbnailUrl?: string;
  liveUrl?: string;
  categoryId?: string;
  category?: Category;
  visibility: 'PUBLIC' | 'PRIVATE';
  allowComments: boolean;
  allowDownload: boolean;
  featured: boolean;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt: string;
  technologies: Technology[];
  readme?: string;
  isLiked?: boolean;
  isBookmarked?: boolean;
  likeCount?: number;
  bookmarkCount?: number;
  commentCount?: number;
  _count?: {
    likes?: number;
    bookmarks?: number;
    comments?: number;
    reports?: number;
  };
}

export interface Comment {
  id: string;
  userId: string;
  projectId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
  };
}

export interface GithubRepository {
  id: string | number;
  name: string;
  owner: { login: string };
  full_name?: string;
  fullName?: string;
  description?: string;
  html_url?: string;
  htmlUrl?: string;
  homepage?: string;
  default_branch?: string;
  defaultBranch?: string;
  stargazers_count?: number;
  stars?: number;
  forks_count?: number;
  forks?: number;
  language?: string;
  topics?: string[];
  detectedTechnologies?: string[];
  readme?: string;
}

export interface FileNode {
  path: string;
  mode?: string;
  type: 'tree' | 'blob';
  sha?: string;
  size?: number;
}
