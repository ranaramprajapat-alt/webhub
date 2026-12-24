import http from 'http';

export interface WaitForServerOptions {
  timeoutMs?: number;
  intervalMs?: number;
  isAlive?: () => boolean;
  onExitMessage?: () => string;
}

function probeHttp(host: string, port: number, requestTimeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(
      {
        host,
        port,
        path: '/',
        timeout: requestTimeoutMs,
      },
      (res) => {
        res.resume();
        resolve(true);
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });

    req.on('error', () => {
      resolve(false);
    });
  });
}

/**
 * Waits until an HTTP server is accepting connections on the given port
 * (checks both IPv4 loopback and IPv6 loopback) before returning.
 */
export async function waitForServerReady(
  port: number,
  options: WaitForServerOptions = {}
): Promise<void> {
  const {
    timeoutMs = 60_000,
    intervalMs = 500,
    isAlive,
    onExitMessage,
  } = options;

  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (isAlive && !isAlive()) {
      throw new Error(onExitMessage ? onExitMessage() : `Preview server process exited before listening on port ${port}`);
    }

    const ipv4Ready = await probeHttp('127.0.0.1', port, 1500);
    if (ipv4Ready) return;

    const ipv6Ready = await probeHttp('::1', port, 1500);
    if (ipv6Ready) return;

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error(`Preview server did not become ready on port ${port} within ${Math.round(timeoutMs / 1000)}s`);
}
