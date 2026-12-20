import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "../../../shared/styles/ba-dialog-frame.css";
import { TEXT } from "../../../shared/texts.js";
import { getPublicAssetUrl, getResourcesUrl, replaceUserNameText } from "../../../shared/utils.ts";
import { getStoryScenarioRewards } from "../../../shared/data/scenarioModeRewards.ts";
import "../styles/story-info-modal.css";

const blueButton = `${import.meta.env.BASE_URL}assets/Common_Btn_Blue.png`;
const popupTopDecoration = `${import.meta.env.BASE_URL}assets/Popup_Img_Deco_2.png`;
const popupBottomDecoration = `${import.meta.env.BASE_URL}assets/Popup_Img_Deco_1.png`;
const closeIcon = `${import.meta.env.BASE_URL}assets/close.svg`;

export function StoryInfoModal({ story, episode, language = "cn", onClose, onEnter, onClickSound, userName = "sensei" }) {
  const t = TEXT[language] || TEXT.cn;
  const rewards = useMemo(() => getStoryScenarioRewards(episode, language), [episode, language]);
  const [selectedRewardKey, setSelectedRewardKey] = useState("");
  const [tooltipPosition, setTooltipPosition] = useState(null);
  const [rewardVisualPosition, setRewardVisualPosition] = useState(null);
  const rewardAnchorRef = useRef(null);
  const tooltipRef = useRef(null);
  const closingInteractionUntilRef = useRef(0);
  const selectedReward = rewards.find(reward => `${reward.type}-${reward.id}` === selectedRewardKey) || null;

  function closeRewardTooltip() {
    setSelectedRewardKey("");
    setTooltipPosition(null);
    setRewardVisualPosition(null);
    rewardAnchorRef.current = null;
  }

  useEffect(() => {
    if (!story || !episode) return undefined;
    const handleKeyDown = (event) => {
      if (selectedRewardKey) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        if (event.key === "Escape") closeRewardTooltip();
        return;
      }
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [story, episode, onClose, selectedRewardKey]);

  // 防止关闭遮罩的双击/连续触摸把第二次点击穿透到底层按钮。
  useEffect(() => {
    const blockFollowupClick = event => {
      if (Date.now() >= closingInteractionUntilRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
    };
    document.addEventListener("pointerdown", blockFollowupClick, true);
    document.addEventListener("click", blockFollowupClick, true);
    return () => {
      document.removeEventListener("pointerdown", blockFollowupClick, true);
      document.removeEventListener("click", blockFollowupClick, true);
    };
  }, []);

  // 物品描述打开期间，禁用页面其余 body 子节点的交互；全屏遮罩仍负责接收点击并关闭描述。
  useEffect(() => {
    if (!selectedRewardKey || typeof document === "undefined") return undefined;
    const blockedNodes = [...document.body.children].filter(node => !node.hasAttribute("data-story-reward-layer"));
    const previousStates = blockedNodes.map(node => [node, node.inert]);
    blockedNodes.forEach(node => { node.inert = true; });
    return () => previousStates.forEach(([node, wasInert]) => { if (node.isConnected) node.inert = wasInert; });
  }, [selectedRewardKey]);

  useLayoutEffect(() => {
    const anchorElement = rewardAnchorRef.current;
    if (!selectedReward || !anchorElement) {
      setTooltipPosition(null);
      setRewardVisualPosition(null);
      return undefined;
    }
    const updatePosition = () => {
      const anchor = anchorElement.getBoundingClientRect();
      if (!anchor || anchor.width <= 0 || anchor.height <= 0) return;
      setRewardVisualPosition(previous => {
        const next = { left: anchor.left, top: anchor.top, width: anchor.width, height: anchor.height };
        return previous && Math.abs(previous.left - next.left) < 0.1 && Math.abs(previous.top - next.top) < 0.1 && Math.abs(previous.width - next.width) < 0.1 && Math.abs(previous.height - next.height) < 0.1 ? previous : next;
      });
      const tooltip = tooltipRef.current;
      if (tooltip) {
        const tipRect = tooltip.getBoundingClientRect();
        const fontSize = Number.parseFloat(getComputedStyle(tooltip).fontSize) || 16;
        const arrowHeight = fontSize * 0.9;
        const edge = 12;
        const viewportWidth = window.visualViewport?.width || window.innerWidth;
        const viewportHeight = window.visualViewport?.height || window.innerHeight;
        const maxLeft = Math.max(edge, viewportWidth - tipRect.width - edge);
        const anchorCenterX = anchor.left + anchor.width / 2;
        const left = Math.max(edge, Math.min(anchorCenterX - tipRect.width / 2, maxLeft));
        const arrowLeft = Math.max(16, Math.min(anchorCenterX - left, tipRect.width - 16));
        const aboveTop = anchor.top - tipRect.height - arrowHeight;
        const below = aboveTop < edge;
        const maxTop = Math.max(edge, viewportHeight - tipRect.height - arrowHeight - edge);
        const top = below ? Math.min(anchor.bottom + arrowHeight, maxTop) : aboveTop;
        setTooltipPosition(previous => {
          const next = { left, top, arrowLeft, placement: below ? "below" : "above" };
          return previous && Math.abs(previous.left - next.left) < 0.1 && Math.abs(previous.top - next.top) < 0.1 && Math.abs(previous.arrowLeft - next.arrowLeft) < 0.1 && previous.placement === next.placement ? previous : next;
        });
      }
    };
    updatePosition();
    window.addEventListener("resize", updatePosition, { passive: true });
    window.addEventListener("scroll", updatePosition, true);
    window.visualViewport?.addEventListener("resize", updatePosition, { passive: true });
    window.visualViewport?.addEventListener("scroll", updatePosition, { passive: true });
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updatePosition) : null;
    resizeObserver?.observe(anchorElement);
    const modalElement = anchorElement.closest(".story-info-modal");
    if (modalElement) resizeObserver?.observe(modalElement);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      window.visualViewport?.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("scroll", updatePosition);
      resizeObserver?.disconnect();
    };
  }, [selectedReward, language]);

  if (!story || !episode) return null;

  const episodeNumber = String(episode.number ?? episode.id ?? 1).padStart(2, "0");
  const episodeTitle = replaceUserNameText(episode.previewTitle || episode.title || story.title, userName);
  const toggleRewardTooltip = (event, reward) => {
    event.preventDefault();
    event.stopPropagation();
    // 描述已打开时，任何奖励卡片点击都无效；只能点击全屏遮罩关闭。
    if (selectedRewardKey) return;
    onClickSound?.();
    const anchor = event.currentTarget.getBoundingClientRect();
    rewardAnchorRef.current = null;
    setTooltipPosition(null);
    setRewardVisualPosition({ left: anchor.left, top: anchor.top, width: anchor.width, height: anchor.height });
    setSelectedRewardKey(`${reward.type}-${reward.id}`);
  };
  const handleOverlayClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    closingInteractionUntilRef.current = Date.now() + 500;
    closeRewardTooltip();
  };
  const handleSelectedCardClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    // 选中物品置于遮罩上层，但重复点击它不触发关闭或任何其他操作。
  };
  return <>
  <div className="story-info-backdrop" onMouseDown={(event) => {
    if (!selectedRewardKey && !event.target.closest?.(".story-info-modal")) onClose?.();
  }}>
    <div className="story-info-backdrop-dim" aria-hidden="true" />
    <section className="ba-dialog-container story-info-modal" role="dialog" aria-modal="true" aria-labelledby="story-info-title">
      <header className="ba-dialog-header">
        <img className="ba-dialog-deco-top-left" src={popupTopDecoration} alt="" aria-hidden="true" draggable="false" />
        <h2 className="ba-dialog-title" id="story-info-title"><span>{t.storyInfoTitle}</span></h2>
        <button className="ba-dialog-close" type="button" onClick={() => selectedRewardKey ? closeRewardTooltip() : onClose?.()} aria-label={t.close}>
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
              <div className="story-info-reward-heading">{t.storyRewards}</div>
              <div className="story-info-reward-space">
                {rewards.map((reward) => {
                  const rawRarity = String(reward.rarity || "N").trim().toUpperCase();
                  const rarity = ["N", "R", "SR", "SSR"].includes(rawRarity) ? rawRarity : "N";
                  const label = `${reward.name} ×${reward.amount}`;
                  const imagePath = reward.iconPath || reward.backgroundPath || reward.portraitPath;
                  const normalizedImagePath = String(imagePath || "").trim().replace(/^\/+/, "").replace(/\.png$/i, "");
                  const iconUrl = normalizedImagePath ? getResourcesUrl("avatar", normalizedImagePath) : "";
                  const debugIconUrl = iconUrl ? `${iconUrl}${iconUrl.includes("?") ? "&" : "?"}__ba_reward_debug=1` : "";
                  const rarityBackgroundUrl = getPublicAssetUrl(`Card_Item_Bg_${rarity}.png`);
                  const frameUrl = getPublicAssetUrl("Card_Bg.png");
                  const rewardKey = `${reward.type}-${reward.id}`;
                  const isSelected = selectedRewardKey === rewardKey;
                  console.info("[剧情奖励][卡片渲染]", {
                    type: reward.type,
                    id: reward.id,
                    amount: reward.amount,
                    name: reward.name,
                    description: reward.description,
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
                  const tooltipId = `story-reward-tooltip-${String(reward.type).replace(/[^a-z0-9_-]/gi, "-")}-${reward.id}`;
                  const card = <button
                    className={`story-info-reward-card${isSelected ? " is-selected" : ""}`}
                    key={rewardKey}
                    type="button"
                    onClick={(event) => toggleRewardTooltip(event, reward)}
                    aria-label={`${label}，点击查看详情`}
                    aria-expanded={isSelected}
                    aria-describedby={isSelected ? tooltipId : undefined}
                    data-resource-type={reward.type}
                    data-resource-id={reward.id}
                    data-resource-rarity={rarity}
                    data-localize-etc-id={reward.localizeEtcId}
                    data-resource-icon-path={reward.iconPath}
                    data-resource-background-path={reward.backgroundPath}
                    data-resource-portrait-path={reward.portraitPath}
                    data-resource-dev-name={reward.devName}
                  >
                    <span className="story-info-reward-card-visual" aria-hidden="true">
                      <img
                        className="story-info-reward-rarity-background"
                        src={rarityBackgroundUrl}
                        alt=""
                        draggable="false"
                        onLoad={(event) => console.info("[剧情奖励][图片加载成功] 品质背景", rarityBackgroundUrl, event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)}
                        onError={(event) => reportImageError("品质背景", rarityBackgroundUrl, event)}
                      />
                      <img
                        className="story-info-reward-frame"
                        src={frameUrl}
                        alt=""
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
                    </span>
                  </button>;
                  if (isSelected && typeof document !== "undefined") {
                    const portalCard = React.cloneElement(card, {
                      className: "story-info-reward-card story-info-reward-card-portal is-selected",
                      style: rewardVisualPosition ? { left: `${rewardVisualPosition.left}px`, top: `${rewardVisualPosition.top}px`, width: `${rewardVisualPosition.width}px`, height: `${rewardVisualPosition.height}px` } : undefined,
                      onPointerDown: event => event.stopPropagation(),
                      onClick: handleSelectedCardClick,
                      tabIndex: -1,
                      "aria-hidden": "true",
                      "aria-label": undefined,
                      "aria-expanded": undefined,
                      "aria-describedby": undefined,
                      "data-story-reward-layer": "selected",
                    });
                    return <React.Fragment key={rewardKey}>
                      <span
                        className="story-info-reward-card-placeholder"
                        ref={element => { if (element) rewardAnchorRef.current = element; }}
                        aria-hidden="true"
                      />
                      {rewardVisualPosition && createPortal(portalCard, document.body, `story-reward-selected-${rewardKey}`)}
                    </React.Fragment>;
                  }
                  return card;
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
  </div>
  {selectedReward && typeof document !== "undefined" && createPortal(<div
    className="story-reward-dim-overlay"
    data-story-reward-layer="overlay"
    aria-hidden="true"
    onPointerDown={event => event.stopPropagation()}
    onClick={handleOverlayClick}
  />, document.body, "story-reward-fullscreen-overlay")}
  {selectedReward && typeof document !== "undefined" && createPortal(<div
    ref={tooltipRef}
    id={`story-reward-tooltip-${String(selectedReward.type).replace(/[^a-z0-9_-]/gi, "-")}-${selectedReward.id}`}
    className={`story-info-reward-tooltip${tooltipPosition ? ` is-${tooltipPosition.placement}` : ""}`}
    data-story-reward-layer="tooltip"
    role="tooltip"
    onPointerDown={event => event.stopPropagation()}
    onClick={handleOverlayClick}
    style={{ ...(tooltipPosition ? { left: `${tooltipPosition.left}px`, top: `${tooltipPosition.top}px`, "--story-reward-tooltip-arrow-left": `${tooltipPosition.arrowLeft}px`, visibility: "visible" } : { left: "-10000px", top: "0px", visibility: "hidden" }) }}
  >
    <div className="story-info-reward-tooltip-inner">
      <div className="story-info-reward-tooltip-title"><span aria-hidden="true" />{selectedReward.name}</div>
      {selectedReward.description && <div className="story-info-reward-tooltip-description">{selectedReward.description}</div>}
    </div>
  </div>, document.body, "story-reward-tooltip")}
  </>;
}
