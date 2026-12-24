import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Folder, FileCode, ChevronRight, ChevronDown, Loader2, Code2, AlertCircle } from 'lucide-react';
import { api } from '../../api/client';

interface CodeViewerProps {
  owner: string;
  repo: string;
  defaultBranch?: string;
}

interface TreeNode {
  name: string;
  path: string;
  type: 'folder' | 'file';
  children?: TreeNode[];
}

export const CodeViewer: React.FC<CodeViewerProps> = ({ owner, repo, defaultBranch = 'main' }) => {
  const [treeNodes, setTreeNodes] = useState<TreeNode[]>([]);
  const [loadingTree, setLoadingTree] = useState(true);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['src']));

  useEffect(() => {
    fetchTree();
  }, [owner, repo, defaultBranch]);

  const fetchTree = async () => {
    setLoadingTree(true);
    setError(null);
    try {
      const data = await api.getRepoTree(owner, repo, defaultBranch);
      const builtTree = buildTree(data.tree || []);
      setTreeNodes(builtTree);

      // Auto select first readable file (e.g., App.tsx, index.tsx, package.json, or README.md)
      const defaultFile = findDefaultFile(builtTree);
      if (defaultFile) {
        handleSelectFile(defaultFile);
      }
    } catch (err: any) {
      console.error('Failed to load file tree:', err);
      setError('Unable to load file tree from GitHub.');
    } finally {
      setLoadingTree(false);
    }
  };

  const buildTree = (flatList: any[]): TreeNode[] => {
    const root: TreeNode[] = [];
    const map = new Map<string, TreeNode>();

    // Process items
    flatList.slice(0, 150).forEach(item => {
      const parts = item.path.split('/');
      let currentPath = '';

      parts.forEach((part: string, index: number) => {
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        const isLast = index === parts.length - 1;
        const isFolder = !isLast || item.type === 'tree';

        if (!map.has(currentPath)) {
          const newNode: TreeNode = {
            name: part,
            path: currentPath,
            type: isFolder ? 'folder' : 'file',
            children: isFolder ? [] : undefined,
          };
          map.set(currentPath, newNode);

          if (index === 0) {
            root.push(newNode);
          } else {
            const parentPath = parts.slice(0, index).join('/');
            const parent = map.get(parentPath);
            if (parent && parent.children) {
              parent.children.push(newNode);
            }
          }
        }
      });
    });

    return root;
  };

  const findDefaultFile = (nodes: TreeNode[]): string | null => {
    for (const node of nodes) {
      if (node.type === 'file') {
        if (['App.tsx', 'App.jsx', 'index.tsx', 'main.tsx', 'package.json', 'README.md'].includes(node.name)) {
          return node.path;
        }
      }
      if (node.type === 'folder' && node.children) {
        const found = findDefaultFile(node.children);
        if (found) return found;
      }
    }
    return nodes.find(n => n.type === 'file')?.path || null;
  };

  const handleSelectFile = async (path: string) => {
    setSelectedFile(path);
    setLoadingFile(true);
    try {
      const data = await api.getRepoFileContent(owner, repo, path);
      setFileContent(data.content || '// Empty file');
    } catch (err) {
      setFileContent('// Failed to load file content from GitHub');
    } finally {
      setLoadingFile(false);
    }
  };

  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const getLanguageFromPath = (path: string): string => {
    const ext = path.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'js':
      case 'jsx':
        return 'javascript';
      case 'css':
        return 'css';
      case 'html':
        return 'html';
      case 'json':
        return 'json';
      case 'md':
        return 'markdown';
      case 'py':
        return 'python';
      case 'yml':
      case 'yaml':
        return 'yaml';
      default:
        return 'plaintext';
    }
  };

  const renderTree = (nodes: TreeNode[]) => {
    return (
      <ul className="space-y-0.5 text-xs font-mono">
        {nodes.map(node => {
          const isFolder = node.type === 'folder';
          const isExpanded = expandedFolders.has(node.path);
          const isSelected = selectedFile === node.path;

          return (
            <li key={node.path}>
              {isFolder ? (
                <div>
                  <button
                    onClick={() => toggleFolder(node.path)}
                    className="w-full flex items-center gap-1.5 px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-slate-800 text-gray-800 dark:text-slate-300 transition-colors text-left"
                  >
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />}
                    <Folder className="w-3.5 h-3.5 text-red-500 dark:text-indigo-400" />
                    <span className="truncate">{node.name}</span>
                  </button>
                  {isExpanded && node.children && <div className="pl-4 border-l border-red-500/20 dark:border-slate-800/80 ml-2">{renderTree(node.children)}</div>}
                </div>
              ) : (
                <button
                  onClick={() => handleSelectFile(node.path)}
                  className={`w-full flex items-center gap-1.5 px-2 py-1 rounded transition-colors text-left ${
                    isSelected ? 'bg-red-500/20 text-red-600 dark:bg-indigo-600/30 dark:text-indigo-300 border border-red-500/40 dark:border-indigo-500/40 font-medium' : 'text-gray-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-slate-800/60 hover:text-gray-900 dark:hover:text-slate-200'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />
                  <span className="truncate">{node.name}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 overflow-hidden flex flex-col md:flex-row h-[550px]">
      {/* File Explorer Sidebar */}
      <div className="w-full md:w-64 bg-white/80 dark:bg-slate-950/90 border-r border-red-500/20 dark:border-slate-800 p-3 flex flex-col overflow-y-auto">
        <div className="flex items-center gap-2 pb-2 mb-2 border-b border-red-500/20 dark:border-slate-800 text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">
          <Code2 className="w-4 h-4 text-red-500 dark:text-indigo-400" />
          <span>Files</span>
        </div>

        {loadingTree ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-gray-500 dark:text-slate-500 text-xs gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-red-500 dark:text-indigo-400" />
            <span>Fetching repo tree...</span>
          </div>
        ) : error ? (
          <div className="p-3 text-xs text-rose-500 dark:text-rose-400 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">{renderTree(treeNodes)}</div>
        )}
      </div>

      {/* Monaco Code Editor Area */}
      <div className="flex-1 flex flex-col bg-[#1e1e1e] overflow-hidden">
        {selectedFile && (
          <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span className="text-slate-200 font-medium">{selectedFile}</span>
            <span className="text-slate-500 uppercase">{getLanguageFromPath(selectedFile)}</span>
          </div>
        )}

        <div className="flex-1 relative">
          {loadingFile && (
            <div className="absolute inset-0 z-10 bg-[#1e1e1e]/80 flex items-center justify-center text-slate-400 text-sm gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
              <span>Loading file contents...</span>
            </div>
          )}

          {selectedFile ? (
            <Editor
              height="100%"
              language={getLanguageFromPath(selectedFile)}
              value={fileContent}
              theme="vs-dark"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 13,
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                wordWrap: 'on',
                automaticLayout: true,
              }}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm h-full">
              <FileCode className="w-8 h-8 mb-2 text-slate-600" />
              <span>Select a file from the explorer to view source code</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
