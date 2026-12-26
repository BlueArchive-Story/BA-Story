<script setup lang="ts">
import { safeStorage } from "../../../../../../shared/safeStorage.js";
import { ElInputNumber, ElRadio, ElRadioGroup } from "element-plus";
import { computed, inject, ref, watch, type Ref } from "vue";
import { getUiI18n } from "../../utils";
import { useUiState } from "@/stores/state";
import { Language } from "@/types/store";

const language = inject<Ref<Language>>("language", ref("Cn" as Language));
const injectedVoiceLanguage = inject<Ref<string | undefined>>("voiceLanguage", ref("jp"));
const voiceLanguage = ref(injectedVoiceLanguage.value || "jp");

watch(injectedVoiceLanguage, value => {
  const next = value || "jp";
  if (voiceLanguage.value !== next) voiceLanguage.value = next;
});

watch(voiceLanguage, value => {
  const next = ["cn", "jp", "kr"].includes(value) ? value : "jp";
  try {
    safeStorage.setItem("ba-story-voice-language", next);
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("ba-story-voice-language-change", { detail: next }));
  }
});

defineOptions({
  name: "BaPlayerSettingPlaying",
});

type SpeedOption = 20 | 40 | 60 | "custom";
type WaitOption = 1000 | 1500 | 2500 | 3500 | "custom";

const state = useUiState();
const reserveValue: SpeedOption[] = [20, 40, 60];
const waitOptions: Exclude<WaitOption, "custom">[] = [1000, 1500, 2500, 3500];
const typingSpeed = ref(Number(state.playing.value.typingSpeed) || 40);
const selected = ref<SpeedOption>(
  reserveValue.includes(typingSpeed.value as SpeedOption)
    ? (typingSpeed.value as SpeedOption)
    : "custom"
);
const normalizeAutoWaitTime = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 1500;
  return Math.min(60000, Math.max(100, Math.round(numeric)));
};
const autoWaitTime = ref(normalizeAutoWaitTime(state.playing.value.autoWaitTime));
const selectedAutoWait = ref<WaitOption>(
  waitOptions.includes(autoWaitTime.value as Exclude<WaitOption, "custom">)
    ? (autoWaitTime.value as Exclude<WaitOption, "custom">)
    : "custom"
);
const autoSelectWaitTime = ref(normalizeAutoWaitTime(state.playing.value.autoSelectWaitTime));
const selectedAutoSelectWait = ref<WaitOption>(
  waitOptions.includes(autoSelectWaitTime.value as Exclude<WaitOption, "custom">)
    ? (autoSelectWaitTime.value as Exclude<WaitOption, "custom">)
    : "custom"
);
const speedCustomTips = computed(() => getUiI18n("playing-custom-setting-millisecond", language.value).split("\n"));
const waitCustomTips = computed(() => getUiI18n("playing-wait-custom-millisecond", language.value).split("\n"));

watch(
  () => selected.value,
  value => {
    if (value !== "custom") typingSpeed.value = value;
  }
);

watch(
  () => selectedAutoWait.value,
  value => {
    if (value !== "custom") autoWaitTime.value = value;
  }
);

watch(
  () => autoWaitTime.value,
  value => {
    state.playing.value.autoWaitTime = normalizeAutoWaitTime(value);
  }
);

watch(
  () => selectedAutoSelectWait.value,
  value => {
    if (value !== "custom") autoSelectWaitTime.value = value;
  }
);

watch(
  () => autoSelectWaitTime.value,
  value => {
    state.playing.value.autoSelectWaitTime = normalizeAutoWaitTime(value);
  }
);

watch(
  () => typingSpeed.value,
  value => {
    state.playing.value.typingSpeed = Math.max(5, Number(value) || 5);
  }
);
</script>

<template>
  <div class="ba-setting-section">
    <div class="title">{{ getUiI18n("voice-setting-title", language) }}</div>
    <div class="divider" />
    <p class="desc">{{ getUiI18n("voice-setting-desc", language) }}</p>
    <ElRadioGroup v-model="voiceLanguage" class="options">
      <ElRadio value="cn">{{ getUiI18n("voice-cn", language) }}</ElRadio>
      <ElRadio value="jp">{{ getUiI18n("voice-jp", language) }}</ElRadio>
      <ElRadio value="kr">{{ getUiI18n("voice-kr", language) }}</ElRadio>
    </ElRadioGroup>
    <div class="divider" />
    <div class="title">{{ getUiI18n("playing-speed", language) }}</div>
    <div class="divider" />
    <p class="desc">{{ getUiI18n("playing-speed-desc", language) }}</p>
    <ElRadioGroup v-model="selected" class="options">
      <ElRadio :value="60">{{ getUiI18n("playing-speed-slow", language) }}</ElRadio>
      <ElRadio :value="40">{{ getUiI18n("playing-speed-normal", language) }}</ElRadio>
      <ElRadio :value="20">{{ getUiI18n("playing-speed-fast", language) }}</ElRadio>
      <ElRadio value="custom">{{ getUiI18n("playing-custom-setting", language) }}</ElRadio>
    </ElRadioGroup>
    <div v-if="selected === 'custom'" class="custom-row">
      <span>{{ speedCustomTips[0] || "" }}</span>
      <ElInputNumber v-model="typingSpeed" class="custom-input" :max="500" :min="5" size="small" />
      <span>{{ speedCustomTips[1] || "" }}</span>
    </div>
    <div class="divider" />
    <div class="title">{{ getUiI18n("playing-auto-wait-title", language) }}</div>
    <div class="divider" />
    <p class="desc">{{ getUiI18n("playing-auto-wait-desc", language) }}</p>
    <ElRadioGroup v-model="selectedAutoWait" class="options">
      <ElRadio :value="1000">{{ getUiI18n("playing-wait-fast", language) }}</ElRadio>
      <ElRadio :value="1500">{{ getUiI18n("playing-wait-normal", language) }}</ElRadio>
      <ElRadio :value="2500">{{ getUiI18n("playing-wait-slow", language) }}</ElRadio>
      <ElRadio :value="3500">{{ getUiI18n("playing-wait-slowest", language) }}</ElRadio>
      <ElRadio value="custom">{{ getUiI18n("playing-wait-custom-setting", language) }}</ElRadio>
    </ElRadioGroup>
    <div v-if="selectedAutoWait === 'custom'" class="custom-row">
      <span>{{ waitCustomTips[0] || "" }}</span>
      <ElInputNumber v-model="autoWaitTime" class="custom-input" :max="60000" :min="100" :step="100" size="small" />
      <span>{{ waitCustomTips[1] || "" }}</span>
    </div>
    <div class="divider" />
    <div class="title">{{ getUiI18n("playing-auto-select-title", language) }}</div>
    <div class="divider" />
    <p class="desc">{{ getUiI18n("playing-auto-select-desc", language) }}</p>
    <ElRadioGroup v-model="selectedAutoSelectWait" class="options">
      <ElRadio :value="1000">{{ getUiI18n("playing-wait-fast", language) }}</ElRadio>
      <ElRadio :value="1500">{{ getUiI18n("playing-wait-normal", language) }}</ElRadio>
      <ElRadio :value="2500">{{ getUiI18n("playing-wait-slow", language) }}</ElRadio>
      <ElRadio :value="3500">{{ getUiI18n("playing-wait-slowest", language) }}</ElRadio>
      <ElRadio value="custom">{{ getUiI18n("playing-wait-custom-setting", language) }}</ElRadio>
    </ElRadioGroup>
    <div v-if="selectedAutoSelectWait === 'custom'" class="custom-row">
      <span>{{ waitCustomTips[0] || "" }}</span>
      <ElInputNumber v-model="autoSelectWaitTime" class="custom-input" :max="60000" :min="100" :step="100" size="small" />
      <span>{{ waitCustomTips[1] || "" }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
$radio-size: 16px;

.ba-setting-section {
  max-height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: 3px;
  background: white;
  padding: 14px 16px 16px;
  font-size: 14px;
}
.title {
  position: relative;
  margin: 0 0 0 8px;
  color: #2b3648;
  font-weight: bold;
  line-height: 20px;
  &::before {
    position: absolute;
    top: 2px;
    left: -8px;
    border-radius: 1.5px;
    background: #5ed2ff;
    width: 3px;
    height: 16px;
    content: "";
  }
}
.divider {
  margin: 10px 0;
  background-image: repeating-linear-gradient(
    to right,
    #c8c8c8 0,
    #c8c8c8 4px,
    transparent 4px,
    transparent 8px
  );
  height: 1px;
}
.desc {
  margin: 0 0 14px;
  color: #7a8799;
  font-size: 13px;
  line-height: 1.45;
}
.options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 20px;
  :deep(.el-radio) {
    margin-right: 0;
    height: auto;
    .el-radio__label {
      padding-left: 6px;
      color: #c0c4cc;
      font-size: 14px;
    }
    &.is-checked .el-radio__label {
      color: #2b3648;
    }
  }
  :deep(.el-radio__input .el-radio__inner) {
    border: 1px solid #c8c8c8;
    background: transparent;
    width: $radio-size;
    height: $radio-size;
    &::after {
      display: none;
    }
  }
  :deep(.el-radio__input.is-checked .el-radio__inner) {
    border: none;
    box-shadow: none;
    background: url("../assets/slider_point.png") center / contain no-repeat;
    background-color: transparent;
  }
}
.custom-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  color: #4a5568;
  line-height: 24px;
}
.custom-input {
  width: 100px;
}
</style>
