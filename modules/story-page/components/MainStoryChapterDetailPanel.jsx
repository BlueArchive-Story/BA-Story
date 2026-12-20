import React, { useEffect, useState } from "react";
import { MAIN_STORY_RESOURCES } from "../../../shared/utils.ts";
import { TEXT } from "../../../shared/texts.js";
import { StoryEpisodesPanel } from "./StoryEpisodesPanel.jsx";

export function MainStoryChapterDetailPanel({ chapter, chapters = [], episodes = [], language, onChapterChange, onEpisodeEnter, onClickSound, showChapterNumber = true }) {
    const currentIndex = Math.max(0, chapters.findIndex((item) => item.id === chapter?.id));
    const t = TEXT[language] || TEXT.cn;
    const chapterNumberLabel = { cn: `第${chapter?.number}章`, tw: `第${chapter?.number}章`, jp: `第${chapter?.number}章`, kr: `제${chapter?.number}장`, en: `Chapter ${chapter?.number}`, th: `บทที่ ${chapter?.number}` }[language] || `第${chapter?.number}章`;
    const [selectedEpisodeId, setSelectedEpisodeId] = useState(null);
    useEffect(() => { setSelectedEpisodeId(null); }, [chapter?.id]);
    const moveChapter = (direction) => {
        const nextIndex = currentIndex + direction;
        if (nextIndex < 0 || nextIndex >= chapters.length) return;
        onClickSound?.();
        onChapterChange?.(chapters[nextIndex]);
    };
    const handleEpisodeEnter = (episode) => {
        setSelectedEpisodeId(episode.id);
        onEpisodeEnter?.(episode, chapter);
    };
    return (
        <section className="main-story-chapter-detail" aria-label={chapter?.title || "Story chapter"}>
            {chapter?.imageFile ? <img className="main-story-chapter-detail-art" src={MAIN_STORY_RESOURCES.chapterImage(chapter.imageFile)} alt="" loading="eager" decoding="async" draggable="false" /> : <div className="main-story-chapter-detail-art main-story-chapter-detail-art-placeholder" aria-hidden="true" />}
            <div className="main-story-chapter-detail-art-shade" aria-hidden="true" />
            <div className="main-story-chapter-detail-info">
                <div className="main-story-chapter-detail-heading">
                    {showChapterNumber && <><span className="main-story-chapter-detail-number">{chapterNumberLabel}</span><span className="main-story-chapter-detail-divider" aria-hidden="true" /></>}
                    <span className="main-story-chapter-detail-title">{chapter?.title || ""}</span>
                </div>
                <p className="main-story-chapter-detail-description">{chapter?.description || ""}</p>
            </div>
            {chapters.length > 1 && currentIndex > 0 && <button className="story-list-prev-page-button main-story-chapter-detail-arrow" type="button" onClick={() => moveChapter(-1)} aria-label="Previous chapter"><img className="story-page-arrow-icon" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
            {chapters.length > 1 && currentIndex < chapters.length - 1 && <button className="story-list-next-button main-story-chapter-detail-arrow" type="button" onClick={() => moveChapter(1)} aria-label="Next chapter"><img className="story-page-arrow-icon is-next" src="./assets/Common_Btn_Arrow.png" alt="" draggable="false" /></button>}
            <section className="story-detail-layout main-story-chapter-detail-layout" aria-label="Story episodes">
                <div className="main-story-chapter-detail-spacer" aria-hidden="true" />
                <StoryEpisodesPanel episodes={episodes} heading={t.selectStory} note={t.episodeComplete} enterLabel={t.enterEpisode} emptyLabel={t.noEpisodes} selectedEpisodeId={selectedEpisodeId} onEpisodeSelect={handleEpisodeEnter} onClickSound={onClickSound} />
            </section>
        </section>
    );
}
