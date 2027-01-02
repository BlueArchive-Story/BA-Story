/**
 * 初始化背景层, 订阅player的剧情信息.
 */
import eventBus from "@/eventBus";
import { usePlayerStore } from "@/stores";
import gsap from "gsap";
import { Application, Sprite, Assets, Texture } from "pixi.js";
import { Spine } from "@esotericsoftware/spine-pixi-v7";
import { BgLayer } from "@/types/bgLayer";
import { isValidResourceUrl } from "../../../../shared/utils.ts";

export function bgInit() {
  return BgLayerInstance.init();
}

type SceneBgSpineParams = {
  url: string;
  animationName: string;
  scale: number;
  localPosX: number;
  localPosY: number;
};

let sceneBgSpineInstance: Spine | null = null;
let sceneBgSpineParams: SceneBgSpineParams | null = null;
let backgroundLoadGeneration = 0;

function removeSceneBgSpine() {
  if (sceneBgSpineInstance?.parent) {
    sceneBgSpineInstance.parent.removeChild(sceneBgSpineInstance);
  }
  sceneBgSpineInstance = null;
  sceneBgSpineParams = null;
}

function applySceneBgSpineTransform(instance: Spine, params: SceneBgSpineParams) {
  const { app } = usePlayerStore();
  const bounds = instance.getLocalBounds();
  if (!bounds.width || !bounds.height) return;
  const fitScale = Math.max(
    app.screen.width / bounds.width,
    app.screen.height / bounds.height
  );
  const finalScale = fitScale * params.scale;
  instance.pivot.set(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2
  );
  instance.scale.set(finalScale);
  instance.position.set(
    app.screen.width / 2 + params.localPosX * finalScale,
    app.screen.height / 2 + params.localPosY * finalScale
  );
}

function handleClearSceneBgSpine() {
  backgroundLoadGeneration += 1;
  removeSceneBgSpine();
}

async function handleShowSceneBgSpine(params: SceneBgSpineParams) {
  if (!isValidResourceUrl(params?.url)) return;
  const generation = ++backgroundLoadGeneration;
  if (
    sceneBgSpineInstance &&
    sceneBgSpineParams &&
    sceneBgSpineParams.url === params.url &&
    sceneBgSpineParams.animationName === params.animationName &&
    sceneBgSpineParams.scale === params.scale &&
    sceneBgSpineParams.localPosX === params.localPosX &&
    sceneBgSpineParams.localPosY === params.localPosY
  ) {
    return;
  }
  try {
    await Assets.load(params.url);
    if (generation !== backgroundLoadGeneration) return;
    const { app, bgInstance, setBgInstance } = usePlayerStore();
    const atlasUrl = params.url.replace(/\.skel(?:[?#].*)?$/i, ".atlas");
    const instance = Spine.from({ skeleton: params.url, atlas: atlasUrl }) as Spine;
    const animations = instance.skeleton.data.animations;
    const targetAnimation = animations.find(
      animation => animation.name === params.animationName
    ) || animations[0];
    if (targetAnimation) {
      instance.state.setAnimation(0, targetAnimation.name, true);
    }
    instance.zIndex = -100;
    applySceneBgSpineTransform(instance, params);
    app.stage.addChild(instance);
    if (bgInstance) {
      app.stage.removeChild(bgInstance);
      setBgInstance(null);
    }
    removeSceneBgSpine();
    sceneBgSpineInstance = instance;
    sceneBgSpineParams = params;
  } catch (error) {
    console.error("Spine 场景背景加载失败：", params.url, error);
  }
}

const BgLayerInstance: BgLayer = {
  /**
   * 注册/销毁实例
   */
  init() {
    this.initEvent();
  },
  dispose() {
    this.disposeEvent();
  },

  /**
   * 注册/销毁事件监听
   */
  initEvent() {
    this.handleShowBg = this.handleShowBg.bind(this);

    eventBus.on("showBg", this.handleShowBg);
    eventBus.on("showSceneBgSpine", handleShowSceneBgSpine);
    eventBus.on("clearSceneBgSpine", handleClearSceneBgSpine);
    eventBus.on("resize", this.handleResize);
  },
  disposeEvent() {
    eventBus.off("showBg", this.handleShowBg);
    eventBus.off("showSceneBgSpine", handleShowSceneBgSpine);
    eventBus.off("clearSceneBgSpine", handleClearSceneBgSpine);
    eventBus.off("resize", this.handleResize);
    backgroundLoadGeneration += 1;
    removeSceneBgSpine();
  },

  /**
   * 事件监听处理函数
   */
  handleShowBg({ url, overlap }) {
    if (!isValidResourceUrl(url)) { if (overlap) eventBus.emit("bgOverLapDone"); return; }
    const generation = ++backgroundLoadGeneration;
    Assets.load(url)
      .then(() => {
        if (generation !== backgroundLoadGeneration) {
          if (overlap) eventBus.emit("bgOverLapDone");
          return;
        }
        const instance = this.getBgSpriteFromResource(url);
        if (!instance) {
          if (overlap) eventBus.emit("bgOverLapDone");
          return;
        }
        if (overlap) {
          return this.loadBgOverlap(instance, overlap);
        }
        this.loadBg(instance);
      })
      .catch((error: unknown) => {
        console.error("背景资源加载失败：", url, error);
        if (overlap) eventBus.emit("bgOverLapDone");
      });
  },

  handleResize() {
    const { bgInstance, app } = usePlayerStore();
    if (bgInstance) {
      const { x, y, scale } = calcBackgroundImageSize(bgInstance, app);
      bgInstance.position.set(x, y);
      bgInstance.scale.set(scale);
    }
    if (sceneBgSpineInstance && sceneBgSpineParams) {
      applySceneBgSpineTransform(sceneBgSpineInstance, sceneBgSpineParams);
    }
  },

  /**
   * 方法
   */
  getBgSpriteFromResource(name: string) {
    const { app } = usePlayerStore();
    let sprite: Sprite | null = null;
    const asset = Assets.get<Texture>(name);
    if (!asset) {
      console.error(`can't find resource: ${name}`);
      return;
    }
    sprite = new Sprite(asset);
    const { x, y, scale } = calcBackgroundImageSize(sprite, app);
    sprite.position.set(x, y);
    sprite.scale.set(scale);
    return sprite;
  },
  loadBg(instance: Sprite) {
    const { app, bgInstance: oldInstance, setBgInstance } = usePlayerStore();

    instance.zIndex = -100;
    app.stage.addChild(instance);
    setBgInstance(instance);
    removeSceneBgSpine();

    oldInstance && app.stage.removeChild(oldInstance);
  },
  async loadBgOverlap(instance: Sprite, overlap: number) {
    const { app, bgInstance: oldInstance, setBgInstance } = usePlayerStore();
    const tl = gsap.timeline();
    instance.zIndex = -99;

    app.stage.addChild(instance);
    setBgInstance(instance);
    removeSceneBgSpine();

    try {
      await tl.fromTo(
        instance,
        { alpha: 0 },
        { alpha: 1, duration: overlap / 1000 }
      );
    } catch (error) {
      console.error("背景叠化播放失败：", error);
    } finally {
      eventBus.emit("bgOverLapDone");
      oldInstance && app.stage.removeChild(oldInstance);
    }
  },
};

const StandardWith = 1902;
const StandardWithPadding = 64;
/**
 * 计算图片 cover 样式尺寸 - utils
 */
export function calcBackgroundImageSize(background: Sprite, app: Application) {
  // 计算规则
  // 1.优先满足纵向宽度
  // 2.带上padding, 大小为1920px: 64px
  // **不能用stage的height和width** 他们可以超出视口
  const viewportWidth = app.screen.width;
  const viewportHeight = app.screen.height;
  const rawWidth = background.width / background.scale.x;
  const rawHeight = background.height / background.scale.y;
  const padding = (rawWidth / StandardWith) * StandardWithPadding;
  const finalWidth = viewportWidth + padding * 2;
  const scale = finalWidth / rawWidth;
  const finalHeight = rawHeight * scale;
  const x = -((finalWidth - viewportWidth) / 2);
  const y = -((finalHeight - viewportHeight) / 2);

  return { x, y, scale };
}
