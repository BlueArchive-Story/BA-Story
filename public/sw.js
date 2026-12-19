/* Persistent Cache-First worker for PNG/JSON; all other resources use normal browser loading. */
const CACHE_VERSION = "ba-story-cache-v17";
const RESOURCE_CACHE = `${CACHE_VERSION}-resources`;
const IS_DEV_RUNTIME = /^(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])$/i.test(self.location.hostname) || self.location.hostname.endsWith(".localhost") || /^(dev|staging|test|preview)\./i.test(self.location.hostname) || /^(3000|4173|5173|5174|5500|8080|8081|4200|9000)$/.test(self.location.port);
const inflightRequests = new Map();
const failedUntil = new Map();
const FAILURE_COOLDOWN_MS = 30000;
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
    // 保留当前缓存里的 PNG/JSON，删除旧策略遗留的 JS/CSS/字体/音频等非目标文件。
    const targetCache = await caches.open(RESOURCE_CACHE);
    for (const request of await targetCache.keys()) {
      const response = await targetCache.match(request).catch(() => undefined);
      const failedExpiry = Number(response?.headers.get("X-BA-Cache-Failed-Until") || 0);
      const validFailure = failedExpiry > Date.now();
      if (!response || !isCacheableRequest(request, new URL(request.url)) || (!validFailure && !(response.ok || response.type === "opaque"))) await targetCache.delete(request);
      else if (failedExpiry && !validFailure) await targetCache.delete(request);
    }
    // 旧业务层曾单独使用 v9 缓存；把其中成功的 JSON/PNG 合并到与 Service Worker 共用的当前资源缓存。
    for (const oldName of names.filter(name => name.startsWith("ba-story-cache-") && name !== RESOURCE_CACHE && name.endsWith("-resources"))) {
      const oldCache = await caches.open(oldName);
      for (const request of await oldCache.keys()) {
        if (!isCacheableRequest(request, new URL(request.url))) continue;
        const response = await oldCache.match(request).catch(() => undefined);
        if (!response || !(response.ok || response.type === "opaque") || response.status === 206) continue;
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

async function evictOldestCacheEntries(cache) {
  const keys = await cache.keys();
  if (!keys.length) return;
  const ordered = keys.map((request, index) => ({ request, index, used: lastUsedAt.get(request.url) || 0 }));
  ordered.sort((a, b) => a.used - b.used || a.index - b.index);
  const evictCount = Math.max(1, Math.ceil(keys.length * 0.1));
  await Promise.all(ordered.slice(0, evictCount).map(({ request }) => cache.delete(request)));
}

async function putResource(cache, key, response) {
  if (!(response.ok || response.type === "opaque") || response.status === 206 || response.type === "error") return;
  try { await cache.put(key, response.clone()); }
  catch (error) {
    // 正常情况下不主动淘汰已缓存资源；只有浏览器存储配额不足时才清理最久未使用的 10%。
    await evictOldestCacheEntries(cache).catch(() => {});
    try { await cache.put(key, response.clone()); }
    catch (retryError) { console.warn("PNG/JSON 缓存写入失败：", key.url, retryError || error); }
  }
  lastUsedAt.set(key.url, Date.now());
  cacheStatsCache = null;
}

async function cacheFirstResource(request) {
  const key = stableCacheKey(request);
  let cache;
  try { cache = await caches.open(RESOURCE_CACHE); }
  catch (error) { console.warn("无法打开本地资源缓存，改为直接请求：", error); return fetch(request); }
  let cached;
  try { cached = await cache.match(key); }
  catch (error) { console.warn("读取本地资源缓存失败，改为直接请求：", key.url, error); return fetch(request); }
  if (cached) {
    const failureExpiry = Number(cached.headers.get("X-BA-Cache-Failed-Until") || 0);
    if (!failureExpiry || failureExpiry > Date.now()) {
      lastUsedAt.set(key.url, Date.now());
      return cached;
    }
    await cache.delete(key).catch(() => {});
  }
  const cooldownUntil = failedUntil.get(key.url) || 0;
  if (cooldownUntil > Date.now()) return new Response("资源请求冷却中，请稍后重试。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "X-BA-Resource-Cooldown": "1" } });
  if (cooldownUntil) failedUntil.delete(key.url);

  // 同一资源并发加载时共享一个网络请求。
  let pending = inflightRequests.get(key.url);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(request);
        if (response.ok || response.type === "opaque") {
          failedUntil.delete(key.url);
          await putResource(cache, key, response);
        } else {
          const expires = Date.now() + FAILURE_COOLDOWN_MS;
          failedUntil.set(key.url, expires);
          await cache.put(key, new Response("资源暂时不可用，请稍后重试。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "X-BA-Cache-Failed-Until": String(expires) } })).catch(() => {});
        }
        return response;
      } catch (error) {
        const expires = Date.now() + FAILURE_COOLDOWN_MS;
        failedUntil.set(key.url, expires);
        await cache.put(key, new Response("资源暂时不可用，请稍后重试。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "X-BA-Cache-Failed-Until": String(expires) } })).catch(() => {});
        return new Response("资源暂时不可用，请稍后重试。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "X-BA-Cache-Failed-Until": String(expires) } });
      }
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
          let cacheBytes = 0, failureCooldowns = 0;
          for (let index = 0; index < keys.length; index += 48) {
            await Promise.all(keys.slice(index, index + 48).map(async key => {
              const response = await cache.match(key).catch(() => undefined);
              if (!response) return;
              if (Number(response.headers.get("X-BA-Cache-Failed-Until") || 0) > Date.now()) failureCooldowns++;
              const headerSize = Number(response.headers.get("Content-Length") || 0);
              if (headerSize > 0) cacheBytes += headerSize;
              else if (response.type !== "opaque") { try { cacheBytes += (await response.clone().arrayBuffer()).byteLength; } catch {} }
            }));
          }
          cacheStatsCache = { version: CACHE_VERSION, resourceEntries: keys.length, cacheEntries: keys.length, cacheBytes, failureCooldowns, approximate: true };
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
  // DB.manifest.json 是数据库版本清单，必须每次直达源站；禁止进入 Cache Storage。
  if (url.pathname.endsWith("/data/DB.manifest.json")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  // 手动指定 __ba_retry 时绕过缓存；常规业务读取不会自动重试，避免增加源站压力。
  if (url.searchParams.has("__ba_retry") && isCacheableRequest(request, url)) {
    event.respondWith((async () => {
      const response = await fetch(request, { cache: "no-store" });
      if (response.ok || response.type === "opaque") {
        try { const cache = await caches.open(RESOURCE_CACHE); await putResource(cache, stableCacheKey(request), response); }
        catch (error) { console.warn("重试成功但缓存写入失败：", request.url, error); }
      }
      return response;
    })());
    return;
  }
  if (!isCacheableRequest(request, url)) return;
  event.respondWith(cacheFirstResource(request));
});
