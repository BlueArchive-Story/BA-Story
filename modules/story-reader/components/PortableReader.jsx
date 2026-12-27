import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Download, Headphones, List, LocateFixed, MessageCircle, Pause, PlayCircle, RotateCcw, Search, Settings2, Sun } from "lucide-react";
import { getDataDBJson } from "../../../shared/data/database.ts";
import { buildStoryCatalog } from "../data/storyCatalog.js";
import { buildCharacterNameIndex, parseStoryUnit } from "../data/storyTextParser.js";
import { getScenarioScriptData } from "../data/scenarioScripts.js";
import { READER_TEXTS, SEARCH_LABELS, READER_UI } from "../text.js";
import { groupSelectionBranches } from "../utils/readerHelpers.jsx";
import { MarqueeText } from "./MarqueeText.jsx";
import { ReaderSearchPanel } from "./ReaderSearchPanel.jsx";
import { ReaderCatalogPanel } from "./ReaderCatalogPanel.jsx";
import { ReaderSettingsPanel } from "./ReaderSettingsPanel.jsx";
import { ReaderExportDialog } from "./ReaderExportDialog.jsx";
import { buildNovelText, isAndroidDevice, makeEpisodeSelectionKey, normalizeTxtFileName, requestNovelTextSaveTarget, saveNovelTextFile } from "../data/storyTextExport.js";
import { useStorySearch } from "../hooks/useStorySearch.js";
import { makeReaderEpisodeProgressKey, readReaderEpisodeProgress, readReaderHistory, writeReaderProgress } from "../utils/readerProgress.js";
import { useReaderProgress } from "../hooks/useReaderProgress.js";

export function PortableReader({ language = "cn", onLanguageChange, userName = "sensei" }) {
  const t = READER_TEXTS[language] || READER_TEXTS.cn;
  const [catalog, setCatalog] = useState([]);
  const { savedAtStartup, pendingRestoreRef, catalogReadyRef, resolveInitialSelection } = useReaderProgress();
  const [characterNames, setCharacterNames] = useState(new Map());
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [pendingSearchJump, setPendingSearchJump] = useState(null);
  const [selectedStoryId, setSelectedStoryId] = useState("");
  const [selectedEpisodeId, setSelectedEpisodeId] = useState("");
  const [lines, setLines] = useState([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentReadyKey, setContentReadyKey] = useState("");
  const [contentError, setContentError] = useState("");
  const [theme, setTheme] = useState(() => {
    try { const value = localStorage.getItem("ba-story-reader-theme"); return ["paper", "sepia", "sage", "slate", "dark", "midnight", "charcoal"].includes(value) ? value : "dark"; } catch { return "dark"; }
  });
  const [fontSize, setFontSize] = useState(() => {
    try { return Math.min(34, Math.max(16, Number(localStorage.getItem("ba-story-reader-font-size")) || 22)); } catch { return 22; }
  });
  const [pageEffect, setPageEffect] = useState(() => {
    try {
      const saved = localStorage.getItem("ba-story-reader-page-effect");
      if (savedAtStartup?.readingMode === "page") return ["simulate", "cover", "slide"].includes(saved) ? saved : "cover";
      if (savedAtStartup?.readingMode === "scroll") return "vertical";
      if (["simulate", "cover", "slide", "vertical"].includes(saved)) return saved;
      if (saved === "none") return "cover";
      return localStorage.getItem("ba-story-reader-mode") === "page" ? "cover" : "vertical";
    } catch { return "vertical"; }
  });
  const [readingMode, setReadingMode] = useState(() => {
    if (savedAtStartup?.readingMode === "page" || savedAtStartup?.readingMode === "scroll") return savedAtStartup.readingMode;
    try { const savedEffect = localStorage.getItem("ba-story-reader-page-effect"); if (["simulate", "cover", "slide", "none"].includes(savedEffect)) return "page"; if (savedEffect === "vertical") return "scroll"; const value = localStorage.getItem("ba-story-reader-mode"); return value === "page" ? "page" : "scroll"; } catch { return "scroll"; }
  });
  const [pageLayouts, setPageLayouts] = useState([]);
  const [pageLayoutsEpisodeKey, setPageLayoutsEpisodeKey] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [activePanel, setActivePanel] = useState("");
  const [clockLabel, setClockLabel] = useState(() => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; });
  const [scrollPageLabel, setScrollPageLabel] = useState("1/1");
  const [selectedExportEpisodeKeys, setSelectedExportEpisodeKeys] = useState(() => new Set());
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFileName, setExportFileName] = useState("蔚蓝档案剧情合集.txt");
  const [exportPreface, setExportPreface] = useState("");
  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [noticeLeaving, setNoticeLeaving] = useState(false);
  const [pageTurnDirection, setPageTurnDirection] = useState("");
  const [brightness, setBrightness] = useState(() => { try { return Math.min(130, Math.max(55, Number(localStorage.getItem("ba-story-reader-brightness")) || 100)); } catch { return 100; } });
  const [lineSpacing, setLineSpacing] = useState(() => { try { return Math.min(2.6, Math.max(1.45, Number(localStorage.getItem("ba-story-reader-line-spacing")) || 2.1)); } catch { return 2.1; } });
  const [fontFamily, setFontFamily] = useState(() => { try { return localStorage.getItem("ba-story-reader-font-family") === "serif" ? "serif" : "system"; } catch { return "system"; } });
  const [backgroundStyle, setBackgroundStyle] = useState(() => { try { return localStorage.getItem("ba-story-reader-background") || "plain"; } catch { return "plain"; } });
  const [readerProgress, setReaderProgress] = useState(0);
  const [readerHistory, setReaderHistory] = useState(() => readReaderHistory());
  const readerHistoryRef = useRef(readerHistory);
  readerHistoryRef.current = readerHistory;
  const [uiScale, setUiScale] = useState(1);
  const [voiceLanguage, setVoiceLanguage] = useState(() => {
    try { const saved = localStorage.getItem("ba-story-reader-voice-language"); return ["cn", "jp", "kr"].includes(saved) ? saved : "jp"; } catch { return "jp"; }
  });
  const [playingVoiceKey, setPlayingVoiceKey] = useState("");
  const [autoPlay, setAutoPlay] = useState(false);
  const [audioPaused, setAudioPaused] = useState(true);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const autoPlayActiveRef = useRef(false);
  const autoPlayQueueRef = useRef([]);
  const autoPlayIndexRef = useRef(-1);
  const readerContentRef = useRef(null);
  const readerMeasureRef = useRef(null);
  const pageSheetRef = useRef(null);
  const lineElementRefs = useRef(new Map());
  const requestIdRef = useRef(0);
  const voiceAudioRef = useRef(null);
  const voiceAudioKeyRef = useRef("");
  const touchStartRef = useRef(null);
  const suppressTapUntilRef = useRef(0);
  const pageWheelLockRef = useRef(0);
  const pageTurnTimerRef = useRef(null);
  const pageTurnAnimationRef = useRef(null);
  const pageTurnLockRef = useRef(false);
  const changeEpisodeRef = useRef(null);
  const pendingEpisodePositionRef = useRef(null);
  const pendingEpisodeTransitionRef = useRef(null);
  const scrollPositionRef = useRef({ key: "", top: 0 });
  const scrollBoundaryLockRef = useRef(false);
  const scrollEndTimerRef = useRef(null);
  const scrollUnlockTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const showNotice = useCallback((message) => {
    setNoticeMessage(message);
    setNoticeLeaving(false);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNoticeLeaving(true);
      noticeTimerRef.current = window.setTimeout(() => {
        setNoticeMessage("");
        setNoticeLeaving(false);
        noticeTimerRef.current = null;
      }, 320);
    }, 1880);
  }, []);
  const notifyVoiceError = useCallback(() => showNotice(t.voiceError), [showNotice, t.voiceError]);
  useEffect(() => { const updateClock = () => { const now = new Date(); setClockLabel(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`); }; const timer = window.setInterval(updateClock, 15000); return () => window.clearInterval(timer); }, []);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError("");
    Promise.all([buildStoryCatalog(language), Promise.resolve().then(() => getDataDBJson("ScenarioCharacterNameExcel.json"))]).then(([stories, rows]) => {
      if (cancelled) return;
      setCatalog(stories);
      setCharacterNames(buildCharacterNameIndex(rows));
      const initialSelection = resolveInitialSelection(stories);
      if (initialSelection) {
        setSelectedStoryId(initialSelection.storyId);
        setSelectedEpisodeId(initialSelection.episodeId);
      } else {
        setSelectedStoryId((current) => stories.some((story) => story.id === current) ? current : stories[0]?.id || "");
        setSelectedEpisodeId((current) => {
          const activeStory = stories.find((story) => story.id === selectedStoryId) || stories[0];
          return activeStory?.episodes.some((episode) => episode.id === current) ? current : activeStory?.episodes[0]?.id || "";
        });
      }
    }).catch((error) => {
      if (cancelled) return;
      console.error("[便携式阅读器] 剧情目录初始化失败：", error);
      setCatalogError(error?.message || t.scriptError);
      setCatalog([]);
    }).finally(() => { if (!cancelled) setCatalogLoading(false); });
    return () => { cancelled = true; };
  }, [language, resolveInitialSelection]);

  const visibleStories = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase();
    return catalog.flatMap((story) => {
      if (category !== "all" && story.category !== category) return [];
      if (!keyword) return [story];
      const storyTitleText = `${story.title} ${story.volume} ${story.chapter} ${story.mainVolumeTitle || ""}`.toLocaleLowerCase();
      const matchedEpisodes = story.episodes.filter((episode) => String(episode.title || "").toLocaleLowerCase().includes(keyword));
      if (storyTitleText.includes(keyword)) return [{ ...story, displayEpisodes: story.episodes }];
      return matchedEpisodes.length ? [{ ...story, displayEpisodes: matchedEpisodes }] : [];
    });
  }, [catalog, category, search]);
  const catalogGroups = useMemo(() => {
    const groups = [];
    const mainParts = new Map();
    const genericGroupMap = new Map();
    const partLabel = (part) => t.mainPartNames?.[part - 1] || t.mainPart.replace("{part}", String(part));
    const mainStories = visibleStories.filter((story) => story.category === "main" && Number(story.mainPart) > 0);
    for (const story of mainStories) {
      const partNumber = Number(story.mainPart);
      let part = mainParts.get(partNumber);
      if (!part) { part = { id: `main-part-${partNumber}`, kind: "mainPart", partNumber, title: partLabel(partNumber), volumes: [], volumeMap: new Map(), stories: [], episodeCount: 0 }; mainParts.set(partNumber, part); }
      const volumeKey = `${partNumber}:${story.mainVolumeId}`;
      let volume = part.volumeMap.get(volumeKey);
      if (!volume) {
        let title = story.mainVolumeTitle || story.volume || story.title;
        // MainStories 已提供带有 Vol 标识的本地化标题，不在此重复添加 Vol.X。
        volume = { id: `main-volume-${volumeKey}`, sourceId: story.mainVolumeId, title, kind: story.mainVolumeKind, number: story.mainVolumeNumber, chapters: [], episodeCount: 0 };
        part.volumeMap.set(volumeKey, volume);
        part.volumes.push(volume);
      }
      const chapter = { ...story, displayEpisodes: story.displayEpisodes || story.episodes };
      volume.chapters.push(chapter);
      volume.episodeCount += chapter.displayEpisodes.length;
      part.stories.push(chapter);
      part.episodeCount += chapter.displayEpisodes.length;
    }
    for (const part of [...mainParts.values()].sort((a, b) => a.partNumber - b.partNumber)) {
      part.volumes.forEach((volume) => volume.chapters.sort((a, b) => a.mainChapterNumber - b.mainChapterNumber));
      groups.push(part);
    }
    visibleStories.filter((story) => story.category !== "main" || !Number(story.mainPart)).forEach((story) => {
      const title = story.volume || story.title;
      const id = story.volume ? `${story.category}:volume:${story.volume}` : `${story.category}:story:${story.id}`;
      let group = genericGroupMap.get(id);
      if (!group) { group = { id, kind: "generic", title, category: story.category, stories: [], episodeCount: 0 }; genericGroupMap.set(id, group); groups.push(group); }
      const displayEpisodes = story.displayEpisodes || story.episodes;
      group.stories.push({ ...story, displayEpisodes });
      group.episodeCount += displayEpisodes.length;
    });
    if (category !== "all") return groups;
    const categoryOrder = ["main", "event", "mini", "club", "affinity", "work"];
    return categoryOrder.flatMap((categoryKey) => {
      const categoryGroups = groups.filter((group) => group.kind === "mainPart" ? categoryKey === "main" : group.category === categoryKey);
      return categoryGroups.length ? [{ id: `category-divider-${categoryKey}`, kind: "categoryHeader", category: categoryKey }, ...categoryGroups] : [];
    });
  }, [visibleStories, language, category, t.mainPart, t.mainPartNames]);
  const [expandedCatalogGroups, setExpandedCatalogGroups] = useState(() => new Set());
  const [expandedCatalogChapters, setExpandedCatalogChapters] = useState(() => new Set());
  const [scrollFeed, setScrollFeed] = useState([]);
  const [scrollFeedLoading, setScrollFeedLoading] = useState(false);
  const scrollFeedRef = useRef(scrollFeed);
  scrollFeedRef.current = scrollFeed;
  const scrollEpisodeCacheRef = useRef(new Map());
  const scrollFeedRequestRef = useRef(0);
  const scrollFeedActiveSelectionRef = useRef(false);
  const scrollFeedExpansionLockRef = useRef({ before: false, after: false });
  const scrollFeedSeenEpisodesRef = useRef(new Set());
  const scrollFeedBoundsRef = useRef({ start: 0, end: -1 });
  const pendingScrollFeedStartRef = useRef(null);
  const scrollFeedSaveTimerRef = useRef(null);
  const selectedStory = useMemo(() => catalog.find((story) => story.id === selectedStoryId) || null, [catalog, selectedStoryId]);
  const selectedEpisode = useMemo(() => selectedStory?.episodes.find((episode) => episode.id === selectedEpisodeId) || selectedStory?.episodes[0] || null, [selectedStory, selectedEpisodeId]);
  const selectedContentKey = `${selectedStoryId}::${selectedEpisodeId}::${language}`;
  const episodeSequence = useMemo(() => catalog.filter((story) => story.category === selectedStory?.category).flatMap((story) => story.episodes.map((episode) => ({ storyId: story.id, episodeId: episode.id, story, episode }))), [catalog, selectedStory?.category]);
  const selectedSequenceIndex = episodeSequence.findIndex((item) => item.storyId === selectedStoryId && item.episodeId === selectedEpisodeId);
  const canPreviousEpisode = selectedSequenceIndex > 0;
  const canNextEpisode = selectedSequenceIndex >= 0 && selectedSequenceIndex < episodeSequence.length - 1;
  const pageContentItems = useMemo(() => {
    const items = [];
    if (selectedEpisode) items.push({ kind: "heading", key: "chapter-heading" });
    if (contentLoading) items.push({ kind: "state", key: "loading", text: t.loadingText });
    else if (contentError) items.push({ kind: "state", key: "error", text: contentError, error: true });
    else if (!lines.length) items.push({ kind: "state", key: "empty", text: t.noText });
    else lines.forEach((line, lineIndex) => items.push({ kind: "line", key: `line-${lineIndex}`, line, lineIndex }));
    return items;
  }, [selectedEpisode, contentLoading, contentError, lines, t.loadingText, t.noText]);
  const currentPageLayoutKey = [selectedStoryId, selectedEpisodeId, contentLoading ? "loading" : contentError ? "error" : `lines-${lines.length}`].join("::");
  const labels = useMemo(() => ({ narrator: t.narrator, option: t.option, title: t.titleLabel, place: t.place, unknownSpeaker: t.unknownSpeaker }), [language]);
  const getLineVoiceUrl = useCallback((line) => { const urls = line?.voiceUrls || {}; for (const lang of [voiceLanguage, "jp", "cn", "kr"]) { const url = urls[lang]; if (typeof url === "string" && url.trim()) return url; } return Object.values(urls).find((url) => typeof url === "string" && url.trim()) || ""; }, [voiceLanguage]);
  const loadEpisodeLines = useCallback(async (storyId, episodeId) => {
    const sequenceIndex = episodeSequence.findIndex((item) => item.storyId === storyId && item.episodeId === episodeId);
    const sequenceItem = sequenceIndex >= 0 ? episodeSequence[sequenceIndex] : null;
    if (!sequenceItem) return null;
    const cacheKey = `${language}::${storyId}::${episodeId}`;
    const cached = scrollEpisodeCacheRef.current.get(cacheKey);
    if (cached) return cached;
    const pending = Promise.resolve().then(() => {
      const result = [];
      let activeSelectionGroup = 0;
      const episode = sequenceItem.episode;
      for (let index = 0; index < episode.groupIds.length; index += 1) {
        const groupId = episode.groupIds[index];
        if (activeSelectionGroup !== 0) { result.push({ type: "selectionMarker", selectionGroup: 0 }); activeSelectionGroup = 0; }
        if (index > 0) {
          const segmentTitle = episode.segments?.[index]?.title;
          result.push({ type: "divider", label: segmentTitle || `${t.segment} ${index + 1}`, groupId });
        }
        const data = getScenarioScriptData(groupId);
        if (!Array.isArray(data?.content)) continue;
        for (const unit of data.content) {
          const selectionGroup = Number(unit?.SelectionGroup) || 0;
          if (selectionGroup !== activeSelectionGroup) { result.push({ type: "selectionMarker", selectionGroup }); activeSelectionGroup = selectionGroup; }
          const parsed = parseStoryUnit(unit, { language, characterNames, labels, userName });
          if (parsed.length) result.push(...parsed);
        }
      }
      if (activeSelectionGroup !== 0) result.push({ type: "selectionMarker", selectionGroup: 0 });
      return { ...sequenceItem, sequenceIndex, key: `${storyId}::${episodeId}`, lines: groupSelectionBranches(result, labels.option) };
    });
    scrollEpisodeCacheRef.current.set(cacheKey, pending);
    try {
      const loaded = await pending;
      scrollEpisodeCacheRef.current.set(cacheKey, loaded);
      if (scrollEpisodeCacheRef.current.size > 36) {
        for (const [key, value] of scrollEpisodeCacheRef.current) {
          if (key !== cacheKey && !value?.then) { scrollEpisodeCacheRef.current.delete(key); break; }
        }
      }
      return loaded;
    } catch (error) {
      scrollEpisodeCacheRef.current.delete(cacheKey);
      throw error;
    }
  }, [episodeSequence, language, characterNames, labels, userName, t.segment]);

  useEffect(() => {
    if (selectedStoryId && !visibleStories.some((story) => story.id === selectedStoryId)) setSelectedStoryId("");
  }, [visibleStories, selectedStoryId]);
  useEffect(() => {
    if (!selectedStoryId) { setSelectedEpisodeId(""); return; }
    setSelectedEpisodeId((current) => selectedStory?.episodes.some((episode) => episode.id === current) ? current : selectedStory?.episodes[0]?.id || "");
  }, [selectedStoryId]);
  useEffect(() => {
    if (!selectedStoryId) return;
    const activeStory = visibleStories.find((story) => story.id === selectedStoryId);
    if (activeStory?.mainVolumeId) {
      const volumeId = `main-volume-${activeStory.mainPart}:${activeStory.mainVolumeId}`;
      setExpandedCatalogGroups((current) => new Set([...current, volumeId]));
      setExpandedCatalogChapters((current) => new Set([...current, activeStory.id]));
      return;
    }
    const activeGroup = catalogGroups.find((group) => group.kind === "generic" && group.stories.some((story) => story.id === selectedStoryId));
    if (activeGroup) setExpandedCatalogGroups((current) => new Set([...current, activeGroup.id]));
  }, [catalogGroups, visibleStories, selectedStoryId]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-voice-language", voiceLanguage); } catch {} }, [voiceLanguage]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-mode", readingMode); } catch {} }, [readingMode]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-page-effect", pageEffect); } catch {} }, [pageEffect]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-theme", theme); } catch {} }, [theme]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-brightness", String(brightness)); } catch {} }, [brightness]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-line-spacing", String(lineSpacing)); } catch {} }, [lineSpacing]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-font-family", fontFamily); } catch {} }, [fontFamily]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-background", backgroundStyle); } catch {} }, [backgroundStyle]);
  useEffect(() => {
    if (!activePanel) return undefined;
    const closeOnEscape = (event) => { if (event.key === "Escape") setActivePanel(""); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activePanel]);
  useEffect(() => {
    if (!exportDialogOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === "Escape" && !exportBusy) { setExportDialogOpen(false); setExportError(""); } };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [exportDialogOpen, exportBusy]);
  useEffect(() => {
    const measure = () => {
      if (window.matchMedia?.("(min-width: 900px)").matches) { setUiScale(1); return; }
      const width = window.visualViewport?.width || window.innerWidth || 390;
      const height = window.visualViewport?.height || window.innerHeight || 844;
      const scale = Math.min(width / 390, height / 844);
      setUiScale(Math.max(.86, Math.min(1.2, scale)));
    };
    measure();
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => { window.removeEventListener("resize", measure); window.visualViewport?.removeEventListener("resize", measure); };
  }, []);

  useEffect(() => {
    if (typeof Audio === "undefined") return undefined;
    const audio = new Audio();
    audio.preload = "none";
    const updateProgress = () => setAudioProgress(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    const updateDuration = () => setAudioDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => setAudioPaused(false);
    const onPause = () => { if (audio.paused) setAudioPaused(true); };
    const onEnded = () => {
      setAudioProgress(0);
      if (!autoPlayActiveRef.current) { setPlayingVoiceKey(""); voiceAudioKeyRef.current = ""; setAudioPaused(true); return; }
      const nextIndex = autoPlayIndexRef.current + 1;
      const nextItem = autoPlayQueueRef.current[nextIndex];
      if (!nextItem) {
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        voiceAudioKeyRef.current = "";
        setPlayingVoiceKey("");
        setAudioDuration(0);
        setAudioPaused(true);
        setAutoPlay(false);
        return;
      }
      autoPlayIndexRef.current = nextIndex;
      setAudioPaused(true);
      audio.src = nextItem.url;
      audio.load();
      audio.currentTime = 0;
      voiceAudioKeyRef.current = nextItem.key;
      setPlayingVoiceKey(nextItem.key);
      setAudioProgress(0);
      setAudioDuration(0);
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch((error) => {
        console.warn("[剧情阅读器] 自动播放失败：", error);
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        setAutoPlay(false);
        setPlayingVoiceKey("");
        notifyVoiceError();
      });
    };
    const onError = () => {
      setPlayingVoiceKey("");
      setAudioPaused(true);
      notifyVoiceError();
      voiceAudioKeyRef.current = "";
      if (autoPlayActiveRef.current) {
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        setAutoPlay(false);
      }
    };
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("durationchange", updateDuration);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    voiceAudioRef.current = audio;
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("durationchange", updateDuration);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.src = "";
      voiceAudioRef.current = null;
    };
  }, [notifyVoiceError]);

  useEffect(() => {
    const audio = voiceAudioRef.current;
    if (audio) { audio.pause(); audio.currentTime = 0; }
    autoPlayActiveRef.current = false;
    autoPlayQueueRef.current = [];
    autoPlayIndexRef.current = -1;
    setAutoPlay(false);
    setAudioPaused(true);
    setAudioProgress(0);
    setAudioDuration(0);
    voiceAudioKeyRef.current = "";
    setPlayingVoiceKey("");
  }, [selectedStoryId, selectedEpisodeId, voiceLanguage, language]);

  useEffect(() => {
    if (!selectedEpisode) { setLines([]); setContentLoading(false); setContentError(""); setContentReadyKey(selectedContentKey); return undefined; }
    let cancelled = false;
    const requestId = ++requestIdRef.current;
    setContentLoading(true);
    setContentReadyKey("");
    setContentError("");
    setLines([]);
    loadEpisodeLines(selectedStoryId, selectedEpisodeId).then((entry) => {
      if (cancelled || requestId !== requestIdRef.current) return;
      setLines(entry?.lines || []);
    }).catch((error) => {
      if (cancelled || requestId !== requestIdRef.current) return;
      console.error("[便携式阅读器] 剧情文本读取失败：", error);
      setContentError(error?.message || t.scriptError);
    }).finally(() => { if (!cancelled && requestId === requestIdRef.current) { setContentLoading(false); setContentReadyKey(selectedContentKey); } });
    return () => { cancelled = true; };
  }, [selectedEpisode, selectedStoryId, selectedEpisodeId, selectedContentKey, loadEpisodeLines, t.scriptError]);

  useEffect(() => {
    if (readingMode !== "scroll" || !selectedStoryId || !selectedEpisodeId || !episodeSequence.length) {
      setScrollFeed([]);
      setScrollFeedLoading(false);
      return undefined;
    }
    if (scrollFeedActiveSelectionRef.current) return undefined;
    const centerIndex = episodeSequence.findIndex((item) => item.storyId === selectedStoryId && item.episodeId === selectedEpisodeId);
    if (centerIndex < 0) return undefined;
    const requestId = ++scrollFeedRequestRef.current;
    const start = Math.max(0, centerIndex - 2);
    const end = Math.min(episodeSequence.length - 1, centerIndex + 2);
    scrollFeedBoundsRef.current = { start, end };
    scrollFeedExpansionLockRef.current = { before: false, after: false };
    scrollFeedSeenEpisodesRef.current = new Set();
    pendingScrollFeedStartRef.current = { key: selectedContentKey, storyId: selectedStoryId, episodeId: selectedEpisodeId };
    setScrollFeed([]);
    setScrollFeedLoading(true);
    Promise.all(episodeSequence.slice(start, end + 1).map((item) => loadEpisodeLines(item.storyId, item.episodeId))).then((entries) => {
      if (requestId !== scrollFeedRequestRef.current) return;
      setScrollFeed(entries.filter(Boolean));
    }).catch((error) => {
      if (requestId !== scrollFeedRequestRef.current) return;
      console.error("[便携式阅读器] 前后话目预加载失败：", error);
      showNotice(t.scriptError);
    }).finally(() => { if (requestId === scrollFeedRequestRef.current) setScrollFeedLoading(false); });
    return () => { if (requestId === scrollFeedRequestRef.current) scrollFeedRequestRef.current += 1; };
  }, [readingMode, selectedStoryId, selectedEpisodeId, selectedContentKey, episodeSequence, loadEpisodeLines, showNotice, t.scriptError]);

  useEffect(() => {
    if (readingMode !== "scroll" || !scrollFeed.length) return undefined;
    const pending = pendingScrollFeedStartRef.current;
    if (!pending) return undefined;
    const frame = requestAnimationFrame(() => {
      const viewport = readerContentRef.current;
      if (!viewport || pendingScrollFeedStartRef.current !== pending) return;
      const target = Array.from(viewport.querySelectorAll(".reader-scroll-episode")).find((element) => element.dataset.storyId === pending.storyId && element.dataset.episodeId === pending.episodeId);
      if (!target) return;
      if (selectedStoryId !== pending.storyId || selectedEpisodeId !== pending.episodeId) {
        scrollFeedActiveSelectionRef.current = true;
        setSelectedStoryId(pending.storyId);
        setSelectedEpisodeId(pending.episodeId);
      }
      const viewportRect = viewport.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      viewport.scrollTop += targetRect.top - viewportRect.top;
      scrollPositionRef.current = { key: pending.key, top: viewport.scrollTop };
      pendingScrollFeedStartRef.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [readingMode, scrollFeed, selectedStoryId, selectedEpisodeId]);


  useEffect(() => {
    if (readingMode === "scroll" && scrollFeedActiveSelectionRef.current) { scrollFeedActiveSelectionRef.current = false; return; }
    if (readerContentRef.current) { readerContentRef.current.scrollTop = 0; readerContentRef.current.scrollLeft = 0; }
    setReaderProgress(0);
    setCurrentPage(0);
    setPageTurnDirection("");
    pageTurnLockRef.current = false;
    scrollPositionRef.current = { key: selectedContentKey, top: 0 };
    if (scrollEndTimerRef.current) { window.clearTimeout(scrollEndTimerRef.current); scrollEndTimerRef.current = null; }
    if (scrollUnlockTimerRef.current) { window.clearTimeout(scrollUnlockTimerRef.current); scrollUnlockTimerRef.current = null; }
    scrollBoundaryLockRef.current = false;
    if (pageTurnTimerRef.current) window.clearTimeout(pageTurnTimerRef.current);
    if (pageTurnAnimationRef.current) { pageTurnAnimationRef.current.cancel(); pageTurnAnimationRef.current = null; }
  }, [selectedStoryId, selectedEpisodeId, readingMode, selectedContentKey]);

  useEffect(() => () => {
    if (pageTurnTimerRef.current) window.clearTimeout(pageTurnTimerRef.current);
    if (pageTurnAnimationRef.current) pageTurnAnimationRef.current.cancel();
    if (scrollEndTimerRef.current) window.clearTimeout(scrollEndTimerRef.current);
    if (scrollUnlockTimerRef.current) window.clearTimeout(scrollUnlockTimerRef.current);
    if (scrollFeedSaveTimerRef.current) window.clearTimeout(scrollFeedSaveTimerRef.current);
    pageTurnAnimationRef.current = null;
    pageTurnLockRef.current = false;
  }, []);

  useLayoutEffect(() => {
    const episodeKey = currentPageLayoutKey;
    if (readingMode !== "page") { setPageLayouts([]); setPageLayoutsEpisodeKey(episodeKey); return undefined; }
    const viewport = readerContentRef.current;
    const measureRoot = readerMeasureRef.current;
    if (!viewport || !measureRoot) return undefined;
    let frame = 0;
    const measure = () => {
      measureRoot.style.width = `${Math.max(1, viewport.clientWidth)}px`;
      const sheet = measureRoot.querySelector(".reader-page-measure-sheet");
      if (!sheet) return;
      const sheetStyle = window.getComputedStyle(sheet);
      const verticalPadding = (parseFloat(sheetStyle.paddingTop) || 0) + (parseFloat(sheetStyle.paddingBottom) || 0);
      const availableHeight = Math.max(120, viewport.clientHeight - verticalPadding);
      const itemElements = Array.from(sheet.querySelectorAll(".reader-page-items > .reader-page-item"));
      const nextPages = [];
      let currentItems = [];
      let usedHeight = 0;
      itemElements.forEach((item, index) => {
        const itemHeight = Math.max(1, Math.ceil(item.getBoundingClientRect().height));
        if (currentItems.length && usedHeight + itemHeight > availableHeight) { nextPages.push(currentItems); currentItems = []; usedHeight = 0; }
        currentItems.push(index);
        usedHeight += itemHeight;
      });
      if (currentItems.length) nextPages.push(currentItems);
      if (!nextPages.length) nextPages.push([]);
      setPageLayouts((previous) => previous.length === nextPages.length && previous.every((page, pageIndex) => page.length === nextPages[pageIndex].length && page.every((itemIndex, itemIndexPosition) => itemIndex === nextPages[pageIndex][itemIndexPosition])) ? previous : nextPages);
      setPageLayoutsEpisodeKey(episodeKey);
      const pendingPosition = pendingEpisodePositionRef.current;
      if (pendingPosition?.key === selectedContentKey && !contentLoading && contentReadyKey === selectedContentKey) {
        const targetPage = pendingPosition.position === "end" ? nextPages.length - 1 : 0;
        setCurrentPage(targetPage);
        setReaderProgress(nextPages.length > 1 ? targetPage / (nextPages.length - 1) * 100 : 0);
        pendingEpisodePositionRef.current = null;
      } else setCurrentPage((previous) => Math.min(Math.max(0, previous), nextPages.length - 1));
    };
    const scheduleMeasure = () => { if (frame) window.cancelAnimationFrame(frame); frame = window.requestAnimationFrame(measure); };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleMeasure) : null;
    observer?.observe(viewport);
    window.addEventListener("resize", scheduleMeasure);
    return () => { if (frame) window.cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("resize", scheduleMeasure); };
  }, [readingMode, pageContentItems, fontSize, uiScale, lineSpacing, fontFamily, selectedStoryId, selectedEpisodeId, currentPageLayoutKey, selectedContentKey, contentLoading, contentReadyKey]);
  useEffect(() => {
    const pending = pendingEpisodePositionRef.current;
    if (readingMode !== "scroll" || pending?.key !== selectedContentKey || contentLoading || contentReadyKey !== selectedContentKey) return undefined;
    const frame = requestAnimationFrame(() => {
      if (pendingEpisodePositionRef.current !== pending) return;
      const viewport = readerContentRef.current;
      if (!viewport) return;
      scrollBoundaryLockRef.current = true;
      viewport.scrollTo({ top: pending.position === "end" ? viewport.scrollHeight : 0, behavior: "auto" });
      scrollPositionRef.current = { key: selectedContentKey, top: viewport.scrollTop };
      pendingEpisodePositionRef.current = null;
      if (scrollUnlockTimerRef.current) window.clearTimeout(scrollUnlockTimerRef.current);
      scrollUnlockTimerRef.current = window.setTimeout(() => { scrollBoundaryLockRef.current = false; scrollUnlockTimerRef.current = null; }, 450);
    });
    return () => cancelAnimationFrame(frame);
  }, [readingMode, selectedContentKey, contentLoading, contentReadyKey, lines.length]);
  useEffect(() => {
    const pending = pendingEpisodeTransitionRef.current;
    if (!pending || pending.key !== selectedContentKey || readingMode !== "page" || contentLoading || contentReadyKey !== selectedContentKey || pageLayoutsEpisodeKey !== currentPageLayoutKey) return undefined;
    const frame = requestAnimationFrame(() => {
      if (pendingEpisodeTransitionRef.current !== pending) return;
      pendingEpisodeTransitionRef.current = null;
      pageTurnLockRef.current = true;
      setPageTurnDirection(pending.direction);
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedContentKey, readingMode, contentLoading, contentReadyKey, pageLayoutsEpisodeKey, currentPageLayoutKey]);
  useEffect(() => {
    if (readingMode === "page") setReaderProgress(pageLayouts.length > 1 ? currentPage / (pageLayouts.length - 1) * 100 : 0);
  }, [readingMode, pageLayouts.length, currentPage]);
  useEffect(() => {
    const saved = pendingRestoreRef.current;
    if (!saved || selectedStoryId !== saved.storyId || selectedEpisodeId !== saved.episodeId || contentLoading || contentReadyKey !== selectedContentKey || !catalogReadyRef.current) return undefined;
    if (readingMode === "page" && (!pageLayouts.length || pageLayoutsEpisodeKey !== currentPageLayoutKey)) return undefined;
    if (readingMode === "scroll" && (!scrollFeed.length || scrollFeedLoading)) return undefined;
    const frame = requestAnimationFrame(() => {
      if (pendingRestoreRef.current !== saved) return;
      const viewport = readerContentRef.current;
      if (!viewport) return;
      if (readingMode === "page") {
        const targetPage = Math.min(pageLayouts.length - 1, Math.max(0, saved.pageIndex));
        setCurrentPage(targetPage);
        setReaderProgress(pageLayouts.length > 1 ? targetPage / (pageLayouts.length - 1) * 100 : 0);
      } else {
        const targetSection = Array.from(viewport.querySelectorAll(".reader-scroll-episode")).find((element) => element.dataset.storyId === saved.storyId && element.dataset.episodeId === saved.episodeId);
        if (!targetSection) return;
        const viewportRect = viewport.getBoundingClientRect();
        const sectionRect = targetSection.getBoundingClientRect();
        const sectionStart = viewport.scrollTop + sectionRect.top - viewportRect.top;
        const sectionHeight = Math.max(1, targetSection.offsetHeight);
        const sectionMaxScroll = Math.max(0, sectionHeight - viewport.clientHeight);
        const anchor = Number.isInteger(saved.lineIndex) ? targetSection.querySelector(`.reader-dialogue-line[data-line-index="${saved.lineIndex}"]`) : null;
        if (anchor) {
          const anchorRect = anchor.getBoundingClientRect();
          const anchorDocumentTop = viewport.scrollTop + anchorRect.top - viewportRect.top;
          viewport.scrollTop = Math.max(0, sectionStart + Math.min(sectionMaxScroll, anchorDocumentTop - sectionStart - saved.lineOffset));
        } else viewport.scrollTop = Math.max(0, sectionStart + Math.min(sectionMaxScroll, saved.scrollRatio * sectionMaxScroll));
        scrollPositionRef.current = { key: selectedContentKey, top: viewport.scrollTop };
        setReaderProgress(sectionMaxScroll > 0 ? Math.min(100, Math.max(0, (viewport.scrollTop - sectionStart) / sectionMaxScroll * 100)) : 0);
      }
      pendingRestoreRef.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingRestoreRef, catalogReadyRef, selectedStoryId, selectedEpisodeId, contentLoading, contentReadyKey, selectedContentKey, readingMode, pageLayouts, pageLayoutsEpisodeKey, currentPageLayoutKey, lines.length, scrollFeed, scrollFeedLoading]);

  const persistScrollFeedProgress = useCallback(() => {
    const viewport = readerContentRef.current;
    if (!viewport || !scrollFeedRef.current.length) return;
    const viewportRect = viewport.getBoundingClientRect();
    const viewportTop = viewport.scrollTop;
    const viewportBottom = viewportTop + viewport.clientHeight;
    const sections = Array.from(viewport.querySelectorAll(".reader-scroll-episode[data-story-id][data-episode-id]"));
    if (!sections.length) return;
    let activeSaved = null;
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      const sectionTop = viewport.scrollTop + rect.top - viewportRect.top;
      const sectionHeight = Math.max(1, section.offsetHeight);
      const sectionBottom = sectionTop + sectionHeight;
      const clientHeight = Math.max(1, viewport.clientHeight);
      const visibleTop = Math.max(sectionTop, viewportTop);
      const visibleBottom = Math.min(sectionBottom, viewportBottom);
      const exposed = Math.max(0, visibleBottom - visibleTop);
      const historyKey = makeReaderEpisodeProgressKey(section.dataset.storyId, section.dataset.episodeId);
      const previousRecord = readerHistoryRef.current[historyKey];
      if (exposed > 0) scrollFeedSeenEpisodesRef.current.add(historyKey);
      const wasSeenInSession = scrollFeedSeenEpisodesRef.current.has(historyKey);
      const isPast = sectionBottom <= viewportTop + 2;
      const completedByScroll = wasSeenInSession && isPast;
      if (exposed <= 0 && !completedByScroll) continue;
      const maxSectionScroll = Math.max(0, sectionHeight - clientHeight);
      const localScrollTop = Math.max(0, Math.min(maxSectionScroll, viewportTop - sectionTop));
      const totalPages = Math.max(1, Math.ceil(sectionHeight / clientHeight));
      const isCompleted = previousRecord?.isCompleted === true || completedByScroll;
      const currentPageIndex = isCompleted ? totalPages - 1 : Math.max(0, Math.floor(localScrollTop / clientHeight));
      const pageIndex = previousRecord?.isCompleted ? totalPages - 1 : currentPageIndex;
      const reachedPages = Math.min(totalPages, pageIndex + 1);
      const readPages = isCompleted ? totalPages : Math.min(totalPages, Math.max(previousRecord?.readPages || 0, reachedPages));
      const lineElements = Array.from(section.querySelectorAll(".reader-dialogue-line[data-line-index]"));
      const anchor = lineElements.find((element) => { const lineRect = element.getBoundingClientRect(); return lineRect.bottom > viewportRect.top + 1 && lineRect.top < viewportRect.bottom - 1; });
      const anchorRect = anchor?.getBoundingClientRect();
      const saved = writeReaderProgress({
        storyId: section.dataset.storyId, episodeId: section.dataset.episodeId, readingMode: "scroll", pageIndex, totalPages, readPages, isCompleted,
        lineIndex: anchor ? Number(anchor.dataset.lineIndex) : null,
        lineOffset: anchor && anchorRect ? anchorRect.top - viewportRect.top : 0,
        scrollTop: localScrollTop, scrollRatio: maxSectionScroll > 0 ? localScrollTop / maxSectionScroll : 0,
        clientHeight, scrollHeight: sectionHeight,
      });
      if (saved) {
        const key = makeReaderEpisodeProgressKey(saved.storyId, saved.episodeId);
        const current = readerHistoryRef.current[key];
        if (!current || current.readPages !== saved.readPages || current.totalPages !== saved.totalPages || current.isCompleted !== saved.isCompleted || current.pageIndex !== saved.pageIndex) {
          readerHistoryRef.current = { ...readerHistoryRef.current, [key]: saved };
          setReaderHistory((previous) => ({ ...previous, [key]: saved }));
        }
        if (saved.storyId === selectedStoryId && saved.episodeId === selectedEpisodeId) activeSaved = saved;
      }
    }
    if (activeSaved) {
      const key = makeReaderEpisodeProgressKey(activeSaved.storyId, activeSaved.episodeId);
      try { localStorage.setItem("ba-story-reader-progress", JSON.stringify(activeSaved)); } catch {}
    }
  }, [selectedStoryId, selectedEpisodeId]);
  const scrollFeedProgressSaverRef = useRef(persistScrollFeedProgress);
  scrollFeedProgressSaverRef.current = persistScrollFeedProgress;

  const persistCurrentProgress = useCallback((overrides = {}) => {
    if (readingMode === "scroll") {
      if (scrollFeedRef.current.length) { persistScrollFeedProgress(); return; }
      if (scrollFeedLoading) return;
    }
    if (!selectedStoryId || !selectedEpisodeId || contentLoading || contentError || contentReadyKey !== selectedContentKey || !lines.length) return;
    const pending = pendingRestoreRef.current;
    if (pending && pending.storyId === selectedStoryId && pending.episodeId === selectedEpisodeId) return;
    const viewport = readerContentRef.current;
    if (!viewport) return;
    if (readingMode === "page" && (!pageLayouts.length || pageLayoutsEpisodeKey !== currentPageLayoutKey)) return;
    const clientHeight = viewport.clientHeight || 0;
    const scrollHeight = viewport?.scrollHeight || 0;
    const scrollTop = viewport?.scrollTop || 0;
    const maxScroll = Math.max(0, scrollHeight - clientHeight);
    const viewportRect = viewport?.getBoundingClientRect();
    const visibleLines = viewport ? Array.from(viewport.querySelectorAll(".reader-dialogue-line[data-line-index]")) : [];
    const anchor = visibleLines.find((element) => { const rect = element.getBoundingClientRect(); return rect.bottom > (viewportRect?.top || 0) + 1 && rect.top < (viewportRect?.bottom || 0) - 1; });
    const anchorRect = anchor?.getBoundingClientRect();
    const pageIndex = readingMode === "page" ? Math.max(0, Number.isInteger(overrides.pageIndex) ? overrides.pageIndex : currentPage) : Math.max(0, Math.floor(scrollTop / Math.max(1, clientHeight)));
    const totalPages = readingMode === "page" ? Math.max(1, pageLayouts.length) : Math.max(1, Math.ceil(scrollHeight / Math.max(1, clientHeight)));
    const reachedEnd = readingMode === "page"
      ? pageLayouts.length > 0 && pageLayoutsEpisodeKey === currentPageLayoutKey && pageIndex >= pageLayouts.length - 1
      : clientHeight > 0 && scrollHeight > 0 && (maxScroll <= 1 || maxScroll - scrollTop <= Math.max(24, clientHeight * .025));
    const historyKey = makeReaderEpisodeProgressKey(selectedStoryId, selectedEpisodeId);
    const isCompleted = reachedEnd || readerHistoryRef.current[historyKey]?.isCompleted === true;
    const readPages = isCompleted ? totalPages : Math.min(totalPages, pageIndex + 1);
    const saved = writeReaderProgress({
      storyId: selectedStoryId, episodeId: selectedEpisodeId, readingMode, pageIndex, totalPages, readPages, isCompleted,
      lineIndex: anchor ? Number(anchor.dataset.lineIndex) : null,
      lineOffset: anchor && viewportRect && anchorRect ? anchorRect.top - viewportRect.top : 0,
      scrollTop, scrollRatio: maxScroll > 0 ? Math.max(0, Math.min(1, scrollTop / maxScroll)) : readerProgress / 100,
      clientHeight, scrollHeight,
    });
    if (saved && !overrides.silent) {
      readerHistoryRef.current = { ...readerHistoryRef.current, [historyKey]: saved };
      setReaderHistory((previous) => previous[historyKey]?.readPages === saved.readPages && previous[historyKey]?.totalPages === saved.totalPages && previous[historyKey]?.isCompleted === saved.isCompleted ? previous : { ...previous, [historyKey]: saved });
    }
  }, [selectedStoryId, selectedEpisodeId, readingMode, scrollFeedLoading, currentPage, pageLayouts.length, pageLayoutsEpisodeKey, currentPageLayoutKey, readerProgress, contentLoading, contentError, contentReadyKey, selectedContentKey, lines.length, pendingRestoreRef, persistScrollFeedProgress]);
  const progressSaverRef = useRef(persistCurrentProgress);
  progressSaverRef.current = persistCurrentProgress;
  useEffect(() => () => progressSaverRef.current?.({ silent: true }), []);

  useEffect(() => {
    if (!catalogReadyRef.current || !selectedStoryId || !selectedEpisodeId || contentLoading) return undefined;
    const pending = pendingRestoreRef.current;
    if (pending && pending.storyId === selectedStoryId && pending.episodeId === selectedEpisodeId) return undefined;
    if (pending) pendingRestoreRef.current = null;
    const save = () => persistCurrentProgress();
    const saveOnPageHide = () => persistCurrentProgress({ silent: true });
    const timer = window.setTimeout(save, 180);
    window.addEventListener("pagehide", saveOnPageHide);
    return () => { window.clearTimeout(timer); window.removeEventListener("pagehide", saveOnPageHide); };
  }, [catalogReadyRef, pendingRestoreRef, persistCurrentProgress, lines.length, contentLoading]);

  const updateFontSize = useCallback((next) => {
    const value = Math.min(34, Math.max(16, next));
    setFontSize(value);
    try { localStorage.setItem("ba-story-reader-font-size", String(value)); } catch {}
  }, []);
  const goToPage = useCallback((nextPage) => {
    if (readingMode !== "page") return;
    const target = Math.max(0, Math.min(Math.max(0, pageLayouts.length - 1), Number(nextPage) || 0));
    if (pageTurnTimerRef.current) window.clearTimeout(pageTurnTimerRef.current);
    if (pageTurnAnimationRef.current) { pageTurnAnimationRef.current.cancel(); pageTurnAnimationRef.current = null; }
    pageTurnLockRef.current = false;
    setPageTurnDirection("");
    setCurrentPage(target);
    setReaderProgress(pageLayouts.length > 1 ? target / (pageLayouts.length - 1) * 100 : 0);
    persistCurrentProgress({ pageIndex: target });
  }, [readingMode, pageLayouts.length, persistCurrentProgress]);

    const jumpToCurrentVoice = useCallback(() => {
    if (!playingVoiceKey) return;
    const queueItem = autoPlayQueueRef.current[autoPlayIndexRef.current];
    const lineIndex = Number.isInteger(queueItem?.index) ? queueItem.index : lines.findIndex((line, index) => `${line.groupId || "story"}-${index}` === playingVoiceKey);
    if (lineIndex < 0) return;
    if (readingMode === "page") {
      const itemIndex = pageContentItems.findIndex((item) => item.kind === "line" && item.lineIndex === lineIndex);
      const targetPage = pageLayouts.findIndex((page) => page.includes(itemIndex));
      if (targetPage >= 0) goToPage(targetPage);
    } else {
      const container = readerContentRef.current;
      const lineRefKey = readingMode === "scroll" ? `${selectedStoryId}::${selectedEpisodeId}::${lineIndex}` : lineIndex;
      const lineElement = lineElementRefs.current.get(lineRefKey);
      if (container && lineElement) {
        const lineRect = lineElement.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const targetTop = container.scrollTop + lineRect.top - containerRect.top - container.clientHeight / 2 + lineRect.height / 2;
        container.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
      }
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const currentElement = lineElementRefs.current.get(readingMode === "scroll" ? `${selectedStoryId}::${selectedEpisodeId}::${lineIndex}` : lineIndex);
      if (!currentElement) return;
      currentElement.classList.remove("is-voice-jump");
      void currentElement.offsetWidth;
      currentElement.classList.add("is-voice-jump");
      window.setTimeout(() => currentElement.classList.remove("is-voice-jump"), 1150);
    }));
  }, [playingVoiceKey, lines, readingMode, selectedStoryId, selectedEpisodeId, pageContentItems, pageLayouts, goToPage]);

  const turnPage = useCallback((direction) => {
    if (readingMode !== "page" || pageTurnLockRef.current) return;
    const lastPage = Math.max(0, pageLayouts.length - 1);
    const atEpisodeEdge = direction < 0 ? currentPage <= 0 : currentPage >= lastPage;
    if (atEpisodeEdge) {
      if (pageLayoutsEpisodeKey !== currentPageLayoutKey || contentLoading) return;
      const canMove = direction < 0 ? canPreviousEpisode : canNextEpisode;
      if (!canMove) return;
      if (pageEffect === "none") { changeEpisodeRef.current?.(direction, { fromPageEdge: true }); return; }
      if (pageTurnTimerRef.current) window.clearTimeout(pageTurnTimerRef.current);
      if (pageTurnAnimationRef.current) { pageTurnAnimationRef.current.cancel(); pageTurnAnimationRef.current = null; }
      pageTurnLockRef.current = true;
      setPageTurnDirection(direction < 0 ? "previous-exit" : "next-exit");
      pageTurnTimerRef.current = window.setTimeout(() => {
        changeEpisodeRef.current?.(direction, { fromPageEdge: true });
        pageTurnTimerRef.current = null;
      }, 180);
      return;
    }
    const target = Math.max(0, Math.min(lastPage, currentPage + (direction < 0 ? -1 : 1)));
    if (target === currentPage) return;
    const turn = direction < 0 ? "previous" : "next";
    if (pageEffect === "none") {
      setCurrentPage(target);
      setReaderProgress(lastPage > 0 ? target / lastPage * 100 : 0);
      persistCurrentProgress({ pageIndex: target });
      return;
    }
    if (pageTurnTimerRef.current) window.clearTimeout(pageTurnTimerRef.current);
    if (pageTurnAnimationRef.current) { pageTurnAnimationRef.current.cancel(); pageTurnAnimationRef.current = null; }
    pageTurnLockRef.current = true;
    setPageTurnDirection(`${turn}-exit`);
    // Keep the old page mounted for its exit phase; only then mount the target page.
    pageTurnTimerRef.current = window.setTimeout(() => {
      setCurrentPage(target);
      setReaderProgress(lastPage > 0 ? target / lastPage * 100 : 0);
      persistCurrentProgress({ pageIndex: target });
      setPageTurnDirection(`${turn}-enter`);
      pageTurnTimerRef.current = null;
    }, 180);
  }, [currentPage, readingMode, pageLayouts.length, pageEffect, persistCurrentProgress, pageLayoutsEpisodeKey, currentPageLayoutKey, contentLoading, canPreviousEpisode, canNextEpisode]);

  useEffect(() => {
    if (!pageTurnDirection.endsWith("-enter")) return undefined;
    const node = pageSheetRef.current;
    const turn = pageTurnDirection.startsWith("previous") ? "previous" : "next";
    if (!node) {
      pageTurnLockRef.current = false;
      setPageTurnDirection("");
      return undefined;
    }
    const isPrevious = turn === "previous";
    const mode = pageEffect === "none" || pageEffect === "vertical" ? "cover" : pageEffect;
    const fromSide = isPrevious ? -1 : 1;
    const fromClip = isPrevious ? "inset(0 88% 0 0)" : "inset(0 0 0 88%)";
    let frames;
    if (mode === "simulate") {
      node.style.transformOrigin = isPrevious ? "right center" : "left center";
      frames = [
        { opacity: 0.04, filter: "blur(1.4px) brightness(.72)", transform: `perspective(1400px) rotateY(${isPrevious ? "13deg" : "-13deg"}) translateX(${fromSide * 28}px) scale(.985)`, clipPath: fromClip, offset: 0 },
        { opacity: 0.88, filter: "blur(.25px) brightness(.94)", transform: `perspective(1400px) rotateY(${isPrevious ? "3deg" : "-3deg"}) translateX(${fromSide * 5}px) scale(.997)`, clipPath: isPrevious ? "inset(0 30% 0 0)" : "inset(0 0 0 30%)", offset: .58 },
        { opacity: 1, filter: "none", transform: "perspective(1400px) rotateY(0deg) translateX(0) scale(1)", clipPath: "inset(0)", offset: 1 },
      ];
    } else if (mode === "cover") {
      frames = [
        { opacity: 0.08, filter: "brightness(.72)", transform: `translateX(${fromSide * 20}px) scale(.992)`, clipPath: fromClip, offset: 0 },
        { opacity: .92, filter: "brightness(.96)", transform: `translateX(${fromSide * 3}px) scale(.999)`, clipPath: isPrevious ? "inset(0 34% 0 0)" : "inset(0 0 0 34%)", offset: .62 },
        { opacity: 1, filter: "none", transform: "translateX(0) scale(1)", clipPath: "inset(0)", offset: 1 },
      ];
    } else {
      frames = [
        { opacity: .06, filter: "blur(2px) brightness(.78)", transform: `translateX(${fromSide * 38}px) scale(.988)`, clipPath: "inset(0)", offset: 0 },
        { opacity: .9, filter: "blur(.3px) brightness(.97)", transform: `translateX(${fromSide * 5}px) scale(.998)`, clipPath: "inset(0)", offset: .65 },
        { opacity: 1, filter: "none", transform: "translateX(0) scale(1)", clipPath: "inset(0)", offset: 1 },
      ];
    }
    if (typeof node.animate !== "function") {
      const first = frames[0];
      node.style.transition = "none";
      node.style.opacity = String(first.opacity);
      node.style.filter = first.filter || "none";
      node.style.transform = first.transform || "none";
      node.style.clipPath = first.clipPath || "inset(0)";
      const raf = window.requestAnimationFrame(() => {
        node.style.transition = "opacity 620ms cubic-bezier(.18,.72,.16,1), filter 620ms cubic-bezier(.18,.72,.16,1), transform 620ms cubic-bezier(.18,.72,.16,1), clip-path 620ms cubic-bezier(.18,.72,.16,1)";
        node.style.opacity = "1";
        node.style.filter = "none";
        node.style.transform = "none";
        node.style.clipPath = "inset(0)";
      });
      const timer = window.setTimeout(() => {
        node.style.transition = ""; node.style.opacity = ""; node.style.filter = ""; node.style.transform = ""; node.style.clipPath = "";
        setPageTurnDirection(""); pageTurnLockRef.current = false;
      }, 620);
      return () => { window.cancelAnimationFrame(raf); window.clearTimeout(timer); };
    }
    const animation = node.animate(frames, { duration: 620, easing: "cubic-bezier(.18,.72,.16,1)", fill: "both" });
    pageTurnAnimationRef.current = animation;
    animation.onfinish = () => {
      if (pageTurnAnimationRef.current !== animation) return;
      pageTurnAnimationRef.current = null;
      animation.cancel();
      node.style.transformOrigin = "center";
      setPageTurnDirection("");
      pageTurnLockRef.current = false;
    };
    animation.oncancel = () => {
      if (pageTurnAnimationRef.current === animation) pageTurnAnimationRef.current = null;
    };
    return () => {
      if (pageTurnAnimationRef.current === animation) {
        animation.cancel();
        pageTurnAnimationRef.current = null;
      }
    };
  }, [pageTurnDirection, currentPage, pageEffect]);

    const getCurrentVisibleLineIndex = useCallback(() => {
    const container = readerContentRef.current;
    if (!container) return 0;
    const bounds = container.getBoundingClientRect();
    const visible = [];
    const activePrefix = `${selectedStoryId}::${selectedEpisodeId}::`;
    lineElementRefs.current.forEach((element, key) => {
      if (!element?.isConnected) return;
      let index = key;
      if (readingMode === "scroll") {
        if (typeof key !== "string" || !key.startsWith(activePrefix)) return;
        index = Number(key.slice(activePrefix.length));
        if (!Number.isFinite(index)) return;
      }
      const rect = element.getBoundingClientRect();
      if (rect.bottom > bounds.top + 2 && rect.top < bounds.bottom - 2 && rect.right > bounds.left + 2 && rect.left < bounds.right - 2) visible.push({ index, top: rect.top, left: rect.left });
    });
    visible.sort((a, b) => a.top - b.top || a.left - b.left);
    if (visible.length) return visible[0].index;
    const currentItems = pageLayouts[currentPage] || [];
    const firstLine = currentItems.map((itemIndex) => pageContentItems[itemIndex]).find((item) => item?.kind === "line" && item.line?.type === "line");
    return firstLine?.lineIndex ?? lines.findIndex((line) => line.type === "line");
  }, [lines, pageLayouts, currentPage, pageContentItems, readingMode, selectedStoryId, selectedEpisodeId]);

    const handlePageTouchStart = useCallback((event) => {
    if (readingMode !== "page" || !event.touches?.length) return;
    touchStartRef.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, [readingMode]);
  const handlePageTouchEnd = useCallback((event) => {
    if (readingMode !== "page" || !touchStartRef.current || !event.changedTouches?.length) return;
    const start = touchStartRef.current;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) suppressTapUntilRef.current = Date.now() + 700;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) turnPage(dx < 0 ? 1 : -1);
  }, [readingMode, turnPage]);

  useEffect(() => {
    if (!pendingSearchJump || contentLoading || selectedStoryId !== pendingSearchJump.storyId || selectedEpisodeId !== pendingSearchJump.episodeId || !lines.length || (readingMode === "scroll" && scrollFeedLoading)) return undefined;
    let frame = 0;
    frame = requestAnimationFrame(() => {
      const matchingLineIndexes = lines.map((line, index) => ({ line, index })).filter(({ line }) => (line.type === "line" && String(line.groupId) === String(pendingSearchJump.groupId) && line.speaker === pendingSearchJump.speaker && line.text === pendingSearchJump.text) || (line.type === "branchStart" && String(line.optionGroupId) === String(pendingSearchJump.groupId) && line.optionSpeaker === pendingSearchJump.speaker && line.optionText === pendingSearchJump.text)).map(({ index }) => index);
      const lineIndex = matchingLineIndexes[pendingSearchJump.matchOccurrence || 0] ?? matchingLineIndexes[0] ?? -1;
      const lineElement = lineElementRefs.current.get(readingMode === "scroll" ? `${pendingSearchJump.storyId}::${pendingSearchJump.episodeId}::${lineIndex}` : lineIndex);
      const container = readerContentRef.current;
      if (container) {
        if (readingMode === "page") {
          const itemIndex = pageContentItems.findIndex((item) => item.kind === "line" && item.lineIndex === lineIndex);
          const targetPage = pageLayouts.findIndex((page) => page.includes(itemIndex));
          if (targetPage >= 0) goToPage(targetPage);
        } else if (lineElement) lineElement.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      setPendingSearchJump(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingSearchJump, contentLoading, selectedStoryId, selectedEpisodeId, lines, readingMode, scrollFeedLoading, pageContentItems, pageLayouts, goToPage]);

  const playVoice = useCallback((line, key, fromAutoPlay = false) => {
    const audio = voiceAudioRef.current;
    const url = getLineVoiceUrl(line);
    if (!fromAutoPlay) {
      autoPlayActiveRef.current = false;
      autoPlayQueueRef.current = [];
      autoPlayIndexRef.current = -1;
      setAutoPlay(false);
    }
    if (!audio || !url) { notifyVoiceError(); return; }
    const targetUrl = new URL(url, window.location.href).href;
    if (voiceAudioKeyRef.current === key && audio.src === targetUrl && !audio.paused) {
      audio.pause();
      return;
    }
    if (voiceAudioKeyRef.current !== key || audio.src !== targetUrl) {
      audio.pause();
      audio.src = targetUrl;
      audio.load();
      audio.currentTime = 0;
      voiceAudioKeyRef.current = key;
      setAudioProgress(0);
      setAudioDuration(0);
    }
    setPlayingVoiceKey(key);
    const result = audio.play();
    if (result && typeof result.catch === "function") result.catch((error) => {
      console.warn("[剧情阅读器] 语音播放失败：", error);
      setAudioPaused(true);
      notifyVoiceError();
      if (fromAutoPlay) {
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        setAutoPlay(false);
        setPlayingVoiceKey("");
      }
    });
  }, [getLineVoiceUrl, notifyVoiceError]);

  const startAutoPlayFromIndex = useCallback((startIndex) => {
    const audio = voiceAudioRef.current;
    const start = Math.max(0, Number(startIndex) || 0);
    const contextPrefix = readingMode === "scroll" ? `${selectedStoryId}::${selectedEpisodeId}::` : "";
    const queue = lines.map((line, index) => ({ line, index, key: `${contextPrefix}${line.groupId || "story"}-${index}`, url: getLineVoiceUrl(line) }))
      .filter((item) => item.index >= start && item.line.type === "line" && item.line.autoPlayEligible !== false && item.url)
      .map((item) => ({ ...item, url: new URL(item.url, window.location.href).href }));
    if (!queue.length || !audio) { return false; }
    audio.pause();
    audio.currentTime = 0;
    autoPlayQueueRef.current = queue;
    autoPlayIndexRef.current = 0;
    autoPlayActiveRef.current = true;
    setAutoPlay(true);
    setAudioProgress(0);
    setAudioDuration(0);
    playVoice(queue[0].line, queue[0].key, true);
    return true;
  }, [lines, getLineVoiceUrl, playVoice, readingMode, selectedStoryId, selectedEpisodeId]);
  const startAutoPlayFromCurrentPage = useCallback(() => {
    const startIndex = getCurrentVisibleLineIndex();
    startAutoPlayFromIndex(startIndex < 0 ? 0 : startIndex);
  }, [getCurrentVisibleLineIndex, startAutoPlayFromIndex]);
  const toggleAutoPlay = useCallback(() => {
    const audio = voiceAudioRef.current;
    if (autoPlayActiveRef.current) {
      autoPlayActiveRef.current = false;
      autoPlayQueueRef.current = [];
      autoPlayIndexRef.current = -1;
      if (audio) { audio.pause(); audio.currentTime = 0; }
      voiceAudioKeyRef.current = "";
      setPlayingVoiceKey("");
      setAudioProgress(0);
      setAudioDuration(0);
      setAutoPlay(false);
      setAudioPaused(true);
      return;
    }
    startAutoPlayFromCurrentPage();
  }, [startAutoPlayFromCurrentPage]);
  const toggleAudioPause = useCallback(() => {
    const audio = voiceAudioRef.current;
    if (!audio || !playingVoiceKey) return;
    if (audio.paused) {
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => notifyVoiceError());
    } else audio.pause();
  }, [playingVoiceKey, notifyVoiceError]);
  const seekAudio = useCallback((value) => {
    const audio = voiceAudioRef.current;
    const next = Math.max(0, Math.min(audioDuration || 0, Number(value) || 0));
    setAudioProgress(next);
    if (audio && Number.isFinite(next)) audio.currentTime = next;
  }, [audioDuration]);
  const formatTime = (value) => {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };

  const chooseCategory = (next) => {
    persistCurrentProgress();
    pendingEpisodePositionRef.current = null;
    pendingEpisodeTransitionRef.current = null;
    setCategory(next);
    setSelectedStoryId("");
    setSelectedEpisodeId("");
    setExpandedCatalogGroups(new Set());
    setExpandedCatalogChapters(new Set());
    setActivePanel("catalog");
    setSearch("");
  };
  const expandScrollFeed = useCallback(async (direction) => {
    if (readingMode !== "scroll") return;
    const side = direction < 0 ? "before" : "after";
    if (scrollFeedExpansionLockRef.current[side]) return;
    const bounds = scrollFeedBoundsRef.current;
    const nextIndex = direction < 0 ? bounds.start - 1 : bounds.end + 1;
    if (nextIndex < 0 || nextIndex >= episodeSequence.length) return;
    scrollFeedExpansionLockRef.current[side] = true;
    const viewport = readerContentRef.current;
    const oldAnchor = direction < 0 ? viewport?.querySelector(`.reader-scroll-episode[data-sequence-index="${bounds.start}"]`) : null;
    const oldAnchorTop = oldAnchor?.getBoundingClientRect().top;
    const oldScrollTop = viewport?.scrollTop || 0;
    try {
      const item = episodeSequence[nextIndex];
      const entry = await loadEpisodeLines(item.storyId, item.episodeId);
      if (!entry || readingMode !== "scroll") return;
      if (direction < 0) {
        scrollFeedBoundsRef.current = { ...scrollFeedBoundsRef.current, start: nextIndex };
        setScrollFeed((current) => current.some((value) => value.key === entry.key) ? current : [entry, ...current]);
        requestAnimationFrame(() => {
          const currentViewport = readerContentRef.current;
          const anchor = currentViewport?.querySelector(`.reader-scroll-episode[data-sequence-index="${bounds.start}"]`);
          if (currentViewport && anchor && Number.isFinite(oldAnchorTop)) currentViewport.scrollTop = oldScrollTop + anchor.getBoundingClientRect().top - oldAnchorTop;
        });
      } else {
        scrollFeedBoundsRef.current = { ...scrollFeedBoundsRef.current, end: nextIndex };
        setScrollFeed((current) => current.some((value) => value.key === entry.key) ? current : [...current, entry]);
      }
    } catch (error) {
      console.warn("[便携式阅读器] 相邻话目加载失败：", error);
    } finally {
      scrollFeedExpansionLockRef.current[side] = false;
    }
  }, [readingMode, episodeSequence, loadEpisodeLines]);

  const changeEpisode = useCallback((delta, options = {}) => {
    const target = episodeSequence[selectedSequenceIndex + (delta < 0 ? -1 : 1)];
    if (!target) return false;
    if (readingMode === "scroll") {
      const viewport = readerContentRef.current;
      const targetSection = Array.from(viewport?.querySelectorAll(".reader-scroll-episode") || []).find((element) => element.dataset.storyId === target.storyId && element.dataset.episodeId === target.episodeId);
      if (viewport && targetSection) {
        const rect = targetSection.getBoundingClientRect();
        const viewportRect = viewport.getBoundingClientRect();
        let targetTop = viewport.scrollTop + rect.top - viewportRect.top;
        const saved = readReaderEpisodeProgress(target.storyId, target.episodeId);
        if (saved) {
          const sectionHeight = targetSection.offsetHeight;
          const maxLocal = Math.max(0, sectionHeight - viewport.clientHeight);
          const anchor = Number.isInteger(saved.lineIndex) ? targetSection.querySelector(`.reader-dialogue-line[data-line-index="${saved.lineIndex}"]`) : null;
          if (anchor) {
            const anchorRect = anchor.getBoundingClientRect();
            targetTop += Math.max(0, Math.min(maxLocal, anchorRect.top - rect.top - saved.lineOffset));
          } else targetTop += Math.max(0, Math.min(maxLocal, saved.scrollRatio * maxLocal));
        }
        viewport.scrollTo({ top: targetTop, behavior: "smooth" });
        setActivePanel("");
        return true;
      }
    }
    persistCurrentProgress();
    const targetKey = `${target.storyId}::${target.episodeId}::${language}`;
    const savedTarget = readReaderEpisodeProgress(target.storyId, target.episodeId);
    pendingRestoreRef.current = savedTarget;
    pendingEpisodePositionRef.current = readingMode === "page" && !savedTarget ? { key: targetKey, position: options.fromPageEdge && delta < 0 ? "end" : "start" } : null;
    pendingEpisodeTransitionRef.current = options.fromPageEdge && readingMode === "page" && pageEffect !== "none"
      ? { key: targetKey, direction: delta < 0 ? "previous-enter" : "next-enter" }
      : null;
    setSelectedStoryId(target.storyId);
    setSelectedEpisodeId(target.episodeId);
    setSearch("");
    setActivePanel("");
    return true;
  }, [episodeSequence, selectedSequenceIndex, persistCurrentProgress, language, readingMode, pageEffect, pendingRestoreRef]);
  changeEpisodeRef.current = changeEpisode;
  const searchUi = SEARCH_LABELS[language] || SEARCH_LABELS.cn;
  const { textQuery, textSearchResults, textSearchLoading, textSearchError, searchSort, setSearchSort, searchTab, runTextSearch, changeSearchScope, handleTextQueryChange, clearTextQuery, groupedTextSearchResults } = useStorySearch({ catalog, selectedStory, selectedEpisode, language, characterNames, labels, userName, searchUi });
  const openTextSearch = () => { setActivePanel("search"); changeSearchScope("full"); window.setTimeout(() => document.getElementById("reader-full-search")?.focus(), 90); };
  const jumpToSearchResult = (result) => {
    persistCurrentProgress();
    pendingEpisodePositionRef.current = null;
    pendingEpisodeTransitionRef.current = null;
    setPendingSearchJump({ storyId: result.storyId, episodeId: result.episodeId, groupId: result.groupId, speaker: result.speaker, text: result.text, matchOccurrence: result.matchOccurrence });
    setSelectedStoryId(result.storyId);
    setSelectedEpisodeId(result.episodeId);
    setControlsVisible(false);
    setActivePanel("");
  };
  const handleReaderBackgroundClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('button, input, select, textarea, a, [role="button"], .reader-bottom-sheet')) return;
    if (Date.now() < suppressTapUntilRef.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontalRatio = bounds.width > 0 ? (event.clientX - bounds.left) / bounds.width : 0.5;
    if (readingMode === "page" && horizontalRatio < 0.30) { setControlsVisible(false); turnPage(-1); return; }
    if (readingMode === "page" && horizontalRatio >= 0.70) { setControlsVisible(false); turnPage(1); return; }
    setControlsVisible((visible) => !visible);
  };

  useEffect(() => () => {
    if (pageTurnTimerRef.current) window.clearTimeout(pageTurnTimerRef.current);
    pageTurnLockRef.current = false;
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
  }, []);
  const choosePageEffect = (effect) => { persistCurrentProgress(); pendingRestoreRef.current = readReaderEpisodeProgress(selectedStoryId, selectedEpisodeId); setPageEffect(effect); setReadingMode(effect === "vertical" ? "scroll" : "page"); };
  const renderStoryLine = (line, index, measure = false, contextKey = "") => {
    const lineRefKey = contextKey ? `${contextKey}::${index}` : index;
    const lineKeyPrefix = contextKey ? `${contextKey}::` : "";
    if (line.type === "divider") return <div className="reader-group-divider" key={`${lineKeyPrefix}divider-${line.groupId}-${index}`}><span>{line.label}</span></div>;
    if (line.type === "nextEpisode") return <section className="reader-next-episode" key={`${lineKeyPrefix}next-episode-${line.groupId || "story"}-${index}`} aria-label={line.title}><span>{line.subtitle}</span><h2>{line.title}</h2></section>;
    if (line.type === "branchStart") return <div ref={measure ? undefined : (element) => { if (element) lineElementRefs.current.set(lineRefKey, element); else lineElementRefs.current.delete(lineRefKey); }} className="reader-branch-heading" data-line-index={index} key={`${lineKeyPrefix}branch-start-${line.branchCluster}-${line.selectionGroup}`}><span>{line.label}</span></div>;
    if (line.type === "branchEnd") return <div className="reader-branch-end" key={`${lineKeyPrefix}branch-end-${line.branchCluster}-${line.selectionGroup}`} />;
    const voiceKey = `${lineKeyPrefix}${line.groupId || "story"}-${index}`;
    const voiceUrl = getLineVoiceUrl(line);
    const availableVoiceLanguages = Object.entries(line?.voiceUrls || {}).filter(([, url]) => typeof url === "string" && url.trim()).map(([lang]) => lang);
    const hasVoice = Boolean(voiceUrl);
    const actualVoiceLanguage = [voiceLanguage, "jp", "cn", "kr"].find((lang) => availableVoiceLanguages.includes(lang)) || availableVoiceLanguages[0] || voiceLanguage;
    const isCurrentVoice = !measure && playingVoiceKey === voiceKey;
    const isPlaying = isCurrentVoice && !audioPaused;
    return <p ref={measure ? undefined : (element) => { if (element) lineElementRefs.current.set(lineRefKey, element); else lineElementRefs.current.delete(lineRefKey); }} className={`reader-dialogue-line ${hasVoice ? "has-voice" : ""} ${isCurrentVoice ? "is-voice-current" : ""}`} key={`${lineKeyPrefix}line-${index}`} data-line-index={index} style={{ fontSize: `${fontSize * uiScale}px`, lineHeight: lineSpacing }}><strong>{line.speaker}:</strong><span className="reader-dialogue-text">{line.text}</span>{hasVoice && <button type="button" className={`reader-voice-button ${isPlaying ? "is-playing" : ""} ${isCurrentVoice ? "is-current" : ""}`} onClick={measure ? undefined : () => playVoice(line, voiceKey)} disabled={measure || !voiceUrl} tabIndex={measure ? -1 : undefined} title={voiceUrl ? `${t.voice} · ${t[`voice${actualVoiceLanguage[0].toUpperCase()}${actualVoiceLanguage.slice(1)}`] || actualVoiceLanguage.toUpperCase()}` : t.voiceUnavailable} aria-label={isPlaying ? t.pauseVoice : t.playVoice}>{isPlaying ? <Pause size={14} /> : <PlayCircle size={15} />}</button>}</p>;
  };
  const renderPageItem = (item, measure = false) => {
    if (!item) return null;
    let content = null;
    if (item.kind === "heading") content = <div className="reader-chapter-heading"><span>{selectedStory.title}</span><h2>{selectedEpisode.title}</h2>{selectedEpisode.description && <p>{selectedEpisode.description}</p>}</div>;
    else if (item.kind === "state") content = <div className={`reader-state-message ${item.error ? "is-error" : ""}`}>{item.text}</div>;
    else if (item.kind === "line") content = renderStoryLine(item.line, item.lineIndex, measure);
    return <div className="reader-page-item" data-page-item-index={item.key} key={item.key}>{content}</div>;
  };
  const canAutoPlay = lines.some((line) => line.type === "line" && line.autoPlayEligible !== false && getLineVoiceUrl(line));
  const currentAutoPlayItem = autoPlayQueueRef.current[autoPlayIndexRef.current] || null;
  const progressPercent = audioDuration > 0 ? Math.min(100, Math.max(0, audioProgress / audioDuration * 100)) : 0;
  const ui = READER_UI[language] || READER_UI.cn;
  const updateReaderProgress = useCallback((event) => {
    const element = event?.currentTarget || readerContentRef.current;
    if (!element) return;
    if (readingMode === "page") {
      setReaderProgress(pageLayouts.length > 1 ? currentPage / (pageLayouts.length - 1) * 100 : 0);
      return;
    }
    const sections = Array.from(element.querySelectorAll(".reader-scroll-episode[data-story-id][data-episode-id]"));
    if (sections.length) {
      const bounds = element.getBoundingClientRect();
      const pivot = bounds.top + Math.min(element.clientHeight * .36, 190);
      let active = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= pivot) active = section;
        else break;
      }
      const activeStoryId = active.dataset.storyId;
      const activeEpisodeId = active.dataset.episodeId;
      if (activeStoryId && activeEpisodeId && (activeStoryId !== selectedStoryId || activeEpisodeId !== selectedEpisodeId)) {
        scrollFeedActiveSelectionRef.current = true;
        setSelectedStoryId(activeStoryId);
        setSelectedEpisodeId(activeEpisodeId);
        scrollPositionRef.current = { key: `${activeStoryId}::${activeEpisodeId}::${language}`, top: element.scrollTop };
      }
      const sectionRect = active.getBoundingClientRect();
      const sectionStart = element.scrollTop + sectionRect.top - bounds.top;
      const sectionHeight = Math.max(1, active.offsetHeight);
      const sectionMax = Math.max(0, sectionHeight - element.clientHeight);
      const sectionTotalPages = Math.max(1, Math.ceil(sectionHeight / Math.max(1, element.clientHeight)));
      const sectionLocalTop = Math.max(0, Math.min(sectionMax, element.scrollTop - sectionStart));
      const sectionCurrentPage = Math.min(sectionTotalPages, Math.max(1, Math.floor(sectionLocalTop / Math.max(1, element.clientHeight)) + 1));
      setScrollPageLabel(`${sectionCurrentPage}/${sectionTotalPages}`);
      setReaderProgress(sectionMax > 0 ? Math.max(0, Math.min(100, sectionLocalTop / sectionMax * 100)) : 0);
      if (!scrollFeedSaveTimerRef.current) scrollFeedSaveTimerRef.current = window.setTimeout(() => { scrollFeedSaveTimerRef.current = null; scrollFeedProgressSaverRef.current?.(); }, 260);
      const startIndex = Number(sections[0]?.dataset.sequenceIndex);
      const endIndex = Number(sections[sections.length - 1]?.dataset.sequenceIndex);
      if (element.scrollTop < element.clientHeight * 1.35 && Number.isFinite(startIndex) && startIndex > 0) expandScrollFeed(-1);
      if (element.scrollHeight - (element.scrollTop + element.clientHeight) < element.clientHeight * 1.45 && Number.isFinite(endIndex) && endIndex < episodeSequence.length - 1) expandScrollFeed(1);
      scrollPositionRef.current = { key: `${activeStoryId}::${activeEpisodeId}::${language}`, top: element.scrollTop };
      return;
    }
    const max = element.scrollHeight - element.clientHeight;
    const top = element.scrollTop;
    setReaderProgress(max > 0 ? Math.max(0, Math.min(100, top / max * 100)) : 0);
  }, [readingMode, pageLayouts.length, currentPage, selectedStoryId, selectedEpisodeId, language, episodeSequence.length, expandScrollFeed, persistScrollFeedProgress]);

  useEffect(() => { if (readingMode === "scroll") setScrollPageLabel("1/1"); }, [readingMode, selectedStoryId, selectedEpisodeId]);
  useEffect(() => { if (readingMode !== "scroll" || scrollFeedLoading) return undefined; const frame = requestAnimationFrame(() => updateReaderProgress()); return () => cancelAnimationFrame(frame); }, [readingMode, selectedStoryId, selectedEpisodeId, scrollFeed.length, scrollFeedLoading, updateReaderProgress]);

  const seekReaderProgress = useCallback((value) => {
    const element = readerContentRef.current;
    if (!element) return;
    const ratio = Math.max(0, Math.min(100, Number(value) || 0)) / 100;
    if (readingMode === "page") goToPage(Math.round(ratio * Math.max(0, pageLayouts.length - 1)));
    else {
      const active = Array.from(element.querySelectorAll(".reader-scroll-episode")).find((section) => section.dataset.storyId === selectedStoryId && section.dataset.episodeId === selectedEpisodeId);
      if (active) {
        const viewportRect = element.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        const activeStart = element.scrollTop + activeRect.top - viewportRect.top;
        const activeMax = Math.max(0, active.offsetHeight - element.clientHeight);
        element.scrollTo({ top: activeStart + ratio * activeMax, behavior: "auto" });
      } else element.scrollTo({ top: ratio * Math.max(0, element.scrollHeight - element.clientHeight), behavior: "auto" });
      setReaderProgress(ratio * 100);
    }
  }, [readingMode, pageLayouts.length, goToPage, selectedStoryId, selectedEpisodeId]);

  const openExportSelection = () => {
    const groupIds = new Set();
    const chapterIds = new Set();
    for (const story of catalog) {
      if (story.category === "main" && Number(story.mainPart) > 0) {
        groupIds.add(`main-volume-${story.mainPart}:${story.mainVolumeId}`);
        chapterIds.add(story.id);
      } else groupIds.add(story.volume ? `${story.category}:volume:${story.volume}` : `${story.category}:story:${story.id}`);
    }
    setCategory("all");
    setSearch("");
    setExpandedCatalogGroups(groupIds);
    setExpandedCatalogChapters(chapterIds);
    setControlsVisible(false);
    setActivePanel("exportSelection");
  };
  const toggleExportEpisode = (storyId, episodeId) => {
    const key = makeEpisodeSelectionKey(storyId, episodeId);
    setSelectedExportEpisodeKeys((current) => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  };
  const selectVisibleExportEpisodes = () => {
    const visibleKeys = visibleStories.flatMap((story) => (story.displayEpisodes || story.episodes).map((episode) => makeEpisodeSelectionKey(story.id, episode.id)));
    setSelectedExportEpisodeKeys((current) => new Set([...current, ...visibleKeys]));
  };
  const openExportDialog = () => {
    if (!selectedExportEpisodeKeys.size) { showNotice(ui.noExportSelection); return; }
    setExportError("");
    setExportDialogOpen(true);
    setActivePanel("");
  };
  const handleExportConfirm = async () => {
    if (exportBusy) return;
    const selectedEpisodes = catalog.flatMap((story) => story.episodes.filter((episode) => selectedExportEpisodeKeys.has(makeEpisodeSelectionKey(story.id, episode.id))).map((episode) => ({ story, episode })));
    if (!selectedEpisodes.length) { setExportError(ui.noExportContent); return; }
    const fileName = normalizeTxtFileName(exportFileName);
    setExportBusy(true);
    setExportError("");
    try {
      // Android 不弹保存位置选择器：同步生成 Blob 并直接交给系统 Download 管理器。
      const androidDevice = isAndroidDevice();
      const saveTarget = androidDevice ? null : await requestNovelTextSaveTarget(fileName);
      const result = buildNovelText({ selectedEpisodes, language, characterNames, labels, userName, preface: exportPreface });
      if (!result.exportedCount) { setExportError(ui.noExportContent); return; }
      const saveMethodPromise = saveNovelTextFile(result.text, fileName, saveTarget);
      const saveMethod = await saveMethodPromise;
      setExportDialogOpen(false);
      setSelectedExportEpisodeKeys(new Set());
      const skipped = result.skippedTitles.length;
      const saveNotice = saveMethod === "android-download" || saveMethod === "android-webview-download" ? ui.exportAndroidDone : saveMethod === "android-native-download" ? ui.exportDone : ui.exportDone;
      showNotice(skipped ? ui.exportPartial.replace("{count}", String(result.exportedCount)).replace("{skipped}", String(skipped)) : saveNotice);
    } catch (saveError) {
      if (saveError?.name === "AbortError") setExportError(language === "en" ? "Save cancelled. You can choose a location and try again." : language === "jp" ? "保存をキャンセルしました。保存先を選び直してください。" : language === "kr" ? "저장을 취소했습니다. 저장 위치를 다시 선택해 주세요." : "已取消保存，请重新选择保存位置。");
      else setExportError(String(saveError?.message || saveError || ui.exportFailed));
    } finally { setExportBusy(false); }
  };
  const openCatalog = () => {
    if (activePanel === "catalog") { setActivePanel(""); return; }
    setControlsVisible(false);
    persistCurrentProgress();
    if (search) setSearch("");
    if (selectedStory) {
      if (selectedStory.mainVolumeId) {
        const volumeId = `main-volume-${selectedStory.mainPart}:${selectedStory.mainVolumeId}`;
        setExpandedCatalogGroups((current) => new Set([...current, volumeId]));
        setExpandedCatalogChapters((current) => new Set([...current, selectedStory.id]));
      } else {
        const groupId = selectedStory.volume ? `${selectedStory.category}:volume:${selectedStory.volume}` : `${selectedStory.category}:story:${selectedStory.id}`;
        setExpandedCatalogGroups((current) => new Set([...current, groupId]));
      }
    }
    setActivePanel("catalog");
  };
  const toggleDayTheme = () => setTheme((current) => current === "dark" || current === "midnight" || current === "charcoal" ? "paper" : "dark");

  const overlayPanelOpen = activePanel === "catalog" || activePanel === "settings" || activePanel === "exportSelection";
  const floatingControlsVisible = !overlayPanelOpen && (controlsVisible || Boolean(activePanel));
  const collapsedHudVisible = !overlayPanelOpen && !floatingControlsVisible;
  const pageLabel = readingMode === "page" ? `${Math.min(Math.max(1, currentPage + 1), Math.max(1, pageLayouts.length))}/${Math.max(1, pageLayouts.length)}` : scrollPageLabel;
  return <div className={`portable-reader theme-${theme}`} data-wallpaper={backgroundStyle} style={{ "--reader-brightness": brightness / 100, "--reader-ui-scale": uiScale }}>
    <div className={`reader-collapsed-hud ${collapsedHudVisible ? "" : "is-hidden"}`} aria-hidden={!collapsedHudVisible}>
      <div className="reader-collapsed-title"><MarqueeText>{selectedEpisode?.title || selectedStory?.title || t.title}</MarqueeText></div>
      <div className="reader-collapsed-status"><span>{pageLabel}</span><span>{clockLabel}</span></div>
    </div>
    <header className={`reader-topbar ${floatingControlsVisible ? "is-visible" : ""}`} aria-hidden={!floatingControlsVisible} inert={!floatingControlsVisible ? "" : undefined}>
      <div className="reader-top-spacer" aria-hidden="true" />
      <div className="reader-top-actions">
        <button type="button" onClick={openExportSelection} aria-label={ui.exportTitle} title={ui.exportTitle}><Download size={22} /></button>
        <button type="button" onClick={() => showNotice(ui.commentsPending)} aria-label={ui.comments} title={ui.commentsPending}><MessageCircle size={22} /></button>
        <button type="button" onClick={openTextSearch} aria-label={ui.search} title={ui.search}><Search size={23} /></button>
      </div>
    </header>
    {noticeMessage && <div className={`reader-toast ${noticeLeaving ? "is-leaving" : ""}`} role="status">{noticeMessage}</div>}

    <main className="reader-main" onClick={handleReaderBackgroundClick}>
      <section className="reader-reading-area">
        {catalogLoading && <div className="reader-empty-state"><BookOpen size={42} /><p>{t.loading}</p></div>}
        {!catalogLoading && catalogError && <div className="reader-empty-state is-error"><BookOpen size={42} /><p>{catalogError}</p><small>{t.scriptError}</small></div>}
        {!catalogLoading && !catalogError && !selectedStory && <div className="reader-empty-state"><BookOpen size={42} /><p>{t.selectStory}</p><button type="button" className="reader-empty-action" onClick={openCatalog}>{ui.directory}</button></div>}
        {!catalogLoading && !catalogError && selectedStory && <>
          <article className={`reader-book-page ${readingMode === "page" ? "is-page-mode" : "is-scroll-mode"} effect-${pageEffect} font-${fontFamily}`} ref={readerContentRef} data-reading-mode={readingMode} tabIndex={0} onScroll={updateReaderProgress} onTouchStart={handlePageTouchStart} onTouchEnd={handlePageTouchEnd} onWheel={(event) => { if (readingMode !== "page") return; const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX; if (Math.abs(delta) < 8) return; event.preventDefault(); const now = Date.now(); if (now - pageWheelLockRef.current < 900 || pageTurnLockRef.current) return; pageWheelLockRef.current = now; turnPage(delta > 0 ? 1 : -1); }} onKeyDown={(event) => { if (readingMode === "page" && ["ArrowLeft", "ArrowRight", "PageUp", "PageDown", " "].includes(event.key)) { event.preventDefault(); turnPage(["ArrowLeft", "PageUp"].includes(event.key) ? -1 : 1); } }}>
            {readingMode === "page" ? <div ref={pageSheetRef} key={`reader-page-${currentPage}`} data-active-page={currentPage + 1} className={`reader-page-sheet effect-${pageEffect} ${pageTurnDirection ? `page-turn-${pageTurnDirection}` : ""}`}>
              <div className="reader-page-items">{(pageLayouts[currentPage] || []).map((itemIndex) => renderPageItem(pageContentItems[itemIndex], false))}</div>
            </div> : <div className="reader-scroll-feed">
              {scrollFeedLoading && !scrollFeed.length && <div className="reader-state-message">{t.loadingText}</div>}
              {scrollFeed.map((entry) => <section className="reader-scroll-episode" key={entry.key} data-scroll-key={entry.key} data-sequence-index={entry.sequenceIndex} data-story-id={entry.storyId} data-episode-id={entry.episodeId}>
                <div className="reader-chapter-heading"><span>{entry.story.title}</span><h2>{entry.episode.title}</h2>{entry.episode.description && <p>{entry.episode.description}</p>}</div>
                {entry.lines.map((line, index) => renderStoryLine(line, index, false, entry.key))}
              </section>)}
              {scrollFeedLoading && scrollFeed.length > 0 && <div className="reader-feed-preload-indicator">{t.loadingText}</div>}
              {!scrollFeedLoading && !scrollFeed.length && <section className="reader-scroll-episode"><div className="reader-chapter-heading"><span>{selectedStory.title}</span><h2>{selectedEpisode?.title}</h2>{selectedEpisode?.description && <p>{selectedEpisode.description}</p>}</div>{contentLoading && <div className="reader-state-message">{t.loadingText}</div>}{contentError && <div className="reader-state-message is-error">{contentError}</div>}{!contentLoading && !contentError && lines.map((line, index) => renderStoryLine(line, index, false))}</section>}
            </div>}
          </article>
          <button type="button" className={`reader-listen-fab ${autoPlay ? "is-active" : ""}`} onClick={toggleAutoPlay} disabled={!canAutoPlay && !autoPlay} aria-label={autoPlay ? t.stopAutoPlay : ui.listen} title={autoPlay ? t.stopAutoPlay : ui.listen}>{autoPlay ? <Pause size={22} /> : <Headphones size={25} />}<span>{ui.listen}</span></button>
        </>}
      </section>
    </main>
    {readingMode === "page" && selectedStory && <div className={`reader-page-measure font-${fontFamily}`} ref={readerMeasureRef} aria-hidden="true" inert="" style={{ fontSize: `${fontSize * uiScale}px`, lineHeight: lineSpacing }}><div className="reader-page-sheet reader-page-measure-sheet"><div className="reader-page-items">{pageContentItems.map((item) => renderPageItem(item, true))}</div></div></div>}

    <div className={`reader-floating-controls ${floatingControlsVisible ? "is-visible" : ""}`} aria-hidden={!floatingControlsVisible} inert={!floatingControlsVisible ? "" : undefined}>
      {autoPlay && <section className="reader-autoplay-dock" aria-label={t.autoPlay}>
        <div className="reader-autoplay-progress-row">
          <span className="reader-autoplay-progress-label">{t.progress}</span>
          <input className="reader-autoplay-progress" type="range" min="0" max={Math.max(audioDuration, 0.1)} step="0.1" value={Math.min(audioProgress, audioDuration || 0)} onChange={(event) => seekAudio(event.target.value)} disabled={!audioDuration} style={{ "--reader-progress": `${progressPercent}%` }} aria-label={t.progress} />
          <span className="reader-autoplay-time">{formatTime(audioProgress)} / {formatTime(audioDuration)}</span>
        </div>
        <div className="reader-autoplay-controls">
          <div className="reader-autoplay-now"><span className="reader-autoplay-pulse" /><div><small>{t.nowPlaying}</small><strong>{currentAutoPlayItem?.line?.speaker || t.emptyValue}: {currentAutoPlayItem?.line?.text || t.emptyValue}</strong></div></div>
          <div className="reader-autoplay-actions">
            <button className="reader-autoplay-locate" type="button" onClick={jumpToCurrentVoice} disabled={!playingVoiceKey} aria-label={t.jumpToVoice} title={t.jumpToVoice}><LocateFixed size={16} /><span>{ui.locateVoice}</span></button>
            <button className="reader-autoplay-pause" type="button" onClick={toggleAudioPause} disabled={!playingVoiceKey}>{audioPaused ? <PlayCircle size={18} /> : <Pause size={18} />}<span>{audioPaused ? t.resume : t.pause}</span></button>
            <button className="reader-autoplay-restart" type="button" onClick={startAutoPlayFromCurrentPage}><RotateCcw size={16} /><span>{t.fromCurrentPage}</span></button>
          </div>
        </div>
      </section>}
      <footer className="reader-bottom-area">
        <div className="reader-chapter-progress-row">
          <button type="button" onClick={() => changeEpisode(-1)} disabled={!selectedStory || !canPreviousEpisode}>{t.previous}</button>
          <input type="range" min="0" max="100" step="0.1" value={readerProgress} onChange={(event) => seekReaderProgress(event.target.value)} aria-label={ui.readProgress} style={{ "--reader-progress": `${readerProgress}%` }} />
          <button type="button" onClick={() => changeEpisode(1)} disabled={!selectedStory || !canNextEpisode}>{t.next}</button>
        </div>
      </footer>
      <nav className="reader-bottom-nav" aria-label={ui.navigation}>
        <button type="button" className={activePanel === "catalog" ? "is-active" : ""} onClick={openCatalog} aria-pressed={activePanel === "catalog"}><List size={23} /><span>{ui.directory}</span></button>
        <button type="button" onClick={toggleDayTheme}><Sun size={25} /><span>{ui.day}</span></button>
        <button type="button" className={activePanel === "settings" ? "is-active" : ""} onClick={() => { if (activePanel === "settings") { setActivePanel(""); return; } setControlsVisible(false); setActivePanel("settings"); }} aria-pressed={activePanel === "settings"}><Settings2 size={23} /><span>{ui.settings}</span></button>
      </nav>
    </div>

    {activePanel && <button type="button" className="reader-panel-backdrop" aria-label={ui.close} onClick={() => setActivePanel("")} />}

    {activePanel === "search" && <ReaderSearchPanel t={t} ui={ui} language={language} searchUi={searchUi} textQuery={textQuery} onQueryChange={handleTextQueryChange} onClearQuery={clearTextQuery} onSearch={runTextSearch} searchTab={searchTab} onScopeChange={changeSearchScope} searchSort={searchSort} onSortChange={setSearchSort} loading={textSearchLoading} error={textSearchError} results={textSearchResults} groupedResults={groupedTextSearchResults} selectedStory={selectedStory} selectedEpisode={selectedEpisode} onResultSelect={jumpToSearchResult} onClose={() => setActivePanel("")} />}

    {(activePanel === "catalog" || activePanel === "exportSelection") && <ReaderCatalogPanel t={t} ui={ui} language={language} category={category} onCategoryChange={chooseCategory} search={search} onSearchChange={setSearch} catalogLoading={catalogLoading} catalogError={catalogError} catalogGroups={catalogGroups} expandedCatalogGroups={expandedCatalogGroups} setExpandedCatalogGroups={setExpandedCatalogGroups} expandedCatalogChapters={expandedCatalogChapters} setExpandedCatalogChapters={setExpandedCatalogChapters} selectedStoryId={selectedStoryId} selectedEpisodeId={selectedEpisodeId} readerHistory={readerHistory} onSelectEpisode={(storyId, episodeId) => {
      if (storyId === selectedStoryId && episodeId === selectedEpisodeId) { setActivePanel(""); return; }
      persistCurrentProgress();
      pendingEpisodePositionRef.current = null;
      pendingEpisodeTransitionRef.current = null;
      pendingRestoreRef.current = readReaderEpisodeProgress(storyId, episodeId);
      setSelectedStoryId(storyId);
      setSelectedEpisodeId(episodeId);
      setActivePanel("");
    }} selectionMode={activePanel === "exportSelection"} selectedEpisodeKeys={selectedExportEpisodeKeys} onToggleEpisode={toggleExportEpisode} onSelectVisible={selectVisibleExportEpisodes} onClearSelection={() => setSelectedExportEpisodeKeys(new Set())} onExportSelected={openExportDialog} onClose={() => setActivePanel("")} />}

    {activePanel === "settings" && <ReaderSettingsPanel t={t} ui={ui} language={language} onLanguageChange={onLanguageChange} voiceLanguage={voiceLanguage} setVoiceLanguage={setVoiceLanguage} brightness={brightness} setBrightness={setBrightness} setTheme={setTheme} fontSize={fontSize} updateFontSize={updateFontSize} fontFamily={fontFamily} setFontFamily={setFontFamily} theme={theme} backgroundStyle={backgroundStyle} setBackgroundStyle={setBackgroundStyle} pageEffect={pageEffect} choosePageEffect={choosePageEffect} lineSpacing={lineSpacing} setLineSpacing={setLineSpacing} autoPlay={autoPlay} toggleAutoPlay={toggleAutoPlay} onClose={() => setActivePanel("")} />}

    {exportDialogOpen && <ReaderExportDialog ui={ui} androidDownload={isAndroidDevice()} selectedCount={selectedExportEpisodeKeys.size} fileName={exportFileName} onFileNameChange={setExportFileName} preface={exportPreface} onPrefaceChange={setExportPreface} loading={exportBusy} error={exportError} onConfirm={handleExportConfirm} onClose={() => { if (!exportBusy) { setExportDialogOpen(false); setExportError(""); } }} />}
  </div>;
}
