import React, { useEffect, useState } from 'react';
import { Shield, Users, FolderGit2, AlertTriangle, Sparkles, Check, X, Loader2 } from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/common/Badge';

export const Admin: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'projects' | 'reports'>('users');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [sRes, uRes, pRes, rRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getAdminProjects(),
        api.getAdminReports(),
      ]);
      setStats(sRes.stats);
      setUsers(uRes.users || []);
      setProjects(pRes.projects || []);
      setReports(rRes.reports || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.updateUserStatus(userId, nextStatus);
      setUsers(users.map(u => (u.id === userId ? { ...u, status: nextStatus } : u)));
    } catch (err: any) {
      alert(err.message || 'Failed to update user status');
    }
  };

  const handleToggleFeatured = async (projectId: string) => {
    try {
      const data = await api.toggleFeatured(projectId);
      setProjects(projects.map(p => (p.id === projectId ? { ...p, featured: data.featured } : p)));
    } catch (err: any) {
      alert(err.message || 'Failed to toggle featured state');
    }
  };

  const handleResolveReport = async (reportId: string, status: string) => {
    try {
      await api.resolveReport(reportId, status);
      setReports(reports.map(r => (r.id === reportId ? { ...r, status } : r)));
    } catch (err: any) {
      alert(err.message || 'Failed to update report status');
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        <span>Loading Admin Console telemetry...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Admin Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-3">
          <Shield className="w-8 h-8 text-amber-500 dark:text-amber-400" />
          <span>Platform Administration & Moderation</span>
        </h1>
        <p className="text-gray-600 dark:text-slate-400 text-sm">
          Platform health metrics, user account moderation, featured projects curation, and reports queue.
        </p>
      </div>

      {/* Telemetry Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-1">
            <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">Total Users</p>
            <p className="text-2xl font-extrabold text-gray-900 dark:text-white">{stats.totalUsers}</p>
            <p className="text-[11px] text-red-600 dark:text-indigo-400 font-medium">{stats.connectedGithub} GitHub Accounts</p>
          </div>

          <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-1">
            <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">Total Projects</p>
            <p className="text-2xl font-extrabold text-gray-900 dark:text-white">{stats.totalProjects}</p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{stats.publicProjects} Public Projects</p>
          </div>

          <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-1">
            <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">Total Views</p>
            <p className="text-2xl font-extrabold text-red-600 dark:text-indigo-400">{stats.totalViews}</p>
            <p className="text-[11px] text-gray-500 dark:text-slate-500 font-medium">{stats.totalLikes} Total Likes</p>
          </div>

          <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-5 space-y-1">
            <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">Pending Reports</p>
            <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{stats.pendingReports}</p>
            <p className="text-[11px] text-gray-500 dark:text-slate-500 font-medium">Community Flags</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-red-500/20 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'users' ? 'bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-300' : 'text-gray-700 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('projects')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'projects' ? 'bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-300' : 'text-gray-700 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <FolderGit2 className="w-4 h-4" />
          <span>Project Moderation ({projects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'reports' ? 'bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-300' : 'text-gray-700 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Reports Queue ({reports.length})</span>
        </button>
      </div>

      {/* User Management Tab */}
      {activeTab === 'users' && (
        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-800 dark:text-slate-300">
            <thead className="bg-gray-100 dark:bg-slate-950 text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">GitHub</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800/60">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-red-50/50 dark:hover:bg-slate-900/40">
                  <td className="p-3.5 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <img src={u.avatarUrl} alt={u.username} className="w-6 h-6 rounded-full border border-gray-300 dark:border-slate-700 object-cover" />
                    <span>@{u.username}</span>
                  </td>
                  <td className="p-3.5 text-gray-600 dark:text-slate-400">{u.email}</td>
                  <td className="p-3.5 font-semibold text-xs text-red-600 dark:text-indigo-400">{u.role}</td>
                  <td className="p-3.5 text-xs text-gray-600 dark:text-slate-400">{u.githubAccount?.githubUsername || '—'}</td>
                  <td className="p-3.5">
                    <Badge variant={u.status === 'ACTIVE' ? 'success' : 'warning'}>{u.status}</Badge>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => handleToggleUserStatus(u.id, u.status)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        u.status === 'ACTIVE' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                      }`}
                    >
                      {u.status === 'ACTIVE' ? 'Suspend' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Projects Moderation Tab */}
      {activeTab === 'projects' && (
        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-800 dark:text-slate-300">
            <thead className="bg-gray-100 dark:bg-slate-950 text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="p-3.5">Project</th>
                <th className="p-3.5">Owner</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Featured Status</th>
                <th className="p-3.5 text-right">Curation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800/60">
              {projects.map(p => (
                <tr key={p.id} className="hover:bg-red-50/50 dark:hover:bg-slate-900/40">
                  <td className="p-3.5 font-bold text-gray-900 dark:text-white">{p.title}</td>
                  <td className="p-3.5 text-gray-600 dark:text-slate-400">@{p.owner?.username}</td>
                  <td className="p-3.5">{p.category?.name || '—'}</td>
                  <td className="p-3.5">
                    {p.featured ? (
                      <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 fill-amber-400" /> Featured
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-slate-600">Standard</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => handleToggleFeatured(p.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        p.featured ? 'bg-gray-200 dark:bg-slate-800 text-gray-800 dark:text-slate-300' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 hover:bg-amber-500/30'
                      }`}
                    >
                      {p.featured ? 'Unfeature' : 'Feature Project'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6">
          {reports.length === 0 ? (
            <div className="py-8 text-center text-gray-500 dark:text-slate-500 text-sm">No community reports logged.</div>
          ) : (
            <div className="space-y-3">
              {reports.map(r => (
                <div key={r.id} className="p-4 rounded-xl bg-white/80 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white text-sm">{r.project?.title || 'Unknown Project'}</p>
                    <p className="text-xs text-gray-600 dark:text-slate-400 mt-1">Reason: <span className="text-amber-600 dark:text-amber-400 font-semibold">{r.reason}</span></p>
                    <p className="text-xs text-gray-500 dark:text-slate-500">Reported by @{r.reporter?.username}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleResolveReport(r.id, 'RESOLVED')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Resolve
                    </button>
                    <button
                      onClick={() => handleResolveReport(r.id, 'DISMISSED')}
                      className="px-3 py-1.5 rounded-lg bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-slate-400 text-xs font-semibold flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
