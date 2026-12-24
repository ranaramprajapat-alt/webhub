import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Eye,
  Heart,
  Bookmark,
  Plus,
  RefreshCw,
  Edit,
  Trash2,
  Github,
  ExternalLink,
  Loader2,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Project } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { DomainLogo, getDomain } from '../components/common/DomainLogo';

export const Dashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // PAT Modal State
  const [patModalOpen, setPatModalOpen] = useState(false);
  const [patToken, setPatToken] = useState('');
  const [patUsername, setPatUsername] = useState('');
  const [connectingPat, setConnectingPat] = useState(false);

  useEffect(() => {
    if (user) fetchMyProjects();
  }, [user]);

  const fetchMyProjects = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await api.getUserProjects(user.username);
      setProjects(data.projects || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (projectId: string) => {
    setSyncingId(projectId);
    try {
      const data = await api.syncProject(projectId);
      setProjects(projects.map(p => (p.id === projectId ? { ...p, ...data.project } : p)));
      alert('Project synced with GitHub successfully!');
    } catch (err: any) {
      alert(err.message || 'Sync failed');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await api.deleteProject(projectId);
      setProjects(projects.filter(p => p.id !== projectId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete project');
    }
  };

  const handleConnectPAT = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patUsername || !patToken) return;
    setConnectingPat(true);
    try {
      await api.connectPAT({ githubUsername: patUsername, token: patToken });
      await refreshUser();
      setPatModalOpen(false);
      alert('GitHub connected successfully via Personal Access Token!');
    } catch (err: any) {
      alert(err.message || 'Failed to connect PAT');
    } finally {
      setConnectingPat(false);
    }
  };

  const totalViews = projects.reduce((acc, p) => acc + (p.viewCount || 0), 0);
  const totalLikes = projects.reduce((acc, p) => acc + (p._count?.likes || p.likeCount || 0), 0);
  const totalBookmarks = projects.reduce((acc, p) => acc + (p._count?.bookmarks || p.bookmarkCount || 0), 0);

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-3">
            <LayoutDashboard className="w-8 h-8 text-red-500 dark:text-indigo-400" />
            <span>Creator Dashboard</span>
          </h1>
          <p className="text-gray-600 dark:text-slate-400 text-sm">
            Manage your imported projects, monitor analytics, and sync with GitHub.
          </p>
        </div>

        <Link
          to="/import/github"
          className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-red-600/20"
        >
          <Plus className="w-4 h-4" />
          <span>Import New Project</span>
        </Link>
      </div>

      {/* GitHub Integration Status Banner */}
      <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900 border border-red-500/20 dark:border-slate-800 text-gray-900 dark:text-slate-100">
            <Github className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-gray-900 dark:text-white text-base">GitHub Connection</h3>
              {user?.githubConnected ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Connected (@{user.githubUsername})
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Not Connected
                </span>
              )}
            </div>
            <p className="text-xs text-gray-600 dark:text-slate-400 mt-0.5">
              Connecting GitHub allows instant repository search, auto-sync, and code tree inspection.
            </p>
          </div>
        </div>

        <button
          onClick={() => setPatModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-white/80 dark:bg-slate-800 border border-red-500/20 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 hover:text-red-600 dark:hover:text-white font-medium text-xs transition-colors shrink-0"
        >
          {user?.githubConnected ? 'Manage GitHub Token' : 'Connect GitHub Token'}
        </button>
      </div>

      {/* Analytics Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-2">
          <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">Total Projects</p>
          <p className="text-3xl font-extrabold text-gray-900 dark:text-white">{projects.length}</p>
        </div>

        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-2">
          <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-red-500 dark:text-indigo-400" /> Total Views
          </p>
          <p className="text-3xl font-extrabold text-red-600 dark:text-indigo-400">{totalViews}</p>
        </div>

        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-2">
          <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-rose-500" /> Total Likes
          </p>
          <p className="text-3xl font-extrabold text-rose-600 dark:text-rose-400">{totalLikes}</p>
        </div>

        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-2">
          <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Bookmark className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Bookmarks
          </p>
          <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">{totalBookmarks}</p>
        </div>
      </div>

      {/* Projects Management Table */}
      <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">My Projects</h2>

        {loading ? (
          <div className="py-12 text-center text-gray-600 dark:text-slate-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-red-500 dark:text-indigo-400" />
            <span>Loading projects...</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="py-12 text-center text-gray-500 dark:text-slate-500 text-sm">
            You haven't imported any projects yet. Click "Import New Project" to showcase your GitHub repositories.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-800 dark:text-slate-300">
              <thead className="bg-gray-100/90 dark:bg-slate-950/80 text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5">Project</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Visibility</th>
                  <th className="p-3.5">Views</th>
                  <th className="p-3.5">Likes</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800/60">
                {projects.map(project => (
                  <tr key={project.id} className="hover:bg-red-50/50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={project.thumbnailUrl || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=150&q=80'}
                          alt={project.title}
                          className="w-12 h-8 rounded-lg object-cover border border-gray-200 dark:border-slate-800"
                        />
                        <div>
                          <Link to={`/projects/${project.id}`} className="font-bold text-gray-900 dark:text-white hover:text-red-600 dark:hover:text-indigo-400 transition-colors">
                            {project.title}
                          </Link>
                          <p className="text-xs text-gray-500 dark:text-slate-500">{project.githubOwner}/{project.githubRepoName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      {project.category ? <Badge variant="secondary">{project.category.name}</Badge> : <span className="text-gray-400 dark:text-slate-600">—</span>}
                    </td>
                    <td className="p-3.5">
                      <Badge variant={project.visibility === 'PUBLIC' ? 'success' : 'warning'}>
                        {project.visibility}
                      </Badge>
                    </td>
                    <td className="p-3.5 font-medium">{project.viewCount}</td>
                    <td className="p-3.5 font-medium">{project._count?.likes || project.likeCount || 0}</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleSync(project.id)}
                          disabled={syncingId === project.id}
                          className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-indigo-400 transition-colors"
                          title="Sync GitHub Data"
                        >
                          <RefreshCw className={`w-4 h-4 ${syncingId === project.id ? 'animate-spin text-red-500 dark:text-indigo-400' : ''}`} />
                        </button>
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white transition-colors flex items-center justify-center"
                            title={`Open Live Site (${getDomain(project.liveUrl)})`}
                          >
                            <DomainLogo url={project.liveUrl} className="w-4 h-4 rounded-sm object-contain" />
                          </a>
                        )}
                        <Link
                          to={`/projects/${project.id}`}
                          className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white transition-colors"
                          title="View Showcase"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(project.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* GitHub PAT Modal */}
      {patModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-panel border border-red-500/30 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Github className="w-5 h-5 text-red-500 dark:text-indigo-400" />
              <span>Connect GitHub Personal Token</span>
            </h3>
            <p className="text-xs text-gray-600 dark:text-slate-400">
              Provide your GitHub Username and Personal Access Token (PAT) with `repo` scope to import private/public repositories seamlessly.
            </p>

            <form onSubmit={handleConnectPAT} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">GitHub Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. octocat"
                  value={patUsername}
                  onChange={e => setPatUsername(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm text-gray-900 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">Personal Access Token (PAT)</label>
                <input
                  type="password"
                  required
                  placeholder="ghp_xxxxxxxxxxxx"
                  value={patToken}
                  onChange={e => setPatToken(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm text-gray-900 dark:text-slate-200 font-mono"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPatModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={connectingPat}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {connectingPat && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Connection</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
