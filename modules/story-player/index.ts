import * as utils from "../../shared/utils.ts";
import { safeStorage } from "../../shared/safeStorage.js";
import eventBus from "@/eventBus";
import { initPrivateState, usePlayerStore } from "@/stores";
import { wait, getOtherSoundUrls, reportResourceLoadFatal, reportResourceLoadState } from "../../shared/utils.ts";
import { EventData, Spine } from "@esotericsoftware/spine-pixi-v7";
import {
  Application,
  Assets,
  BaseTexture,
  utils as pixiUtils,
  extensions,
} from "pixi.js";
import { Howler } from "howler";
export const version = "1.3.15";
import { L2DInit } from "./layers/l2dLayer/L2D";
import { bgInit } from "@/layers/bgLayer";
import { characterInit } from "@/layers/characterLayer";
import { effectInit } from "@/layers/effectLayer";
import { soundInit } from "@/layers/soundLayer";
import { translate } from "@/layers/translationLayer";
import { buildStoryIndexStackRecord, getVoiceUrl } from "@/layers/translationLayer/utils";
import { disposeUiState, useUiState } from "@/stores/state";
import { PlayerConfigs, StoryUnit } from "@/types/common";
import { watch } from "vue";
import { excelApi } from "@/api";
import { resetCharacterAnimationSkip } from "@/layers/characterLayer/animationControl";
import type { VideoExcelTableItem } from "@/types/excels";
// 注册全局 PIXI
import * as PIXI from "pixi.js";
// 注册全局 gsap pixi 插件
import gsap from "gsap";
import { PixiPlugin } from "gsap/PixiPlugin";
// Howler 中间件
import { HowlerLoader } from "@/middlewares/howlerPixiLoader";

extensions.add(HowlerLoader);

// 注册 gsap-pixi 插件
PixiPlugin.registerPIXI(PIXI);
gsap.registerPlugin(PixiPlugin);

Howler.autoSuspend = false;

let playerStore = usePlayerStore();
let privateState = initPrivateState();



/**
 * 多余的不能识别出l2d音频的事件名
 */
const unexistL2dSoundEvent = ["sound/Nonomi_MemorialLobby_3_3"];

const assetLoadPromises = new Map<string, Promise<unknown>>();
const assetFailureCooldown = new Map<string, number>();
const ASSET_FAILURE_COOLDOWN_MS = 30000;
let voiceLanguageChangeHandler: ((event: Event) => void) | undefined;
let storyLanguageChangeHandler: (() => void) | undefined;
let textDoneTimer: ReturnType<typeof setTimeout> | undefined;
let autoModeStartTimer: ReturnType<typeof setTimeout> | undefined;
let autoRetryTimer: ReturnType<typeof setTimeout> | undefined;
let stopAutoModeWatch: (() => void) | undefined;

export function checkloadAssetAlias(alias: string, url: string, trackInStoryLoad = true) {
  if (!alias?.trim() || !utils.isValidResourceUrl(url) || /\/02_Character(?:_PC)?\/_spr\/_spr\.(?:skel|atlas)(?:[?#].*)?$/i.test(url)) return Promise.resolve();
  if (resourcesLoader.loadedList.includes(alias)) return Promise.resolve();
  const cooldownUntil = assetFailureCooldown.get(alias) || 0;
  if (cooldownUntil > Date.now()) {
    const error = new Error(`资源处于 30 秒失败冷却期，已停止重复请求。资源 URL: ${url}；资源别名: ${alias}`);
    if (!utils.isOptionalL2dVoiceUrl(url)) reportResourceLoadState({ key: url || alias, name: getAssetName(url || alias), url: url || alias, status: "error", attempt: 4, maxAttempts: 4, error: error.message });
    const rejected = Promise.reject(error);
    if (trackInStoryLoad) {
      resourcesLoader.loadTaskList.push(rejected);
      void rejected.catch(() => {});
    }
    return rejected;
  }
  let task = assetLoadPromises.get(alias);
  if (!task) {
    task = loadAssetAlias(alias, url).then(result => {
      resourcesLoader.loadedList.push(alias);
      assetFailureCooldown.delete(alias);
      return result;
    }).catch(error => {
      assetFailureCooldown.set(alias, Date.now() + ASSET_FAILURE_COOLDOWN_MS);
      throw error;
    }).finally(() => {
      assetLoadPromises.delete(alias);
    });
    assetLoadPromises.set(alias, task);
  }
  if (trackInStoryLoad) {
    resourcesLoader.loadTaskList.push(task);
    // 立即挂接拒绝处理，避免等待稍后的 load()/allSettled() 时产生 unhandledrejection；原 Promise 仍保留 rejected 状态供统一错误面板读取。
    void task.catch(() => {});
  }
  return task;
}

/** 个人剧情页面复用播放器自身的 Spine 资源 URL 与 Assets 加载流程，但不污染之后的剧情资源任务队列。 */
export async function loadCharacterSpineForPreview(spineResourceName: string): Promise<Spine> {
  const spineUrl = utils.getResourcesUrl("characterSpine", spineResourceName);
  if (!utils.isValidResourceUrl(spineUrl)) throw new Error("INVALID_CHARACTER_SPINE_RESOURCE");
  await checkloadAssetAlias(spineUrl, spineUrl, false);
  return Spine.from({ skeleton: spineUrl, atlas: spineUrl.replace(/\.skel$/i, ".atlas") }) as unknown as Spine;
}

/**
 * 继续播放
 */
export function continuePlay() {
  eventBus.emit("continue");
}

/**
 * 回收播放器资源, 让播放器回到初始状态
 */
export function dispose() {
  storyHandler.playGeneration++;
  storyHandler.advanceRequested = false;
  storyHandler.unitPlaying = false;
  storyHandler.stopAuto();
  if (textDoneTimer !== undefined) {
    clearTimeout(textDoneTimer);
    textDoneTimer = undefined;
  }
  if (autoModeStartTimer !== undefined) {
    clearTimeout(autoModeStartTimer);
    autoModeStartTimer = undefined;
  }
  if (autoRetryTimer !== undefined) {
    clearTimeout(autoRetryTimer);
    autoRetryTimer = undefined;
  }
  stopAutoModeWatch?.();
  stopAutoModeWatch = undefined;
  if (voiceLanguageChangeHandler) {
    window.removeEventListener("ba-story-voice-language-change", voiceLanguageChangeHandler);
    voiceLanguageChangeHandler = undefined;
  }
  if (storyLanguageChangeHandler) {
    window.removeEventListener("ba-story-player-language-change", storyLanguageChangeHandler);
    storyLanguageChangeHandler = undefined;
  }
  eventBus.emit("removeEffect");
  eventBus.emit("dispose");
  initPrivateState().app?.destroy();
  initPrivateState().app = null;
  eventBus.all.clear();
  usePlayerStore().logText.value = [];
  pixiUtils.clearTextureCache();
  storyHandler.isEnd = true;
  usePlayerStore().dispose();
  disposeUiState();
}

/**
 * 事件发送控制对象
 */
export const eventEmitter = {
  /** 当前是否处于l2d播放中, 并不特指l2d某个动画 */
  l2dPlaying: false,
  characterDone: true,
  effectDone: true,
  titleDone: true,
  textDone: true,
  stDone: true,
  // 当前的历史消息 log 是否显示
  isStoryLogShow: false,
  toBeContinueDone: true,
  nextEpisodeDone: true,
  endingDone: true,
  /** 当前l2d动画是否播放完成 */
  l2dAnimationDone: true,
  VoiceJpDone: true,
  videoDone: true,

  get unitDone(): boolean {
    let result = true;
    for (const key of Object.keys(eventEmitter) as Array<
      keyof typeof eventEmitter
    >) {
      if (key.endsWith("Done") && key !== "unitDone") {
        result = result && (eventEmitter[key] as boolean);
      }
    }
    return result;
  },

  /**
   * 注册事件
   */
  init() {
    storyHandler.advanceRequested = false;
    storyHandler.stopAuto();
    //初始化值
    for (const key of Object.keys(eventEmitter) as Array<
      keyof typeof eventEmitter
    >) {
      if (key.endsWith("Done") && key !== "unitDone") {
        Reflect.set(eventEmitter, key, true);
      }
    }
    this.l2dPlaying = false;
    eventBus.on("next", () => {
      if (textDoneTimer !== undefined) {
        clearTimeout(textDoneTimer);
        textDoneTimer = undefined;
        this.textDone = true;
      }
      storyHandler.next();
      if (!this.unitDone) {
        this.textDone = true;
        this.VoiceJpDone = true;
      }
    });
    eventBus.on("select", e => {
      // 选择完直接下一步, 避免卡在 l2dplaying 前
      if (storyHandler.isSkip) {
        storyHandler.select(e);
        this.emitEvents();
        return;
      }
      if (this.unitDone) {
        storyHandler.select(e);
        storyHandler.storyPlay();
      }
    });
    eventBus.on("isStoryLogShow", e => (eventEmitter.isStoryLogShow = e));
    eventBus.on("advance", () => {
      if (textDoneTimer !== undefined) {
        clearTimeout(textDoneTimer);
        textDoneTimer = undefined;
        this.textDone = true;
      }
      storyHandler.advance();
    });
    eventBus.on("popupVideoDone", () => (eventEmitter.videoDone = true));
    eventBus.on("effectDone", () => (eventEmitter.effectDone = true));
    eventBus.on("characterDone", () => (eventEmitter.characterDone = true));
    eventBus.on("titleDone", () => (this.titleDone = true));
    eventBus.on("endingDone", () => {
      this.endingDone = true;
      storyHandler.end();
    });
    eventBus.on("stDone", () => (this.stDone = true));
    eventBus.on("l2dAnimationDone", e => {
      if (e.done) {
        eventEmitter.l2dAnimationDone = e.done;
      }
    });
    eventBus.on("textDone", () => {
      if (textDoneTimer !== undefined) {
        clearTimeout(textDoneTimer);
        textDoneTimer = undefined;
      }
      if (storyHandler.auto) {
        textDoneTimer = setTimeout(() => {
          textDoneTimer = undefined;
          eventEmitter.textDone = true;
        }, Math.max(100, Number(useUiState().playing.value.autoWaitTime) || 1500));
      } else {
        eventEmitter.textDone = true;
      }
    });
    const { autoMode } = useUiState();
    stopAutoModeWatch?.();
    stopAutoModeWatch = watch(
      () => autoMode.value,
      (cur: boolean) => {
        if (autoModeStartTimer !== undefined) {
          clearTimeout(autoModeStartTimer);
          autoModeStartTimer = undefined;
        }
        if (cur) {
          autoModeStartTimer = setTimeout(() => {
            autoModeStartTimer = undefined;
            if (autoMode.value && !storyHandler.isEnd) {
              storyHandler.startAuto();
            }
          }, 1500);
        } else {
          storyHandler.stopAuto();
        }
      }
    );
    eventBus.on("uiVisibilityChange", hidden => {
      if (!hidden) return;
      autoMode.value = false;
      storyHandler.stopAuto();
      if (autoModeStartTimer !== undefined) {
        clearTimeout(autoModeStartTimer);
        autoModeStartTimer = undefined;
      }
      if (textDoneTimer !== undefined) {
        clearTimeout(textDoneTimer);
        textDoneTimer = undefined;
        eventEmitter.textDone = true;
      }
    });
    eventBus.on("skip", () => storyHandler.end());
    eventBus.on("playVoiceJPDone", async () => {
      if (storyHandler.auto) {
        await wait(1200);
      }
      this.VoiceJpDone = true;
    });
    eventBus.on("nextEpisodeDone", () => (this.nextEpisodeDone = true));
    eventBus.on("toBeContinueDone", () => (this.toBeContinueDone = true));

    storyHandler.currentStoryIndex = 0;
    if (import.meta.env.DEV) {
      storyHandler.currentStoryIndex = Number(
        safeStorage.getItem("storyIndex") || 0
      );
    }
    storyHandler.unitPlaying = false;
    storyHandler.isEnd = false;
    storyHandler.storyPlay().then();
  },

  /**
   * 根据当前剧情发送事件
   */
  async emitEvents() {
    // 每次剧情重启都会递增 generation；旧节点的异步流程必须立即失效。
    const generation = storyHandler.playGeneration;
    const isStale = () => generation !== storyHandler.playGeneration;
    // TODO: 上线注释, 也可以不注释
    console.log(
      "剧情进度: " + storyHandler.currentStoryIndex,
      storyHandler.currentStoryUnit
    );
    await this.transitionIn();
    if (isStale()) return;
    this.hide();
    await this.showBg();
    if (isStale()) return;
    this.showPopup();
    this.playEffect();
    this.playL2d();
    this.playAudio();
    this.clearSt();
    await this.transitionOut();
    if (isStale()) return;
    this.showCharacter();
    this.show();

    this.actionByUnitType();

    await waitForStoryUnitPlayComplete(storyHandler.currentStoryIndex, generation);
  },

  actionByUnitType(currentStoryUnit?: StoryUnit) {
    currentStoryUnit = currentStoryUnit ?? storyHandler.currentStoryUnit;
    switch (currentStoryUnit.type) {
      case "ending":
        this.endingDone = false;
        eventBus.emit("showEnding", currentStoryUnit.textAbout.showText.text[0]?.content || "");
        break;
      case "title":
        this.titleDone = false;
        if (currentStoryUnit.textAbout.titleInfo) {
          eventBus.emit("showTitle", currentStoryUnit.textAbout.titleInfo);
        } else {
          throw new Error("没有标题信息提供");
        }
        break;
      case "place":
        if (currentStoryUnit.textAbout.titleInfo) {
          eventBus.emit(
            "showPlace",
            currentStoryUnit.textAbout.titleInfo.subtitle || ""
          );
          // 如有有译者信息 顺便发送
          if (currentStoryUnit.textAbout.titleInfo.translator) {
            eventBus.emit(
              "showPlaceTranslator",
              currentStoryUnit.textAbout.titleInfo.translator
            );
          }
        }
        break;
      case "text":
        this.textDone = false;
        eventBus.emit("showText", {
          ...currentStoryUnit.textAbout.showText,
          index: storyHandler.currentStoryIndex,
        });
        eventBus.emit("showmenu");
        if (usePlayerStore().translator) {
          eventBus.emit("showPlaceTranslator", usePlayerStore().translator);
          usePlayerStore().setTranslator("");
        }
        break;
      case "option":
        if (currentStoryUnit.textAbout.options) {
          eventBus.emit(
            "option",
            currentStoryUnit.textAbout.options.map(i => {
              return { ...i, index: storyHandler.currentStoryIndex };
            })
          );
        }
        break;
      case "st":
        this.stDone = false;
        if (currentStoryUnit.textAbout.st) {
          if (currentStoryUnit.textAbout.st.stArgs) {
            const middle = !!currentStoryUnit.textAbout.st.middle;
            eventBus.emit("st", {
              text: currentStoryUnit.textAbout.showText.text,
              stArgs: currentStoryUnit.textAbout.st.stArgs,
              middle,
            });
          }
        }
        break;
      case "effectOnly":
        break;
      case "continue":
        this.toBeContinueDone = false;
        eventBus.emit("toBeContinue");
        break;
      case "nextEpisode":
        this.nextEpisodeDone = false;
        if (currentStoryUnit.textAbout.titleInfo) {
          eventBus.emit("nextEpisode", currentStoryUnit.textAbout.titleInfo);
        } else {
          throw new Error("没有标题信息提供");
        }
        break;
      default:
        console.log(`本体中尚未处理${currentStoryUnit.type}类型故事节点`);
    }
  },

  clearSt() {
    if (storyHandler.currentStoryUnit.textAbout.st) {
      if (storyHandler.currentStoryUnit.textAbout.st.clearSt) {
        eventBus.emit("clearSt");
      }
    }
  },

  /**
   * 显示背景
   */
  async showBg(currentStoryUnit?: StoryUnit) {
    currentStoryUnit = currentStoryUnit || storyHandler.currentStoryUnit;
    if (currentStoryUnit.bgSpine) {
      eventBus.emit("showSceneBgSpine", {
        url: currentStoryUnit.bgSpine.spineUrl,
        animationName: currentStoryUnit.bgSpine.animationName,
        scale: currentStoryUnit.bgSpine.scale,
        localPosX: currentStoryUnit.bgSpine.localPosX,
        localPosY: currentStoryUnit.bgSpine.localPosY,
      });
      if (this.l2dPlaying) {
        eventBus.emit("endL2D");
        this.l2dPlaying = false;
      }
    } else if (currentStoryUnit.bg) {
      const bgOverLap = currentStoryUnit.bg.overlap;
      eventBus.emit("showBg", {
        url: currentStoryUnit.bg.url,
        overlap: bgOverLap,
      });
      if (this.l2dPlaying) {
        this.l2dPlaying = false;
      }
      if (bgOverLap) {
        await new Promise<void>(resolve => {
          const fn = () => {
            eventBus.off("bgOverLapDone", fn);
            resolve();
          };
          eventBus.on("bgOverLapDone", fn);
        });
      }
    } else if (currentStoryUnit.l2d) {
      eventBus.emit("clearSceneBgSpine");
    }
  },

  /**
   * 显示角色
   */
  showCharacter(currentStoryUnit?: StoryUnit) {
    currentStoryUnit = currentStoryUnit || storyHandler.currentStoryUnit;
    if (currentStoryUnit.characters.length !== 0) {
      this.characterDone = false;
      eventBus.emit("showCharacter", {
        characters: storyHandler.currentStoryUnit.characters,
      });
    } else {
      setTimeout(() => {
        eventBus.emit("characterDone");
      });
    }
  },

  /**
   * 播放声音
   */
  playAudio(currentStoryUnit?: StoryUnit) {
    currentStoryUnit = currentStoryUnit || storyHandler.currentStoryUnit;
    if (
      currentStoryUnit.audio &&
      !Object.values(currentStoryUnit.audio).every(el =>
        [undefined, null].includes(el)
      )
    ) {
      eventBus.emit("playAudio", currentStoryUnit.audio);
      if (currentStoryUnit.audio.voiceJPUrl) {
        this.VoiceJpDone = false;
      }
    }
  },

  playL2d() {
    if (storyHandler.currentStoryUnit.l2d) {
      if (storyHandler.currentStoryUnit.l2d.animationName === "Idle_01") {
        eventBus.emit("playL2D");
        this.l2dPlaying = true;
      } else {
        eventBus.emit(
          "changeAnimation",
          storyHandler.currentStoryUnit.l2d.animationName
        );
      }
    }
  },

  /**
   * 控制隐藏事件的发送
   */
  hide() {
    if (storyHandler.currentStoryUnit.hide) {
      //当下一节点仍是text时只隐藏character
      if (storyHandler.currentStoryUnit.hide === "all") {
        eventBus.emit("hideCharacter");
      } else {
        eventBus.emit("hidemenu");
      }
    }
    //在有变换时隐藏所有对象
    if (
      storyHandler.currentStoryUnit.bg?.overlap ||
      storyHandler.currentStoryUnit.transition ||
      storyHandler.currentStoryUnit.type === "continue"
    ) {
      eventBus.emit("hide");
    }
  },

  show() {
    if (storyHandler.currentStoryUnit.show) {
      if (storyHandler.currentStoryUnit.show === "menu") {
        eventBus.emit("showmenu");
      }
    }
  },

  /**
   * 播放特效
   */
  playEffect() {
    if (
      storyHandler.currentStoryUnit.effect.BGEffect ||
      storyHandler.currentStoryUnit.effect.otherEffect.length !== 0
    ) {
      this.effectDone = false;
      eventBus.emit("playEffect", storyHandler.currentStoryUnit.effect);
    } else {
      eventBus.emit("removeEffect");
    }
  },

  async transitionIn() {
    if (storyHandler.currentStoryUnit.transition) {
      await new Promise<void>(resolve => {
        function complete() {
          eventBus.off("transitionInDone", complete);
          resolve();
        }
        eventBus.on("transitionInDone", complete);
        eventBus.emit(
          "transitionIn",
          storyHandler.currentStoryUnit.transition!
        );
      });
    }
  },

  async transitionOut() {
    if (storyHandler.currentStoryUnit.transition) {
      if (storyHandler.currentStoryUnit.transition) {
        await new Promise<void>(resolve => {
          const resolveFun = () => {
            eventBus.off("transitionOutDone", resolveFun);
            resolve();
          };
          eventBus.on("transitionOutDone", resolveFun);
          eventBus.emit(
            "transitionOut",
            storyHandler.currentStoryUnit.transition!
          );
        });
      }
    }
  },

  showPopup() {
    const video = storyHandler.currentStoryUnit.video;
    if (storyHandler.currentStoryUnit.PopupFileName) {
      eventBus.emit("popupImage", storyHandler.currentStoryUnit.PopupFileName);
    } else if (video) {
      this.videoDone = false;
      eventBus.emit("popupVideo", {
        videoUrl: video.videoPath,
        soundUrl: video.soundPath || undefined,
        soundVolume: video.soundVolume ?? 1,
      });
    } else {
      eventBus.emit("hidePopup");
    }
  },
};

const videoExcelTable = new Map<number, VideoExcelTableItem>();

function hasVideoInstruction(story: PlayerConfigs["story"]): boolean {
  return story.content.some(unit =>
    /^\s*#(?:video|videons2);\d+\s*$/im.test(String(unit?.ScriptKr ?? ""))
  );
}

async function loadVideoExcelIfNeeded(story: PlayerConfigs["story"]): Promise<void> {
  videoExcelTable.clear();
  if (!hasVideoInstruction(story)) return;
  try {
    const rows = await excelApi.getVideoExcel() as VideoExcelTableItem[];
    for (const row of rows || []) {
      if (Number.isFinite(Number(row.Id))) videoExcelTable.set(Number(row.Id), row);
    }
  } catch (error) {
    console.error("Failed to load resource map: VideoExcel", error);
    videoExcelTable.clear();
    throw error;
  }
}

function normalizeVideoNation(value: string): string {
  const nation = String(value || "").trim().toUpperCase();
  const aliases: Record<string, string> = {
    ZH: "CN", "ZH-CN": "CN", CHS: "CN",
    JA: "JP", KO: "KR",
    "ZH-TW": "TW", CHT: "TW",
  };
  return aliases[nation] || nation;
}

/** Nation 的顺序与 VideoPath / SoundPath / SoundVolume 的数组下标一一对应。 */
function nationIndex(nations: string[] | undefined, wanted: string): number {
  if (!nations?.length) return 0;
  const normalizedNations = nations.map(normalizeVideoNation);
  if (normalizedNations.includes("ALL")) return 0;
  const exact = normalizedNations.indexOf(normalizeVideoNation(wanted));
  if (exact >= 0) return exact;
  const jp = normalizedNations.indexOf("JP");
  return jp >= 0 ? jp : 0;
}

function resolveVideoExcelUnits(units: StoryUnit[]): void {
  // 剧情文本语言决定视频版本；配音语言独立决定视频内嵌音轨。
  const videoNation = normalizeVideoNation(String(playerStore.language || "Jp"));
  const soundNation = normalizeVideoNation(String(privateState.voiceLanguage || "jp"));
  for (const unit of units) {
    if (unit.videoId === undefined) continue;
    const row = videoExcelTable.get(unit.videoId);
    if (!row) {
      console.warn(`VideoExcel.json 中不存在视频 ID: ${unit.videoId}`);
      continue;
    }
    const videoIndex = nationIndex(row.Nation, videoNation);
    const soundIndex = nationIndex(row.Nation, soundNation);
    // 某些表格的 SoundVolume 只有一个值；目标下标不存在时安全回退到第 0 项。
    const videoPath = row.VideoPath?.[videoIndex] || row.VideoPath?.[0];
    const soundPath = row.SoundPath?.[soundIndex] || row.SoundPath?.[0];
    unit.video = {
      videoPath: videoPath ? utils.getResourcesUrl("video", videoPath) : "",
      soundPath: soundPath ? utils.getResourcesUrl("videoSound", soundPath) : "",
      soundVolume: row.SoundVolume?.[soundIndex] ?? row.SoundVolume?.[0] ?? 1,
    };
    if (!unit.video.videoPath) {
      unit.video = undefined;
      console.warn(`VideoExcel.json 视频 ID ${unit.videoId} 缺少 VideoPath`);
    }
  }
}

/**
 * 调用各层的初始化函数
 */
export async function init(
  elementID: string,
  props: PlayerConfigs,
  endCallback: () => void,
  errorCallback: () => void
) {
  //缓解图片缩放失真
  BaseTexture.defaultOptions.mipmap = 2;
  console.log(
    `%c ba-bug-player %c ${version} %c`,
    "background:#35495e ; padding: 1px; border-radius: 3px 0 0 3px;  color: #fff",
    "background:#41b883 ; padding: 1px; border-radius: 0 3px 3px 0;  color: #fff",
    "background:transparent"
  );

  if (
    !props.story ||
    !props.story.content ||
    props.story.content.length === 0
  ) {
    eventBus.emit("startLoading", {
      url: `${props.dataUrl}/loading/404.webp`,
      restrict: true,
    });
    eventBus.emit("oneResourceLoaded", {
      type: "fail",
      resourceName: `剧情对象中的 "content" 不能为 ${props.story.content}`,
    });
    errorCallback();
    return;
  }

  const { useMp3, usePC } = props;
  // useMp3=true 时强制 MP3；默认重新按当前浏览器能力选择 OGG / MP3。
  utils.setOggAudioType(useMp3 ? "mp3" : "auto");
  utils.setPCMode(Boolean(usePC));
  storyHandler.endCallback = endCallback;
  storyHandler.errorCallback = errorCallback;
  /* 用于 dispose 后的重新加载 */
  playerStore = usePlayerStore();
  privateState = initPrivateState();
  /*  */
  utils.setDataUrl(props.dataUrl);
  privateState.dataUrl = props.dataUrl;
  privateState.language = props.language;
  privateState.voiceLanguage = (["cn", "jp", "kr"].includes(props.voiceLanguage || "jp") ? props.voiceLanguage : "jp") as "cn" | "jp" | "kr";
  privateState.userName = props.userName;
  privateState.storySummary = props.storySummary;
  //加入判断防止vite热更新重新创建app导致加载资源错误
  if (!privateState.app) {
    privateState.app = new Application({
      height: props.height,
      width: props.width,
    });
  }
  // TODO debug用 线上环境删掉 而且会导致HMR出问题 慎用
  // https://chrome.google.com/webstore/detail/pixijs-devtools/aamddddknhcagpehecnhphigffljadon/related?hl=en
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  globalThis.__PIXI_APP__ = privateState.app;
  const app = playerStore.app;
  document
    .querySelector(`#${elementID}`)
    ?.appendChild(app.view as HTMLCanvasElement);
  // 记录加载开始时间，用于优化加载过快黑屏一闪而过的体验
  const startLoadTime = Date.now();
  eventBus.emit("startLoading", { url: utils.getResourcesUrl("loadingImage", "") });
  //加载初始化资源以便翻译层进行翻译
  await resourcesLoader.init();
  privateState.allStoryUnit = translate(props.story);
  await loadVideoExcelIfNeeded(props.story);
  resolveVideoExcelUnits(privateState.allStoryUnit);
  if (storyLanguageChangeHandler) {
    window.removeEventListener("ba-story-player-language-change", storyLanguageChangeHandler);
  }
  storyLanguageChangeHandler = () => resolveVideoExcelUnits(privateState.allStoryUnit);
  window.addEventListener("ba-story-player-language-change", storyLanguageChangeHandler);
  privateState.stackStoryUnit = buildStoryIndexStackRecord(
    privateState.allStoryUnit
  );
  if (voiceLanguageChangeHandler) {
    window.removeEventListener("ba-story-voice-language-change", voiceLanguageChangeHandler);
  }
  voiceLanguageChangeHandler = (event: Event) => {
    const value = (event as CustomEvent<string>).detail;
    if (!( ["cn", "jp", "kr"] as string[]).includes(value)) return;
    privateState.voiceLanguage = value as "cn" | "jp" | "kr";
    // 语音设置变化时同步重新选择视频音轨和对应音量。
    resolveVideoExcelUnits(privateState.allStoryUnit);
    const rawUnits = props.story.content.filter(Boolean);
    privateState.allStoryUnit.forEach((unit: StoryUnit, index: number) => {
      if (!unit.audio) unit.audio = {};
      unit.audio.voiceJPUrl = getVoiceUrl(rawUnits[index], privateState.voiceLanguage);
    });
    const currentUnit = storyHandler.currentStoryUnit;
    if (!storyHandler.isEnd && !eventEmitter.VoiceJpDone && currentUnit.audio?.voiceJPUrl) {
      eventBus.emit("playAudio", { voiceJPUrl: currentUnit.audio.voiceJPUrl });
    }
  };
  window.addEventListener("ba-story-voice-language-change", voiceLanguageChangeHandler);
  bgInit();
  characterInit();
  soundInit();
  effectInit();
  L2DInit();
  //加载剩余资源
  resourcesLoader.addLoadResources();
  resourcesLoader.load(async () => {
    // 加载时间少于1秒, 延迟一下再开始
    const loadedTime = Date.now() - startLoadTime;
    new Promise<void>(resolve => {
      if (loadedTime < 1000) {
        setTimeout(() => {
          resolve();
        }, 1000 - loadedTime);
      } else {
        resolve();
      }
    }).then(() => {
      eventBus.emit("loaded");
      eventBus.emit("hidemenu");
      //开始发送事件
      eventEmitter.init();
    });
  });
}

/**
 * 资源加载处理对象
 */
export const resourcesLoader = {
  loadTaskList: [] as Promise<unknown>[],
  loadedList: [] as string[],
  /**
   * 初始化, 预先加载表资源供翻译层使用
   */
  async init() {
    await this.loadExcels();
  },
  /**
   * 添加所有资源, 有些pixi loader不能处理的资源则会调用资源处理函数, 故会返回promise
   */
  addLoadResources() {
    // this.loader.add('https://res.bluearchive.help/image/ba-all-data/UIs/03_Scenario/01_Background/BG_CS_PR_16.jpg',
    //   'https://res.bluearchive.help/image/ba-all-data/UIs/03_Scenario/01_Background/BG_CS_PR_16.jpg'
    // )
    this.addEmotionResources();
    this.addFXResources();
    this.addOtherSounds();
    this.addBGEffectImgs();
    const audioUrls: string[] = [];
    if (playerStore.curL2dConfig) {
      for (const que of playerStore.curL2dConfig.playQue) {
        for (const sound of que.sounds || []) {
          const soundUrl = utils.getResourcesUrl("sound", sound.fileName);
          if (utils.isValidResourceUrl(soundUrl)) audioUrls.push(soundUrl);
        }
      }
    }
    for (const unit of playerStore.allStoryUnit) {
      //添加人物spine
      if (unit.characters.length !== 0) {
        for (const character of unit.characters) {
          const spineUrl = character.spineUrl;
          checkloadAssetAlias(String(character.CharacterName), spineUrl);
        }
      }
      if (unit.audio) {
        //添加bgm资源
        if (unit.audio.bgm?.url) {
          audioUrls.push(unit.audio.bgm.url);
        }
        if (unit.audio.soundUrl) {
          audioUrls.push(unit.audio.soundUrl);
        }
        if (unit.audio.voiceJPUrl) {
          audioUrls.push(unit.audio.voiceJPUrl);
        }
        this.checkAndAdd(unit.audio.bgm?.url);

        //添加sound
        this.checkAndAdd(unit.audio.soundUrl);
        this.checkAndAdd(unit.audio.voiceJPUrl);
      }
      //添加背景图片
      if (unit.bg?.url) this.checkAndAdd(unit.bg.url);
      //添加popupImage
      this.checkAndAdd(unit.PopupFileName);

      //添加l2d spine资源
      if (unit.l2d) {
        const l2dUrl = unit.l2d.spineUrl;
        checkloadAssetAlias(l2dUrl, l2dUrl);
        playerStore.setL2DSpineUrl(unit.l2d.spineUrl);
      }
      if (unit.bgSpine) {
        checkloadAssetAlias(unit.bgSpine.spineUrl, unit.bgSpine.spineUrl);
      }
    }
  },

  /**
   * 加载资源并在加载完成后执行callback
   * @param callback
   */
  load(callback: () => void) {
    let hasLoad = false;
    Promise.allSettled(this.loadTaskList).then(results => {
      if (hasLoad) return;
      hasLoad = true;
      const failures = results.filter((result): result is PromiseRejectedResult => result.status === "rejected").map(result => String((result.reason as Error)?.message || result.reason));
      this.loadTaskList.splice(0, this.loadTaskList.length);
      this.loadedList.splice(0, this.loadedList.length);
      if (failures.length) {
        reportResourceLoadFatal({ message: "剧情资源加载失败，已重试 3 次并停止播放。", failures });
        storyHandler.errorCallback?.();
        return;
      }
      callback();
    });
  },

  /**
   * 检查资源是否存在或已加载, 没有则添加
   * @param resources 检查是否存在的资源, url可为对象属性或本身
   * @param key 当resoureces为对象时指定的url属性
   */
  checkAndAdd(resources: object | string | undefined, key?: string) {
    let url = "";
    if (resources) {
      if (typeof resources === "string") {
        url = resources;
      } else {
        url = key ? Reflect.get(resources, key) : "";
      }
      checkloadAssetAlias(url, url);
    }
  },

  /**
   * 添加人物情绪相关资源(图片和声音)
   */
  async addEmotionResources() {
    // 添加情绪图片资源
    for (const emotionResources of playerStore.emotionResourcesTable.values()) {
      for (const emotionResource of emotionResources) {
        checkloadAssetAlias(
          emotionResource,
          utils.getResourcesUrl("emotionImg", emotionResource)
        );
      }
    }
    // 添加情绪声音资源
    for (const emotionName of playerStore.emotionResourcesTable.keys()) {
      const emotionSoundName = `SFX_Emoticon_Motion_${emotionName}`;
      // eslint-disable-next-line max-len
      checkloadAssetAlias(
        emotionSoundName,
        utils.getResourcesUrl("emotionSound", emotionSoundName)
      );
    }
  },

  /**
   * 添加FX相关资源
   */
  async addFXResources() {
    for (const fxImages of playerStore.fxImageTable.values()) {
      for (const url of fxImages) {
        checkloadAssetAlias(url, utils.getResourcesUrl("bgEffectImgs", url));
      }
    }
  },

  /**
   * 添加l2d语音
   */
  async loadCharacterVoice(audioEvents: EventData[]): Promise<void> {
    const audios = audioEvents
      .filter(it => it.name.includes("MemorialLobby") && !unexistL2dSoundEvent.includes(it.name))
      .map(it => utils.getResourcesUrl("CharacterVoice", it.name, privateState.voiceLanguage))
      .filter(audio => utils.isValidResourceUrl(audio));
    await Promise.all(audios.map(async audio => {
      try {
        await checkloadAssetAlias(audio, audio, false);
      } catch (error) {
        // CN/KR 服的记忆大厅语音可能尚未上线；静默跳过该条语音，不影响 Spine 与剧情继续加载。
        if (!utils.isOptionalL2dVoiceUrl(audio)) throw error;
      }
    }));
  },

  /**
   * 添加其他特效音
   */
  addOtherSounds() {
    const otherSoundUrls = getOtherSoundUrls();
    for (const url of otherSoundUrls) checkloadAssetAlias(url, url);
  },

  /**
   * 添加bgEffect相关图像资源
   */
  addBGEffectImgs() {
    for (const imgs of playerStore.bgEffectImgMap.values()) {
      for (const img of imgs) {
        checkloadAssetAlias(img, utils.getResourcesUrl("bgEffectImgs", img));
      }
    }
  },

  /**
   * 加载原始数据资源
   */
  async loadExcels() {
    const excelLoaders = [
      {
        name: "ScenarioBGNameExcel",
        loader: excelApi.getBGNameExcel,
        setter: (data: any) => {
          for (const i of data) {
            privateState.BGNameExcelTable.set(i["Name"], i);
          }
        },
      },
      {
        name: "ScenarioCharacterNameExcel",
        loader: excelApi.getCharacterNameExcel,
        setter: (data: any) => {
          for (const i of data) {
            privateState.CharacterNameExcelTable.set(i["CharacterName"], i);
          }
        },
      },
      {
        name: "BGMExcel",
        loader: excelApi.getBGMExcel,
        setter: (data: any) => {
          for (const i of data) {
            privateState.BGMExcelTable.set(i["Id"], i);
          }
        },
      },
      {
        name: "ScenarioTransitionExcel",
        loader: excelApi.getTransitionExcel,
        setter: (data: any) => {
          for (const i of data) {
            privateState.TransitionExcelTable.set(i["Name"], i);
          }
        },
      },
      {
        name: "ScenarioBGEffectExcel",
        loader: excelApi.getBGEffectExcel,
        setter: (data: any) => {
          for (const i of data) {
            privateState.BGEffectExcelTable.set(i["Name"], i);
          }
        },
      },
      {
        name: "ScenarioCharacterEmotionExcel",
        loader: excelApi.getEmotionExcel,
        setter: (data: any) => {
          for (const i of data) {
            privateState.EmotionExcelTable.set(i["Name"], i["EmoticonName"]);
          }
        },
      },
    ];

    function notifyExcelResult(name: string, success: boolean, error?: any) {
      eventBus.emit("oneResourceLoaded", {
        type: success ? "success" : "fail",
        resourceName: name,
      });

      if (!success) {
        console.error(`Failed to load resource map: ${name}`, error);
      }
    }

    const excelPromiseArray = excelLoaders.map(({ name, loader, setter }) =>
      loader()
        .then(data => {
          setter(data);
          notifyExcelResult(name, true);
        })
        .catch(error => {
          notifyExcelResult(name, false, error);
          throw error;
        })
    );

    const results = await Promise.allSettled(excelPromiseArray);
    const reasons = results
      .filter(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected"
      )
      .map(result => result.reason);

    if (reasons.length > 0) {
      throw new Error(reasons.toString());
    }
  },
};

/**
 * 暂停播放
 */
export function stop() {
  eventBus.emit("stop");
}

function waitForStoryUnitPlayComplete(currentIndex: number, generation = storyHandler.playGeneration) {
  const { tabActivated } = useUiState();
  const maxWaitTime = 50000;

  return new Promise<void>(resolve => {
    let remainingTime = maxWaitTime;
    let startedAt = 0;
    let interval: ReturnType<typeof setInterval> | undefined;
    let settled = false;
    let stopWatching = () => {};

    const finish = () => {
      if (settled) return;
      settled = true;
      if (interval !== undefined) {
        clearInterval(interval);
        interval = undefined;
      }
      stopWatching();
      resolve();
    };

    const isComplete = () =>
      generation !== storyHandler.playGeneration ||
      storyHandler.isEnd ||
      eventEmitter.unitDone ||
      storyHandler.currentStoryIndex !== currentIndex;

    const check = () => {
      if (settled) return;
      if (isComplete()) {
        finish();
        return;
      }
      if (Date.now() - startedAt < remainingTime) return;

      const waitingKeys = Object.keys(eventEmitter)
        .filter(key => key.endsWith("Done") && key !== "unitDone")
        .filter(key => !eventEmitter[key as keyof typeof eventEmitter]);

      console.warn(
        `故事节点 index: ${storyHandler.currentStoryIndex} 长时间未完成，已自动释放等待状态`,
        storyHandler.currentStoryUnit,
        waitingKeys
      );

      waitingKeys.forEach(key => {
        Reflect.set(eventEmitter, key, true);
      });
      finish();
    };

    const pause = () => {
      if (interval === undefined) return;
      clearInterval(interval);
      interval = undefined;
      remainingTime = Math.max(0, remainingTime - (Date.now() - startedAt));
    };

    const resume = () => {
      if (settled || interval !== undefined) return;
      if (isComplete()) {
        finish();
        return;
      }
      startedAt = Date.now();
      interval = setInterval(check, 100);
      check();
    };

    stopWatching = watch(
      () => tabActivated.value,
      (hidden: boolean) => {
        if (hidden) {
          pause();
        } else {
          resume();
        }
      }
    );

    if (!tabActivated.value) {
      resume();
    }
  });
}

/**
 * 处理故事进度对象
 */
export const storyHandler = {
  currentStoryIndex: 0,
  endCallback: () => {},
  errorCallback: () => {},
  unitPlaying: false,
  auto: false,
  autoGeneration: 0,
  playGeneration: 0,
  advanceRequested: false,
  isEnd: false,
  isSkip: false,

  get currentStoryUnit(): StoryUnit {
    if (
      playerStore &&
      playerStore.allStoryUnit.length > this.currentStoryIndex
    ) {
      return playerStore.allStoryUnit[this.currentStoryIndex];
    }

    //默认值
    return {
      type: "text",
      GroupId: 0,
      SelectionGroup: 0,
      PopupFileName: "",
      audio: {},
      effect: { otherEffect: [] },
      characters: [],
      textAbout: {
        showText: {
          text: [],
        },
      },
    };
  },

  get nextStoryUnit(): StoryUnit {
    if (
      playerStore &&
      playerStore.allStoryUnit.length > this.currentStoryIndex + 1
    ) {
      return playerStore.allStoryUnit[this.currentStoryIndex + 1];
    }

    //默认值
    return {
      type: "text",
      GroupId: 0,
      SelectionGroup: 0,
      PopupFileName: "",
      audio: {},
      effect: { otherEffect: [] },
      characters: [],
      textAbout: {
        showText: {
          text: [],
        },
      },
    };
  },

  /**
   * 通过下标递增更新当前故事节点
   */
  storyIndexIncrement() {
    if (this.checkEnd()) {
      return;
    }
    const currentSelectionGroup = this.currentStoryUnit.SelectionGroup;
    this.currentStoryIndex++;
    while (
      !this.checkEnd() &&
      ![0, currentSelectionGroup].includes(this.currentStoryUnit.SelectionGroup)
    ) {
      this.currentStoryIndex++;
    }

    return true;
  },

  advance() {
    const currentStoryUnit = this.currentStoryUnit;
    if (
      currentStoryUnit?.textAbout?.options ||
      (currentStoryUnit?.textAbout?.titleInfo &&
        currentStoryUnit.type !== "place") ||
      eventEmitter.l2dPlaying ||
      currentStoryUnit.l2d
    ) {
      return;
    }

    const autoModeEnabled = useUiState().autoMode.value;
    if (!autoModeEnabled) {
      this.stopAuto();
    }

    if (this.advanceRequested) return;

    this.advanceRequested = !autoModeEnabled;
    eventBus.emit("skipVoice");
    eventEmitter.VoiceJpDone = true;
    eventBus.emit("skipCharacterAnimations");

    if (!this.unitPlaying && eventEmitter.unitDone) {
      this.advanceRequested = false;
      if (autoModeEnabled) {
        this.startAuto();
      } else {
        this.next();
      }
    }
  },

  next() {
    resetCharacterAnimationSkip();
    if (this.isSkip && !eventEmitter.l2dPlaying) {
      storyHandler.storyIndexIncrement();
      // 快进用 storyPlay 需要考虑 unitPlaying, 同时会有一个while循环在里边导致控制不符合预期
      eventEmitter.emitEvents().then(() => {
        // 注意这个函数是 异步的, 需要等待执行完再继续 l2d, 此时后续的skip会被拦住
        if (this.currentStoryUnit.l2d) {
          this.next();
        }
      });
      return;
    }
    if (eventEmitter.unitDone && !this.unitPlaying && !this.auto) {
      storyHandler.storyIndexIncrement();
      storyHandler.storyPlay();
    }
  },

  /**
   * 根据选项控制故事节点
   * @param option
   * @returns
   */
  select(option: number) {
    if (option === 0) {
      this.storyIndexIncrement();
      return;
    }
    const index = playerStore.allStoryUnit.findIndex(
      value => value.SelectionGroup === option
    );
    if (index === -1) {
      return false;
    }
    this.currentStoryIndex = index;
    return true;
  },
  /**
   * 播放故事直到对话框或选项出现, auto模式下只在选项时停下
   */
  async storyPlay() {
    if (!this.unitPlaying) {
      const generation = this.playGeneration;
      this.unitPlaying = true;
      const playCondition = () => {
        if (this.auto) {
          return ["option"];
        }
        return ["text", "option"];
      };
      try {
        while (
          !playCondition().includes(this.currentStoryUnit.type) &&
          !this.isEnd &&
          generation === this.playGeneration
        ) {
          await eventEmitter.emitEvents();
          if (generation !== this.playGeneration) {
            return;
          }
          this.storyIndexIncrement();
        }
        if (!this.isEnd && generation === this.playGeneration) {
          await eventEmitter.emitEvents();
        }
        if (generation === this.playGeneration) {
          this.unitPlaying = false;
          if (this.advanceRequested && eventEmitter.unitDone) {
            this.advanceRequested = false;
            this.next();
          }
        }
      } catch (error) {
        if (generation === this.playGeneration) {
          this.unitPlaying = false;
          this.errorCallback();
        }
      }
    }
  },

  /**
   * 检查故事是否已经结束, 结束则调用结束函数结束播放
   */
  checkEnd() {
    if (playerStore.allStoryUnit.length <= this.currentStoryIndex) {
      this.end();
      return true;
    }

    return false;
  },

  /**
   * 结束播放
   */
  end() {
    console.log("播放结束");
    resetCharacterAnimationSkip();
    this.advanceRequested = false;
    this.stopAuto();
    useUiState().autoMode.value = false;
    this.isEnd = true;
    this.endCallback();
  },

  /**
   * 开启auto模式
   */
  startAuto() {
    const generation = ++this.autoGeneration;
    this.auto = true;
    if (!this.unitPlaying) {
      if (this.currentStoryUnit.type !== "option") {
        this.storyIndexIncrement();
        this.storyPlay();
      }
    } else {
      if (autoRetryTimer !== undefined) {
        clearTimeout(autoRetryTimer);
      }
      autoRetryTimer = setTimeout(() => {
        autoRetryTimer = undefined;
        if (generation === this.autoGeneration && !this.unitPlaying && this.auto && !this.isEnd) {
          if (this.currentStoryUnit.type !== "option") {
            this.storyIndexIncrement();
            this.storyPlay();
          }
        }
      }, 2000);
    }
  },

  /**
   * 停止auto模式
   */
  stopAuto() {
    this.auto = false;
    this.autoGeneration++;
    if (autoRetryTimer !== undefined) {
      clearTimeout(autoRetryTimer);
      autoRetryTimer = undefined;
    }
  },
};

async function loadAssetAlias(alias: string, src: string) {
  return await loadAsset({
    src: src,
    alias: alias,
  });
}

type IAddOptions = { src: string; alias: string };

function getAssetName(source: string): string {
  try { return decodeURIComponent(new URL(source).pathname.split("/").pop() || source); }
  catch { return source.substring(source.lastIndexOf("/") + 1); }
}

function getRetryAssetUrl(source: string, attempt: number): string {
  if (attempt === 1) return source;
  const url = new URL(source, window.location.href);
  url.searchParams.set("__ba_retry", String(attempt - 1));
  return url.href;
}

function isValidLoadedPng(result: unknown): boolean {
  if (!result || typeof result !== "object") return false;
  const texture = result as { valid?: boolean; width?: number; height?: number; orig?: { width?: number; height?: number }; baseTexture?: { valid?: boolean; width?: number; height?: number } };
  const width = Number(texture.width ?? texture.orig?.width ?? texture.baseTexture?.width ?? 0);
  const height = Number(texture.height ?? texture.orig?.height ?? texture.baseTexture?.height ?? 0);
  return texture.valid !== false && texture.baseTexture?.valid !== false && Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
}

async function clearFailedPixiAssetCache(alias: string, requestUrl: string): Promise<void> {
  // Pixi Assets 会按 alias/URL 复用已加载资源；加载失败后清除两种键，确保下一次尝试真正发起请求。
  await Promise.allSettled([Assets.unload(alias), Assets.unload(requestUrl)]);
}

async function loadPixiAssetWithRetry(alias: string, source: string): Promise<unknown> {
  // 缺失的 CN/KR 记忆大厅语音不是剧情必需资源：只尝试一次，且不进入资源错误面板/监视记录。
  const optionalL2dVoice = utils.isOptionalL2dVoiceUrl(source);
  const maxAttempts = optionalL2dVoice ? 1 : 4;
  let lastError: unknown = new Error("未知资源错误");
  const name = getAssetName(source);
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const requestUrl = getRetryAssetUrl(source, attempt);
    if (!optionalL2dVoice) reportResourceLoadState({ key: source, name, url: source, status: "loading", attempt, maxAttempts, error: attempt > 1 ? (lastError as Error).message : undefined });
    try {
      const result = await Assets.load({ src: requestUrl, alias });
      if (/\.png(?:[?#]|$)/i.test(source) && !isValidLoadedPng(result)) throw new Error("PNG 纹理无效或尺寸为 0，拒绝将空纹理标记为加载成功。");
      if (!optionalL2dVoice) {
        reportResourceLoadState({ key: source, name, url: source, status: "success", attempt, maxAttempts, error: undefined });
        eventBus.emit("oneResourceLoaded", { type: "success", resourceName: name });
      }
      return result;
    } catch (error) {
      await clearFailedPixiAssetCache(alias, requestUrl);
      const value = error as { name?: string; message?: string; stack?: string };
      const detail = [`资源 URL: ${requestUrl}`, `错误类型: ${value?.name || "Error"}`, `错误信息: ${value?.message || String(error)}`, value?.stack || ""].filter(Boolean).join("\n");
      lastError = new Error(detail);
      if (attempt === maxAttempts) {
        if (!optionalL2dVoice) {
          reportResourceLoadState({ key: source, name, url: source, status: "error", attempt, maxAttempts, error: detail });
          eventBus.emit("oneResourceLoaded", { type: "fail", resourceName: name });
        }
        throw lastError;
      }
      if (!optionalL2dVoice) console.warn(`[资源加载重试 ${attempt}/${maxAttempts - 1}] ${source}`, error);
      await wait(250 * attempt);
    }
  }
  throw lastError;
}

async function loadAsset(param: IAddOptions) {
  if (/\.skel(?:[?#]|$)/i.test(param.src)) {
    const atlasUrl = param.src.replace(/\.skel(?:[?#].*)?$/i, ".atlas");
    await loadPixiAssetWithRetry(atlasUrl, atlasUrl);
    const result = await loadPixiAssetWithRetry(param.alias, param.src);
    const spine = Spine.from({ skeleton: param.src, atlas: atlasUrl });
    const eventsList = spine.state.data.skeletonData.events;
    if (eventsList && Array.isArray(eventsList)) await resourcesLoader.loadCharacterVoice(eventsList);
    return result;
  }
  return loadPixiAssetWithRetry(param.alias, param.src);
}
