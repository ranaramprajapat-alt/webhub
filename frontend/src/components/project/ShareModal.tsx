import React, { useState } from 'react';
import { X, Copy, Check, Share2, Twitter, Linkedin } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, title, url }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTwitterShare = () => {
    const text = encodeURIComponent(`Check out "${title}" on WebHub platform! 🚀`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`, '_blank');
  };

  const handleLinkedinShare = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-md rounded-2xl glass-panel border border-red-500/30 dark:border-slate-800 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-red-500/20 dark:border-slate-800 pb-3">
          <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-red-500 dark:text-indigo-400" />
            <span>Share Project</span>
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-400 mb-2">Project Link</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={url}
              className="flex-1 bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs text-gray-900 dark:text-slate-300 font-mono focus:outline-none"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-red-600/20 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-400 mb-2">Social Share</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleTwitterShare}
              className="px-4 py-2.5 rounded-xl bg-[#1DA1F2]/10 hover:bg-[#1DA1F2]/20 border border-[#1DA1F2]/30 text-[#1DA1F2] font-medium text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Twitter className="w-4 h-4 fill-current" />
              <span>Share on X</span>
            </button>
            <button
              onClick={handleLinkedinShare}
              className="px-4 py-2.5 rounded-xl bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 border border-[#0A66C2]/30 text-[#0A66C2] font-medium text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Linkedin className="w-4 h-4 fill-current" />
              <span>Share on LinkedIn</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
