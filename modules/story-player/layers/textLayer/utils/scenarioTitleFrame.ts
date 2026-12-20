const FRAME_SIZE = { width: 172, height: 172 } as const;
const DECO_SIZE = { width: 1024, height: 256 } as const;
const CANVAS_SIZE = { width: 1280, height: 720 } as const;
// ==================== 手动调整区（基于 1280 × 720 画布） ====================
// 左右留白：数值越小，边框越宽；数值越大，边框越窄。
const FRAME_INSET_X = 48;
// 上下留白：数值越小，边框越高；数值越大，边框越矮。
const FRAME_INSET_Y = 30;
// 最外层描边细化等级：0=原始粗细，1=细一档，2=更细。
const OUTER_BORDER_ERODE = 2;
// 标题横幅高度；横幅宽度会自动跟随边框。
const TITLE_BAND_HEIGHT = 160;
// 边框及四角统一灰度亮度：0~1，数值越低越暗；0.42 约为中灰色。
const FRAME_COLOR_BRIGHTNESS = 0.8;
// 标题条左右两张装饰图透明度：0~1，数值越低越淡。
const TITLE_DECO_OPACITY = 0.8;
// ========================================================================
const CORNER_OVERLAP = 2;
const SLICES = {
  outerRails: {
    top: { sx: 24, sy: 0, sw: 124, sh: 8, dx: 80, dy: 0, dwOffset: 162, dh: 8 },
    bottom: { sx: 24, sy: 164, sw: 124, sh: 8, dx: 81, dyOffset: 8, dwOffset: 161, dh: 8 },
    left: { sx: 0, sy: 24, sw: 8, sh: 124, dx: 0, dy: 82, dhOffset: 160, dw: 8 },
    right: { sx: 164, sy: 24, sw: 8, sh: 124, dxOffset: 8, dy: 83, dhOffset: 160, dw: 8 },
  },
  innerRails: {
    top: { sx: 80, sy: 30, sw: 10, sh: 2, dx: 80, dy: 30, dwOffset: 162, dh: 2 },
    bottom: { sx: 81, sy: 140, sw: 11, sh: 2, dx: 81, dyOffset: 32, dwOffset: 161, dh: 2 },
    left: { sx: 30, sy: 82, sw: 2, sh: 12, dx: 30, dy: 82, dhOffset: 160, dw: 2 },
    right: { sx: 140, sy: 83, sw: 2, sh: 12, dxOffset: 32, dy: 83, dhOffset: 160, dw: 2 },
  },
  corners: {
    topLeft: { sx: 0, sy: 0, sw: 80, sh: 82 },
    topRight: { sx: 90, sy: 0, sw: 82, sh: 83 },
    bottomLeft: { sx: 0, sy: 94, sw: 81, sh: 78 },
    bottomRight: { sx: 92, sy: 95, sw: 80, sh: 77 },
  },
} as const;
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`无法加载剧情标题素材：${url}`));
    image.src = url;
  });
}
function createThinnedOuterFrameSource(image: HTMLImageElement): HTMLCanvasElement {
  const source = document.createElement("canvas");
  source.width = image.naturalWidth;
  source.height = image.naturalHeight;
  const sourceContext = source.getContext("2d", { willReadFrequently: true });
  if (!sourceContext) throw new Error("无法创建剧情标题边框素材画布");
  sourceContext.drawImage(image, 0, 0);
  if (OUTER_BORDER_ERODE <= 0) return source;
  const { width, height } = source;
  const imageData = sourceContext.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  const edgeZone = 10;
  for (let pass = 0; pass < OUTER_BORDER_ERODE; pass++) {
    const previousAlpha = new Uint8ClampedArray(pixels.length / 4);
    for (let i = 0; i < previousAlpha.length; i++) previousAlpha[i] = pixels[i * 4 + 3];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (Math.min(x, y, width - 1 - x, height - 1 - y) >= edgeZone) continue;
      let alpha = 255;
      for (let dy = -1; dy <= 1 && alpha > 0; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) { alpha = 0; break; }
        alpha = Math.min(alpha, previousAlpha[ny * width + nx]);
      }
      pixels[(y * width + x) * 4 + 3] = alpha;
    }
  }
  sourceContext.putImageData(imageData, 0, 0);
  return source;
}
export function renderScenarioTitleFrame(canvas: HTMLCanvasElement): () => void {
  let disposed = false;
  const context = canvas.getContext("2d");
  if (!context) return () => undefined;
  canvas.width = CANVAS_SIZE.width;
  canvas.height = CANVAS_SIZE.height;
  const assetBase = `${import.meta.env.BASE_URL}assets/`;
  Promise.all([
    loadImage(`${assetBase}Scenario_Title_Frame.png`),
    loadImage(`${assetBase}Scenario_Title_Deco.png`),
  ]).then(([frameImage, decoImage]) => {
    if (disposed) return;
    if (frameImage.naturalWidth !== FRAME_SIZE.width || frameImage.naturalHeight !== FRAME_SIZE.height || decoImage.naturalWidth !== DECO_SIZE.width || decoImage.naturalHeight !== DECO_SIZE.height) {
      throw new Error("剧情标题素材尺寸不符合 Scenario Frame Stretch v1.5.0 的要求");
    }
    const sourceCanvas = createThinnedOuterFrameSource(frameImage);
    const mirrorCanvas = document.createElement("canvas");
    mirrorCanvas.width = DECO_SIZE.width;
    mirrorCanvas.height = DECO_SIZE.height;
    const mirrorContext = mirrorCanvas.getContext("2d");
    if (!mirrorContext) throw new Error("无法创建剧情标题装饰画布");
    mirrorContext.translate(DECO_SIZE.width, 0);
    mirrorContext.scale(-1, 1);
    mirrorContext.drawImage(decoImage, 0, 0);
    const { width, height } = CANVAS_SIZE;
    const drawSlice = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => {
      if (sw > 0 && sh > 0 && dw > 0 && dh > 0) context.drawImage(sourceCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
    };
    context.clearRect(0, 0, width, height);
    const frameWidth = width - FRAME_INSET_X * 2;
    const frameHeight = height - FRAME_INSET_Y * 2;
    context.save();
    context.filter = `grayscale(100%) brightness(${FRAME_COLOR_BRIGHTNESS})`;
    context.translate(FRAME_INSET_X, FRAME_INSET_Y);
    context.scale(frameWidth / width, frameHeight / height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    const outer = SLICES.outerRails;
    drawSlice(outer.top.sx, outer.top.sy, outer.top.sw, outer.top.sh, outer.top.dx, outer.top.dy, width - outer.top.dwOffset, outer.top.dh);
    drawSlice(outer.bottom.sx, outer.bottom.sy, outer.bottom.sw, outer.bottom.sh, outer.bottom.dx, height - outer.bottom.dyOffset, width - outer.bottom.dwOffset, outer.bottom.dh);
    drawSlice(outer.left.sx, outer.left.sy, outer.left.sw, outer.left.sh, outer.left.dx, outer.left.dy, outer.left.dw, height - outer.left.dhOffset);
    drawSlice(outer.right.sx, outer.right.sy, outer.right.sw, outer.right.sh, width - outer.right.dxOffset, outer.right.dy, outer.right.dw, height - outer.right.dhOffset);
    const inner = SLICES.innerRails;
    drawSlice(inner.top.sx, inner.top.sy, inner.top.sw, inner.top.sh, inner.top.dx, inner.top.dy, width - inner.top.dwOffset, inner.top.dh);
    drawSlice(inner.bottom.sx, inner.bottom.sy, inner.bottom.sw, inner.bottom.sh, inner.bottom.dx, height - inner.bottom.dyOffset, width - inner.bottom.dwOffset, inner.bottom.dh);
    drawSlice(inner.left.sx, inner.left.sy, inner.left.sw, inner.left.sh, inner.left.dx, inner.left.dy, inner.left.dw, height - inner.left.dhOffset);
    drawSlice(inner.right.sx, inner.right.sy, inner.right.sw, inner.right.sh, width - inner.right.dxOffset, inner.right.dy, inner.right.dw, height - inner.right.dhOffset);
    const corners = SLICES.corners;
    const overlap = CORNER_OVERLAP;
    drawSlice(corners.topLeft.sx, corners.topLeft.sy, corners.topLeft.sw + overlap, corners.topLeft.sh + overlap, 0, 0, corners.topLeft.sw + overlap, corners.topLeft.sh + overlap);
    drawSlice(corners.topRight.sx - overlap, corners.topRight.sy, corners.topRight.sw + overlap, corners.topRight.sh + overlap, width - corners.topRight.sw - overlap, 0, corners.topRight.sw + overlap, corners.topRight.sh + overlap);
    drawSlice(corners.bottomLeft.sx, corners.bottomLeft.sy - overlap, corners.bottomLeft.sw + overlap, corners.bottomLeft.sh + overlap, 0, height - corners.bottomLeft.sh - overlap, corners.bottomLeft.sw + overlap, corners.bottomLeft.sh + overlap);
    drawSlice(corners.bottomRight.sx - overlap, corners.bottomRight.sy - overlap, corners.bottomRight.sw + overlap, corners.bottomRight.sh + overlap, width - corners.bottomRight.sw - overlap, height - corners.bottomRight.sh - overlap, corners.bottomRight.sw + overlap, corners.bottomRight.sh + overlap);
    context.restore();
    const bandHeight = TITLE_BAND_HEIGHT;
    const bandX = FRAME_INSET_X;
    const bandWidth = frameWidth;
    const bandY = (height - bandHeight) / 2;
    const sideWidth = Math.ceil(bandWidth / 2) + 8;
    context.fillStyle = "#FFFFFF";
    context.fillRect(bandX, bandY, bandWidth, bandHeight);
    context.save();
    context.beginPath();
    context.rect(bandX, bandY, bandWidth, bandHeight);
    context.clip();
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.globalAlpha = TITLE_DECO_OPACITY;
    context.drawImage(decoImage, 0, 0, DECO_SIZE.width, DECO_SIZE.height, bandX, bandY, sideWidth, bandHeight);
    context.drawImage(mirrorCanvas, 0, 0, DECO_SIZE.width, DECO_SIZE.height, bandX + bandWidth - sideWidth, bandY, sideWidth, bandHeight);
    context.restore();
  }).catch(error => {
    if (!disposed) console.error("剧情标题页边框渲染失败", error);
  });
  return () => { disposed = true; };
}
