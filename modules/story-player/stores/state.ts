import { ref } from "vue";
import type { UiState } from "@/types/state";
import { watchDebounced } from "@vueuse/core";
import { readStorageObject, safeStorage } from "../../../shared/safeStorage.js";

const VolumeKey = "volume";
const PlayingSettingKey = "player";

const saveVolume = readStorageObject(VolumeKey);
const savePlayingSetting = readStorageObject(PlayingSettingKey);

const UiState: UiState = {
  autoMode: ref(false),
  tabActivated: ref(false),
  volume: ref({
    masterVolume: saveVolume.masterVolume ?? 1,
    bgmVolume: saveVolume.bgmVolume ?? 0.3,
    sfxVolume: saveVolume.sfxVolume ?? 1,
    voiceVolume: saveVolume.voiceVolume ?? 1,
  }),
  playing: ref({
    typingSpeed: savePlayingSetting.typingSpeed || 40,
    autoWaitTime: savePlayingSetting.autoWaitTime ?? 1500,
    autoSelectWaitTime: savePlayingSetting.autoSelectWaitTime ?? savePlayingSetting.autoWaitTime ?? 1500,
  }),
};

watchDebounced(() => UiState.volume.value, (cur) => {
  safeStorage.setItem(VolumeKey, JSON.stringify(cur));
}, { debounce: 1000, deep: true });
watchDebounced(() => UiState.playing.value, (cur) => {
  safeStorage.setItem(PlayingSettingKey, JSON.stringify(cur));
}, { debounce: 1000, deep: true });

export function disposeUiState() {
  const saveVolume = readStorageObject(VolumeKey);
  const savePlayingSetting = readStorageObject(PlayingSettingKey);
  UiState.playing.value = {
    typingSpeed: savePlayingSetting.typingSpeed || 40,
    autoWaitTime: savePlayingSetting.autoWaitTime ?? 1500,
    autoSelectWaitTime: savePlayingSetting.autoSelectWaitTime ?? savePlayingSetting.autoWaitTime ?? 1500,
  };
  UiState.volume.value = {
    masterVolume: saveVolume.masterVolume ?? 1,
    bgmVolume: saveVolume.bgmVolume ?? 0.3,
    sfxVolume: saveVolume.sfxVolume ?? 1,
    voiceVolume: saveVolume.voiceVolume ?? 1,
  };
  UiState.autoMode.value = false;
  UiState.tabActivated.value = false;
}

export function useUiState() {
  return UiState;
}