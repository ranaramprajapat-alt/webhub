import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Github, Flame, TrendingUp, Star, ExternalLink, Eye, Heart } from 'lucide-react';
import { Project, Category } from '../types';
import { api } from '../api/client';
import { ProjectCard } from '../components/common/ProjectCard';
import { DomainLogo } from '../components/common/DomainLogo';
import { useAuth } from '../context/AuthContext';

/* ── Skeleton card ────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#2e2e2e] rounded-xl overflow-hidden">
    <div className="skeleton aspect-video w-full rounded-t-xl" />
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
        <div className="skeleton h-5 w-10 rounded-full" />
      </div>
    </div>
  </div>
);

/* ── Featured project banner ──────────────────────────── */
const FeaturedBanner: React.FC<{ project: Project }> = ({ project }) => (
  <div className="perspective-container my-2">
    <Link
      to={`/projects/${project.id}`}
      className="block relative rounded-2xl overflow-hidden glass-panel ambient-glow-red glass-3d-sheen preserve-3d animate-float-3d group transition-all duration-300"
    >
      <div className="aspect-[21/9] w-full bg-gray-900/60 overflow-hidden relative">
        <img
          src={
            project.thumbnailUrl ||
            'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1600&q=80'
          }
          alt={project.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0507] via-black/40 to-transparent" />
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 backdrop-blur-md bg-gradient-to-t from-[#0d0608]/90 via-[#0d0608]/50 to-transparent">
        <div className="flex items-start justify-between gap-4">
          <div className="translate-z-20">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white text-xs font-bold uppercase tracking-wider mb-2 shadow-lg shadow-red-600/30">
              ★ Featured 3D Project
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-2 leading-tight drop-shadow-md">{project.title}</h2>
            <p className="text-sm md:text-base text-rose-100/80 line-clamp-2 mb-4 max-w-2xl">{project.description}</p>
            <div className="flex items-center gap-4 text-xs font-medium text-rose-200/90">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
                <img src={project.owner?.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${project.owner?.username}`} className="w-5 h-5 rounded-full border border-white/40" alt="" />
                @{project.owner?.username}
              </span>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15"><Eye className="w-3.5 h-3.5 text-red-400" />{project.viewCount || 0}</span>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15"><Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />{project.likeCount || 0}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 shrink-0 translate-z-30">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-sm font-semibold shadow-lg shadow-red-600/40 hover:shadow-red-600/60 transition-all hover:scale-105">
                <DomainLogo url={project.liveUrl} className="w-4 h-4 rounded-sm object-contain shrink-0" /> Live Preview
              </a>
            )}
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium border border-white/20 backdrop-blur-md transition-all hover:scale-105">
                <Github className="w-4 h-4" /> GitHub
              </a>
            )}
          </div>
        </div>
      </div>
    </Link>
  </div>
);

/* ── Section header ───────────────────────────────────── */
const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; to: string; linkLabel: string }> = ({ icon, title, to, linkLabel }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-2">
      {icon}
      <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{title}</h2>
    </div>
    <Link to={to} className="flex items-center gap-1 text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors">
      {linkLabel} <ArrowRight className="w-4 h-4" />
    </Link>
  </div>
);

/* ── Main Home component ──────────────────────────────── */
export const Home: React.FC = () => {
  const { user } = useAuth();
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [trendingProjects, setTrendingProjects] = useState<Project[]>([]);
  const [latestProjects, setLatestProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');

  useEffect(() => { loadHomeData(); }, []);

  const loadHomeData = async () => {
    setLoading(true);
    try {
      const feed = await api.getHomeFeed();
      setFeaturedProjects(feed.featured || []);
      setTrendingProjects(feed.trending || []);
      setLatestProjects(feed.latest || []);
      setCategories(feed.categories || []);
    } catch (err) {
      console.error('Failed to load home feed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {/* ── Page heading ─────────────────────────── */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">
          Discover Amazing Projects
        </h1>
        <p className="text-gray-600 dark:text-gray-400 text-sm">Explore, build and share projects from GitHub.</p>
      </div>

      {/* ── Category filter pills ─────────────────── */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        style={{ scrollbarWidth: 'none' }}
      >
        <button
          onClick={() => setActiveCategory('')}
          className={`cat-pill ${activeCategory === '' ? 'active' : ''}`}
        >
          All
        </button>
        {categories.map(cat => (
          <Link
            key={cat.id}
            to={`/explore?category=${cat.slug}`}
            onClick={e => { e.preventDefault(); setActiveCategory(cat.slug); }}
            className={`cat-pill ${activeCategory === cat.slug ? 'active' : ''}`}
          >
            {cat.name}
            {cat._count?.projects !== undefined && (
              <span className={`ml-1.5 text-[11px] ${activeCategory === cat.slug ? 'text-gray-200' : 'text-gray-500 dark:text-gray-400'}`}>
                {cat._count.projects}
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* ── Featured project banner ───────────────── */}
      {loading && <div className="skeleton aspect-[21/9] w-full rounded-2xl" />}
      {!loading && featuredProjects.length > 0 && <FeaturedBanner project={featuredProjects[0]} />}

      {/* ── Trending section ──────────────────────── */}
      <section className="space-y-4">
        <SectionHeader
          icon={<Flame className="w-5 h-5 text-red-500 fill-red-500" />}
          title="Trending"
          to="/explore?sort=trending"
          linkLabel="See all"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
            : trendingProjects.map(p => <ProjectCard key={p.id} project={p} />)
          }
        </div>
      </section>

      {/* ── Featured grid ────────────────────────── */}
      {!loading && featuredProjects.length > 1 && (
        <section className="space-y-4">
          <SectionHeader
            icon={<Star className="w-5 h-5 text-amber-400 fill-amber-400" />}
            title="Featured Projects"
            to="/explore?sort=featured"
            linkLabel="View all"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {featuredProjects.slice(1).map(p => <ProjectCard key={p.id} project={p} />)}
          </div>
        </section>
      )}

      {/* ── Latest submissions ────────────────────── */}
      <section className="space-y-4">
        <SectionHeader
          icon={<TrendingUp className="w-5 h-5 text-blue-500" />}
          title="Latest Submissions"
          to="/explore?sort=latest"
          linkLabel="See all"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
            : latestProjects.map(p => <ProjectCard key={p.id} project={p} />)
          }
        </div>
      </section>

      {/* ── CTA banner ───────────────────────────── */}
      <section className="rounded-2xl bg-gradient-to-r from-red-950/80 via-rose-950/80 to-red-950/80 border border-red-500/30 text-white p-8 text-center space-y-4 shadow-xl">
        <h3 className="text-2xl font-extrabold text-white">Ready to showcase your project?</h3>
        <p className="text-rose-100/90 text-sm max-w-lg mx-auto">
          Import your GitHub repositories in seconds. WebHub handles metadata, live previews, code highlighting, and community discovery automatically.
        </p>
        <Link
          to={user ? '/import/github' : '/register'}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-colors shadow-lg shadow-red-600/30"
        >
          <Github className="w-4 h-4" />
          {user ? 'Import a Project Now' : 'Join WebHub Today'}
        </Link>
      </section>
    </div>
  );
};
