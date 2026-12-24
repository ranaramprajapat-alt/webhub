import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Plus,
  Github,
  User as UserIcon,
  LayoutDashboard,
  Shield,
  LogOut,
  Code,
  Settings,
  ChevronDown,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { WebLogo } from './WebLogo';

interface NavbarProps {
  onToggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const toggleTheme = () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-[60px] glass-panel backdrop-blur-2xl border-b border-red-500/20 flex items-center px-4 gap-4 shadow-xl">
      {/* Left: Hamburger + Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-all text-gray-700 dark:text-rose-200 hover:text-gray-900 dark:hover:text-white border border-transparent hover:border-black/10 dark:hover:border-white/10"
          title="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2 group">
          <WebLogo className="w-9 h-9" />
          <span className="font-extrabold text-[18px] tracking-tight text-gray-900 dark:text-white hidden sm:block">
            Web<span className="text-red-500 drop-shadow-md">Hub</span>
          </span>
        </Link>
      </div>

      {/* Center: Search */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex-1 max-w-2xl mx-auto flex items-center"
      >
        <div className="flex w-full rounded-full border border-red-500/25 bg-white/70 dark:bg-black/40 backdrop-blur-md overflow-hidden shadow-inner focus-within:border-red-500 focus-within:ring-1 focus-within:ring-red-500 transition-all">
          <input
            type="text"
            placeholder="Search projects by name, tags, or technology..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-rose-200/40 bg-transparent outline-none"
          />
          <button
            type="submit"
            className="px-5 bg-red-500/15 border-l border-red-500/25 hover:bg-red-500/25 transition-colors flex items-center"
          >
            <Search className="w-4 h-4 text-red-500 dark:text-red-400" />
          </button>
        </div>
      </form>

      {/* Right: Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Dark / Light toggle */}
        <button
          onClick={toggleTheme}
          title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-gray-700 dark:text-rose-200"
        >
          {resolvedTheme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-rose-600 dark:text-rose-300" />}
        </button>
        {user ? (
          <>
            {/* Create project button */}
            <Link
              to="/import/github"
              className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm transition-all shadow-md shadow-red-600/30 hover:scale-105"
            >
              <Plus className="w-4 h-4" />
              <span>Create</span>
            </Link>

            {/* User avatar dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(v => !v)}
                className="flex items-center gap-1.5 p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-all border border-red-500/20"
              >
                <img
                  src={
                    user.avatarUrl ||
                    `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`
                  }
                  alt={user.username}
                  className="w-8 h-8 rounded-full border border-red-500/40 object-cover"
                />
                <ChevronDown className="w-3.5 h-3.5 text-gray-700 dark:text-rose-300 hidden sm:block" />
              </button>

              {userDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 glass-panel border border-red-500/30 rounded-2xl shadow-2xl z-50 py-2 text-sm backdrop-blur-2xl">
                    <div className="px-4 py-3 border-b border-red-500/20 flex items-center gap-3">
                      <img
                        src={
                          user.avatarUrl ||
                          `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`
                        }
                        alt={user.username}
                        className="w-10 h-10 rounded-full border border-red-500/50 object-cover"
                      />
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white">{user.displayName || user.username}</p>
                        <p className="text-xs text-red-400">@{user.username}</p>
                      </div>
                    </div>

                    <div onClick={() => setUserDropdownOpen(false)}>
                      <Link to="/dashboard" className="flex items-center gap-2.5 px-4 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#242424] transition-colors">
                        <LayoutDashboard className="w-4 h-4 text-gray-400" />
                        Creator Dashboard
                      </Link>
                      <Link to={`/users/${user.username}`} className="flex items-center gap-2.5 px-4 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#242424] transition-colors">
                        <UserIcon className="w-4 h-4 text-gray-400" />
                        My Profile
                      </Link>
                      <Link to="/settings" className="flex items-center gap-2.5 px-4 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#242424] transition-colors">
                        <Settings className="w-4 h-4 text-gray-400" />
                        Settings
                      </Link>
                      {user.role === 'ADMIN' && (
                        <Link to="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors">
                          <Shield className="w-4 h-4" />
                          Admin Console
                        </Link>
                      )}
                      <div className="border-t border-gray-100 dark:border-[#2e2e2e] my-1" />
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Connect GitHub */}
            <Link
              to="/register"
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-gray-300 dark:border-[#3a3a3a] bg-white dark:bg-[#242424] hover:bg-gray-50 dark:hover:bg-[#2e2e2e] text-gray-700 dark:text-gray-300 font-medium text-sm transition-colors"
            >
              <Github className="w-4 h-4" />
              <span>Connect GitHub</span>
            </Link>
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-gray-300 dark:border-[#3a3a3a] bg-white dark:bg-[#242424] hover:bg-gray-50 dark:hover:bg-[#2e2e2e] text-gray-700 dark:text-gray-300 font-medium text-sm transition-colors"
            >
              <UserIcon className="w-4 h-4 text-gray-400" />
              <span>Sign In</span>
            </Link>
          </>
        )}
      </div>
    </header>
  );
};
