<script lang="ts" setup>
import eventBus from "@/eventBus";
import "../../../../../shared/styles/ba-dialog-frame.css";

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
                :src="`${publicAssetBase}assets/close.svg`"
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

