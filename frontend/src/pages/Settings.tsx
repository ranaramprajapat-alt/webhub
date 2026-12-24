import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  User as UserIcon,
  Globe,
  Image as ImageIcon,
  Save,
  Loader2,
  Sun,
  Moon,
  Monitor,
  Palette,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { api } from '../api/client';

/* ── Theme option card ─────────────────────────────── */
interface ThemeOptionProps {
  value: ThemeMode;
  label: string;
  description: string;
  icon: React.ReactNode;
  current: ThemeMode;
  onSelect: (t: ThemeMode) => void;
  preview: React.ReactNode;
}

const ThemeOption: React.FC<ThemeOptionProps> = ({
  value, label, description, icon, current, onSelect, preview
}) => {
  const active = current === value;
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`
        flex-1 min-w-[140px] rounded-xl border-2 p-4 text-left transition-all
        ${active
          ? 'border-red-500 bg-red-50 dark:bg-red-500/10 shadow-sm'
          : 'border-gray-200 dark:border-[#2e2e2e] bg-white dark:bg-[#242424] hover:border-gray-300 dark:hover:border-[#3a3a3a]'
        }
      `}
    >
      {/* Mini preview thumbnail */}
      <div className="w-full h-20 rounded-lg overflow-hidden mb-3 border border-gray-200 dark:border-[#3a3a3a]">
        {preview}
      </div>

      <div className="flex items-center gap-2 mb-0.5">
        <span className={active ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}>
          {icon}
        </span>
        <span className={`font-semibold text-sm ${active ? 'text-red-600 dark:text-red-400' : 'text-gray-800 dark:text-gray-200'}`}>
          {label}
        </span>
        {active && (
          <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white uppercase tracking-wide">
            Active
          </span>
        )}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
    </button>
  );
};

/* ── Mini previews ──────────────────────────────────── */
const LightPreview = () => (
  <div className="w-full h-full bg-gray-50 flex flex-col p-2 gap-1.5">
    <div className="h-3 bg-white rounded w-full border border-gray-200 flex items-center px-1.5 gap-1">
      <div className="w-2 h-1.5 rounded-sm bg-red-500" />
      <div className="flex-1 h-1 bg-gray-200 rounded" />
    </div>
    <div className="flex gap-1.5 flex-1">
      <div className="w-8 bg-white rounded border border-gray-200 space-y-1 p-1">
        {[1,2,3].map(i => <div key={i} className="h-1 bg-gray-200 rounded" />)}
      </div>
      <div className="flex-1 grid grid-cols-2 gap-1 content-start">
        {[1,2,3,4].map(i => <div key={i} className="h-5 bg-white rounded border border-gray-200" />)}
      </div>
    </div>
  </div>
);

const DarkPreview = () => (
  <div className="w-full h-full bg-[#0f0f0f] flex flex-col p-2 gap-1.5">
    <div className="h-3 bg-[#1a1a1a] rounded w-full border border-[#2e2e2e] flex items-center px-1.5 gap-1">
      <div className="w-2 h-1.5 rounded-sm bg-red-500" />
      <div className="flex-1 h-1 bg-[#2e2e2e] rounded" />
    </div>
    <div className="flex gap-1.5 flex-1">
      <div className="w-8 bg-[#1a1a1a] rounded border border-[#2e2e2e] space-y-1 p-1">
        {[1,2,3].map(i => <div key={i} className="h-1 bg-[#2e2e2e] rounded" />)}
      </div>
      <div className="flex-1 grid grid-cols-2 gap-1 content-start">
        {[1,2,3,4].map(i => <div key={i} className="h-5 bg-[#1a1a1a] rounded border border-[#2e2e2e]" />)}
      </div>
    </div>
  </div>
);

const SystemPreview = () => (
  <div className="w-full h-full flex">
    <div className="flex-1 h-full bg-gray-50 flex flex-col p-1 gap-1 rounded-l-lg">
      <div className="h-2 bg-white rounded border border-gray-200" />
      <div className="flex gap-1 flex-1">
        <div className="w-4 bg-white rounded border border-gray-200" />
        <div className="flex-1 space-y-1">
          {[1,2].map(i => <div key={i} className="h-3 bg-white rounded border border-gray-200" />)}
        </div>
      </div>
    </div>
    <div className="flex-1 h-full bg-[#0f0f0f] flex flex-col p-1 gap-1 rounded-r-lg">
      <div className="h-2 bg-[#1a1a1a] rounded border border-[#2e2e2e]" />
      <div className="flex gap-1 flex-1">
        <div className="w-4 bg-[#1a1a1a] rounded border border-[#2e2e2e]" />
        <div className="flex-1 space-y-1">
          {[1,2].map(i => <div key={i} className="h-3 bg-[#1a1a1a] rounded border border-[#2e2e2e]" />)}
        </div>
      </div>
    </div>
  </div>
);

/* ── Main Settings page ─────────────────────────────── */
export const Settings: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [websiteUrl, setWebsiteUrl] = useState(user?.websiteUrl || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await api.updateProfile({ displayName, bio, websiteUrl, avatarUrl });
      await refreshUser();
      setMessage('Profile updated successfully!');
    } catch (err: any) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const inputCls = `
    w-full bg-gray-50 dark:bg-[#242424]
    border border-gray-200 dark:border-[#2e2e2e]
    rounded-xl px-4 py-2.5 text-sm
    text-gray-900 dark:text-gray-100
    placeholder-gray-400 dark:placeholder-gray-600
    focus:outline-none focus:border-red-400 dark:focus:border-red-500
    focus:ring-1 focus:ring-red-200 dark:focus:ring-red-500/20
    transition-all
  `;

  const labelCls = 'block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1';

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-16">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-2.5">
          <SettingsIcon className="w-6 h-6 text-red-500" />
          Account Settings
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Update your public profile and platform preferences.
        </p>
      </div>

      {/* ── Appearance card ──────────────────────────── */}
      <div className="bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#2e2e2e] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Palette className="w-5 h-5 text-red-500" />
          <h2 className="font-bold text-gray-900 dark:text-gray-100">Appearance</h2>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Choose how Webhub looks to you. Changes are saved immediately.
        </p>

        <div className="flex flex-wrap gap-3">
          <ThemeOption
            value="light"
            label="Light"
            description="Clean white interface"
            icon={<Sun className="w-4 h-4" />}
            current={theme}
            onSelect={setTheme}
            preview={<LightPreview />}
          />
          <ThemeOption
            value="dark"
            label="Dark"
            description="Easy on the eyes at night"
            icon={<Moon className="w-4 h-4" />}
            current={theme}
            onSelect={setTheme}
            preview={<DarkPreview />}
          />
          <ThemeOption
            value="system"
            label="System"
            description="Follows your OS setting"
            icon={<Monitor className="w-4 h-4" />}
            current={theme}
            onSelect={setTheme}
            preview={<SystemPreview />}
          />
        </div>
      </div>

      {/* ── Profile card ─────────────────────────────── */}
      <div className="bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#2e2e2e] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <UserIcon className="w-5 h-5 text-red-500" />
          <h2 className="font-bold text-gray-900 dark:text-gray-100">Profile</h2>
        </div>

        {message && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className={labelCls}>Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Your public display name"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Developer Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Tell the community about your web engineering background..."
              className={inputCls + ' resize-none'}
            />
          </div>

          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <Globe className="w-3.5 h-3.5 text-red-400" />
              Personal Website URL
            </label>
            <input
              type="url"
              value={websiteUrl}
              onChange={e => setWebsiteUrl(e.target.value)}
              placeholder="https://yoursite.dev"
              className={inputCls}
            />
          </div>

          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <ImageIcon className="w-3.5 h-3.5 text-red-400" />
              Avatar Image URL
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={e => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.png"
              className={inputCls}
            />
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-[#2e2e2e] flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2 transition-colors shadow-sm"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
