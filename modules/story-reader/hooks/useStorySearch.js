import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseStoryUnit } from "../data/storyTextParser.js";
import { getScenarioScriptData } from "../data/scenarioScripts.js";

const SORT_OPTIONS = {
  full: ["comprehensive", "most", "chapter", "episode"],
  chapter: ["comprehensive", "most", "episode"],
  episode: ["comprehensive", "most"],
  community: [],
};

function getScopeContext(scope, storyId, episodeId, language, userName) {
  const locale = `${language || "cn"}::${userName || "sensei"}`;
  if (scope === "chapter") return `${locale}::${storyId || ""}`;
  if (scope === "episode") return `${locale}::${storyId || ""}::${episodeId || ""}`;
  return `${scope}::${locale}`;
}

export function useStorySearch({ catalog, selectedStory, selectedEpisode, language, characterNames, labels, userName, searchUi }) {
  const [textQuery, setTextQuery] = useState("");
  const [textSearchResults, setTextSearchResults] = useState([]);
  const [textSearchLoading, setTextSearchLoading] = useState(false);
  const [textSearchError, setTextSearchError] = useState("");
  const [searchSort, setSearchSort] = useState("comprehensive");
  const [searchTab, setSearchTab] = useState("full");
  const requestRef = useRef(0);
  const scopeStatesRef = useRef(new Map());
  const scopeContext = useCallback((scope) => getScopeContext(scope, selectedStory?.id, selectedEpisode?.id, language, userName), [selectedStory?.id, selectedEpisode?.id, language, userName]);

  useEffect(() => {
    const contextKey = scopeContext(searchTab);
    const previous = scopeStatesRef.current.get(searchTab);
    if (previous?.contextKey && previous.contextKey !== contextKey) {
      requestRef.current += 1;
      const next = { ...previous, results: [], error: "", contextKey };
      scopeStatesRef.current.set(searchTab, next);
      setTextSearchLoading(false);
      setTextSearchResults([]);
      setTextSearchError("");
      return;
    }
    scopeStatesRef.current.set(searchTab, { query: textQuery, results: textSearchResults, error: textSearchError, sort: searchSort, contextKey });
  }, [searchTab, textQuery, textSearchResults, textSearchError, searchSort, scopeContext]);

  const handleTextQueryChange = useCallback((value) => {
    requestRef.current += 1;
    const previous = scopeStatesRef.current.get(searchTab) || {};
    scopeStatesRef.current.set(searchTab, { ...previous, query: value, results: [], error: "", sort: searchSort, contextKey: scopeContext(searchTab) });
    setTextQuery(value);
    setTextSearchLoading(false);
    setTextSearchResults([]);
    setTextSearchError("");
  }, [searchTab, searchSort, scopeContext]);

  const clearTextQuery = useCallback(() => handleTextQueryChange(""), [handleTextQueryChange]);

  const changeSearchSort = useCallback((value) => {
    if (!SORT_OPTIONS[searchTab]?.includes(value)) return;
    const previous = scopeStatesRef.current.get(searchTab) || {};
    scopeStatesRef.current.set(searchTab, { ...previous, query: textQuery, results: textSearchResults, error: textSearchError, sort: value, contextKey: scopeContext(searchTab) });
    setSearchSort(value);
  }, [searchTab, textQuery, textSearchResults, textSearchError, scopeContext]);

  const changeSearchScope = useCallback((scope) => {
    if (scope === searchTab) return;
    requestRef.current += 1;
    scopeStatesRef.current.set(searchTab, { query: textQuery, results: textSearchResults, error: textSearchError, sort: searchSort, contextKey: scopeContext(searchTab) });
    const contextKey = scopeContext(scope);
    const saved = scopeStatesRef.current.get(scope);
    const savedSort = saved?.sort && SORT_OPTIONS[scope]?.includes(saved.sort) ? saved.sort : "comprehensive";
    const next = saved ? { ...saved, results: saved.contextKey === contextKey ? saved.results : [], error: saved.contextKey === contextKey ? saved.error : "", sort: savedSort, contextKey } : { query: textQuery, results: [], error: "", sort: "comprehensive", contextKey };
    scopeStatesRef.current.set(scope, next);
    setSearchTab(scope);
    setTextQuery(next.query || "");
    setTextSearchResults(next.results || []);
    setTextSearchError(next.error || "");
    setSearchSort(next.sort || "comprehensive");
    setTextSearchLoading(false);
  }, [searchTab, textQuery, textSearchResults, textSearchError, searchSort, scopeContext]);

  const runTextSearch = useCallback(async () => {
    const keyword = textQuery.trim();
    if (!keyword) { setTextSearchResults([]); setTextSearchError(""); return; }
    if (searchTab === "community") return;
    if (searchTab !== "full" && (!selectedStory || (searchTab === "episode" && !selectedEpisode))) {
      setTextSearchResults([]);
      setTextSearchError(searchUi.searchNeedStory);
      return;
    }
    const requestId = ++requestRef.current;
    const normalizedKeyword = keyword.toLocaleLowerCase();
    const results = [];
    const storiesToSearch = searchTab === "full" ? catalog : [selectedStory];
    const parsedGroupCache = new Map();
    let storyIndex = 0;
    let processedGroups = 0;
    setTextSearchLoading(true);
    setTextSearchError("");
    try {
      for (const story of storiesToSearch) {
        if (requestId !== requestRef.current) return;
        const episodeList = searchTab === "episode" ? [selectedEpisode] : story.episodes;
        for (let episodeIndex = 0; episodeIndex < episodeList.length; episodeIndex += 1) {
          const episode = episodeList[episodeIndex];
          if (!episode) continue;
          const visitedGroups = new Set();
          let sourceLineIndex = 0;
          for (const groupId of episode.groupIds || []) {
            if (visitedGroups.has(groupId)) continue;
            visitedGroups.add(groupId);
            const groupKey = String(groupId);
            let parsedGroup = parsedGroupCache.get(groupKey);
            if (!parsedGroup) {
              const data = getScenarioScriptData(groupId);
              parsedGroup = [];
              if (Array.isArray(data?.content)) {
                const duplicateCounts = new Map();
                for (let unitIndex = 0; unitIndex < data.content.length; unitIndex += 1) {
                  const unit = data.content[unitIndex];
                  const parsedLines = parseStoryUnit(unit, { language, characterNames, labels, userName });
                  for (const line of parsedLines) {
                    if (line.type !== "line" && line.type !== "option") continue;
                    const duplicateKey = `${line.speaker || ""}\u0000${String(line.text || "")}`;
                    const matchOccurrence = duplicateCounts.get(duplicateKey) || 0;
                    duplicateCounts.set(duplicateKey, matchOccurrence + 1);
                    parsedGroup.push({ line: { ...line, groupId: line.groupId ?? Number(groupId) }, unitIndex, matchOccurrence });
                  }
                  if (unitIndex > 0 && unitIndex % 240 === 0) {
                    await new Promise((resolve) => window.setTimeout(resolve, 0));
                    if (requestId !== requestRef.current) return;
                  }
                }
              }
              parsedGroupCache.set(groupKey, parsedGroup);
              if (parsedGroupCache.size > 48) parsedGroupCache.delete(parsedGroupCache.keys().next().value);
            }
            // Missing ScenarioScript records are skipped; remaining groups continue to be searched.
            for (const entry of parsedGroup) {
              const line = entry.line;
              const body = String(line.text || "");
              const normalizedBody = body.toLocaleLowerCase();
              if (normalizedBody.includes(normalizedKeyword)) results.push({
                storyId: story.id, storyTitle: story.title, storyCategory: story.category,
                storyVolume: story.mainVolumeTitle || story.volume || "", storyChapter: story.chapter || "",
                storyIndex, episodeKey: `${story.id}::${episode.id}`, episodeId: episode.id,
                episodeIndex, episodeNumber: episode.number, episodeTitle: episode.title,
                groupId: Number(groupId), speaker: line.speaker || "", text: body,
                lineIndex: sourceLineIndex + entry.unitIndex, matchOccurrence: entry.matchOccurrence,
                occurrences: normalizedBody.split(normalizedKeyword).length - 1,
                commentCount: Math.max(0, Number(line.commentCount ?? line.commentsCount ?? (Array.isArray(line.comments) ? line.comments.length : 0)) || 0),
              });
            }
            sourceLineIndex += parsedGroup.reduce((max, entry) => Math.max(max, entry.unitIndex + 1), 0);
            processedGroups += 1;
            if (processedGroups % 8 === 0) {
              await new Promise((resolve) => window.setTimeout(resolve, 0));
              if (requestId !== requestRef.current) return;
            }
            if (requestId !== requestRef.current) return;
          }
        }
        storyIndex += 1;
      }
      if (requestId !== requestRef.current) return;
      setTextSearchResults(results);
      setTextSearchError(results.length ? "" : searchUi.noResults);
    } catch (error) {
      console.error("[便携式阅读器] 全文搜索失败：", error);
      if (requestId === requestRef.current) setTextSearchError(error?.message || searchUi.noResults);
    } finally {
      if (requestId === requestRef.current) setTextSearchLoading(false);
    }
  }, [textQuery, searchTab, catalog, selectedStory, selectedEpisode, language, characterNames, labels, userName, searchUi]);

  const sortedTextSearchResults = useMemo(() => {
    const results = [...textSearchResults];
    const byTextOrder = (a, b) => (a.storyIndex - b.storyIndex) || (a.episodeIndex - b.episodeIndex) || (a.lineIndex - b.lineIndex);
    const episodeNumber = (value) => {
      const match = String(value ?? "").match(/\d+/);
      return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
    };
    if (searchSort === "most") {
      // 评论数按单条文本统计，不再把同一话中的所有命中结果累计到一起。
      results.sort((a, b) => (b.commentCount - a.commentCount) || byTextOrder(a, b));
    } else if (searchSort === "chapter") {
      results.sort(byTextOrder);
    } else if (searchSort === "episode") {
      results.sort((a, b) => (episodeNumber(a.episodeNumber) - episodeNumber(b.episodeNumber)) || (a.episodeIndex - b.episodeIndex) || (a.storyIndex - b.storyIndex) || (a.lineIndex - b.lineIndex));
    } else {
      results.sort((a, b) => (b.occurrences - a.occurrences) || byTextOrder(a, b));
    }
    return results;
  }, [textSearchResults, searchSort]);

  const groupedTextSearchResults = useMemo(() => {
    const groups = [];
    const byEpisode = new Map();
    for (const result of sortedTextSearchResults) {
      let group = byEpisode.get(result.episodeKey);
      if (!group) {
        group = { key: result.episodeKey, storyId: result.storyId, storyTitle: result.storyTitle, storyCategory: result.storyCategory, storyVolume: result.storyVolume, storyChapter: result.storyChapter, episodeId: result.episodeId, episodeIndex: result.episodeIndex, episodeNumber: result.episodeNumber, episodeTitle: result.episodeTitle, items: [] };
        byEpisode.set(result.episodeKey, group);
        groups.push(group);
      }
      group.items.push(result);
    }
    return groups;
  }, [sortedTextSearchResults]);

  return { textQuery, textSearchResults, textSearchLoading, textSearchError, searchSort, setSearchSort: changeSearchSort, searchTab, runTextSearch, changeSearchScope, handleTextQueryChange, clearTextQuery, groupedTextSearchResults };
}
