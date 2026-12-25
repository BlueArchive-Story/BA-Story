import React, { useEffect, useRef, useState } from "react";
import { initializeDataDB } from "../../../shared/data/database.ts";
import { PortableReader } from "./PortableReader.jsx";
import { StartupLoadingScreen } from "./StartupLoadingScreen.jsx";
import { LANGUAGE_HTML, LANGUAGE_KEYS, STARTUP_TEXTS } from "../text.js";

const STAGE_TEXT_KEYS = {
  "checking-cache": "checkingCache",
  "checking-version": "checkingVersion",
  verifying: "verifying",
  downloading: "downloading",
  decompressing: "decompressing",
  indexing: "indexing",
  caching: "caching",
  ready: "ready",
};
function readStoredLanguage() {
  try { const stored = localStorage.getItem("ba-story-language"); return LANGUAGE_KEYS.includes(stored) ? stored : "cn"; } catch { return "cn"; }
}
function readStoredUserName() {
  try { return localStorage.getItem("ba-story-user-name") || "sensei"; } catch { return "sensei"; }
}
function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
export function ReaderApp() {
  const [language, setLanguage] = useState(readStoredLanguage);
  const languageRef = useRef(language);
  languageRef.current = language;
  const startupText = STARTUP_TEXTS[language] || STARTUP_TEXTS.cn;
  const [userName] = useState(readStoredUserName);
  const [databaseState, setDatabaseState] = useState("loading");
  const [startupAssetsReady, setStartupAssetsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState(() => (STARTUP_TEXTS[readStoredLanguage()] || STARTUP_TEXTS.cn).checkingCache);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_HTML[language] || LANGUAGE_HTML.cn;
    document.title = startupText.documentTitle;
    try { localStorage.setItem("ba-story-language", language); } catch {}
    window.dispatchEvent(new CustomEvent("ba-story-language-change", { detail: language }));
  }, [language, startupText.documentTitle]);

  useEffect(() => {
    let alive = true;
    let lastDownloadDisplay = 0;
    setDatabaseState("loading");
    setProgress(0);
    setStatus((STARTUP_TEXTS[languageRef.current] || STARTUP_TEXTS.cn).checkingCache);
    setError("");
    initializeDataDB(current => {
      if (!alive) return;
      const currentText = STARTUP_TEXTS[languageRef.current] || STARTUP_TEXTS.cn;
      const stageStatus = currentText[STAGE_TEXT_KEYS[current.stage]] || currentText.indexing;
      if (current.stage === "downloading") {
        const loaded = Number(current.loaded) || 0;
        const shouldUpdateText = loaded === 0 || loaded - lastDownloadDisplay >= 512 * 1024 || (current.total && loaded >= current.total);
        if (shouldUpdateText) {
          const total = current.total ? ` / ${formatBytes(current.total)}` : "";
          setStatus(`${stageStatus} ${formatBytes(loaded)}${total}`);
          lastDownloadDisplay = loaded;
        }
      } else setStatus(stageStatus);
      setProgress(Math.min(100, Math.max(0, Number(current.progress) || 0)));
    }).then(result => {
      if (!alive) return;
      const currentText = STARTUP_TEXTS[languageRef.current] || STARTUP_TEXTS.cn;
      setStatus(result.stale ? currentText.cachedOffline : currentText.ready);
      setProgress(100);
      setDatabaseState("ready");
      console.info(`[剧情阅读器] Data DB 已就绪：${result.fileCount} 个文件${result.stale ? "（使用离线缓存）" : ""}`);
    }).catch(loadError => {
      if (!alive) return;
      const currentText = STARTUP_TEXTS[languageRef.current] || STARTUP_TEXTS.cn;
      setStatus(currentText.loadingFailed);
      setError(String(loadError?.message || loadError || currentText.unknownError));
      setDatabaseState("error");
      console.error("[剧情阅读器] Data DB 初始化失败：", loadError);
    });
    return () => { alive = false; };
  }, [retryKey]);

  if (databaseState === "ready" && startupAssetsReady) return <PortableReader language={language} userName={userName} onLanguageChange={setLanguage} />;
  return <StartupLoadingScreen language={language} progress={progress} status={status} error={databaseState === "error" ? error : ""} onRetry={() => setRetryKey(value => value + 1)} onAssetsReady={() => setStartupAssetsReady(true)} />;
}
