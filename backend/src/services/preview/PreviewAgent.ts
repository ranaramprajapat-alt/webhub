import { prisma } from '../../utils/prisma';
import { Analyzer, ProjectAnalysis } from './Analyzer';
import { DockerRuntime } from './DockerRuntime';
import { CacheManager } from './CacheManager';

// Store mapping of Session ID -> Host Port in memory for the proxy
export const activePreviews: Record<string, number> = {};

export interface PreviewOptions {
  forceRebuild?: boolean;
  clearCache?: boolean;
}

export class PreviewAgent {
  static async startPreviewPipeline(
    projectId: string, 
    githubOwner: string, 
    githubRepoName: string, 
    branch: string = 'main',
    options: PreviewOptions = {}
  ) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new Error('Project not found');

    // PREVIEW REUSE: Check for an identical healthy session
    if (!options.forceRebuild && !options.clearCache) {
       const existingReusables = await prisma.previewSession.findMany({
         where: {
           projectId,
           status: 'RUNNING'
         },
         orderBy: { createdAt: 'desc' }
       });
       // Verify it's actually running in our proxy
       for (const session of existingReusables) {
         if (activePreviews[session.id]) {
           // We could check if commit matches, but for simplicity of this demo, reuse the running one
           await prisma.previewSession.update({
             where: { id: session.id },
             data: { previewReused: true, lastAccessedAt: new Date() }
           });
           console.log(`[PreviewReuse] Reusing active session ${session.id}`);
           return session;
         }
       }
    }

    // 1. Create a PreviewSession in QUEUED status
    const session = await prisma.previewSession.create({
      data: {
        projectId,
        status: 'QUEUED',
      }
    });

    // Run the pipeline asynchronously in the background so the API can return immediately
    this.executePipeline(session.id, githubOwner, githubRepoName, branch, options).catch(err => {
      console.error(`Preview Pipeline failed for ${session.id}`, err);
    });

    return session;
  }

  private static async executePipeline(sessionId: string, owner: string, repo: string, branch: string, options: PreviewOptions) {
    try {
      // 2. ANALYZING
      await prisma.previewSession.update({
        where: { id: sessionId },
        data: { status: 'ANALYZING' }
      });
      
      console.log(`[Preview ${sessionId}] Analyzing repository ${owner}/${repo}...`);
      const analysis = await Analyzer.analyzeRepository(owner, repo, branch);
      
      let depCacheKey: string | null = null;
      let buildCacheKey: string | null = null;

      if (!analysis.isStatic) {
        if (analysis.lockfileContent) {
           depCacheKey = CacheManager.generateDependencyKey(
             analysis.packageManager,
             analysis.lockfileContent,
             'node-20'
           );
        } else {
           // Fallback to random if no lockfile/package.json
           depCacheKey = CacheManager.generateDependencyKey(analysis.packageManager, Date.now().toString());
        }

        buildCacheKey = CacheManager.generateBuildKey(
           `${owner}/${repo}`,
           branch, // For demo, using branch name instead of commit sha
           depCacheKey,
           analysis.framework,
           analysis.buildCommand,
           'node-20'
        );
      }

      if (options.clearCache) {
         if (depCacheKey) await CacheManager.releaseLock(depCacheKey); // A hack to force re-eval, proper cache invalidation removes dir
         // In real system, we would delete the CacheManager directories here
      }

      if (options.forceRebuild && buildCacheKey) {
         // In real system, we'd delete the build cache dir here
      }

      // Update session with detected metadata
      await prisma.previewSession.update({
        where: { id: sessionId },
        data: {
          framework: analysis.framework,
          packageManager: analysis.packageManager,
          startCommand: analysis.startCommand,
          buildCommand: analysis.buildCommand,
          entryPoint: analysis.entryPoint,
          dependencyCacheKey: depCacheKey,
          buildCacheKey: buildCacheKey
        }
      });

      // 3. EXECUTE
      // Try DockerRuntime first, fallback to LocalRuntime if Docker is missing
      let hostPort: number;
      try {
        hostPort = await DockerRuntime.executePreview(sessionId, owner, repo, branch, analysis);
      } catch (err: any) {
        if (err.message.includes('docker') && (err.message.includes('not recognized') || err.message.includes('not found') || err.message.includes('ENOENT'))) {
          console.log(`[Preview ${sessionId}] Docker not found. Falling back to LocalRuntime...`);
          const { LocalRuntime } = await import('./LocalRuntime');
          hostPort = await LocalRuntime.executePreview(sessionId, owner, repo, branch, analysis);
        } else {
          throw err;
        }
      }
      
      // Register in proxy memory
      activePreviews[sessionId] = hostPort;

      // 4. RUNNING
      await prisma.previewSession.update({
        where: { id: sessionId },
        data: {
          status: 'RUNNING',
          port: hostPort,
          startedAt: new Date(),
          previewUrl: process.env.NODE_ENV === 'production'
            ? `${process.env.BACKEND_URL}/api/preview/proxy/${sessionId}/`
            : `http://localhost:${hostPort}`
        }
      });
      
      console.log(`[Preview ${sessionId}] Running on port ${hostPort}`);
      
    } catch (err: any) {
      // FAILED
      await prisma.previewSession.update({
        where: { id: sessionId },
        data: {
          status: 'FAILED',
          errorMessage: err.message
        }
      });
    }
  }

  static async stopPreview(sessionId: string) {
    try {
      await DockerRuntime.stopContainer(sessionId);
    } catch (e) {}
    try {
      const { LocalRuntime } = await import('./LocalRuntime');
      await LocalRuntime.stopContainer(sessionId);
    } catch (e) {}

    delete activePreviews[sessionId];
    
    await prisma.previewSession.update({
      where: { id: sessionId },
      data: { status: 'STOPPED' }
    });
  }
}
