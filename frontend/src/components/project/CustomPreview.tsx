import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Loader2, AlertCircle } from 'lucide-react';

interface CustomPreviewProps {
  githubOwner: string;
  githubRepoName: string;
  defaultBranch?: string;
}

export const CustomPreview: React.FC<CustomPreviewProps> = ({
  githubOwner,
  githubRepoName,
  defaultBranch = 'main',
}) => {
  const [srcDoc, setSrcDoc] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    buildCustomPreview();
  }, [githubOwner, githubRepoName, defaultBranch]);

  const buildCustomPreview = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch file tree
      const { tree } = await api.getRepoTree(githubOwner, githubRepoName, defaultBranch);
      
      // We only care about HTML, CSS, and JS files in the root or basic folders for our simple compiler
      const allowedExtensions = ['.js', '.html', '.css'];
      const skipDirs = ['node_modules', 'dist', 'build', '.git', '.github'];

      const sourceFiles = tree
        .filter((file: any) => file.type === 'blob')
        .filter((file: any) => {
          const isAllowedExt = allowedExtensions.some(ext => file.path.endsWith(ext));
          const isSkippedDir = skipDirs.some(dir => file.path.startsWith(dir + '/'));
          return isAllowedExt && !isSkippedDir;
        })
        .slice(0, 15); // limit to prevent large fetches

      if (sourceFiles.length === 0) {
        throw new Error("No HTML/CSS/JS source code found in repository for preview.");
      }

      // 2. Fetch contents in parallel
      const filePromises = sourceFiles.map((file: any) => 
        api.getRepoFileContent(githubOwner, githubRepoName, file.path)
      );
      
      const fileContents = await Promise.allSettled(filePromises);
      
      let htmlContent = '';
      let combinedCss = '';
      let combinedJs = '';

      fileContents.forEach((result) => {
        if (result.status === 'fulfilled') {
          const { path, content } = result.value;
          const lowerPath = path.toLowerCase();
          
          if (lowerPath.endsWith('.html')) {
            // Prefer index.html as the main entry
            if (lowerPath === 'index.html' || !htmlContent) {
              htmlContent = content;
            }
          } else if (lowerPath.endsWith('.css')) {
            combinedCss += `\n/* --- ${path} --- */\n${content}\n`;
          } else if (lowerPath.endsWith('.js')) {
            combinedJs += `\n/* --- ${path} --- */\n${content}\n`;
          }
        }
      });

      if (!htmlContent) {
        // Fallback if no HTML file exists but JS/CSS do
        htmlContent = `
          <!DOCTYPE html>
          <html>
            <head><title>Preview</title></head>
            <body><div id="app"></div></body>
          </html>
        `;
      }

      // 3. Inject CSS and JS into HTML
      // We inject CSS into the head, and JS at the end of the body
      const styleTag = `<style>${combinedCss}</style>`;
      const errorCatcher = `
        <script>
          window.addEventListener('error', function(event) {
            document.body.innerHTML += '<div style="color: #ef4444; background: #fee2e2; border: 1px solid #ef4444; padding: 12px; margin: 12px; border-radius: 8px; font-family: monospace; z-index: 9999; position: relative;">' + 
              '<strong>Preview Error:</strong><br/>' + event.message + 
              (event.filename ? '<br/><small>' + event.filename + ':' + event.lineno + '</small>' : '') +
              '</div>';
          });
        </script>
      `;
      const scriptTag = `<script type="module">\n${combinedJs}\n</script>`;

      let compiledHtml = htmlContent;

      if (compiledHtml.includes('</head>')) {
        compiledHtml = compiledHtml.replace('</head>', `${errorCatcher}${styleTag}</head>`);
      } else {
        compiledHtml = errorCatcher + styleTag + compiledHtml;
      }

      if (compiledHtml.includes('</body>')) {
        compiledHtml = compiledHtml.replace('</body>', `${scriptTag}</body>`);
      } else {
        compiledHtml += scriptTag;
      }

      setSrcDoc(compiledHtml);
    } catch (err: any) {
      console.error('CustomPreview load error:', err);
      setError(err.message || 'Failed to generate custom preview from source code.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl glass-panel h-[600px] border border-slate-800 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <p className="font-medium">Building Custom Preview...</p>
        <p className="text-xs text-slate-500 mt-2">Fetching and compiling HTML/CSS/JS directly</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl glass-panel p-12 text-center border border-rose-500/20 bg-rose-500/5 flex flex-col items-center justify-center">
        <AlertCircle className="w-10 h-10 text-rose-500 mb-3" />
        <h4 className="text-lg font-semibold text-rose-400">Preview Generation Failed</h4>
        <p className="text-sm text-slate-400 max-w-md mt-1">{error}</p>
        <button 
          onClick={buildCustomPreview}
          className="mt-6 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-white h-[600px] relative">
      <iframe
        srcDoc={srcDoc}
        title="Custom Source Preview"
        className="w-full h-full border-none absolute inset-0"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
      />
    </div>
  );
};
