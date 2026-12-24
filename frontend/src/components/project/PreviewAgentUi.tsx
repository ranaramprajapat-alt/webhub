import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Loader2, Play, Terminal, XCircle, CheckCircle2 } from 'lucide-react';

interface PreviewAgentUiProps {
  projectId: string;
  githubOwner: string;
  githubRepoName: string;
  defaultBranch?: string;
  onPreviewReady: (url: string) => void;
}

type SessionStatus = 'QUEUED' | 'ANALYZING' | 'INSTALLING' | 'BUILDING' | 'RUNNING' | 'FAILED' | 'STOPPED';

export const PreviewAgentUi: React.FC<PreviewAgentUiProps> = ({ projectId, onPreviewReady }) => {
  const [status, setStatus] = useState<SessionStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [meta, setMeta] = useState<any>(null);
  const [hasRendered, setHasRendered] = useState(false); // prevent duplicate renders
  const [lastUpdate, setLastUpdate] = useState<string>(''); // ISO timestamp


  const startPipeline = async () => {
    try {
      setStatus('QUEUED');
      setError(null);
      const res = await api.startPreview(projectId);
      setSessionId(res.session.id);
      setStatus(res.session.status as SessionStatus);
    } catch (err: any) {
      setStatus('FAILED');
      setError(err.message || 'Failed to start preview agent');
    }
  };

  useEffect(() => {
    if (!sessionId) return;
    
    let interval: NodeJS.Timeout;
    
    const checkStatus = async () => {
      try {
        const res = await api.getPreviewSession(sessionId);
        const session = res.session;
        const currentStatus = session.status as SessionStatus;
        const updatedAt = session.updatedAt?.toString() || '';

        // Ignore stale responses
        if (updatedAt && lastUpdate && new Date(updatedAt) <= new Date(lastUpdate)) {
          return;
        }
        setLastUpdate(updatedAt);

        setStatus(currentStatus);
        setMeta({
          framework: session.framework,
          pkg: session.packageManager,
          cmd: session.startCommand,
          dependencyCacheHit: session.dependencyCacheHit,
          buildCacheHit: session.buildCacheHit,
          previewReused: session.previewReused,
          isStatic: session.framework === 'static'
        });

        if (currentStatus === 'RUNNING' && session.previewUrl) {
          if (!hasRendered) {
            onPreviewReady(session.previewUrl);
            setHasRendered(true);
          }
          // Stop polling after a successful render
          if (interval) clearInterval(interval);
        } else if (currentStatus === 'FAILED' || currentStatus === 'STOPPED') {
          setError(session.errorMessage || 'Preview stopped or failed.');
          if (interval) clearInterval(interval);
        }
      } catch (err) {
        console.error(err);
      }
    };

    // Run immediately once to catch already-completed states
    checkStatus();

    // Fallback polling – stop when we have a successful render
    if (!hasRendered && status !== 'FAILED' && status !== 'STOPPED') {
      interval = setInterval(checkStatus, 2000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sessionId, hasRendered, onPreviewReady]);

  if (!status) {
    return (
      <div className="rounded-2xl glass-panel p-12 text-center border border-red-500/20 dark:border-slate-800 flex flex-col items-center justify-center min-h-[400px]">
        <Terminal className="w-12 h-12 text-red-500 dark:text-indigo-500 mb-4" />
        <h4 className="text-xl font-semibold text-gray-900 dark:text-slate-200">Full Project Execution</h4>
        <p className="text-sm text-gray-600 dark:text-slate-400 max-w-md mt-2">
          WebHub can automatically analyze this repository, provision a Docker container, install dependencies, and run the application for you.
        </p>
        <button 
          onClick={startPipeline}
          className="mt-8 px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-all shadow-lg shadow-red-600/25"
        >
          <Play className="w-4 h-4" />
          <span>Launch Preview Agent</span>
        </button>
      </div>
    );
  }

  const isReused = meta?.previewReused;
  const isStatic = meta?.isStatic;

  return (
    <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 min-h-[400px] flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-lg">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
          <Terminal className="w-5 h-5 text-red-500 dark:text-indigo-400" />
          Agent Execution Pipeline
        </h3>
        
        <div className="space-y-4">
          <Step label="Queueing Job" active={status === 'QUEUED'} done={status !== 'QUEUED'} />
          
          <Step 
            label="Analyzing Repository" 
            active={status === 'ANALYZING'} 
            done={status !== 'QUEUED' && status !== 'ANALYZING'} 
            meta={meta?.framework ? `Detected: ${meta.framework} (${meta.pkg})` : undefined} 
          />

          {isReused ? (
            <Step 
              label="Preview Reused" 
              active={false} 
              done={true} 
              meta="✓ Existing healthy preview found" 
            />
          ) : isStatic ? (
            <Step 
              label="Static Project" 
              active={false} 
              done={true} 
              meta="✓ No dependencies required" 
            />
          ) : (
            <>
              <Step 
                label={meta?.dependencyCacheHit ? "Dependencies Restored from Cache" : "Installing Dependencies"} 
                active={status === 'INSTALLING'} 
                done={['BUILDING', 'RUNNING'].includes(status!)} 
                meta={meta?.dependencyCacheHit ? '✓ Cache hit' : (status === 'INSTALLING' ? 'Installing...' : undefined)}
              />
              
              <Step 
                label={meta?.buildCacheHit ? "Existing Build Restored" : "Building Project"} 
                active={status === 'BUILDING'} 
                done={status === 'RUNNING'} 
                meta={meta?.buildCacheHit ? '✓ Build cache hit' : (status === 'BUILDING' ? 'Building...' : undefined)}
              />
            </>
          )}

          <Step 
            label="Running Application" 
            active={status === 'RUNNING'} 
            done={status === 'RUNNING'} 
            meta={meta?.cmd ? `Executing: ${meta.cmd}` : undefined}
            isLast 
          />
        </div>

        {error && (
          <div className="mt-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3">
            <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Execution Failed</h4>
              <p className="text-xs text-rose-700 dark:text-rose-300/80 mt-1">{error}</p>
              <button onClick={() => {setStatus(null); setSessionId(null);}} className="mt-3 text-xs bg-gray-200 dark:bg-slate-800 px-3 py-1.5 rounded-lg text-gray-800 dark:text-white hover:bg-gray-300 dark:hover:bg-slate-700">Try Again</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Step = ({ label, active, done, isLast, meta }: any) => {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${done ? 'bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-500' : active ? 'border-red-500 dark:border-indigo-500 bg-red-500/10 dark:bg-indigo-500/10 text-red-600 dark:text-indigo-400' : 'border-gray-300 dark:border-slate-700 bg-gray-100 dark:bg-slate-800/50 text-gray-400 dark:text-slate-500'}`}>
          {done ? <CheckCircle2 className="w-5 h-5" /> : active ? <Loader2 className="w-4 h-4 animate-spin" /> : <div className="w-2 h-2 rounded-full bg-gray-400 dark:bg-slate-600" />}
        </div>
        {!isLast && <div className={`w-0.5 h-10 mt-2 ${done ? 'bg-emerald-500/50' : 'bg-gray-200 dark:bg-slate-800'}`} />}
      </div>
      <div className={`pt-1 ${done ? 'text-gray-800 dark:text-slate-300' : active ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-slate-500'}`}>
        {label}
        {meta && <div className={`text-xs mt-1 font-mono ${done ? 'text-gray-600 dark:text-slate-400' : 'text-red-600 dark:text-indigo-400/80'}`}>{meta}</div>}
      </div>
    </div>
  );
};
