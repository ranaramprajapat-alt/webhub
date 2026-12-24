import { exec } from 'child_process';
import util from 'util';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { ProjectAnalysis } from './Analyzer';
import { prisma } from '../../utils/prisma';
import { CacheManager } from './CacheManager';
import { waitForServerReady } from './waitForServer';

const execAsync = util.promisify(exec);
const execOptions = { maxBuffer: 1024 * 1024 * 50 }; // 50MB buffer to prevent addChunk error on large logs

export class DockerRuntime {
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
      let baseImage = 'node:20-alpine';
      if (analysis.packageManager === 'pip') {
        baseImage = 'python:3.11-slim';
      }

      // Clone repository (we do this on the host to avoid re-cloning in Docker, 
      // but if we are not allowed to clone on host, we can clone via a temp container)
      // The prompt said "Download repository", doing it securely via an isolated temp container.
      console.log(`[Preview ${sessionId}] Cloning repository...`);
      await execAsync(`docker run --rm -v "${workspacePath}":/app -w /app alpine/git clone --depth 1 -b ${branch} https://github.com/${githubOwner}/${githubRepoName}.git .`, execOptions);

      const session = await prisma.previewSession.findUnique({ where: { id: sessionId } });
      if (!session) throw new Error('Session not found');

      let currentDepsInstalled = false;

      // 1. Dependency Cache Check & Install
      if (!analysis.isStatic && session.dependencyCacheKey) {
        const depKey = session.dependencyCacheKey;
        const depHit = await CacheManager.checkDependencyCache(depKey);
        
        await prisma.previewSession.update({
          where: { id: sessionId },
          data: { dependencyCacheHit: depHit, status: 'INSTALLING' }
        });

        if (depHit) {
          console.log(`[Preview ${sessionId}] ✓ Dependencies restored from cache`);
          const depCachePath = CacheManager.getDependencyCachePath(depKey);
          // Assuming node_modules is the cache target for node
          if (analysis.packageManager !== 'pip') {
             try {
               await fs.symlink(path.resolve(`${depCachePath}/node_modules`), path.resolve(`${workspacePath}/node_modules`), 'junction');
             } catch (e) {
               console.warn(`[Preview ${sessionId}] Junction failed, falling back to copy...`);
               await fs.cp(`${depCachePath}/node_modules`, `${workspacePath}/node_modules`, { recursive: true });
             }
          }
          currentDepsInstalled = true;
        } else {
          console.log(`[Preview ${sessionId}] Cache MISS. Installing Dependencies...`);
          // Use isolated container to install
          await execAsync(`docker run --rm -v "${workspacePath}":/app -w /app ${baseImage} /bin/sh -c "${analysis.installCommand}"`, execOptions);
          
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
          currentDepsInstalled = true;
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
          console.log(`[Preview ${sessionId}] Cache MISS. Building Project...`);
          // Build in isolated container
          await execAsync(`docker run --rm -v "${workspacePath}":/app -w /app ${baseImage} /bin/sh -c "${analysis.buildCommand}"`, execOptions);
          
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

      // 3. Final execution container
      // Generate a small Dockerfile for running
      const dockerfileContent = `
FROM ${baseImage}
WORKDIR /app
COPY . .
EXPOSE ${analysis.port}
CMD ${analysis.startCommand}
      `;
      await fs.writeFile(path.join(workspacePath, 'Dockerfile'), dockerfileContent);

      const imageName = `webhub-preview-${sessionId.toLowerCase()}`;
      await execAsync(`docker build -t ${imageName} .`, { cwd: workspacePath, ...execOptions });

      const hostPort = await this.getFreePort();
      const containerName = `preview-${sessionId}`;
      
      try { await execAsync(`docker rm -f ${containerName}`); } catch (e) {}

      // Run detached, read-only root filesystem (optional), limited resources
      await execAsync(`docker run -d --rm --name ${containerName} -p ${hostPort}:${analysis.port} --memory="512m" --cpus="0.5" ${imageName}`);

      // Wait until the server inside the container is actually accepting HTTP connections
      console.log(`[Preview ${sessionId}] Waiting for container to accept connections on port ${hostPort}...`);
      await waitForServerReady(hostPort, { timeoutMs: 60_000, intervalMs: 500 });
      console.log(`[Preview ${sessionId}] Container is ready on port ${hostPort}`);

      return hostPort;
    } catch (err: any) {
      console.error(`[Preview ${sessionId}] Docker execution failed:`, err);
      throw new Error(err.message || 'Docker execution failed');
    } finally {
      // Clean up the temporary workspace
      try {
        await fs.rm(workspacePath, { recursive: true, force: true });
      } catch (e) {
        console.error('Failed to cleanup workspace:', e);
      }
    }
  }

  static async stopContainer(sessionId: string) {
    const containerName = `preview-${sessionId}`;
    try {
      await execAsync(`docker rm -f ${containerName}`);
      const imageName = `webhub-preview-${sessionId.toLowerCase()}`;
      await execAsync(`docker rmi -f ${imageName}`);
    } catch (err) {
      console.warn(`Failed to stop/remove container for ${sessionId}:`, err);
    }
  }

  private static async getFreePort(): Promise<number> {
    return Math.floor(Math.random() * (40000 - 10000) + 10000);
  }
}

