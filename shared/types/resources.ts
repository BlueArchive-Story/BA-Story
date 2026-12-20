// select：按钮点击音效，back：返回音效
export type OtherSounds = "select" | "bg_underfire" | "back";


export type OtherSoundsUrls = {
  [key in OtherSounds]: string;
};
export type ResourcesTypes =
  | "emotionImg"
  | "emotionSound"
  | "l2dSpine"
  | "spineBgSC"
  | "CharacterVoice"
  | "excel"
  | "bgm"
  | "sound"
  | "voiceJp"
  | "voiceCn"
  | "voiceKr"
  | "characterSpine"
  | "bg"
  | "lobbyBg"
  | "otherSound"
  | "bgEffectImgs"
  | "avatar"
  | "video"
  | "videoSound"
  | "popupImage"
  | "bgEffectSounds"
  | "ui"
  | "scenarioMode"
  | "eventContent"
  | "eventScenario"
  | "scenarioScript"
  | "loadingImage";
