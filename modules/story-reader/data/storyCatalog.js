import { getLocalizedText } from "../../../shared/texts.js";
import { AFFINITY_STUDENT_STORY_EPISODES } from "../../../shared/texts/affinitytexts.js";
import { EVENT_STORY_PAGES_BY_PAGE, getEventStoryPage } from "../../story-page/stories/EventStories.js";
import { MINI_STORY_PAGES, getMiniStoryPage } from "../../story-page/stories/MiniStories.js";
import { CLUB_STORY_PAGES, getClubStoryPage } from "../../story-page/stories/ClubStories.js";
import { WORK_STORY_PAGES_BY_PAGE, getWorkStoryPage } from "../../story-page/stories/WorkStories.js";
import { loadCostumeExcel, getCostumeDisplayName } from "../../story-page/stories/AffinityStories.ts";
import * as MainStories from "../../story-page/stories/MainStories.js";

const MAIN_EPISODE_GETTERS = {
  "prologue-chapter-1": MainStories.getPrologueEpisodes,
  "main-1-chapter-1": MainStories.getMain1Chapter1Episodes,
  "main-1-chapter-2": MainStories.getMain1Chapter2Episodes,
  "main-1-chapter-3": MainStories.getMain1Chapter3Episodes,
  "main-2-chapter-1": MainStories.getMain2Chapter1Episodes,
  "main-2-chapter-2": MainStories.getMain2Chapter2Episodes,
  "main-3-chapter-1": MainStories.getMain3Chapter1Episodes,
  "main-3-chapter-2": MainStories.getMain3Chapter2Episodes,
  "main-3-chapter-3": MainStories.getMain3Chapter3Episodes,
  "main-3-chapter-4": MainStories.getMain3Chapter4Episodes,
  "main-4-chapter-1": MainStories.getMain4Chapter1Episodes,
  "main-4-chapter-2": MainStories.getMain4Chapter2Episodes,
  "main-5-chapter-1": MainStories.getMain5Chapter1Episodes,
  "main-5-chapter-2": MainStories.getMain5Chapter2Episodes,
  "main-6-chapter-1": MainStories.getMain6Chapter1Episodes,
  "main-6-chapter-2": MainStories.getMain6Chapter2Episodes,
  "main-6-chapter-3": MainStories.getMain6Chapter3Episodes,
  "special-operation-chapter-1": MainStories.getSpecialOperationChapter1Episodes,
  "special-operation-chapter-2": MainStories.getSpecialOperationChapter2Episodes,
  "special-operation-chapter-3": MainStories.getSpecialOperationChapter3Episodes,
  "series2-prologue-chapter-1": MainStories.getSeries2PrologueEpisodes,
  "series2-0-chapter-1": MainStories.getSeries2Main0Chapter1Episodes,
  "series2-1-chapter-1": MainStories.getSeries2Main1Chapter1Episodes,
  "series2-1-chapter-2": MainStories.getSeries2Main1Chapter2Episodes,
  "series2-2-chapter-1": MainStories.getSeries2Main2Chapter1Episodes,
  "series2-special-operation-chapter-1": MainStories.getSeries2SpecialOperationChapter1Episodes,
  "series2-special-operation-chapter-2": MainStories.getSeries2SpecialOperationChapter2Episodes,
  "series2-special-operation-chapter-3": MainStories.getSeries2SpecialOperationChapter3Episodes,
};
const FINAL_EPISODE_GETTERS = {
  "final-chapter-1": MainStories.getFinalVolumeChapter1Episodes,
  "final-chapter-2": MainStories.getFinalVolumeChapter2Episodes,
  "final-chapter-3": MainStories.getFinalVolumeChapter3Episodes,
  "final-chapter-4": MainStories.getFinalVolumeChapter4Episodes,
};
const LANGUAGE_SUFFIX = { cn: "Cn", en: "En", kr: "Kr", jp: "Jp", tw: "Tw", th: "Th" };

function normalizeEpisodes(episodes = []) {
  return (Array.isArray(episodes) ? episodes : []).map((episode, index) => {
    const candidates = Array.isArray(episode?.GroupIds) && episode.GroupIds.length ? episode.GroupIds : [episode?.GroupId];
    const groupIds = candidates.map(Number).filter((id) => Number.isSafeInteger(id) && id > 0);
    return {
      id: String(episode?.id ?? `${episode?.number ?? index + 1}-${groupIds.join("-")}`),
      number: Number(episode?.number) || index + 1,
      title: String(episode?.selectionTitle || episode?.title || episode?.previewTitle || episode?.segments?.[0]?.title || `Episode ${index + 1}`),
      description: String(episode?.description || episode?.previewDescription || ""),
      groupIds,
      segments: Array.isArray(episode?.segments) ? episode.segments : [],
      source: episode,
      sourceIndex: index,
    };
  }).filter((episode) => episode.groupIds.length > 0)
    .sort((a, b) => (a.number - b.number) || (a.sourceIndex - b.sourceIndex))
    .map(({ sourceIndex, ...episode }) => episode);
}

function makeStory({ id, category, title, subtitle = "", volume = "", chapter = "", episodes = [], source = null, mainPart = null, mainVolumeId = "", mainVolumeTitle = "", mainVolumeNumber = 0, mainVolumeKind = "standard", mainChapterNumber = 0 }) {
  return {
    id: String(id),
    category,
    title: String(title || ""),
    subtitle: String(subtitle || ""),
    volume: String(volume || ""),
    chapter: String(chapter || ""),
    episodes: normalizeEpisodes(episodes),
    mainPart,
    mainVolumeId: String(mainVolumeId || ""),
    mainVolumeTitle: String(mainVolumeTitle || volume || ""),
    mainVolumeNumber: Number(mainVolumeNumber) || 0,
    mainVolumeKind,
    mainChapterNumber: Number(mainChapterNumber) || 0,
    source,
  };
}

function getMainVolumeKind(volume) {
  if (String(volume?.id || "").includes("prologue")) return "prologue";
  if (String(volume?.id || "").includes("special-operation")) return "special";
  return "standard";
}

function appendMainVolume(target, volume, language, partNumber) {
  for (const chapter of volume.chapters || []) {
    const getter = MAIN_EPISODE_GETTERS[chapter.id];
    const episodes = getter ? getter(language) : [];
    target.push(makeStory({
      id: `main:${chapter.id}`,
      category: "main",
      title: chapter.title || volume.title,
      subtitle: chapter.description || volume.description,
      volume: volume.title,
      chapter: chapter.title || "",
      episodes,
      mainPart: partNumber,
      mainVolumeId: volume.id,
      mainVolumeTitle: volume.title,
      mainVolumeNumber: volume.number,
      mainVolumeKind: getMainVolumeKind(volume),
      mainChapterNumber: chapter.number,
      source: { volume, chapter, partNumber },
    }));
  }
}

function appendPageStories(target, pages, pageGetter, category, language) {
  for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
    const stories = pageGetter(pageIndex, language) || [];
    for (const story of stories) {
      target.push(makeStory({
        id: `${category}:${story.id}`,
        category,
        title: story.title,
        subtitle: story.description,
        volume: "",
        chapter: "",
        episodes: story.episodes || [],
        source: story,
      }));
    }
  }
}

function buildMainStories(language) {
  const result = [];
  // 第一部：第一部序章、Vol.1～特别行动篇，之后接 Final（十字神名篇）。
  const partOneVolumes = MainStories.getMainStoryVolumes(language, 1);
  for (const volume of partOneVolumes) appendMainVolume(result, volume, language, 1);
  const finalVolume = MainStories.getFinalStoryVolume(language);
  for (const chapter of finalVolume.chapters || []) {
    const getter = FINAL_EPISODE_GETTERS[chapter.id];
    result.push(makeStory({
      id: `main:${chapter.id}`,
      category: "main",
      title: chapter.title || finalVolume.title,
      subtitle: chapter.description || finalVolume.description,
      volume: finalVolume.title,
      chapter: chapter.title || "",
      episodes: getter ? getter(language) : [],
      mainPart: 1,
      mainVolumeId: String(finalVolume.id),
      mainVolumeTitle: finalVolume.title,
      mainVolumeNumber: finalVolume.number,
      mainVolumeKind: "final",
      mainChapterNumber: chapter.number,
      source: { volume: finalVolume, chapter, partNumber: 1 },
    }));
  }
  // 第二部序章独立归属第二部，不能与第一部序章合并。
  const partTwoVolumes = MainStories.getMainStoryVolumes(language, 2);
  for (const volume of partTwoVolumes) appendMainVolume(result, volume, language, 2);
  return result;
}

async function buildAffinityStories(language) {
  const students = await loadCostumeExcel();
  return students.map((student) => {
    const episodes = AFFINITY_STUDENT_STORY_EPISODES[String(student.CostumeGroupId)] || [];
    const localizedEpisodes = episodes.map((episode) => ({
      ...episode,
      title: getLocalizedText(episode.key, language),
      description: getLocalizedText(episode.descriptionKey, language),
      GroupId: episode.GroupId,
    }));
    const studentName = getCostumeDisplayName(student, language);
    const school = student.School || "";
    return makeStory({
      id: `affinity:${student.CostumeGroupId}`,
      category: "affinity",
      title: studentName || student.DevName,
      subtitle: [school, student.Club || ""].filter(Boolean).join(" · "),
      episodes: localizedEpisodes,
      source: student,
    });
  }).filter((story) => story.episodes.length > 0);
}

/** 统一汇总播放器当前已接入的全部剧情类型，阅读器直接复用现有剧情表与 GroupId 映射。 */
export async function buildStoryCatalog(language = "cn") {
  const lang = LANGUAGE_SUFFIX[language] ? language : "cn";
  const stories = buildMainStories(lang);
  appendPageStories(stories, EVENT_STORY_PAGES_BY_PAGE, getEventStoryPage, "event", lang);
  appendPageStories(stories, MINI_STORY_PAGES, getMiniStoryPage, "mini", lang);
  appendPageStories(stories, CLUB_STORY_PAGES, getClubStoryPage, "club", lang);
  appendPageStories(stories, WORK_STORY_PAGES_BY_PAGE, getWorkStoryPage, "work", lang);
  const affinityStories = await buildAffinityStories(lang);
  stories.push(...affinityStories);
  return stories.filter((story) => story.title && story.episodes.length > 0);
}
