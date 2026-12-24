import React from 'react';
import { Link } from 'react-router-dom';
import { Code, Github, Heart } from 'lucide-react';
import { WebLogo } from './WebLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-red-500/20 glass-panel text-gray-600 dark:text-slate-400 py-12 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Col */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="flex items-center gap-2">
              <WebLogo className="w-8 h-8" />
              <span className="font-extrabold text-lg text-gray-900 dark:text-white">
                Web<span className="text-red-500">Hub</span>
              </span>
            </Link>
            <p className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed">
              The modern web platform for developers to showcase, discover, and interact with open-source web projects directly powered by GitHub.
            </p>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-slate-200 mb-3">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/explore" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Explore Projects</Link></li>
              <li><Link to="/explore?sort=trending" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Trending Showcase</Link></li>
              <li><Link to="/import/github" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Import Repository</Link></li>
            </ul>
          </div>

          {/* Categories Links */}
          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-slate-200 mb-3">Categories</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/explore?category=portfolio" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Portfolios</Link></li>
              <li><Link to="/explore?category=dashboard" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Dashboards</Link></li>
              <li><Link to="/explore?category=saas" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">SaaS Web Apps</Link></li>
              <li><Link to="/explore?category=e-commerce" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">E-Commerce</Link></li>
            </ul>
          </div>

          {/* Architecture */}
          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-slate-200 mb-3">Architecture</h4>
            <p className="text-xs text-gray-600 dark:text-slate-400 mb-3">
              GitHub remains the sole source of truth for repository code. Previews render via sandboxed isolation.
            </p>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/70 dark:bg-slate-900 border border-red-500/20 dark:border-slate-800 text-xs text-gray-800 dark:text-slate-300 hover:text-red-600 dark:hover:text-white transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Powered by GitHub API</span>
            </a>
          </div>
        </div>

        <div className="pt-8 border-t border-red-500/10 dark:border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 dark:text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} WebHub Platform. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Built with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for the developer community
          </p>
        </div>
      </div>
    </footer>
  );
};
