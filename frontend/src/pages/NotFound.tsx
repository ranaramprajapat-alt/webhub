import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-4">
      <div className="p-4 rounded-full bg-red-500/10 dark:bg-slate-900 border border-red-500/20 dark:border-slate-800 text-red-500 dark:text-indigo-400">
        <FileQuestion className="w-12 h-12" />
      </div>
      <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white">404 — Page Not Found</h1>
      <p className="text-gray-600 dark:text-slate-400 text-sm max-w-md">
        The requested page or repository showcase URL does not exist on WebHub.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium text-sm transition-all shadow-md shadow-red-600/20"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Home</span>
      </Link>
    </div>
  );
};
