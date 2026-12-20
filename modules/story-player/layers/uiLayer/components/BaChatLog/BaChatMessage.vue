<script lang="ts" setup>
import { computed, PropType, ref, watch } from "vue";
import { changeStoryIndex } from "../../userInteract";
import eventBus from "@/eventBus";
import type { LogText } from "@/types/store";
import type { Text } from "@/types/common";

const avatarBG = "./assets/Deco_GachaItemBg.webp";

const props = defineProps({
  deltaY: Number,
  chatMessage: Object as PropType<LogText>,
});
const avatarBGRef = ref<string>(avatarBG);
const displaySegments = computed(() => {
  const segments = props.chatMessage?.segments;
  if (segments?.length) return segments;
  return [{ content: String(props.chatMessage?.text ?? "").replaceAll("#n", "\n"), effects: [] } as Text];
});

function getRubyText(segment: Text) {
  return segment.effects?.find(effect => effect.name === "ruby")?.value?.join("") || "";
}

function replayVoice() {
  const voiceUrl = props.chatMessage?.voiceUrl;
  if (voiceUrl) {
    eventBus.emit("playAudio", { voiceJPUrl: voiceUrl });
  }
}

const bubbleType = ref<"student" | "teacher" | "narration">("student");

// 日志记录拖动功能
const delta = ref(props.deltaY);

watch(
  () => props.deltaY,
  newVal => {
    delta.value = newVal;
  }
);

switch (props.chatMessage?.type) {
  case "character":
    bubbleType.value = "student";
    break;
  case "user":
    bubbleType.value = "teacher";
    break;
  case "none":
    bubbleType.value = "narration";
    break;
  default:
    bubbleType.value = "student";
    break;
}
</script>

<template>
  <div
    :class="['ba-chat-message', bubbleType, { 'has-voice': Boolean(chatMessage?.voiceUrl) }]"
    @click="delta || chatMessage?.voiceUrl ? null : changeStoryIndex(chatMessage?.index)"
  >
    <!-- 设置透明度为0如果没有图片需要显示 -->
    <div
      class="ba-chat-message-avatar-border"
      :style="{ opacity: props.chatMessage?.avatarUrl ? 1 : 0 }"
    >
      <div
        class="ba-chat-message-avatar"
        role="img"
        :style="{
          'background-image':
            'url(' +
            props.chatMessage?.avatarUrl +
            ')' +
            ', url(' +
            avatarBGRef +
            ')',
        }"
      />
    </div>
    <div class="ba-chat-message-bubble">
      <div class="ba-chat-message-bubble-name-bg">
        <div class="ba-chat-message-bubble-text-bg"></div>
        <div class="ba-chat-message-bubble-bg-arrow"></div>
      </div>
      <h4 class="ba-chat-message-name">{{ chatMessage?.name }}</h4>
      <p class="ba-chat-message-text">
        <template v-for="(segment, index) in displaySegments" :key="index">
          <ruby v-if="getRubyText(segment)" class="ba-chat-message-ruby">
            <rb>{{ segment.content }}</rb>
            <rt>{{ getRubyText(segment) }}</rt>
          </ruby>
          <span v-else>{{ segment.content }}</span>
        </template>
      </p>
      <button
        v-if="chatMessage?.voiceUrl"
        class="ba-chat-voice-replay"
        type="button"
        aria-label="重播语音"
        @mousedown.stop
        @click.stop="replayVoice"
      >
        <img :src="'./assets/volume_full.png'" draggable="false" alt="" />
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.ba-chat-message {
  --ba-chat-voice-button-size: 2.5em;
  --ba-chat-voice-icon-size: 1.7em;
  --ba-chat-voice-button-right: 3em;
  --ba-chat-voice-button-offset-y: 0.7em;
  --ba-chat-message-bubble-right-margin: 1.5em;
  --ba-chat-message-text-min-height: 4.5em;
  --ba-chat-message-font-size: 1em;
  --ba-chat-message-line-height: 1.35;
  display: flex;
  position: relative;
  z-index: 0;

  // 学生样式
  &.student > .ba-chat-message-bubble {
    filter: drop-shadow(0 1px 2px #afb7ba);
    color: #373737;
    .ba-chat-message-bubble-name-bg {
      background-color: white;
      .ba-chat-message-bubble-text-bg {
        background: #f0f0f0;
      }
      .ba-chat-message-bubble-bg-arrow {
        transform: translate(calc(-100% + 2px), 2px);
        border-width: 8px 10px 8px 0;
        border-color: transparent #f0f0f0 transparent transparent;
      }
    }
  }
  // 老师样式
  &.teacher > .ba-chat-message-bubble {
    filter: drop-shadow(0 1px 2px #2c3f4a);
    color: #fefefe;
    .ba-chat-message-bubble-name-bg {
      background-color: #426487;
      .ba-chat-message-bubble-text-bg {
        background-color: #334b65;
      }
      .ba-chat-message-bubble-bg-arrow {
        right: -7px;
        left: initial;
        transform: translate(1px, 1px);
        border-width: 8px 0 8px 10px;
        border-color: transparent transparent transparent #334b65;
      }
    }
  }
  // 旁白样式
  &.narration {
    --ba-chat-message-bubble-right-margin: 1.75em;
    filter: drop-shadow(0 1px 2px #2c3f4a);
    .ba-chat-message-avatar-border {
      height: 0;
    }
    .ba-chat-message-bubble {
      margin: 0.5em var(--ba-chat-message-bubble-right-margin) 0.25em 0;
      .ba-chat-message-bubble-name-bg {
        visibility: hidden;
        background-color: #426487;
        height: inherit;
        .ba-chat-message-bubble-text-bg {
          top: 0;
          visibility: visible;
          background-color: #334b65;
        }
        .ba-chat-message-bubble-bg-arrow {
          display: none;
        }
      }
      .ba-chat-message-name {
        display: none;
      }
      .ba-chat-message-text {
        min-height: 1em;
        color: #fefefe;
        font-weight: bold;
        text-align: center;
      }
    }
  }
  .ba-chat-message-avatar-border {
    position: relative;
    transform: skewX(-10deg);
    transform-origin: center;
    margin: 1em 1em;
    box-shadow: 0 3px 1px #777, -0.5px 0 1px #888, 0.5px 0 1px #888;
    border: solid #fff 1.3px;
    border-radius: 1em;
    width: 5em;
    height: 4.6875em;
    overflow: hidden;

    .ba-chat-message-avatar {
      position: absolute;
      right: -10%;
      left: -10%;
      transform: skewX(10deg);
      transform-origin: center;
      background-position: center;
      background-size: cover, cover;
      background-repeat: no-repeat;
      height: 100%;
    }
  }
  .ba-chat-message-bubble {
    position: relative;
    align-self: center;
    flex: 1;
    margin: 0.5em var(--ba-chat-message-bubble-right-margin) 0.25em 0;

    .ba-chat-message-bubble-name-bg {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      transform: skewX(-10deg);
      z-index: -2;
      border-radius: 0.3125em;

      .ba-chat-message-bubble-text-bg {
        position: absolute;
        top: 1.95em;
        right: 0;
        bottom: 0;
        left: 0;
        z-index: -1;
        border-radius: 0.3125em;
      }
    }
    // 小箭头
    .ba-chat-message-bubble-bg-arrow {
      display: block;
      position: absolute;
      top: 1.95em;
      left: 0;
      z-index: -3;
      border-style: solid;

      border-color: transparent #f5f5f5 transparent transparent;
      width: 0;
      height: 0;
      content: "";
    }

    .ba-chat-message-name {
      margin: 0.25em 1.5em;
      min-height: 1.4em;
    }

    .ba-chat-message-text {
      margin: 0.35em 1.5em;
      min-height: var(--ba-chat-message-text-min-height);
      font-size: var(--ba-chat-message-font-size);
      line-height: var(--ba-chat-message-line-height);
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
  }
  .ba-chat-message-ruby {
    ruby-position: over;
    ruby-align: center;

    rt {
      font-size: 0.55em;
      line-height: 1;
      font-weight: normal;
    }
  }
  &.has-voice > .ba-chat-message-bubble .ba-chat-message-text {
    padding-right: max(0em, calc(var(--ba-chat-voice-button-size) + var(--ba-chat-voice-button-right) - 2.5em));
  }
  .ba-chat-voice-replay {
    position: absolute;
    top: calc(50% + var(--ba-chat-voice-button-offset-y));
    right: calc(var(--ba-chat-voice-button-right) - var(--ba-chat-message-bubble-right-margin));
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: var(--ba-chat-voice-button-size);
    height: var(--ba-chat-voice-button-size);
    padding: 0;
    transform: translateY(-50%);
    border: 1px solid #d6d6d6;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.38);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    img {
      display: block;
      width: var(--ba-chat-voice-icon-size);
      height: auto;
      object-fit: contain;
      pointer-events: none;
    }
  }
}
</style>
