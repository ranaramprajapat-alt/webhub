import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { User, Project } from '../types';
import { api } from '../api/client';
import { ProjectCard } from '../components/common/ProjectCard';
import { EmptyState } from '../components/common/EmptyState';
import { Glass3DTiltCard } from '../components/common/Glass3DTiltCard';
import { Globe, Github, Calendar, Eye, Code, Loader2 } from 'lucide-react';
import { DomainLogo, getDomain } from '../components/common/DomainLogo';

export const Profile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (username) loadProfile();
  }, [username]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const [uRes, pRes] = await Promise.all([
        api.getUserProfile(username!),
        api.getUserProjects(username!),
      ]);
      setProfile(uRes.user);
      setProjects(pRes.projects || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center flex flex-col items-center justify-center gap-3 text-rose-200/70">
        <Loader2 className="w-8 h-8 animate-spin text-red-500" />
        <span>Loading channel profile...</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <EmptyState
        icon={Code}
        title="Channel not found"
        description="The developer channel profile you are looking for does not exist or has been removed."
        actionText="Back to Explore"
        actionLink="/explore"
      />
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* 3D Liquid Glass Channel Header */}
      <div className="perspective-container">
        <Glass3DTiltCard className="rounded-3xl glass-panel ambient-glow-red border border-red-500/30 p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-2xl preserve-3d">
          <div className="flex items-center gap-6 translate-z-20">
            <div className="relative">
              <img
                src={profile.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${profile.username}`}
                alt={profile.username}
                className="w-24 h-24 rounded-2xl border-2 border-red-500/50 object-cover shadow-xl shadow-red-600/30 animate-float-3d"
              />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-red-500 border-2 border-black rounded-full shadow-md" />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">{profile.displayName || profile.username}</h1>
                <span className="live-badge">PRO CHANNEL</span>
              </div>
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">@{profile.username}</p>
              {profile.bio && <p className="text-sm text-gray-700 dark:text-rose-100/80 max-w-xl leading-relaxed">{profile.bio}</p>}

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-gray-600 dark:text-rose-200/70 pt-2">
                {profile.websiteUrl && (
                  <a
                    href={profile.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 hover:text-red-700 transition-colors"
                    title={profile.websiteUrl}
                  >
                    <DomainLogo url={profile.websiteUrl} className="w-3.5 h-3.5 rounded-sm object-contain shrink-0" />
                    <span>{getDomain(profile.websiteUrl)}</span>
                  </a>
                )}
                {profile.githubUsername && (
                  <a
                    href={`https://github.com/${profile.githubUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/70 dark:bg-white/5 border border-red-500/20 dark:border-white/15 text-gray-800 dark:text-rose-200 hover:text-red-600 dark:hover:text-white transition-colors"
                  >
                    <Github className="w-3.5 h-3.5 text-red-500 dark:text-rose-400" />
                    <span>github.com/{profile.githubUsername}</span>
                  </a>
                )}
                {profile.createdAt && (
                  <span className="flex items-center gap-1.5 text-gray-500 dark:text-rose-200/50">
                    <Calendar className="w-3.5 h-3.5 text-red-500" />
                    <span>Joined {new Date(profile.createdAt).toLocaleDateString()}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Channel Metrics */}
          <div className="flex items-center gap-8 border-t md:border-t-0 md:border-l border-red-500/20 pt-4 md:pt-0 md:pl-8 w-full md:w-auto justify-around translate-z-30">
            <div className="text-center">
              <p className="text-3xl font-extrabold text-gray-900 dark:text-white">{projects.length}</p>
              <p className="text-xs text-gray-500 dark:text-rose-300/60 font-semibold uppercase tracking-wider">Projects</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-extrabold text-red-600 dark:text-red-500 drop-shadow-md">{profile.totalViews || 0}</p>
              <p className="text-xs text-gray-500 dark:text-rose-300/60 font-semibold uppercase tracking-wider">Total Views</p>
            </div>
          </div>
        </Glass3DTiltCard>
      </div>

      {/* Developer Projects Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Channel Showcase Projects</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 border border-red-500/30 text-red-600 dark:text-red-400">
              {projects.length}
            </span>
          </h2>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            icon={Code}
            title="No projects published yet"
            description="This channel owner has not published any public projects on WebHub yet."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map(project => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
