import React, { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { Howler } from "howler";
import { watch as watchVue } from "vue";
import { useUiState } from "../story-player/stores/state";
import { getLocalizedText, TEXT } from "../../shared/texts.js";
import { LANGUAGE_HTML_MAP, MAIN_STORY_RESOURCES, dataUrl, getResourcesUrl, loadResources } from "../../shared/utils.ts";
import { getDataDBJson, initializeDataDB } from "../../shared/data/database";
import { useOrientation } from "./hooks/useOrientation";
import { useClickEffect } from "./hooks/useClickEffect";
import { Header } from "./components/Header";
import { MainStoryPanel } from "./components/MainStoryPanel.jsx";
import { MAIN_STORY_UI_TEXTS } from "../../shared/texts/mainstorytexts.js";
import { StoryCard } from "./components/StoryCard";
import { ArchivePanel } from "./components/ArchivePanel";
import { AffinityStoryPanel } from "./components/AffinityStoryPanel";
import { getCostumeCollectionBackgroundUrl, loadCostumeExcel } from "./stories/AffinityStories.ts";
import { WORK_STORY_PAGES_BY_PAGE } from "./stories/WorkStories.js";
import { EVENT_STORY_PAGES_BY_PAGE } from "./stories/EventStories.js";
import { OrientationOverlay } from "./components/OrientationOverlay";
import { StoryListPanel } from "./components/StoryListPanel";
import { StoryDetailPanel } from "./components/StoryDetailPanel";
import { StoryInfoModal } from "./components/StoryInfoModal";
import { CLUB_STORY_PAGES } from "./stories/ClubStories.js";
import { MINI_STORY_PAGES } from "./stories/MiniStories.js";
import { ArrowLeft } from "lucide-react";
import { LoadingNowAnimation, preloadLoadingNowAssets } from "./components/LoadingNowAnimation";
import { preloadImageResource } from "./utils/preloadResource.ts";

const AffinityStudentStoryPanel = lazy(() => import("./components/AffinityStudentStoryPanel").then(module => ({ default: module.AffinityStudentStoryPanel })));
const StoryPlayer = lazy(() => import("./components/StoryPlayerHost"));

// 启动和切换界面语言时，按需加载 public/font 中对应的本地字体。
const LOCAL_LANGUAGE_FONTS = { cn: "FZLanTingYuanS-B-GB.otf", en: "NotoSansTC-Bold.otf", kr: "NotoSansTC-Bold.otf", jp: "ShinMGoUpr-DeBold.otf", tw: "NotoSansTC-Bold.otf", th: "NotoSansTC-Bold.otf" };
const LOADING_AVATAR_URLS = [
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar1.c18ce793.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar2.916294c1.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar3.5e643647.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar4.be61bf91.png",
];
const LOADING_AVATAR_LOCAL_URLS = [
  `${import.meta.env.BASE_URL}loading/avatar1.c18ce793.png`,
  `${import.meta.env.BASE_URL}loading/avatar2.916294c1.png`,
  `${import.meta.env.BASE_URL}loading/avatar3.5e643647.png`,
  `${import.meta.env.BASE_URL}loading/avatar4.be61bf91.png`,
];
const LOADING_BACKGROUND_URLS = [
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/loading_bg_pc.ba246778.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/loading_bg_sp.07a2330c.png",
];
const LOADING_BACKGROUND_LOCAL_URLS = [
  `${import.meta.env.BASE_URL}loading/loading_bg_pc.ba246778.png`,
  `${import.meta.env.BASE_URL}loading/loading_bg_sp.07a2330c.png`,
];
const STARTUP_TITLE_FONT_URL = "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/TVPS-Vain-Capital-2.cca90a05.ttf";
const STARTUP_TITLE_FONT_LOCAL_URL = `${import.meta.env.BASE_URL}font/TVPS-Vain-Capital-2.cca90a05.ttf`;
async function loadStartupTitleFont() {
  const loadFont = (url, timeoutMs = 7000) => new Promise(resolve => {
    if (typeof FontFace === "undefined" || !document.fonts) {
      resolve(false);
      return;
    }
    let settled = false;
    const timeout = window.setTimeout(() => {
      settled = true;
      resolve(false);
    }, timeoutMs);
    new FontFace("TVPS-Vain-Capital-2", `url("${url}")`, { display: "swap" }).load().then(face => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      document.fonts.add(face);
      resolve(true);
    }).catch(() => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      resolve(false);
    });
  });
  if (await loadFont(STARTUP_TITLE_FONT_URL)) return true;
  console.warn(`[启动字体远程加载失败，使用本地资源] ${STARTUP_TITLE_FONT_URL}`);
  const localUrl = new URL(STARTUP_TITLE_FONT_LOCAL_URL, document.baseURI).href;
  const localLoaded = await loadFont(localUrl);
  if (!localLoaded) console.warn(`[启动字体本地加载失败] ${localUrl}`);
  return localLoaded;
}
let languageFontRequestId = 0;
function clearLocalStoryFont() {
  if (typeof document === "undefined") return;
  if (document.fonts) for (const face of Array.from(document.fonts)) if (face.family === "StoryLocalFont") document.fonts.delete(face);
  document.documentElement.classList.remove("local-font-loaded");
}
async function loadLocalLanguageFont(language) {
  const requestId = ++languageFontRequestId;
  const filename = LOCAL_LANGUAGE_FONTS[language] || "";
  if (!filename) { clearLocalStoryFont(); return; }
  if (typeof document === "undefined" || typeof FontFace === "undefined" || !document.fonts) return;
  const fontUrl = new URL(`./font/${filename}`, document.baseURI).href;
  try {
    const loadTask = new FontFace("StoryLocalFont", `url("${fontUrl}")`, { display: "swap" }).load();
    const timeoutTask = new Promise((_, reject) => window.setTimeout(() => reject(new Error("字体加载超时，改用系统字体。")), 6500));
    const loadedFace = await Promise.race([loadTask, timeoutTask]);
    if (requestId !== languageFontRequestId) return;
    clearLocalStoryFont();
    document.fonts.add(loadedFace);
    document.documentElement.classList.add("local-font-loaded");
  } catch (error) {
    if (requestId !== languageFontRequestId) return;
    clearLocalStoryFont();
    console.warn(`[本地字体加载失败] ${language}: ${fontUrl}`, error);
  }
}

export function App({ active = true } = {}) {
  const [activeMain, setActiveMain] = useState(1);
  const [mainStorySeries, setMainStorySeries] = useState(1);
  const [selected, setSelected] = useState("");
  const [language, setLanguageState] = useState(() => {
    try { const value = localStorage.getItem("ba-story-language"); return ["cn", "en", "kr", "jp", "tw", "th"].includes(value) ? value : "cn"; } catch { return "cn"; }
  });
  const setLanguage = (value) => {
    const next = ["cn", "en", "kr", "jp", "tw", "th"].includes(value) ? value : "cn";
    setLanguageState(next);
    try { localStorage.setItem("ba-story-language", next); } catch {}
    window.dispatchEvent(new CustomEvent("ba-story-language-change", { detail: next }));
  };
  const [voiceLanguage, setVoiceLanguageState] = useState(() => {
    try { const value = localStorage.getItem("ba-story-voice-language"); return ["cn", "jp", "kr"].includes(value) ? value : "jp"; } catch { return "jp"; }
  });
  const [userName, setUserNameState] = useState(() => {
    try { return localStorage.getItem("ba-story-user-name") || "sensei"; } catch { return "sensei"; }
  });
  const effectiveUserName = userName;
  const setVoiceLanguage = (value) => {
    const next = ["cn", "jp", "kr"].includes(value) ? value : "jp";
    setVoiceLanguageState(next);
    try { localStorage.setItem("ba-story-voice-language", next); } catch {}
    window.dispatchEvent(new CustomEvent("ba-story-voice-language-change", { detail: next }));
  };
  const setUserName = (value) => {
    setUserNameState(value);
    try { localStorage.setItem("ba-story-user-name", value); } catch {}
    window.dispatchEvent(new CustomEvent("ba-story-user-name-change", { detail: value }));
  };
  const loadAndPlayEpisode = async (story, episode, groupIndex = 0) => {
    const groupIds = Array.isArray(episode?.GroupIds) && episode.GroupIds.length ? episode.GroupIds : [episode?.GroupId];
    const groupId = Number(groupIds[groupIndex]);
    const requestId = ++storyLoadRequestRef.current;
    setStoryLoading(true);
    setStoryLoadError("");
    setFailedStorySelection({ story, episode, groupIndex });
    setLoadedStoryData(null);
    if (!Number.isInteger(groupId) || groupId === 0) {
      setStoryLoadError((TEXT[language] || TEXT.cn).storyLoadMissingGroupId);
      setStoryLoading(false);
      if (pendingPlayerSegmentTransitionRef.current) window.dispatchEvent(new CustomEvent("ba-story-player-segment-ready"));
      return;
    }
    try {
      const data = getDataDBJson(`ScenarioScript/${groupId}.json`);
      if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data.content) || data.content.length === 0) throw new Error("INVALID_STORY_DATA");
      if (requestId !== storyLoadRequestRef.current) return;
      setLoadedStoryData(data);
      setPlayerResourcesLoading(true);
      setPlayingStorySelection({ story, episode, groupIndex, groupCount: groupIds.length });
    } catch (error) {
      if (requestId === storyLoadRequestRef.current) {
        const messages = TEXT[language] || TEXT.cn;
        const detail = error?.message === "INVALID_STORY_DATA" ? messages.storyLoadInvalidData : (error?.message || messages.storyLoadInvalidData);
        setStoryLoadError(messages.storyLoadFailed.replace("{groupId}", String(groupId)).replace("{error}", detail));
        setPlayerResourcesLoading(false);
        if (pendingPlayerSegmentTransitionRef.current) window.dispatchEvent(new CustomEvent("ba-story-player-segment-ready"));
      }
    } finally {
      if (requestId === storyLoadRequestRef.current) setStoryLoading(false);
    }
  };
  const [resourcesReady, setResourcesReady] = useState(false);
  const [mainResourcesLoaded, setMainResourcesLoaded] = useState(false);
  const [loadingVisualsReady, setLoadingVisualsReady] = useState(false);
  const [fontReady, setFontReady] = useState(false);
  const [playerResourcesLoading, setPlayerResourcesLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingComplete, setLoadingComplete] = useState(false);
  const [dataDBReady, setDataDBReady] = useState(false);
  const [dataDBError, setDataDBError] = useState("");
  const [databaseRetryCount, setDatabaseRetryCount] = useState(0);
  const [dataDBLoadingText, setDataDBLoadingText] = useState("Loading fonts...");
  const [loadingAvatarIndex, setLoadingAvatarIndex] = useState(0);
  const [loadingAvatarUrls, setLoadingAvatarUrls] = useState(LOADING_AVATAR_URLS);
  const [loadingBackgroundUrls, setLoadingBackgroundUrls] = useState(LOADING_BACKGROUND_URLS);
  const loadingAvatarRef = useRef(null);
  const startupFontsReadyRef = useRef(false);
  const loadingProgressPartsRef = useRef({ database: 0, audio: 0, critical: 0, font: 0 });
  const dataDBLoadedDisplayRef = useRef(0);
  const publishLoadingProgress = () => {
    const parts = loadingProgressPartsRef.current;
    const startupAssets = parts.critical * 0.70 + parts.audio * 0.30;
    const overall = parts.font * 0.08 + startupAssets * 0.22 + parts.database * 0.70;
    setLoadingProgress(Math.min(99, Math.max(0, Math.floor(overall))));
  };
  const bgImage = "./assets/Growth_Bg.png";
  const [sceneEntering, setSceneEntering] = useState(false);
  const [sceneEntryKey, setSceneEntryKey] = useState(0);
  const [groupStoryOpen, setGroupStoryOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [affinityStoryOpen, setAffinityStoryOpen] = useState(false);
  const [selectedAffinityStudent, setSelectedAffinityStudent] = useState(null);
  const [workStoryOpen, setWorkStoryOpen] = useState(false);
  const [eventStoryOpen, setEventStoryOpen] = useState(false);
  const [mainStoryOpen, setMainStoryOpen] = useState(false);
  const [workDetailOpen, setWorkDetailOpen] = useState(false);
  const [selectedWorkStory, setSelectedWorkStory] = useState(null);
  const [miniStoryMode, setMiniStoryMode] = useState(false);
  const [clubDetailOpen, setClubDetailOpen] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [storyInfoSelection, setStoryInfoSelection] = useState(null);
  const [playingStorySelection, setPlayingStorySelection] = useState(null);
  const playingStorySelectionRef = useRef(null);
  playingStorySelectionRef.current = playingStorySelection;
  const pendingPlayerSegmentTransitionRef = useRef(false);
  const [playerSegmentTransition, setPlayerSegmentTransition] = useState(false);
  const [isFinalVolumeScene, setIsFinalVolumeScene] = useState(false);
  const [loadedStoryData, setLoadedStoryData] = useState(null);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyLoadError, setStoryLoadError] = useState("");
  const [failedStorySelection, setFailedStorySelection] = useState(null);
  const storyLoadRequestRef = useRef(0);
  const detailTransitionLock = useRef(false);
  const workDetailTransitionLock = useRef(false);
  const affinityStudentTransitionLock = useRef(false);
  const [storyTransitionPending, setStoryTransitionPending] = useState(false);
  const [blackout, setBlackout] = useState("");
  const [scenePreloading, setScenePreloading] = useState(false);
  const [storyPageIndex, setStoryPageIndex] = useState(0);
  const [affinityPageCount, setAffinityPageCount] = useState(1);
  const [flipPhase, setFlipPhase] = useState("");
  const [flipDirection, setFlipDirection] = useState("next");
  const pageFlipTimer = useRef(null);
  const sceneTransitionTimer = useRef(null);
  const sceneEntryTimerRef = useRef(null);
  const blackoutTransitionTokenRef = useRef(0);
  const storyPlayerExitTimerRef = useRef(null);
  const storyPlayerExitLockRef = useRef(false);
  const playerVisualTransitionRef = useRef(false);
  const pendingPlayerExitEventRef = useRef(null);
  const finalVolumeAudioRef = useRef(null);
  const menuBgmTransitionTimerRef = useRef(null);
  const menuBgmTransitionTokenRef = useRef(0);


  useEffect(() => {
    const fadeOutPlayerCover = () => {
      if (storyPlayerExitTimerRef.current) window.clearTimeout(storyPlayerExitTimerRef.current);
      setBlackout("player-fade");
      storyPlayerExitTimerRef.current = window.setTimeout(() => {
        setBlackout("");
        storyPlayerExitLockRef.current = false;
        storyPlayerExitTimerRef.current = null;
      }, 240);
    };
    const handleSegmentReady = () => {
      if (!pendingPlayerSegmentTransitionRef.current) return;
      pendingPlayerSegmentTransitionRef.current = false;
      setPlayerSegmentTransition(false);
      fadeOutPlayerCover();
    };
    const handleStoryPlayerExit = (event) => {
      // #nextepisode 标题栏尚未完全淡出/卸载时，暂存退出请求，避免提前切走。
      if (playerVisualTransitionRef.current) {
        pendingPlayerExitEventRef.current = event;
        return;
      }
      if (storyPlayerExitLockRef.current) return;
      const currentSelection = playingStorySelectionRef.current;
      const nextGroupIndex = (currentSelection?.groupIndex || 0) + 1;
      const skipRemainingSegments = Boolean(event?.detail?.skipRemainingSegments);
      const hasNextSegment = Boolean(!skipRemainingSegments && currentSelection && nextGroupIndex < (currentSelection.groupCount || 1));
      storyPlayerExitLockRef.current = true;
      pendingPlayerSegmentTransitionRef.current = hasNextSegment;
      setPlayerSegmentTransition(hasNextSegment);
      storyLoadRequestRef.current += 1;
      setStoryLoading(false);
      setPlayerResourcesLoading(false);
      Howler.stop();
      if (storyPlayerExitTimerRef.current) window.clearTimeout(storyPlayerExitTimerRef.current);
      setBlackout("player-cover");
      storyPlayerExitTimerRef.current = window.setTimeout(() => {
        setLoadedStoryData(null);
        setFailedStorySelection(null);
        setStoryLoadError("");
        storyPlayerExitTimerRef.current = null;
        if (hasNextSegment) {
          // 保持 playingStorySelection 非空，防止菜单 BGM 在分段续播时短暂恢复；黑幕下直接加载下一组。
          void loadAndPlayEpisode(currentSelection.story, currentSelection.episode, nextGroupIndex);
          return;
        }
        setPlayingStorySelection(null);
        pendingPlayerSegmentTransitionRef.current = false;
        setPlayerSegmentTransition(false);
        fadeOutPlayerCover();
      }, 420);
    };
    const handlePlayerVisualTransition = (event) => {
      playerVisualTransitionRef.current = Boolean(event?.detail?.active);
      if (!playerVisualTransitionRef.current && pendingPlayerExitEventRef.current) {
        const pendingExitEvent = pendingPlayerExitEventRef.current;
        pendingPlayerExitEventRef.current = null;
        handleStoryPlayerExit(pendingExitEvent);
      }
    };
    window.addEventListener("ba-story-player-exit", handleStoryPlayerExit);
    window.addEventListener("ba-story-player-segment-ready", handleSegmentReady);
    window.addEventListener("ba-story-player-visual-transition", handlePlayerVisualTransition);
    return () => {
      window.removeEventListener("ba-story-player-exit", handleStoryPlayerExit);
      window.removeEventListener("ba-story-player-segment-ready", handleSegmentReady);
      window.removeEventListener("ba-story-player-visual-transition", handlePlayerVisualTransition);
      pendingPlayerExitEventRef.current = null;
      playerVisualTransitionRef.current = false;
      if (storyPlayerExitTimerRef.current) window.clearTimeout(storyPlayerExitTimerRef.current);
    };
  }, [language]);

  useEffect(() => {
    const onLanguageChange = (event) => {
      const value = event.detail;
      if (["cn", "en", "kr", "jp", "tw", "th"].includes(value)) {
        setLanguageState(value);
        try { localStorage.setItem("ba-story-language", value); } catch {}
      }
    };
    const onVoiceLanguageChange = (event) => {
      const value = event.detail;
      if (["cn", "jp", "kr"].includes(value)) {
        setVoiceLanguageState(value);
        try { localStorage.setItem("ba-story-voice-language", value); } catch {}
      }
    };
    const onUserNameChange = (event) => {
      const value = String(event.detail ?? "");
      setUserNameState(value);
      try { localStorage.setItem("ba-story-user-name", value); } catch {}
    };
    window.addEventListener("ba-story-language-change", onLanguageChange);
    window.addEventListener("ba-story-voice-language-change", onVoiceLanguageChange);
    window.addEventListener("ba-story-user-name-change", onUserNameChange);
    return () => {
      window.removeEventListener("ba-story-language-change", onLanguageChange);
      window.removeEventListener("ba-story-voice-language-change", onVoiceLanguageChange);
      window.removeEventListener("ba-story-user-name-change", onUserNameChange);
    };
  }, []);

  const { portrait, isMobile, showRotatePrompt, enterLandscape, orientationError, orientationBusy, dismissOrientationError } = useOrientation();
  // 启动阶段必须先完整显示加载进度页；只有资源与字体都就绪后，才允许出现横屏提示。
  const startupReady = resourcesReady && loadingComplete;
  const shouldShowOrientationOverlay = startupReady && isMobile && portrait;
  const t = TEXT[language];
  const audioRef = useRef(null);
  const buttonTouchAudioRef = useRef(null);
  const menuBgmBlockedRef = useRef(false);
  const uiState = useUiState();
  const getAudioLevels = () => {
    const current = uiState.volume.value;
    const normalize = value => {
      const numeric = Number(value ?? 1);
      return Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : 1;
    };
    return {
      master: normalize(current.masterVolume),
      bgm: normalize(current.bgmVolume),
      sfx: normalize(current.sfxVolume),
    };
  };
  const applyLobbyAudioSettings = () => {
    const levels = getAudioLevels();
    Howler.volume(levels.master);
    audioRef.current?.volume?.(levels.bgm);
    finalVolumeAudioRef.current?.volume?.(levels.bgm);
    buttonTouchAudioRef.current?.volume?.(levels.sfx);
  };

  useEffect(() => {
    const stopWatching = watchVue(
      () => ({ ...uiState.volume.value }),
      applyLobbyAudioSettings,
      { deep: true, immediate: true }
    );
    return () => stopWatching();
  }, []);

  const transitionMenuBgm = (mode, duration = 1500) => {
    const mainAudio = audioRef.current;
    const finalAudio = finalVolumeAudioRef.current;
    const targetAudio = mode === "final" ? finalAudio : mainAudio;
    const sourceAudio = mode === "final" ? mainAudio : finalAudio;
    if (!targetAudio) return;
    const bgmVolume = getAudioLevels().bgm;
    applyLobbyAudioSettings();
    if (menuBgmTransitionTimerRef.current) window.clearTimeout(menuBgmTransitionTimerRef.current);
    const token = ++menuBgmTransitionTokenRef.current;
    const sourcePlaying = Boolean(sourceAudio?.playing?.());
    const targetPlaying = Boolean(targetAudio.playing?.());
    if (!sourcePlaying) {
      targetAudio.volume(bgmVolume);
      if (!targetPlaying) targetAudio.play();
      return;
    }
    const sourceVolume = Number(sourceAudio.volume?.() ?? 1);
    const targetVolume = targetPlaying ? Number(targetAudio.volume?.() ?? 0) : 0;
    targetAudio.loop(true);
    if (!targetPlaying) {
      targetAudio.volume(0);
      targetAudio.play();
    }
    targetAudio.fade(targetVolume, bgmVolume, duration);
    sourceAudio.fade(sourceVolume, 0, duration);
    menuBgmTransitionTimerRef.current = window.setTimeout(() => {
      if (token !== menuBgmTransitionTokenRef.current) return;
      sourceAudio.stop();
      sourceAudio.volume(bgmVolume);
      targetAudio.volume(getAudioLevels().bgm);
      menuBgmTransitionTimerRef.current = null;
    }, duration + 80);
  };

  // 全局点击特效（蔚蓝档案光环粒子：横屏显示；竖屏模式或出现横屏提示遮罩时不触发、不显示）
  useClickEffect(showRotatePrompt || (isMobile && portrait));

  const stopMenuBgmOnly = () => {
    menuBgmBlockedRef.current = true;
    if (menuBgmTransitionTimerRef.current) window.clearTimeout(menuBgmTransitionTimerRef.current);
    menuBgmTransitionTimerRef.current = null;
    menuBgmTransitionTokenRef.current += 1;
    audioRef.current?.stop?.();
    finalVolumeAudioRef.current?.stop?.();
  };

  const stopMenuAudio = () => {
    stopMenuBgmOnly();
    buttonTouchAudioRef.current?.stop?.();
    // 手动切换场景前停止残留的剧情音频；剧情播放状态 effect 只停止菜单 BGM，避免杀掉按钮点击音效。
    Howler.stop();
    applyLobbyAudioSettings();
  };

  // 卡片点击音效播放函数
  const playButtonTouchSound = () => {
    try {
      if (!buttonTouchAudioRef.current) return;
      buttonTouchAudioRef.current.volume(getAudioLevels().sfx);
      buttonTouchAudioRef.current.stop();
      buttonTouchAudioRef.current.play();
    } catch {
      // 容错处理
    }
  };

  // 使用 useLayoutEffect 在首帧绘制前启动 GSAP，避免加载角色先静止显示一帧再跳动。
  useLayoutEffect(() => {
    if (!loadingVisualsReady || (loadingComplete && resourcesReady) || !loadingAvatarRef.current) return;
    let skipRepeat = false;
    const tween = gsap.from(loadingAvatarRef.current, {
      y: -30,
      duration: 0.5,
      ease: "power1.in",
      repeat: -1,
      yoyo: true,
      onRepeat: () => {
        if (skipRepeat) {
          skipRepeat = false;
          return;
        }
        skipRepeat = true;
        setLoadingAvatarIndex((current) => {
          let next;
          do { next = Math.floor(Math.random() * 4); } while (next === current);
          return next;
        });
      },
    });
    return () => tween.kill();
  }, [loadingVisualsReady, loadingComplete, resourcesReady]);

  // 启动阶段严格分三步：字体 -> 加载动画图片/背景与音频 -> Data DB。
  // 语言切换时仍动态替换语言字体，但启动标题字体仅在首次阶段加载一次。
  useEffect(() => {
    let alive = true;
    window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase("正在初始化剧情主页字体");
    const isStartupFontPhase = !startupFontsReadyRef.current;
    if (isStartupFontPhase) {
      setFontReady(false);
      setDataDBLoadingText("Loading fonts...");
      loadingProgressPartsRef.current.font = 0;
      publishLoadingProgress();
    }
    const fontTasks = [loadLocalLanguageFont(language)];
    if (isStartupFontPhase) fontTasks.push(loadStartupTitleFont());
    void Promise.all(fontTasks).then(async () => {
      if (typeof document !== "undefined" && document.fonts?.ready) await Promise.race([document.fonts.ready.catch(() => {}), new Promise(resolve => window.setTimeout(resolve, 3000))]);
      if (!alive || !isStartupFontPhase || startupFontsReadyRef.current) return;
      startupFontsReadyRef.current = true;
      window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase("正在加载 Arona 动画与背景资源");
      loadingProgressPartsRef.current.font = 100;
      publishLoadingProgress();
      setFontReady(true);
    });
    return () => { alive = false; };
  }, [language]);

  // 第二阶段：仅预加载启动画面可见图形（头像、背景、LoadingNow 精灵与关键 UI 图标）；音频延后到主界面就绪后后台加载。
  // CSS 背景和头像 src 在图片预加载完成前保持禁用，避免浏览器提前发起请求。
  useEffect(() => {
    if (!fontReady || mainResourcesLoaded) return;
    window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase("正在加载 Arona 动画与背景资源");
    let alive = true;
    setLoadingVisualsReady(false);
    setMainResourcesLoaded(false);
    setDataDBLoadingText("Loading Arona animation and background...");
    loadingProgressPartsRef.current.audio = 0;
    loadingProgressPartsRef.current.critical = 0;
    publishLoadingProgress();
    const assetBase = import.meta.env.BASE_URL;
    const startupImages = [
      ...LOADING_AVATAR_URLS.map((url, index) => ({ url, fallbackUrl: LOADING_AVATAR_LOCAL_URLS[index], type: "avatar", index })),
      ...LOADING_BACKGROUND_URLS.map((url, index) => ({ url, fallbackUrl: LOADING_BACKGROUND_LOCAL_URLS[index], type: "background", index })),
      ...["Common_Icon_ZoomChar.png?v=2", "Common_Skip_Icon.png", "Common_UIHide_Icon.png", "Common_UIHide_Icon2.png", "Common_Btn_Blue.png", "Common_Btn_Gray.png"].map(name => ({ url: `${assetBase}assets/${name}`, fallbackUrl: "", type: "asset" })),
    ];
    let criticalDone = 0;
    const criticalTotal = startupImages.length + 1;
    const reportCritical = () => {
      criticalDone++;
      if (alive) {
        loadingProgressPartsRef.current.critical = criticalDone / criticalTotal * 100;
        publishLoadingProgress();
      }
    };
    const startupImagesReady = Promise.all(startupImages.map(async asset => {
      let resolvedUrl = asset.url;
      const loaded = await preloadImageResource(asset.url, 7000);
      if (!loaded && asset.fallbackUrl) {
        console.warn(`[启动图片远程加载失败，使用本地资源] ${asset.url}`);
        resolvedUrl = asset.fallbackUrl;
        const fallbackLoaded = await preloadImageResource(asset.fallbackUrl, 7000);
        if (!fallbackLoaded) console.warn(`[启动图片本地加载失败] ${asset.fallbackUrl}`);
      } else if (!loaded) {
        console.warn(`[启动图片预加载失败] ${asset.url}`);
      }
      reportCritical();
      return { ...asset, resolvedUrl };
    })).then(resolvedImages => {
      if (alive) {
        setLoadingAvatarUrls(resolvedImages.filter(asset => asset.type === "avatar").sort((a, b) => a.index - b.index).map(asset => asset.resolvedUrl));
        setLoadingBackgroundUrls(resolvedImages.filter(asset => asset.type === "background").sort((a, b) => a.index - b.index).map(asset => asset.resolvedUrl));
      }
      return resolvedImages;
    });
    const aronaSpritesReady = preloadLoadingNowAssets().then(images => {
      const loaded = Object.values(images || {}).every(image => image?.complete && image?.naturalWidth > 0);
      if (!loaded) console.warn("[Arona LoadingNow] 部分动画精灵加载失败");
      reportCritical();
      return loaded;
    }).catch(error => {
      console.warn("[Arona LoadingNow] 动画精灵预加载异常：", error);
      reportCritical();
      return false;
    });
    // 可见图片决定主界面能否启动；音频改为主界面与数据库就绪后的后台任务，避免
    // WebAudio 不可用或媒体解码卡住时让整个站点停留在加载页。
    Promise.all([startupImagesReady, aronaSpritesReady]).then(() => {
      if (!alive) return;
      loadingProgressPartsRef.current.critical = 100;
      publishLoadingProgress();
      setLoadingVisualsReady(true);
      setMainResourcesLoaded(true);
    }).catch(error => {
      if (!alive) return;
      console.warn("启动画面资源预加载异常，使用基础界面继续启动：", error);
      setLoadingVisualsReady(true);
      setMainResourcesLoaded(true);
    });
    return () => { alive = false; };
  }, [fontReady, mainResourcesLoaded]);

  // 最后阶段才请求 DB.manifest.json / DB；失败后提供可见重试入口，避免页面永久停留在无反馈的加载状态。
  useEffect(() => {
    if (!fontReady || !mainResourcesLoaded) return;
    window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase("正在初始化剧情数据库");
    let alive = true;
    setDataDBReady(false);
    setDataDBError("");
    setDataDBLoadingText("Checking local database...");
    loadingProgressPartsRef.current.database = 0;
    dataDBLoadedDisplayRef.current = 0;
    publishLoadingProgress();
    const formatBytes = value => {
      const bytes = Number(value) || 0;
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    };
    const stageLabels = {
      "checking-cache": "Checking local database...",
      "checking-version": "Loading DB.manifest.json...",
      verifying: "Verifying database integrity...",
      downloading: "Downloading database...",
      decompressing: "Decompressing database...",
      indexing: "Preparing local database...",
      caching: "Saving local database...",
      ready: "Database ready",
    };
    initializeDataDB(progress => {
      if (!alive) return;
      window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase(`剧情数据库：${stageLabels[progress.stage] || "处理中"}（${Math.floor(Number(progress.progress) || 0)}%）`);
      loadingProgressPartsRef.current.database = progress.progress;
      if (progress.stage === "downloading") {
        const loaded = Number(progress.loaded) || 0;
        const shouldUpdateText = loaded === 0 || loaded - dataDBLoadedDisplayRef.current >= 512 * 1024 || (progress.total && loaded >= progress.total);
        if (shouldUpdateText) {
          const transferred = formatBytes(loaded);
          const total = progress.total ? ` / ${formatBytes(progress.total)}` : "";
          setDataDBLoadingText(`Downloading database... ${transferred}${total}`);
          dataDBLoadedDisplayRef.current = loaded;
        }
      } else setDataDBLoadingText(stageLabels[progress.stage] || "Preparing database...");
      publishLoadingProgress();
    }).then(status => {
      if (!alive) return;
      loadingProgressPartsRef.current.database = 100;
      publishLoadingProgress();
      setDataDBReady(true);
      window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase("剧情数据已就绪");
      setDataDBLoadingText(status.stale ? "Using cached database (offline)..." : "Database ready");
      console.info(`[Data DB] 已就绪：${status.fileCount} 个 JSON；普通 JSON SHA-256=${status.mainHash}；ScenarioScript SHA-256=${status.scenarioHash}${status.cached ? "（本地缓存）" : "（刚刚更新）"}${status.stale ? "；当前使用离线旧版本" : ""}`);
    }).catch(error => {
      if (!alive) return;
      const detail = String(error?.message || error || "Unknown error");
      setDataDBError(detail);
      window.__BA_STORY_DIAGNOSTICS__ && window.__BA_STORY_DIAGNOSTICS__.setPhase("剧情数据库初始化失败（页面已显示重试入口）");
      setDataDBLoadingText("Database loading failed");
      console.error("剧情数据库启动失败：", error);
    });
    return () => { alive = false; };
  }, [fontReady, mainResourcesLoaded, databaseRetryCount]);

  useEffect(() => {
    if (!mainResourcesLoaded || !fontReady || !dataDBReady) return;
    setLoadingProgress(100);
    setLoadingComplete(true);
    setResourcesReady(true);
  }, [mainResourcesLoaded, fontReady, dataDBReady]);

  // 音频不再阻塞首屏/数据库；微型屏设备默认关闭大厅 BGM 预加载以节省解码内存。
  useEffect(() => {
    if (!resourcesReady) return undefined;
    let alive = true;
    if (Math.min(window.innerWidth || 0, window.innerHeight || 0) < 220) {
      console.info("[Audio] 检测到微型屏视口，跳过大厅音频预加载以节省内存。");
      return undefined;
    }
    void loadResources().then(loadedRes => {
      if (!alive) return;
      const themeAudio = loadedRes?.audios?.find(item => item.key === "theme12")?.audio;
      const finalVolumeAudio = loadedRes?.audios?.find(item => item.key === "theme142")?.audio;
      const buttonTouchAudio = loadedRes?.audios?.find(item => item.key === "buttonTouch")?.audio;
      if (themeAudio) { themeAudio.loop(true); audioRef.current = themeAudio; }
      if (finalVolumeAudio) { finalVolumeAudio.loop(true); finalVolumeAudioRef.current = finalVolumeAudio; }
      if (buttonTouchAudio) buttonTouchAudioRef.current = buttonTouchAudio;
      applyLobbyAudioSettings();
    }).catch(error => console.warn("大厅音频后台加载失败，继续以静音模式运行：", error));
    return () => { alive = false; };
  }, [resourcesReady]);

  // 页面标题只标识站点；菜单音频统一由 Web Audio 播放，避免原生媒体元素把页面标题用作系统播放器标题。
  useEffect(() => {
    document.documentElement.lang = LANGUAGE_HTML_MAP[language] || "en";
    document.title = "蔚蓝档案剧情站";
  }, [language]);

  // 背景音乐播放控制：
  // 电脑端（非移动端）：无论窗口长宽比如何，均应正常播放音乐；
  // 移动端：横屏时播放，竖屏（展示横屏旋转提示时）暂停音乐。
  useEffect(() => {
    if (!resourcesReady) return;
    if (playingStorySelection) {
      stopMenuBgmOnly();
      return;
    }
    menuBgmBlockedRef.current = false;
    const shouldPlayBgm = !menuBgmBlockedRef.current && (!isMobile || !portrait);
    if (shouldPlayBgm) {
      transitionMenuBgm(isFinalVolumeScene ? "final" : "main");
    } else {
      if (menuBgmTransitionTimerRef.current) window.clearTimeout(menuBgmTransitionTimerRef.current);
      menuBgmTransitionTimerRef.current = null;
      menuBgmTransitionTokenRef.current += 1;
      audioRef.current?.pause?.();
      finalVolumeAudioRef.current?.pause?.();
    }
  }, [portrait, isMobile, resourcesReady, playingStorySelection, isFinalVolumeScene]);

  // 组件卸载时释放音频
  useEffect(() => {
    return () => {
      audioRef.current?.unload?.();
      audioRef.current = null;
      finalVolumeAudioRef.current?.unload?.();
      finalVolumeAudioRef.current = null;
      buttonTouchAudioRef.current?.unload?.();
      buttonTouchAudioRef.current = null;
      if (pageFlipTimer.current) window.clearTimeout(pageFlipTimer.current);
      blackoutTransitionTokenRef.current += 1;
      if (sceneTransitionTimer.current) window.clearTimeout(sceneTransitionTimer.current);
      if (sceneEntryTimerRef.current) window.clearTimeout(sceneEntryTimerRef.current);
      if (storyPlayerExitTimerRef.current) window.clearTimeout(storyPlayerExitTimerRef.current);
      if (menuBgmTransitionTimerRef.current) window.clearTimeout(menuBgmTransitionTimerRef.current);
    };
  }, []);

  // 入场动效在浏览器绘制前触发：避免横屏变化后先绘制一帧静态页面，再由普通 useEffect 启动动画。
  useLayoutEffect(() => {
    if (!resourcesReady || portrait || !active) {
      setSceneEntering(false);
      return;
    }
    setSceneEntering(true);
    const timer = window.setTimeout(() => setSceneEntering(false), 850);
    return () => window.clearTimeout(timer);
  }, [resourcesReady, portrait, active]);

  // 首页返回动画在黑幕仍完全遮挡时预先启动，避免首次揭示页面时出现静止帧。
  const startSceneEntryAnimation = () => {
    if (sceneEntryTimerRef.current) window.clearTimeout(sceneEntryTimerRef.current);
    setSceneEntering(true);
    sceneEntryTimerRef.current = window.setTimeout(() => {
      setSceneEntering(false);
      sceneEntryTimerRef.current = null;
    }, 850);
  };

  // 主线卡片点击逻辑：
  // 处于底层（非 active）时点击只切换顺序，不算作有效点击，不触发弹跳；
  // 仅当已经是上层（active）时再次点击，才算作有效点击并触发弹跳反馈与音效
  const handleMainCardClick = (id, key) => {
    playButtonTouchSound();
    if (activeMain !== id) {
      setActiveMain(id);
      return false; // 非有效点击
    }
    setSelected(key);
    return true; // 有有效点击
  };

  const handleCardClick = (key) => {
    playButtonTouchSound();
    setSelected(key);
    if (key === "club" || key === "mini") setStoryTransitionPending(true);
    return true;
  };

  const clearSceneTransition = () => {
    blackoutTransitionTokenRef.current += 1;
    if (sceneTransitionTimer.current) window.clearTimeout(sceneTransitionTimer.current);
    sceneTransitionTimer.current = null;
  };

  // 黑幕下先挂载目标页面并暂停其 CSS 入场动画；预加载完目标资源后再解除暂停并淡出黑幕。
  const runBlackoutTransition = (switchPage, preloadResources, onReveal) => {
    clearSceneTransition();
    const transitionToken = blackoutTransitionTokenRef.current;
    const startedAt = Date.now();
    let pageSwitched = false;
    const delay = (ms) => new Promise(resolve => window.setTimeout(resolve, ms));
    const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const preloadVisiblePageImages = () => {
      const root = document.querySelector(".screen");
      if (!root) return Promise.resolve([]);
      const urls = new Set();
      const addUrl = value => { if (!value) return; try { urls.add(new URL(value, document.baseURI).href); } catch {} };
      for (const element of [root, ...root.querySelectorAll("*")]) {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) continue;
        if (element instanceof HTMLImageElement) addUrl(element.currentSrc || element.src);
        const background = window.getComputedStyle(element).backgroundImage || "";
        for (const match of background.matchAll(/url\((?:\s*["']?)(.*?)(?:["']?\s*)\)/g)) addUrl(match[1]);
      }
      return Promise.all(Array.from(urls, url => preloadImageResource(url, 7000)));
    };
    setBlackout("cover");
    void (async () => {
      await nextPaint();
      // 先预加载调用方明确指定的目标资源；LoadingNow 贴图不在此清单内。
      if (typeof preloadResources === "function") {
        let preloadTimeout = 0;
        const didTimeout = await Promise.race([
          Promise.resolve().then(preloadResources).then(() => false, error => { console.warn("黑屏过渡目标资源预加载失败：", error); return false; }),
          new Promise(resolve => { preloadTimeout = window.setTimeout(() => resolve(true), 9000); }),
        ]);
        if (preloadTimeout) window.clearTimeout(preloadTimeout);
        if (didTimeout) console.warn("黑屏过渡目标资源预加载超过 9 秒，继续切换页面。");
      }
      if (transitionToken !== blackoutTransitionTokenRef.current) return;
      // 目标页面挂载时就带有 scene-preloading 类，CSS 入场动画会停在第一帧。
      setScenePreloading(true);
      await nextPaint();
      if (transitionToken !== blackoutTransitionTokenRef.current) return;
      switchPage?.();
      pageSwitched = true;
      await nextPaint();
      if (transitionToken !== blackoutTransitionTokenRef.current) return;
      // 扫描目标页面当前可见图片和 CSS 背景图；黑幕 LoadingNow 使用 Canvas，不会进入此资源扫描。
      let pagePreloadTimeout = 0;
      const pagePreloadTimedOut = await Promise.race([
        Promise.allSettled([preloadVisiblePageImages()]).then(() => false),
        new Promise(resolve => { pagePreloadTimeout = window.setTimeout(() => resolve(true), 9000); }),
      ]);
      if (pagePreloadTimeout) window.clearTimeout(pagePreloadTimeout);
      if (pagePreloadTimedOut) console.warn("目标页面可见资源预加载超过 9 秒，继续显示页面。");
      const remaining = Math.max(0, 650 - (Date.now() - startedAt));
      if (remaining) await delay(remaining);
      if (transitionToken !== blackoutTransitionTokenRef.current) return;
      // 先在不透明黑幕下启动页面动画，至少经过一次真实绘制后再淡出黑幕；这样用户第一次看见页面时动画已在运行。
      setScenePreloading(false);
      onReveal?.();
      await nextPaint();
      if (transitionToken !== blackoutTransitionTokenRef.current) return;
      setBlackout("fade");
      await delay(260);
      if (transitionToken === blackoutTransitionTokenRef.current) setBlackout("");
    })().catch(error => {
      console.error("黑屏过渡执行失败：", error);
      if (transitionToken === blackoutTransitionTokenRef.current) {
        if (!pageSwitched) { try { setScenePreloading(true); switchPage?.(); pageSwitched = true; } catch (switchError) { console.error("黑屏过渡切页失败：", switchError); } }
        setScenePreloading(false);
        onReveal?.();
        sceneTransitionTimer.current = window.setTimeout(() => {
          if (transitionToken !== blackoutTransitionTokenRef.current) { sceneTransitionTimer.current = null; return; }
          setBlackout("fade");
          sceneTransitionTimer.current = window.setTimeout(() => {
            if (transitionToken === blackoutTransitionTokenRef.current) setBlackout("");
            sceneTransitionTimer.current = null;
          }, 260);
        }, 34);
      }
    });
  };

  const returnToScenarioMenu = () => {
    if (mainStoryOpen) {
      playButtonTouchSound();
      runBlackoutTransition(() => {
        setMainStoryOpen(false);
        setSelected("");
        setSceneEntering(false);
        setSceneEntryKey((key) => key + 1);
      }, undefined, startSceneEntryAnimation);
      return;
    }
    detailTransitionLock.current = false;
    workDetailTransitionLock.current = false;
    if ((workStoryOpen || eventStoryOpen) && workDetailOpen) { runBlackoutTransition(() => { setWorkDetailOpen(false); setSelectedWorkStory(null); setStoryInfoSelection(null); }); return; }
    if (workStoryOpen || eventStoryOpen) { runBlackoutTransition(() => { setWorkStoryOpen(false); setEventStoryOpen(false); setArchiveOpen(true); setStoryPageIndex(0); }); return; }
    if (affinityStoryOpen && selectedAffinityStudent) { if (affinityStudentTransitionLock.current) return; affinityStudentTransitionLock.current = true; runBlackoutTransition(() => { setSelectedAffinityStudent(null); affinityStudentTransitionLock.current = false; }); return; }
    if (affinityStoryOpen) { if (pageFlipTimer.current) window.clearTimeout(pageFlipTimer.current); pageFlipTimer.current = null; setFlipPhase(""); setStoryPageIndex(0); runBlackoutTransition(() => { setAffinityStoryOpen(false); setArchiveOpen(true); }); return; }
    if (archiveOpen) { runBlackoutTransition(() => { setArchiveOpen(false); setSelected(""); setActiveMain(1); setStoryTransitionPending(false); setSceneEntering(false); setSceneEntryKey((key) => key + 1); }, undefined, startSceneEntryAnimation); return; }
    setClubDetailOpen(false);
    setSelectedStory(null);
    setStoryInfoSelection(null);
    if (pageFlipTimer.current) window.clearTimeout(pageFlipTimer.current);
    pageFlipTimer.current = null;
    runBlackoutTransition(() => {
      setGroupStoryOpen(false);
      setMiniStoryMode(false);
      setClubDetailOpen(false);
      setSelectedStory(null);
      setSelected("");
      setActiveMain(1);
      setStoryTransitionPending(false);
      setFlipPhase("");
      setFlipDirection("next");
      setStoryPageIndex(0);
      setSceneEntering(false);
      setSceneEntryKey((key) => key + 1);
    }, undefined, startSceneEntryAnimation);
  };

  // 翻页时先显示空白纸面，再翻动右半页；切换数据后禁用卡片入场动画，避免旧页残影与延迟显示。
  const flipStoryPage = (direction = "next") => {
    if (flipPhase) return;
    const pageCount = affinityStoryOpen ? affinityPageCount : eventStoryOpen ? EVENT_STORY_PAGES_BY_PAGE.length : workStoryOpen ? WORK_STORY_PAGES_BY_PAGE.length : miniStoryMode ? MINI_STORY_PAGES.length : CLUB_STORY_PAGES.length;
    const nextIndex = direction === "next" ? Math.min(pageCount - 1, storyPageIndex + 1) : Math.max(0, storyPageIndex - 1);
    if (nextIndex === storyPageIndex) return;
    playButtonTouchSound();
    setFlipDirection(direction);
    setFlipPhase("blank");
    if (pageFlipTimer.current) window.clearTimeout(pageFlipTimer.current);
    pageFlipTimer.current = window.setTimeout(() => {
      setFlipPhase("turning");
      pageFlipTimer.current = window.setTimeout(() => {
        setStoryPageIndex(nextIndex);
        setFlipPhase("revealing");
        pageFlipTimer.current = window.setTimeout(() => {
          setFlipPhase("");
          pageFlipTimer.current = null;
        }, 40);
      }, 650);
    }, 160);
  };

  const finishStoryCardBounce = () => {
    if (selected === "main1" || selected === "main2") {
      const targetSeries = selected === "main2" ? 2 : 1;
      setSelected("");
      runBlackoutTransition(() => {
        setMainStorySeries(targetSeries);
        setMainStoryOpen(true);
      }, () => Promise.all([MAIN_STORY_RESOURCES.chapterBackground(), MAIN_STORY_RESOURCES.finalVolumeBackground()].map(url => preloadImageResource(url))));
      return;
    }
    if (selected === "archive") {
      setSelected("");
      runBlackoutTransition(() => setArchiveOpen(true));
      return;
    }
    if (!storyTransitionPending || groupStoryOpen) return;
    const openMini = selected === "mini";
    setStoryTransitionPending(false);
    runBlackoutTransition(() => {
      setSelected("");
      setMiniStoryMode(openMini);
      setStoryPageIndex(0);
      setFlipPhase("");
      setFlipDirection("next");
      setGroupStoryOpen(true);
    });
  };

  const openAffinityStudent = (student) => {
    if (affinityStudentTransitionLock.current || !student) return;
    affinityStudentTransitionLock.current = true;
    runBlackoutTransition(() => {
      setSelectedAffinityStudent(student);
      affinityStudentTransitionLock.current = false;
    }, async () => { const player = await import("../story-player/index"); return player.loadCharacterSpineForPreview(student.ScenarioCharacter || student.SpineResourceName || ""); });
  };

  const openStoryDetail = (story, storyType = "club") => {
    if (detailTransitionLock.current || !story) return;
    detailTransitionLock.current = true;
    setSelectedStory(story);
    setStoryInfoSelection(null);
    const coverFile = storyType === "mini" ? `Mini_Chapter_${story.volume}_1.png` : `Sub_Chapter_${story.volume}_1.png`;
    runBlackoutTransition(() => { setClubDetailOpen(true); detailTransitionLock.current = false; }, () => preloadImageResource(getResourcesUrl("scenarioMode", coverFile)));
  };
  const openWorkDetail = (story, storyType = "work") => {
    if (workDetailTransitionLock.current || !story) return;
    workDetailTransitionLock.current = true;
    setSelectedWorkStory(story);
    setStoryInfoSelection(null);
    const coverUrl = storyType === "event" ? getResourcesUrl("eventScenario", `Event_Image_${story.id}.png`) : getResourcesUrl("scenarioMode", `Replay_Contents_${story.id}_EpisodeSelect.png`);
    runBlackoutTransition(() => { setWorkDetailOpen(true); workDetailTransitionLock.current = false; }, () => preloadImageResource(coverUrl));
  };
  const closeWorkDetail = () => {
    if (workDetailTransitionLock.current) return;
    workDetailTransitionLock.current = true;
    runBlackoutTransition(() => { setWorkDetailOpen(false); setSelectedWorkStory(null); setStoryInfoSelection(null); workDetailTransitionLock.current = false; });
  };
  const closeStoryDetail = () => {
    if (detailTransitionLock.current) return;
    detailTransitionLock.current = true;
    runBlackoutTransition(() => { setClubDetailOpen(false); setStoryInfoSelection(null); detailTransitionLock.current = false; });
  };

  if (!resourcesReady || !loadingComplete) {
    return (
      <main className={`loading-wrapper ${loadingVisualsReady ? "loading-assets-ready" : ""}`} style={{ "--loading-bg-pc": `url("${loadingBackgroundUrls[0]}")`, "--loading-bg-sp": `url("${loadingBackgroundUrls[1]}")` }} aria-live="polite" aria-busy="true">
        {loadingVisualsReady && <div className="avatar-img" ref={loadingAvatarRef} aria-hidden="true">
          <img src={loadingAvatarUrls[loadingAvatarIndex]} alt="" />
          <div className="hide">
            {loadingAvatarUrls.map((src, index) => <img key={index} src={src} alt="" />)}
          </div>
        </div>}
        <div className="progress-wrapper">
          <h1 className="title connecting-independent-font"> connecting... </h1>
          <div className="loading-status" aria-live="polite">{dataDBLoadingText}</div>
          <div className="percent">{Math.floor(loadingProgress > 100 ? 100 : loadingProgress)}%</div>
          <div className="loading-progress-track" role="progressbar" aria-label="Loading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(loadingProgress)}><div className="loading-progress-fill" style={{ width: `${Math.min(100, Math.max(0, loadingProgress))}%` }} /></div>
          {dataDBError && <div className="loading-error" role="alert"><span>{dataDBError}</span><button type="button" className="loading-retry-button" onClick={() => { setDataDBError(""); setDataDBLoadingText("Retrying database..."); setDataDBReady(false); setDatabaseRetryCount(value => value + 1); }}>重试加载</button></div>}
        </div>
      </main>
    );
  }

  return (
    <main
      className={`screen ${scenePreloading ? "scene-preloading" : ""} ${sceneEntering ? "scene-entering" : ""} ${groupStoryOpen ? "group-story-screen" : ""} ${mainStoryOpen ? "main-story-open" : ""} ${(archiveOpen || affinityStoryOpen || workStoryOpen || eventStoryOpen) ? "archive-screen" : ""}`}
      style={{
        backgroundColor: mainStoryOpen ? "#0b1320" : "#fff",
        backgroundImage: mainStoryOpen ? "none" : `url("${(selectedAffinityStudent && getCostumeCollectionBackgroundUrl(selectedAffinityStudent.CollectionBGTexturePath)) || bgImage}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat"
      }}
    >
    {mainStoryOpen && <div className="main-story-frame">
      <Header t={{ ...t, pageTitle: getLocalizedText(MAIN_STORY_UI_TEXTS.pageTitle.Key, language) }} language={language} voiceLanguage={voiceLanguage} onHome={returnToScenarioMenu}/>
      <MainStoryPanel
        key={`series-${mainStorySeries}`}
        series={mainStorySeries}
        language={language}
        backLabel={t.back}
        onBack={returnToScenarioMenu}
        onClickSound={playButtonTouchSound}
        onEpisodeEnter={(episode, chapter) => {
          setStoryInfoSelection({ story: { id: chapter?.id || "final-volume", title: chapter?.title || "Final" }, episode });
        }}
        onFinalSceneChange={setIsFinalVolumeScene}
        runBlackoutTransition={runBlackoutTransition}
        onPartTwo={() => {
          playButtonTouchSound();
          runBlackoutTransition(() => {
            setMainStorySeries(2);
            setActiveMain(2);
          });
        }}
        onPartOne={() => {
          playButtonTouchSound();
          runBlackoutTransition(() => {
            setMainStorySeries(1);
            setActiveMain(1);
          });
        }}
      />
      {storyInfoSelection && <StoryInfoModal story={storyInfoSelection.story} episode={storyInfoSelection.episode} language={language} onClickSound={playButtonTouchSound} userName={effectiveUserName} onClose={() => setStoryInfoSelection(null)} onEnter={(story, episode) => { stopMenuAudio(); playButtonTouchSound(); setStoryInfoSelection(null); void loadAndPlayEpisode(story, episode); }} />}
    </div>}
    {!mainStoryOpen && <Header t={(archiveOpen || affinityStoryOpen || workStoryOpen || eventStoryOpen) ? { ...t, pageTitle: t.archiveTitle } : groupStoryOpen ? { ...t, pageTitle: miniStoryMode ? t.affinity : (clubDetailOpen ? t.clubDetailTitle : t.clubTitle) } : t} language={language} voiceLanguage={voiceLanguage} onHome={returnToScenarioMenu}/> }
      <section key={sceneEntryKey} className={`story-layout ${mainStoryOpen || archiveOpen || affinityStoryOpen || workStoryOpen || eventStoryOpen ? "story-layout-hidden" : ""}`} aria-label={t.pageTitle}>
        <div className="main-stack">
          <StoryCard
            className="main-card-back"
            image="Scenario_Title_01_2.png"
            background="Scenario_Mode_Bg_1.png"
            label={t.main2}
            subtitle={t.main2Sub}
            main
            active={activeMain === 2}
            onClick={() => handleMainCardClick(2, "main2")}
            onBounceComplete={finishStoryCardBounce}
          />
          <StoryCard
            className="main-card-front"
            image="Scenario_Title_01_1.png"
            background="Scenario_Mode_Bg_1.png"
            label={t.main1}
            subtitle={t.main1Sub}
            main
            active={activeMain === 1}
            onClick={() => handleMainCardClick(1, "main1")}
            onBounceComplete={finishStoryCardBounce}
          />
        </div>
        <div className="scenario-right-top">
          <StoryCard
            className="small-card affinity"
            image="Scenario_Title_02.png"
            background="Scenario_Mode_Bg_2.png"
            label={t.affinity}
            subtitle={t.affinitySub}
            onClick={() => handleCardClick("mini")}
            onBounceComplete={finishStoryCardBounce}
          />
          <StoryCard
            className="small-card club"
            image="Scenario_Title_03.png"
            background="Scenario_Mode_Bg_2.png"
            label={t.club}
            subtitle={t.clubSub}
            onClick={() => handleCardClick("club")}
            onBounceComplete={finishStoryCardBounce}
          />
        </div>
        <StoryCard
          className="archive-card"
          image="Scenario_Title_04.png"
          background="Scenario_Mode_Bg_3.png"
          label={t.archive}
          subtitle={t.archiveSub}
          onClick={() => handleCardClick("archive")}
          onBounceComplete={finishStoryCardBounce}
        />
      </section>
      {archiveOpen && !affinityStoryOpen && !workStoryOpen && !eventStoryOpen && <>
        <button className="story-list-back-button archive-back-button" type="button" onClick={returnToScenarioMenu} aria-label={t.back}><ArrowLeft size={34} strokeWidth={2.3} /></button>
        <ArchivePanel t={t} onSelect={(key) => { if (key === "archiveFavor") { playButtonTouchSound(); runBlackoutTransition(() => { setStoryPageIndex(0); setFlipPhase(""); setAffinityPageCount(1); setSelectedAffinityStudent(null); setAffinityStoryOpen(true); }, () => loadCostumeExcel()); return; } if (key === "archiveWork" || key === "archiveEvent") { runBlackoutTransition(() => { setStoryPageIndex(0); setFlipPhase(""); setWorkDetailOpen(false); setEventStoryOpen(key === "archiveEvent"); setWorkStoryOpen(key === "archiveWork"); }); return; } playButtonTouchSound(); window.dispatchEvent(new CustomEvent("ba-archive-replay-select", { detail: key })); }} />
      </>}
      {affinityStoryOpen && <>
        <button className="story-list-back-button archive-back-button" type="button" onClick={returnToScenarioMenu} aria-label={t.back}><ArrowLeft size={34} strokeWidth={2.3} /></button>
        <div style={{ display: selectedAffinityStudent ? "none" : "contents" }}>
          <AffinityStoryPanel t={t} language={language} pageIndex={storyPageIndex} flipPhase={flipPhase} flipDirection={flipDirection} onPageCountChange={setAffinityPageCount} onPageReset={() => setStoryPageIndex(0)} onStudentSelect={openAffinityStudent} onStudentClickSound={playButtonTouchSound} />
          {storyPageIndex > 0 && <button className={`story-list-prev-page-button affinity-story-prev-button ${flipPhase ? "is-flipping" : ""}`} type="button" onClick={() => flipStoryPage("previous")} aria-label={t.previousPage} disabled={Boolean(flipPhase)}><img className="story-page-arrow-icon" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
          {storyPageIndex < affinityPageCount - 1 && <button className={`story-list-next-button affinity-story-next-button ${flipPhase ? "is-flipping" : ""}`} type="button" onClick={() => flipStoryPage("next")} aria-label={t.nextPage} disabled={Boolean(flipPhase)}><img className="story-page-arrow-icon is-next" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
        </div>
        {selectedAffinityStudent && <Suspense fallback={<div className="story-script-loading-overlay" role="status">{t.affinityLoading}</div>}><AffinityStudentStoryPanel student={selectedAffinityStudent} language={language} t={t} onClickSound={playButtonTouchSound} onEpisodeSelect={(story, episode) => { stopMenuAudio(); void loadAndPlayEpisode(story, episode); }} /></Suspense>}
      </>}
      {(workStoryOpen || eventStoryOpen) && !workDetailOpen && <>
        <button className="story-list-back-button archive-back-button" type="button" onClick={returnToScenarioMenu} aria-label={t.back}><ArrowLeft size={34} strokeWidth={2.3} /></button>
        <StoryListPanel pageIndex={storyPageIndex} language={language} flipPhase={flipPhase} flipDirection={flipDirection} onStorySelect={(story) => openWorkDetail(story, eventStoryOpen ? "event" : "work")} onCardClickSound={playButtonTouchSound} storyType={eventStoryOpen ? "event" : "work"} userName={effectiveUserName} />
        {storyPageIndex > 0 && <button className={`story-list-prev-page-button ${flipPhase ? "is-flipping" : ""}`} type="button" onClick={() => flipStoryPage("previous")} aria-label={t.previousPage} disabled={Boolean(flipPhase)}><img className="story-page-arrow-icon" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
        {storyPageIndex < (eventStoryOpen ? EVENT_STORY_PAGES_BY_PAGE.length : WORK_STORY_PAGES_BY_PAGE.length) - 1 && <button className={`story-list-next-button ${flipPhase ? "is-flipping" : ""}`} type="button" onClick={() => flipStoryPage("next")} aria-label={t.nextPage} disabled={Boolean(flipPhase)}><img className="story-page-arrow-icon is-next" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
      </>}
      {(workStoryOpen || eventStoryOpen) && workDetailOpen && <>
        <button className="story-list-back-button archive-back-button" type="button" onClick={closeWorkDetail} aria-label={t.back}><ArrowLeft size={34} strokeWidth={2.3} /></button>
        <StoryDetailPanel story={selectedWorkStory} pageIndex={storyPageIndex} language={language} onClickSound={playButtonTouchSound} onBack={closeWorkDetail} storyType={eventStoryOpen ? "event" : "work"} userName={effectiveUserName} onEpisodeSelect={(story, episode) => { stopMenuAudio(); void loadAndPlayEpisode(story, episode); }} />
        {storyInfoSelection && <StoryInfoModal story={storyInfoSelection.story} episode={storyInfoSelection.episode} language={language} onClickSound={playButtonTouchSound} userName={effectiveUserName} onClose={() => setStoryInfoSelection(null)} onEnter={(story, episode) => { stopMenuAudio(); playButtonTouchSound(); setStoryInfoSelection(null); void loadAndPlayEpisode(story, episode); }} />}
      </>}
      {groupStoryOpen && !clubDetailOpen && (<>
        <button className="story-list-back-button" type="button" onClick={returnToScenarioMenu} aria-label={t.back}><ArrowLeft size={34} strokeWidth={2.3} /></button>
        <StoryListPanel pageIndex={storyPageIndex} language={language} flipPhase={flipPhase} flipDirection={flipDirection} onStorySelect={(story) => openStoryDetail(story, miniStoryMode ? "mini" : "club")} onCardClickSound={playButtonTouchSound} storyType={miniStoryMode ? "mini" : "club"} userName={effectiveUserName} />
        {storyPageIndex > 0 && <button className={`story-list-prev-page-button ${flipPhase ? "is-flipping" : ""}`} type="button" onClick={() => flipStoryPage("previous")} aria-label={t.previousPage} disabled={Boolean(flipPhase)}><img className="story-page-arrow-icon" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
        {storyPageIndex < (miniStoryMode ? MINI_STORY_PAGES.length : CLUB_STORY_PAGES.length) - 1 && <button className={`story-list-next-button ${flipPhase ? "is-flipping" : ""}`} type="button" onClick={() => flipStoryPage("next")} aria-label={t.nextPage} disabled={Boolean(flipPhase)}><img className="story-page-arrow-icon is-next" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
      </>)}
      {groupStoryOpen && clubDetailOpen && <>
        <button className="story-list-back-button" type="button" onClick={closeStoryDetail} aria-label={t.back}><ArrowLeft size={34} strokeWidth={2.3} /></button>
        <StoryDetailPanel story={selectedStory} pageIndex={storyPageIndex} language={language} onClickSound={playButtonTouchSound} onBack={closeStoryDetail} storyType={miniStoryMode ? "mini" : "club"} userName={effectiveUserName} onEpisodeSelect={(story, episode) => setStoryInfoSelection({ story, episode })} />
        {storyInfoSelection && <StoryInfoModal story={storyInfoSelection.story} episode={storyInfoSelection.episode} language={language} onClickSound={playButtonTouchSound} userName={effectiveUserName} onClose={() => setStoryInfoSelection(null)} onEnter={(story, episode) => { stopMenuAudio(); playButtonTouchSound(); setStoryInfoSelection(null); void loadAndPlayEpisode(story, episode); }} />}
      </>}
      {playingStorySelection && loadedStoryData && <Suspense fallback={<div className="story-script-loading-overlay" role="status"><span>{(TEXT[language] || TEXT.cn).storyLoading}</span></div>}><StoryPlayer
        className="ba-story-player-page"
        key={`${playingStorySelection.story?.id ?? "story"}-${playingStorySelection.episode?.id ?? "episode"}-${playingStorySelection.groupIndex ?? 0}`}
        story={loadedStoryData}
        dataUrl={dataUrl}
        width={1280}
        height={720}
        language={({ cn: "Cn", en: "En", jp: "Jp", tw: "Tw", kr: "Kr", th: "Th" })[language] || "Cn"}
        voiceLanguage={voiceLanguage}
        userName={effectiveUserName}
        storySummary={{
          chapterName: playingStorySelection.episode?.segments?.[playingStorySelection.groupIndex]?.title || playingStorySelection.episode?.title || playingStorySelection.story?.title || "剧情",
          summary: playingStorySelection.episode?.segments?.[playingStorySelection.groupIndex] ? playingStorySelection.episode.segments[playingStorySelection.groupIndex].description : (playingStorySelection.episode?.description || `${playingStorySelection.episode?.title || playingStorySelection.story?.title || "剧情"}。`)
        }}
        startFullScreen={false}
        useMp3={false}
        usePC={false}
        onInitiated={() => { setPlayerResourcesLoading(false); window.dispatchEvent(new CustomEvent("ba-story-player-segment-ready")); }}
        onEnd={() => {
          // 自然播放结束与手动跳过统一走同一套黑屏退出/分段续播流程。
          window.dispatchEvent(new CustomEvent("ba-story-player-exit"));
        }}
        onError={() => { setPlayerResourcesLoading(false); if (pendingPlayerSegmentTransitionRef.current) window.dispatchEvent(new CustomEvent("ba-story-player-segment-ready")); }}
      /></Suspense>}
      {playerResourcesLoading && playingStorySelection && loadedStoryData && !playerSegmentTransition && <LoadingNowAnimation className="loading-now-corner player-loading-now-corner" />}
      {storyLoading && !playerSegmentTransition && <div className="story-script-loading-overlay" role="status" aria-live="polite"><span>{(TEXT[language] || TEXT.cn).storyLoading}</span><LoadingNowAnimation className="loading-now-corner" /></div>}
      {storyLoadError && <div role="alert" style={{ position: "fixed", inset: 0, zIndex: 2147483002, display: "grid", placeItems: "center", background: "rgba(8, 16, 28, .86)", padding: 24 }}>
        <div style={{ maxWidth: 520, width: "100%", padding: 24, borderRadius: 12, background: "#fff", color: "#26364b", textAlign: "center", boxShadow: "0 12px 40px rgba(0,0,0,.28)" }}>
          <p style={{ margin: "0 0 18px", overflowWrap: "anywhere" }}>{storyLoadError}</p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
            <button type="button" onClick={() => { const target = failedStorySelection; setStoryLoadError(""); if (target) void loadAndPlayEpisode(target.story, target.episode, target.groupIndex || 0); }} style={{ padding: "9px 18px", border: 0, borderRadius: 7, background: "#344f7e", color: "#fff", cursor: "pointer" }}>{(TEXT[language] || TEXT.cn).retry}</button>
            <button type="button" onClick={() => { setStoryLoadError(""); window.dispatchEvent(new CustomEvent("ba-story-player-exit", { detail: { skipRemainingSegments: true } })); }} style={{ padding: "9px 18px", border: "1px solid #b8c0cc", borderRadius: 7, background: "#fff", color: "#344f7e", cursor: "pointer" }}>{(TEXT[language] || TEXT.cn).close}</button>
          </div>
        </div>
      </div>}
      {blackout && <div className={`story-scene-blackout ${blackout === "fade" || blackout === "player-fade" ? "is-fading" : "is-cover"} ${blackout.startsWith("player-") ? "story-player-exit-blackout" : ""}`} aria-hidden="true"><LoadingNowAnimation className="loading-now-corner blackout-loading-now" /></div>}
      {shouldShowOrientationOverlay && (
        <OrientationOverlay t={t} onEnterLandscape={enterLandscape} busy={orientationBusy} backgroundUrl={loadingBackgroundUrls[1]} error={orientationError} />
      )}
      {orientationError && <div role="alert" style={{ position: "fixed", left: 16, right: 16, bottom: "max(16px, env(safe-area-inset-bottom))", zIndex: 2147483003, padding: "14px 16px", borderRadius: 10, background: "rgba(25, 31, 42, .96)", color: "#fff", fontSize: 14, lineHeight: 1.5, boxShadow: "0 6px 24px rgba(0,0,0,.3)", overflowWrap: "anywhere" }}><div>{orientationError}</div><button type="button" onClick={dismissOrientationError} style={{ marginTop: 8, padding: "5px 12px", border: "1px solid rgba(255,255,255,.45)", borderRadius: 6, background: "transparent", color: "#fff" }}>关闭</button></div>}
    </main>
  );
}
