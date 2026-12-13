<script setup lang="ts">
import { computed, provide, ref, toRef } from "vue";
import BaDialog from "@/layers/uiLayer/components/BaDialog.vue";
import BaPlayerSetting from "@/layers/uiLayer/components/BaPlayerSetting/BaPlayerSetting.vue";
import { getUiI18n } from "@/layers/uiLayer/utils";
import type { Language } from "@/types/store";

const props = defineProps<{
  language: Language;
  voiceLanguage: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const language = toRef(props, "language");
const voiceLanguage = toRef(props, "voiceLanguage");
const show = ref(true);
const title = computed(() => getUiI18n("setting", language.value));

provide("language", language);
provide("voiceLanguage", voiceLanguage);

function handleVisibilityChange(value: boolean) {
  show.value = value;
  if (!value) emit("close");
}
</script>

<template>
  <div class="lobby-player-settings-root">
    <BaDialog
      :title="title"
      :show="show"
      width="min(580px, 88vw)"
      height="min(350px, 82dvh)"
      @update:show="handleVisibilityChange"
    >
      <BaPlayerSetting />
    </BaDialog>
  </div>
</template>

<style>
.lobby-player-settings-root {
  position: fixed;
  z-index: 2147483000;
  inset: 0;
  pointer-events: auto;
}

.lobby-player-settings-root .ba-dialog {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.lobby-player-settings-root #ba-player-setting {
  width: 100%;
  color: #32363c;
}
</style>
