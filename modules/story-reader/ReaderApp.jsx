import React, { useEffect, useState } from "react";
import { initializeDataDB } from "../../shared/data/database.ts";
import { PortableReader } from "./PortableReader.jsx";
import { StartupLoadingScreen } from "./StartupLoadingScreen.jsx";
import "./startup-loading.css";

const LANGUAGES = ["cn", "en", "kr", "jp", "tw", "th"];
const LANGUAGE_HTML = { cn: "zh-CN", en: "en", kr: "ko", jp: "ja", tw: "zh-TW", th: "th" };
const STAGE_LABELS = {
  "checking-cache": "Checking local database...",
  "checking-version": "Loading DB.manifest.json...",
  verifying: "Verifying database integrity...",
  downloading: "Downloading database...",
  decompressing: "Decompressing database...",
  indexing: "Preparing local database...",
  caching: "Saving local database...",
  ready: "Database ready",
};
function readStoredLanguage() {
  try { const stored = localStorage.getItem("ba-story-language"); return LANGUAGES.includes(stored) ? stored : "cn"; } catch { return "cn"; }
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
  const [userName] = useState(readStoredUserName);
  const [databaseState, setDatabaseState] = useState("loading");
  const [startupAssetsReady, setStartupAssetsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Checking local database...");
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_HTML[language] || "zh-CN";
    document.title = language === "en" ? "Portable Story Reader | Blue Archive" : language === "jp" ? "ストーリーリーダー | ブルーアーカイブ" : "便携式剧情阅读器 - 蔚蓝档案剧情站";
    try { localStorage.setItem("ba-story-language", language); } catch {}
    window.dispatchEvent(new CustomEvent("ba-story-language-change", { detail: language }));
  }, [language]);

  useEffect(() => {
    let alive = true;
    let lastDownloadDisplay = 0;
    setDatabaseState("loading");
    setProgress(0);
    setStatus("Checking local database...");
    setError("");
    initializeDataDB(current => {
      if (!alive) return;
      const stageStatus = STAGE_LABELS[current.stage] || "Preparing local database...";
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
      setStatus(result.stale ? "Using cached database (offline)..." : "Database ready");
      setProgress(100);
      setDatabaseState("ready");
      console.info(`[剧情阅读器] Data DB 已就绪：${result.fileCount} 个文件${result.stale ? "（使用离线缓存）" : ""}`);
    }).catch(loadError => {
      if (!alive) return;
      setStatus("Database loading failed");
      setError(String(loadError?.message || loadError || "Unknown error"));
      setDatabaseState("error");
      console.error("[剧情阅读器] Data DB 初始化失败：", loadError);
    });
    return () => { alive = false; };
  }, [retryKey]);

  if (databaseState === "ready" && startupAssetsReady) return <PortableReader language={language} userName={userName} onLanguageChange={setLanguage} />;
  return <StartupLoadingScreen progress={progress} status={status} error={databaseState === "error" ? error : ""} onRetry={() => setRetryKey(value => value + 1)} onAssetsReady={() => setStartupAssetsReady(true)} />;
}
