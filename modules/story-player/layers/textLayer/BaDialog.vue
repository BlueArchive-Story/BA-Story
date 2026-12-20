<template>
  <div
    class="text-container"
    :class="{ 'ui-hidden': uiHidden }"
    :style="{
      height: `${playerHeight}px`,
      '--standard-font-size': standardFontSize,
      '--standard-unity-font-size': standardUnityFontSize,
    }"
    @click="simulateUiClick"
  >
    <div v-if="endingVisible" ref="endingOverlay" class="ending-overlay" @click.stop>
      <div class="ending-backdrop"></div>
      <div class="ending-content">
        <div ref="endingLabel" class="ending-label">{{ endingText }}</div>
        <img
          ref="endingStamp"
          class="ending-stamp"
          :src="'./assets/Scenario_Complete.png'"
          alt="Scenario Complete"
        />
      </div>
    </div>
    <div
      class="container-inner"
      :class="{ 'prevent-interact': preventInteract }"
    >
      <div class="loading-container absolute-container" v-if="showLoading">
        <img
          v-if="loadingImageSrc"
          class="loading-image"
          :src="loadingImageSrc"
          alt=""
        />
        <div
          ref="loadingResourcePanel"
          class="loading-resource-panel"
          :class="{ 'is-collapsed': loadingResourcePanelCollapsed }"
          :style="loadingResourcePanelStyle"
          @click.stop
          role="log"
          aria-live="polite"
        >
          <div
            class="loading-resource-heading"
            @pointerdown="startLoadingResourcePanelDrag"
            @pointermove="moveLoadingResourcePanel"
            @pointerup="endLoadingResourcePanelInteraction"
            @pointercancel="endLoadingResourcePanelInteraction"
          >
            <strong>资源清单</strong>
            <button
              class="loading-resource-toggle"
              type="button"
              :aria-label="loadingResourcePanelCollapsed ? '展开资源清单' : '折叠资源清单'"
              @pointerdown.stop
              @click.stop="loadingResourcePanelCollapsed = !loadingResourcePanelCollapsed"
>
              <span
                class="loading-resource-toggle-indicator"
                :class="{ 'is-collapsed': loadingResourcePanelCollapsed }"
                aria-hidden="true"
              />
            </button>
          </div>
          <div v-if="!loadingResourcePanelCollapsed" class="loading-resource-body">
            <div class="loading-resource-progress">
              <div class="loading-resource-progress-meta"><strong>已完成 {{ loadSuccessCount }} / {{ loadLog.length }}</strong></div>
              <div class="loading-resource-progress-track"><div class="loading-resource-progress-value" :style="{ width: `${loadProgressPercent}%` }" /></div>
            </div>
            <div v-if="!loadLog.length" class="loading-resource-empty">正在收集资源列表…</div>
            <div v-for="resource in orderedLoadLog" :key="resource.key" class="loading-resource-item" :class="`is-${resource.status}`">
              <div class="loading-resource-title">
                <span class="loading-resource-status">{{ resource.status === "success" ? "已完成" : resource.status === "error" ? "加载失败" : resource.attempt > 1 ? "重试中" : "正在加载" }}</span>
                <strong>{{ resource.name }}</strong>
              </div>
              <div class="loading-resource-url">{{ resource.url }}</div>
              <pre v-if="resource.error" class="loading-resource-error">{{ resource.error }}</pre>
            </div>
            <div v-if="loadFatal" class="loading-resource-fatal">
              <strong>资源加载已停止</strong>
              <pre class="loading-resource-fatal-detail">{{ loadFatal }}</pre>
              <button class="loading-resource-exit" type="button" @click.stop="handleExitFailedLoading">退出剧情</button>
            </div>
          </div>
          <div
            v-if="!loadingResourcePanelCollapsed"
            class="loading-resource-resize"
            role="separator"
            aria-label="调整资源清单窗口大小"
            @pointerdown.stop.prevent="startLoadingResourcePanelResize"
            @pointermove="moveLoadingResourcePanel"
            @pointerup="endLoadingResourcePanelInteraction"
            @pointercancel="endLoadingResourcePanelInteraction"
          />
        </div>
      </div>
      <div
        ref="nextEpisodeContainer"
        class="next-episode-container absolute-container"
        @click.stop
        v-if="showNextEpisode"
      >
        <div class="next-episode-cover" />
        <div class="next-episode-cover" />
      </div>
      <div
        class="to-be-continued-container absolute-container"
        @click.stop
        v-if="showToBeContinue"
      >
        <div ref="toBeContinuedBg0" class="to-be-continued-bg0" />
        <div ref="toBeContinuedBg1" class="to-be-continued-bg1" />
        <div
          ref="toBeContinuedText"
          class="to-be-continued"
          :style="{ fontSize: `${standardFontSize}rem` }"
        >
          To Be Continued...
        </div>
        <div ref="toBeContinuedBlack" class="to-be-continued-black" />
      </div>
      <div
        class="image-video-container absolute-container"
        v-if="popupSrc.image || popupSrc.video"
      >
        <div class="image-video-container-inner">
          <div
            class="image-container absolute-container"
            :style="{ height: `${playerHeight - dialogHeight}px` }"
            v-if="popupSrc.image"
          >
            <img :src="popupSrc.image" alt="完了加载失败了" class="image" />
          </div>
          <video
            ref="videoComponent"
            :src="popupSrc.video"
            style="width: 100%; height: 100%; object-fit: cover"
            autoplay
            playsinline
            webkit-playsinline
            x5-playsinline
            x5-video-player-type="h5"
            disablepictureinpicture
            disableremoteplayback
            preload="metadata"
            :loop="false"
            v-if="popupSrc.video"
            @ended="onPopupVideoEnd"
            @error="onPopupVideoError"
          />
        </div>
      </div>
      <div
        class="st-container absolute-container"
        :style="{
          '--st-width-half': `${stWidth / 2}`,
          '--st-height-half': `${stHeight / 2}`,
          '--st-pos-bounds-x': `${stPositionBounds.width}`,
          '--st-pos-bounds-y': `${stPositionBounds.height}`,
        }"
        @click="onStContainerClick"
        v-if="stText.length > 0"
      >
        <StUnit
          v-for="(e, index) in stText"
          :index="String(index)"
          :config="e"
          :key="index"
          :base-index="index"
        />
      </div>
      <div
        class="st-tooltip-container absolute-container"
        v-if="stToolTip.length > 0 && stText.length > 0"
      >
        <div v-for="(e, index) in stToolTip" :key="index" class="tooltip">
          <span>[{{ index + 1 }}]{{ e[0] }}:</span>
          <span>&emsp;{{ e[1] }}</span>
        </div>
      </div>
      <div
        ref="titleEL"
        class="title-container absolute-container"
        :style="overrideTitleStyle"
        v-if="titleText.length"
      >
        <div class="title-frame-stage" :style="titleFrameStageStyle">
          <canvas ref="titleFrameCanvas" class="title-frame-canvas" aria-hidden="true" />
          <div
            ref="titleContain"
            class="title-contain"
            :style="{ '--font-size': `${titleFrameFontSize}rem` }"
            :data-translator="titleTranslatorContent"
          >
            <div class="sub-title" v-if="subTitleContent">
              <span class="sub-title-inner">{{ subTitleContent }}</span>
            </div>
            <div class="main-title">
              <TypingUnit
                v-for="(e, index) in titleText"
                :index="'title-' + index"
                :key="index"
                :text="e"
                instant
                title
              />
            </div>
          </div>
        </div>
      </div>
      <div
        ref="placeEL"
        class="place-container"
        :style="{ '--font-size': `${fontSize(2)}rem` }"
        v-if="placeContent"
      >
        <div class="round-place">
          <span class="place-content">{{ placeContent }}</span>
        </div>
      </div>
      <div
        ref="placeTranslatorEL"
        class="place-translator-container place-container"
        :style="{ '--font-size': `${fontSize(2) * 0.6}rem` }"
        v-if="placeTranslatorContent"
      >
        <div class="round-place">
          <span class="place-content">{{ placeTranslatorContent }}</span>
        </div>
      </div>
      <div
        v-if="showDialog"
        :style="{
          padding: `0 ${fontSize(8)}rem ${fontSize(3)}rem`,
          height: `${dialogHeight}px`,
          '--text-dialog-padding-left': `${fontSize(8)}rem`,
          '--text-dialog-width': textDialogWidth,
        }"
        class="dialog"
        ref="TextDialog"
      >
        <div class="inner-dialog" id="player__text_inner_dialog">
          <div class="title">
            <span :style="{ '--fs': `${fontSize(3.5)}rem` }" class="name">{{
              name ? name : "&emsp;"
            }}</span>
            <span :style="{ '--fs': `${fontSize(2)}rem` }" class="department">{{
              nickName
            }}</span>
          </div>
          <hr />
          <div class="content">
            <TypingUnit
              v-for="(e, index) in dialogText"
              :index="String(index)"
              :key="index"
              :text="e"
              :speed="state.playing.value.typingSpeed"
              @unit-click="simulateUiClick"
            />
          </div>
          <div class="next-image-btn" v-if="typingComplete">&zwj;</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import eventBus from "@/eventBus";
import { usePlayerStore } from "@/stores";
import { deepCopyObject } from "../../../../shared/utils.ts";
import gsap from "gsap";
import {
  Ref,
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  watch,
} from "vue";
import TypingUnit from "./components/TypingUnit.vue";
import TypingEmitter from "./utils/typingEmitter";
import { renderScenarioTitleFrame } from "./utils/scenarioTitleFrame";
import StUnit from "@/layers/textLayer/components/StUnit.vue";
import { useUiState } from "@/stores/state";
import { Text } from "@/types/common";
import {
  LoadingImageUrl,
  ShowText,
  ShowTitleOption,
  StText,
} from "@/types/events";
import { useThrottleFn } from "@vueuse/core";

const state = useUiState();
const endingVisible = ref(false);
const uiHidden = ref(false);
const endingText = ref("");
const endingOverlay = ref<HTMLElement>();
const endingLabel = ref<HTMLElement>();
const endingStamp = ref<HTMLImageElement>();
let endingTimeline: gsap.core.Timeline | undefined;
const textDialogWidth = ref(0);
const TextDialog = ref<HTMLElement>() as Ref<HTMLElement>; // 文本框长度, 用于计算tooltip最大位置
const toBeContinuedBg0 = ref<HTMLElement>(); // to be continued的背景
const toBeContinuedBg1 = ref<HTMLElement>(); // to be continued的背景
const toBeContinuedText = ref<HTMLElement>(); // to be continued的字
const toBeContinuedBlack = ref<HTMLElement>(); // continued结束时保持黑屏的遮罩
const titleEL = ref<HTMLElement>(); // 大标题的el
const titleFrameCanvas = ref<HTMLCanvasElement>();
let titleFrameCleanup: (() => void) | undefined;
const placeEL = ref<HTMLElement>(); // place的el
const placeTranslatorEL = ref<HTMLElement>(); // 译者的el
const nextEpisodeContainer = ref<HTMLElement>(); // 下一章的el
const overrideTitleZIndex = ref<number>();
const videoComponent = ref<HTMLVideoElement | null>(null);
let popupVideoFinished = false;

// 对话
const dialogText = ref<Text[]>([]);
// st
const stText = ref<StText[]>([]);
// 标题
const titleText = ref<Text[]>([]);
// st的tooltip
const stToolTip = computed(() => {
  return stText.value
    .map(it => {
      return it.text.map(text => {
        return [
          text.content,
          text.effects
            .filter(ef => ef.name === "tooltip")
            .map(ef => ef.value)
            .flat()[0],
        ];
      });
    })
    .flat()
    .filter(it => it[1]);
});

// 外部传入播放器高度,用于动态计算字体等数值
const props = withDefaults(defineProps<TextLayerProps>(), {
  playerHeight: 0,
  playerWidth: 0,
});
// 当出现option之类时阻止dialog的交互
const preventInteract = ref(false);
// 副标题
const subTitleContent = ref<string>("");
// 标题下的译者信息
const titleTranslatorContent = ref<string>("");
// 位置
const placeContent = ref<string>("");
// 位置下的译者信息
const placeTranslatorContent = ref<string>("");
// 昵称
const name = ref<string>();
// 所属(昵称右边)
const nickName = ref<string>();
// 在执行st特效时置为false以隐藏对话框
const showDialog = ref<boolean>(false);
// 显示加载动画
const showLoading = ref<boolean>(false);
// 显示to be continued
const showToBeContinue = ref<boolean>(false);
const continuedBlackoutActive = ref<boolean>(false);
// 显示next episode
const showNextEpisode = ref<boolean>(false);
const popupSrc = reactive({
  // image: "https://yuuka.diyigemt.com/image/full-extra/output/media/UIs/03_Scenario/04_ScenarioImage/popup49.png",
  // video: "https://yuuka.diyigemt.com/image/full-extra/output/media/Video/pv-v.mp4"
  image: "",
  video: "",
});
const loadingImageSrc = ref<string>("");
let showNextEpisodeLock = false;
let showToBeContinueLock = false;
let toBeContinueTimeline: gsap.core.Timeline | undefined;
let nextEpisodeTimeline: gsap.core.Timeline | undefined;
let nextEpisodeTitleTimeline: gsap.core.Timeline | undefined;
let nextEpisodeTransitionActive = false;
function setNextEpisodeTransitionActive(active: boolean) {
  if (nextEpisodeTransitionActive === active) return;
  nextEpisodeTransitionActive = active;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("ba-story-player-visual-transition", { detail: { active } }));
  }
}
// 打印完成
const typingComplete = ref<boolean>(false);
/**
 * 单击屏幕后触发效果 next或者立即显示当前对话
 */
function moveToNext() {
  if (!showDialog.value && stText.value.length > 0) return; // 显示st期间不允许跳过
  // 没打过任何一行字(初始化)或者对话已经显示完成, 点击屏幕代表继续
  if (typingComplete.value) {
    eventBus.emit("advance");
  } else {
    // 否则立即显示所有对话
    TypingEmitter.emit("skip");
  }
}
/**
 * 展示主标题
 */
function handleHideTitle() {
  gsap.killTweensOf([titleEL.value, placeEL.value, placeTranslatorEL.value]);
  titleText.value = [];
  subTitleContent.value = "";
  titleTranslatorContent.value = "";
  placeContent.value = "";
  placeTranslatorContent.value = "";
  if (titleEL.value) gsap.set(titleEL.value, { opacity: 0 });
  if (placeEL.value) gsap.set(placeEL.value, { opacity: 0 });
  if (placeTranslatorEL.value) gsap.set(placeTranslatorEL.value, { opacity: 0 });
}

function handleShowTitle(e: ShowTitleOption) {
  subTitleContent.value = e.subtitle || "";
  if (e.translator) {
    titleTranslatorContent.value = buildTranslatorInfo(e.translator);
  }
  proxyShowCoverTitle(titleEL, titleText, e.title).then(() => {
    subTitleContent.value = "";
    titleTranslatorContent.value = "";
    eventBus.emit("titleDone");
  });
}
/**
 * 展示左上角位置标题
 */
function handleShowPlace(e: string) {
  proxyShowCoverTitle(placeEL, placeContent, e);
}

/**
 * 展示左上角位置标题下面的译者信息
 */
function handleShowPlaceTranslator(e: string) {
  proxyShowCoverTitle(
    placeTranslatorEL,
    placeTranslatorContent,
    buildTranslatorInfo(e)
  );
}

/**
 * 统一方法, 淡入淡出el
 * @param el 要操作的el
 * @param proxy 要操作的el显示的内容
 * @param value 要显示的内容
 * @param onElUpdate 在el显示后的回调, 给next episode用的
 */
function proxyShowCoverTitle<T extends string | unknown[]>(
  el: Ref<HTMLElement | undefined>,
  proxy: Ref<T>,
  value: T,
  onElUpdate?: (el: HTMLElement) => void
) {
  return new Promise<void>(resolve => {
    if (!value) {
      resolve();
      return;
    }
    proxy.value = value;
    nextTick(() => {
      const elValue = el.value as HTMLElement;
      onElUpdate && el.value && onElUpdate(el.value);
      const timeline = gsap.timeline();
      timeline.to(elValue, {
        opacity: 1,
        duration: 0.75,
      });
      if (!onElUpdate) {
        timeline.to(
          elValue,
          {
            opacity: 0,
            duration: 0.75,
          },
          "+=1.5"
        );
      }
      timeline.then(() => {
        if (!onElUpdate) {
          if (Array.isArray(value)) {
            (proxy.value as unknown[]) = [];
          } else {
            (proxy.value as string) = "";
          }
        }
        resolve();
      });
    });
  });
}
/**
 * 清除特效字
 */
function handleClearSt() {
  // 清除所有已存在的st
  stText.value = [];
}
/**
 * 处理st显示事件
 */
function handleShowStEvent(e: StText) {
  // st特效必须有数组长度为3的参数
  if (!e.stArgs || !Array.isArray(e.stArgs) || e.stArgs.length !== 3) {
    console.error("st特效参数不足", e);
    return;
  }
  // e = deepCopyObject(e);
  // 显示st时隐藏对话框
  showDialog.value = false;
  stText.value.push(e);
  // 因为是vdom操作所以等生效后继续
  nextTick(() => {
    if (
      e.stArgs[1] === "instant" &&
      e.text.length === 0 &&
      e.stArgs[0][0] === 0 &&
      e.stArgs[0][1] === 0
    ) {
      eventBus.emit("stDone");
      return;
    }
    function observer(index = "0") {
      if (index === String(stText.value.length - 1)) {
        TypingEmitter.off("stComplete", observer);
        eventBus.emit("stDone");
      }
    }
    TypingEmitter.on("stComplete", observer);
    TypingEmitter.emit("start", String(stText.value.length - 1));
  });
}

/**
 * 处理dialog对话事件
 */
function handleShowTextEvent(e: ShowText) {
  usePlayerStore().updateLogText(e);
  if (e.text.length === 0) {
    setTimeout(() => {
      eventBus.emit("textDone");
      setTimeout(() => {
        eventBus.emit("next");
      }, 200);
    });
    return;
  }
  showDialog.value = true;
  e = deepCopyObject(e);
  // 清除上次输入
  dialogText.value = [];
  typingComplete.value = false;
  nextTick(() => {
    updateTextDialogWidth();
    // 设置昵称
    name.value = e.speaker?.name;
    // 设置次级标题
    nickName.value = e.speaker?.nickName;
    dialogText.value = e.text;
    function observer(index = "0") {
      if (index !== String(e.text.length - 1)) {
        TypingEmitter.emit("start", String(Number(index) + 1));
      } else {
        TypingEmitter.off("complete", observer);
        eventBus.emit("textDone");
        typingComplete.value = true;
      }
    }
    nextTick(() => {
      TypingEmitter.on("complete", observer);
      TypingEmitter.emit("start", "0");
    });
  });
}

/**
 * 處理hide和hideDialog事件
 */
function handleHideDialog() {
  showDialog.value = false;
}
/**
 * 处理 to be continued 效果。
 * 结束时不要移除遮罩，而是将其渐变为纯黑并保持覆盖；下一话背景加载完成后，
 * 由 nextEpisode 的黑色幕布无缝接管，再从画面中心向上下打开。
 */
function handleToBeContinued() {
  if (showToBeContinueLock) return;
  showToBeContinueLock = true;
  hideMenu();
  continuedBlackoutActive.value = false;
  showToBeContinue.value = true;
  nextTick(() => {
    const text = toBeContinuedText.value;
    const bg0 = toBeContinuedBg0.value;
    const bg1 = toBeContinuedBg1.value;
    const black = toBeContinuedBlack.value;
    const finish = () => {
      toBeContinueTimeline = undefined;
      continuedBlackoutActive.value = true;
      // 保留 showToBeContinue 和纯黑遮罩，直到 #nextepisode 的黑幕接管。
      eventBus.emit("toBeContinueDone");
    };
    if (!text || !bg0 || !bg1 || !black) {
      toBeContinueTimeline = undefined;
      showToBeContinue.value = false;
      continuedBlackoutActive.value = false;
      showToBeContinueLock = false;
      eventBus.emit("toBeContinueDone");
      return;
    }
    const width = text.getBoundingClientRect().width || text.offsetWidth || 0;
    gsap.set([bg0, bg1], { opacity: 0 });
    gsap.set(text, { right: `${-width - 10}px`, opacity: 1 });
    gsap.set(black, { opacity: 0 });
    toBeContinueTimeline?.kill();
    toBeContinueTimeline = gsap.timeline({ onComplete: finish });
    toBeContinueTimeline
      .to(bg0, { opacity: 1, duration: 0.3 })
      .to(bg1, { opacity: 1, duration: 0.4 }, "-=0.15")
      .to(text, { right: 20, duration: 0.3 }, "<")
      .to(text, { opacity: 0, duration: 0.55 }, "+=1.2")
      .to(black, { opacity: 1, duration: 0.85, ease: "power1.inOut" }, "<");
  });
}

/**
 * 显示下一章标题。
 * 如果前面有 #continued，先让下一话的黑色幕布在上层完整覆盖画面，
 * 再移除 continued 遮罩，最后只执行从中心向上下打开，避免新背景闪现。
 */
async function handleNextEpisode(e: ShowTitleOption) {
  if (showNextEpisodeLock) return;
  showNextEpisodeLock = true;
  setNextEpisodeTransitionActive(true);
  const hasContinuedBlackout = continuedBlackoutActive.value && showToBeContinue.value;
  showNextEpisode.value = true;
  hideMenu();
  titleText.value = Array.isArray(e.title) ? e.title : [];
  subTitleContent.value = e.subtitle || "";
  titleTranslatorContent.value = e.translator ? buildTranslatorInfo(e.translator) : "";
  try {
    await nextTick();
    const container = nextEpisodeContainer.value;
    const topChild = container?.children[0] as HTMLElement | undefined;
    const bottomChild = container?.children[1] as HTMLElement | undefined;
    if (topChild && bottomChild) {
      if (hasContinuedBlackout) {
        // 先在 continued 黑幕仍覆盖画面时，把下一话的上下幕布设置到完全闭合位置。
        gsap.set([topChild, bottomChild], { translateY: 0 });
        showToBeContinue.value = false;
        continuedBlackoutActive.value = false;
        showToBeContinueLock = false;
        await nextTick();
        await new Promise<void>(resolve => {
          nextEpisodeTimeline?.kill();
          nextEpisodeTimeline = gsap.timeline({ onComplete: resolve })
            .to(topChild, { translateY: "-100%", duration: 0.5, ease: "power4.in" })
            .to(bottomChild, { translateY: "100%", duration: 0.5, ease: "power4.in" }, "<");
        });
      } else {
        await new Promise<void>(resolve => {
          nextEpisodeTimeline?.kill();
          nextEpisodeTimeline = gsap.timeline({ onComplete: resolve })
            .to(topChild, { translateY: 0, duration: 0.5, ease: "power4.out" })
            .to(bottomChild, { translateY: 0, duration: 0.5, ease: "power4.out" }, "<")
            .to(topChild, { translateY: "-100%", duration: 0.5, ease: "power4.in" })
            .to(bottomChild, { translateY: "100%", duration: 0.5, ease: "power4.in" }, "<");
        });
      }
    } else if (hasContinuedBlackout) {
      // 异常情况下也不能露出提前加载的新背景。
      showToBeContinue.value = false;
      continuedBlackoutActive.value = false;
      showToBeContinueLock = false;
    }
    await nextTick();
    const titleElement = titleEL.value;
    if (titleElement && titleText.value.length > 0) {
      gsap.set(titleElement, { opacity: 0 });
      await new Promise<void>(resolve => {
        nextEpisodeTitleTimeline?.kill();
        nextEpisodeTitleTimeline = gsap.timeline({ onComplete: resolve })
          .to(titleElement, { opacity: 1, duration: 0.75 })
          .to(titleElement, { opacity: 0, duration: 0.75 }, "+=1.5");
      });
    } else {
      console.warn("下一话标题栏未挂载或标题为空", e);
    }
  } catch (error) {
    console.error("下一话标题显示失败", error);
  } finally {
    // 先强制将标题栏置为完全透明，再移除 DOM；只有 Vue 完成卸载后才通知剧情引擎继续。
    nextEpisodeTimeline?.kill();
    nextEpisodeTitleTimeline?.kill();
    nextEpisodeTimeline = undefined;
    nextEpisodeTitleTimeline = undefined;
    if (titleEL.value) gsap.set(titleEL.value, { opacity: 0 });
    titleText.value = [];
    subTitleContent.value = "";
    titleTranslatorContent.value = "";
    showNextEpisode.value = false;
    continuedBlackoutActive.value = false;
    if (showToBeContinue.value) {
      showToBeContinue.value = false;
      showToBeContinueLock = false;
    }
    await nextTick();
    showNextEpisodeLock = false;
    setNextEpisodeTransitionActive(false);
    eventBus.emit("nextEpisodeDone");
  }
}

function handlePopupImage(url: string) {
  popupSrc.image = url;
}
function handlePopupVideo(payload: string | { videoUrl: string; soundUrl?: string; soundVolume?: number }) {
  popupVideoFinished = false;
  hideMenu();
  const videoUrl = typeof payload === "string" ? payload : payload.videoUrl;
  popupSrc.video = videoUrl;
  if (typeof payload !== "string" && payload.soundUrl) {
    // Let the story unit's ordinary audio setup finish first, then attach the video soundtrack.
    nextTick(() => eventBus.emit("playAudio", {
      soundUrl: payload.soundUrl,
      soundVolume: payload.soundVolume ?? 1,
    }));
  }
}
function finishPopupVideo() {
  // ended/error/close 统一收尾，防止多个事件重复推进剧情。
  if (popupVideoFinished) return;
  popupVideoFinished = true;
  const video = videoComponent.value;
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  popupSrc.video = "";
  eventBus.emit("popupVideoDone");
}
function onPopupVideoEnd() {
  finishPopupVideo();
}
function onPopupVideoError() {
  finishPopupVideo();
}
function hideMenu() {
  eventBus.emit("hidemenu");
}
function handlePopupClose() {
  finishPopupVideo();
  popupSrc.image = "";
}
/**
 * 播放加载动画
 * @param dataUrl
 */
function handleStartLoading(url: LoadingImageUrl) {
  loadLog.value = [];
  loadFatal.value = "";
  if (loadingImageSrc.value) {
    showLoading.value = true;
    return;
  }
  if (url.restrict) {
    loadingImageSrc.value = url.url;
  } else {
    const loadingImageIndex = Math.floor(Math.random() * 40);
    loadingImageSrc.value = `${url.url}LoadingImage_${loadingImageIndex + 1}.jpg`;
  }
  showLoading.value = true;
}

type LoadingResourceItem = {
  key: string;
  name: string;
  url: string;
  status: "loading" | "success" | "error";
  attempt: number;
  maxAttempts: number;
  error?: string;
};
const loadLog = ref<LoadingResourceItem[]>([]);
const loadFatal = ref("");
const loadSuccessCount = computed(() => loadLog.value.filter(item => item.status === "success").length);
const loadProgressPercent = computed(() => loadLog.value.length ? Math.round(loadSuccessCount.value / loadLog.value.length * 100) : 0);
const orderedLoadLog = computed(() => [...loadLog.value].sort((a, b) => {
  const priority = (item: LoadingResourceItem) => item.status === "loading" ? 0 : item.status === "error" ? 1 : 2;
  return priority(a) - priority(b) || b.attempt - a.attempt || a.name.localeCompare(b.name);
}));
const loadingResourcePanel = ref<HTMLElement | null>(null);
const loadingResourcePanelCollapsed = ref(false);
const loadingResourcePanelPosition = ref<{ left: number; top: number } | null>(null);
const loadingResourcePanelSize = ref<{ width: number; height: number } | null>(null);
const loadingResourcePanelStyle = computed(() => {
  const style: Record<string, string> = {};
  if (loadingResourcePanelPosition.value) {
    style.left = `${loadingResourcePanelPosition.value.left}px`;
    style.top = `${loadingResourcePanelPosition.value.top}px`;
  }
  if (loadingResourcePanelSize.value) {
    style.width = `${loadingResourcePanelSize.value.width}px`;
    if (!loadingResourcePanelCollapsed.value) style.height = `${loadingResourcePanelSize.value.height}px`;
  }
  return style;
});
type LoadingResourcePanelInteraction = {
  type: "drag" | "resize";
  pointerId: number;
  startX: number;
  startY: number;
  startLeft: number;
  startTop: number;
  startWidth: number;
  startHeight: number;
};
let loadingResourcePanelInteraction: LoadingResourcePanelInteraction | null = null;
function startLoadingResourcePanelDrag(event: PointerEvent) {
  if ((event.pointerType === "mouse" && event.button !== 0) || (event.target as HTMLElement).closest("button")) return;
  const panel = loadingResourcePanel.value;
  const parent = panel?.parentElement;
  if (!panel || !parent) return;
  const panelRect = panel.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  const left = panelRect.left - parentRect.left;
  const top = panelRect.top - parentRect.top;
  loadingResourcePanelPosition.value = { left, top };
  if (!loadingResourcePanelCollapsed.value) {
    loadingResourcePanelSize.value = { width: panelRect.width, height: panelRect.height };
  } else if (loadingResourcePanelSize.value) {
    loadingResourcePanelSize.value = { ...loadingResourcePanelSize.value, width: panelRect.width };
  }
  loadingResourcePanelInteraction = {
    type: "drag",
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startLeft: left,
    startTop: top,
    startWidth: panelRect.width,
    startHeight: panelRect.height,
  };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}
function startLoadingResourcePanelResize(event: PointerEvent) {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const panel = loadingResourcePanel.value;
  const parent = panel?.parentElement;
  if (!panel || !parent) return;
  const panelRect = panel.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  const left = panelRect.left - parentRect.left;
  const top = panelRect.top - parentRect.top;
  loadingResourcePanelPosition.value = { left, top };
  loadingResourcePanelSize.value = { width: panelRect.width, height: panelRect.height };
  loadingResourcePanelInteraction = {
    type: "resize",
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startLeft: left,
    startTop: top,
    startWidth: panelRect.width,
    startHeight: panelRect.height,
  };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}
function moveLoadingResourcePanel(event: PointerEvent) {
  const interaction = loadingResourcePanelInteraction;
  const panel = loadingResourcePanel.value;
  const parent = panel?.parentElement;
  if (!interaction || interaction.pointerId !== event.pointerId || !panel || !parent) return;
  const deltaX = event.clientX - interaction.startX;
  const deltaY = event.clientY - interaction.startY;
  if (interaction.type === "drag") {
    const left = Math.max(0, Math.min(parent.clientWidth - panel.offsetWidth, interaction.startLeft + deltaX));
    const top = Math.max(0, Math.min(parent.clientHeight - panel.offsetHeight, interaction.startTop + deltaY));
    loadingResourcePanelPosition.value = { left, top };
    return;
  }
  const maxWidth = Math.max(1, parent.clientWidth - interaction.startLeft);
  const maxHeight = Math.max(1, parent.clientHeight - interaction.startTop);
  const minWidth = Math.min(240, maxWidth);
  const minHeight = Math.min(132, maxHeight);
  const width = Math.max(minWidth, Math.min(maxWidth, interaction.startWidth + deltaX));
  const height = Math.max(minHeight, Math.min(maxHeight, interaction.startHeight + deltaY));
  loadingResourcePanelSize.value = { width, height };
}
function endLoadingResourcePanelInteraction(event: PointerEvent) {
  if (!loadingResourcePanelInteraction || loadingResourcePanelInteraction.pointerId !== event.pointerId) return;
  loadingResourcePanelInteraction = null;
}
function handleResourceUpdate(event: Event) {
  const report = (event as CustomEvent<LoadingResourceItem>).detail;
  if (!report?.key) return;
  const index = loadLog.value.findIndex(item => item.key === report.key);
  if (index < 0) loadLog.value.unshift({ ...report });
  else loadLog.value.splice(index, 1, { ...report });
}
function handleResourceFatal(event: Event) {
  const detail = (event as CustomEvent<{ message?: string; failures?: string[] }>).detail;
  loadFatal.value = [detail?.message || "资源加载失败，剧情播放已停止。", ...(detail?.failures || [])].join("\n");
  showLoading.value = true;
}
function handleExitFailedLoading() {
  window.dispatchEvent(new CustomEvent("ba-story-player-exit", { detail: { skipRemainingSegments: true } }));
}

/**
 * 隐藏加载动画
 */
function handleEndLoading() {
  showLoading.value = false;
  nextTick(() => {
    loadingImageSrc.value = "";
  });
}
const fontSizeBounds = computed(() => props.playerHeight / 1080);
const stWidth = 3000;
const stHeight = 1600;
// st坐标系映射视口坐标系
const stPositionBounds = computed(() => ({
  width: props.playerWidth / stWidth,
  height: props.playerHeight / stHeight,
}));
// 按比例缩放文字
function fontSize(multi: number) {
  return fontSizeBounds.value * multi;
}
const standardFontSize = computed(() => fontSize(2.5));
const standardUnityFontSize = 64;

const titleFrameStageStyle = computed(() => {
  const width = Math.max(1, props.playerWidth || 1);
  const height = Math.max(1, props.playerHeight || 1);
  const stageWidth = Math.min(width, height * 16 / 9);
  const stageHeight = stageWidth * 9 / 16;
  return { width: `${stageWidth}px`, height: `${stageHeight}px` };
});
const titleFrameStageHeight = computed(() => {
  const width = Math.max(1, props.playerWidth || 1);
  const height = Math.max(1, props.playerHeight || 1);
  return Math.min(height, width * 9 / 16);
});
const titleFrameFontSize = computed(() => Math.max(1.2, titleFrameStageHeight.value / 270));
const overrideTitleStyle = computed(() => {
  if (overrideTitleZIndex.value) {
    return { "z-index": overrideTitleZIndex.value, "backdrop-filter": showNextEpisode.value ? "none" : "blur(7px)" };
  }
  return { "backdrop-filter": showNextEpisode.value ? "none" : "blur(7px)" };
});
watch(() => titleText.value.length, length => {
  titleFrameCleanup?.();
  titleFrameCleanup = undefined;
  if (length && titleFrameCanvas.value) titleFrameCleanup = renderScenarioTitleFrame(titleFrameCanvas.value);
}, { flush: "post" });
// 文本框总高度
const dialogHeight = computed(() => props.playerHeight * 0.37);
const updateTextDialogWidth = useThrottleFn(() => {
  if (!TextDialog.value) {
    return;
  }
  const react = TextDialog.value.getBoundingClientRect();
  textDialogWidth.value = react.width;
}, 40);
function doPreventInteract() {
  preventInteract.value = true;
}
function exitPreventInteract() {
  preventInteract.value = false;
}
function handleUiVisibilityChange(hidden: boolean) {
  uiHidden.value = hidden;
}
function handleUiHiddenClick(event: MouseEvent) {
  if (!uiHidden.value) return;
  const target = event.target;
  if (!(target instanceof Element) || !target.closest("#player")) return;
  event.preventDefault();
  event.stopPropagation();
  eventBus.emit("uiVisibilityChange", false);
}
function simulateUiClick() {
  if (uiHidden.value) return;
  // 导致onStContainerClick和simulateUiClick事件重复发送
  if (stText.value.length > 0) {
    return;
  }
  eventBus.emit("click");
}
function onStContainerClick() {
  // st层和dialog同时出现的情况, 由于st会覆盖到text上面导致点击对话框无法next
  if (stText.value.length && dialogText.value.length) {
    eventBus.emit("click");
  }
}
function handleShowEnding(value: string) {
  eventBus.emit("hideAllUI");
  endingTimeline?.kill();
  endingText.value = value;
  endingVisible.value = true;
  nextTick(() => {
    if (!endingOverlay.value || !endingLabel.value || !endingStamp.value) return;
    gsap.set(endingOverlay.value, { opacity: 1 });
    gsap.set(endingLabel.value, { opacity: 1 });
    gsap.set(endingStamp.value, { opacity: 0, scale: 2.8, transformOrigin: "center center" });
    endingTimeline = gsap.timeline({
      delay: 0.3,
      onComplete: () => {
        endingVisible.value = false;
        eventBus.emit("endingDone");
      },
    });
    endingTimeline.to(endingStamp.value, {
      opacity: 1,
      scale: 1,
      duration: 1.25,
      ease: "power2.out",
    });
    endingTimeline.to({}, { duration: 1.5 });
    endingTimeline.to(endingOverlay.value, {
      opacity: 0,
      duration: 1,
      ease: "power1.out",
    });
  });
}
onMounted(() => {
  document.addEventListener("click", handleUiHiddenClick, true);
  eventBus.on("uiVisibilityChange", handleUiVisibilityChange);
  eventBus.on("showEnding", handleShowEnding);
  eventBus.on("option", doPreventInteract);
  eventBus.on("select", exitPreventInteract);
  eventBus.on("resize", updateTextDialogWidth);
  eventBus.on("showTitle", handleShowTitle);
  eventBus.on("hideTitle", handleHideTitle);
  eventBus.on("showPlace", handleShowPlace);
  eventBus.on("showPlaceTranslator", handleShowPlaceTranslator);
  eventBus.on("showText", handleShowTextEvent);
  eventBus.on("st", handleShowStEvent);
  eventBus.on("clearSt", handleClearSt);
  eventBus.on("hide", handleHideDialog);
  eventBus.on("hideDialog", handleHideDialog);
  eventBus.on("click", moveToNext);
  eventBus.on("toBeContinue", handleToBeContinued);
  eventBus.on("nextEpisode", handleNextEpisode);
  eventBus.on("popupImage", handlePopupImage);
  eventBus.on("popupVideo", handlePopupVideo);
  eventBus.on("hidePopup", handlePopupClose);
  eventBus.on("startLoading", handleStartLoading);
  eventBus.on("loaded", handleEndLoading);
  window.addEventListener("ba-story-resource-update", handleResourceUpdate);
  window.addEventListener("ba-story-resource-fatal", handleResourceFatal);
});
onUnmounted(() => {
  document.removeEventListener("click", handleUiHiddenClick, true);
  eventBus.off("uiVisibilityChange", handleUiVisibilityChange);
  titleFrameCleanup?.();
  titleFrameCleanup = undefined;
  setNextEpisodeTransitionActive(false);
  endingTimeline?.kill();
  toBeContinueTimeline?.kill();
  nextEpisodeTimeline?.kill();
  nextEpisodeTitleTimeline?.kill();
  toBeContinueTimeline = undefined;
  nextEpisodeTimeline = undefined;
  nextEpisodeTitleTimeline = undefined;
  showToBeContinueLock = false;
  showNextEpisodeLock = false;
  continuedBlackoutActive.value = false;
  eventBus.off("showEnding", handleShowEnding);
  eventBus.off("option", doPreventInteract);
  eventBus.off("select", exitPreventInteract);
  eventBus.off("resize", updateTextDialogWidth);
  eventBus.off("showTitle", handleShowTitle);
  eventBus.off("hideTitle", handleHideTitle);
  eventBus.off("showPlace", handleShowPlace);
  eventBus.off("showPlaceTranslator", handleShowPlaceTranslator);
  eventBus.off("showText", handleShowTextEvent);
  eventBus.off("st", handleShowStEvent);
  eventBus.off("clearSt", handleClearSt);
  eventBus.off("hide", handleHideDialog);
  eventBus.off("hideDialog", handleHideDialog);
  eventBus.off("click", moveToNext);
  eventBus.off("toBeContinue", handleToBeContinued);
  eventBus.off("nextEpisode", handleNextEpisode);
  eventBus.off("popupImage", handlePopupImage);
  eventBus.off("popupVideo", handlePopupVideo);
  eventBus.off("hidePopup", handlePopupClose);
  eventBus.off("startLoading", handleStartLoading);
  eventBus.off("loaded", handleEndLoading);
  window.removeEventListener("ba-story-resource-update", handleResourceUpdate);
  window.removeEventListener("ba-story-resource-fatal", handleResourceFatal);
});
function buildTranslatorInfo(translator: string) {
  if (translator) {
    return "翻译：" + translator;
  }
  return translator;
}

/**
 * 用来算比例的
 */
type TextLayerProps = {
  playerHeight: number; // 整块视口的高
  playerWidth: number; // 整块视口的宽
};
</script>

<style scoped lang="scss">
$border-radius: 5px;
$dialog-z-index: 3;
$place-z-index: 8;
$title-z-index: 10;
$select-z-index: 10;
$image-video-z-index: 10;
$to-be-continue-z-index: 200;
$next-episode-z-index: 201;
$loading-z-index: 202;
$st-z-index: 10;
$st-tooltip-z-index: 10;
$text-outline: -1px 0 black, 0 1px black, 1px 0 black, 0 -1px black;
* {
  box-sizing: border-box;
}

.text-container.ui-hidden .dialog {
  display: none !important;
}

.dialog {
  --speaker-info-offset-y: 8px;
  position: absolute;
  bottom: 0;
  z-index: $text-layer-z-index + $dialog-z-index;
  box-sizing: border-box;
  background-image: linear-gradient(
    to bottom,
    rgba(255, 0, 0, 0),
    rgba(19, 32, 45, 0.9) 30%
  );
  padding: 3rem 8rem;
  width: 100%;
  white-space: pre-line;

  .inner-dialog {
    position: relative;
    width: 100%;
    height: 100%;
    text-shadow: 0 0 3px rgba(42, 55, 78, 1); /* FIXME: text outer stroke */
    > .title {
      transform: translateY(var(--speaker-info-offset-y));
    }
    .name {
      align-self: flex-end;
      color: white;
      font-size: max(var(--fs), var(--minimum-fs));
    }
    .department {
      margin-left: 10px;
      color: rgb(124, 208, 255);
      font-size: var(--fs);
    }
  }

  .next-image-btn {
    $size: 10px;
    position: absolute;
    right: 0;
    bottom: 1rem;
    animation: next-btn 0.6s linear alternate infinite;
    background: url("../assets/text-next.webp");
    background-size: $size $size;
    width: 10px;
    height: 10px;
  }

  @keyframes next-btn {
    0% {
      transform: translateY(0);
    }

    40% {
      transform: translateY(10%);
    }

    100% {
      transform: translateY(50%);
    }
  }
}


.content {
  --param-font-size: 65;

  // 与每个剧情文字单元使用完全相同的字号基准，避免 PC/手机继承不同字号
  --content-font-size: max(
    calc(
      (
        var(--param-font-size) /
        var(--standard-unity-font-size) *
        var(--standard-font-size)
      ) * 1rem
    ),
    var(--minimum-fs)
  );

  font-weight: bold;
  color: white;

  // 垂直位置按实际文字字号的 -0.5% 计算，确保是有效长度
  margin-top: calc(var(--content-font-size) * -0.005);

  // 行高跟随实际文字字号，保持与手游相同的 1.5 倍比例
  line-height: calc(var(--content-font-size) * 1.6);

  :deep(span.unit) {
    --font-size: max(
      calc(
        (
          var(--param-font-size, 65) /
          var(--standard-unity-font-size) *
          var(--standard-font-size)
        ) * 1rem
      ),
      var(--minimum-fs)
    );
    font-size: var(--font-size);
  }
}
.text-container {
  --minimum-fs: 14px; // 最小字体大小
  position: absolute;
  overflow: hidden;
  pointer-events: none;
  font-family: "StoryLocalFont", "Resource Han Rounded CN Bold", "Resource Han Rounded CN Heavy",
    "Resource Han Rounded CN", "Source Han Rounded CN", "Source Han Rounded SC",
    "Gen Jyuu Gothic Bold", "Gen Jyuu Gothic", "Resource Han Rounded CN Medium",
    "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system,
    system-ui, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans",
    BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
  font-weight: bold;
  user-select: none;
  hr {
    border: 0.1px rgba(255, 255, 255, 0.666) solid;
  }

  .container-inner {
    position: relative;
    width: 100%;
    height: 100%;
    pointer-events: auto;
  }
  .container-inner.prevent-interact {
    pointer-events: none;
  }

  .title-container {
    opacity: 0;
    z-index: $text-layer-z-index + $title-z-index;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    text-align: center;
    .title-frame-stage {
      position: relative;
      flex: none;
      aspect-ratio: 16 / 9;
      overflow: hidden;
    }
    .title-frame-canvas {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .title-contain {
      --font-size: 2rem;
      --sub-title-font-size: calc(var(--font-size) * 0.6);
      position: absolute;
      top: 50%;
      left: 0;
      transform: translateY(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 0;
      color: black;
      font-weight: 700;
      font-size: var(--font-size);
      line-height: 1;
      background: none;
      .sub-title {
        margin-bottom: calc(var(--font-size) * 0.28);
        font-size: var(--sub-title-font-size);
        .sub-title-inner {
          background: linear-gradient(0deg, #f6ed7e 0%, #f6ed7d 13%, transparent 13%) 0 calc(var(--font-size) * -0.12);
          padding: 0 5px;
        }
      }
      .main-title {
        color: #4a609a;
      }
      &::after {
        position: absolute;
        bottom: calc(-8px - min(var(--font-size, 2rem), 16px));
        left: 0;
        width: 100%;
        content: attr(data-translator);
        color: white;
        font-weight: 400;
        font-size: min(var(--font-size), 16px);
        text-shadow: $text-outline;
      }
    }
  }

  .place-translator-container {
    top: calc(10% + 16px + var(--padding-size) * 4 / 0.6) !important;
  }

  .place-container {
    --font-size: 1rem;
    --padding-size: calc(var(--font-size) / 2);
    position: absolute;
    top: 10%;
    left: 0;
    opacity: 0;
    z-index: $text-layer-z-index + $place-z-index;
    color: white;
    .round-place {
      position: relative;
      padding: var(--padding-size) 3rem var(--padding-size) 1rem;
      line-height: var(--font-size);

      &:after {
        position: absolute;
        top: 0;
        left: -20px;
        transform: skewX(-20deg);
        z-index: -1;
        border-radius: 0 10px 10px 0;
        background-color: rgba(44, 65, 92, 0.7);
        width: 100%;
        height: 100%;
        content: "";
      }

      .place-content {
        padding-left: 10px;
        color: white;
        font-style: var(--font-size);
        font-size: var(--font-size);

        &:after {
          display: block;
          position: absolute;
          top: var(--padding-size);
          background-color: rgba(255, 255, 255, 0.3);
          width: 3px;
          height: calc(100% - var(--font-size));
          content: "";
        }
      }
    }
  }

  .st-container {
    z-index: $text-layer-z-index + $st-z-index;
    counter-reset: st;
    color: white;
    text-shadow: $text-outline;
  }

  .st-tooltip-container {
    z-index: $text-layer-z-index + $st-tooltip-z-index;
    padding-left: 1rem;
    color: white;
    text-shadow: $text-outline;
    .tooltip {
      --font-size: max(
        calc(
          (
              var(--param-font-size) / var(--standard-unity-font-size) *
                var(--standard-font-size)
            ) * 1rem
        ),
        var(--minimum-fs)
      );
      margin-top: 4px;
      font-size: var(--font-size);
      &:first-child {
        margin-top: 16px;
      }
    }
  }

  .fade-in-out {
    animation: fade-in-out 3s;
  }
}

@keyframes fade-in-out {
  0% {
    opacity: 0;
  }

  25% {
    opacity: 1;
  }

  75% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

.next-episode-container {
  z-index: $text-layer-z-index + $next-episode-z-index;
  /* 下一話的黑色幕布必须接收输入，不能让点击穿透到对话层触发 next。 */
  pointer-events: auto;
  touch-action: none;
  overscroll-behavior: contain;
  user-select: none;
  -webkit-user-select: none;

  .next-episode-cover {
    display: block;
    background-color: black;
    width: 100%;
    height: 50%;

    &:first-child {
      transform: translateY(-100%);
    }

    &:last-child {
      transform: translateY(100%);
    }
  }
}

.to-be-continued-container {
  z-index: $text-layer-z-index + $to-be-continue-z-index;
  /* To Be Continued 的全屏黑幕必须阻止底层对话点击和触摸滚动。 */
  pointer-events: auto;
  touch-action: none;
  overscroll-behavior: contain;
  user-select: none;
  -webkit-user-select: none;

  .to-be-continued-bg0,
  .to-be-continued-bg1 {
    opacity: 0;
    width: 100%;
    height: 100%;
  }

  .to-be-continued-bg0 {
    background: #545454;
  }

  .to-be-continued-bg1 {
    transform: translateY(-100%);
    background: radial-gradient(
      #808080,
      #808080 30%,
      #545454 65%,
      #545454 100%
    );
  }

  .to-be-continued {
    position: absolute;
    z-index: 2;
    right: -150px;
    bottom: 20px;
    opacity: 0;
    color: white;
    text-shadow: $text-outline;
  }

  .to-be-continued-black {
    position: absolute;
    z-index: 1;
    inset: 0;
    background: #000;
    opacity: 0;
  }
}

.image-video-container {
  z-index: $text-layer-z-index + $image-video-z-index;

  .image-video-container-inner {
    position: relative;
    width: 100%;
    height: 100%;

    .image-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;

      .image {
        transform: translateY(10%);
        height: 70%;
        object-fit: contain;
      }
    }
  }
}

.loading-container {
  z-index: $text-layer-z-index + $loading-z-index;
  background-color: black;
  .loading-image {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 70%;
    object-fit: contain;
  }
  .loading-resource-panel {
    position: absolute;
    z-index: 2;
    top: max(1rem, env(safe-area-inset-top));
    left: max(1rem, env(safe-area-inset-left));
    display: flex;
    flex-direction: column;
    width: min(46vw, 620px);
    height: min(68vh, 620px);
    min-width: 240px;
    min-height: 132px;
    max-width: calc(100% - 1rem);
    max-height: calc(100% - 1rem);
    overflow: hidden;
    padding: 0;
    border: 1px solid rgba(143, 190, 224, .52);
    border-radius: 9px;
    background: rgba(5, 12, 24, .88);
    box-shadow: 0 12px 34px rgba(0, 0, 0, .35), inset 0 1px 0 rgba(255, 255, 255, .04);
    backdrop-filter: blur(12px);
    color: #dcecff;
    text-align: left;
    font: 500 clamp(11px, .78vw, 14px)/1.45 ui-monospace, SFMono-Regular, Consolas, monospace;
    overscroll-behavior: contain;
  }
  .loading-resource-panel.is-collapsed {
    height: auto;
    min-height: 0;
  }
  .loading-resource-heading {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: .5rem;
    min-height: 42px;
    padding: .55rem .75rem;
    border-bottom: 1px solid rgba(143, 190, 224, .3);
    background: rgba(5, 12, 24, .98);
    color: #fff;
    cursor: grab;
    user-select: none;
    touch-action: none;
  }
  .loading-resource-heading:active { cursor: grabbing; }
  .loading-resource-toggle {
    display: grid;
    place-items: center;
    flex: 0 0 27px;
    width: 27px;
    height: 27px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
    touch-action: manipulation;
  }
  .loading-resource-toggle:hover { background: rgba(89, 145, 194, .2); }
  .loading-resource-toggle-indicator {
    display: block;
    width: 0;
    height: 0;
    border-right: 6px solid transparent;
    border-left: 6px solid transparent;
    border-top: 7px solid #dcecff;
    filter: drop-shadow(0 0 3px rgba(126, 190, 255, .7));
    transition: transform .15s ease;
  }
  .loading-resource-toggle-indicator.is-collapsed {
    border-top: 0;
    border-bottom: 7px solid #dcecff;
  }
  .loading-resource-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    padding: .65rem .75rem 1.25rem;
    overscroll-behavior: contain;
    touch-action: pan-y;
  }
  .loading-resource-progress { margin: 0 0 .6rem; padding: .5rem .6rem .6rem; border: 1px solid rgba(143, 190, 224, .25); border-radius: 5px; background: rgba(35, 65, 93, .25); }
  .loading-resource-progress-meta { margin-bottom: .35rem; color: #d6e8fa; }
  .loading-resource-progress-meta strong { color: #fff; }
  .loading-resource-progress-track { width: 100%; height: 7px; overflow: hidden; border-radius: 99px; background: rgba(190, 214, 238, .2); }
  .loading-resource-progress-value { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #5eb8ff, #8de2b0); transition: width .2s ease; }
  .loading-resource-item {
    padding: .5rem 0;
    border-bottom: 1px solid rgba(143, 190, 224, .17);
  }
  .loading-resource-title { display: flex; align-items: flex-start; gap: .5rem; }
  .loading-resource-title strong { flex: 1 1 auto; overflow-wrap: anywhere; color: #fff; }
  .loading-resource-status { flex: 0 0 auto; color: #ffd779; }
  .is-success .loading-resource-status { color: #8de2b0; }
  .is-error .loading-resource-status { color: #ff7777; }
  .loading-resource-url { margin-top: .18rem; color: #9bb5d2; overflow-wrap: anywhere; word-break: break-all; }
  .loading-resource-error { margin: .35rem 0 0; padding: .45rem; border-left: 2px solid #ff6969; background: rgba(255, 64, 64, .09); color: #ffb4b4; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
  .loading-resource-empty { padding: .6rem 0; color: #b7c8dd; }
  .loading-resource-fatal { margin-top: .55rem; padding: .6rem; border: 1px solid rgba(255, 96, 96, .7); border-radius: .35rem; background: rgba(95, 14, 18, .5); color: #ffc1c1; white-space: pre-wrap; overflow-wrap: anywhere; }
  .loading-resource-fatal-detail { margin: .35rem 0 0; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
  .loading-resource-exit { margin-top: .55rem; padding: .4rem .8rem; border: 1px solid rgba(255, 200, 200, .75); border-radius: .3rem; background: rgba(255, 255, 255, .12); color: #fff; cursor: pointer; }
  .loading-resource-resize {
    position: absolute;
    right: 2px;
    bottom: 2px;
    z-index: 3;
    width: 19px;
    height: 19px;
    border-radius: 0 0 6px 0;
    background: linear-gradient(135deg, transparent 48%, rgba(157, 193, 222, .8) 49%, rgba(157, 193, 222, .8) 54%, transparent 55%), linear-gradient(135deg, transparent 64%, rgba(157, 193, 222, .8) 65%, rgba(157, 193, 222, .8) 70%, transparent 71%);
    cursor: nwse-resize;
    touch-action: none;
  }
}


@media (max-width: 700px) {
  .loading-container .loading-resource-panel {
    top: max(.45rem, env(safe-area-inset-top));
    left: max(.45rem, env(safe-area-inset-left));
    width: min(74vw, 520px);
    height: min(55vh, 520px);
    min-width: min(240px, calc(100% - .9rem));
    max-width: calc(100% - .9rem);
    max-height: calc(100% - .9rem);
    font-size: 10px;
  }
  .loading-container .loading-resource-heading { min-height: 36px; padding: .45rem .6rem; }
  .loading-container .loading-resource-body { padding: .55rem .6rem 1.15rem; }
  .loading-container .loading-resource-panel.is-collapsed { height: auto; }
}

.absolute-container {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 6px;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>

<style lang="scss">
.ending-overlay {
  position: absolute;
  inset: 0;
  z-index: 2147483647;
  overflow: hidden;
  pointer-events: all;
  background: rgba(8, 10, 12, 0.28);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.ending-content {
  position: absolute;
  right: 4%;
  bottom: 8%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(12px, 1.8vw, 28px);
  width: min(78%, 1100px);
  pointer-events: none;
}
.ending-label {
  flex: 0 1 auto;
  min-width: 0;
  max-width: calc(100% - min(12vw, 18vh) - clamp(12px, 1.8vw, 28px));
  color: #fff;
  font-size: clamp(22px, 3.1vw, 54px);
  line-height: 1.25;
  font-weight: 800;
  text-align: right;
  overflow-wrap: anywhere;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.5);
}
.ending-stamp {
  position: relative;
  flex: 0 0 min(12vw, 18vh);
  width: min(12vw, 18vh);
  max-width: 150px;
  height: auto;
  object-fit: contain;
  opacity: 0;
  pointer-events: none;
}
</style>
