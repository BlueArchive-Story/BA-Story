import React from "react";
import { Check, ChevronRight, Download, Search } from "lucide-react";
import { CATEGORIES } from "../config/readerConfig.js";
import { formatEpisodeNumber } from "../utils/readerHelpers.jsx";
import { makeEpisodeSelectionKey } from "../data/storyTextExport.js";
import { MarqueeText } from "./MarqueeText.jsx";

function toggleSetItem(setter, id) {
  setter((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
}

export function ReaderCatalogPanel({ t, ui, language, category, onCategoryChange, search, onSearchChange, catalogLoading, catalogError, catalogGroups, expandedCatalogGroups, setExpandedCatalogGroups, expandedCatalogChapters, setExpandedCatalogChapters, selectedStoryId, selectedEpisodeId, onSelectEpisode, selectionMode = false, selectedEpisodeKeys = new Set(), onToggleEpisode, onSelectVisible, onClearSelection, onExportSelected, onClose }) {
  const categoryLabel = (value) => t[value] || value;
  const renderEpisode = (storyId, episode, extraClass = "") => {
    const selectionKey = makeEpisodeSelectionKey(storyId, episode.id);
    const selected = selectedEpisodeKeys.has(selectionKey);
    if (selectionMode) return <label key={episode.id} className={`reader-catalog-episode-large reader-export-episode ${extraClass} ${selected ? "is-selected" : ""}`}>
      <input type="checkbox" checked={selected} onChange={() => onToggleEpisode(storyId, episode.id)} aria-label={`${ui.chooseEpisode}：${episode.title}`} />
      <span className="reader-catalog-episode-number">{formatEpisodeNumber(episode.number, language)}</span><strong>{episode.title}</strong>
    </label>;
    return <button key={episode.id} type="button" className={`reader-catalog-episode-large ${extraClass} ${selectedStoryId === storyId && selectedEpisodeId === episode.id ? "is-active" : ""}`} onClick={() => onSelectEpisode(storyId, episode.id)}>
      <span className="reader-catalog-episode-number">{formatEpisodeNumber(episode.number, language)}</span><strong>{episode.title}</strong>{selectedStoryId === storyId && selectedEpisodeId === episode.id && <Check size={17} />}
    </button>;
  };
  return <section className={`reader-bottom-sheet reader-catalog-sheet ${selectionMode ? "is-export-selection" : ""}`} role="dialog" aria-modal="true" aria-label={selectionMode ? ui.exportTitle : t.catalog}>
    <div className="reader-sheet-handle" />
    {selectionMode && <div className="reader-catalog-export-toolbar"><div><strong>{ui.exportTitle}</strong><small>{ui.exportSelectedCount.replace("{count}", String(selectedEpisodeKeys.size))}</small></div><button type="button" onClick={onSelectVisible}>{ui.selectVisible}</button><button type="button" onClick={onClearSelection}>{ui.clearSelection}</button><button type="button" className="reader-catalog-export-close" onClick={onClose} aria-label={ui.close}>×</button></div>}
    <nav className="reader-category-tabs" aria-label={t.catalog}>
      {CATEGORIES.map((item) => <button key={item} className={category === item ? "is-active" : ""} type="button" onClick={() => onCategoryChange(item)}><MarqueeText>{categoryLabel(item)}</MarqueeText></button>)}
    </nav>
    <label className="reader-catalog-search"><Search size={20} /><input id="reader-catalog-search" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder={ui.catalogSearch} /></label>
    <div className="reader-catalog-body reader-catalog-accordion-list">
      {catalogLoading && <div className="reader-state-message">{t.loading}</div>}
      {!catalogLoading && catalogError && <div className="reader-state-message is-error">{catalogError}</div>}
      {!catalogLoading && !catalogError && catalogGroups.length === 0 && <div className="reader-state-message">{t.noStories}</div>}
      {!catalogLoading && catalogGroups.map((group) => {
        if (group.kind === "mainPart") return <section className="reader-catalog-part" key={group.id}>
          <div className="reader-catalog-part-divider"><span>{group.title}</span></div>
          {group.volumes.map((volume) => {
            const expanded = expandedCatalogGroups.has(volume.id);
            return <section className={`reader-catalog-group reader-main-volume ${expanded ? "is-expanded" : ""}`} key={volume.id}>
              <button type="button" className="reader-catalog-group-heading reader-main-volume-heading" aria-expanded={expanded} onClick={() => toggleSetItem(setExpandedCatalogGroups, volume.id)}>
                <ChevronRight className="reader-catalog-group-chevron" size={19} /><strong><MarqueeText>{volume.title}</MarqueeText></strong><small>{volume.chapters.length}</small>
              </button>
              {expanded && <div className="reader-main-volume-content">{volume.chapters.map((chapter) => {
                const chapterExpanded = expandedCatalogChapters.has(chapter.id);
                return <section className={`reader-main-chapter ${chapterExpanded ? "is-expanded" : ""}`} key={chapter.id}>
                  <button type="button" className="reader-main-chapter-heading" aria-expanded={chapterExpanded} onClick={() => toggleSetItem(setExpandedCatalogChapters, chapter.id)}>
                    <ChevronRight className="reader-main-chapter-chevron" size={16} /><strong><MarqueeText>{chapter.chapter || chapter.title}</MarqueeText></strong><small>{chapter.displayEpisodes.length}</small>
                  </button>
                  {chapterExpanded && <div className="reader-main-episode-list">{chapter.displayEpisodes.map((episode) => renderEpisode(chapter.id, episode, "reader-main-episode"))}</div>}
                </section>;
              })}</div>}
            </section>;
          })}
        </section>;
        const expanded = expandedCatalogGroups.has(group.id);
        return <section className={`reader-catalog-group ${expanded ? "is-expanded" : ""}`} key={group.id}>
          <button type="button" className="reader-catalog-group-heading" aria-expanded={expanded} onClick={() => toggleSetItem(setExpandedCatalogGroups, group.id)}>
            <ChevronRight className="reader-catalog-group-chevron" size={19} /><strong><MarqueeText>{group.title}</MarqueeText></strong><small>{group.episodeCount}</small>
          </button>
          {expanded && <div className="reader-catalog-group-content">{group.stories.map((story) => <div className="reader-catalog-story-block" key={story.id}>
            {group.stories.length > 1 && <div className="reader-catalog-story-heading">{story.chapter || story.title}</div>}
            {(story.displayEpisodes || story.episodes).map((episode) => renderEpisode(story.id, episode))}
          </div>)}</div>}
        </section>;
      })}
    </div>
    {selectionMode && <footer className="reader-catalog-export-footer"><span>{ui.exportSelectedCount.replace("{count}", String(selectedEpisodeKeys.size))}</span><button type="button" onClick={onExportSelected} disabled={selectedEpisodeKeys.size === 0}><Download size={19} /><span>{ui.exportSave}</span></button></footer>}
  </section>;
}
