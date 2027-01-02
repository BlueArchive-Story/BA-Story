import type { OtherSoundsUrls, ResourcesTypes } from "./types/resources";
import type { BGEffectExcelTableItem } from "./types/excels";
import type { Spine } from "@esotericsoftware/spine-pixi-v7";
import { Howl } from "howler";

// ============================================================
// 资源配置与路径
// ============================================================
const API_BASE_URL = "https://api.bluearchive.help";

export function getApiUrl(path: string): string {
  const normalized = String(path || "").replace(/^\/+/, "");
  if (!normalized) throw new Error("API 路径不能为空。");
  return `${API_BASE_URL}/${normalized}`;
}
export let dataUrl = String(import.meta.env.VITE_BA_STORY_RESOURCE_URL || "https://res.bluearchive.help/image/ba-all-data").replace(/\/+$/, "");
const RESOURCE_CACHE_NAME = "ba-story-cache-v19-resources";
const resourceFetchPromises = new Map<string, Promise<Response>>();

/** Normalize cache-busting parameters so the same static Excel file has one persistent cache entry. */
export function getStableResourceCacheUrl(input: string | URL): string {
  const url = new URL(String(input), typeof location !== "undefined" ? location.href : "https://localhost/");
  url.hash = "";
  url.searchParams.delete("__ba_retry");
  if (url.hostname === "res.bluearchive.help" && url.pathname.startsWith("/image/ba-all-data/data/")) url.searchParams.delete("t");
  return url.href;
}

function hasValidPngHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 24) return false;
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let index = 0; index < signature.length; index++) if (bytes[index] !== signature[index]) return false;
  if (bytes[12] !== 73 || bytes[13] !== 72 || bytes[14] !== 68 || bytes[15] !== 82) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(16, false) > 0 && view.getUint32(20, false) > 0;
}

/** 只将同源、可读取且内容有效的 PNG/JSON 放入持久缓存；404/opaque/错误图片永不缓存。 */
async function isValidResourceResponse(response: Response, url: string): Promise<boolean> {
  if (!response || response.type === "opaque" || response.type === "error" || !response.ok || response.status === 206) return false;
  try {
    if (/\.png$/i.test(new URL(url).pathname)) return hasValidPngHeader(new Uint8Array(await response.clone().arrayBuffer()));
    if (/\.json$/i.test(new URL(url).pathname)) {
      const text = await response.clone().text();
      if (!text.trim()) return false;
      JSON.parse(text);
      return true;
    }
  } catch { return false; }
  return false;
}

/** PNG/JSON 使用 Cache-First；缓存项必须是有效内容，否则删除并强制重新请求。 */
export async function fetchCachedResponse(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  const request = input instanceof Request ? new Request(input, init) : new Request(String(input), init);
  if (request.method !== "GET") return fetch(request);
  const requestUrl = new URL(request.url);
  if (!/\.(png|json)$/i.test(requestUrl.pathname) || typeof location === "undefined" || requestUrl.origin !== location.origin || typeof caches === "undefined") return fetch(request);
  const cacheKey = new Request(getStableResourceCacheUrl(request.url), { method: "GET" });
  let cache: Cache;
  try { cache = await caches.open(RESOURCE_CACHE_NAME); }
  catch { return fetch(request, { cache: "no-store" }); }
  const cached = await cache.match(cacheKey).catch(() => undefined);
  if (cached && await isValidResourceResponse(cached, cacheKey.url)) return cached;
  if (cached) {
    console.warn("[资源缓存][命中无效缓存，删除并重新请求]", cacheKey.url);
    await cache.delete(cacheKey).catch(() => {});
  }
  let pending = resourceFetchPromises.get(cacheKey.url);
  if (!pending) {
    pending = (async () => {
      const response = await fetch(request, { ...init, cache: "no-store" });
      if (await isValidResourceResponse(response, cacheKey.url)) {
        try { await cache.put(cacheKey, response.clone()); }
        catch (error) { console.warn("[资源缓存][写入失败]", cacheKey.url, error); }
      } else console.warn("[资源缓存][请求失败或内容无效，不缓存]", { url: request.url, status: response.status, type: response.type });
      return response;
    })();
    resourceFetchPromises.set(cacheKey.url, pending);
  }
  try { return (await pending).clone(); }
  finally { if (resourceFetchPromises.get(cacheKey.url) === pending) resourceFetchPromises.delete(cacheKey.url); }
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

/** 先检测当前浏览器的 Ogg Vorbis 支持；旧版 iOS / 不完整 WebView 自动使用 MP3。 */
function detectAudioFileExtension(): "ogg" | "mp3" {
  if (typeof document === "undefined") return "ogg";
  try {
    const audio = document.createElement("audio");
    const support = audio.canPlayType('audio/ogg; codecs="vorbis"');
    return support === "maybe" || support === "probably" ? "ogg" : "mp3";
  } catch { return "mp3"; }
}
let audioFileExtension: "ogg" | "mp3" = detectAudioFileExtension();
let pcMode = false;
function getAudioFilePath(path: string, fallback: "ogg" | "wav" = "ogg"): string {
  const value = String(path || "").replace(/^\/+/, "");
  if (/\.(?:ogg|mp3)$/i.test(value)) return value.replace(/\.ogg$/i, `.${audioFileExtension}`);
  return `${value}.${fallback === "ogg" ? audioFileExtension : fallback}`;
}
let otherSoundMap: OtherSoundsUrls = {
  select: `${dataUrl}/Audio/Sound/UI_Button_Touch.wav`,
  bg_underfire: `${dataUrl}/Audio/Sound/UI_FX_BG_UnderFire.wav`,
  back: `${dataUrl}/Audio/Sound/UI_Button_Back.wav`,
};

/** 根据资源类型和参数生成统一资源地址。 */
export function getPublicAssetUrl(filename: string): string {
  if (!hasResourceName(filename)) return "";
  return `${import.meta.env.BASE_URL}assets/${String(filename).replace(/^\/+/, "")}`;
}

export function getOtherUIResourceUrl(filename: string): string {
  if (!hasResourceName(filename)) return "";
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

/** 资源名必须包含有效文件名；仅允许 loadingImage 的空参数作为目录前缀使用。 */
function hasResourceName(value: unknown): boolean {
  const normalized = String(value ?? "").trim().replace(/\\/g, "/").replace(/\/+$/, "");
  const filename = normalized.split("/").pop()?.trim() || "";
  return Boolean(filename) && !/^\.[^/]+$/.test(filename);
}

/** URL 的最终路径段必须是有效文件名，避免空文件名或仅扩展名的资源进入加载器。 */
export function isValidResourceUrl(input: unknown): input is string {
  if (typeof input !== "string" || !input.trim()) return false;
  try {
    const url = new URL(input.trim(), typeof location !== "undefined" ? location.href : "https://localhost/");
    const filename = decodeURIComponent(url.pathname.split("/").pop() || "").trim();
    return hasResourceName(filename);
  } catch { return false; }
}

/** CN/KR 记忆大厅语音可能尚未同步到对应服务器，属于可选资源；JP 与普通剧情语音不匹配。 */
export function isOptionalL2dVoiceUrl(input: unknown): boolean {
  if (typeof input !== "string" || !input.trim()) return false;
  try {
    const pathname = decodeURIComponent(new URL(input.trim(), typeof location !== "undefined" ? location.href : "https://localhost/").pathname);
    if (!/\/Audio\/VOC_(?:CN|KR)\//i.test(pathname)) return false;
    const filename = pathname.split("/").pop() || "";
    return /_MemorialLobby/i.test(filename) && /\.(?:ogg|mp3)$/i.test(filename);
  } catch { return false; }
}

export function getResourcesUrl(type: ResourcesTypes, arg: string, voiceLanguage: "cn" | "jp" | "kr" = "jp"): string {
  if (!hasResourceName(arg) && !(type === "loadingImage" && arg === "")) return "";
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
      const language = (["cn", "jp", "kr"] as const).includes(voiceLanguage) ? voiceLanguage : "jp";
      const voiceFilename = String(arg || "").split("/").pop()?.replace(/\.(?:ogg|mp3)$/i, "")?.replace(/^(?:JP|KR|CN)_/i, "") || "";
      const characterName = voiceFilename.match(/^(.+?)_MemorialLobby/i)?.[1] || "";
      if (!characterName || !voiceFilename) return "";
      const isChinese = language === "cn";
      const voiceDirectory = isChinese ? characterName.toLowerCase() : `${language.toUpperCase()}_${characterName}`;
      const normalizedFilename = isChinese ? voiceFilename.toLowerCase() : voiceFilename;
      return `${dataUrl}/Audio/VOC_${language.toUpperCase()}/${voiceDirectory}/${normalizedFilename}.${audioFileExtension}`;
    }
    case "l2dSpine":
      return `${dataUrl}/UIs/03_Scenario/03_MemoryLobbies/${arg}/${arg}.skel`;
    case "spineBgSC":
      return `${dataUrl}/UIs/03_Scenario/Spine/SpineBG_SC/${String(arg).replace(/^\/+/, "")}`;
    case "excel":
      return `${dataUrl}/data/${arg}?t=${Math.floor(Date.now() / 3600000)}`;
    case "bgm": {
      const path = arg.startsWith("Audio/") ? arg : `Audio/BGM/${arg}`;
      return `${dataUrl}/${getAudioFilePath(path)}`;
    }
    case "sound": {
      const path = arg.startsWith("Audio/") ? arg : `Audio/Sound/${arg}`;
      return `${dataUrl}/${/\.wav$/i.test(path) ? path : getAudioFilePath(path, "wav")}`;
    }
    case "voiceJp":
      return `${dataUrl}/Audio/VoiceJp/${getAudioFilePath(arg)}`;
    case "voiceCn":
      return `${dataUrl}/Audio/VoiceCn/${getAudioFilePath(arg)}`;
    case "voiceKr":
      return `${dataUrl}/Audio/VoiceKr/${getAudioFilePath(arg)}`;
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
      return `${dataUrl}/${getAudioFilePath(String(arg))}`;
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

/** 设置音频格式；auto 会依据当前浏览器的 Ogg Vorbis 能力自动回退到 MP3。 */
export function setOggAudioType(audioType: "ogg" | "mp3" | "auto" = "auto") {
  audioFileExtension = audioType === "auto" ? detectAudioFileExtension() : audioType;
}

/** 设置 PC 角色 Spine 资源模式。 */
export function setPCMode(enabled: boolean): void {
  pcMode = Boolean(enabled);
}

/** 获取本体资源加载所需的其他特效音地址。 */
export function getOtherSoundUrls(): string[] {
  return Object.entries(otherSoundMap).filter(([key, url]) => key !== "select" && isValidResourceUrl(url)).map(([, url]) => url);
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
  if (!isValidResourceUrl(url)) return false;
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
    if (!isValidResourceUrl(url)) { reportProgress(); resolve({ key, url, loaded: false, audio: undefined }); return; }
    const format = url.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
    let settled = false;
    let timeout = 0;
    const finish = (loaded: boolean, audio: Howl) => {
      if (settled) return;
      settled = true;
      if (timeout) window.clearTimeout(timeout);
      reportProgress();
      resolve({ key, url, loaded, audio });
    };
    // 使用 Howler 的 Web Audio 解码与播放，避免创建原生 HTMLAudioElement。
    // 部分 Android WebView（例如 Via）会把原生媒体元素暴露给系统媒体/视频工具。
    let audio: Howl;
    audio = new Howl({ src: [url], format: format ? [format] : undefined, preload: true, html5: false, onload: () => finish(true, audio), onloaderror: (_, error) => { console.error("[资源加载失败]", { url, source: "Howler preload", reason: String(error || "音频解码或加载失败") }); finish(false, audio); } });
    timeout = window.setTimeout(() => {
      console.warn("[音频预加载超时，跳过该音频]", url);
      finish(false, audio);
      try { audio.unload(); } catch {}
    }, 12000);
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
