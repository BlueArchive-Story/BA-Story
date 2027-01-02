import { usePlayerStore } from "@/stores";
import { deepCopyObject, getResourcesUrl } from "../../../../shared/utils.ts";
import xxhash from "xxhashjs";
import {
  Character,
  Speaker,
  StoryRawUnit,
  StoryUnit,
  Text,
  TextEffect,
  TextEffectName,
} from "@/types/common";
import { PlayAudio, PlayEffect, ShowTitleOption } from "@/types/events";
import { CharacterNameExcelTableItem } from "@/types/excels";
import { Language } from "@/types/store";

const playerStore = usePlayerStore();

export function buildNxAST(rawText: string) {
  const root: NxAST = {
    tag: "root",
    text: undefined,
    children: [],
    attr: [],
    parent: undefined,
  };
  const stack: NxAST[] = [root];
  while (rawText.length > 0) {
    const regMatch = rawText.match(/\[[^wa:]/);
    const textEnd = regMatch?.index ?? -1;
    if (textEnd === 0) {
      const startMatch = parseStart();
      if (startMatch) {
        start(startMatch);
        continue;
      }
      const endMatch = parseEnd();
      if (endMatch) {
        next(endMatch.match.length);
        end(endMatch.name);
        continue;
      }
      // 未识别的方括号语法按普通文本处理，保证解析循环始终前进。
      chars(rawText[0]);
      next(1);
    } else if (textEnd > 0) {
      const text = rawText.substring(0, textEnd);
      next(text.length);
      chars(text);
    } else {
      chars(rawText);
      next(rawText.length);
    }
  }
  // 容忍未闭合标签：在文本结束时依次闭合，确保 AST 始终挂回 root。
  while (stack.length > 1) closeTop();

  function parseStart(): NxTagParseResult | undefined {
    const tag = NxTagsObj.find(it => it && it.start.test(rawText));
    if (!tag) return;
    const match = tag.start.exec(rawText);
    if (!match) return;
    const result = { name: tag.name, attr: match.filter((_, index) => index > 0) };
    next(match[0].length);
    return result;
  }
  function parseEnd(): { name: TextEffectName; match: string } | undefined {
    const tag = NxTagsObj.find(it => it && it.end.test(rawText));
    if (!tag) return;
    const match = tag.end.exec(rawText);
    return match ? { name: tag.name, match: match[0] } : undefined;
  }
  function start(parsedStart: NxTagParseResult) {
    const element = createAST(parsedStart);
    stack.push(element);
  }
  function createAST(parsedStart: NxTagParseResult): NxAST {
    return { tag: parsedStart.name, children: [], attr: parsedStart.attr };
  }
  function closeTop() {
    if (stack.length <= 1) return;
    const element = stack.pop();
    const parent = stack[stack.length - 1] ?? root;
    if (element) {
      element.parent = parent;
      parent.children.push(element);
    }
  }
  function end(tagName: TextEffectName) {
    // 只关闭与当前闭合标签匹配的栈项；若存在错序嵌套，则安全地补闭合中间项。
    let matchIndex = -1;
    for (let index = stack.length - 1; index > 0; index--) {
      if (stack[index].tag === tagName) { matchIndex = index; break; }
    }
    if (matchIndex < 1) return; // 孤立闭合标签不能弹出 root。
    while (stack.length > matchIndex) closeTop();
  }
  function chars(text: string) {
    if (text.length > 0) {
      const parent = stack[stack.length - 1] ?? root;
      parent.children.push({ tag: "text", children: [], text });
    }
  }
  function next(len: number) { rawText = rawText.substring(len); }
  return root;
}

export function buildStoryIndexStackRecord(source: StoryUnit[]): StoryUnit[] {
  if (!source || source.length === 0) {
    return [];
  }
  let current = source[0];
  return source
    .filter((_, index) => index > 0)
    .map(it => {
      current = iterateStoryUnit(current, it);
      return current;
    });
}

/**
 * 检查当前单元是否有背景覆盖变换, 有则删除该变换并返回变换的参数
 * @param unit
 */
export function checkBgOverlap(unit: StoryUnit) {
  if (unit.transition) {
    if (unit.transition.TransitionOut === "bgoverlap") {
      const duration = unit.transition.TransitionOutDuration;
      unit.transition = undefined;
      return duration;
    }
  }
}

/**
 * 在大小写不敏感的情况下比较字符串
 */
export function compareCaseInsensive(s1: string, s2: string) {
  return s1.localeCompare(s2, undefined, { sensitivity: "accent" }) === 0;
}

/**
 * 从原始文字生成Text[], 即带特效参数字符串
 * @param rawStoryUnit
 * @param stm 是否为stm类型文字
 * @returns
 */
export function generateText(rawStoryUnit: StoryRawUnit) {
  const rawText = getText(rawStoryUnit, playerStore.language).replaceAll(
    "#n",
    "\n"
  );
  return parseNxMagicTag(rawText)
    .map(it => {
      let text = it.content;
      if (text.includes("[wa")) {
        if (!text.startsWith("[wa:")) {
          text = "[wa:000]" + text;
        }
        //原始文字示例: "― （いや[wa:200]いや、[wa:900]いくら[wa:300]そういう[wa:300]状況だからって"
        // いや, 200, いや, 900, いくら, 300, そういう, 300, 状況だからって
        const textWithWait = text.split(/\[wa:(\d+)]/g);
        // [wa:200]いや[wa:200]いや、[wa:900]いくら[wa:300]そういう[wa:300]状況だからって
        // '', 200, いや, 200, いや, 900, いくら, 300, そういう, 300, 状況だからって
        if (textWithWait[0] === "") {
          textWithWait.splice(0, 1);
        }
        const result: Text[] = [];
        for (let index = 0; index < textWithWait.length; index += 2) {
          const waitTime = Number(textWithWait[index]);
          result.push({
            content: textWithWait[index + 1],
            waitTime: waitTime,
            effects: deepCopyObject(it.effects),
          });
        }
        return result;
      }
      return it;
    })
    .flat();
}

export function generateTitleInfo(
  rawStoryUnit: StoryRawUnit,
  language: Language
): ShowTitleOption {
  const text = getText(rawStoryUnit, language);
  // 第114话;这是514个主标题
  // [这是514个主标题, 第114话]
  const spiltText = text.split(/(?<!\\)[;；]/g).reverse();
  const rawTitle = spiltText[0];
  const title = parseNxMagicTag(rawTitle);
  return {
    title: title,
    subtitle: spiltText[1],
  };
}

export function getBgm(BGMId: number): PlayAudio["bgm"] | undefined {
  const item = playerStore.BGMExcelTable.get(BGMId);
  if (item && !!item.Path) {
    return {
      url: getResourcesUrl(
        "bgm",
        Array.isArray(item.Path) ? item.Path[0] : item.Path
      ),
      bgmArgs: item,
    };
  }
}

/**
 * 获取角色在unit的characters里的index, 当不存在时会自动往unit的character里加入该角色
 */
export function getCharacterIndex(
  unit: StoryUnit,
  initPosition: number,
  result: StoryUnit[],
  rawIndex: number
) {
  let characterIndex = unit.characters.findIndex(
    value => value.position === initPosition
  );
  let tempIndex = rawIndex;
  while (characterIndex === -1) {
    tempIndex--;
    if (tempIndex < 0) {
      console.error(`未找到包含该人物的story unit,当前rawIndex:${rawIndex}`);
      return -1;
    }
    characterIndex = result[tempIndex].characters.findIndex(
      value => value.position === initPosition
    );
    if (characterIndex !== -1) {
      const preCharacter = { ...result[tempIndex].characters[characterIndex] };
      preCharacter.effects = [];
      unit.characters.push(preCharacter);
      characterIndex = unit.characters.length - 1;
    }
  }
  return characterIndex;
}

/**
 * 根据韩文名获取名字和头像
 * @param krName
 * @returns 包含speaker,avatar的对象
 */
export function getCharacterInfo(krName: string) {
  const CharacterName = getCharacterName(krName);
  const characterInfo = playerStore.CharacterNameExcelTable.get(CharacterName);
  if (characterInfo) {
    const avatarUrl = getResourcesUrl("avatar", characterInfo.SmallPortrait);
    const speaker = getSpeaker(characterInfo);
    return {
      speaker,
      avatarUrl,
    };
  }
}

/**
 * 根据角色韩文名获取CharacterName
 * @param krName
 */
export function getCharacterName(krName: string) {
  return xxhash.h32(krName, 0).toNumber();
}

export function getEmotionName(rawName: string): string | undefined {
  const name = xxhash.h32(rawName, 0).toNumber();
  return usePlayerStore().EmotionExcelTable.get(name);
}

export function getL2DUrlAndName(BGFileName: string) {
  const filename = String(BGFileName).split("/").pop() || "";
  const match = /^SpineBG_Lobby(.+)$/i.exec(filename);
  if (!match) return undefined;
  const name = `${match[1]}_home`;
  return { url: getResourcesUrl("l2dSpine", name), name };
}

export function getSpineBGSCUrlAndName(BGFileName: string) {
  const filename = String(BGFileName).split("/").pop() || "";
  const match = /^SpineBG_(SC[A-Z0-9_]+)$/i.exec(filename);
  if (!match) return undefined;
  const name = match[1].toUpperCase();
  return {
    url: getResourcesUrl("spineBgSC", `${name}.skel`),
    name,
  };
}

export function getSoundUrl(Sound: string) {
  if (String(Sound ?? "").trim()) return getResourcesUrl("sound", Sound);
  return "";
}

/**
 * 在CharacterNameExcelTableItem中获取到speaker信息
 */
export function getSpeaker(
  characterInfo: CharacterNameExcelTableItem
): Speaker {
  const language = playerStore.language.toUpperCase() as
    | "CN"
    | "JP"
    | "EN"
    | "TW"
    | "TH"
    | "KR";
  if (characterInfo[`Name${language}`]) {
    return {
      name: characterInfo[`Name${language}`]!,
      nickName: characterInfo[`Nickname${language}`]!,
    };
  } else {
    return {
      name: characterInfo.NameJP,
      nickName: characterInfo.NicknameJP,
    };
  }
}

function walkNxAST(root: NxAST, effects: TextEffect[]): Text[] {
  if (root.tag === "text") {
    return [
      {
        content: root.text ?? "",
        effects: [...effects],
      },
    ];
  }
  return (root.children ?? [])
    .map(it => {
      if (it.tag === "text") {
        return walkNxAST(it, [...effects]);
      }
      return walkNxAST(it, [
        ...effects,
        {
          name: it.tag as TextEffectName,
          value: it.attr ?? [],
        },
      ]);
    })
    .flat();
}

/**
 * 从 ScriptKr 中提取韩文正文，兼容标题、地点、旁白、角色对白、特效文字及选项。
 */
function getKoreanScriptText(rawStoryUnit: StoryRawUnit): string | undefined {
  const script = String(rawStoryUnit.ScriptKr ?? "");
  if (!script || script === "undefined" || script === "null") return undefined;
  const lines = script.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  // 标题、地点、下一话与结尾的韩文文本直接写在对应指令之后。
  for (const line of lines) {
    const directive = /^#(?:title|place|nextepisode|ending);([\s\S]*)$/i.exec(line);
    if (directive?.[1]) return directive[1].trim();
    // #na 既可能直接携带旁白，也可能是“角色名;对白”两段格式。
    const narration = /^#na;([^;\n]+)(?:;([\s\S]*))?$/i.exec(line);
    if (narration) return (narration[2] || narration[1]).trim();
  }
  // 角色对白格式：位置;角色名;表情编号;韩文对白。
  for (const line of lines) {
    const dialogue = /^(?!#)[1-5];[^;\n]+;[^;\n]+;([\s\S]+)$/.exec(line);
    if (dialogue?.[1]) return dialogue[1].trim();
  }
  // 特殊文字节点的正文参数。
  for (const line of lines) {
    const st = /^#st;\[-?\d+,-?\d+\];(?:serial|instant|smooth);\d+;([\s\S]+)$/i.exec(line);
    if (st?.[1]) return st[1].trim();
    const stm = /^#stm;\[0,-?\d+\];(?:serial|instant|smooth);\d+;([\s\S]+)$/i.exec(line);
    if (stm?.[1]) return stm[1].trim();
  }
  // 选项文字保留原始 [sN] 标记，交由现有选项解析器处理。
  const optionLines = lines.filter(line => /\[n?s\d{0,2}]/i.test(line));
  if (optionLines.length) return optionLines.join("\n");
  return undefined;
}

export function getText(
  rawStoryUnit: StoryRawUnit,
  language: Language
): string {
  const textProperty = `Text${language}` as const;
  const localized = Reflect.get(rawStoryUnit, textProperty);
  const english = Reflect.get(rawStoryUnit, "TextEn");
  const japanese = Reflect.get(rawStoryUnit, "TextJp");
  const koreanScript = String(language).toLowerCase() === "kr"
    ? getKoreanScriptText(rawStoryUnit)
    : undefined;
  const text = koreanScript !== undefined && koreanScript !== ""
    ? koreanScript
    : localized !== undefined && localized !== null && String(localized) !== ""
      ? String(localized)
      : english !== undefined && english !== null && String(english) !== ""
        ? String(english)
        : String(japanese ?? "");
  return text.replaceAll("[USERNAME]", String(playerStore.userName ?? ""));
}

type NxTagMap = {
  [key in TextEffectName]: {
    name: key;
    start: RegExp;
    end: RegExp;
  } | null;
};

const NxTags: NxTagMap = {
  color: {
    name: "color",
    start: /^\[([a-fA-F0-9]{6})]/,
    end: /^\[-]/,
  },
  ruby: {
    name: "ruby",
    start: /^\[ruby=(.*?)]/i,
    end: /^\[\/ruby]/,
  },
  b: {
    name: "b",
    start: /^\[b]/i,
    end: /^\[\/b]/,
  },
  tooltip: {
    name: "tooltip",
    start: /^\[tooltip=(.*?)]/i,
    end: /^\[\/tooltip]/,
  },
  log: {
    name: "log",
    start: /^\[log=(.*?)]/i,
    end: /^\[\/log]/,
  },
  fontsize: null,
};
const NxTagsObj = Object.values(NxTags);

type NxTag = TextEffectName | "root" | "text";

type NxAST = {
  tag: NxTag;
  text?: string;
  children: NxAST[];
  attr?: TextEffect["value"];
  parent?: NxAST;
};

type NxTagParseResult = {
  name: NxTag;
  attr?: string[];
};

export function getVoiceUrl(rawStoryUnit: StoryRawUnit, voiceLanguage: "cn" | "jp" | "kr") {
  const voice = voiceLanguage === "cn" ? rawStoryUnit.VoiceCn : voiceLanguage === "kr" ? rawStoryUnit.VoiceKr : rawStoryUnit.VoiceJp;
  if (voice) return getResourcesUrl(voiceLanguage === "cn" ? "voiceCn" : voiceLanguage === "kr" ? "voiceKr" : "voiceJp", voice);
  if (rawStoryUnit.VoiceJp) return getResourcesUrl("voiceJp", rawStoryUnit.VoiceJp);
  return "";
}

type IterateStoryUnit = {
  [key in keyof StoryUnit]-?:
    | ((prv: StoryUnit[key], cur: StoryUnit[key]) => StoryUnit[key] | undefined)
    | null;
};

const IterateStoryUnitFun: IterateStoryUnit = {
  GroupId: null,
  PopupFileName: null,
  SelectionGroup: null,
  audio(prv?: PlayAudio, cur?: PlayAudio) {
    return {
      bgm: cur?.bgm ?? prv?.bgm,
      soundUrl: cur?.soundUrl ?? "",
      voiceJPUrl: cur?.voiceJPUrl ?? "",
    };
  },
  characters(prv: Character[], cur: Character[]) {
    if (!prv || prv.length === 0) {
      return deepCopyObject(cur);
    }
    if (!cur || cur.length === 0) {
      return prv;
    }

    // 判断特效并处理
    // 是否有移位 m1/m2/m3/m4/m5
    // 是否有倒下 falldownR/falldownL
    // 是否移出画面 dl/dr/d
    // 是否移入画面 al/ar/a
    // 是否隐藏 hide

    const filterPrv = prv
      .filter(it => {
        const actionEffect = it.effects.filter(
          effect => effect.type === "action"
        );
        // 调整特效造成的走人
        const hideEffect = actionEffect.map(
          effect =>
            /^falldown[RL]$/i.exec(effect.effect) ||
            /^d[rl]?$/i.exec(effect.effect) ||
            effect.effect === "hide"
        );
        if (hideEffect.length > 0) {
          return null;
        }
        // 调整mx造成的移位
        const moveEffect = actionEffect
          .map(effect => /^m(\d)$/i.exec(effect.effect))
          .filter(effect => effect) as RegExpExecArray[];
        if (moveEffect.length > 0) {
          it.position = Number(moveEffect[0][1]);
        }
        // 调整消失再出现的复制人
        if (
          cur.some(
            ch =>
              ch.CharacterName === it.CharacterName &&
              ch.position === it.position
          )
        ) {
          return null;
        }
        // 删除所有特效防止重复播放
        it.effects = [];
        return it;
      })
      .filter(it => it) as Character[];
    return [...filterPrv, ...deepCopyObject(cur)];
  },
  effect(prv: PlayEffect, cur: PlayEffect) {
    return {
      BGEffect: prv.BGEffect ?? cur.BGEffect,
      otherEffect: prv.otherEffect ?? cur.otherEffect,
    };
  },
  fight: null,
  hide: null,
  l2d(prv, cur) {
    return cur === undefined ? prv : deepCopyObject(cur);
  },
  bg(prv, cur) {
    return cur === undefined ? prv : deepCopyObject(cur);
  },
  bgSpine(prv, cur) {
    return cur === undefined ? prv : deepCopyObject(cur);
  },
  show: null,
  textAbout: null,
  transition: null,
  type: null,
  video: null,
  videoId(prv, cur) {
    return cur ?? prv;
  },
};

function iterateStoryUnit(prv: StoryUnit, cur: StoryUnit): StoryUnit {
  const copy = deepCopyObject(prv);
  Object.keys(IterateStoryUnitFun).forEach(key => {
    const fn = Reflect.get(IterateStoryUnitFun, key);
    const prvUnit = Reflect.get(prv, key);
    const curUnit = Reflect.get(cur, key);
    if (fn) {
      const res = fn(prvUnit, curUnit);
      Reflect.set(copy, key, res);
    } else {
      Reflect.set(copy, key, deepCopyObject(curUnit ?? prvUnit));
    }
  });
  return copy;
}

/**
 * 将嵌套tag结构分割
 *
 * [FF6666]……我々は望む、七つの[-][ruby=なげ][FF6666]嘆[-][/ruby][FF6666]きを。[-]
 *
 * [FF6666]……我々は望む、七つの[-],[ruby=なげ][FF6666]嘆[-][/ruby],[FF6666]きを。[-]
 *
 * [b]……我々は望む、七つの嘆[FF6666]きを。[-][/b]
 *
 * [b]……我々は望む、七つの嘆[/b], [b][FF6666]きを。[-][/b]
 * @param rawText 原始结构
 */
export function parseNxMagicTag(rawText: string): Text[] {
  const ast = buildNxAST(
    rawText.replaceAll("[USERNAME]", playerStore.userName)
  );
  return walkNxAST(ast, []);
}
