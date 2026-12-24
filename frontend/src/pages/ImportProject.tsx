import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Github, Search, Check, Sparkles, ArrowRight, Loader2, Globe, Tag, Image as ImageIcon, Shield, AlertCircle } from 'lucide-react';
import { GithubRepository, Category } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';

export const ImportProject: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [repos, setRepos] = useState<GithubRepository[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [repoSearch, setRepoSearch] = useState('');

  const [selectedRepo, setSelectedRepo] = useState<GithubRepository | null>(null);
  const [fetchingDetails, setFetchingDetails] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [newTech, setNewTech] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRepos();
    fetchCategories();
  }, []);

  const fetchRepos = async (search?: string) => {
    setLoadingRepos(true);
    try {
      const data = await api.getUserRepos(search);
      setRepos(data.repositories || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingRepos(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await api.getCategories();
      setCategories(data.categories || []);
      if (data.categories?.length > 0) {
        setCategoryId(data.categories[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectRepo = async (repo: GithubRepository) => {
    setSelectedRepo(repo);
    setFetchingDetails(true);
    setError(null);

    const ownerName = repo.owner ? repo.owner.login : repo.fullName?.split('/')[0] || '';
    const repoName = repo.name;

    try {
      const details = await api.getRepoDetails(ownerName, repoName);
      setTitle(details.name ? details.name.replace(/[-_]/g, ' ').toUpperCase() : repo.name);
      setDescription(details.description || 'Web project imported from GitHub.');
      setLiveUrl(details.homepage || '');

      const detected = details.detectedTechnologies || [];
      if (details.language && !detected.includes(details.language)) {
        detected.push(details.language);
      }
      setTechnologies(detected);
    } catch (err) {
      setTitle(repo.name);
      setDescription(repo.description || '');
      setLiveUrl(repo.homepage || '');
      setTechnologies(repo.topics || []);
    } finally {
      setFetchingDetails(false);
    }
  };

  const handleAddTech = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newTech.trim()) {
      e.preventDefault();
      if (!technologies.includes(newTech.trim())) {
        setTechnologies([...technologies, newTech.trim()]);
      }
      setNewTech('');
    }
  };

  const handleRemoveTech = (techToRemove: string) => {
    setTechnologies(technologies.filter(t => t !== techToRemove));
  };

  const handleSubmitImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepo) return;
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    setImporting(true);
    setError(null);

    const ownerName = selectedRepo.owner ? selectedRepo.owner.login : selectedRepo.fullName?.split('/')[0] || '';

    try {
      const payload = {
        githubRepoId: selectedRepo.id.toString(),
        githubOwner: ownerName,
        githubRepoName: selectedRepo.name,
        githubUrl: selectedRepo.html_url || selectedRepo.htmlUrl || `https://github.com/${ownerName}/${selectedRepo.name}`,
        defaultBranch: selectedRepo.default_branch || selectedRepo.defaultBranch || 'main',
        title: title.trim(),
        description: description.trim(),
        thumbnailUrl: thumbnailUrl.trim() || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
        liveUrl: liveUrl.trim(),
        categoryId,
        visibility,
        technologies,
      };

      const data = await api.createProject(payload);
      navigate(`/projects/${data.project.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to import repository');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-3">
          <Github className="w-8 h-8 text-red-500 dark:text-indigo-400" />
          <span>Import Project from GitHub</span>
        </h1>
        <p className="text-gray-600 dark:text-slate-400 text-sm">
          Select a repository to showcase on WebHub. GitHub will remain the source of truth for your codebase.
        </p>
      </div>

      {/* Step 1: Select Repository */}
      {!selectedRepo ? (
        <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-red-500/20 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Select a Repository</h2>
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search repositories..."
                value={repoSearch}
                onChange={e => {
                  setRepoSearch(e.target.value);
                  fetchRepos(e.target.value);
                }}
                className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-3.5 py-1.5 pl-9 text-xs text-gray-900 dark:text-slate-200"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 absolute left-3 top-2.5" />
            </div>
          </div>

          {loadingRepos ? (
            <div className="py-16 text-center text-gray-600 dark:text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-red-500 dark:text-indigo-400" />
              <span>Fetching GitHub repositories...</span>
            </div>
          ) : repos.length === 0 ? (
            <div className="py-12 text-center text-gray-500 dark:text-slate-500 text-sm">
              No repositories found. Ensure your GitHub account is connected or try searching for public repositories.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[480px] overflow-y-auto pr-1">
              {repos.map(repo => (
                <div
                  key={repo.id}
                  onClick={() => handleSelectRepo(repo)}
                  className="p-4 rounded-xl glass-card border border-gray-200 dark:border-slate-800 hover:border-red-500/50 cursor-pointer transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-indigo-400 transition-colors text-sm truncate">
                      {repo.name}
                    </h3>
                    {repo.language && <Badge variant="brand">{repo.language}</Badge>}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-2">{repo.description || 'No repository description provided.'}</p>
                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-slate-500 pt-2 border-t border-gray-200/80 dark:border-slate-800/60">
                    <span>⭐ {repo.stargazers_count || repo.stars || 0} stars</span>
                    <span className="group-hover:text-red-600 dark:group-hover:text-indigo-300 font-semibold flex items-center gap-1">
                      Select <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Step 2: Configure Metadata */
        <form onSubmit={handleSubmitImport} className="space-y-6">
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Github className="w-6 h-6 text-red-500 dark:text-indigo-400" />
              <div>
                <p className="text-xs text-gray-600 dark:text-slate-400 font-medium">Selected Repository:</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {selectedRepo.owner ? selectedRepo.owner.login : selectedRepo.fullName?.split('/')[0]}/{selectedRepo.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRepo(null)}
              className="text-xs text-red-600 dark:text-indigo-400 hover:underline font-semibold"
            >
              Change Repository
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 md:p-8 space-y-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white border-b border-red-500/20 dark:border-slate-800 pb-3">Project Metadata</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">Short Description *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl p-3.5 text-sm text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={e => setCategoryId(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">Visibility</label>
                  <select
                    value={visibility}
                    onChange={e => setVisibility(e.target.value as any)}
                    className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500"
                  >
                    <option value="PUBLIC">Public (Visible on Explore)</option>
                    <option value="PRIVATE">Private (Only viewable by you)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-red-500 dark:text-indigo-400" />
                  <span>Live Preview Deployment URL</span>
                </label>
                <input
                  type="url"
                  placeholder="https://yourname.github.io/project/ or https://project.vercel.app"
                  value={liveUrl}
                  onChange={e => setLiveUrl(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500 font-mono"
                />
                <p className="text-[11px] text-gray-500 dark:text-slate-500 mt-1">This URL will be rendered in the sandboxed live preview frame.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-red-500 dark:text-indigo-400" />
                  <span>Thumbnail Image URL</span>
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/... or screenshot URL"
                  value={thumbnailUrl}
                  onChange={e => setThumbnailUrl(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Technologies */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-red-500 dark:text-indigo-400" />
                  <span>Technologies & Tags</span>
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {technologies.map(t => (
                    <Badge key={t} variant="brand" onClick={() => handleRemoveTech(t)}>
                      {t} <span className="ml-1 text-xs">×</span>
                    </Badge>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Type technology and press Enter (e.g. React, Tailwind CSS)..."
                  value={newTech}
                  onChange={e => setNewTech(e.target.value)}
                  onKeyDown={handleAddTech}
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-4 py-2 text-xs text-gray-900 dark:text-slate-200 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-red-500/20 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={importing}
                className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2 transition-all shadow-lg shadow-red-600/30"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Publish Project Showcase</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
