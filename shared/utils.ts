import type { OtherSoundsUrls, ResourcesTypes } from "./types/resources";
import type { BGEffectExcelTableItem } from "./types/excels";
import type { Spine } from "@esotericsoftware/spine-pixi-v7";
import { Howl } from "howler";

// ============================================================
// 资源配置与路径
// ============================================================
export let dataUrl = "/api/resources";
const RESOURCE_CACHE_NAME = "ba-story-cache-v14-resources";
const RESOURCE_FAILURE_COOLDOWN_MS = 30000;
const resourceFetchPromises = new Map<string, Promise<Response>>();
const resourceFailureUntil = new Map<string, number>();

/** Normalize cache-busting parameters so the same static Excel file has one persistent cache entry. */
export function getStableResourceCacheUrl(input: string | URL): string {
  const url = new URL(String(input), typeof location !== "undefined" ? location.href : "https://localhost/");
  url.hash = "";
  url.searchParams.delete("__ba_retry");
  if (url.hostname === "res.bluearchive.help" && url.pathname.startsWith("/image/ba-all-data/data/")) url.searchParams.delete("t");
  return url.href;
}

/** PNG/JSON 使用持久 Cache-First；命中有效缓存时不发起任何网络请求。 */
export async function fetchCachedResponse(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  const request = input instanceof Request ? new Request(input, init) : new Request(String(input), init);
  if (request.method !== "GET") return fetch(request);
  if (!/\.(png|json)$/i.test(new URL(request.url).pathname)) return fetch(request);
  if (typeof caches === "undefined") return fetch(request);
  const cacheKey = new Request(getStableResourceCacheUrl(request.url), { method: "GET" });
  let cache: Cache;
  try { cache = await caches.open(RESOURCE_CACHE_NAME); }
  catch { return fetch(request); }
  try {
    let cached = await cache.match(cacheKey);
    const key = cacheKey.url;
    if (cached) {
      const failedUntil = Number(cached.headers.get("X-BA-Cache-Failed-Until") || 0);
      if (!failedUntil || failedUntil > Date.now()) return cached;
      await cache.delete(cacheKey).catch(() => {});
      cached = undefined;
    }
    const cooldownUntil = resourceFailureUntil.get(key) || 0;
    if (cooldownUntil > Date.now()) throw new Error(`RESOURCE_REQUEST_COOLDOWN:${new URL(key).pathname}`);
    if (cooldownUntil) resourceFailureUntil.delete(key);
    let pending = resourceFetchPromises.get(key);
    if (!pending) {
      pending = (async () => {
        const response = await fetch(request, { ...init, cache: "no-store" });
        if ((response.ok || response.type === "opaque") && response.status !== 206) {
          resourceFailureUntil.delete(key);
          try { await cache.put(cacheKey, response.clone()); } catch {}
        } else {
          const failedUntil = Date.now() + RESOURCE_FAILURE_COOLDOWN_MS;
          resourceFailureUntil.set(key, failedUntil);
          try { await cache.put(cacheKey, new Response("资源暂时不可用，请稍后重试。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "X-BA-Cache-Failed-Until": String(failedUntil) } })); } catch {}
        }
        return response;
      })();
      resourceFetchPromises.set(key, pending);
    }
    try { return (await pending).clone(); }
    finally { if (resourceFetchPromises.get(key) === pending) resourceFetchPromises.delete(key); }
  } catch (error) {
    if (!String((error as Error)?.message || error).startsWith("RESOURCE_REQUEST_COOLDOWN")) {
      const failedUntil = Date.now() + RESOURCE_FAILURE_COOLDOWN_MS;
      resourceFailureUntil.set(cacheKey.url, failedUntil);
      try { await cache.put(cacheKey, new Response("资源暂时不可用，请稍后重试。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "X-BA-Cache-Failed-Until": String(failedUntil) } })); } catch {}
    }
    const cachedFallback = await cache.match(cacheKey).catch(() => undefined);
    if (cachedFallback) return cachedFallback;
    throw error;
  }
}

export type ResourceLoadReport = {
  key: string;
  name: string;
  url: string;
  status: "loading" | "success" | "error";
  attempt: number;
  maxAttempts: number;
  error?: string;
};

/** 将资源加载状态同步到播放器加载清单，包含完整 URL 与最终错误详情。 */
export function reportResourceLoadState(report: ResourceLoadReport): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("ba-story-resource-update", { detail: report }));
}

/** 通知播放器资源加载已终止，避免部分资源失败后仍启动剧情。 */
export function reportResourceLoadFatal(details: unknown): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("ba-story-resource-fatal", { detail: details }));
}

function formatResourceError(error: unknown, url: string): string {
  const value = error as { name?: string; message?: string; stack?: string };
  const message = value?.message || String(error);
  return [`资源 URL: ${url}`, `错误类型: ${value?.name || "Error"}`, `错误信息: ${message}`, value?.stack || ""].filter(Boolean).join("\n");
}

/** JSON 数据只在本地缓存未命中时请求一次，避免源站故障时连续重试放大流量。 */
export async function fetchCachedJsonWithRetry<T = unknown>(input: string | URL | Request, resourceName = "", init: RequestInit = {}): Promise<T> {
  const originalUrl = input instanceof Request ? input.url : String(input);
  const name = resourceName || new URL(originalUrl, typeof location !== "undefined" ? location.href : "https://localhost/").pathname.split("/").pop() || originalUrl;
  const maxAttempts = 1;
  reportResourceLoadState({ key: originalUrl, name, url: originalUrl, status: "loading", attempt: 1, maxAttempts });
  try {
    const response = await fetchCachedResponse(input, init);
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`HTTP ${response.status} ${response.statusText || ""}${body ? `\n响应内容: ${body.slice(0, 4000)}` : ""}`);
    }
    const text = await response.text();
    let data: T;
    try { data = JSON.parse(text) as T; }
    catch (error) { throw new Error(`JSON 解析失败: ${(error as Error)?.message || error}\n响应内容: ${text.slice(0, 4000)}`); }
    reportResourceLoadState({ key: originalUrl, name, url: originalUrl, status: "success", attempt: 1, maxAttempts });
    return data;
  } catch (error) {
    const lastError = new Error(formatResourceError(error, originalUrl));
    reportResourceLoadState({ key: originalUrl, name, url: originalUrl, status: "error", attempt: 1, maxAttempts, error: lastError.message });
    throw lastError;
  }
}

let oggAudioType = "ogg";
let pcMode = false;
let otherSoundMap: OtherSoundsUrls = {
  select: `${dataUrl}/Audio/Sound/UI_Button_Touch.wav`,
  bg_underfire: `${dataUrl}/Audio/Sound/UI_FX_BG_UnderFire.wav`,
  back: `${dataUrl}/Audio/Sound/UI_Button_Back.wav`,
};

/** 根据资源类型和参数生成统一资源地址。 */
export function getPublicAssetUrl(filename: string): string {
  return `${import.meta.env.BASE_URL}assets/${String(filename).replace(/^\/+/, "")}`;
}

export function getOtherUIResourceUrl(filename: string): string {
  return `${dataUrl}/UIs/Other/${String(filename).replace(/^\/+/, "")}`;
}

export const MAIN_STORY_RESOURCES = {
  sceneBackground: () => getResourcesUrl("lobbyBg", "Scenario_Bg.png"),
  finalSceneBackground: () => getResourcesUrl("lobbyBg", "ScenarioF_Bg.png"),
  chapterBackground: () => getResourcesUrl("scenarioMode", "ChapterBg_1.png"),
  finalChapterBackground: () => getResourcesUrl("scenarioMode", "FChapterBg_1.png"),
  finalVolumeBackground: () => getResourcesUrl("scenarioMode", "Main_VolumeF_Bg.png"),
  finalVolumeImage: () => getResourcesUrl("scenarioMode", "Main_Volume_100.png"),
  volumeDecoration: () => getResourcesUrl("scenarioMode", "Main_Volume_Deco.png"),
  finalChapterButton: () => getPublicAssetUrl("Common_Btn_Blue.png"),
  chapterImage: (filename: string) => getResourcesUrl("scenarioMode", filename),
  storyFileIcon: () => getPublicAssetUrl("Scenario_Icon_Clear.png"),
  partSwitchIcon: () => getPublicAssetUrl("Common_Raid_Jump_Icon.png"),
};

export function getResourcesUrl(type: ResourcesTypes, arg: string): string {
  switch (type) {
    case "eventContent":
      return `${dataUrl}/UIs/01_Common/27_EventContent/${arg}`;
    case "eventScenario":
      return `${dataUrl}/UIs/03_Scenario/06_Event/${arg}`;
    case "emotionImg":
      return `${dataUrl}/UIs/03_Scenario/03_Emoticon/${arg}`;
    case "emotionSound":
      return `${dataUrl}/Audio/Sound/${arg}.wav`;
    case "CharacterVoice": {
      const voiceDirectory = arg.replace(/(?:.*\/)?([A-Z0-9]*)_MemorialLobby.*/i, "JP_$1");
      const voiceFilename = arg.split("/").pop();
      return `${dataUrl}/Audio/VOC_JP/${voiceDirectory}/${voiceFilename}.${oggAudioType}`;
    }
    case "l2dSpine":
      return `${dataUrl}/UIs/03_Scenario/03_MemoryLobbies/${arg}/${arg}.skel`;
    case "spineBgSC":
      return `${dataUrl}/UIs/03_Scenario/Spine/SpineBG_SC/${String(arg).replace(/^\/+/, "")}`;
    case "excel":
      return `${dataUrl}/data/${arg}?t=${Math.floor(Date.now() / 3600000)}`;
    case "bgm": {
      const path = arg.startsWith("Audio/") ? arg : `Audio/BGM/${arg}`;
      return `${dataUrl}/${/\.(ogg|mp3)$/i.test(path) ? path : `${path}.${oggAudioType}`}`;
    }
    case "sound": {
      const path = arg.startsWith("Audio/") ? arg : `Audio/Sound/${arg}`;
      return `${dataUrl}/${/\.(wav|ogg|mp3)$/i.test(path) ? path : `${path}.wav`}`;
    }
    case "voiceJp":
      return `${dataUrl}/Audio/VoiceJp/${arg}.${oggAudioType}`;
    case "voiceCn":
      return `${dataUrl}/Audio/VoiceCn/${arg}.${oggAudioType}`;
    case "voiceKr":
      return `${dataUrl}/Audio/VoiceKr/${arg}.${oggAudioType}`;
    case "characterSpine": {
      const resourceName = String(arg ?? "").trim();
      if (!resourceName) return "";
      const temp = resourceName.split("/");
      let id = temp.pop()?.trim();
      if (!id) return "";
      id = id.replace(/^CharacterSpine_/i, "");
      if (id.endsWith("ND")) id = id.slice(0, -2);
      if (!id) return "";
      const filename = `${id}_spr`;
      const directory = filename.toLowerCase();
      const characterRoot = pcMode ? "02_Character_PC" : "02_Character";
      return `${dataUrl}/UIs/03_Scenario/${characterRoot}/${directory}/${filename}.skel`;
    }
    case "lobbyBg":
      return `${dataUrl}/UIs/00_Images/Bg/${arg}`;
    case "bg":
      return `${dataUrl}/${arg}.jpg`;
    case "otherSound":
      return Reflect.get(otherSoundMap, arg) || "";
    case "bgEffectImgs":
      return `${dataUrl}/UIs/03_Scenario/03_MemoryLobbies/_mxcommon/${arg}`;
    case "ui":
      return `${dataUrl}/UIs/00_Images/Scenario/${arg}`;
    case "scenarioMode":
      return `${dataUrl}/UIs/03_Scenario/05_Mode/${arg}`;
    case "scenarioScript":
      return `${dataUrl}/data/ScenarioScript/${arg}`;
    case "loadingImage":
      return `${dataUrl}/UIs/01_Common/12_Loading/${arg}`;
    case "bgEffectSounds":
      return `${dataUrl}/Audio/Sound/UI_FX_${arg}.wav`;
    case "avatar":
      return `${dataUrl}/${arg}.png`;
    case "video":
      return `${dataUrl}/${String(arg).replace(/^\/+/, "")}.mp4`;
    case "videoSound":
      return `${dataUrl}/${String(arg).replace(/^\/+/, "")}.ogg`;
    case "popupImage":
      return `${dataUrl}/UIs/03_Scenario/04_ScenarioImage/${arg}.png`;
    default:
      return "";
  }
}

/** 设置资源服务器地址。 */
export function setDataUrl(url: string): void {
  dataUrl = String(url || "").replace(/\/+$/, "");
  otherSoundMap = {
    select: `${dataUrl}/Audio/Sound/UI_Button_Touch.wav`,
    bg_underfire: `${dataUrl}/Audio/Sound/UI_FX_BG_UnderFire.wav`,
    back: `${dataUrl}/Audio/Sound/UI_Button_Back.wav`,
  };
}

/** 设置 OGG 音频的替代格式。 */
export function setOggAudioType(audioType: "mp3") {
  oggAudioType = audioType;
}

/** 设置 PC 角色 Spine 资源模式。 */
export function setPCMode(enabled: boolean): void {
  pcMode = Boolean(enabled);
}

/** 获取本体资源加载所需的其他特效音地址。 */
export function getOtherSoundUrls(): string[] {
  return Object.entries(otherSoundMap).filter(([key]) => key !== "select").map(([, url]) => url);
}

// ============================================================
// 资源预加载配置
// ============================================================
export const RESOURCE_FILES: Array<{ name: string; type: ResourcesTypes }> = [];

export const AUDIO_FILES = {
  theme12: { name: "Theme_12.ogg", type: "bgm" },
  theme142: { name: "Theme_142.ogg", type: "bgm" },
  buttonTouch: { name: "UI_Button_Touch.wav", type: "sound" },
};

// 启动加载页独立字体缓存：与剧情语言字体 StoryLocalFont 分离。
const FONT_CACHE_NAME = "bluearchive-font-cache-v1";
async function getCachedFontSource(url: string): Promise<{ source: string; objectUrl: string | null }> {
  try {
    if (typeof caches === "undefined" || typeof fetch !== "function" || typeof URL.createObjectURL !== "function") return { source: url, objectUrl: null };
    // 开发环境绕过持久缓存，避免修改字体资源后仍读取旧内容。
    if ((window as any).__BA_STORY_DEV_MODE__) return { source: url, objectUrl: null };
    const cache = await caches.open(FONT_CACHE_NAME);
    const request = new Request(url, { method: "GET", mode: "cors", credentials: "omit" });
    let response = await cache.match(request);
    if (!response) {
      response = await fetch(request, { cache: "force-cache" });
      if (!response.ok || response.type === "opaque") throw new Error("FONT_FETCH_FAILED");
      try { await cache.put(request, response.clone()); } catch {}
    }
    const blob = await response.blob();
    if (!blob.size) throw new Error("EMPTY_FONT_FILE");
    const objectUrl = URL.createObjectURL(blob);
    return { source: objectUrl, objectUrl };
  } catch {
    return { source: url, objectUrl: null };
  }
}
export async function loadCachedFontFace(family: string, url: string, descriptors: FontFaceDescriptors = {}): Promise<boolean> {
  const cached = await getCachedFontSource(url);
  const loadFace = async (source: string) => {
    const face = new FontFace(family, `url("${source}")`, { display: "swap", ...descriptors });
    const loaded = await face.load();
    document.fonts.add(loaded);
  };
  try {
    await loadFace(cached.source);
    return true;
  } catch (firstError) {
    if (cached.source === url) {
      console.error("[资源加载失败]", { url, source: "font", reason: String((firstError as Error)?.message || firstError) });
      return false;
    }
    try { await loadFace(url); return true; }
    catch (error) {
      console.error("[资源加载失败]", { url, source: "font", reason: String((error as Error)?.message || error) });
      return false;
    }
  } finally {
    if (cached.objectUrl) URL.revokeObjectURL(cached.objectUrl);
  }
}

export async function loadResources(onProgress?: (progress: number) => void) {
  const total = Object.keys(AUDIO_FILES).length;
  let completed = 0;
  const reportProgress = () => { completed++; onProgress?.(Math.min(99, Math.floor(completed / total * 100))); };
  const audioTasks = Object.entries(AUDIO_FILES).map(([key, config]) => new Promise((resolve) => {
    const url = getResourcesUrl(config.type as "bgm" | "sound", config.name);
    const format = url.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
    let settled = false;
    const finish = (loaded: boolean, audio: Howl) => {
      if (settled) return;
      settled = true;
      reportProgress();
      resolve({ key, url, loaded, audio });
    };
    // 使用 Howler 的 Web Audio 解码与播放，避免创建原生 HTMLAudioElement。
    // 部分 Android WebView（例如 Via）会把原生媒体元素暴露给系统媒体/视频工具。
    let audio: Howl;
    audio = new Howl({ src: [url], format: format ? [format] : undefined, preload: true, html5: false, onload: () => finish(true, audio), onloaderror: (_, error) => { console.error("[资源加载失败]", { url, source: "Howler preload", reason: String(error || "音频解码或加载失败") }); finish(false, audio); } });
  }));
  const audios = await Promise.all(audioTasks);
  onProgress?.(100);
  return { images: [], audios };
}

// ============================================================
// 语言与界面辅助数据
// ============================================================
export const LANGUAGE_HTML_MAP: Record<string, string> = {
  cn: "zh-CN", en: "en", kr: "ko", jp: "ja", tw: "zh-TW", th: "th",
};

export function isNightTime(date = new Date()): boolean {
  const hours = date.getHours();
  return hours >= 18 || hours < 6;
}

export function getBackgroundImage(date = new Date()): string {
  return isNightTime(date) ? "ScenarioF_Bg.png" : "Scenario_Bg.png";
}

// ============================================================
// 纯工具函数
// ============================================================
export function replaceUserNameText(value: unknown, userName: string): string {
  return String(value ?? "").replaceAll("[USERNAME]", String(userName ?? ""));
}

/** 深拷贝 JSON 兼容对象。 */
export function deepCopyObject<T>(object: T): T {
  if (typeof object !== "object") return object;
  return JSON.parse(JSON.stringify(object));
}

/** 等待指定毫秒数。 */
export function wait(milliseconds: number) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

/** 从背景特效 Excel 数据中提取特效资源名。 */
export function getEffectArray(effect: BGEffectExcelTableItem): string[] {
  const effectArray: string[] = [];
  for (const key of Object.keys(effect) as Array<keyof BGEffectExcelTableItem>) {
    const value = effect[key];
    if (key.startsWith("Effect") && typeof value === "string") effectArray.push(effect[key] as string);
  }
  return effectArray;
}

/** 判断 Spine 实例是否包含指定动画。 */
export function hasAnimation(instance: Spine, animationName: string) {
  return instance.skeleton.data.animations.some(animation => animation.name === animationName);
}
