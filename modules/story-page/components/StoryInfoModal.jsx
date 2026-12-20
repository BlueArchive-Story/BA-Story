import React, { useEffect, useMemo } from "react";
import "../../../shared/styles/ba-dialog-frame.css";
import { TEXT } from "../../../shared/texts.js";
import { getPublicAssetUrl, getResourcesUrl, replaceUserNameText } from "../../../shared/utils.ts";
import { getStoryScenarioRewards } from "../../../shared/data/scenarioModeRewards.ts";
import "../styles/story-info-modal.css";

const blueButton = `${import.meta.env.BASE_URL}assets/Common_Btn_Blue.png`;
const popupTopDecoration = `${import.meta.env.BASE_URL}assets/Popup_Img_Deco_2.png`;
const popupBottomDecoration = `${import.meta.env.BASE_URL}assets/Popup_Img_Deco_1.png`;
const closeIcon = `${import.meta.env.BASE_URL}assets/close.svg`;

export function StoryInfoModal({ story, episode, language = "cn", onClose, onEnter, userName = "sensei" }) {
  const t = TEXT[language] || TEXT.cn;
  const rewards = useMemo(() => getStoryScenarioRewards(episode, language), [episode, language]);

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
              <div className="story-info-reward-space">
                {rewards.map((reward) => {
                  const rawRarity = String(reward.rarity || "N").trim().toUpperCase();
                  const rarity = ["N", "R", "SR", "SSR"].includes(rawRarity) ? rawRarity : "N";
                  const label = `${reward.name} ×${reward.amount}`;
                  const imagePath = reward.iconPath || reward.backgroundPath || reward.portraitPath;
                  // Excel paths may be stored with or without the .png suffix.
                  const normalizedImagePath = String(imagePath || "").trim().replace(/^\/+/, "").replace(/\.png$/i, "");
                  const iconUrl = normalizedImagePath ? getResourcesUrl("avatar", normalizedImagePath) : "";
                  const debugIconUrl = iconUrl ? `${iconUrl}${iconUrl.includes("?") ? "&" : "?"}__ba_reward_debug=1` : "";
                  const rarityBackgroundUrl = getPublicAssetUrl(`Card_Item_Bg_${rarity}.png`);
                  const frameUrl = getPublicAssetUrl("Card_Bg.png");
                  console.info("[剧情奖励][卡片渲染]", {
                    type: reward.type,
                    id: reward.id,
                    amount: reward.amount,
                    name: reward.name,
                    rarity,
                    rarityBackgroundUrl,
                    frameUrl,
                    excelIconPath: imagePath,
                    iconUrl: debugIconUrl,
                  });
                  const reportImageError = (kind, url, event) => {
                    console.error(`[剧情奖励][图片加载失败] ${kind}`, {
                      type: reward.type,
                      id: reward.id,
                      rarity,
                      requestedUrl: url,
                      currentSrc: event.currentTarget.currentSrc,
                      naturalWidth: event.currentTarget.naturalWidth,
                      naturalHeight: event.currentTarget.naturalHeight,
                    });
                    if (kind === "奖励图标") event.currentTarget.style.display = "none";
                  };
                  return <div
                    className="story-info-reward-card"
                    key={`${reward.type}-${reward.id}`}
                    role="img"
                    aria-label={label}
                    title={label}
                    data-resource-type={reward.type}
                    data-resource-id={reward.id}
                    data-resource-rarity={rarity}
                    data-localize-etc-id={reward.localizeEtcId}
                    data-resource-icon-path={reward.iconPath}
                    data-resource-background-path={reward.backgroundPath}
                    data-resource-portrait-path={reward.portraitPath}
                    data-resource-dev-name={reward.devName}
                  >
                    <img
                      className="story-info-reward-rarity-background"
                      src={rarityBackgroundUrl}
                      alt=""
                      aria-hidden="true"
                      draggable="false"
                      onLoad={(event) => console.info("[剧情奖励][图片加载成功] 品质背景", rarityBackgroundUrl, event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)}
                      onError={(event) => reportImageError("品质背景", rarityBackgroundUrl, event)}
                    />
                    <img
                      className="story-info-reward-frame"
                      src={frameUrl}
                      alt=""
                      aria-hidden="true"
                      draggable="false"
                      onLoad={(event) => console.info("[剧情奖励][图片加载成功] 卡片外框", frameUrl, event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)}
                      onError={(event) => reportImageError("卡片外框", frameUrl, event)}
                    />
                    {debugIconUrl ? <img
                      className="story-info-reward-icon"
                      src={debugIconUrl}
                      alt=""
                      loading="eager"
                      decoding="async"
                      draggable="false"
                      onLoad={(event) => console.info("[剧情奖励][图片加载成功] 奖励图标", { type: reward.type, id: reward.id, url: debugIconUrl, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                      onError={(event) => reportImageError("奖励图标", debugIconUrl, event)}
                    /> : <span className="story-info-reward-icon-missing" title="Excel 资源行没有图标路径">?</span>}
                    <span className="story-info-reward-amount">×{reward.amount}</span>
                  </div>;
                })}
              </div>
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
