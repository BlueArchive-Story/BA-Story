import { getDataDBJson, getDataDBStatus } from "./database";

type ScenarioModeRewardRow = {
  ScenarioModeRewardId: number;
  RewardParcelType: string;
  RewardParcelId: number;
  RewardParcelAmount: number;
  IsDisplayed: boolean;
};

type ResourceRow = Record<string, unknown>;
type LocalizeEtcRow = ResourceRow & {
  Key: number;
  NameCn?: string;
  NameTw?: string;
  NameEn?: string;
  NameJp?: string;
  NameKr?: string;
  NameTh?: string;
  DescriptionCn?: string;
  DescriptionTw?: string;
  DescriptionEn?: string;
  DescriptionJp?: string;
  DescriptionKr?: string;
  DescriptionTh?: string;
};

type RewardResource = {
  type: string;
  id: number;
  localizeEtcId: number;
  rarity: string;
  iconPath: string;
  backgroundPath: string;
  portraitPath: string;
  devName: string;
};

export type StoryScenarioReward = RewardResource & {
  amount: number;
  name: string;
  description: string;
};

// Data DB stores Excel tables at the database root (for example, ItemExcel.json),
// not below an ExcelDB/ directory. Keep these names aligned with memorypack-structures.json.
const TABLE_PATHS = {
  rewards: "ScenarioModeRewardExcel.json",
  currency: "CurrencyExcel.json",
  item: "ItemExcel.json",
  emblem: "EmblemExcel.json",
  character: "CharacterExcel.json",
  costume: "CostumeExcel.json",
  localization: "LocalizeEtcExcel.json",
} as const;

type TableName = keyof typeof TABLE_PATHS;

// Each table is loaded independently. A missing optional table must not hide every reward.
const tableCache = new Map<TableName, ResourceRow[] | null>();
const indexCache = new Map<TableName, Map<number, ResourceRow>>();
const tableLoadReports = new Map<TableName, { path: string; rowCount: number; sampleKeys: string[] } | { path: string; error: string }>();

function getDatabaseStatusForLog(): unknown {
  try { return getDataDBStatus(); }
  catch (error) { return { error: String((error as Error)?.message || error) }; }
}

function loadTable<T extends ResourceRow = ResourceRow>(name: TableName): T[] | null {
  if (tableCache.has(name)) return tableCache.get(name) as T[] | null;

  try {
    const value = getDataDBJson<unknown>(TABLE_PATHS[name]);
    if (!Array.isArray(value)) throw new Error(`表内容不是数组（实际类型：${value === null ? "null" : typeof value}）`);
    const rows = value.filter((row): row is ResourceRow => Boolean(row) && typeof row === "object" && !Array.isArray(row));
    const report = { path: TABLE_PATHS[name], rowCount: rows.length, sampleKeys: Object.keys(rows[0] || {}).slice(0, 24) };
    tableLoadReports.set(name, report);
    tableCache.set(name, rows);
    console.info(`[剧情奖励][DB] 已读取 ${report.path}：${report.rowCount} 行`, report);
    return rows as T[];
  } catch (error) {
    // Keep the failure local to this table. Other resource types can still render.
    const detail = String((error as Error)?.message || error);
    tableLoadReports.set(name, { path: TABLE_PATHS[name], error: detail });
    console.error(`[剧情奖励][DB] 读取失败：${TABLE_PATHS[name]}`, {
      table: name,
      database: getDatabaseStatusForLog(),
      expectedPath: TABLE_PATHS[name],
      detail,
      error,
    });
    tableCache.set(name, null);
    return null;
  }
}

function getField(row: ResourceRow | undefined, ...keys: string[]): unknown {
  if (!row) return undefined;
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function getNumber(row: ResourceRow | undefined, ...keys: string[]): number {
  const value = Number(getField(row, ...keys));
  return Number.isFinite(value) ? value : 0;
}

function getString(row: ResourceRow | undefined, ...keys: string[]): string {
  const value = getField(row, ...keys);
  return typeof value === "string" ? value.trim() : "";
}

function getTableIndex(name: TableName, idFields: string[]): Map<number, ResourceRow> {
  const cached = indexCache.get(name);
  if (cached) return cached;

  const index = new Map<number, ResourceRow>();
  for (const row of loadTable(name) || []) {
    const id = getNumber(row, ...idFields);
    if (id > 0) index.set(id, row);
  }
  indexCache.set(name, index);
  return index;
}

function fallbackResource(type: string, id: number): RewardResource {
  return {
    type,
    id,
    localizeEtcId: 0,
    rarity: "N",
    iconPath: "",
    backgroundPath: "",
    portraitPath: "",
    devName: "",
  };
}

function getRewardResource(type: string, id: number): RewardResource {
  const normalizedType = String(type || "").trim().toLowerCase();

  if (normalizedType === "currency") {
    const row = getTableIndex("currency", ["ID", "Id"]).get(id);
    return row ? {
      ...fallbackResource(type, id),
      localizeEtcId: getNumber(row, "LocalizeEtcId"),
      rarity: getString(row, "Rarity") || "N",
      iconPath: getString(row, "Icon", "IconPath"),
    } : fallbackResource(type, id);
  }

  if (normalizedType === "item") {
    const row = getTableIndex("item", ["Id", "ID"]).get(id);
    return row ? {
      ...fallbackResource(type, id),
      localizeEtcId: getNumber(row, "LocalizeEtcId"),
      rarity: getString(row, "Rarity") || "N",
      iconPath: getString(row, "Icon", "IconPath"),
    } : fallbackResource(type, id);
  }

  if (normalizedType === "emblem") {
    const row = getTableIndex("emblem", ["Id", "ID"]).get(id);
    return row ? {
      ...fallbackResource(type, id),
      localizeEtcId: getNumber(row, "LocalizeEtcId"),
      rarity: getString(row, "Rarity") || "N",
      iconPath: getString(row, "EmblemIconPath", "IconPath", "EmblemIconBGPath"),
      backgroundPath: getString(row, "EmblemBGPathJp", "EmblemBGPathKr"),
    } : fallbackResource(type, id);
  }

  if (normalizedType === "character") {
    const row = getTableIndex("character", ["Id", "ID"]).get(id);
    if (!row) return fallbackResource(type, id);

    const costumeGroupId = getNumber(row, "CostumeGroupId");
    const costumeRows = loadTable("costume") || [];
    const costumes = costumeRows.filter(costume => getNumber(costume, "CostumeGroupId") === costumeGroupId);
    const costume = costumes.find(candidate => candidate.IsDefault === true) || costumes[0];

    return {
      ...fallbackResource(type, id),
      localizeEtcId: getNumber(row, "LocalizeEtcId"),
      rarity: getString(row, "Rarity") || getString(costume, "Rarity") || "N",
      // CostumeExcel keeps the icon/collection textures for the character reward.
      iconPath: getString(costume, "CollectionTexturePath", "TextureDir"),
      portraitPath: getString(costume, "CollectionTexturePath"),
      devName: getString(row, "DevName"),
    };
  }

  return fallbackResource(type, id);
}

function getLocalizedResourceText(localizeEtcId: number, language: string, kind: "Name" | "Description"): string {
  if (!localizeEtcId) return "";
  const row = getTableIndex("localization", ["Key", "ID", "Id"]).get(localizeEtcId) as LocalizeEtcRow | undefined;
  if (!row) return "";
  const suffixByLanguage: Record<string, string> = { cn: "Cn", tw: "Tw", en: "En", jp: "Jp", kr: "Kr", th: "Th" };
  const preferredSuffix = suffixByLanguage[language] || "Jp";
  const suffixes = [...new Set([preferredSuffix, "Cn", "Tw", "En", "Jp", "Kr", "Th"])] as string[];
  for (const suffix of suffixes) {
    const value = row[`${kind}${suffix}` as keyof LocalizeEtcRow];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function getEpisodeGroupIds(episode: Record<string, unknown> | null | undefined): number[] {
  const values = Array.isArray(episode?.GroupIds) && episode.GroupIds.length
    ? episode.GroupIds
    : [episode?.GroupId];
  return [...new Set(values.map(value => Number(value)).filter(value => Number.isSafeInteger(value) && value > 0))];
}

function isDisplayedReward(value: unknown): boolean {
  return value === true || value === 1 || String(value).trim().toLowerCase() === "true";
}

function logRewardResolution(details: {
  episode: Record<string, unknown> | null | undefined;
  groupIds: number[];
  totalRows: number;
  groupRows: ResourceRow[];
  displayedRows: ResourceRow[];
  rewards: StoryScenarioReward[];
  language: string;
}): void {
  const { episode, groupIds, totalRows, groupRows, displayedRows, rewards, language } = details;
  const title = String(episode?.previewTitle || episode?.title || episode?.id || "unknown episode");
  console.groupCollapsed(`[剧情奖励][诊断] ${title} | GroupId=${groupIds.join(",") || "无"} | 最终奖励=${rewards.length}`);
  console.info("episode 对象", episode);
  console.info("Data DB 状态", getDatabaseStatusForLog());
  console.info("奖励表路径 / 行数", TABLE_PATHS.rewards, totalRows);
  console.info("匹配的 GroupId 记录", groupRows.length, groupRows);
  console.info("IsDisplayed 为 true 的记录", displayedRows.length, displayedRows);
  console.info("资源表读取状态", Object.fromEntries(tableLoadReports));
  console.info("最终奖励解析结果", rewards.map(reward => ({
    type: reward.type,
    id: reward.id,
    amount: reward.amount,
    name: reward.name,
    description: reward.description,
    rarity: reward.rarity,
    localizeEtcId: reward.localizeEtcId,
    iconPath: reward.iconPath,
    backgroundPath: reward.backgroundPath,
    portraitPath: reward.portraitPath,
    devName: reward.devName,
    language,
  })));
  if (!groupIds.length) console.warn("当前 episode 未提供有效 GroupId / GroupIds，因此无法匹配奖励。");
  else if (!groupRows.length) console.warn("奖励表中没有匹配这些 GroupId 的记录；请核对 episode.GroupId 与 ScenarioModeRewardId 是否属于同一批 DB。");
  else if (!displayedRows.length) console.warn("存在匹配记录，但 IsDisplayed 全部为 false 或未识别为 true。");
  else if (!rewards.length) console.warn("存在显示奖励记录，但奖励解析结果为空；请检查 RewardParcelType / RewardParcelId / Amount。");
  console.groupEnd();
}

/**
 * Resolve the displayed rewards for an episode. GroupIds are the ScenarioModeRewardId
 * keys; repeated parcels across the episode are merged and their amounts are summed.
 */
export function getStoryScenarioRewards(
  episode: Record<string, unknown> | null | undefined,
  language = "cn",
): StoryScenarioReward[] {
  const groupIds = getEpisodeGroupIds(episode);
  if (!groupIds.length) {
    logRewardResolution({ episode, groupIds, totalRows: 0, groupRows: [], displayedRows: [], rewards: [], language });
    return [];
  }

  const rows = loadTable<ScenarioModeRewardRow>("rewards");
  if (!rows?.length) {
    logRewardResolution({ episode, groupIds, totalRows: rows?.length || 0, groupRows: [], displayedRows: [], rewards: [], language });
    return [];
  }

  const groupIdSet = new Set(groupIds);
  const groupRows = rows.filter(row => groupIdSet.has(Number(row.ScenarioModeRewardId)));
  const displayedRows = groupRows.filter(row => isDisplayedReward(row.IsDisplayed));
  const aggregated = new Map<string, StoryScenarioReward>();

  for (const row of displayedRows) {
    const type = String(row.RewardParcelType || "").trim();
    const id = Number(row.RewardParcelId);
    const amount = Number(row.RewardParcelAmount) || 0;
    if (!type || !Number.isSafeInteger(id) || id <= 0 || amount <= 0) {
      console.warn("[剧情奖励][数据异常] 跳过无效奖励记录：", row);
      continue;
    }

    const resourceKey = `${type.toLowerCase()}:${id}`;
    const existing = aggregated.get(resourceKey);
    if (existing) {
      existing.amount += amount;
      continue;
    }

    const resource = getRewardResource(type, id);
    const name = getLocalizedResourceText(resource.localizeEtcId, language, "Name")
      || resource.devName
      || `${type} #${id}`;
    const description = getLocalizedResourceText(resource.localizeEtcId, language, "Description");
    const reward = { ...resource, amount, name, description };
    aggregated.set(resourceKey, reward);
    if (!resource.iconPath && !resource.backgroundPath && !resource.portraitPath) {
      console.warn("[剧情奖励][资源未匹配] 找不到奖励资源元数据或图标字段：", {
        type, id, resource, resourceTableReports: Object.fromEntries(tableLoadReports),
      });
    }
  }

  const result = [...aggregated.values()];
  logRewardResolution({ episode, groupIds, totalRows: rows.length, groupRows, displayedRows, rewards: result, language });
  return result;
}
