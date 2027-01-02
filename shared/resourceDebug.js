const TRACKED_RESOURCE_PATTERN = /\.(?:png|jpe?g|webp|gif|svg|ico|json|db|skel|atlas|ogg|mp3|wav|mp4|webm|woff2?|ttf|otf)(?:[?#]|$)/i;
const REPORTED_XHRS = new WeakSet();
function absoluteUrl(value) {
    if (!value) return "";
    try { return new URL(String(value), window.location.href).href; }
    catch { return String(value); }
}
function isTrackedResource(url) {
    return TRACKED_RESOURCE_PATTERN.test(String(url || ""));
}
function isOptionalL2dVoiceUrl(value) {
    try {
        const pathname = decodeURIComponent(new URL(String(value || ""), window.location.href).pathname);
        if (!/\/Audio\/VOC_(?:CN|KR)\//i.test(pathname)) return false;
        const filename = pathname.split("/").pop() || "";
        return /_MemorialLobby/i.test(filename) && /\.(?:ogg|mp3)$/i.test(filename);
    } catch { return false; }
}
function logResourceFailure(url, reason, source = "browser") {
    const requestedUrl = absoluteUrl(url);
    if (!requestedUrl || isOptionalL2dVoiceUrl(requestedUrl)) return;
    console.error("[资源加载失败]", { url: requestedUrl, source, reason: reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason || "未知错误") });
}
function installResourceDebug() {
    if (typeof window === "undefined" || window.__BA_RESOURCE_DEBUG_INSTALLED__) return;
    window.__BA_RESOURCE_DEBUG_INSTALLED__ = true;

    // 捕获 <img>/<audio>/<video>/<source>/<script>/<link> 等原生元素的加载错误。
    window.addEventListener("error", event => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const tag = target.tagName.toLowerCase();
        if (!["img", "audio", "video", "source", "script", "link", "iframe", "object"].includes(tag)) return;
        const url = target.currentSrc || target.src || target.href || target.data || target.getAttribute("src") || target.getAttribute("href") || "";
        logResourceFailure(url, `${tag.toUpperCase()} 元素加载失败`, `element:${tag}`);
    }, true);

    // 覆盖通过 fetch 加载的 JSON、数据库、图片、视频等资源；保留原始 Response，不改变调用方行为。
    if (typeof window.fetch === "function") {
        const nativeFetch = window.fetch.bind(window);
        window.fetch = async (input, init) => {
            const url = input instanceof Request ? input.url : String(input);
            try {
                const response = await nativeFetch(input, init);
                if (!response.ok && isTrackedResource(url)) logResourceFailure(url, `HTTP ${response.status} ${response.statusText || ""}`.trim(), "fetch");
                return response;
            } catch (error) {
                if (isTrackedResource(url)) logResourceFailure(url, error, "fetch");
                throw error;
            }
        };
    }

    // Howler / Pixi 的部分媒体和旧式加载器使用 XMLHttpRequest。
    if (typeof XMLHttpRequest !== "undefined") {
        const nativeOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function(method, url, ...args) {
            this.__baResourceUrl = absoluteUrl(url);
            this.__baResourceFailed = false;
            this.addEventListener("error", () => { this.__baResourceFailed = true; }, { once: true });
            this.addEventListener("timeout", () => { this.__baResourceFailed = true; }, { once: true });
            this.addEventListener("loadend", () => {
                const requestedUrl = this.__baResourceUrl;
                if (!isTrackedResource(requestedUrl) || REPORTED_XHRS.has(this)) return;
                if (this.status >= 400 || this.__baResourceFailed) {
                    REPORTED_XHRS.add(this);
                    logResourceFailure(requestedUrl, this.status ? `HTTP ${this.status}` : "网络连接失败或请求超时", "xhr");
                }
            }, { once: true });
            return nativeOpen.call(this, method, url, ...args);
        };
    }

    // 性能条目能补充捕获部分 CSS background-image / 字体等非 DOM 元素资源。
    if (typeof PerformanceObserver !== "undefined") {
        try {
            const observer = new PerformanceObserver(list => {
                for (const entry of list.getEntries()) {
                    const status = Number(entry.responseStatus || 0);
                    if (status >= 400 && isTrackedResource(entry.name)) logResourceFailure(entry.name, `HTTP ${status}`, "performance-resource");
                }
            });
            observer.observe({ type: "resource", buffered: true });
        } catch {}
    }

    // 播放器自身维护的 Spine / Pixi / DB 资源状态也统一输出完整地址。
    window.addEventListener("ba-story-resource-update", event => {
        const report = event.detail;
        if (report?.status === "error") logResourceFailure(report.url || report.key, report.error || "播放器资源加载失败", "story-player");
    });
    window.addEventListener("unhandledrejection", event => {
        const error = event.reason;
        const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error || "");
        const urls = message.match(/(?:https?:\/\/[^\s"'<>]+|\/api\/(?:resources|data-db)\/[^\s"'<>]+)/gi) || [];
        for (const url of new Set(urls)) if (isTrackedResource(url)) logResourceFailure(url, message, "unhandled-rejection");
    });
    console.info("[资源 Debug] 已启用：加载失败时会在控制台输出资源完整 URL。");
}

installResourceDebug();
