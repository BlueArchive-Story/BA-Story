import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const privateRoot = resolve(process.cwd(), process.env.YOSTAR_PRIVATE_PATH || '../ba-story-yostar-private');
const privatePluginPath = resolve(privateRoot, 'server/plugin.mjs');
const privateClientPath = resolve(privateRoot, 'client/adapter.ts');
const devMode = process.argv.includes('--dev');
const production = process.argv.includes('--prod');
const distRoot = resolve(root, 'dist');
const distIndex = resolve(distRoot, 'index.html');
const port = Number(process.env.PORT || 8787);
const primaryResourceOrigin = (process.env.BA_STORY_DATA_URL || 'https://res.bluearchive.help/image/ba-all-data').trim().replace(/\/+$/, '');
const configuredResourceOrigins = (process.env.BA_STORY_RESOURCE_URLS || '').split(/[;,\n]/).map(value => value.trim().replace(/\/+$/, '')).filter(Boolean);
const resourceOrigins = [...new Set(configuredResourceOrigins.length ? configuredResourceOrigins : [primaryResourceOrigin, 'https://res.bluearchive.help/image/ba-all-data'])];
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
  '.atlas': 'text/plain; charset=utf-8',
  '.skel': 'application/octet-stream',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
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

function shouldTryResourceFallback(status) {
  return status === 403 || status === 404 || status === 408 || status === 429 || status >= 500;
}

async function requestResourceUpstream(path, query, headers, timeoutMs = 90000) {
  let lastError;
  const attemptedResourceUrls = [];
  for (let index = 0; index < resourceOrigins.length; index += 1) {
    const origin = resourceOrigins[index];
    const target = new URL(path.split('/').map(segment => encodeURIComponent(segment)).join('/'), `${origin}/`);
    for (const [key, value] of query) if (key !== '__ba_retry' && key !== '__ba_reward_debug') target.searchParams.append(key, value);
    attemptedResourceUrls.push(target.href);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(target, {
        method: headers.method || 'GET',
        cache: 'no-store',
        headers: headers.headers,
        signal: controller.signal
      });
      if (shouldTryResourceFallback(response.status) && index < resourceOrigins.length - 1) {
        await response.body?.cancel().catch(() => {});
        clearTimeout(timeout);
        continue;
      }
      return { response, timeout, origin, target: target.href };
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (index === resourceOrigins.length - 1) {
        error.resourceUrl = target.href;
        error.triedResourceUrls = attemptedResourceUrls;
        throw error;
      }
    }
  }
  throw lastError || new Error('所有资源 CDN 均不可用。');
}

async function waitForResponseDrain(res) {
  if (res.destroyed || res.writableEnded) throw new Error('CLIENT_DISCONNECTED');
  await new Promise((resolve, reject) => {
    const cleanup = () => {
      res.off('drain', onDrain);
      res.off('close', onClose);
      res.off('error', onError);
    };
    const onDrain = () => { cleanup(); resolve(); };
    const onClose = () => { cleanup(); reject(new Error('CLIENT_DISCONNECTED')); };
    const onError = error => { cleanup(); reject(error); };
    res.once('drain', onDrain);
    res.once('close', onClose);
    res.once('error', onError);
  });
}

/** 逐块读取 Fetch Web Stream，避免 Readable.fromWeb 在 CDN 中途断流时产生未捕获的流错误。 */
async function streamUpstreamBody(body, req, res) {
  if (!body) { res.end(); return; }
  const reader = body.getReader();
  let clientDisconnected = false;
  const cancelForClientClose = () => {
    if (res.writableEnded) return;
    clientDisconnected = true;
    void reader.cancel().catch(() => {});
  };
  const responseErrorHandler = error => console.warn('[资源代理][响应连接异常]', error?.message || error);
  res.on('error', responseErrorHandler);
  req.once('aborted', cancelForClientClose);
  res.once('close', cancelForClientClose);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || clientDisconnected || res.destroyed) break;
      if (!res.write(Buffer.from(value))) await waitForResponseDrain(res);
    }
    if (!clientDisconnected && !res.destroyed && !res.writableEnded) res.end();
  } finally {
    req.off('aborted', cancelForClientClose);
    res.off('close', cancelForClientClose);
    res.off('error', responseErrorHandler);
    try { reader.releaseLock(); } catch {}
  }
}

function getUpstreamResponseHeaders(upstream, resourcePath) {
  const headers = {
    'Content-Type': upstream.headers.get('content-type') || mimeTypes[extname(resourcePath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': upstream.headers.get('cache-control') || 'public, max-age=3600, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin'
  };
  for (const name of ['accept-ranges', 'content-range', 'etag', 'last-modified', 'expires']) {
    const value = upstream.headers.get(name);
    if (value) headers[name] = value;
  }
  const contentLength = upstream.headers.get('content-length');
  if (contentLength && upstream.headers.has('content-range')) headers['Content-Length'] = contentLength;
  return headers;
}

async function proxyResource(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    json(res, 405, { message: '资源代理仅支持 GET 和 HEAD 请求。' }, { Allow: 'GET, HEAD' });
    return;
  }
  let resourcePath;
  try {
    resourcePath = decodeURIComponent(url.pathname.slice('/api/resources/'.length));
  } catch {
    json(res, 400, { message: '资源路径编码无效。' });
    return;
  }
  const segments = resourcePath.split('/');
  if (!resourcePath || resourcePath.startsWith('/') || resourcePath.includes('\\') || segments.some(segment => !segment || segment === '.' || segment === '..' || /[\u0000-\u001f]/.test(segment))) {
    json(res, 400, { message: '资源路径无效。' });
    return;
  }
  const rewardDebug = url.searchParams.get('__ba_reward_debug') === '1';
  const requestUrl = `${req.headers.host ? `http://${req.headers.host}` : ''}${req.url || ''}`;
  const upstreamHeaders = { method: req.method, headers: { Accept: req.headers.accept || '*/*' } };
  for (const name of ['range', 'if-range', 'if-none-match', 'if-modified-since']) {
    if (req.headers[name]) upstreamHeaders.headers[name] = req.headers[name];
  }
  let timeout;
  let upstreamUrl = "";
  try {
    const result = await requestResourceUpstream(resourcePath, url.searchParams, upstreamHeaders, 120000);
    timeout = result.timeout;
    upstreamUrl = result.target;
    const upstream = result.response;
    if (!upstream.ok) console.warn('[资源代理][上游 HTTP 异常]', { requestUrl, upstreamUrl: result.target, status: upstream.status, statusText: upstream.statusText });
    if (rewardDebug) {
      console.info('[剧情奖励][资源服务器响应]', {
        path: resourcePath,
        status: upstream.status,
        origin: result.origin,
        contentType: upstream.headers.get('content-type'),
        contentLength: upstream.headers.get('content-length'),
        method: req.method
      });
    }
    res.writeHead(upstream.status, getUpstreamResponseHeaders(upstream, resourcePath));
    if (req.method === 'HEAD' || !upstream.body) {
      res.end();
      return;
    }
    await streamUpstreamBody(upstream.body, req, res);
  } catch (error) {
    const clientDisconnected = req.aborted || res.destroyed || error?.message === 'CLIENT_DISCONNECTED';
    const detail = String(error?.message || error);
    if (!clientDisconnected) console.error('[资源代理][资源加载失败]', { requestUrl, upstreamUrl: upstreamUrl || error?.resourceUrl || "", resourcePath, errorName: error?.name || 'Error', detail, triedResourceUrls: error?.triedResourceUrls || [upstreamUrl || error?.resourceUrl].filter(Boolean), triedOrigins: resourceOrigins });
    if (!res.headersSent && !clientDisconnected) {
      const timedOut = error?.name === 'AbortError';
      json(res, timedOut ? 504 : 502, {
        message: timedOut ? '资源 CDN 请求超时。' : '资源 CDN 响应中断或请求失败。',
        detail,
        resourcePath,
        triedOrigins: resourceOrigins
      });
    } else if (!res.destroyed && !res.writableEnded) {
      // 响应头已发送时不能再返回 JSON；无 error 参数销毁响应，避免再触发未处理的 error 事件。
      res.destroy();
    }
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function proxyDataDB(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    json(res, 405, { message: '仅支持 GET 和 HEAD 请求。' }, { Allow: 'GET, HEAD' });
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
  let timeout;
  let upstreamUrl = "";
  try {
    const result = await requestResourceUpstream(`data/${requestedName}`, url.searchParams, { method: req.method, headers: { Accept: requestedName === 'DB.manifest.json' ? 'application/json' : 'application/octet-stream' } }, 120000);
    timeout = result.timeout;
    upstreamUrl = result.target;
    const upstream = result.response;
    if (!upstream.ok) console.warn('[Data DB 代理][上游 HTTP 异常]', { requestUrl: req.url, upstreamUrl: result.target, status: upstream.status, statusText: upstream.statusText });
    const headers = getUpstreamResponseHeaders(upstream, requestedName);
    headers['Cache-Control'] = 'no-store';
    res.writeHead(upstream.status, headers);
    if (req.method === 'HEAD' || !upstream.body) {
      res.end();
      return true;
    }
    await streamUpstreamBody(upstream.body, req, res);
    return true;
  } catch (error) {
    const clientDisconnected = req.aborted || res.destroyed || error?.message === 'CLIENT_DISCONNECTED';
    const detail = String(error?.message || error);
    if (!clientDisconnected) console.error('[Data DB 代理][下载失败]', { requestUrl: req.url, upstreamUrl: upstreamUrl || error?.resourceUrl || "", requestedName, errorName: error?.name || 'Error', detail, triedResourceUrls: error?.triedResourceUrls || [upstreamUrl || error?.resourceUrl].filter(Boolean), triedOrigins: resourceOrigins });
    if (!res.headersSent && !clientDisconnected) {
      const timedOut = error?.name === 'AbortError';
      json(res, timedOut ? 504 : 502, {
        message: timedOut ? '请求资源 CDN 超时。' : '请求资源 CDN 响应中断或失败。',
        detail,
        requestedName,
        triedOrigins: resourceOrigins
      });
    } else if (!res.destroyed && !res.writableEnded) {
      res.destroy();
    }
    return true;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  const pathname = url.pathname;

  if (pathname === '/api/resources' || pathname.startsWith('/api/resources/')) {
    await proxyResource(req, res, url);
    return;
  }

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
