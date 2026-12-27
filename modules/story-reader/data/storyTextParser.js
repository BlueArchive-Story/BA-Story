import xxhash from "xxhashjs";
import { getResourcesUrl } from "../../../shared/utils.ts";

const TEXT_SUFFIX = { cn: "Cn", en: "En", kr: "Kr", jp: "Jp", tw: "Tw", th: "Th" };
const CHARACTER_SUFFIX = { cn: "CN", en: "EN", kr: "KR", jp: "JP", tw: "TW", th: "TH" };

function cleanText(value, userName = "sensei") {
  return String(value ?? "")
    .replaceAll("[USERNAME]", String(userName || "sensei"))
    .replace(/\[wa:\d+\]/gi, "")
    .replace(/\[n\]/gi, "\n")
    .replaceAll("#n", "\n")
    .replace(/\[-\]/g, "")
    .replace(/\[[0-9a-f]{6}\]/gi, "")
    .replace(/\[(?:\/)?b\]/gi, "")
    .replace(/\[ruby=[^\]]*\]/gi, "")
    .replace(/\[\/ruby\]/gi, "")
    .replace(/\[tooltip=[^\]]*\]/gi, "")
    .replace(/\[\/tooltip\]/gi, "")
    .replace(/\[log=[^\]]*\]/gi, "")
    .replace(/\[\/log\]/gi, "")
    .replace(/\[fontsize=[^\]]*\]/gi, "")
    .trim();
}

function getLocalizedText(unit, language, userName) {
  if (language === "kr") {
    const korean = getKoreanScriptText(unit);
    if (korean) return cleanText(korean, userName);
  }
  const suffix = TEXT_SUFFIX[language] || "Cn";
  const preferred = unit?.[`Text${suffix}`];
  if (typeof preferred === "string" && preferred.trim()) return cleanText(preferred, userName);
  for (const value of [unit?.TextEn, unit?.TextJp]) {
    if (typeof value === "string" && value.trim()) return cleanText(value, userName);
  }
  return "";
}

function getKoreanScriptText(unit) {
  const script = String(unit?.ScriptKr || "");
  const lines = script.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const match = /^#(?:title|place|nextepisode|ending);([\s\S]*)$/i.exec(line);
    if (match?.[1]) return match[1].trim();
    const narration = /^#na;([^;\n]+)(?:;([\s\S]*))?$/i.exec(line);
    if (narration) return (narration[2] || narration[1]).trim();
  }
  for (const line of lines) {
    const dialogue = /^(?!#)[1-5];[^;\n]+;[^;\n]+;([\s\S]+)$/.exec(line);
    if (dialogue?.[1]) return dialogue[1].trim();
  }
  for (const line of lines) {
    const st = /^#st;\[-?\d+,-?\d+\];(?:serial|instant|smooth);\d+;([\s\S]+)$/i.exec(line);
    if (st?.[1]) return st[1].trim();
    const stm = /^#stm;\[0,-?\d+\];(?:serial|instant|smooth);\d+;([\s\S]+)$/i.exec(line);
    if (stm?.[1]) return stm[1].trim();
  }
  const options = lines.filter((line) => /\[n?s\d*]/i.test(line));
  return options.length ? options.join("\n") : "";
}

function hashCharacterName(koreanName) {
  return xxhash.h32(String(koreanName || ""), 0).toNumber() >>> 0;
}

function getSpeakerName(koreanName, characterNames, language, fallback) {
  const record = characterNames?.get(hashCharacterName(koreanName));
  if (!record) return koreanName || fallback;
  const suffix = CHARACTER_SUFFIX[language] || "CN";
  const primary = record[`Name${suffix}`];
  if (typeof primary === "string" && primary.trim()) return primary.trim();
  const japaneseFallback = record.NameJP;
  if (typeof japaneseFallback === "string" && japaneseFallback.trim()) return japaneseFallback.trim();
  return koreanName || fallback;
}

function createLine(speaker, text) {
  const value = String(text || "").trim();
  return value ? { type: "line", speaker, text: value } : null;
}

function splitNextEpisodeTitle(value) {
  const parts = String(value || "").split(/[;；]/).map((part) => part.trim());
  if (parts.length < 2) return { subtitle: "", title: parts[0] || "" };
  return { subtitle: parts.shift() || "", title: parts.join("; ").trim() };
}

function isEpisodeHeaderMetadata(value) {
  const firstPart = String(value || "").split(/[;；]/, 1)[0].trim();
  return /^(?:下一话|下一話|下话|下話|下一集|下集|next\s*episode|第\s*\d+\s*(?:话|話|集|章)|episode\s*\d+)$/i.test(firstPart);
}

function getVoiceUrls(unit) {
  const voices = {};
  if (unit?.VoiceCn) voices.cn = getResourcesUrl("voiceCn", String(unit.VoiceCn));
  if (unit?.VoiceJp) voices.jp = getResourcesUrl("voiceJp", String(unit.VoiceJp));
  if (unit?.VoiceKr) voices.kr = getResourcesUrl("voiceKr", String(unit.VoiceKr));
  return Object.keys(voices).length ? voices : null;
}

/**
 * 解析单个 ScenarioScript content 单元。
 * 角色名完全沿用剧情播放器算法：xxhash.h32(ScriptKr 中的韩文角色名, 0) -> CharacterName -> Name{Language}。
 */
export function parseStoryUnit(unit, { language = "cn", characterNames, labels, userName = "sensei" } = {}) {
  const script = String(unit?.ScriptKr || "");
  if (!script.trim()) return [];
  const lines = script.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const speakerFallback = labels?.unknownSpeaker || "???";
  const narrator = labels?.narrator || "Narration";
  const output = [];
  let selectedSpeaker = "";
  let textKind = "";
  let koreanBody = "";

  for (const line of lines) {
    let match;
    if ((match = /^#title;([\s\S]*)$/i.exec(line))) { textKind = "title"; koreanBody = match[1]; break; }
    if ((match = /^#place;([\s\S]*)$/i.exec(line))) { textKind = "place"; koreanBody = match[1]; break; }
    if ((match = /^#nextepisode;([\s\S]*)$/i.exec(line))) { textKind = "nextEpisode"; koreanBody = match[1]; break; }
    if ((match = /^#ending;([\s\S]*)$/i.exec(line))) { textKind = "narration"; koreanBody = match[1]; break; }
    if ((match = /^#na;([^;\n]+)(?:;([\s\S]*))?$/i.exec(line))) {
      textKind = "dialogue";
      selectedSpeaker = match[2] ? getSpeakerName(match[1], characterNames, language, speakerFallback) : narrator;
      koreanBody = match[2] || match[1];
      break;
    }
    if ((match = /^(?!#)([1-5]);([^;\n]+);([^;\n]+);?([\s\S]*)$/.exec(line))) {
      if (match[4]?.trim()) {
        textKind = "dialogue";
        selectedSpeaker = getSpeakerName(match[2], characterNames, language, speakerFallback);
        koreanBody = match[4];
        break;
      }
    }
    if (/^#st;|^#stm;/i.test(line)) { textKind = "narration"; break; }
    if (/\[n?s\d*]/i.test(line)) { textKind = "option"; }
  }

  if (!textKind) return output;
  let text = getLocalizedText(unit, language, userName);
  if (language === "kr" && koreanBody) text = cleanText(koreanBody, userName);
  if (!text && koreanBody) text = cleanText(koreanBody, userName);
  // Episode title metadata is already rendered in the reader's chapter heading.
  if (textKind === "title") return output;
  // #nextepisode is an end-card, not narration. Its localized text is "small;large".
  if (textKind === "nextEpisode") {
    const nextEpisode = splitNextEpisodeTitle(text || koreanBody);
    if (nextEpisode.title) output.push({ type: "nextEpisode", ...nextEpisode, groupId: unit?.GroupId, selectionGroup: Number(unit?.SelectionGroup) || 0, voiceUrls: null, autoPlayEligible: false });
    return output;
  }
  // Some exports encode the current episode title or "Next episode;..." as ordinary text.
  if (isEpisodeHeaderMetadata(text)) return output;
  if (textKind === "option") {
    const optionLines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    for (const line of optionLines) {
      const option = /^\[n?s(\d*)](.*)$/i.exec(line);
      if (option?.[2]) {
        const parsed = createLine(labels?.option || "Option", cleanText(option[2], userName));
        if (parsed) output.push({ ...parsed, type: "option", optionIndex: Number(option[1]) || output.length + 1 });
      }
    }
    if (!output.length) {
      const parsed = createLine(labels?.option || "Option", text.replace(/^\[n?s\d*]/i, ""));
      if (parsed) output.push({ ...parsed, type: "option", optionIndex: 1 });
    }
    return output.map((line) => ({ ...line, groupId: unit?.GroupId, selectionGroup: Number(unit?.SelectionGroup) || 0, voiceUrls: null }));
  }
  const speaker = textKind === "title" ? (labels?.title || "Title") : textKind === "place" ? (labels?.place || "Location") : selectedSpeaker || narrator;
  const parsed = createLine(speaker, text);
  if (parsed) output.push({ ...parsed, groupId: unit?.GroupId, selectionGroup: Number(unit?.SelectionGroup) || 0, voiceUrls: textKind === "dialogue" ? getVoiceUrls(unit) : null });
  return output;
}

export function buildCharacterNameIndex(rows) {
  const result = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const key = Number(row?.CharacterName) >>> 0;
    if (key && !result.has(key)) result.set(key, row);
  }
  return result;
}
