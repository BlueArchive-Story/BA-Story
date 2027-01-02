import { Howl } from "howler";
import { LoaderParserPriority, ExtensionType } from "pixi.js";
import { isOptionalL2dVoiceUrl, isValidResourceUrl } from "../../../shared/utils.ts";

export const HowlerLoader = {
  extension: {
    name: "Howler Loader",
    priority: LoaderParserPriority.Normal,
    type: ExtensionType.LoadParser,
  },
  test(url: string) {
    return /\.(mp3|wav|ogg|mpeg)(?:[?#].*)?$/i.test(url);
  },

  async load(url: string) {
    return new globalThis.Promise((resolve, reject) => {
      if (!isValidResourceUrl(url)) { resolve(undefined as unknown as Howl); return; }
      const howl = new Howl({
        src: [url],
        preload: true,
        onload: () => resolve(howl),
        onloaderror: (_, message) => {
          if (!isOptionalL2dVoiceUrl(url)) console.error("[资源加载失败]", { url, source: "Pixi Howler loader", reason: String(message || "音频加载或解码失败") });
          reject(message);
        },
      });
    });
  },
  unload(asset: Howl) {
    asset.unload();
  },
};
