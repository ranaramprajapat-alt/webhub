import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

export class CacheManager {
  private static get cacheDir() {
    return process.env.PREVIEW_CACHE_DIR || path.join(process.cwd(), '.tmp', 'preview-cache');
  }

  private static get depCacheDir() {
    return path.join(this.cacheDir, 'dependencies');
  }

  private static get buildCacheDir() {
    return path.join(this.cacheDir, 'builds');
  }

  private static get lockDir() {
    return path.join(this.cacheDir, 'locks');
  }

  static async initialize() {
    await fs.mkdir(this.depCacheDir, { recursive: true });
    await fs.mkdir(this.buildCacheDir, { recursive: true });
    await fs.mkdir(this.lockDir, { recursive: true });
  }

  static generateDependencyKey(
    packageManager: string,
    lockfileContents: string,
    runtimeVersion: string = 'node-20',
    pmVersion: string = 'default',
    imageVersion: string = 'v1'
  ): string {
    const hash = crypto.createHash('sha256');
    hash.update(packageManager);
    hash.update(lockfileContents);
    hash.update(runtimeVersion);
    hash.update(pmVersion);
    hash.update(imageVersion);
    return hash.digest('hex');
  }

  static generateBuildKey(
    repositoryFullName: string,
    commitSha: string,
    dependencyKey: string,
    framework: string,
    buildCommand: string | null,
    runtimeVersion: string = 'node-20'
  ): string {
    const hash = crypto.createHash('sha256');
    hash.update(repositoryFullName);
    hash.update(commitSha);
    hash.update(dependencyKey);
    hash.update(framework);
    hash.update(buildCommand || 'none');
    hash.update(runtimeVersion);
    return hash.digest('hex');
  }

  static async checkDependencyCache(key: string): Promise<boolean> {
    try {
      const stats = await fs.stat(path.join(this.depCacheDir, key));
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  static async checkBuildCache(key: string): Promise<boolean> {
    try {
      const stats = await fs.stat(path.join(this.buildCacheDir, key));
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  static getDependencyCachePath(key: string): string {
    return path.join(this.depCacheDir, key);
  }

  static getBuildCachePath(key: string): string {
    return path.join(this.buildCacheDir, key);
  }

  // File-based locking
  static async acquireLock(key: string, timeoutMs: number = 60000): Promise<boolean> {
    await fs.mkdir(this.lockDir, { recursive: true });
    
    const lockPath = path.join(this.lockDir, `${key}.lock`);
    const start = Date.now();
    
    while (Date.now() - start < timeoutMs) {
      try {
        await fs.mkdir(lockPath); // Atomic operation
        return true;
      } catch (err: any) {
        if (err.code === 'EEXIST') {
          // Check if lock is stale (older than timeout)
          try {
            const stats = await fs.stat(lockPath);
            if (Date.now() - stats.mtimeMs > timeoutMs) {
              await this.releaseLock(key);
              continue; // Try again
            }
          } catch (e) {}
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          throw err;
        }
      }
    }
    return false;
  }

  static async releaseLock(key: string): Promise<void> {
    const lockPath = path.join(this.lockDir, `${key}.lock`);
    try {
      await fs.rmdir(lockPath);
    } catch (err: any) {
      if (err.code !== 'ENOENT') {
        console.error(`Failed to release lock ${lockPath}:`, err);
      }
    }
  }

  // LRU cleanup to prevent infinite growth
  static async cleanup(maxSizeBytes: number = 20 * 1024 * 1024 * 1024 /* 20GB */) {
    // Basic implementation
    console.log('CacheManager cleanup not fully implemented yet.');
  }
}
