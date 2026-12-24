import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { PreviewAgent, activePreviews } from '../services/preview/PreviewAgent';
import { createProxyMiddleware, responseInterceptor } from 'http-proxy-middleware';

export const previewRouter = Router();

previewRouter.post('/:projectId/start', async (req, res) => {
  const { projectId } = req.params;
  
  try {
    const { forceRebuild, clearCache } = req.body || {};

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    
    // A preview process and its proxy mapping only exist in memory. After a
    // backend restart, persisted RUNNING sessions are stale and must not be
    // returned to the client as usable previews.
    const existing = await prisma.previewSession.findFirst({
      where: {
        projectId,
        status: { in: ['QUEUED', 'ANALYZING', 'INSTALLING', 'BUILDING', 'RUNNING'] }
      }
    });

    if (!forceRebuild && !clearCache && existing && (existing.status !== 'RUNNING' || activePreviews[existing.id])) {
      return res.json({ session: existing });
    }

    if (existing?.status === 'RUNNING' && (forceRebuild || clearCache || !activePreviews[existing.id])) {
      await prisma.previewSession.update({
        where: { id: existing.id },
        data: {
          status: 'STOPPED',
          errorMessage: 'Preview process ended.'
        }
      });
      if (activePreviews[existing.id]) {
         await PreviewAgent.stopPreview(existing.id);
      }
    }

    const session = await PreviewAgent.startPreviewPipeline(
      projectId, 
      project.githubOwner, 
      project.githubRepoName, 
      project.defaultBranch,
      { forceRebuild, clearCache }
    );
    
    return res.json({ session });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
});

// 2. Get Session Status
previewRouter.get('/session/:sessionId', async (req, res) => {
  const { sessionId } = req.params;
  try {
    const session = await prisma.previewSession.findUnique({ where: { id: sessionId } });
    if (!session) return res.status(404).json({ message: 'Session not found' });
    return res.json({ session });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
});

// 3. Stop Preview
previewRouter.delete('/session/:sessionId', async (req, res) => {
  const { sessionId } = req.params;
  try {
    await PreviewAgent.stopPreview(sessionId);
    return res.json({ message: 'Preview stopped' });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
});

// 4. Proxy Middleware
// This dynamically routes traffic based on the sessionId in the URL
previewRouter.use('/proxy/:sessionId', (req, res, next) => {
  const { sessionId } = req.params;
  const hostPort = activePreviews[sessionId];

  if (!hostPort) {
    return res.status(502).send('Preview is not running or has expired.');
  }

  // Create proxy dynamically for this request
  const proxy = createProxyMiddleware({
    target: `http://127.0.0.1:${hostPort}`,
    changeOrigin: true,
    ws: true, // proxy websockets for hot-reloading
    pathRewrite: {
      [`^/api/preview/proxy/${sessionId}`]: '', // strip the proxy prefix when forwarding
    },
    selfHandleResponse: true,
    on: {
      proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
        if (proxyRes.headers['content-type'] && proxyRes.headers['content-type'].includes('text/html')) {
          let body = responseBuffer.toString('utf8');
          const basePath = `/api/preview/proxy/${sessionId}/`;
          
          // Inject base tag for relative assets
          const baseTag = `<base href="${basePath}">`;
          if (body.match(/<head>/i)) {
            body = body.replace(/<head>/i, `<head>${baseTag}`);
          } else {
            body = baseTag + body;
          }
          
          // Rewrite absolute paths (href="/..." or src="/...") to point to proxy
          body = body.replace(/href="\/(?!\/)/g, `href="${basePath}`);
          body = body.replace(/src="\/(?!\/)/g, `src="${basePath}`);
          
          return body;
        }
        return responseBuffer;
      })
    }
  });

  return proxy(req, res, next);
});

export default previewRouter;
