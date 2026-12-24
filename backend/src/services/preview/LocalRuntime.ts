import { exec, spawn, ChildProcess } from 'child_process';
import util from 'util';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { ProjectAnalysis } from './Analyzer';
import { prisma } from '../../utils/prisma';
import { CacheManager } from './CacheManager';
import { waitForServerReady } from './waitForServer';

const execAsync = util.promisify(exec);
const execOptions = { maxBuffer: 1024 * 1024 * 50 }; // 50MB buffer

// Track active processes to kill them later
export const activeProcesses: Record<string, ChildProcess> = {};

export class LocalRuntime {
  static async executePreview(
    sessionId: string,
    githubOwner: string,
    githubRepoName: string,
    branch: string,
    analysis: ProjectAnalysis
  ): Promise<number> {
    const workspaceId = crypto.randomBytes(8).toString('hex');
    const workspacePath = path.join(process.cwd(), '.tmp', 'previews', workspaceId);

    await fs.mkdir(workspacePath, { recursive: true });

    try {
      console.log(`[Preview ${sessionId}] Cloning repository locally...`);
      await execAsync(`git clone --depth 1 -b ${branch} https://github.com/${githubOwner}/${githubRepoName}.git .`, { cwd: workspacePath, ...execOptions });

      const session = await prisma.previewSession.findUnique({ where: { id: sessionId } });
      if (!session) throw new Error('Session not found');

      // 1. Dependency Cache Check & Install
      if (!analysis.isStatic && session.dependencyCacheKey && analysis.installCommand) {
        const depKey = session.dependencyCacheKey;
        const depHit = await CacheManager.checkDependencyCache(depKey);
        
        await prisma.previewSession.update({
          where: { id: sessionId },
          data: { dependencyCacheHit: depHit, status: 'INSTALLING' }
        });

        if (depHit) {
          console.log(`[Preview ${sessionId}] ✓ Dependencies restored from cache`);
          const depCachePath = CacheManager.getDependencyCachePath(depKey);
          if (analysis.packageManager !== 'pip') {
             try {
               await fs.symlink(path.resolve(`${depCachePath}/node_modules`), path.resolve(`${workspacePath}/node_modules`), 'junction');
             } catch (e) {
               console.warn(`[Preview ${sessionId}] Junction failed, falling back to copy...`);
               await fs.cp(`${depCachePath}/node_modules`, `${workspacePath}/node_modules`, { recursive: true });
             }
          }
        } else {
          console.log(`[Preview ${sessionId}] Cache MISS. Installing Dependencies locally...`);
          await execAsync(analysis.installCommand, { cwd: workspacePath, ...execOptions });
          
          // Save cache
          const locked = await CacheManager.acquireLock(depKey);
          if (locked) {
            try {
              console.log(`[Preview ${sessionId}] Saving Dependency Cache...`);
              const depCachePath = CacheManager.getDependencyCachePath(depKey);
              await fs.mkdir(depCachePath, { recursive: true });
              if (analysis.packageManager !== 'pip') {
                 try {
                   await fs.rename(`${workspacePath}/node_modules`, `${depCachePath}/node_modules`);
                   await fs.symlink(path.resolve(`${depCachePath}/node_modules`), path.resolve(`${workspacePath}/node_modules`), 'junction');
                 } catch (e) {
                   console.warn(`[Preview ${sessionId}] Fast move failed, falling back to copy...`);
                   await fs.cp(`${workspacePath}/node_modules`, `${depCachePath}/node_modules`, { recursive: true });
                 }
              }
            } finally {
              await CacheManager.releaseLock(depKey);
            }
          }
        }
      }

      // 2. Build Cache Check & Build
      if (analysis.buildCommand && session.buildCacheKey) {
        const buildKey = session.buildCacheKey;
        const buildHit = await CacheManager.checkBuildCache(buildKey);
        
        await prisma.previewSession.update({
          where: { id: sessionId },
          data: { buildCacheHit: buildHit, status: 'BUILDING' }
        });

        if (buildHit) {
          console.log(`[Preview ${sessionId}] ✓ Existing build restored`);
          const buildCachePath = CacheManager.getBuildCachePath(buildKey);
          
          let distDir = 'dist';
          if (analysis.framework === 'nextjs') distDir = '.next';
          else if (analysis.framework === 'create-react-app') distDir = 'build';

          await fs.cp(`${buildCachePath}/${distDir}`, `${workspacePath}/${distDir}`, { recursive: true });
        } else {
          console.log(`[Preview ${sessionId}] Cache MISS. Building Project locally...`);
          await execAsync(analysis.buildCommand, { cwd: workspacePath, ...execOptions });
          
          // Save cache
          const locked = await CacheManager.acquireLock(buildKey);
          if (locked) {
            try {
              console.log(`[Preview ${sessionId}] Saving Build Cache...`);
              const buildCachePath = CacheManager.getBuildCachePath(buildKey);
              await fs.mkdir(buildCachePath, { recursive: true });
              
              let distDir = 'dist';
              if (analysis.framework === 'nextjs') distDir = '.next';
              else if (analysis.framework === 'create-react-app') distDir = 'build';
              
              await fs.cp(`${workspacePath}/${distDir}`, `${buildCachePath}/${distDir}`, { recursive: true });
            } catch(e) {
               console.warn(`[Preview ${sessionId}] Failed to save build cache, dist dir might not exist.`, e);
            } finally {
              await CacheManager.releaseLock(buildKey);
            }
          }
        }
      }

      // 3. Find free port
      const hostPort = await this.getFreePort();

      // 4. Start project
      console.log(`[Preview ${sessionId}] Starting local process on port ${hostPort}...`);
      
      const env = { ...process.env, PORT: hostPort.toString() };
      
      let finalCommand = analysis.startCommand;
      
      if (analysis.framework === 'vite') {
        finalCommand = `${analysis.startCommand} -- --port ${hostPort} --base=./`;
      } else if (analysis.framework === 'nextjs') {
        finalCommand = `${analysis.startCommand} -- -p ${hostPort}`;
      } else if (analysis.framework === 'django') {
        finalCommand = `python manage.py runserver 0.0.0.0:${hostPort}`;
      } else if (analysis.framework === 'fastapi') {
        finalCommand = `uvicorn main:app --host 0.0.0.0 --port ${hostPort}`;
      } else if (analysis.framework === 'vanilla' || analysis.framework === 'static') {
        finalCommand = `npx serve . -l ${hostPort}`;
      }
      
      if (analysis.packageManager === 'yarn') {
        finalCommand = finalCommand.replace(' -- ', ' ');
      }

      console.log(`[Preview ${sessionId}] Executing: ${finalCommand}`);
      
      const child = spawn(finalCommand, {
        cwd: workspacePath,
        env,
        shell: true
      });

      child.stdout.on('data', (data) => console.log(`[Preview ${sessionId}] ${data.toString()}`));
      child.stderr.on('data', (data) => console.error(`[Preview ${sessionId}] ${data.toString()}`));

      child.on('error', (err) => {
        console.error(`[Preview ${sessionId}] Process error:`, err);
      });

      let processExited = false;
      let exitCode: number | null = null;

      child.on('exit', (code) => {
        console.log(`[Preview ${sessionId}] Process exited with code ${code}`);
        processExited = true;
        exitCode = code;
        delete activeProcesses[sessionId];
        
        // Clean up the temporary workspace after exit
        try {
          fs.rm(workspacePath, { recursive: true, force: true });
        } catch (e) {
          console.error('Failed to cleanup workspace:', e);
        }
      });

      activeProcesses[sessionId] = child;

      // Wait until the server is actually accepting HTTP connections
      console.log(`[Preview ${sessionId}] Waiting for server to accept connections on port ${hostPort}...`);
      await waitForServerReady(hostPort, {
        timeoutMs: 60_000,
        intervalMs: 500,
        isAlive: () => !processExited,
        onExitMessage: () => `Preview server exited early with code ${exitCode} before listening on port ${hostPort}`,
      });
      console.log(`[Preview ${sessionId}] Server is ready on port ${hostPort}`);

      return hostPort;
    } catch (err: any) {
      console.error(`[Preview ${sessionId}] Local execution failed:`, err);
      await this.stopContainer(sessionId);
      try { await fs.rm(workspacePath, { recursive: true, force: true }); } catch (e) {}
      throw new Error(err.message || 'Local execution failed');
    }
  }

  static async stopContainer(sessionId: string) {
    const child = activeProcesses[sessionId];
    if (child) {
      if (process.platform === 'win32') {
         exec(`taskkill /pid ${child.pid} /T /F`, (err) => {
           if (err) console.error(`Failed to kill process tree for ${sessionId}`, err);
         });
      } else {
         child.kill('SIGTERM');
      }
      delete activeProcesses[sessionId];
    }
  }

  private static async getFreePort(): Promise<number> {
    return Math.floor(Math.random() * (40000 - 10000) + 10000);
  }
}
