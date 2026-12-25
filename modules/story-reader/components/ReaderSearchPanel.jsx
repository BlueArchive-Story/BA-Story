import React from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { formatEpisodeNumber, renderSearchHighlight } from "../utils/readerHelpers.jsx";

export function ReaderSearchPanel({ t, ui, language, searchUi, textQuery, onQueryChange, onClearQuery, onSearch, searchTab, onScopeChange, searchSort, onSortChange, loading, error, results, groupedResults, selectedStory, selectedEpisode, onResultSelect, onClose }) {
  return <section className="reader-bottom-sheet reader-search-sheet" role="dialog" aria-modal="true" aria-label={t.search}>
    <div className="reader-sheet-handle" />
    <div className="reader-search-top">
      <button type="button" className="reader-search-back" onClick={onClose} aria-label={ui.close}><ArrowLeft size={24} /></button>
      <label className="reader-search-input-wrap"><Search size={19} /><input id="reader-full-search" value={textQuery} onChange={(event) => onQueryChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") onSearch(); }} placeholder={ui.search} /><button type="button" onClick={onClearQuery} aria-label={searchUi.clearSearch}><X size={18} /></button></label>
      <button type="button" className="reader-search-submit" onClick={onSearch}>{searchUi.searchAction}</button>
    </div>
    <div className="reader-search-tabs">
      <button type="button" className={searchTab === "full" ? "is-active" : ""} onClick={() => onScopeChange("full")}>{searchUi.fullText}</button>
      <button type="button" className={searchTab === "chapter" ? "is-active" : ""} onClick={() => onScopeChange("chapter")}>{searchUi.currentChapter}</button>
      <button type="button" className={searchTab === "episode" ? "is-active" : ""} onClick={() => onScopeChange("episode")}>{searchUi.currentEpisode}</button>
      <button type="button" className={searchTab === "community" ? "is-active" : ""} onClick={() => onScopeChange("community")}>{searchUi.community}</button>
    </div>
    {searchTab !== "community" ? <>
      <div className="reader-search-sort">{(searchTab === "full" ? ["comprehensive", "most", "chapter", "episode"] : searchTab === "chapter" ? ["comprehensive", "most", "episode"] : ["comprehensive", "most"]).map((sort) => <button key={sort} type="button" className={(searchSort === sort || (!(["comprehensive", "most", "chapter", "episode"].includes(searchSort)) && sort === "comprehensive")) ? "is-active" : ""} onClick={() => onSortChange(sort)}>{searchUi[{ comprehensive: "comprehensive", most: "mostMentioned", chapter: "byChapter", episode: "byEpisode" }[sort]]}</button>)}</div>
      <div className="reader-search-results" aria-live="polite">
        {loading && <div className="reader-search-state">{searchUi.searchLoading}</div>}
        {!loading && error && <div className="reader-search-state">{error}</div>}
        {!loading && !error && !results.length && <div className="reader-search-state">{searchTab === "full" ? searchUi.searchHint : searchTab === "chapter" ? (selectedStory ? searchUi.chapterHint : searchUi.searchNeedStory) : (selectedEpisode ? searchUi.episodeHint : searchUi.searchNeedStory)}</div>}
        {!loading && groupedResults.map((group) => <section className="reader-search-result-group" key={group.key}>
          <h3><strong>{group.storyVolume || group.storyTitle}</strong><span>{group.storyVolume && group.storyTitle !== group.storyVolume ? ` · ${group.storyTitle}` : ""} · {formatEpisodeNumber(group.episodeNumber, language)} {group.episodeTitle}</span></h3>
          {group.items.map((result, resultIndex) => <button type="button" className="reader-search-result-card" key={`${result.groupId}-${result.lineIndex}-${resultIndex}`} onClick={() => onResultSelect(result)}><span>{result.speaker ? `${result.speaker}: ` : ""}{renderSearchHighlight(result.text, textQuery)}</span></button>)}
        </section>)}
      </div>
    </> : <div className="reader-search-state">{searchUi.communityUnavailable}</div>}
  </section>;
}
