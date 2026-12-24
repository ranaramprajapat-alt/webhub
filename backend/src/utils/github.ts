import { Octokit } from '@octokit/rest';
import { config } from '../config';

// In-memory cache to prevent hitting GitHub API rate limits repeatedly
const cache = new Map<string, { data: any; expiresAt: number }>();

function getCached<T>(key: string): T | null {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    cache.delete(key);
    return null;
  }
  return item.data as T;
}

function setCached(key: string, data: any, ttlSeconds: number = 300) {
  cache.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function getOctokit(token?: string): Octokit {
  const authToken = token || config.github.pat || undefined;
  return new Octokit({ auth: authToken });
}

export async function exchangeOAuthCode(code: string): Promise<{ access_token: string; scope: string }> {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      client_id: config.github.clientId,
      client_secret: config.github.clientSecret,
      code,
    }),
  });

  const data: any = await response.json();
  if (data.error) {
    throw new Error(`GitHub OAuth Error: ${data.error_description || data.error}`);
  }
  return { access_token: data.access_token, scope: data.scope };
}

export async function getAuthenticatedGithubUser(accessToken: string) {
  const octokit = getOctokit(accessToken);
  const { data } = await octokit.users.getAuthenticated();
  return data;
}

export async function getUserRepositories(accessToken?: string, search?: string) {
  const octokit = getOctokit(accessToken);
  const cacheKey = `user_repos_${accessToken ? accessToken.slice(-6) : 'anon'}_${search || ''}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  let repos: any[] = [];
  if (accessToken) {
    const { data } = await octokit.repos.listForAuthenticatedUser({
      sort: 'updated',
      per_page: 100,
    });
    repos = data;
  } else {
    // Fallback: list popular public web repos if unauthenticated
    const { data } = await octokit.search.repos({
      q: search ? `${search} topic:web` : 'stars:>500 topic:web',
      sort: 'stars',
      order: 'desc',
      per_page: 30,
    });
    repos = data.items;
  }

  if (search && accessToken) {
    const query = search.toLowerCase();
    repos = repos.filter(
      r => r.name.toLowerCase().includes(query) || (r.description && r.description.toLowerCase().includes(query))
    );
  }

  setCached(cacheKey, repos, 120);
  return repos;
}

export async function getRepoDetails(owner: string, repo: string, accessToken?: string) {
  const cacheKey = `repo_details_${owner}_${repo}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const octokit = getOctokit(accessToken);
  const { data: repoData } = await octokit.repos.get({ owner, repo });

  // Get languages
  let languages: string[] = [];
  try {
    const { data: langData } = await octokit.repos.listLanguages({ owner, repo });
    languages = Object.keys(langData);
  } catch (err) {
    languages = [repoData.language].filter(Boolean) as string[];
  }

  // Detect package.json dependencies for technology auto-detection
  const detectedTech = new Set<string>();
  if (repoData.language) detectedTech.add(repoData.language);
  (repoData.topics || []).forEach((topic: string) => detectedTech.add(topic));

  try {
    const { data: pkgContent }: any = await octokit.repos.getContent({
      owner,
      repo,
      path: 'package.json',
    });
    if (pkgContent && pkgContent.content) {
      const decoded = Buffer.from(pkgContent.content, 'base64').toString('utf8');
      const pkgJson = JSON.parse(decoded);
      const allDeps = {
        ...pkgJson.dependencies,
        ...pkgJson.devDependencies,
      };
      
      const techMap: Record<string, string> = {
        react: 'React',
        'react-dom': 'React',
        vue: 'Vue.js',
        svelte: 'Svelte',
        next: 'Next.js',
        nuxt: 'Nuxt',
        express: 'Express.js',
        tailwindcss: 'Tailwind CSS',
        typescript: 'TypeScript',
        vite: 'Vite',
        three: 'Three.js',
        graphql: 'GraphQL',
        redux: 'Redux',
        prisma: 'Prisma',
        '@angular/core': 'Angular',
      };

      Object.keys(allDeps).forEach(dep => {
        if (techMap[dep]) detectedTech.add(techMap[dep]);
      });
    }
  } catch (err) {
    // package.json might not exist or error, silent fallback
  }

  const result = {
    id: repoData.id.toString(),
    owner: repoData.owner.login,
    name: repoData.name,
    fullName: repoData.full_name,
    description: repoData.description || '',
    htmlUrl: repoData.html_url,
    homepage: repoData.homepage || '',
    defaultBranch: repoData.default_branch || 'main',
    stars: repoData.stargazers_count,
    forks: repoData.forks_count,
    language: repoData.language,
    topics: repoData.topics || [],
    languages,
    detectedTechnologies: Array.from(detectedTech),
    updatedAt: repoData.updated_at,
  };

  setCached(cacheKey, result, 300);
  return result;
}

export async function getRepoReadme(owner: string, repo: string, accessToken?: string): Promise<string> {
  const cacheKey = `repo_readme_${owner}_${repo}`;
  const cached = getCached<string>(cacheKey);
  if (cached) return cached;

  const octokit = getOctokit(accessToken);
  try {
    const { data }: any = await octokit.repos.getReadme({ owner, repo });
    const content = Buffer.from(data.content, 'base64').toString('utf8');
    setCached(cacheKey, content, 600);
    return content;
  } catch (err) {
    return '# ' + repo + '\n\nNo README found for this repository.';
  }
}

export async function getRepoFileTree(owner: string, repo: string, branch: string = 'main', accessToken?: string) {
  const cacheKey = `repo_tree_${owner}_${repo}_${branch}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  const octokit = getOctokit(accessToken);
  try {
    const { data } = await octokit.git.getTree({
      owner,
      repo,
      tree_sha: branch,
      recursive: 'true',
    });
    setCached(cacheKey, data.tree, 300);
    return data.tree;
  } catch (err) {
    // Fallback: list root directory
    const { data }: any = await octokit.repos.getContent({ owner, repo, path: '' });
    const tree = (Array.isArray(data) ? data : [data]).map((item: any) => ({
      path: item.path,
      mode: item.type === 'dir' ? '040000' : '100644',
      type: item.type === 'dir' ? 'tree' : 'blob',
      sha: item.sha,
      size: item.size,
    }));
    setCached(cacheKey, tree, 300);
    return tree;
  }
}

export async function getRepoFileContent(owner: string, repo: string, filePath: string, accessToken?: string) {
  const cacheKey = `repo_file_${owner}_${repo}_${filePath}`;
  const cached = getCached<string>(cacheKey);
  if (cached) return cached;

  const octokit = getOctokit(accessToken);
  const { data }: any = await octokit.repos.getContent({ owner, repo, path: filePath });
  if (data.content) {
    const decoded = Buffer.from(data.content, 'base64').toString('utf8');
    setCached(cacheKey, decoded, 300);
    return decoded;
  }
  return '';
}
