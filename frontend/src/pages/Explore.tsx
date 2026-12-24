import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Flame, Clock, Eye, Sparkles, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Project, Category } from '../types';
import { api } from '../api/client';
import { ProjectCard } from '../components/common/ProjectCard';
import { EmptyState } from '../components/common/EmptyState';

const SkeletonCard = () => (
  <div className="glass-card rounded-2xl overflow-hidden border border-red-500/20">
    <div className="skeleton aspect-video w-full rounded-t-2xl" />
    <div className="p-3 space-y-2">
      <div className="flex items-center gap-2">
        <div className="skeleton w-7 h-7 rounded-full shrink-0" />
        <div className="flex-1 space-y-1">
          <div className="skeleton h-3.5 w-3/4 rounded" />
          <div className="skeleton h-3 w-1/2 rounded" />
        </div>
      </div>
      <div className="flex gap-1">
        <div className="skeleton h-5 w-12 rounded-full" />
        <div className="skeleton h-5 w-16 rounded-full" />
      </div>
    </div>
  </div>
);

export const Explore: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const searchQuery     = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || '';
  const selectedTech    = searchParams.get('technology') || '';
  const selectedSort    = searchParams.get('sort') || 'latest';
  const currentPage     = parseInt(searchParams.get('page') || '1', 10);

  const popularTechs = ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Node.js', 'Express', 'Next.js', 'Prisma', 'Python', 'Chart.js'];

  useEffect(() => { fetchCategories(); }, []);
  useEffect(() => { fetchProjects(); }, [searchParams]);

  const fetchCategories = async () => {
    try { const d = await api.getCategories(); setCategories(d.categories || []); }
    catch (err) { console.error(err); }
  };

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: currentPage.toString(), limit: '12', sort: selectedSort };
      if (searchQuery)      params.search     = searchQuery;
      if (selectedCategory) params.category   = selectedCategory;
      if (selectedTech)     params.technology = selectedTech;
      const data = await api.getProjects(params);
      setProjects(data.projects || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const sortOptions = [
    { value: 'latest',   label: 'Latest',   icon: Clock },
    { value: 'trending', label: 'Trending',  icon: Flame },
    { value: 'popular',  label: 'Popular',   icon: Eye },
    { value: 'featured', label: 'Featured',  icon: Sparkles },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Explore Projects</h1>
        <p className="text-sm text-gray-600 dark:text-rose-200/70 mt-1">
          Discover open-source web apps, portfolios, and dashboards from developers worldwide in 3D Liquid Glass.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel ambient-glow-red border border-red-500/25 rounded-3xl p-5 space-y-4 shadow-xl">
        {/* Search + sort row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-red-500 dark:text-red-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, description, username, or tags..."
              value={searchQuery}
              onChange={e => updateParam('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/70 dark:bg-black/40 border border-red-500/25 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-rose-200/40 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 backdrop-blur-md transition-all"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-white/60 dark:bg-black/40 rounded-2xl border border-red-500/20 shrink-0">
            {sortOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => updateParam('sort', value)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedSort === value
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                    : 'text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Category pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          <button onClick={() => updateParam('category', '')} className={`cat-pill shrink-0 ${!selectedCategory ? 'active' : ''}`}>
            All Categories
          </button>
          {categories.map(cat => (
            <button key={cat.id} onClick={() => updateParam('category', cat.slug)} className={`cat-pill shrink-0 ${selectedCategory === cat.slug ? 'active' : ''}`}>
              {cat.name}
            </button>
          ))}
        </div>

        {/* Technology pills */}
        <div className="flex items-center gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <span className="text-xs font-bold text-gray-700 dark:text-rose-300/70 uppercase tracking-wider shrink-0 flex items-center gap-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-red-500 dark:text-red-400" /> Tech:
          </span>
          {popularTechs.map(tech => (
            <button
              key={tech}
              onClick={() => updateParam('technology', selectedTech === tech ? '' : tech)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                selectedTech === tech
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white border-transparent shadow-md shadow-red-600/30'
                  : 'bg-white/60 dark:bg-white/5 text-gray-700 dark:text-rose-200/80 border-red-500/20 dark:border-white/15 hover:border-red-500/40 hover:text-gray-900 dark:hover:text-white backdrop-blur-md'
              }`}
            >
              {tech}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching projects"
          description="Try clearing filters or adjusting your search parameters to find more projects."
          actionText="Clear Filters"
          onAction={() => setSearchParams({})}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map(project => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-6">
              <button
                disabled={currentPage <= 1}
                onClick={() => updateParam('page', (currentPage - 1).toString())}
                className="p-2.5 rounded-xl glass-panel border border-red-500/25 text-gray-700 dark:text-rose-200 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="text-xs font-bold text-gray-800 dark:text-rose-200/80 px-3 py-1.5 rounded-xl bg-white/70 dark:bg-black/30 border border-red-500/20 dark:border-white/10">
                Page {currentPage} of {pagination.totalPages}
              </span>

              <button
                disabled={currentPage >= pagination.totalPages}
                onClick={() => updateParam('page', (currentPage + 1).toString())}
                className="p-2.5 rounded-xl glass-panel border border-red-500/25 text-gray-700 dark:text-rose-200 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
