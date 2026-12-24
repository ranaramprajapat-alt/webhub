import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Bookmark,
  Eye,
  Github,
  ExternalLink,
  Share2,
  Monitor,
  Code2,
  BookOpen,
  Sparkles,
  AlertTriangle,
  Loader2,
  Calendar,
  Trash2,
} from 'lucide-react';
import { Project } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { LivePreview } from '../components/project/LivePreview';
import { CodeViewer } from '../components/project/CodeViewer';
import { ReadmeViewer } from '../components/project/ReadmeViewer';
import { DomainLogo, getDomain } from '../components/common/DomainLogo';
import { CommentSection } from '../components/project/CommentSection';
import { ShareModal } from '../components/project/ShareModal';
import { Glass3DTiltCard } from '../components/common/Glass3DTiltCard';

type ActiveTab = 'preview' | 'code' | 'readme';

export const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkCount, setBookmarkCount] = useState(0);

  const [shareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    if (id) fetchProject();
  }, [id]);

  const fetchProject = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getProject(id!);
      setProject(data.project);
      setIsLiked(data.project.isLiked || false);
      setLikeCount(data.project.likeCount || 0);
      setIsBookmarked(data.project.isBookmarked || false);
      setBookmarkCount(data.project.bookmarkCount || 0);
    } catch (err: any) {
      setError(err.message || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!user) {
      alert('Please log in to like projects');
      return;
    }
    try {
      if (isLiked) {
        setIsLiked(false);
        setLikeCount(prev => Math.max(0, prev - 1));
        await api.unlikeProject(id!);
      } else {
        setIsLiked(true);
        setLikeCount(prev => prev + 1);
        await api.likeProject(id!);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      alert('Please log in to bookmark projects');
      return;
    }
    try {
      if (isBookmarked) {
        setIsBookmarked(false);
        setBookmarkCount(prev => Math.max(0, prev - 1));
        await api.unbookmarkProject(id!);
      } else {
        setIsBookmarked(true);
        setBookmarkCount(prev => prev + 1);
        await api.bookmarkProject(id!);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await api.deleteProject(id!);
      navigate('/dashboard');
    } catch (err: any) {
      alert(err.message || 'Failed to delete project');
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center flex flex-col items-center justify-center gap-3 text-rose-200/70">
        <Loader2 className="w-8 h-8 animate-spin text-red-500" />
        <span>Loading project details in liquid glass...</span>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-2xl font-bold text-white">Project Not Found</h2>
        <p className="text-rose-200/70 text-sm">{error || 'This project may have been removed or made private.'}</p>
        <Link to="/explore" className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-medium text-sm shadow-lg shadow-red-600/30">
          Return to Explore
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === project.ownerId || user?.role === 'ADMIN';

  return (
    <div className="space-y-8 pb-16">
      {/* 3D Liquid Glass Top Banner */}
      <div className="perspective-container">
        <Glass3DTiltCard className="rounded-3xl glass-panel ambient-glow-red border border-red-500/30 p-6 md:p-8 space-y-6 relative overflow-hidden shadow-2xl preserve-3d">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Main Info */}
            <div className="space-y-3 max-w-3xl translate-z-20">
              <div className="flex flex-wrap items-center gap-2">
                {project.featured && (
                  <Badge variant="warning">
                    <Sparkles className="w-3 h-3 fill-amber-400 text-amber-400" /> Featured 3D
                  </Badge>
                )}
                {project.category && <Badge variant="brand">{project.category.name}</Badge>}
                <span className="text-xs text-gray-600 dark:text-rose-200/50 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-red-500" />
                  <span>Imported {new Date(project.createdAt).toLocaleDateString()}</span>
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">{project.title}</h1>

              <p className="text-gray-700 dark:text-rose-100/80 text-sm sm:text-base leading-relaxed">{project.description}</p>

              {/* Tech Badges */}
              <div className="flex flex-wrap gap-2 pt-1">
                {project.technologies.map((tech, idx) => (
                  <Badge key={idx} variant="secondary">
                    {tech.name}
                  </Badge>
                ))}
              </div>

              {/* Author Credit */}
              <div className="flex items-center gap-3 pt-2">
                <Link to={`/users/${project.owner.username}`} className="flex items-center gap-2.5 group">
                  <img
                    src={project.owner.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${project.owner.username}`}
                    alt={project.owner.username}
                    className="w-10 h-10 rounded-full border border-red-500/40 object-cover shadow-md"
                  />
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-red-500 transition-colors">
                      {project.owner.displayName || project.owner.username}
                    </p>
                    <p className="text-xs text-red-500 dark:text-red-400">@{project.owner.username}</p>
                  </div>
                </Link>
              </div>
            </div>

            {/* Right Action Panel */}
            <div className="flex flex-col gap-3 shrink-0 lg:w-64 translate-z-30">
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-3 rounded-xl bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 border border-red-500/20 dark:border-white/20 text-gray-900 dark:text-white font-medium text-sm flex items-center justify-center gap-2 transition-all backdrop-blur-md shadow-md"
              >
                <Github className="w-4 h-4 text-red-500 dark:text-rose-400" />
                <span>View Source on GitHub</span>
              </a>

              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-600/35 hover:scale-105"
                  title={`Launch ${getDomain(project.liveUrl)}`}
                >
                  <DomainLogo url={project.liveUrl} className="w-4 h-4 rounded-sm object-contain bg-white/20 p-0.5 shrink-0" />
                  <span className="truncate">Launch Live Site</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                </a>
              )}

              {/* Social Counts Bar */}
              <div className="grid grid-cols-3 gap-2 pt-2 text-center border-t border-red-500/20">
                <button
                  onClick={handleLike}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center transition-all ${
                    isLiked
                      ? 'bg-red-500/20 border-red-500/40 text-red-500'
                      : 'bg-white/60 dark:bg-black/30 border-red-500/20 dark:border-white/10 text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:border-red-500/30'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                  <span className="text-xs font-semibold mt-1">{likeCount}</span>
                </button>

                <button
                  onClick={handleBookmark}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center transition-all ${
                    isBookmarked
                      ? 'bg-red-500/20 border-red-500/40 text-red-500'
                      : 'bg-white/60 dark:bg-black/30 border-red-500/20 dark:border-white/10 text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:border-red-500/30'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-red-500 text-red-500' : ''}`} />
                  <span className="text-xs font-semibold mt-1">{bookmarkCount}</span>
                </button>

                <button
                  onClick={() => setShareModalOpen(true)}
                  className="p-2 rounded-xl bg-white/60 dark:bg-black/30 border border-red-500/20 dark:border-white/10 text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:border-red-500/30 flex flex-col items-center justify-center transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span className="text-xs font-semibold mt-1">Share</span>
                </button>
              </div>

              {isOwner && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={handleDelete}
                    className="flex-1 px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-600 dark:text-red-400 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Project</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </Glass3DTiltCard>
      </div>

      {/* Showcase Tab Selector */}
      <div className="flex items-center gap-2 border-b border-red-500/20 pb-2">
        <button
          onClick={() => setActiveTab('preview')}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all ${
            activeTab === 'preview'
              ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30'
              : 'text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
          }`}
        >
          <Monitor className="w-4 h-4" />
          <span>Live Preview</span>
        </button>

        <button
          onClick={() => setActiveTab('code')}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all ${
            activeTab === 'code'
              ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30'
              : 'text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
          }`}
        >
          <Code2 className="w-4 h-4" />
          <span>Source Code</span>
        </button>

        <button
          onClick={() => setActiveTab('readme')}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all ${
            activeTab === 'readme'
              ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30'
              : 'text-gray-700 dark:text-rose-200/70 hover:text-gray-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>README.md</span>
        </button>
      </div>

      {activeTab === 'preview' && (
        <LivePreview 
          liveUrl={project.liveUrl} 
          title={project.title} 
          githubOwner={project.githubOwner} 
          githubRepoName={project.githubRepoName} 
          defaultBranch={project.defaultBranch}
          projectId={project.id}
        />
      )}

      {activeTab === 'code' && (
        <CodeViewer owner={project.githubOwner} repo={project.githubRepoName} defaultBranch={project.defaultBranch} />
      )}

      {activeTab === 'readme' && (
        <ReadmeViewer readme={project.readme || '# ' + project.title} />
      )}

      {/* Discussion & Comments */}
      {project.allowComments && (
        <CommentSection projectId={project.id} />
      )}

      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        title={project.title}
        url={window.location.href}
      />
    </div>
  );
};
