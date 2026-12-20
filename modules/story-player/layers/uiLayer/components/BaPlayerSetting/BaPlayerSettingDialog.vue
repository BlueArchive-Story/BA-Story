<script setup lang="ts">
import { computed, provide, toRef } from "vue";
import BaDialog from "../BaDialog.vue";
import BaPlayerSetting from "./BaPlayerSetting.vue";
import { getUiI18n } from "../../utils";
import type { Language } from "@/types/store";

const props = withDefaults(defineProps<{
  show: boolean;
  language: Language;
  voiceLanguage?: string;
}>(), {
  voiceLanguage: "jp",
});

const emit = defineEmits<{
  (ev: "update:show", value: boolean): void;
  (ev: "after-leave"): void;
}>();

const language = toRef(props, "language");
const voiceLanguage = toRef(props, "voiceLanguage");
const title = computed(() => getUiI18n("setting", language.value));

provide("language", language);
provide("voiceLanguage", voiceLanguage);
</script>

<template>
  <BaDialog
    id="ba-player-setting"
    :title="title"
    :show="show"
    width="min(580px, 80%)"
    height="min(350px, 86%)"
    @update:show="emit('update:show', $event)"
    @after-leave="emit('after-leave')"
  >
    <BaPlayerSetting />
  </BaDialog>
</template>

<style scoped lang="scss">
#ba-player-setting {
  z-index: $ba-player-setting-z-index;
  color: #32363c;
}
</style>
