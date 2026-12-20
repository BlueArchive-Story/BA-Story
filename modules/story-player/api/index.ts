import { getDataDBJson } from "../../../shared/data/database";

/** Excel 表已合并至启动时预加载的 Data DB；这里仅提供兼容现有播放器的读取接口。 */
function getExcel<T = any>(fileName: string): Promise<T> {
  return Promise.resolve().then(() => getDataDBJson<T>(fileName));
}

export const excelApi = {
  getBGNameExcel() { return getExcel("ScenarioBGNameExcel.json"); },
  getCharacterNameExcel() { return getExcel("ScenarioCharacterNameExcel.json"); },
  getBGMExcel() { return getExcel("BGMExcel.json"); },
  getCostumeExcel() { return getExcel("CostumeExcel.json"); },
  getTransitionExcel() { return getExcel("ScenarioTransitionExcel.json"); },
  getBGEffectExcel() { return getExcel("ScenarioBGEffectExcel.json"); },
  getEmotionExcel() { return getExcel("ScenarioCharacterEmotionExcel.json"); },
  getScenarioModeDigestExcel() { return getExcel("ScenarioModeDigestExcel.json"); },
  getVideoExcel() { return getExcel("VideoExcel.json"); },
  getScenarioScript(groupId: number | string) { return getExcel(`ScenarioScript/${groupId}.json`); },
};
