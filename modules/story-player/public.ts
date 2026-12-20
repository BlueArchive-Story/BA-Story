/**
 * Supported integration surface for other frontend modules.
 * Keep implementation paths private to story-player and export only stable contracts here.
 */
export { default as BaStoryPlayer } from "./BaStoryPlayer.vue";
export {
  default as BaPlayerSettingDialog,
} from "./layers/uiLayer/components/BaPlayerSetting/BaPlayerSettingDialog.vue";
export {
  default as BaDialog,
} from "./layers/uiLayer/components/BaDialog.vue";
export {
  default as BaPlayerSetting,
} from "./layers/uiLayer/components/BaPlayerSetting/BaPlayerSetting.vue";
export { getPlayerDesignSize, getPlayerUiFontSize, getUiI18n } from "./layers/uiLayer/utils";
export { loadCharacterSpineForPreview } from "./index";
export {
  Character_Initial_Pivot_Proportion,
  calcCharacterYAndScale,
} from "./layers/characterLayer";
export { useUiState } from "./stores/state";
export type { Language } from "./types/store";
