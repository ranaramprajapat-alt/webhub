const express = require('express');
const { createProxyMiddleware, responseInterceptor } = require('http-proxy-middleware');
const app = express();

const targetApp = express();
targetApp.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send('<html><head><title>Test</title></head><body><script src="/absolute.js"></script></body></html>');
});
targetApp.get('/absolute.js', (req, res) => res.send('alert(1)'));
targetApp.listen(3015);

const previewRouter = express.Router();
previewRouter.use('/proxy/:sessionId', (req, res, next) => {
  const proxy = createProxyMiddleware({
    target: 'http://127.0.0.1:3015',
    changeOrigin: true,
    pathRewrite: {
      [`^/api/preview/proxy/${req.params.sessionId}`]: '',
    },
    selfHandleResponse: true,
    on: {
      proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
        if (proxyRes.headers['content-type'] && proxyRes.headers['content-type'].includes('text/html')) {
          let body = responseBuffer.toString('utf8');
          const baseTag = `<base href="/api/preview/proxy/${req.params.sessionId}/">`;
          if (body.includes('<head>')) {
            body = body.replace(/<head>/i, `<head>${baseTag}`);
          } else {
            body = baseTag + body;
          }
          return body;
        }
        return responseBuffer;
      })
    }
  });
  return proxy(req, res, next);
});

app.use('/api/preview', previewRouter);
app.listen(3016, () => console.log('Proxy on 3016'));
