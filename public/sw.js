/* Persistent Cache-First worker for verified same-origin PNG/JSON resources only. */
const CACHE_VERSION = "ba-story-cache-v18";
const RESOURCE_CACHE = `${CACHE_VERSION}-resources`;
const IS_DEV_RUNTIME = /^(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])$/i.test(self.location.hostname) || self.location.hostname.endsWith(".localhost") || /^(dev|staging|test|preview)\./i.test(self.location.hostname) || /^(3000|4173|5173|5174|5500|8080|8081|4200|9000)$/.test(self.location.port);
const inflightRequests = new Map();
const lastUsedAt = new Map();
let cacheStatsCache = null;
let cacheStatsCacheAt = 0;
let cacheStatsPending = null;

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    if (IS_DEV_RUNTIME) {
      await Promise.all(names.filter(name => name.startsWith("ba-story-cache-")).map(name => caches.delete(name)));
      await self.registration.unregister().catch(() => {});
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      await Promise.all(clients.map(client => client.navigate(client.url).catch(() => null)));
      return;
    }
    // 新版本只保留可验证的成功资源；旧版本中 opaque/404/损坏 PNG 一律不迁移。
    const targetCache = await caches.open(RESOURCE_CACHE);
    for (const request of await targetCache.keys()) {
      const response = await targetCache.match(request).catch(() => undefined);
      if (!response || !(await isValidCacheResponse(response, new URL(request.url)))) {
        console.warn("[资源缓存][清理无效缓存]", request.url);
        await targetCache.delete(request);
      }
    }
    for (const oldName of names.filter(name => name.startsWith("ba-story-cache-") && name !== RESOURCE_CACHE && name.endsWith("-resources"))) {
      const oldCache = await caches.open(oldName);
      for (const request of await oldCache.keys()) {
        const url = new URL(request.url);
        if (!isCacheableRequest(request, url) || url.origin !== self.location.origin) continue;
        const response = await oldCache.match(request).catch(() => undefined);
        if (!response) continue;
        const key = stableCacheKey(request);
        if (await targetCache.match(key)) continue;
        await putResource(targetCache, key, response);
      }
    }
    await Promise.all(names.filter(name => name.startsWith("ba-story-cache-") && name !== RESOURCE_CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

function stableCacheKey(request) {
  const url = new URL(request.url);
  url.hash = "";
  url.searchParams.delete("__ba_retry");
  // Excel URL 中的小时级 t 参数不是内容版本，统一映射到同一缓存项。
  if ((url.hostname === "res.bluearchive.help" && url.pathname.startsWith("/image/ba-all-data/data/")) || url.pathname.startsWith("/api/resources/data/")) url.searchParams.delete("t");
  return new Request(url.href, { method: "GET" });
}

function isCacheableRequest(request, url) {
  if (request.method !== "GET" || request.headers.has("range") || request.headers.has("authorization")) return false;
  return /\.(png|json)$/i.test(url.pathname);
}

function hasValidPngHeader(bytes) {
  if (!bytes || bytes.byteLength < 24) return false;
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let index = 0; index < signature.length; index++) if (bytes[index] !== signature[index]) return false;
  if (bytes[12] !== 73 || bytes[13] !== 72 || bytes[14] !== 68 || bytes[15] !== 82) return false;
  const width = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(16, false);
  const height = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(20, false);
  return width > 0 && height > 0;
}

/** 只允许可读、HTTP 成功且内容真实有效的 PNG/JSON 进入持久缓存。 */
async function isValidCacheResponse(response, url) {
  if (!response || response.type === "opaque" || response.type === "error" || !response.ok || response.status === 206) return false;
  const pathname = url.pathname;
  try {
    if (/\.png$/i.test(pathname)) return hasValidPngHeader(new Uint8Array(await response.clone().arrayBuffer()));
    if (/\.json$/i.test(pathname)) {
      const text = await response.clone().text();
      if (!text.trim()) return false;
      JSON.parse(text);
      return true;
    }
    return false;
  } catch { return false; }
}

async function evictOldestCacheEntries(cache) {
  const keys = await cache.keys();
  if (!keys.length) return;
  const ordered = keys.map((request, index) => ({ request, index, used: lastUsedAt.get(request.url) || 0 }));
  ordered.sort((a, b) => a.used - b.used || a.index - b.index);
  const evictCount = Math.max(1, Math.ceil(keys.length * 0.1));
  await Promise.all(ordered.slice(0, evictCount).map(({ request }) => cache.delete(request)));
}

async function putResource(cache, key, response) {
  if (!(await isValidCacheResponse(response, new URL(key.url)))) {
    console.warn("[资源缓存][拒绝缓存无效响应]", { url: key.url, status: response?.status, type: response?.type });
    return false;
  }
  try { await cache.put(key, response.clone()); }
  catch (error) {
    // 正常情况下不主动淘汰已缓存资源；只有浏览器存储配额不足时才清理最久未使用的 10%。
    await evictOldestCacheEntries(cache).catch(() => {});
    try { await cache.put(key, response.clone()); }
    catch (retryError) { console.warn("PNG/JSON 缓存写入失败：", key.url, retryError || error); return false; }
  }
  lastUsedAt.set(key.url, Date.now());
  cacheStatsCache = null;
  return true;
}

async function cacheFirstResource(request) {
  const key = stableCacheKey(request);
  let cache;
  try { cache = await caches.open(RESOURCE_CACHE); }
  catch (error) { console.warn("无法打开本地资源缓存，改为直接请求：", error); return fetch(request, { cache: "no-store" }); }
  let cached;
  try { cached = await cache.match(key); }
  catch (error) { console.warn("读取本地资源缓存失败，改为直接请求：", key.url, error); return fetch(request, { cache: "no-store" }); }
  if (cached) {
    if (await isValidCacheResponse(cached, new URL(key.url))) {
      lastUsedAt.set(key.url, Date.now());
      return cached;
    }
    console.warn("[资源缓存][命中损坏缓存，删除并重新请求]", key.url);
    await cache.delete(key).catch(() => {});
  }
  // 不缓存 404/5xx/网络异常的占位响应；下次加载必须重新请求源站。
  let pending = inflightRequests.get(key.url);
  if (!pending) {
    pending = (async () => {
      const response = await fetch(request, { cache: "no-store" });
      await putResource(cache, key, response);
      return response;
    })();
    inflightRequests.set(key.url, pending);
  }
  try { return (await pending).clone(); }
  finally { if (inflightRequests.get(key.url) === pending) inflightRequests.delete(key.url); }
}

self.addEventListener("message", event => {
  if (event.data?.type === "BA_STORY_CACHE_STATS" && event.ports?.[0]) {
    event.waitUntil((async () => {
      if (cacheStatsCache && Date.now() - cacheStatsCacheAt < 5000) { event.ports[0].postMessage(cacheStatsCache); return; }
      if (!cacheStatsPending) {
        cacheStatsPending = (async () => {
          const cache = await caches.open(RESOURCE_CACHE);
          const keys = await cache.keys();
          let cacheBytes = 0;
          for (let index = 0; index < keys.length; index += 48) {
            await Promise.all(keys.slice(index, index + 48).map(async key => {
              const response = await cache.match(key).catch(() => undefined);
              if (!response) return;
              const headerSize = Number(response.headers.get("Content-Length") || 0);
              if (headerSize > 0) cacheBytes += headerSize;
              else if (response.type !== "opaque") { try { cacheBytes += (await response.clone().arrayBuffer()).byteLength; } catch {} }
            }));
          }
          cacheStatsCache = { version: CACHE_VERSION, resourceEntries: keys.length, cacheEntries: keys.length, cacheBytes, failureCooldowns: 0, approximate: true };
          cacheStatsCacheAt = Date.now();
          return cacheStatsCache;
        })().finally(() => { cacheStatsPending = null; });
      }
      event.ports[0].postMessage(await cacheStatsPending);
    })());
  }
  if (event.data?.type === "BA_STORY_CACHE_CLEAR") {
    event.waitUntil((async () => {
      await caches.delete(RESOURCE_CACHE);
      cacheStatsCache = null;
      event.ports?.[0]?.postMessage({ cleared: true });
    })());
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (IS_DEV_RUNTIME) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  const url = new URL(request.url);
  // 跨域图片无法可靠读取 HTTP 状态及 PNG 文件头，必须绕过 Cache Storage，防止把 opaque 404 当成图片缓存。
  if (url.origin !== self.location.origin) {
    if (isCacheableRequest(request, url)) event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  // DB.manifest.json 是数据库版本清单，必须每次直达源站；禁止进入 Cache Storage。
  if (url.pathname.endsWith("/data/DB.manifest.json")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  // 手动指定 __ba_retry 时绕过缓存；仅校验通过的资源允许覆盖缓存。
  if (url.searchParams.has("__ba_retry") && isCacheableRequest(request, url)) {
    event.respondWith((async () => {
      const response = await fetch(request, { cache: "no-store" });
      try { const cache = await caches.open(RESOURCE_CACHE); await putResource(cache, stableCacheKey(request), response); }
      catch (error) { console.warn("重试成功但缓存写入失败：", request.url, error); }
      return response;
    })());
    return;
  }
  if (!isCacheableRequest(request, url)) return;
  event.respondWith(cacheFirstResource(request));
});
