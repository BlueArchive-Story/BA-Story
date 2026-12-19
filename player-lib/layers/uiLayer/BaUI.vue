<script lang="ts" setup>
import eventBus from "@/eventBus";
import { storyHandler } from "@/index";
import { usePlayerStore } from "@/stores";
import gsap from "gsap";
import { computed, onMounted, onUnmounted, provide, ref, toRef, watch } from "vue";
import BaChatLog from "./components/BaChatLog/BaChatLog.vue";
import BaPlayerSettingDialog from "./components/BaPlayerSetting/BaPlayerSettingDialog.vue";
import BaDialog from "./components/BaDialog.vue";
import BaSelector from "./components/BaSelector.vue";
import BaButton from "@/layers/uiLayer/components/BaButton.vue";
import { ShowOption } from "@/types/events";
import { Language, StorySummary } from "@/types/store";
import { useThrottleFn } from "@vueuse/core";
import "./userInteract";
import { useUiState } from "@/stores/state";
import { getPlayerUiFontSize, getUiI18n } from "./utils";

const publicAssetBase = import.meta.env.BASE_URL;
const showSummary = ref(false);
const showStoryLog = ref(false);
const showSetting = ref(false);
const { autoMode } = useUiState();
const showMenu = ref(false);
const forceShowMenu = ref(false);
const showSubMenu = ref(false);
const disableMenuButton = ref(false);
const hideAllUI = ref(false);
const uiHidden = ref(false);
const isVideoPlaying = ref(false);
const handleVideoStart = () => {
  isVideoPlaying.value = true;
  showSubMenu.value = false;
  forceShowMenu.value = false;
  showMenu.value = false;
  clearTimeout(btnMenuTimer);
};
const handleVideoDone = () => {
  isVideoPlaying.value = false;
};
eventBus.on("popupVideo", handleVideoStart);
eventBus.on("popupVideoDone", handleVideoDone);

let props = defineProps<{
  storySummary: StorySummary;
  height: number;
  width: number;
  fullScreen: boolean;
  language: Language;
  voiceLanguage?: string;
}>();

provide("language", toRef(props, "language"));
provide("voiceLanguage", toRef(props, "voiceLanguage"));

const selectOptions = ref<ShowOption[]>([]);

const overrideTextContainer = computed(() =>
  [
    !showSubMenu.value,
    !showSummary.value,
    !showStoryLog.value,
    !showSetting.value,
  ].some(it => !it)
);

eventBus.on("hide", () => {
  showSummary.value = false;
  showStoryLog.value = false;
  showMenu.value = false;
  showSetting.value = false;
});
eventBus.on("hideAllUI", () => {
  showSummary.value = false;
  showStoryLog.value = false;
  showMenu.value = false;
  forceShowMenu.value = false;
  showSubMenu.value = false;
  showSetting.value = false;
  selectOptions.value = [];
  hideAllUI.value = true;
  clearTimeout(btnMenuTimer);
});
eventBus.on("showStoryLog", e => {
  if (showSummary.value || showSetting.value) {
    return;
  }
  showStoryLog.value = e;
});
watch(showStoryLog, () => {
  eventBus.emit("isStoryLogShow", showStoryLog.value);
});

function handleUiVisibilityChange(hidden: boolean) {
  uiHidden.value = hidden;
  if (hidden) {
    showSubMenu.value = false;
    clearTimeout(btnMenuTimer);
  }
}
eventBus.on("uiVisibilityChange", handleUiVisibilityChange);
eventBus.on("hidemenu", () => {
  showMenu.value = false;
});
eventBus.on("showmenu", () => {
  if (isVideoPlaying.value) return;
  hideAllUI.value = false;
  showMenu.value = true;
});
eventBus.on("option", e => (selectOptions.value = [...e]));
eventBus.on("next", () => {
  // 如果用跳转之类的事件跳过后, 此时关闭显示 选项
  if (!selectOptions.value.length) return;
  const find = selectOptions.value.find(
    i => i.index === storyHandler.currentStoryIndex
  );
  if (!find) {
    selectOptions.value = [];
  }
});
function handleBtnChatLog() {
  eventBus.emit("playOtherSounds", "select");
  refreshBtnMenuTimer();
  showStoryLog.value = true;
}
function handleBtnSkipSummary() {
  eventBus.emit("playOtherSounds", "select");
  refreshBtnMenuTimer();
  autoMode.value = false;
  showSummary.value = true;
}
function handleSummaryConfirm() {
  showSummary.value = false;
  window.dispatchEvent(new CustomEvent("ba-story-player-exit"));
}
function handleBtnUiHide() {
  eventBus.emit("playOtherSounds", "select");
  eventBus.emit("uiVisibilityChange", true);
}
function handleBtnSetting() {
  eventBus.emit("playOtherSounds", "select");
  refreshBtnMenuTimer();
  showSetting.value = true;
}

// 处理选项
function handleBaSelector(selectionGroup: number) {
  showSubMenu.value = false;
  eventBus.emit("playOtherSounds", "select");
  eventBus.emit("select", selectOptions.value[selectionGroup].SelectionGroup);
  usePlayerStore().updateLogText(selectOptions.value[selectionGroup]);

  selectOptions.value.length = 0;
}

function handleBtnAutoMode() {
  if (isVideoPlaying.value) return;
  autoMode.value = !autoMode.value;
}

// 计时器：当这个计时器到时间时 -- 回调函数会把 hiddenMenu 设置成 true 来影藏菜单
let btnMenuTimer: number;

function handleBtnMenu() {
  if (isVideoPlaying.value) return;
  if (showSubMenu.value) {
    showSubMenu.value = false;
  } else {
    showSubMenu.value = true;
    // 一段时间后自动影藏
    clearInterval(btnMenuTimer);
    btnMenuTimer = window.setTimeout(() => {
      showSubMenu.value = false;
    }, 5555);
  }
}

const handleBtnMenuDebounced = useThrottleFn(handleBtnMenu, 200);

function refreshBtnMenuTimer() {
  if (showSubMenu.value) {
    clearTimeout(btnMenuTimer);
    btnMenuTimer = window.setTimeout(() => {
      showSubMenu.value = false;
    }, 5555);
  }
}

// 子菜单按钮动画
let handleBtnMouseDown = function (ev: Event) {
  gsap.to(ev.currentTarget, {
    duration: 0.15,
    scale: 0.94,
    ease: "power3.out",
    force3D: true,
  });
};
let handleBtnMouseUp = function (ev: Event) {
  gsap.to(ev.currentTarget, {
    duration: 0.3,
    scale: 1,
    force3D: true,
  });
};

// baui em value, 根据height width计算
const bauiem = computed(() => getPlayerUiFontSize(props.width, props.height));

// #86 全屏时 UI 层鼠标不可见
const cursorStyle = ref("auto");
const hideCursorDelay = 3000;
let cursorTimer: number = window.setTimeout(() => {
  cursorStyle.value = "none";
}, hideCursorDelay);

document.addEventListener("mousemove", () => {
  cursorStyle.value = "auto";
  clearTimeout(cursorTimer);
  if (
    !showSummary.value &&
    !showStoryLog.value &&
    !showSetting.value &&
    props.fullScreen
  ) {
    cursorTimer = window.setTimeout(() => {
      cursorStyle.value = "none";
    }, hideCursorDelay);
  }
});

// 点击其他地方关闭子菜单
eventBus.on("click", function () {
  if (showSubMenu.value) {
    showSubMenu.value = false;
    return;
  }
});

// #97 UI层接收到隐藏UI事件后无法操作菜单
const rightTop = ref<HTMLElement | null>();
onMounted(() => {
  if (rightTop.value) {
    const el = rightTop.value;
    let timeout: number | undefined;

    let mouseEnter = function mouseEnter() {
      forceShowMenu.value = true;
    };
    let mouseLeave = function mouseLeave() {
      if (timeout) clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        forceShowMenu.value = false;
        timeout = undefined;
      }, 1800);
    };

    el.addEventListener("mouseover", mouseEnter);
    el.addEventListener("mouseleave", mouseLeave);
    el.addEventListener(
      "click",
      () => {
        mouseEnter();
        mouseLeave();
      },
      { capture: true }
    );
  }
});
onUnmounted(() => {
  eventBus.off("uiVisibilityChange", handleUiVisibilityChange);
  eventBus.off("popupVideo", handleVideoStart);
  eventBus.off("popupVideoDone", handleVideoDone);
});

function getI18n(key: string) {
  return getUiI18n(key, props.language);
}
</script>

<template>
  <div
    class="baui"
    :class="{ 'has-menu': overrideTextContainer, 'video-playing': isVideoPlaying }"
    :style="{ 'font-size': `${bauiem}px`, cursor: cursorStyle }"
    tabindex="0"
  >
    <div
      v-if="!hideAllUI && !uiHidden && !isVideoPlaying"
      class="right-top"
      :style="{ opacity: showMenu || forceShowMenu ? 1 : 0 }"
      ref="rightTop"
    >
      <div class="baui-button-group">
        <BaButton
          @click="handleBtnAutoMode"
          :class="{ 'ba-button-auto': true, activated: autoMode }"
          :disabled="disableMenuButton"
        >
          {{ getI18n("auto") }}
        </BaButton>
        <BaButton
          @click="handleBtnMenuDebounced"
          :class="{ 'ba-button-menu': true, activated: showSubMenu }"
          :disabled="disableMenuButton"
        >
          {{ getI18n("menu") }}
        </BaButton>
      </div>

      <Transition>
        <div class="baui-menu-options" v-if="showSubMenu">
          <button
            class="button-nostyle ba-menu-option"
            @click="handleBtnUiHide"
            @mousedown="handleBtnMouseDown"
            @touchstart="handleBtnMouseDown"
            @touchend="handleBtnMouseUp"
            @mouseup="handleBtnMouseUp"
            @mouseleave="handleBtnMouseUp"
          >
            <img draggable="false" :src="`${publicAssetBase}assets/${uiHidden ? 'Common_UIHide_Icon2.png' : 'Common_UIHide_Icon.png'}`" />
          </button>
          <button
            class="button-nostyle ba-menu-option"
            @click="handleBtnSetting"
            @mousedown="handleBtnMouseDown"
            @touchstart="handleBtnMouseDown"
            @touchend="handleBtnMouseUp"
            @mouseup="handleBtnMouseUp"
            @mouseleave="handleBtnMouseUp"
          >
            <img draggable="false" :src="`${publicAssetBase}assets/Common_Icon_Option.png`" />
          </button>
          <button
            class="button-nostyle ba-menu-option"
            @click="handleBtnChatLog"
            @mousedown="handleBtnMouseDown"
            @touchstart="handleBtnMouseDown"
            @touchend="handleBtnMouseUp"
            @mouseup="handleBtnMouseUp"
            @mouseleave="handleBtnMouseUp"
          >
            <img draggable="false" :src="`${publicAssetBase}assets/Common_Log_Icon.png`" />
          </button>
          <button
            class="button-nostyle ba-menu-option"
            @click="handleBtnSkipSummary"
            @mousedown="handleBtnMouseDown"
            @touchstart="handleBtnMouseDown"
            @touchend="handleBtnMouseUp"
            @mouseup="handleBtnMouseUp"
            @mouseleave="handleBtnMouseUp"
          >
            <img draggable="false" :src="`${publicAssetBase}assets/Common_Skip_Icon.png`" />
          </button>
        </div>
      </Transition>
    </div>

    <BaSelector
      id="ba-story-selector"
      :selection="selectOptions"
      :language="props.language"
      @select="handleBaSelector"
      v-if="selectOptions.length !== 0"
    />

    <BaDialog
      id="ba-story-summary"
      :title="getI18n('summary')"
      v-model:show="showSummary"
      width="51.875%"
      height="75.9103641457%"
    >
      <div class="ba-story-summary-container">
        <h4 class="ba-story-summary-title">{{ storySummary.chapterName }}</h4>
        <p class="ba-story-summary-text">
          {{ storySummary.summary }}
        </p>
        <p class="ba-story-summary-skip-prompt">{{ getI18n("summarySkipPrompt") }}</p>
        <div class="ba-story-summary-button-group">
          <BaButton size="middle" class="button-summary-cancel" @click="showSummary = false">
            <img class="ba-story-summary-button-bg" :src="`${publicAssetBase}assets/Common_Btn_Gray.png`" alt="" draggable="false" />
            <span class="ba-story-summary-button-label">{{ getI18n("summaryCancel") }}</span>
          </BaButton>
          <BaButton size="middle" class="button-summary-confirm" @click="handleSummaryConfirm">
            <img class="ba-story-summary-button-bg" :src="`${publicAssetBase}assets/Common_Btn_Blue.png`" alt="" draggable="false" />
            <span class="ba-story-summary-button-label">{{ getI18n("summaryConfirm") }}</span>
          </BaButton>
        </div>
      </div>
    </BaDialog>

    <BaDialog
      id="ba-story-log"
      :title="getI18n('log')"
      width="min(1080px, 80%)"
      height="min(650px, 86%)"
      v-model:show="showStoryLog"
    >
      <BaChatLog :show="showStoryLog" />
    </BaDialog>

    <BaPlayerSettingDialog
      v-model:show="showSetting"
      :language="props.language"
      :voice-language="props.voiceLanguage || 'jp'"
    />
  </div>
</template>

<style lang="scss" scoped>
// #86 全部元素继承 cursor 属性
* {
  cursor: inherit;
}


.button-nostyle {
  margin: 0;
  border: none;
  background-color: initial;
  padding: 0;
  cursor: pointer;
}

.baui.video-playing .right-top { display: none !important; visibility: hidden !important; pointer-events: none !important; }

.right-top {
  position: absolute;
  top: 0;
  right: 0;
  z-index: $right-top-menu-z-index;
  transition: opacity 0.3s ease-in-out;
  padding: 1.5%;
  user-select: none;
}

.baui {
  // position: absolute;
  // width: 100%;
  // height: 100%;
  // top: 0;
  // overflow: hidden;
  z-index: $ui-layer-z-index;
  font-family: "StoryLocalFont", "Microsoft YaHei", "PingFang SC",
    -apple-system, system-ui, "Segoe UI", Roboto, Ubuntu, Cantarell,
    "Noto Sans", BlinkMacSystemFont, "Helvetica Neue", "Hiragino Sans GB",
    Arial, sans-serif;

  .v-enter-active,
  .v-leave-active {
    transition: opacity 0.2s;
  }

  .v-enter-from,
  .v-leave-to {
    opacity: 0;
  }

  .baui-button-group {
    /* 右上角「自动 / 菜单」按钮尺寸：可直接修改下面两个值进行微调。 */
    --top-action-button-width: 5.2em;
    --top-action-button-height: 2em;

    display: flex;
    flex-direction: row;
    justify-content: right;

    .ba-button {
      cursor: pointer;
      &:hover:enabled {
        background-color: #c7c8c9;
      }
    }

    /* 两个按钮共用尺寸变量：宽度越大越长，高度越小越扁。 */
    :deep(.ba-button-auto),
    :deep(.ba-button-menu) {
      width: var(--top-action-button-width);
      height: var(--top-action-button-height);
      min-width: 0;
      box-sizing: border-box;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
    }

    .ba-button-auto:enabled.activated {
      background: no-repeat right -17% bottom/contain url(../assets/Common_Btn_Normal_Y_S_Pt.webp)
        #efe34b;
    }

    .ba-button-menu:enabled.activated {
      background-color: #707580b1;
      color: #e7e8e9;
    }
  }

  .baui-menu-options {
    $btn-size: 4;
    grid-gap: 0.5em;
    display: grid;
    grid-template-columns: repeat($btn-size, 1fr);
    margin-top: 0.56em;
    margin: 0.5em 0.5em;
    border-radius: 0.375em;
    background-color: rgba(244, 244, 244, 0.6);
    padding: 0.35em 0.6em;
    width: calc(4em * #{$btn-size});
    min-width: 8rem;
    overflow: hidden;

    .ba-menu-option {
      display: block;
      transform: skew(-10deg) scale(0.97);
      transform-origin: center;
      transition: background-color 0.3s ease-out;
      border-radius: 0.1875em;
      background-color: #2c4565;
      padding: 0.25em 0.15em;
      font-size: 1.5em;

      &:hover {
        background-color: #243955;
      }

      img {
        display: block;
        width: 1.5em;
        height: 1.5em;
        max-width: 100%;
        object-fit: contain;
        margin: 0 auto;
        transform: skew(10deg);
      }
    }
  }

  #ba-story-log {
    z-index: $ba-story-summary-z-index;
    color: #32363c;
  }

  #ba-story-summary {
    z-index: $ba-story-log-z-index;
    color: #32363c;

    :deep(.ba-dialog-container) {
      margin-top: -0.3em;
    }

    .ba-story-summary-container {
      display: flex;
      flex-flow: nowrap column;
      padding-top: 0.18em;
      transform: translateY(0.1em);
      position: relative;
      z-index: 1;
      background: transparent;
      height: 100%;
    }

    .ba-story-summary-title {
      flex: 0 0 auto;
      max-width: 100%;
      margin: 0 0 0.12em;
      padding: 0 0.45em;
      transform: none;
      color: #32363c;
      font-weight: bold;
      font-size: 1.2em;
      line-height: 1.22;
      text-align: center;
      white-space: normal;
      overflow: visible;
      text-overflow: clip;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .ba-story-summary-text {
      flex: 0 0 10.35em;
      height: 10.35em;
      box-sizing: border-box;
      margin: 0 1.3em 0;
      min-height: 0;
      border: solid #d1d7dc 2px;
      border-radius: 0.25em;
      background-color: #e6eaed;
      padding: 0.28em 0.55em;
      overflow-y: auto;
      color: #58636b;
      font-size: 0.96em;
      font-weight: 400;
      line-height: 1.35;
    }

    .ba-story-summary-skip-prompt {
      flex: 0 0 auto;
      margin: 1.55em 0 0;
      text-align: center;
      font-size: 0.92em;
      color: #32363c;
    }

    .ba-story-summary-button-group {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 3%;
      width: 85%;
      margin: 1.9em auto 0.58em;

      :deep(.ba-button) {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 48.5%;
        min-width: 0;
        min-height: 0;
        height: auto;
        aspect-ratio: 575 / 176;
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        transform: none;
        background: transparent;
        color: #2d4665;
        cursor: pointer;
        transition: transform 0.15s ease;
      }
      :deep(.ba-story-summary-button-bg) {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: fill;
        pointer-events: none;
      }
      :deep(.ba-story-summary-button-label) {
        position: relative;
        z-index: 1;
        color: #2d4665;
      }
      :deep(.ba-button.button-summary-cancel), :deep(.ba-button.button-summary-cancel:hover), :deep(.ba-button.button-summary-cancel:active),
      :deep(.ba-button.button-summary-confirm), :deep(.ba-button.button-summary-confirm:hover), :deep(.ba-button.button-summary-confirm:active) {
        background: transparent !important;
        color: #2d4665;
        box-shadow: none !important;
      }
    }
  }

}
</style>
