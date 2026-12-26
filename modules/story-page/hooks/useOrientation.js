import { useState, useEffect, useCallback, useRef } from "react";

function isWatchDevice() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  if (/watchOS|AppleWatch|Apple Watch|Watch\d/i.test(ua)) return true;
  const width = typeof window !== "undefined" ? Number(window.screen?.width || window.innerWidth || 0) : 0;
  const height = typeof window !== "undefined" ? Number(window.screen?.height || window.innerHeight || 0) : 0;
  return Math.min(width, height) <= 250 && Math.max(width, height) <= 360;
}
function isMobileDevice() {
  if (typeof window === "undefined" || isWatchDevice()) return false;
  let coarse = false;
  try { coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches; } catch {}
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const maxTouchPoints = typeof navigator !== "undefined" ? Number(navigator.maxTouchPoints || 0) : 0;
  const ipadDesktopMode = /Macintosh/i.test(ua) && maxTouchPoints > 1;
  return coarse || ipadDesktopMode || /Android|iPhone|iPod|iPad|Mobile/i.test(ua);
}
function isAndroidWebView() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  // Via 使用 Android 系统 WebView；常见 WebView UA 带有“; wv”或“Version/4.0”。
  return /Android/i.test(ua) && (/;\s*wv\)/i.test(ua) || /Version\/[\d.]+.*Chrome\/[\d.]+.*Mobile Safari/i.test(ua));
}
function getToy() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return null;
  // Toy API 只在 Bilibili 客户端中启用；普通浏览器即使存在同名注入对象，也走 Web 逻辑。
  const ua = navigator.userAgent || "";
  const isBilibili = /BiliApp|哔哩哔哩|bilibili/i.test(ua);
  return isBilibili && window.toy && typeof window.toy.setContainerMode === "function" ? window.toy : null;
}
function getErrorMessage(error) {
  return error?.message || error?.msg || error?.code || String(error || "未知错误");
}

export function useOrientation() {
  const [portrait, setPortrait] = useState(() => typeof window !== "undefined" && window.innerHeight > window.innerWidth);
  const [isMobile, setIsMobile] = useState(() => isMobileDevice());
  const [showRotatePrompt, setShowRotatePrompt] = useState(() => typeof window !== "undefined" && isMobileDevice() && window.innerHeight > window.innerWidth);
  const [orientationError, setOrientationError] = useState("");
  const [orientationBusy, setOrientationBusy] = useState(false);
  const toyListenerRef = useRef(null);
  const busyRef = useRef(false);

  const updateBrowserOrientation = useCallback(() => {
    const mobile = isMobileDevice();
    // 以实际布局视口方向为准；不使用 visualViewport，避免地址栏收缩导致方向误判。
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isPortrait = height > width;
    setIsMobile(mobile);
    setPortrait(isPortrait);
    if (!isPortrait) setOrientationError("");
    // 手机和平板统一锁定横屏体验；B 站客户端也必须经过同一个竖屏拦截层。
    // Apple Watch 等无法物理旋转的微型设备继续使用独立小屏布局。
    setShowRotatePrompt(Boolean(mobile && isPortrait));
  }, []);

  const applyToyState = useCallback((state) => {
    if (!state?.orientation) return;
    const isPortrait = state.orientation === "portrait";
    setPortrait(isPortrait);
    const mobile = state.deviceType ? state.deviceType === "phone" || state.deviceType === "tablet" : isMobileDevice();
    setIsMobile(mobile);
    setShowRotatePrompt(isPortrait && mobile);
  }, []);

  useEffect(() => {
    updateBrowserOrientation();
    let media = null;
    try { if (typeof window.matchMedia === "function") media = window.matchMedia("(orientation: portrait)"); } catch {}
    media?.addEventListener?.("change", updateBrowserOrientation);
    if (media && typeof media.addEventListener !== "function") media?.addListener?.(updateBrowserOrientation);
    window.addEventListener("resize", updateBrowserOrientation);
    window.addEventListener("orientationchange", updateBrowserOrientation);
    window.visualViewport?.addEventListener("resize", updateBrowserOrientation);
    const toy = getToy();
    if (toy?.onContainerChange) {
      try { toyListenerRef.current = toy.onContainerChange(applyToyState); }
      catch (error) { console.error("[Orientation] 注册 Toy 状态监听失败", error); }
    }
    return () => {
      media?.removeEventListener?.("change", updateBrowserOrientation);
      if (media && typeof media.removeEventListener !== "function") media?.removeListener?.(updateBrowserOrientation);
      window.removeEventListener("resize", updateBrowserOrientation);
      window.removeEventListener("orientationchange", updateBrowserOrientation);
      window.visualViewport?.removeEventListener("resize", updateBrowserOrientation);
      if (typeof toyListenerRef.current === "function") toyListenerRef.current();
      toyListenerRef.current = null;
    };
  }, [updateBrowserOrientation, applyToyState]);

  const enterLandscape = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setOrientationBusy(true);
    setOrientationError("");
    let sdkError = "";
    try {
      const toy = getToy();
      if (toy) {
        try {
          const supported = typeof toy.isSupport === "function" ? await toy.isSupport("setContainerMode") : true;
          if (!supported) throw new Error("当前 Bilibili 客户端暂不支持 Toy 容器横屏。");
          if (typeof toy.onContainerChange === "function" && !toyListenerRef.current) toyListenerRef.current = toy.onContainerChange(applyToyState);
          // B 站适配版本优先切换宿主容器；必须在用户点击事件链内调用。
          await toy.setContainerMode({ orientation: "landscape", immersive: true });
          let stateApplied = false;
          if (typeof toy.getContainerState === "function") {
            const state = await toy.getContainerState();
            if (state?.orientation) { applyToyState(state); stateApplied = true; }
          }
          if (!stateApplied && window.innerWidth >= window.innerHeight) updateBrowserOrientation();
          return;
        } catch (error) {
          sdkError = `Bilibili 容器横屏请求失败：${getErrorMessage(error)}`;
          console.error("[Orientation] Toy setContainerMode 调用失败，尝试浏览器横屏 API：", error);
        }
      }

      // Android WebView（包括 Via）不请求 document Fullscreen，避免触发宿主自身的沉浸/悬浮容器。
      // 其余浏览器先在用户手势中请求全屏，再锁定 Screen Orientation；不支持时保持遮罩并提示手动横置。
      const androidWebView = isAndroidWebView();
      let fullscreenError = null;
      if (!androidWebView && !document.fullscreenElement && typeof document.documentElement.requestFullscreen === "function") {
        try { await document.documentElement.requestFullscreen(); }
        catch (error) { fullscreenError = error; }
      }
      let lockError = null;
      try {
        const orientation = window.screen?.orientation;
        if (typeof orientation?.lock !== "function") throw new Error("浏览器不支持 Screen Orientation API");
        await orientation.lock("landscape");
      } catch (error) { lockError = error; }
      updateBrowserOrientation();
      if (window.innerHeight > window.innerWidth) {
        const details = lockError ? getErrorMessage(lockError) : "横屏请求已发送，请将设备旋转至横向。";
        const fullscreenDetails = fullscreenError && !androidWebView ? `（全屏请求：${getErrorMessage(fullscreenError)}）` : "";
        setOrientationError([sdkError, `当前浏览器未能自动横屏：${details}${fullscreenDetails}。请开启系统自动旋转并手动横置设备。`].filter(Boolean).join("；"));
      }
    } finally {
      busyRef.current = false;
      setOrientationBusy(false);
    }
  }, [applyToyState, updateBrowserOrientation]);

  const dismissOrientationError = useCallback(() => setOrientationError(""), []);
  return { portrait, isMobile, showRotatePrompt, enterLandscape, orientationError, orientationBusy, dismissOrientationError };
}
