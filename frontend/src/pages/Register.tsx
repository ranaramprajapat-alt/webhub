import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Glass3DTiltCard } from '../components/common/Glass3DTiltCard';
import { WebLogo } from '../components/common/WebLogo';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register({ username, email, displayName, password });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 w-full max-w-md perspective-container animate-page-enter">
      <Glass3DTiltCard className="w-full rounded-3xl glass-panel ambient-glow-red border border-red-500/30 p-8 space-y-6 shadow-2xl preserve-3d">
        <div className="text-center space-y-3 translate-z-20">
          <div className="mx-auto flex justify-center animate-float-3d">
            <WebLogo className="w-16 h-16 drop-shadow-xl" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Create Account</h1>
          <p className="text-xs font-medium text-gray-600 dark:text-rose-200/70">Join WebHub to showcase your open-source web apps.</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 translate-z-10">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-rose-200/80 mb-1">Username *</label>
            <input
              type="text"
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="alex_dev"
              className="w-full bg-white/80 dark:bg-black/40 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-rose-200/30 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 backdrop-blur-md transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-rose-200/80 mb-1">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Alex Morgan"
              className="w-full bg-white/80 dark:bg-black/40 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-rose-200/30 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 backdrop-blur-md transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-rose-200/80 mb-1">Email Address *</label>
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
            <label className="block text-xs font-semibold text-gray-700 dark:text-rose-200/80 mb-1">Password *</label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full bg-white/80 dark:bg-black/40 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-rose-200/30 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 backdrop-blur-md transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-600/35 hover:shadow-red-600/50 hover:scale-[1.02]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Create Free Account</span>
          </button>
        </form>

        <p className="text-center text-xs text-gray-600 dark:text-rose-200/60">
          Already have an account?{' '}
          <Link to="/login" className="text-red-600 dark:text-red-400 font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </Glass3DTiltCard>
    </div>
  );
};
