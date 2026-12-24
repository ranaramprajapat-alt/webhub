const API_BASE = '/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('webhub_token');
}

export function setStoredToken(token: string) {
  localStorage.setItem('webhub_token', token);
}

export function clearStoredToken() {
  localStorage.removeItem('webhub_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type');
  let data: any;

  if (contentType && contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    const errorMsg = data && data.message ? data.message : 'API Request Failed';
    throw new Error(errorMsg);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (body: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<any>('/auth/logout', { method: 'POST' }),
  getMe: () => request<any>('/auth/me'),
  updateProfile: (body: any) => request<any>('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) }),

  // GitHub
  getConnectUrl: () => request<{ url: string }>('/github/connect'),
  connectPAT: (body: { githubUsername: string; token: string }) => request<any>('/github/connect-pat', { method: 'POST', body: JSON.stringify(body) }),
  disconnectGithub: () => request<any>('/github/disconnect', { method: 'DELETE' }),
  getUserRepos: (search?: string) => request<{ repositories: any[] }>(`/github/repos${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getRepoDetails: (owner: string, repo: string) => request<any>(`/github/repos/${owner}/${repo}`),
  getRepoTree: (owner: string, repo: string, branch?: string) => request<{ tree: any[] }>(`/github/repos/${owner}/${repo}/tree${branch ? `?branch=${branch}` : ''}`),
  getRepoFileContent: (owner: string, repo: string, path: string) => request<{ content: string; path: string }>(`/github/repos/${owner}/${repo}/file?path=${encodeURIComponent(path)}`),

  // Projects
  getHomeFeed: () => request<{ featured: any[]; trending: any[]; latest: any[]; categories: any[] }>('/projects/home'),
  getProjects: (params: Record<string, string> = {}) => {
    const query = new URLSearchParams(params).toString();
    return request<{ projects: any[]; pagination: any }>(`/projects${query ? `?${query}` : ''}`);
  },
  getProject: (id: string) => request<{ project: any }>(`/projects/${id}`),

  createProject: (body: any) => request<{ project: any }>('/projects', { method: 'POST', body: JSON.stringify(body) }),
  updateProject: (id: string, body: any) => request<{ project: any }>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  syncProject: (id: string) => request<{ project: any }>(`/projects/${id}/sync`, { method: 'POST' }),
  deleteProject: (id: string) => request<any>(`/projects/${id}`, { method: 'DELETE' }),
  getCategories: () => request<{ categories: any[] }>('/projects/categories'),

  // Social
  likeProject: (id: string) => request<any>(`/social/projects/${id}/like`, { method: 'POST' }),
  unlikeProject: (id: string) => request<any>(`/social/projects/${id}/like`, { method: 'DELETE' }),
  bookmarkProject: (id: string) => request<any>(`/social/projects/${id}/bookmark`, { method: 'POST' }),
  unbookmarkProject: (id: string) => request<any>(`/social/projects/${id}/bookmark`, { method: 'DELETE' }),
  getComments: (id: string) => request<{ comments: any[] }>(`/social/projects/${id}/comments`),
  addComment: (id: string, content: string) => request<{ comment: any }>(`/social/projects/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
  deleteComment: (id: string) => request<any>(`/social/comments/${id}`, { method: 'DELETE' }),
  reportProject: (id: string, reason: string, description?: string) => request<any>(`/social/projects/${id}/report`, { method: 'POST', body: JSON.stringify({ reason, description }) }),

  // User
  getUserProfile: (username: string) => request<{ user: any }>(`/users/${username}`),
  getUserProjects: (username: string) => request<{ projects: any[] }>(`/users/${username}/projects`),
  getUserBookmarks: () => request<{ bookmarks: any[] }>('/users/bookmarks/me'),

  // Admin
  getAdminStats: () => request<{ stats: any }>('/admin/stats'),
  getAdminUsers: () => request<{ users: any[] }>('/admin/users'),
  updateUserStatus: (id: string, status: string) => request<any>(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getAdminProjects: () => request<{ projects: any[] }>('/admin/projects'),
  toggleFeatured: (id: string) => request<any>(`/admin/projects/${id}/featured`, { method: 'PATCH' }),
  getAdminReports: () => request<{ reports: any[] }>('/admin/reports'),
  resolveReport: (id: string, status: string) => request<any>(`/admin/reports/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Preview Agent
  startPreview: (projectId: string) => request<{ session: any }>(`/preview/${projectId}/start`, { method: 'POST' }),
  getPreviewSession: (sessionId: string) => request<{ session: any }>(`/preview/session/${sessionId}`),
  stopPreview: (sessionId: string) => request<any>(`/preview/session/${sessionId}`, { method: 'DELETE' }),
};
