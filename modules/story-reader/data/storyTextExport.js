import { getScenarioScriptData } from "./scenarioScripts.js";
import { parseStoryUnit } from "./storyTextParser.js";

export function makeEpisodeSelectionKey(storyId, episodeId) { return `${String(storyId)}\u0000${String(episodeId)}`; }

export function formatSpeakerParagraphs(lines, labels = {}) {
  const paragraphs = [];
  let previousSpeaker = "";
  const nonCharacterSpeakers = new Set([labels?.narrator, labels?.title, labels?.place].filter(Boolean).map((name) => String(name).trim()));
  for (const line of lines || []) {
    const body = String(line?.text || "").trim();
    if (!body || !["line", "option"].includes(line.type)) { previousSpeaker = ""; continue; }
    if (line.type === "option") { paragraphs.push(`【${body}】`); previousSpeaker = ""; continue; }
    const speaker = String(line.speaker || "").trim();
    if (!speaker || nonCharacterSpeakers.has(speaker)) {
      paragraphs.push(body);
      previousSpeaker = "";
      continue;
    }
    paragraphs.push(`${speaker === previousSpeaker ? "" : `${speaker}:`}${body}`);
    previousSpeaker = speaker;
  }
  return paragraphs.join("\n\n");
}

function parseEpisodeText({ episode, language, characterNames, labels, userName }) {
  const lines = [];
  for (const groupId of episode?.groupIds || []) {
    const data = getScenarioScriptData(groupId);
    if (!Array.isArray(data?.content)) continue;
    for (const unit of data.content) lines.push(...parseStoryUnit(unit, { language, characterNames, labels, userName }));
  }
  return formatSpeakerParagraphs(lines, labels);
}

export function buildNovelText({ selectedEpisodes, language = "cn", characterNames, labels, userName = "sensei", preface = "" }) {
  const exported = [];
  const skippedTitles = [];
  for (const item of selectedEpisodes || []) {
    const content = parseEpisodeText({ episode: item.episode, language, characterNames, labels, userName });
    if (!content.trim()) { skippedTitles.push(item.episode?.title || item.story?.title || "未命名剧情"); continue; }
    exported.push(`第${exported.length + 1}章 ${String(item.episode?.title || "未命名章节").trim()}\n\n${content}`);
  }
  const intro = String(preface || "").trim();
  const separator = "————————————————————————————————";
  const text = [intro, separator, exported.join("\n\n")].filter(Boolean).join("\n\n");
  return { text: text ? `${text}\n` : "", exportedCount: exported.length, skippedTitles };
}

export function normalizeTxtFileName(value) {
  const base = String(value || "蔚蓝档案剧情合集").trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/[. ]+$/g, "");
  return `${base || "蔚蓝档案剧情合集"}${/\.txt$/i.test(base) ? "" : ".txt"}`;
}

/** Android browser downloads are handed to the system/browser Download manager (normally /storage/emulated/0/Download). */
export function isAndroidDevice() { return typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || ""); }

/** Desktop/iOS may use a picker; Android intentionally skips it and downloads directly. */
export function requestNovelTextSaveTarget(fileName) {
  if (typeof window === "undefined" || isAndroidDevice()) return Promise.resolve(null);
  const nativeSaf = window.BAStorySAF;
  if (typeof nativeSaf?.createSaveTarget === "function" && typeof nativeSaf?.writeTextFile === "function") {
    try {
      return Promise.resolve(nativeSaf.createSaveTarget({ fileName, mimeType: "text/plain" })).then((target) => {
        if (!target) { const cancelError = new Error("已取消保存"); cancelError.name = "AbortError"; throw cancelError; }
        return { kind: "saf", nativeSaf, target };
      }).catch((error) => {
        if (error?.name === "AbortError") throw error;
        console.warn("[剧情导出] SAF 目标创建失败，将尝试浏览器保存：", error);
        return null;
      });
    } catch (error) { console.warn("[剧情导出] SAF 目标创建失败，将尝试浏览器保存：", error); }
  }
  if (window.isSecureContext && typeof window.showSaveFilePicker === "function") {
    try {
      return window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: "TXT 文本文件", accept: { "text/plain": [".txt"] } }], excludeAcceptAllOption: false })
        .then((handle) => ({ kind: "picker", handle }))
        .catch((error) => {
          if (error?.name === "AbortError") throw error;
          console.warn("[剧情导出] 系统保存选择器不可用，将尝试其他保存方式：", error);
          return null;
        });
    } catch (error) {
      if (error?.name === "AbortError") return Promise.reject(error);
      console.warn("[剧情导出] 无法打开系统保存选择器，将尝试其他保存方式：", error);
    }
  }
  return Promise.resolve(null);
}

function triggerBlobDownload(blob, fileName) {
  if (typeof navigator !== "undefined" && typeof navigator.msSaveOrOpenBlob === "function") {
    navigator.msSaveOrOpenBlob(blob, fileName);
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  anchor.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0";
  document.body.appendChild(anchor);
  try { anchor.click(); }
  finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
  }
}

/** Android: write to the public Download collection when the host provides a native bridge; otherwise invoke a normal browser download. */
export async function saveNovelTextFile(text, fileName, saveTarget = null) {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const isAndroid = /Android/i.test(ua);
  const isAndroidWebView = isAndroid && (/;\s*wv\)/i.test(ua) || /Version\/[\d.]+.*Chrome\/[\d.]+.*Mobile Safari/i.test(ua));
  const nativeSaf = typeof window !== "undefined" ? window.BAStorySAF : null;
  const payload = { fileName, mimeType: "text/plain", text, directory: "Download", relativePath: "Download/", targetPath: `/storage/emulated/0/Download/${fileName}` };

  if (isAndroid) {
    // Host apps can implement this bridge with MediaStore.Downloads + RELATIVE_PATH=Download/.
    if (typeof nativeSaf?.saveTextFile === "function") {
      await nativeSaf.saveTextFile(payload);
      return "android-native-download";
    }
    if (typeof nativeSaf?.saveToDownloads === "function") {
      await nativeSaf.saveToDownloads(payload);
      return "android-native-download";
    }
    const blob = new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" });
    triggerBlobDownload(blob, fileName);
    return isAndroidWebView ? "android-webview-download" : "android-download";
  }

  if (saveTarget?.kind === "saf") {
    await saveTarget.nativeSaf.writeTextFile({ target: saveTarget.target, ...payload });
    return "saf";
  }
  if (typeof nativeSaf?.saveTextFile === "function") {
    await nativeSaf.saveTextFile(payload);
    return "saf";
  }
  if (saveTarget?.kind === "picker" && saveTarget.handle) {
    const writable = await saveTarget.handle.createWritable();
    await writable.write(new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }));
    await writable.close();
    return "picker";
  }
  if (/iPhone|iPad|iPod/i.test(ua)) {
    try {
      if (typeof File !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function") {
        const file = new File(["\uFEFF", text], fileName, { type: "text/plain;charset=utf-8" });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: fileName }); return "shared"; }
      }
    } catch (error) { if (error?.name === "AbortError") throw error; console.warn("[剧情导出] 分享面板不可用，将尝试下载：", error); }
  }
  const blob = new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, fileName);
  return "download";
}
