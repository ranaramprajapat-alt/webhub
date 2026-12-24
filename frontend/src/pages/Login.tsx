import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code, Github, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Glass3DTiltCard } from '../components/common/Glass3DTiltCard';
import { WebLogo } from '../components/common/WebLogo';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleGithubOAuth = () => {
    window.location.href = '/api/github/connect';
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 w-full max-w-md perspective-container animate-page-enter">
      <Glass3DTiltCard className="w-full rounded-3xl glass-panel ambient-glow-red border border-red-500/30 p-8 space-y-6 shadow-2xl preserve-3d">
        <div className="text-center space-y-3 translate-z-20">
          <div className="mx-auto flex justify-center animate-float-3d">
            <WebLogo className="w-16 h-16 drop-shadow-xl" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Welcome Back</h1>
          <p className="text-xs font-medium text-gray-600 dark:text-rose-200/70">Sign in to manage your red liquid glass project showcases.</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 translate-z-10">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-rose-200/80 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="alex@dev.io"
              className="w-full bg-white/80 dark:bg-black/40 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-rose-200/30 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 backdrop-blur-md transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-rose-200/80 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white/80 dark:bg-black/40 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-rose-200/30 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 backdrop-blur-md transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-600/35 hover:shadow-red-600/50 hover:scale-[1.02]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Sign In</span>
          </button>
        </form>

        <div className="relative border-t border-red-500/20 my-4">
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-[#180c10] px-3 text-[11px] text-gray-500 dark:text-rose-300/60 font-semibold uppercase tracking-wider backdrop-blur-md rounded-full border border-red-500/20">
            OR
          </span>
        </div>

        <button
          type="button"
          onClick={handleGithubOAuth}
          className="w-full py-3 rounded-xl bg-white/80 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-red-500/20 dark:border-white/15 text-gray-800 dark:text-white font-medium text-xs flex items-center justify-center gap-2 transition-all backdrop-blur-md hover:scale-[1.01]"
        >
          <Github className="w-4 h-4 text-red-500 dark:text-rose-400" />
          <span>Continue with GitHub OAuth</span>
        </button>

        <p className="text-center text-xs text-gray-600 dark:text-rose-200/60">
          Don't have an account?{' '}
          <Link to="/register" className="text-red-600 dark:text-red-400 font-bold hover:underline">
            Register here
          </Link>
        </p>
      </Glass3DTiltCard>
    </div>
  );
};
