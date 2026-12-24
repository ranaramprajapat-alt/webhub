import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Bookmark, Eye, Github, ExternalLink } from 'lucide-react';
import { Project } from '../../types';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { DomainLogo, getDomain } from './DomainLogo';
import { Glass3DTiltCard } from './Glass3DTiltCard';

interface ProjectCardProps {
  project: Project;
  onBookmarkToggle?: (projectId: string, isBookmarked: boolean) => void;
}

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onBookmarkToggle }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLiked, setIsLiked] = useState(project.isLiked || false);
  const [likeCount, setLikeCount] = useState(project.likeCount || 0);
  const [isBookmarked, setIsBookmarked] = useState(project.isBookmarked || false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { alert('Please sign in to like projects'); return; }
    try {
      if (isLiked) {
        setIsLiked(false); setLikeCount(p => Math.max(0, p - 1));
        await api.unlikeProject(project.id);
      } else {
        setIsLiked(true); setLikeCount(p => p + 1);
        await api.likeProject(project.id);
      }
    } catch (err) { console.error(err); }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { alert('Please sign in to bookmark projects'); return; }
    try {
      const next = !isBookmarked;
      setIsBookmarked(next);
      if (onBookmarkToggle) onBookmarkToggle(project.id, next);
      if (isBookmarked) await api.unbookmarkProject(project.id);
      else await api.bookmarkProject(project.id);
    } catch (err) { console.error(err); }
  };

  return (
    <Glass3DTiltCard
      className="wh-card flex flex-col h-full cursor-pointer preserve-3d"
      onClick={() => navigate(`/projects/${project.id}`)}
    >
      {/* ── Thumbnail ─────────────────────────────── */}
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100 dark:bg-[#242424] rounded-t-xl">
        <img
          src={
            project.thumbnailUrl ||
            'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80'
          }
          alt={project.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Live Preview badge */}
        {project.liveUrl && (
          <div className="absolute bottom-2 left-2">
            <span className="live-badge">Live Preview</span>
          </div>
        )}

        {/* Featured badge */}
        {project.featured && (
          <div className="absolute top-2 left-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-400 text-amber-900 uppercase tracking-wide">
              ★ Featured
            </span>
          </div>
        )}

        {/* Bookmark quick action */}
        <button
          onClick={handleBookmark}
          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-sm border transition-all opacity-0 group-hover:opacity-100 shadow-sm ${
            isBookmarked
              ? 'bg-red-600 text-white border-red-600'
              : 'bg-white/90 dark:bg-black/60 text-gray-600 dark:text-gray-300 border-white/50 hover:bg-white dark:hover:bg-black/80'
          }`}
          title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-white' : ''}`} />
        </button>
      </div>

      {/* ── Card body ───────────────────────────────── */}
      <div className="p-3 flex-1 flex flex-col gap-2">
        {/* Creator row */}
        <div className="flex items-center gap-2">
          <Link
            to={`/users/${project.owner?.username}`}
            onClick={e => e.stopPropagation()}
            className="shrink-0"
          >
            <img
              src={
                project.owner?.avatarUrl ||
                `https://api.dicebear.com/7.x/identicon/svg?seed=${project.owner?.username}`
              }
              alt={project.owner?.username}
              className="w-7 h-7 rounded-full border border-gray-200 dark:border-[#3a3a3a] object-cover hover:ring-2 hover:ring-red-400 transition-all"
            />
          </Link>
          <div className="min-w-0">
            <Link
              to={`/projects/${project.id}`}
              onClick={e => e.stopPropagation()}
              className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <h3 className="font-semibold text-[14px] text-gray-900 dark:text-gray-100 line-clamp-1 leading-snug">
                {project.title}
              </h3>
            </Link>
            <Link
              to={`/users/${project.owner?.username}`}
              onClick={e => e.stopPropagation()}
              className="text-[12px] text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              @{project.owner?.username}
            </Link>
          </div>
        </div>

        {/* Tech tags */}
        {project.technologies.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {project.technologies.slice(0, 4).map((tech, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-[#2e2e2e] text-gray-600 dark:text-gray-300 text-[11px] font-medium border border-gray-200 dark:border-[#3a3a3a]"
              >
                {tech.name}
              </span>
            ))}
            {project.technologies.length > 4 && (
              <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-[#2e2e2e] text-gray-400 dark:text-gray-500 text-[11px] border border-gray-200 dark:border-[#3a3a3a]">
                +{project.technologies.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Stats row */}
        <div className="mt-auto flex items-center justify-between text-[12px] text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {formatCount(project.viewCount || 0)}
            </span>
            <button
              onClick={handleLike}
              className={`flex items-center gap-1 transition-colors ${
                isLiked ? 'text-red-500' : 'hover:text-red-500'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-red-500' : ''}`} />
              {formatCount(likeCount)}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="hover:text-gray-800 dark:hover:text-gray-100 transition-colors p-0.5"
                title="View on GitHub"
              >
                <Github className="w-3.5 h-3.5" />
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors p-0.5 flex items-center gap-1"
                title={`Open live preview (${getDomain(project.liveUrl)})`}
              >
                <DomainLogo url={project.liveUrl} className="w-3.5 h-3.5 rounded-sm object-contain" />
              </a>
            )}
          </div>
        </div>
      </div>
    </Glass3DTiltCard>
  );
};
