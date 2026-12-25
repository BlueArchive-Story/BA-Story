import { useCallback, useRef, useState } from "react";
import { readReaderProgress } from "../utils/readerProgress.js";

/** Owns the one-time startup resume target and resolves it against the loaded catalog. */
export function useReaderProgress() {
  const [savedAtStartup] = useState(() => readReaderProgress());
  const pendingRestoreRef = useRef(savedAtStartup);
  const catalogInitializedRef = useRef(false);
  const catalogReadyRef = useRef(false);
  const resolveInitialSelection = useCallback((stories) => {
    let selection = null;
    if (!catalogInitializedRef.current) {
      const saved = pendingRestoreRef.current;
      const story = stories.find((item) => item.id === saved?.storyId);
      const episode = story?.episodes.find((item) => item.id === saved?.episodeId);
      if (story && episode) {
        selection = { storyId: story.id, episodeId: episode.id };
      } else {
        pendingRestoreRef.current = null;
        selection = { storyId: stories[0]?.id || "", episodeId: stories[0]?.episodes[0]?.id || "" };
      }
      catalogInitializedRef.current = true;
      catalogReadyRef.current = true;
      return selection;
    }
    catalogReadyRef.current = true;
    return null;
  }, []);
  return { savedAtStartup, pendingRestoreRef, catalogReadyRef, resolveInitialSelection };
}
