import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const privateRoot = resolve(process.cwd(), process.env.YOSTAR_PRIVATE_PATH || '../ba-story-yostar-private');
const privatePluginPath = resolve(privateRoot, 'server/plugin.mjs');
const privateClientPath = resolve(privateRoot, 'client/adapter.ts');
const devMode = process.argv.includes('--dev');
const production = process.argv.includes('--prod');
const distRoot = resolve(root, 'dist');
const distIndex = resolve(distRoot, 'index.html');
const port = Number(process.env.PORT || 8787);
const dataDBOrigin = (process.env.BA_STORY_DATA_URL || 'https://res.bluearchive.help/image/ba-all-data').replace(/\/+$/, '');
const dataDBFiles = new Set(['DB', 'ScenarioScript.DB']);

if (production && !existsSync(distIndex)) throw new Error('缺少 dist/index.html，请先执行 pnpm build。');

let authPlugin = null;
if (existsSync(privatePluginPath) && existsSync(privateClientPath)) {
  const privateModule = await import(pathToFileURL(privatePluginPath).href);
  if (typeof privateModule.createAuthPlugin !== 'function') throw new Error('私有扩展缺少 createAuthPlugin 导出。');
  authPlugin = privateModule.createAuthPlugin();
}

let vite;
if (!production) {
  const { createServer: createViteServer } = await import('vite');
  vite = await createViteServer({
    configFile: resolve(root, 'vite.config.js'),
    server: { middlewareMode: true, hmr: { server: undefined } },
    appType: 'spa'
  });
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function json(res, status, value, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  res.end(JSON.stringify(value));
}

async function proxyDataDB(req, res, url) {
  if (req.method !== 'GET') {
    json(res, 405, { message: '仅支持 GET 请求。' }, { Allow: 'GET' });
    return true;
  }

  const pathname = url.pathname;
  const requestedName = pathname === '/api/data-db/manifest'
    ? 'DB.manifest.json'
    : pathname.startsWith('/api/data-db/')
      ? pathname.slice('/api/data-db/'.length)
      : '';

  if (requestedName !== 'DB.manifest.json' && !dataDBFiles.has(requestedName)) {
    json(res, 404, { message: '数据库资源不存在。' });
    return true;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  try {
    const upstreamUrl = `${dataDBOrigin}/data/${requestedName}`;
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: requestedName === 'DB.manifest.json' ? 'application/json' : 'application/octet-stream' },
      signal: controller.signal
    });
    const headers = {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': upstream.headers.get('content-type') || (requestedName === 'DB.manifest.json' ? 'application/json; charset=utf-8' : 'application/octet-stream')
    };
    const contentLength = upstream.headers.get('content-length');
    const lastModified = upstream.headers.get('last-modified');
    const etag = upstream.headers.get('etag');
    if (contentLength) headers['Content-Length'] = contentLength;
    if (lastModified) headers['Last-Modified'] = lastModified;
    if (etag) headers.ETag = etag;
    res.writeHead(upstream.status, headers);
    if (!upstream.body) {
      res.end();
      return true;
    }
    await pipeline(Readable.fromWeb(upstream.body), res);
    return true;
  } catch (error) {
    if (!res.headersSent) {
      const timedOut = error?.name === 'AbortError';
      json(res, timedOut ? 504 : 502, {
        message: timedOut ? '请求资源 CDN 超时。' : '请求资源 CDN 失败。',
        detail: String(error?.message || error)
      });
    } else if (!res.destroyed) {
      res.destroy(error);
    }
    return true;
  } finally {
    clearTimeout(timeout);
  }
}

async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  const pathname = url.pathname;

  if (pathname === '/api/data-db/manifest' || pathname.startsWith('/api/data-db/')) {
    await proxyDataDB(req, res, url);
    return;
  }

  if (method === 'GET' && pathname === '/api/health') {
    json(res, 200, {
      ok: true,
      service: 'ba-story',
      mode: production ? 'production' : 'development',
      loginEnabled: Boolean(authPlugin?.enabled)
    });
    return;
  }

  if (authPlugin) {
    try {
      const handled = await authPlugin.handleApi(req, res, url, { production });
      if (handled) return;
    } catch (error) {
      const result = authPlugin.handleError(error);
      if (!res.headersSent) json(res, result.status, result.body);
      else res.destroy();
      return;
    }
  }

  if (method === 'GET' && pathname === '/api/auth/session') {
    json(res, 200, { authenticated: false, provider: null, loginEnabled: false });
    return;
  }

  if (pathname.startsWith('/api/auth/') || pathname.startsWith('/api/agreement/') || ['/api/account', '/api/devices', '/api/transcode'].includes(pathname)) {
    json(res, 503, {
      ok: false,
      loginEnabled: false,
      code: 'LOGIN_SERVICE_DISABLED',
      message: '当前公开版本未启用账号登录服务。'
    });
    return;
  }

  json(res, 404, { message: 'API 路径不存在。' });
}

async function serveStatic(req, res, url) {
  if (!production) {
    return vite.middlewares(req, res, () => {
      if (!res.writableEnded) {
        res.writeHead(404);
        res.end('Not Found');
      }
    });
  }

  let requested;
  try {
    requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  } catch {
    json(res, 400, { message: 'Invalid URL path' });
    return;
  }

  const candidate = resolve(distRoot, `.${requested}`);
  if (!candidate.startsWith(`${distRoot}${sep}`) && candidate !== distIndex) {
    json(res, 403, { message: 'Forbidden' });
    return;
  }

  try {
    const fileStat = await stat(candidate);
    if (!fileStat.isFile()) throw new Error('Not a file');
    const content = await readFile(candidate);
    res.writeHead(200, {
      'Content-Type': mimeTypes[extname(candidate)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': extname(candidate) === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable'
    });
    res.end(content);
  } catch {
    const html = await readFile(distIndex);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(html);
  }
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else await serveStatic(req, res, url);
  } catch (error) {
    console.error('[server]', error);
    if (!res.headersSent) json(res, 500, { message: '服务器内部错误。' });
    else res.destroy();
  }
});

server.on('error', (error) => {
  console.error(`[server] HTTP 服务启动失败: ${error.message}`);
  process.exitCode = 1;
  if (vite) void vite.close();
});

server.listen(port, '0.0.0.0', () => {
  console.log(`[server] listening on http://0.0.0.0:${port}`);
  console.log(`[server] login service: ${authPlugin ? 'enabled' : 'disabled'}`);
  if (devMode) console.log(`[server] development page: http://127.0.0.1:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    if (vite) await vite.close();
    process.exit(0);
  });
}
