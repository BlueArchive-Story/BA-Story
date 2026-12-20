<script lang="ts" setup>
import { deepCopyObject } from "../../../../../shared/utils.ts";
import { computed, ref, Ref, watch, onMounted, onBeforeUnmount } from "vue";
import { useUiState } from "@/stores/state";
import { Text } from "@/types/common";
import { ShowOption } from "@/types/events";
import { Language } from "@/types/store";
import { useElementSize } from "@vueuse/core";

// 选项
// const selection = ref<ShowOption[]>([]);
const props = withDefaults(defineProps<{ selection: ShowOption[]; language?: Language }>(), {
  selection: () => [],
  language: "Cn",
});
const emit = defineEmits<{
  (ev: "select", value: number): void;
}>();

const selectionCandidate = ref(-1);
const selectedOption = ref(-1);
const uiState = useUiState();
const autoSelecting = ref(false);
const autoProgress = ref(0);
let autoSelectTimer: ReturnType<typeof setTimeout> | undefined;
let autoProgressFrame = 0;
let autoSelectGeneration = 0;

function clearAutoSelectTimer() {
  if (autoSelectTimer) {
    clearTimeout(autoSelectTimer);
    autoSelectTimer = undefined;
  }
  if (autoProgressFrame) {
    cancelAnimationFrame(autoProgressFrame);
    autoProgressFrame = 0;
  }
  autoSelecting.value = false;
  autoProgress.value = 0;
}

function getAutoSectorPath(progress: number) {
  if (progress <= 0) return "";
  const radius = 9.3;
  const center = 12;
  const angle = Math.min(progress, 0.999999) * Math.PI * 2 - Math.PI / 2;
  const x = center + radius * Math.cos(angle);
  const y = center + radius * Math.sin(angle);
  const largeArc = progress > 0.5 ? 1 : 0;
  return `M ${center} ${center} L ${center} ${center - radius} A ${radius} ${radius} 0 ${largeArc} 1 ${x} ${y} Z`;
}

const autoSectorPath = computed(() => getAutoSectorPath(autoProgress.value));
const autoBadgeLabel = computed(() => props.language === "Cn" ? "自动" : props.language === "Tw" ? "自動" : "Auto");
const publicAssetBase = import.meta.env.BASE_URL;

// 自动选择背景使用横向分段拉伸：左右两端保留原始像素，只拉伸中间区域。
const autoBackgroundWidth = 220;
const autoBackgroundStretchStart = 22;
const autoBackgroundRightCap = 39;
const autoBackgroundImageUrl = `${publicAssetBase}assets/Common_AutoBg.png`;
const autoBackgroundSrc = ref("");

onMounted(() => {
  const sourceImage = new Image();

  sourceImage.onload = () => {
    const sourceWidth = sourceImage.naturalWidth;
    const sourceHeight = sourceImage.naturalHeight;
    const leftWidth = Math.min(autoBackgroundStretchStart, Math.max(0, sourceWidth - 2));
    const rightWidth = Math.min(autoBackgroundRightCap, Math.max(1, sourceWidth - leftWidth - 1));
    const sourceCenterWidth = sourceWidth - leftWidth - rightWidth;
    const targetCenterWidth = autoBackgroundWidth - leftWidth - rightWidth;

    if (sourceCenterWidth <= 0 || targetCenterWidth <= 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = autoBackgroundWidth;
    canvas.height = sourceHeight;

    const context = canvas.getContext("2d");
    if (!context) return;

    const sourceRightX = leftWidth + sourceCenterWidth;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    // 左段：原宽度绘制，不拉伸。
    context.drawImage(
      sourceImage,
      0, 0, leftWidth, sourceHeight,
      0, 0, leftWidth, sourceHeight
    );
    // 中段：仅横向拉伸，高度及上下边缘保持不变。
    context.drawImage(
      sourceImage,
      leftWidth, 0, sourceCenterWidth, sourceHeight,
      leftWidth, 0, targetCenterWidth, sourceHeight
    );
    // 右段：保留箭头尖端和阴影的原始宽度。
    context.drawImage(
      sourceImage,
      sourceRightX, 0, rightWidth, sourceHeight,
      autoBackgroundWidth - rightWidth, 0, rightWidth, sourceHeight
    );

    autoBackgroundSrc.value = canvas.toDataURL("image/png");
  };

  sourceImage.src = autoBackgroundImageUrl;
});

function scheduleAutoSelect() {
  clearAutoSelectTimer();
  const generation = ++autoSelectGeneration;
  if (!uiState.autoMode.value || !props.selection.length) return;
  autoSelecting.value = true;
  autoProgress.value = 0;
  const waitTime = Math.max(100, Number(uiState.playing.value.autoSelectWaitTime) || 1500);
  const startedAt = performance.now();
  const updateProgress = () => {
    if (generation !== autoSelectGeneration || !uiState.autoMode.value || !props.selection.length) return;
    autoProgress.value = Math.min(1, (performance.now() - startedAt) / waitTime);
    if (autoProgress.value < 1) autoProgressFrame = requestAnimationFrame(updateProgress);
  };
  autoProgressFrame = requestAnimationFrame(updateProgress);
  autoSelectTimer = setTimeout(() => {
    if (generation !== autoSelectGeneration || !uiState.autoMode.value || !props.selection.length) return;
    autoSelectTimer = undefined;
    autoProgress.value = 1;
    handleSelect(0);
  }, waitTime);
}

watch(() => [props.selection, uiState.autoMode.value, uiState.playing.value.autoSelectWaitTime], scheduleAutoSelect, { deep: true, immediate: true });
onBeforeUnmount(() => {
  autoSelectGeneration++;
  clearAutoSelectTimer();
});
const isMouseDown = ref(false);
const selectorContainerElement = ref<HTMLElement | null>(null);
const selectorElement = ref<HTMLElement | null>(null);

const { height: selectorContainerHeight } = useElementSize(
  selectorContainerElement as Ref<HTMLElement>
);

const { height: selectorElementHeight } = useElementSize(selectorElement as Ref<HTMLElement>);

const selectorMarginTop = computed(
  () =>
    `${
      Math.max(0, selectorContainerHeight.value - selectorElementHeight.value) *
      0.406
    }px`
);

/**
 * 按钮按下特效
 * @param index 按钮位置
 */
function handleSelectMouseDown(index: number) {
  isMouseDown.value = true;
  selectionCandidate.value = index;
}

function handleMouseUp() {
  isMouseDown.value = false;
}

function handleSelectMouseEnter(index: number) {
  if (isMouseDown.value) {
    selectionCandidate.value = index;
  }
}

/**
 * 按钮松开特效
 */
function handleSelectMouseLeave() {
  if (-1 === selectionCandidate.value) {
    return;
  }
  selectionCandidate.value = -1;
}

/**
 * 选择支按钮被按下
 * @param select 选项
 */
function handleSelect(select: number) {
  autoSelectGeneration++;
  clearAutoSelectTimer();
  selectionCandidate.value = -1;
  selectedOption.value = select;

  setTimeout(() => {
    selectedOption.value = -1;
  }, 375);

  setTimeout(() => {
    // 延后 emit 事件，在选项完全消失后再 emit 出去
    emit("select", select);
  }, 400);
}

const mapSelection = computed(() =>
  props.selection.map(it => ({
    SelectionGroup: it.SelectionGroup,
    text: it.text.map(text => parseTextEffect(text).content).join(""),
  }))
);

/**
 * 处理选项的文字特效
 */
function parseTextEffect(_text: Text) {
  const text = deepCopyObject(_text);
  const effects = text.effects;
  // 注解
  const rt = (
    effects.filter(effect => effect.name === "ruby")[0] || { value: [] }
  ).value.join("");
  const style = effects
    .filter(effect => effect.name !== "ruby")
    .map(effect => {
      const value = effect.value.join("");
      const name = effect.name;
      if (name === "color") {
        return `color: ${value}`;
      }
      return "";
    })
    .join(";");
  if (rt) {
    // eslint-disable-next-line max-len
    text.content = `<span style="${style};" class="ruby" data-content="${rt}"><span class="rb">${text.content}</span><span class="rt">${rt}</span></span>`;
  } else {
    text.content = `<span style="${style};">${text.content}</span>`;
  }
  return text;
}
</script>

<template>
  <div
    class="ba-selector-container"
    ref="selectorContainerElement"
    @mouseup="handleMouseUp"
  >
    <div
      class="ba-selector"
      ref="selectorElement"
      :style="{ marginTop: selectorMarginTop }"
    >
      <!-- 没有发生 DOM 顺序的移动，让 vue 使用就地复用策略提高效率，不需要 key -->
      <!-- eslint-disable vue/require-v-for-key -->
      <div
        v-for="(option, index) in mapSelection"
        @mousedown="handleSelectMouseDown(index)"
        @touchstart="handleSelectMouseDown(index)"
        @touchend="handleSelectMouseLeave"
        @mouseenter="handleSelectMouseEnter(index)"
        @mouseleave="handleSelectMouseLeave"
        @click="handleSelect(index)"
        role="button"
        tabindex="-1"
        class="ba-selector-list"
        :class="{
          activated: index === selectionCandidate,
          selected: index === selectedOption,
        }"
      >
        <div class="ba-selector-item">
          <div v-html="option.text"></div>
        </div>
        <div v-if="index === 0 && autoSelecting" class="auto-select-badge" aria-hidden="true">
          <img v-if="autoBackgroundSrc" class="auto-select-background" :src="autoBackgroundSrc" draggable="false" />
          <span class="auto-select-label">{{ autoBadgeLabel }}</span>
          <svg class="auto-select-indicator" viewBox="0 0 24 24">
            <circle class="auto-select-disc" cx="12" cy="12" r="9.5" />
            <path v-if="autoProgress > 0" class="auto-select-sector" :d="autoSectorPath" />
            <circle class="auto-select-outline" cx="12" cy="12" r="9.5" />
          </svg>
        </div>
      </div>
      <!--eslint-enable vue/require-v-for-key-->
    </div>
  </div>
</template>

<style lang="scss" scoped>
.pseudo-fullscreen {
  .ba-selector-container {
    height: 100vw;
    height: 100dvw;
  }
}

.ba-selector-container {
  display: flex;
  position: absolute;
  flex-direction: column;
  align-items: center;
  z-index: 110;
  width: 100%;
  height: 100%;
  user-select: none;

  .ba-selector {
    $font-size: 1.5em;
    --auto-badge-width: 50px;
    --auto-badge-height: 23px;
    --auto-badge-top: -10px;
    --auto-badge-left: 13px;
    --auto-label-left: 6px;
    --auto-label-top: 50%;
    --auto-label-size: 11px;
    --auto-indicator-right: 5px;
    --auto-indicator-top: 50%;
    --auto-indicator-size: 14px;
    display: flex;
    flex-direction: column;
    gap: 1em;
    width: 80%;
    transform-origin: center center;
    animation: ba-selector-appear 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;

    .ba-selector-list {
      position: relative;
    }

    .ba-selector-item {
      position: relative;
      -webkit-tap-highlight-color: transparent;
      transform: skewX(-10deg);
      transition: all 0.175s ease-in-out;
      cursor: pointer;
      border: 1px solid white;
      border-radius: 4px;
      background: linear-gradient(
          58deg,
          rgba(240, 240, 240, 0.1) 0%,
          rgba(240, 240, 240, 1) 38%,
          rgba(240, 240, 240, 0.1) 100%
        ),
        center / 100% url("../assets/UITex_BGPoliLight_1.svg") rgb(164 216 237)
          no-repeat;
      padding: 0.2em 1em;
      color: #344a6e;
      font-family: "StoryLocalFont", "BA-Story-Font", "Resource Han Rounded CN Bold", "Resource Han Rounded CN Heavy",
        "Resource Han Rounded CN", "Source Han Rounded CN", "Source Han Rounded SC",
        "Gen Jyuu Gothic Bold", "Gen Jyuu Gothic", "Resource Han Rounded CN Medium",
        "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system,
        system-ui, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans",
        BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
      font-weight: bold;
      font-size: max($font-size, 14px);
      text-align: center;

      div {
        transform: skewX(10deg);
      }

      :deep(.ruby) {
        display: inline-block;
        position: relative;
        height: $font-size;
        line-height: $font-size;

        .rb {
          display: inline-block;
          height: $font-size;
          line-height: $font-size;
        }

        .rt {
          position: absolute;
          top: calc(-1 * #{$font-size} * 0.5);
          left: 0;
          width: 100%;
          font-size: calc(#{$font-size} * 0.5);
          line-height: 1;
          text-align: center;
          white-space: nowrap;
        }
      }
    }

    .auto-select-badge {
      display: block;
      position: absolute;
      z-index: 3;
      top: var(--auto-badge-top);
      left: var(--auto-badge-left);
      width: var(--auto-badge-width);
      height: var(--auto-badge-height);
      pointer-events: none;
    }

    .auto-select-background {
      display: block;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .auto-select-label {
      display: block;
      position: absolute;
      top: var(--auto-label-top);
      left: var(--auto-label-left);
      transform: translateY(-50%);
      color: #493711;
      font-size: var(--auto-label-size);
      font-weight: 800;
      line-height: 1;
      white-space: nowrap;
    }

    .auto-select-indicator {
      display: block;
      position: absolute;
      top: var(--auto-indicator-top);
      right: var(--auto-indicator-right);
      width: var(--auto-indicator-size);
      height: var(--auto-indicator-size);
      transform: translateY(-50%);
      overflow: visible;
    }

    .auto-select-disc {
      fill: #24242a;
    }

    .auto-select-sector {
      fill: rgba(255, 255, 255, 0.78);
    }

    .auto-select-outline {
      fill: none;
      stroke: #fff;
      stroke-width: 1.8;
    }
  }
}

.activated {
  .ba-selector-item {
    scale: 0.95;
  }
}

.selected {
  .ba-selector-item {
    scale: 1.1;
    opacity: 0;
  }
}

@keyframes ba-selector-appear {
  0% {
    opacity: 0;
    transform: scale(0.65);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
