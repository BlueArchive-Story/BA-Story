<script lang="ts" setup>
import eventBus from "@/eventBus";

const publicAssetBase = import.meta.env.BASE_URL;

const props = defineProps({
  width: {
    type: String,
    default: "min(520px, 80%)",
  },
  height: {
    type: String,
    default: "min(400px, 70%)",
  },
  title: String,
  show: Boolean,
  showAnimation: Boolean, // 当对话框出现时是否展示动画
});

const emit = defineEmits<{
  (ev: "update:show", event: boolean): void;
  (ev: "after-leave"): void;
}>();

function handleClose() {
  emit("update:show", false);
  eventBus.emit("playOtherSounds", "back");
}

// 对话框缓入动画
</script>

<template>
  <Transition name="dialog" @after-leave="emit('after-leave')">
    <div class="ba-dialog" v-if="show" @mousedown.self="handleClose">
      <div
        class="ba-dialog-container"
        :style="{ width: props.width, height: props.height }"
      >
        <div class="ba-dialog-header">
          <img
            class="ba-dialog-deco-top-left"
            :src="`${publicAssetBase}assets/Popup_Img_Deco_2.png`"
            alt=""
            aria-hidden="true"
            draggable="false"
          />
          <h3 class="ba-dialog-title">
            <span>{{ title }}</span>
          </h3>
          <button class="ba-dialog-close button-nostyle" @click="handleClose">
            <i style="user-select: none">
              <img
                :src="'./assets/close.svg'"
                alt="close dialog"
                style="width: 1em; height: 1em; vertical-align: -0.15em"
              />
            </i>
          </button>
        </div>
        <div class="ba-dialog-content-wrapper">
          <img
            class="ba-dialog-deco-bottom-right"
            :src="`${publicAssetBase}assets/Popup_Img_Deco_1.png`"
            alt=""
            aria-hidden="true"
            draggable="false"
          />
          <div class="ba-dialog-content">
            <slot></slot>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style lang="scss" scoped>
.pseudo-fullscreen {
  .ba-dialog {
    width: 100vh;
    width: 100dvh;
    height: 100vw;
    height: 100dvw;
  }
}

.ba-dialog {
  display: flex;
  position: absolute;
  justify-content: center;
  align-items: center;
  background: rgba(63, 63, 63, 0.4);
  width: 100%;
  height: 100%;

  &.dialog-enter-active .ba-dialog-container,
  &.dialog-leave-active .ba-dialog-container {
    transition: transform 0.3s ease-out;
  }

  &.dialog-enter-from .ba-dialog-container,
  &.dialog-leave-to .ba-dialog-container {
    transform: translateY(40%);
  }

  .ba-dialog-container {
    display: flex;
    position: absolute;
    flex-flow: nowrap column;
    transition: transform 0.3s ease-in;
    box-shadow: rgb(56, 56, 56) 0 2px 2px 1px;
    border-radius: 0.625em;
    background-color: #f0f0f0;
    overflow: hidden;

    .ba-dialog-header {
      position: relative;
      flex: 0 0 auto;
      box-shadow: #d1d8da 0 1px 2px 0px;
      background: #fff;
      overflow: hidden;

      .ba-dialog-deco-top-left {
        position: absolute;
        z-index: 1;
        top: 0;
        left: 0;
        width: auto;
        height: 100%;
        max-width: 46%;
        object-fit: contain;
        object-position: left center;
        pointer-events: none;
        user-select: none;
      }

      .ba-dialog-title {
        position: relative;
        z-index: 2;
        margin: 0.2em 0.5em 0 0.5em;
        font-weight: bold;
        font-size: 1.6em;
        user-select: none;
        text-align: center;

        span {
          display: inline-block;

          &::after {
            display: block;
            border-radius: 0.1875em;
            background-color: #fbef62;
            width: 100%;
            height: 0.25em;
            content: "";
          }
        }
      }

      .ba-dialog-close {
        display: inline;
        line-height: 1;
        position: absolute;
        top: 50%;
        right: 0;
        transform: translateY(-50%);
        margin: 0;
        margin-right: 1em;
        z-index: 2;
        border: none;
        background-color: initial;
        padding: 0;
        font-weight: bold;
        font-size: 1.5em;
        cursor: pointer;
      }
    }

    .ba-dialog-content-wrapper {
      position: relative;
      flex: 1 1 auto;
      margin-top: 2px;
      min-height: 0;
      overflow: hidden;
      background: linear-gradient(135deg, #fff 0%, #f6fafc 100%);

      .ba-dialog-deco-bottom-right {
        position: absolute;
        z-index: 0;
        right: 0;
        bottom: 0;
        width: min(68%, 420px);
        height: 100%;
        object-fit: contain;
        object-position: right bottom;
        pointer-events: none;
        user-select: none;
      }

      .ba-dialog-content {
        position: relative;
        z-index: 1;
        width: 100%;
        height: 100%;
        min-height: 0;
      }
    }
  }
}
</style>
