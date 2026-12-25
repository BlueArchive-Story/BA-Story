import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { STARTUP_TEXTS } from "../text.js";

const REMOTE_AVATARS = [
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar1.c18ce793.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar2.916294c1.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar3.5e643647.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/avatar4.be61bf91.png",
];
const LOCAL_AVATARS = [
  `${import.meta.env.BASE_URL}loading/avatar1.c18ce793.png`,
  `${import.meta.env.BASE_URL}loading/avatar2.916294c1.png`,
  `${import.meta.env.BASE_URL}loading/avatar3.5e643647.png`,
  `${import.meta.env.BASE_URL}loading/avatar4.be61bf91.png`,
];
const REMOTE_BACKGROUNDS = [
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/loading_bg_pc.ba246778.png",
  "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/loading_bg_sp.07a2330c.png",
];
const LOCAL_BACKGROUNDS = [
  `${import.meta.env.BASE_URL}loading/loading_bg_pc.ba246778.png`,
  `${import.meta.env.BASE_URL}loading/loading_bg_sp.07a2330c.png`,
];
const STARTUP_TITLE_FONT_URL = "https://webcnstatic.yostar.net/ba_cn_web/prod/web/assets/TVPS-Vain-Capital-2.cca90a05.ttf";

function preloadImage(url, timeoutMs = 7000) {
  return new Promise(resolve => {
    const image = new Image();
    let settled = false;
    const finish = loaded => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      resolve(loaded);
    };
    const timeout = window.setTimeout(() => finish(false), timeoutMs);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = url;
    if (image.complete) finish(Boolean(image.naturalWidth));
  });
}

async function resolveAsset(remoteUrl, localUrl) {
  if (await preloadImage(remoteUrl)) return remoteUrl;
  console.warn(`[Arona 启动画面] 远程资源加载失败，切换本地资源：${remoteUrl}`);
  await preloadImage(localUrl);
  return localUrl;
}

function loadStartupTitleFont() {
  if (typeof FontFace === "undefined" || !document.fonts) return;
  const face = new FontFace("TVPS-Vain-Capital-2", `url("${STARTUP_TITLE_FONT_URL}")`, { display: "swap" });
  void face.load().then(loaded => document.fonts.add(loaded)).catch(error => console.warn("[Arona 启动画面] 标题字体加载失败，使用系统字体：", error));
}

/** 与剧情主页共用同一组 Arona 头像、PC/移动端背景、Connecting 标题和上下浮动动画。 */
export function StartupLoadingScreen({ language = "cn", progress = 0, status, error = "", onRetry, onAssetsReady }) {
  const t = STARTUP_TEXTS[language] || STARTUP_TEXTS.cn;
  const [assetsReady, setAssetsReady] = useState(false);
  const [avatarUrls, setAvatarUrls] = useState(LOCAL_AVATARS);
  const [backgroundUrls, setBackgroundUrls] = useState(LOCAL_BACKGROUNDS);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const avatarRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadStartupTitleFont();
    Promise.all([
      ...REMOTE_AVATARS.map((url, index) => resolveAsset(url, LOCAL_AVATARS[index])),
      ...REMOTE_BACKGROUNDS.map((url, index) => resolveAsset(url, LOCAL_BACKGROUNDS[index])),
    ]).then(urls => {
      if (!alive) return;
      setAvatarUrls(urls.slice(0, REMOTE_AVATARS.length));
      setBackgroundUrls(urls.slice(REMOTE_AVATARS.length));
      setAssetsReady(true);
      onAssetsReady?.();
    }).catch(loadError => {
      if (!alive) return;
      console.warn("[Arona 启动画面] 资源预加载异常，继续使用本地资源：", loadError);
      setAvatarUrls(LOCAL_AVATARS);
      setBackgroundUrls(LOCAL_BACKGROUNDS);
      setAssetsReady(true);
      onAssetsReady?.();
    });
    return () => { alive = false; };
  }, []);

  useLayoutEffect(() => {
    if (!assetsReady || !avatarRef.current) return;
    let skipRepeat = false;
    const tween = gsap.from(avatarRef.current, {
      y: -30,
      duration: 0.5,
      ease: "power1.in",
      repeat: -1,
      yoyo: true,
      onRepeat: () => {
        if (skipRepeat) {
          skipRepeat = false;
          return;
        }
        skipRepeat = true;
        setAvatarIndex(current => {
          let next;
          do { next = Math.floor(Math.random() * avatarUrls.length); } while (next === current && avatarUrls.length > 1);
          return next;
        });
      },
    });
    return () => tween.kill();
  }, [assetsReady, avatarUrls.length]);

  return <main
    className={`loading-wrapper ${assetsReady ? "loading-assets-ready" : ""}`}
    style={{ "--loading-bg-pc": `url("${backgroundUrls[0]}")`, "--loading-bg-sp": `url("${backgroundUrls[1]}")` }}
    aria-live="polite"
    aria-busy="true"
  >
    {assetsReady && <div className="avatar-img" ref={avatarRef} aria-hidden="true">
      <img src={avatarUrls[avatarIndex]} alt="" />
      <div className="hide">{avatarUrls.map((src, index) => <img key={index} src={src} alt="" />)}</div>
    </div>}
    <div className="progress-wrapper">
      <h1 className="title connecting-independent-font">{t.connecting}</h1>
      <div className="loading-status" aria-live="polite">{status || t.checkingCache}</div>
      <div className="percent">{Math.floor(Math.min(100, Math.max(0, Number(progress) || 0)))}%</div>
      <div className="loading-progress-track" role="progressbar" aria-label={t.loadingProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(Math.min(100, Math.max(0, Number(progress) || 0)))}>
        <div className="loading-progress-fill" style={{ width: `${Math.min(100, Math.max(0, Number(progress) || 0))}%` }} />
      </div>
      {error && <div className="loading-error" role="alert"><span>{error}</span>{onRetry && <button type="button" className="loading-retry" onClick={onRetry}>{t.retry}</button>}</div>}
    </div>
  </main>;
}
