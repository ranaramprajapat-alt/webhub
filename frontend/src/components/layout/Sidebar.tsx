import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Compass,
  TrendingUp,
  LayoutGrid,
  Bookmark,
  FolderOpen,
  Users,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const navItems = [
  { label: 'Home',        icon: Home,        to: '/' },
  { label: 'Explore',     icon: Compass,     to: '/explore' },
  { label: 'Trending',    icon: TrendingUp,  to: '/explore?sort=trending' },
  { label: 'Categories',  icon: LayoutGrid,  to: '/explore?view=categories' },
];

const authItems = [
  { label: 'Bookmarks',   icon: Bookmark,    to: '/dashboard?tab=bookmarks' },
  { label: 'My Projects', icon: FolderOpen,  to: '/dashboard' },
  { label: 'Settings',    icon: Settings,    to: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname + location.search === to || location.pathname.startsWith(to.split('?')[0]) && to !== '/';
  };

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          fixed top-[60px] left-0 z-40 h-[calc(100vh-60px)] glass-panel backdrop-blur-2xl border-r border-red-500/20
          flex flex-col overflow-y-auto overflow-x-hidden transition-all duration-200 shadow-2xl
          ${open ? 'w-56' : 'w-0 md:w-[68px]'}
        `}
        style={{ scrollbarWidth: 'none' }}
      >
        <div className={`flex flex-col gap-1 p-2 pt-3 min-w-[68px] ${open ? 'w-56' : 'md:w-[68px]'}`}>
          {/* Main nav */}
          {navItems.map(({ label, icon: Icon, to }) => (
            <Link
              key={label}
              to={to}
              onClick={() => window.innerWidth < 768 && onClose()}
              className={`sidebar-nav-item ${isActive(to) ? 'active' : ''}`}
              title={!open ? label : undefined}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive(to) ? 2.5 : 2} />
              <span
                className={`transition-all duration-200 ${
                  open ? 'opacity-100 w-auto' : 'opacity-0 w-0 md:hidden'
                }`}
              >
                {label}
              </span>
            </Link>
          ))}

          {/* Divider */}
          <div className="my-2 border-t border-gray-200 dark:border-[#2e2e2e]" />

          {/* Auth-gated nav */}
          {user ? (
            authItems.map(({ label, icon: Icon, to }) => (
              <Link
                key={label}
                to={to}
                onClick={() => window.innerWidth < 768 && onClose()}
                className={`sidebar-nav-item ${isActive(to) ? 'active' : ''}`}
                title={!open ? label : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive(to) ? 2.5 : 2} />
                <span
                  className={`transition-all duration-200 ${
                    open ? 'opacity-100 w-auto' : 'opacity-0 w-0 md:hidden'
                  }`}
                >
                  {label}
                </span>
              </Link>
            ))
          ) : (
            <Link
              to="/login"
              className="sidebar-nav-item text-gray-400"
              title={!open ? 'Sign in to see more' : undefined}
            >
              <Users className="w-5 h-5 shrink-0" />
              <span className={`text-xs ${open ? 'opacity-100' : 'opacity-0 w-0 md:hidden'}`}>
                Sign in for more
              </span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
};
