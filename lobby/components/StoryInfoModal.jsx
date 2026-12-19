import React, { useEffect } from "react";
import "../../shared/styles/ba-dialog-frame.css";
import { TEXT } from "../../shared/texts.js";
import { replaceUserNameText } from "../../shared/utils.ts";
import "../styles/story-info-modal.css";

const blueButton = `${import.meta.env.BASE_URL}assets/Common_Btn_Blue.png`;
const popupTopDecoration = `${import.meta.env.BASE_URL}assets/Popup_Img_Deco_2.png`;
const popupBottomDecoration = `${import.meta.env.BASE_URL}assets/Popup_Img_Deco_1.png`;
const closeIcon = `${import.meta.env.BASE_URL}assets/close.svg`;

export function StoryInfoModal({ story, episode, language = "cn", onClose, onEnter, userName = "sensei" }) {
  const t = TEXT[language] || TEXT.cn;

  useEffect(() => {
    if (!story || !episode) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [story, episode, onClose]);

  if (!story || !episode) return null;

  const episodeNumber = String(episode.number ?? episode.id ?? 1).padStart(2, "0");
  const episodeTitle = replaceUserNameText(episode.previewTitle || episode.title || story.title, userName);

  return <div className="story-info-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
    <section className="ba-dialog-container story-info-modal" role="dialog" aria-modal="true" aria-labelledby="story-info-title">
      <header className="ba-dialog-header">
        <img className="ba-dialog-deco-top-left" src={popupTopDecoration} alt="" aria-hidden="true" draggable="false" />
        <h2 className="ba-dialog-title" id="story-info-title"><span>{t.storyInfoTitle}</span></h2>
        <button className="ba-dialog-close" type="button" onClick={onClose} aria-label={t.close}>
          <img src={closeIcon} alt="" draggable="false" />
        </button>
      </header>
      <div className="ba-dialog-content-wrapper">
        <img className="ba-dialog-deco-bottom-right" src={popupBottomDecoration} alt="" aria-hidden="true" draggable="false" />
        <div className="ba-dialog-content">
          <div className="story-info-content">
            <div className="story-info-episode-title">
              <span className="story-info-episode-number">{episodeNumber}</span>
              <span className="story-info-separator" aria-hidden="true" />
              <span className="story-info-episode-name">{episodeTitle}</span>
            </div>
            <section className="story-info-reward-section" aria-label="可获得奖励">
              <div className="story-info-reward-heading">可获得奖励</div>
              <div className="story-info-reward-space" aria-hidden="true" />
            </section>
            <button className="story-info-enter" type="button" onClick={() => onEnter?.(story, episode)}>
              <img src={blueButton} alt="" draggable="false" />
              <span>{t.enterStory}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>;
}
