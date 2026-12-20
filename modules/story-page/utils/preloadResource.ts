/** 在黑屏过渡期间预加载下一页面图片；失败或超时返回 false，不阻断页面切换。 */
export function preloadImageResource(url: string, timeoutMs = 7000): Promise<boolean> {
  if (!url || typeof Image === "undefined") return Promise.resolve(false);
  return new Promise(resolve => {
    const image = new Image();
    let finished = false;
    const finish = (loaded: boolean) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      image.onload = null;
      image.onerror = null;
      resolve(loaded);
    };
    const timeout = window.setTimeout(() => finish(false), timeoutMs);
    image.decoding = "async";
    image.fetchPriority = "high";
    const finishAfterDecode = () => {
      if (typeof image.decode !== "function") { finish(image.naturalWidth > 0); return; }
      image.decode().then(() => finish(image.naturalWidth > 0)).catch(() => finish(image.naturalWidth > 0));
    };
    image.onload = finishAfterDecode;
    image.onerror = () => finish(false);
    image.src = url;
    if (image.complete) {
      if (image.naturalWidth > 0) finishAfterDecode();
      else finish(false);
    }
  });
}
