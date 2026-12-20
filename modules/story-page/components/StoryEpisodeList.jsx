import React from "react";
import "../styles/story-detail.css";

const fileIcon = `${import.meta.env.BASE_URL}assets/Scenario_Icon_Clear.png`;
const blueButton = `${import.meta.env.BASE_URL}assets/Common_Btn_Blue.png`;

export function StoryEpisodeList({ episodes = [], onEpisodeSelect, onClickSound, enterLabel = "进入", emptyLabel = "暂无可用章节", directEpisodeEntry = false, eventEpisodeEntry = false, selectedEpisodeId = null }) {
    const handleEpisodeEnter = (episode) => { onEpisodeSelect?.(episode); onClickSound?.(); };
    return <div className="story-detail-episode-scroll">
        {episodes.length ? episodes.map((episode, index) => <article className={`story-detail-episode ${selectedEpisodeId === episode.id ? "is-selected" : ""}`} key={`${episode.id ?? index}-${index}`}>
            {(!directEpisodeEntry || eventEpisodeEntry) && <div className={`story-detail-episode-index ${eventEpisodeEntry ? "story-detail-event-episode-index" : ""}`}>
                <div className="story-detail-episode-number">{String(episode.number ?? episode.id ?? index + 1).padStart(2, "0")}</div>
                {!eventEpisodeEntry && <img className="story-detail-file-icon" src={fileIcon} alt="" draggable="false" />}
            </div>}
            <div className="story-detail-episode-title" title={episode.selectionTitle || episode.title}>{episode.selectionTitle || episode.title}</div>
            <button className="story-detail-enter" type="button" onClick={() => handleEpisodeEnter(episode)}>
                <img src={blueButton} alt="" draggable="false" />
                <span>{enterLabel}</span>
            </button>
        </article>) : <p className="story-detail-empty">{emptyLabel}</p>}
    </div>;
}
