export const READER_PROGRESS_STORAGE_KEY = "ba-story-reader-progress";
export const READER_HISTORY_STORAGE_KEY = "ba-story-reader-history-v1";

export function makeReaderEpisodeProgressKey(storyId, episodeId) {
  return `${encodeURIComponent(String(storyId || ""))}::${encodeURIComponent(String(episodeId || ""))}`;
}

function normalizeProgress(value) {
  if (!value || typeof value !== "object" || !value.storyId || !value.episodeId) return null;
  const pageIndex = Math.max(0, Math.floor(Number(value.pageIndex) || 0));
  const totalPages = Math.max(0, Math.floor(Number(value.totalPages) || 0));
  return {
    storyId: String(value.storyId), episodeId: String(value.episodeId),
    readingMode: value.readingMode === "page" ? "page" : "scroll",
    pageIndex,
    totalPages,
    readPages: Math.max(1, Math.floor(Number(value.readPages) || pageIndex + 1)),
    isCompleted: value.isCompleted === true,
    lineIndex: value.lineIndex !== null && value.lineIndex !== undefined && Number.isInteger(Number(value.lineIndex)) ? Math.max(0, Number(value.lineIndex)) : null,
    lineOffset: Number.isFinite(Number(value.lineOffset)) ? Number(value.lineOffset) : 0,
    scrollTop: Math.max(0, Number(value.scrollTop) || 0),
    scrollRatio: Math.max(0, Math.min(1, Number(value.scrollRatio) || 0)),
    clientHeight: Math.max(0, Number(value.clientHeight) || 0),
    scrollHeight: Math.max(0, Number(value.scrollHeight) || 0),
    updatedAt: Number(value.updatedAt) || 0,
  };
}

export function readReaderProgress() {
  try {
    const raw = localStorage.getItem(READER_PROGRESS_STORAGE_KEY);
    return raw ? normalizeProgress(JSON.parse(raw)) : null;
  } catch { return null; }
}

export function readReaderHistory() {
  let history = {};
  try {
    const raw = localStorage.getItem(READER_HISTORY_STORAGE_KEY);
    const value = raw ? JSON.parse(raw) : null;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      history = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, normalizeProgress(entry)]).filter(([, entry]) => entry));
    }
  } catch {}
  const latest = readReaderProgress();
  if (latest) {
    const key = makeReaderEpisodeProgressKey(latest.storyId, latest.episodeId);
    if (!history[key]) history[key] = latest;
  }
  return history;
}

export function readReaderEpisodeProgress(storyId, episodeId) {
  if (!storyId || !episodeId) return null;
  const key = makeReaderEpisodeProgressKey(storyId, episodeId);
  const history = readReaderHistory();
  if (history[key]) return history[key];
  const latest = readReaderProgress();
  return latest?.storyId === String(storyId) && latest?.episodeId === String(episodeId) ? latest : null;
}

export function writeReaderProgress(progress) {
  const saved = normalizeProgress({ ...progress, updatedAt: Date.now() });
  if (!saved) return null;
  try { localStorage.setItem(READER_PROGRESS_STORAGE_KEY, JSON.stringify(saved)); } catch {}
  try {
    const history = readReaderHistory();
    history[makeReaderEpisodeProgressKey(saved.storyId, saved.episodeId)] = saved;
    const entries = Object.entries(history).sort((a, b) => (Number(a[1]?.updatedAt) || 0) - (Number(b[1]?.updatedAt) || 0));
    const limited = Object.fromEntries(entries.slice(-3000));
    localStorage.setItem(READER_HISTORY_STORAGE_KEY, JSON.stringify(limited));
  } catch {}
  return saved;
}
