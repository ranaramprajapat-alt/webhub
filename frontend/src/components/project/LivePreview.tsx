import React, { useState } from 'react';
import { Monitor, Tablet, Smartphone, Maximize2, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';
import { PreviewAgentUi } from './PreviewAgentUi';
import { DomainLogo } from '../common/DomainLogo';

interface LivePreviewProps {
  liveUrl?: string;
  title: string;
  githubOwner?: string;
  githubRepoName?: string;
  defaultBranch?: string;
  projectId?: string;
}

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export const LivePreview: React.FC<LivePreviewProps> = ({ liveUrl, title, githubOwner, githubRepoName, defaultBranch, projectId }) => {
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [agentUrl, setAgentUrl] = useState<string | null>(null);

  if (!liveUrl && !agentUrl) {
    if (githubOwner && githubRepoName && projectId) {
      return (
        <PreviewAgentUi 
          projectId={projectId} 
          githubOwner={githubOwner} 
          githubRepoName={githubRepoName} 
          defaultBranch={defaultBranch} 
          onPreviewReady={(url) => setAgentUrl(url)} 
        />
      );
    }
    return (
      <div className="rounded-2xl glass-panel p-12 text-center border border-red-500/20 dark:border-slate-800 flex flex-col items-center justify-center">
        <AlertCircle className="w-10 h-10 text-gray-400 dark:text-slate-500 mb-3" />
        <h4 className="text-lg font-semibold text-gray-900 dark:text-slate-200">No Live Preview URL Provided</h4>
        <p className="text-sm text-gray-600 dark:text-slate-400 max-w-md mt-1">
          The creator has not attached a live deployment URL for this project yet. You can inspect the source code below.
        </p>
      </div>
    );
  }

  // We have a liveUrl or an agentUrl, render standard iframe
  let previewUrl = liveUrl || agentUrl || '';
  if (previewUrl && !previewUrl.startsWith('http://') && !previewUrl.startsWith('https://')) {
    previewUrl = 'https://' + previewUrl;
  }

  const deviceWidths: Record<DeviceMode, string> = {
    desktop: 'w-full',
    tablet: 'w-[768px]',
    mobile: 'w-[375px]',
  };

  return (
    <div className={`rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 overflow-hidden flex flex-col transition-all ${isFullscreen ? 'fixed inset-4 z-50 bg-white dark:bg-[#0B0F17] shadow-2xl' : 'h-[650px]'}`}>
      {/* Toolbar Header */}
      <div className="px-4 py-3 bg-gray-100/90 dark:bg-slate-900/90 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between gap-4">
        {/* Device Switcher */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-950 p-1 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <button
            onClick={() => setDevice('desktop')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              device === 'desktop' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desktop</span>
          </button>

          <button
            onClick={() => setDevice('tablet')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              device === 'tablet' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tablet</span>
          </button>

          <button
            onClick={() => setDevice('mobile')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              device === 'mobile' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mobile</span>
          </button>
        </div>

        {/* URL Bar & Controls */}
        <div className="flex-1 max-w-md hidden md:flex items-center gap-2 bg-white dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-800 text-xs text-gray-700 dark:text-slate-400 font-mono truncate shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <DomainLogo url={previewUrl} className="w-3.5 h-3.5 rounded-sm object-contain shrink-0" />
          <span className="truncate">{previewUrl}</span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIframeKey(prev => prev + 1)}
            className="p-2 rounded-xl text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-800 transition-colors"
            title="Refresh Preview"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-800 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <DomainLogo url={previewUrl} className="w-3.5 h-3.5 rounded-sm object-contain shrink-0" />
            <span>Open</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </a>
        </div>
      </div>

      {/* Frame Container */}
      <div className="flex-1 bg-gray-100/80 dark:bg-slate-950/80 flex items-center justify-center p-4 overflow-auto">
        <div className={`h-full transition-all duration-300 shadow-2xl rounded-lg overflow-hidden border border-slate-800 bg-white ${deviceWidths[device]}`}>
          <iframe
            key={iframeKey}
            src={previewUrl}
            title={`${title} Live Preview`}
            className="w-full h-full border-none bg-white"
            allow="accelerometer; ambient-light-sensor; camera; encrypted-media; geolocation; gyroscope; hid; microphone; midi; payment; usb; vr; xr-spatial-tracking"
            sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
};
