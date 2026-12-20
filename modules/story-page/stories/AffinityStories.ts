import { dataUrl } from "../../../shared/utils.ts";
import { getDataDBJson } from "../../../shared/data/database";
import { AFFINITY_STUDENT_STORY_EPISODES } from "../../../shared/texts/affinitytexts.js";

export type CostumeLanguage = "cn" | "en" | "kr" | "jp" | "tw" | "th";

type ExcelRow = Record<string, unknown>;

export interface CostumeExcelItem {
  CostumeGroupId: number;
  CostumeUniqueId: number;
  DevName: string;
  IsDefault: boolean;
  SpineResourceName: string;
  CampaignCompleteAnimationName: string;
  CampaignFailAnimationName: string;
  CollectionTexturePath: string;
  CollectionBGTexturePath: string;
  CharacterId?: number;
  School?: string;
  Club?: string;
  ScenarioCharacter?: string;
  NameKr?: string;
  NameJp?: string;
  NameCn?: string;
  NameTw?: string;
  NameEn?: string;
  NameTh?: string;
}

/** 好感剧情页面使用的运行时学生视图；原始 Excel 行不会被修改或写回。 */
export type StudentStoryData = CostumeExcelItem;

let costumeExcelRequest: Promise<CostumeExcelItem[]> | null = null;

function isExcelRow(value: unknown): value is ExcelRow {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readExcelRows(path: string): ExcelRow[] {
  const value = getDataDBJson<unknown>(path);
  if (!Array.isArray(value)) throw new Error(`INVALID_${path.replace(/\.json$/i, "").replace(/[^a-z0-9]/gi, "_").toUpperCase()}`);
  return value.filter(isExcelRow);
}

function getNumber(row: ExcelRow | undefined, field: string): number {
  const value = Number(row?.[field]);
  return Number.isSafeInteger(value) ? value : 0;
}

function getString(row: ExcelRow | undefined, field: string): string {
  const value = row?.[field];
  return typeof value === "string" ? value.trim() : "";
}

function groupRowsByNumber(rows: ExcelRow[], field: string): Map<number, ExcelRow[]> {
  const result = new Map<number, ExcelRow[]>();
  for (const row of rows) {
    const id = getNumber(row, field);
    if (id <= 0) continue;
    const group = result.get(id);
    if (group) group.push(row);
    else result.set(id, [row]);
  }
  return result;
}

function getPreferredCharacter(rows: ExcelRow[] | undefined, groupId: number): ExcelRow | undefined {
  if (!rows?.length) return undefined;
  return rows.find(row => getNumber(row, "Id") === groupId)
    || rows.find(row => row.IsPlayableCharacter === true)
    || rows.find(row => row.IsPlayable === true)
    || rows[0];
}

function getPreferredCostume(rows: ExcelRow[] | undefined, characterId: number): ExcelRow | undefined {
  if (!rows?.length) return undefined;
  return rows.find(row => row.IsDefault === true)
    || rows.find(row => getNumber(row, "CostumeUniqueId") === characterId)
    || rows[0];
}

function buildStudentCostumeRows(): CostumeExcelItem[] {
  const characterRows = readExcelRows("CharacterExcel.json");
  const costumeRows = readExcelRows("CostumeExcel.json");
  const localizationRows = readExcelRows("LocalizeEtcExcel.json");
  const charactersByGroup = groupRowsByNumber(characterRows, "CostumeGroupId");
  const costumesByGroup = groupRowsByNumber(costumeRows, "CostumeGroupId");
  const localizationByKey = new Map<number, ExcelRow>();
  for (const row of localizationRows) {
    const key = getNumber(row, "Key");
    if (key > 0 && !localizationByKey.has(key)) localizationByKey.set(key, row);
  }

  // 好感剧情映射的键就是 CostumeGroupId；每个学生仅选一套默认服装，避免同组服装重复显示。
  const groupIds = Object.keys(AFFINITY_STUDENT_STORY_EPISODES).map(Number).filter(id => Number.isSafeInteger(id) && id > 0);
  const result: CostumeExcelItem[] = [];
  const missingCostumeGroups: number[] = [];
  const missingCharacterGroups: number[] = [];
  for (const groupId of groupIds) {
    const character = getPreferredCharacter(charactersByGroup.get(groupId), groupId);
    const characterId = getNumber(character, "Id");
    const costume = getPreferredCostume(costumesByGroup.get(groupId), characterId);
    if (!costume) { missingCostumeGroups.push(groupId); continue; }
    if (!character) missingCharacterGroups.push(groupId);
    const localizeEtcId = getNumber(character, "LocalizeEtcId");
    const localizedName = localizationByKey.get(localizeEtcId);
    const devName = getString(costume, "DevName") || getString(character, "DevName");
    result.push({
      ...costume,
      CostumeGroupId: groupId,
      CostumeUniqueId: getNumber(costume, "CostumeUniqueId"),
      DevName: devName,
      IsDefault: costume.IsDefault === true,
      SpineResourceName: getString(costume, "SpineResourceName"),
      CampaignCompleteAnimationName: getString(costume, "CampaignCompleteAnimationName"),
      CampaignFailAnimationName: getString(costume, "CampaignFailAnimationName"),
      CollectionTexturePath: getString(costume, "CollectionTexturePath"),
      CollectionBGTexturePath: getString(costume, "CollectionBGTexturePath"),
      ...(characterId > 0 ? { CharacterId: characterId } : {}),
      ...(getString(character, "School") ? { School: getString(character, "School") } : {}),
      ...(getString(character, "Club") ? { Club: getString(character, "Club") } : {}),
      ...(getString(character, "ScenarioCharacter") ? { ScenarioCharacter: getString(character, "ScenarioCharacter") } : {}),
      ...(getString(localizedName, "NameKr") ? { NameKr: getString(localizedName, "NameKr") } : {}),
      ...(getString(localizedName, "NameJp") ? { NameJp: getString(localizedName, "NameJp") } : {}),
      ...(getString(localizedName, "NameCn") ? { NameCn: getString(localizedName, "NameCn") } : {}),
      ...(getString(localizedName, "NameTw") ? { NameTw: getString(localizedName, "NameTw") } : {}),
      ...(getString(localizedName, "NameEn") ? { NameEn: getString(localizedName, "NameEn") } : {}),
      ...(getString(localizedName, "NameTh") ? { NameTh: getString(localizedName, "NameTh") } : {}),
    });
  }

  console.info(`[好感剧情] 已关联原始 Excel：Character ${characterRows.length} 行、Costume ${costumeRows.length} 行、LocalizeEtc ${localizationRows.length} 行；生成 ${result.length}/${groupIds.length} 名学生。`);
  if (missingCostumeGroups.length) console.warn(`[好感剧情] CostumeExcel 中缺少这些 CostumeGroupId：${missingCostumeGroups.join(", ")}`);
  if (missingCharacterGroups.length) console.warn(`[好感剧情] CharacterExcel 中缺少这些 CostumeGroupId，名称/学校/社团可能使用回退值：${missingCharacterGroups.join(", ")}`);
  return result;
}

/** 从 Data DB 分别读取官方原始表，并在内存中按 CostumeGroupId / LocalizeEtcId 关联。 */
export function loadCostumeExcel(forceRefresh = false): Promise<CostumeExcelItem[]> {
  if (forceRefresh) costumeExcelRequest = null;
  if (!costumeExcelRequest) costumeExcelRequest = Promise.resolve().then(buildStudentCostumeRows);
  return costumeExcelRequest;
}

const NAME_FIELD_BY_LANGUAGE: Record<CostumeLanguage, keyof CostumeExcelItem> = {
  cn: "NameCn",
  en: "NameEn",
  kr: "NameKr",
  jp: "NameJp",
  tw: "NameTw",
  th: "NameTh",
};

const COLLATOR_BY_LANGUAGE: Record<CostumeLanguage, Intl.Collator> = {
  cn: new Intl.Collator("zh-CN-u-co-pinyin", { usage: "sort", sensitivity: "base", numeric: true }),
  en: new Intl.Collator("en-US", { usage: "sort", sensitivity: "base", numeric: true }),
  kr: new Intl.Collator("ko-KR", { usage: "sort", sensitivity: "base", numeric: true }),
  jp: new Intl.Collator("ja-JP", { usage: "sort", sensitivity: "base", numeric: true }),
  tw: new Intl.Collator("zh-TW-u-co-pinyin", { usage: "sort", sensitivity: "base", numeric: true }),
  th: new Intl.Collator("th-TH", { usage: "sort", sensitivity: "base", numeric: true }),
};

/** 根据当前界面语言读取角色名称；缺少对应字段时回退到其他已维护名称。 */
export function getCostumeDisplayName(costume: CostumeExcelItem, language: CostumeLanguage = "cn"): string {
  const preferredField = NAME_FIELD_BY_LANGUAGE[language] || NAME_FIELD_BY_LANGUAGE.cn;
  const localizedName = costume[preferredField];
  if (typeof localizedName === "string" && localizedName.trim()) return localizedName.trim();
  const fallbackName = [costume.NameCn, costume.NameTw, costume.NameEn, costume.NameJp, costume.NameKr, costume.NameTh, costume.DevName.replace(/_default$/i, "")].find(name => typeof name === "string" && name.trim());
  return fallbackName?.trim() || "";
}

/** 按当前语言的名称首字母排序；名称相同时以完整名称和角色 ID 保持稳定顺序。 */
export function compareCostumeByInitial(left: CostumeExcelItem, right: CostumeExcelItem, language: CostumeLanguage = "cn"): number {
  const collator = COLLATOR_BY_LANGUAGE[language] || COLLATOR_BY_LANGUAGE.cn;
  const leftName = getCostumeDisplayName(left, language).trim();
  const rightName = getCostumeDisplayName(right, language).trim();
  const leftInitial = Array.from(leftName)[0] || "";
  const rightInitial = Array.from(rightName)[0] || "";
  return collator.compare(leftInitial, rightInitial)
    || collator.compare(leftName, rightName)
    || left.CostumeGroupId - right.CostumeGroupId;
}

/** CostumeExcel 的 CollectionTexturePath 是不带扩展名的图片资源路径。 */
export function getCostumeCollectionTextureUrl(path: string): string {
  const normalizedPath = String(path || "").replace(/^\/+/, "").replace(/\.png$/i, "");
  return normalizedPath ? `${dataUrl}/${normalizedPath}.png` : "";
}

/** CostumeExcel 的 CollectionBGTexturePath 是不带扩展名的学生背景资源路径。 */
export function getCostumeCollectionBackgroundUrl(path: string): string {
  const normalizedPath = String(path || "").replace(/^\/+/, "").replace(/\.png$/i, "");
  return normalizedPath ? `${dataUrl}/${normalizedPath}.png` : "";
}
