import React, { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { BookOpen } from 'lucide-react';

interface ReadmeViewerProps {
  readme: string;
}

export const ReadmeViewer: React.FC<ReadmeViewerProps> = ({ readme }) => {
  const sanitizedHtml = useMemo(() => {
    try {
      const rawHtml = marked.parse(readme) as string;
      return DOMPurify.sanitize(rawHtml);
    } catch (e) {
      return '<p>Failed to parse README markdown.</p>';
    }
  }, [readme]);

  return (
    <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 md:p-8">
      <div className="flex items-center gap-2 pb-4 mb-6 border-b border-red-500/20 dark:border-slate-800 text-lg font-bold text-gray-900 dark:text-slate-100">
        <BookOpen className="w-5 h-5 text-red-500 dark:text-indigo-400" />
        <span>README.md</span>
      </div>

      <div
        className="prose dark:prose-invert max-w-none prose-headings:text-gray-900 dark:prose-headings:text-slate-100 prose-a:text-red-600 dark:prose-a:text-red-400 prose-pre:bg-gray-900 dark:prose-pre:bg-slate-950 prose-pre:border prose-pre:border-gray-800 dark:prose-pre:border-slate-800 text-gray-800 dark:text-slate-300 text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />
    </div>
  );
};
