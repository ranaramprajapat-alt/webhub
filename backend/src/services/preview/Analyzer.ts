import { getRepoFileTree, getRepoFileContent } from '../../utils/github';

export interface ProjectAnalysis {
  framework: string;
  packageManager: string;
  startCommand: string;
  buildCommand: string | null;
  installCommand: string | null;
  port: number;
  entryPoint: string;
  isStatic: boolean;
  lockfileContent: string | null;
}

export class Analyzer {
  static async analyzeRepository(owner: string, repo: string, branch: string, accessToken?: string): Promise<ProjectAnalysis> {
    const tree = await getRepoFileTree(owner, repo, branch, accessToken);
    const files = tree.map((f: any) => f.path);

    let framework = 'vanilla';
    let packageManager = 'npm';
    let installCommand: string | null = 'npm ci';
    let startCommand = 'npm start';
    let buildCommand: string | null = null;
    let port = 3000;
    let entryPoint = 'index.html';
    let isStatic = false;
    let lockfileContent: string | null = null;
    let lockfileName: string | null = null;

    // 1. Detect Package Manager and Lockfile
    if (files.includes('yarn.lock')) {
      packageManager = 'yarn';
      installCommand = 'yarn install --frozen-lockfile';
      startCommand = 'yarn start';
      lockfileName = 'yarn.lock';
    } else if (files.includes('pnpm-lock.yaml')) {
      packageManager = 'pnpm';
      installCommand = 'pnpm install --frozen-lockfile';
      startCommand = 'pnpm start';
      lockfileName = 'pnpm-lock.yaml';
    } else if (files.includes('bun.lockb') || files.includes('bun.lock')) {
      packageManager = 'bun';
      installCommand = 'bun install --frozen-lockfile';
      startCommand = 'bun start';
      lockfileName = files.includes('bun.lockb') ? 'bun.lockb' : 'bun.lock';
    } else if (files.includes('package-lock.json')) {
      packageManager = 'npm';
      installCommand = 'npm ci';
      startCommand = 'npm start';
      lockfileName = 'package-lock.json';
    } else if (files.includes('requirements.txt')) {
      packageManager = 'pip';
      installCommand = 'pip install -r requirements.txt';
      startCommand = 'python app.py'; // naive fallback
      lockfileName = 'requirements.txt';
    } else if (files.includes('package.json')) {
      // No lockfile, fallback to install
      packageManager = 'npm';
      installCommand = 'npm install';
      lockfileName = 'package.json'; // use package.json as fallback for cache key
    }

    // Read lockfile content for cache key generation
    if (lockfileName) {
      try {
        lockfileContent = await getRepoFileContent(owner, repo, lockfileName, accessToken);
      } catch (err) {
        console.warn(`Failed to read lockfile ${lockfileName}`, err);
      }
    }

    // 2. Read package.json if it exists to find scripts and dependencies
    if (files.includes('package.json')) {
      try {
        const pkgStr = await getRepoFileContent(owner, repo, 'package.json', accessToken);
        const pkg = JSON.parse(pkgStr);
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        const scripts = pkg.scripts || {};

        if (deps['next']) {
          framework = 'nextjs';
          port = 3000;
          startCommand = scripts.dev ? `${packageManager} run dev` : startCommand;
          buildCommand = scripts.build ? `${packageManager} run build` : null;
        } else if (deps['vite']) {
          framework = 'vite';
          port = 5173;
          startCommand = scripts.dev ? `${packageManager} run dev` : startCommand;
          buildCommand = scripts.build ? `${packageManager} run build` : null;
        } else if (deps['react-scripts']) {
          framework = 'create-react-app';
          port = 3000;
          startCommand = scripts.start ? `${packageManager} start` : startCommand;
          buildCommand = scripts.build ? `${packageManager} run build` : null;
        } else if (deps['express']) {
          framework = 'express';
          port = 5000;
          startCommand = scripts.start ? `${packageManager} start` : (scripts.dev ? `${packageManager} run dev` : 'node index.js');
        } else if (deps['vue']) {
          framework = 'vue';
          port = 5173;
          startCommand = scripts.dev ? `${packageManager} run dev` : startCommand;
          buildCommand = scripts.build ? `${packageManager} run build` : null;
        } else {
          framework = 'node';
          startCommand = scripts.start ? `${packageManager} start` : startCommand;
          buildCommand = scripts.build ? `${packageManager} run build` : null;
        }

        entryPoint = pkg.main || 'index.js';
        
        // Use package.json content if lockfile reading failed or didn't exist but package.json does
        if (!lockfileContent) {
           lockfileContent = pkgStr;
        }
      } catch (err) {
        console.warn('Failed to parse package.json during analysis:', err);
      }
    } else if (packageManager === 'pip') {
      if (files.includes('manage.py')) {
        framework = 'django';
        port = 8000;
        startCommand = 'python manage.py runserver 0.0.0.0:8000';
      } else if (files.includes('main.py')) {
        framework = 'fastapi';
        port = 8000;
        startCommand = 'uvicorn main:app --host 0.0.0.0 --port 8000';
      } else {
        framework = 'python';
        port = 5000;
      }
    } else {
      // 3. Static project detection
      if (files.includes('index.html')) {
        isStatic = true;
        framework = 'static';
        installCommand = null;
        buildCommand = null;
        startCommand = 'npx serve . -l 3000';
        port = 3000;
      }
    }
    
    if (framework === 'vanilla' && !files.includes('package.json') && packageManager !== 'pip') {
      installCommand = null;
      startCommand = 'npx serve . -l 3000';
      isStatic = true;
      framework = 'static';
    }

    return {
      framework,
      packageManager,
      installCommand,
      buildCommand,
      startCommand,
      port,
      entryPoint,
      isStatic,
      lockfileContent
    };
  }
}

