import React from "react";
import { StoryEpisodeList } from "./StoryEpisodeList.jsx";

export function StoryEpisodesPanel({ episodes = [], heading = "选择剧情", note = "请选择要阅读的章节。", enterLabel = "进入", emptyLabel = "暂无可用章节", onEpisodeSelect, onClickSound, directEpisodeEntry = false, eventEpisodeEntry = false, selectedEpisodeId = null, noteHidden = false, className = "" }) {
    const panelClassName = ["story-detail-episodes", className].filter(Boolean).join(" ");
    const noteClassName = ["story-detail-episodes-note", noteHidden ? "story-detail-episodes-note-hidden" : ""].filter(Boolean).join(" ");
    return <section className={panelClassName} aria-label="剧情列表">
        <h2 className="story-detail-episodes-heading">{heading}</h2>
        <p className={noteClassName}>{note}</p>
        <StoryEpisodeList episodes={episodes} enterLabel={enterLabel} emptyLabel={emptyLabel} directEpisodeEntry={directEpisodeEntry} eventEpisodeEntry={eventEpisodeEntry} selectedEpisodeId={selectedEpisodeId} onEpisodeSelect={onEpisodeSelect} onClickSound={onClickSound} />
    </section>;
}
