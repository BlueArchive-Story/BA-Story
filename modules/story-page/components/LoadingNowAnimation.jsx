import { useEffect, useRef } from "react";

const SPRITES = [
  { key: "Arona", file: "Loading_Arona.png", width: 107, height: 132 },
  { key: "Halo", file: "Loading_Halo.png", width: 48, height: 26 },
  { key: "Halo_2", file: "Loading_Halo_2.png", width: 44, height: 41 },
  { key: "a", file: "Loading_a.png", width: 48, height: 52 },
  { key: "d", file: "Loading_d.png", width: 48, height: 68 },
  { key: "dot", file: "Loading_dot.png", width: 29, height: 27 },
  { key: "g", file: "Loading_g.png", width: 47, height: 69 },
  { key: "i", file: "Loading_i.png", width: 28, height: 68 },
  { key: "l", file: "Loading_l.png", width: 49, height: 70 },
  { key: "n", file: "Loading_n.png", width: 48, height: 52 },
  { key: "n1", file: "Loading_n1.png", width: 54, height: 67 },
  { key: "o", file: "Loading_o.png", width: 52, height: 57 },
  { key: "w", file: "Loading_w.png", width: 71, height: 52 },
];
const GLYPHS = ["l", "o", "a", "d", "i", "n", "g", "n1", "o", "w"];
const SPRITE_MAP = Object.fromEntries(SPRITES.map((sprite) => [sprite.key, sprite]));
const GLYPH_SCALE = 1.58;
const GLYPH_GAP = 2;
const LOOP_SECONDS = 8;
let spriteImages = null;
let spriteImagesPromise = null;

/** 可在启动阶段提前预加载动画贴图；组件挂载时复用同一份图片与 Promise。 */
export function preloadLoadingNowAssets() {
  if (spriteImagesPromise) return spriteImagesPromise;
  spriteImages = {};
  spriteImagesPromise = Promise.all(SPRITES.map((sprite) => new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    let settled = false;
    const finish = (loaded) => { if (settled) return; settled = true; window.clearTimeout(timeout); resolve(loaded); };
    const timeout = window.setTimeout(() => finish(false), 8000);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = new URL(`sprites/${sprite.file}`, document.baseURI).href;
    spriteImages[sprite.key] = image;
    if (image.complete) finish(Boolean(image.naturalWidth));
  }))).then(() => spriteImages);
  return spriteImagesPromise;
}

function LoadingNowCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    const start = async () => {
      const images = await preloadLoadingNowAssets();
      if (cancelled) return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d", { alpha: true });
      if (!canvas || !ctx) return;
      const draw = (now) => {
        if (cancelled) return;
        if (!last) last = now;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        elapsed = (elapsed + dt) % LOOP_SECONDS;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.max(1, Math.round(rect.width * dpr));
        const height = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);
        const scale = Math.min(rect.width / 1600, rect.height / 900);
        const ox = (rect.width - 1600 * scale) / 2;
        const oy = (rect.height - 900 * scale) / 2;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);
        const t = elapsed;
        const tau = Math.PI * 2;
        const sprite = (key, x, y, w, h, opts = {}) => {
          const image = images[key];
          if (!image?.complete || !image.naturalWidth) return;
          const s = opts.scale ?? 1;
          ctx.save();
          ctx.globalAlpha = opts.alpha ?? 1;
          ctx.translate(x + w / 2, y + h / 2);
          ctx.rotate(opts.rotate ?? 0);
          ctx.scale(s, s);
          ctx.drawImage(image, -w / 2, -h / 2, w, h);
          ctx.restore();
        };
        // Original scene atmosphere: soft blue glow and floating particles.
        const glow = ctx.createRadialGradient(780, 440, 80, 780, 440, 780);
        glow.addColorStop(0, "rgba(38,91,160,.20)");
        glow.addColorStop(1, "rgba(8,21,42,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 1600, 900);
        for (let i = 0; i < 42; i++) {
          const px = (i * 197 + Math.sin(t * 0.7 + i) * 19) % 1600;
          const py = (i * 113 + Math.cos(t * 0.45 + i * 1.7) * 24) % 900;
          const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + i));
          ctx.globalAlpha = twinkle;
          ctx.fillStyle = "#a7d8ff";
          ctx.beginPath();
          ctx.arc(px, py, i % 4 === 0 ? 2.3 : 1.15, 0, tau);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        // Arona 与光环装饰整体右移，缩小角色图标和 Loading now 文本之间的留白。
        const aronaOffsetX = 50;
        const bob = Math.sin(t * 1.8) * 10;
        sprite("Arona", 255 + aronaOffsetX, 320 + bob, 214, 264, { rotate: Math.sin(t * 1.2) * 0.018 });
        sprite("Halo", 332 + aronaOffsetX, 264 + Math.sin(t * 2.3) * 13, 96, 52, { rotate: Math.sin(t * 1.4) * 0.16, scale: 1 + 0.05 * Math.sin(t * 2.3) });
        const heartBeat = 1 + 0.11 * Math.sin(t * 3.2);
        sprite("Halo_2", 440 + aronaOffsetX, 365 + bob * 0.45, 68, 63, { rotate: Math.sin(t * 1.5) * 0.13, scale: heartBeat });
        sprite("dot", 470 + aronaOffsetX + Math.sin(t * 1.6) * 20, 295 + Math.cos(t * 1.6) * 14, 22, 20, { alpha: 0.62 + 0.3 * Math.sin(t * 3) });
        // Loading now letters keep their staggered entrance and gentle wave motion.
        let x = 625;
        const baseline = 492;
        GLYPHS.forEach((key, index) => {
          const info = SPRITE_MAP[key];
          const w = info.width * GLYPH_SCALE;
          const h = info.height * GLYPH_SCALE;
          const phase = t * 2.4 - index * 0.46;
          const wave = Math.sin(phase) * 7;
          const enter = Math.min(1, Math.max(0, (t - index * 0.055) / 0.36));
          const eased = 1 - Math.pow(1 - enter, 3);
          if (index === 7) x += 52;
          const y = baseline - h + wave;
          sprite(key, x, y + 24 * (1 - eased), w, h, { alpha: eased, rotate: Math.sin(phase) * 0.025, scale: 0.88 + 0.12 * eased });
          x += w + GLYPH_GAP;
        });
        // Reuse the original Loading_dot sprite at the same scale and spacing as every glyph.
        const dotInfo = SPRITE_MAP.dot;
        const dotWidth = dotInfo.width * GLYPH_SCALE;
        const dotHeight = dotInfo.height * GLYPH_SCALE;
        const ellipsisStart = x;
        for (let i = 0; i < 3; i++) {
          const index = GLYPHS.length + i;
          const phase = t * 2.4 - index * 0.46;
          const wave = Math.sin(phase) * 4;
          const enter = Math.min(1, Math.max(0, (t - index * 0.055) / 0.36));
          const eased = 1 - Math.pow(1 - enter, 3);
          const dotX = ellipsisStart + i * (dotWidth + GLYPH_GAP);
          const dotY = baseline - dotHeight / 2 - 2 + wave + 20 * (1 - eased);
          sprite("dot", dotX, dotY, dotWidth, dotHeight, { alpha: eased, rotate: Math.sin(phase) * 0.025, scale: 0.88 + 0.12 * eased });
        }
        // Moving blue underline accent from the original animation composition.
        const lineX = 622 + ((t % 2.8) / 2.8) * 890;
        const line = ctx.createLinearGradient(lineX - 100, 0, lineX + 100, 0);
        line.addColorStop(0, "rgba(81,176,255,0)");
        line.addColorStop(0.5, "rgba(81,176,255,.7)");
        line.addColorStop(1, "rgba(81,176,255,0)");
        ctx.fillStyle = line;
        ctx.fillRect(635, 555, 850, 2);
        ctx.restore();
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    };
    void start();
    return () => { cancelled = true; cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={canvasRef} className="story-loading-now" aria-hidden="true" />;
}

export function LoadingNowAnimation({ className = "" }) {
  return <div className={`story-loading-now-cluster ${className}`.trim()} role="img" aria-label="Arona Loading now... animation"><LoadingNowCanvas /></div>;
}
