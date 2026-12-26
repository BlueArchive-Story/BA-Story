import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { createApp, h, nextTick, shallowReactive } from "vue";
import BaPlayerSettingDialog from "../../story-player/layers/uiLayer/components/BaPlayerSetting/BaPlayerSettingDialog.vue";
import { getPlayerDesignSize, getPlayerUiFontSize } from "../../story-player/layers/uiLayer/utils";

const LANGUAGE_MAP = {
  cn: "Cn",
  en: "En",
  kr: "Kr",
  jp: "Jp",
  tw: "Tw",
  th: "Th",
};

const PLAYER_FONT_FAMILY = '"StoryLocalFont", "Microsoft YaHei", "PingFang SC", -apple-system, system-ui, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", BlinkMacSystemFont, "Helvetica Neue", "Hiragino Sans GB", Arial, sans-serif';

function getSettingsLayout() {
  const viewportWidth = Math.max(1, window.visualViewport?.width || window.innerWidth);
  const viewportHeight = Math.max(1, window.visualViewport?.height || window.innerHeight);
  const size = getPlayerDesignSize(viewportWidth, viewportHeight);
  return { ...size, fontSize: getPlayerUiFontSize(size.width, size.height) };
}

export function PlayerSettingsHost({ language = "cn", voiceLanguage = "jp", onClose }) {
  const rootRef = useRef(null);
  const propsRef = useRef(null);
  const callbacksRef = useRef({ onClose });

  callbacksRef.current = { onClose };

  if (!propsRef.current) {
    propsRef.current = shallowReactive({
      language: LANGUAGE_MAP[language] || "Cn",
      voiceLanguage,
      show: false,
      ...getSettingsLayout(),
    });
  }

  useEffect(() => {
    if (!rootRef.current) return undefined;

    const mountEl = document.createElement("div");
    rootRef.current.appendChild(mountEl);
    let active = true;

    const updateLayout = () => {
      Object.assign(propsRef.current, getSettingsLayout());
    };

    const app = createApp({
      render() {
        const current = propsRef.current;
        return h(
          "div",
          {
            class: "story-page-player-settings-root",
            style: {
              fontSize: `${current.fontSize}px`,
              fontFamily: PLAYER_FONT_FAMILY,
            },
          },
          [
            h(BaPlayerSettingDialog, {
              language: current.language,
              voiceLanguage: current.voiceLanguage,
              show: current.show,
              "onUpdate:show": value => {
                current.show = value;
              },
              onAfterLeave: () => {
                if (!propsRef.current.show) callbacksRef.current.onClose?.();
              },
            }),
          ]
        );
      },
    });

    app.mount(mountEl);
    window.addEventListener("resize", updateLayout, { passive: true });
    window.addEventListener("orientationchange", updateLayout, { passive: true });
    window.visualViewport?.addEventListener("resize", updateLayout, { passive: true });

    nextTick(() => {
      if (active) propsRef.current.show = true;
    });

    return () => {
      active = false;
      window.removeEventListener("resize", updateLayout);
      window.removeEventListener("orientationchange", updateLayout);
      window.visualViewport?.removeEventListener("resize", updateLayout);
      app.unmount();
      if (mountEl.parentNode) mountEl.parentNode.removeChild(mountEl);
    };
  }, []);

  useEffect(() => {
    Object.assign(propsRef.current, {
      language: LANGUAGE_MAP[language] || "Cn",
      voiceLanguage,
    });
  }, [language, voiceLanguage]);

  return typeof document === "undefined" ? null : createPortal(<div ref={rootRef} />, document.body);
}
