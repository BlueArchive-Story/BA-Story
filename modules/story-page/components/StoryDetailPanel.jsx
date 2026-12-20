import React, { useState } from "react";
import { getClubStoryPage } from "../stories/ClubStories.js";
import { getMiniStoryPage } from "../stories/MiniStories.js";
import { getWorkStoryPage } from "../stories/WorkStories.js";
import { getEventStoryPage } from "../stories/EventStories.js";
import { TEXT } from "../../../shared/texts.js";
import { getResourcesUrl, replaceUserNameText } from "../../../shared/utils.ts";
import { StoryEpisodesPanel } from "./StoryEpisodesPanel.jsx";

function localizeEpisode(episode, index, language, title, userName) {
  if (typeof episode === "string") return { id: index, title: replaceUserNameText(episode, userName) };
  const episodeTitle = episode?.title;
  const fallbackTitle = TEXT[language].episodeFallback.replace("{title}", title).replace("{number}", index + 1);
  const originalTitle = typeof episodeTitle === "string" ? episodeTitle : fallbackTitle;
  const selectionTitle = typeof episode?.selectionTitle === "string" ? episode.selectionTitle : originalTitle;
  return { ...episode, id: episode?.id ?? index + 1, title: replaceUserNameText(originalTitle, userName), selectionTitle: replaceUserNameText(selectionTitle, userName), description: replaceUserNameText(episode?.description, userName) };
}

export function StoryDetailPanel({ story, pageIndex = 0, language = "cn", onBack, onEpisodeSelect, onClickSound, storyType = "club", userName = "sensei" }) {
  const t = TEXT[language] || TEXT.cn;
  const directEpisodeEntry = storyType === "work" || storyType === "event";
  const eventEpisodeEntry = storyType === "event";
  const pageLoaders = { club: getClubStoryPage, mini: getMiniStoryPage, work: getWorkStoryPage, event: getEventStoryPage };
  const allStories = (pageLoaders[storyType] || getClubStoryPage)(pageIndex, language);
  const current = story ? allStories.find((item) => item.id === story.id) || story : null;
  const displayTitle = current ? replaceUserNameText(current.title, userName) : t.invalidStory;
  const displayDescription = current ? replaceUserNameText(current.description, userName) : t.invalidStory;
  const coverUrl = current ? (storyType === "event" ? getResourcesUrl("eventScenario", `Event_Image_${current.id}.png`) : storyType === "work" ? getResourcesUrl("scenarioMode", `Replay_Contents_${current.id}_EpisodeSelect.png`) : storyType === "mini" ? getResourcesUrl("scenarioMode", `Mini_Chapter_${current.volume}_1.png`) : getResourcesUrl("scenarioMode", `Sub_Chapter_${current.volume}_1.png`)) : "";
  const [coverLoadState, setCoverLoadState] = useState({ url: "", status: "loading" });
  const coverState = coverLoadState.url === coverUrl ? coverLoadState.status : "loading";
  const markCoverLoaded = () => setCoverLoadState({ url: coverUrl, status: "loaded" });
  const markCoverFailed = () => setCoverLoadState({ url: coverUrl, status: "error" });
  const episodeSource = current ? (Array.isArray(current.episodes) ? current.episodes : storyType === "work" ? [] : [{ id: 1, title: current.title }]) : [];
  const episodes = episodeSource.map((episode, index) => localizeEpisode(episode, index, language, displayTitle, userName)).sort((a, b) => Number(b.number ?? b.id) - Number(a.number ?? a.id));
  return <section className="story-detail-layout" aria-label={storyType === "work" || storyType === "event" ? t.archiveTitle : t.clubDetailTitle}>
    <article className="story-detail-cover">
      <header className="story-detail-cover-title">{current ? <>{storyType !== "work" && storyType !== "event" && <><span className="story-detail-cover-title-main">{t.chapterPrefix.replace("{number}", 1)}</span><span className="story-detail-title-separator">｜</span></>}<span className="story-detail-cover-title-name">{displayTitle}</span></> : t.invalidStory}</header>
      <div className="story-detail-art-wrap">
        {coverUrl && <img key={coverUrl} className="story-detail-art" src={coverUrl} alt={displayTitle} onLoad={markCoverLoaded} onError={markCoverFailed} draggable="false" />}
        {coverState === "error" && <div className="story-detail-cover-placeholder">{t.coverUnavailable}</div>}
      </div>
      <p className="story-detail-description">{displayDescription || t.invalidStory}</p>
    </article>
    <StoryEpisodesPanel className={storyType === "work" ? "story-detail-episodes-direct" : eventEpisodeEntry ? "story-detail-episodes-event" : ""} episodes={episodes} heading={t.selectStory} note={t.episodeComplete} noteHidden={directEpisodeEntry} enterLabel={t.enterEpisode} emptyLabel={t.noEpisodes} directEpisodeEntry={directEpisodeEntry} eventEpisodeEntry={eventEpisodeEntry} onEpisodeSelect={(episode) => onEpisodeSelect?.(current, episode)} onClickSound={onClickSound} />
  </section>;
}
