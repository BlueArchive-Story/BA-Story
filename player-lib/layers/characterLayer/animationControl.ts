import eventBus from "@/eventBus";
import gsap from "gsap";

type SkipCategory = "emotion" | "characterAction" | "characterMovement";

const activeTimelines = new Map<gsap.core.Timeline, SkipCategory | undefined>();
let skipRequested = false;

function isSkippableCategory(category?: SkipCategory) {
  return (
    category === "emotion" ||
    category === "characterAction" ||
    category === "characterMovement"
  );
}

export function resetCharacterAnimationSkip() {
  skipRequested = false;
}

function skipActiveTimelines() {
  skipRequested = true;
  for (const [timeline, category] of activeTimelines) {
    if (!isSkippableCategory(category)) continue;
    try {
      timeline.totalProgress(1);
    } catch {}
  }
}

export function initAnimationControl() {
  skipRequested = false;
  eventBus.off("skipCharacterAnimations", skipActiveTimelines);
  eventBus.on("skipCharacterAnimations", skipActiveTimelines);
}

export function disposeAnimationControl() {
  skipRequested = false;
  eventBus.off("skipCharacterAnimations", skipActiveTimelines);
  for (const timeline of activeTimelines.keys()) {
    try {
      timeline.kill();
    } catch {}
  }
  activeTimelines.clear();
}

export function waitForTimeline(
  timeline: gsap.core.Timeline,
  onComplete?: () => unknown,
  category?: SkipCategory
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    activeTimelines.set(timeline, category);
    timeline
      .then(() => {
        activeTimelines.delete(timeline);
        try {
          onComplete?.();
          resolve();
        } catch (error) {
          reject(error);
        }
      })
      .catch((error: unknown) => {
        activeTimelines.delete(timeline);
        reject(error);
      });
    if (skipRequested && isSkippableCategory(category)) {
      try {
        timeline.totalProgress(1);
      } catch {}
      if (category === "emotion") {
        eventBus.emit("skipCharacterAnimations");
      }
    }
  });
}
