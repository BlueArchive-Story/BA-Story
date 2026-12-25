export const READER_PROGRESS_STORAGE_KEY = "ba-story-reader-progress";

export function readReaderProgress() {
  try {
    const raw = localStorage.getItem(READER_PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || !value.storyId || !value.episodeId) return null;
    return {
      storyId: String(value.storyId), episodeId: String(value.episodeId),
      readingMode: value.readingMode === "page" ? "page" : "scroll",
      pageIndex: Math.max(0, Math.floor(Number(value.pageIndex) || 0)),
      lineIndex: value.lineIndex !== null && value.lineIndex !== undefined && Number.isInteger(Number(value.lineIndex)) ? Math.max(0, Number(value.lineIndex)) : null,
      lineOffset: Number.isFinite(Number(value.lineOffset)) ? Number(value.lineOffset) : 0,
      scrollTop: Math.max(0, Number(value.scrollTop) || 0),
      scrollRatio: Math.max(0, Math.min(1, Number(value.scrollRatio) || 0)),
      clientHeight: Math.max(0, Number(value.clientHeight) || 0),
      scrollHeight: Math.max(0, Number(value.scrollHeight) || 0),
      updatedAt: Number(value.updatedAt) || 0,
    };
  } catch { return null; }
}

export function writeReaderProgress(progress) {
  try { localStorage.setItem(READER_PROGRESS_STORAGE_KEY, JSON.stringify({ ...progress, updatedAt: Date.now() })); } catch {}
}
