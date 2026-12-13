import { getResourcesUrl } from "../../shared/utils.ts";
import { SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_TITLE_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS, SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_TITLE_TEXTS, SERIES2_PROLOGUE_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, SERIES2_PROLOGUE_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_PROLOGUE_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_0_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_0_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_0_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, SERIES2_MAIN_1_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, SERIES2_MAIN_1_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_2_EPISODE_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, SERIES2_MAIN_2_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_2_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_2_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, SPECIAL_OPERATION_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, SPECIAL_OPERATION_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SPECIAL_OPERATION_CHAPTER_1_EPISODE_TITLE_TEXTS, SPECIAL_OPERATION_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, SPECIAL_OPERATION_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, SPECIAL_OPERATION_CHAPTER_2_EPISODE_TITLE_TEXTS, SPECIAL_OPERATION_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS, SPECIAL_OPERATION_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS, SPECIAL_OPERATION_CHAPTER_3_EPISODE_TITLE_TEXTS, MAIN_6_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS, MAIN_6_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS, MAIN_6_CHAPTER_3_EPISODE_TITLE_TEXTS, MAIN_6_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, MAIN_6_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, MAIN_6_CHAPTER_2_EPISODE_TITLE_TEXTS, MAIN_6_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, MAIN_6_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, MAIN_6_CHAPTER_1_EPISODE_TITLE_TEXTS, MAIN_5_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, MAIN_5_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, MAIN_5_CHAPTER_2_EPISODE_TITLE_TEXTS, MAIN_5_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, MAIN_5_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, MAIN_5_CHAPTER_1_EPISODE_TITLE_TEXTS, MAIN_4_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, MAIN_4_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, MAIN_4_CHAPTER_2_EPISODE_TITLE_TEXTS, MAIN_4_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, MAIN_4_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, MAIN_4_CHAPTER_1_EPISODE_TITLE_TEXTS, MAIN_3_CHAPTER_4_EPISODE_DESCRIPTION_TEXTS, MAIN_3_CHAPTER_4_EPISODE_LIST_TITLE_TEXTS, MAIN_3_CHAPTER_4_EPISODE_TITLE_TEXTS, MAIN_3_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS, MAIN_3_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS, MAIN_3_CHAPTER_3_EPISODE_TITLE_TEXTS, MAIN_3_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, MAIN_3_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, MAIN_3_CHAPTER_2_EPISODE_TITLE_TEXTS, MAIN_3_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, MAIN_3_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, MAIN_3_CHAPTER_1_EPISODE_TITLE_TEXTS, MAIN_2_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, MAIN_2_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, MAIN_2_CHAPTER_2_EPISODE_TITLE_TEXTS, MAIN_2_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, MAIN_2_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, MAIN_2_CHAPTER_1_EPISODE_TITLE_TEXTS, MAIN_1_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, MAIN_1_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, MAIN_1_CHAPTER_1_EPISODE_TITLE_TEXTS, MAIN_1_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, MAIN_1_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, MAIN_1_CHAPTER_2_EPISODE_TITLE_TEXTS, MAIN_1_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS, MAIN_1_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS, MAIN_1_CHAPTER_3_EPISODE_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, FINAL_VOLUME_CHAPTER_1_EPISODE_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, FINAL_VOLUME_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_2_EPISODE_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS, FINAL_VOLUME_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_3_EPISODE_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_4_EPISODE_DESCRIPTION_TEXTS, FINAL_VOLUME_CHAPTER_4_EPISODE_LIST_TITLE_TEXTS, FINAL_VOLUME_CHAPTER_4_EPISODE_TITLE_TEXTS, MAIN_STORY_CHAPTER_DESCRIPTION_TEXTS, MAIN_STORY_CHAPTER_TITLE_TEXTS, MAIN_STORY_CHAPTER_TEXTS, MAIN_STORY_VOLUME_DESCRIPTION_TEXTS, MAIN_STORY_VOLUME_TITLE_TEXTS, PROLOGUE_EPISODE_DESCRIPTION_TEXTS, PROLOGUE_EPISODE_SEGMENT_TITLE_TEXTS, PROLOGUE_EPISODE_TITLE_TEXTS } from "../../shared/texts/mainstorytexts.js";

export const MAIN_STORY_VOLUME_CONFIG = [
    { id: "prologue", number: 0, titleKey: 4054753253, descriptionKey: 1557014655, image: "Prologue_Volume_1.png" },
    { id: "main-1", number: 1, titleKey: 919870100, descriptionKey: 3763745176, image: "Main_Volume_1.png" },
    { id: "main-2", number: 2, titleKey: 610967279, descriptionKey: 2110876064, image: "Main_Volume_2.png" },
    { id: "main-3", number: 3, titleKey: 2810575850, descriptionKey: 2791927741, image: "Main_Volume_3.png" },
    { id: "main-4", number: 4, titleKey: 4245034097, descriptionKey: 4105693142, image: "Main_Volume_4.png" },
    { id: "main-5", number: 5, titleKey: 960680238, descriptionKey: 2827572587, image: "Main_Volume_5.png" },
    { id: "main-6", number: 6, titleKey: 782244883, descriptionKey: 1970484281, image: "Main_Volume_6.png" },
    { id: "special-operation", number: 7, titleKey: 2255131754, descriptionKey: 3930897789, image: "SpecialOperation_Volume_1.png" }
];

export const MAIN_STORY_SERIES2_VOLUME_CONFIG = [
    { id: "series2-prologue", number: 0, titleKey: 1261830304, image: "Prologue_Volume_Series2_1.png" },
    { id: "series2-0", number: 0, titleKey: 1685330631, image: "Main_Volume_Series2_1.png" },
    { id: "series2-1", number: 1, titleKey: 2210067228, image: "Main_Volume_Series2_2.png" },
    { id: "series2-2", number: 2, titleKey: 1231709678, image: "Main_Volume_Series2_3.png" },
    { id: "series2-special-operation", number: 3, titleKey: 3774576463, image: "SpecialOperation_Volume_Series2_1.png" }
];

export const FINAL_STORY_VOLUME_CONFIG = {
    id: 100,
    number: 100,
    titleKey: 4028767973,
    descriptionKey: 3755300568,
    image: "Main_Volume_100.png"
};

function getTextByKey(records, key, language) {
    if (key == null) return "";
    const record = records.find((item) => item.Key === key || item.Id === key);
    if (!record) return "";
    const field = ({ cn: "Cn", en: "En", kr: "Kr", jp: "Jp", tw: "Tw", th: "Th" })[language] || "Cn";
    const localized = record[field];
    if (typeof localized === "string" && localized.trim()) return localized;
    for (const fallbackField of ["Cn", "Jp", "En", "Kr", "Tw", "Th"]) {
        const fallback = record[fallbackField];
        if (typeof fallback === "string" && fallback.trim()) return fallback;
    }
    return "";
}

function getChapterTitleDisplay(title) {
    return title.replace(/^第[一二三四五六七八九十\d]+章\s*/, "");
}

function buildVolumeData(volume, language) {
    const title = getTextByKey(MAIN_STORY_VOLUME_TITLE_TEXTS, volume.titleKey, language);
    const chapters = MAIN_STORY_CHAPTER_TEXTS.filter((chapter) => chapter.volumeId === volume.id).map((chapter) => {
        const chapterTitle = getTextByKey(MAIN_STORY_CHAPTER_TITLE_TEXTS, chapter.titleKey, language);
        return {
            ...chapter,
            title: chapterTitle,
            displayTitle: getChapterTitleDisplay(chapterTitle),
            description: getTextByKey(MAIN_STORY_CHAPTER_DESCRIPTION_TEXTS, chapter.descriptionKey, language)
        };
    });
    const volumeDescription = getTextByKey(MAIN_STORY_VOLUME_DESCRIPTION_TEXTS, volume.descriptionKey, language);
    return {
        ...volume,
        title,
        displayTitle: title,
        description: volumeDescription || chapters[0]?.description || "",
        imageUrl: getResourcesUrl("scenarioMode", volume.image),
        chapters
    };
}

export function getMainStoryVolumes(language = "cn", series = 1) {
    const volumeConfig = Number(series) === 2 ? MAIN_STORY_SERIES2_VOLUME_CONFIG : MAIN_STORY_VOLUME_CONFIG;
    return volumeConfig.map((volume) => buildVolumeData(volume, language));
}

export function getFinalStoryVolume(language = "cn") {
    return buildVolumeData(FINAL_STORY_VOLUME_CONFIG, language);
}


// 所有主线章节配置与剧情段配置统一集中于此，界面组件只消费标准化后的数据。
export const FINAL_VOLUME_CHAPTER_IMAGES = [
    "Main_Chapter_100_1.png",
    "Main_Chapter_100_2.png",
    "Main_Chapter_100_3.png",
    "Main_Chapter_100_4.png"
];

const MAIN_1_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 1770695315, groupIds: [11010], segments: [{ titleKey: 4199086753, descriptionKey: 3167291451 }] },
    { listTitleKey: 2734089265, groupIds: [11020, 11025], segments: [{ titleKey: 3987177942, descriptionKey: 3646064857 }, { titleKey: 4043312483, descriptionKey: 1202784751 }] },
    { listTitleKey: 1259468333, groupIds: [11030, 11035], segments: [{ titleKey: 3989313715, descriptionKey: 1608590402 }, { titleKey: 3407235728, descriptionKey: 1856373448 }] },
    { listTitleKey: 3853125317, groupIds: [11040], segments: [{ titleKey: 3961742797, descriptionKey: 2472112227 }] },
    { listTitleKey: 3702755988, groupIds: [11050], segments: [{ titleKey: 3061964608, descriptionKey: 3427145251 }] },
    { listTitleKey: 1618742486, groupIds: [11060, 11065], segments: [{ titleKey: 36405547, descriptionKey: 426352076 }] },
    { listTitleKey: 389446885, groupIds: [11070], segments: [{ titleKey: 2287819315, descriptionKey: 2766662048 }] },
    { listTitleKey: 1285182939, groupIds: [11080], segments: [{ titleKey: 3902676392, descriptionKey: 4083213547 }] },
    { listTitleKey: 781055789, groupIds: [11090, 11095], segments: [{ titleKey: 2584215733, descriptionKey: 766257118 }, { titleKey: 1534182665, descriptionKey: 1089217150 }] },
    { listTitleKey: 3901244541, groupIds: [11100], segments: [{ titleKey: 2309291572, descriptionKey: 3874145345 }] },
    { listTitleKey: 838899701, groupIds: [11110, 11115], segments: [{ titleKey: 1625249857, descriptionKey: 3011986499 }, { titleKey: 2005605206, descriptionKey: 2107918611 }] },
    { listTitleKey: 1735550433, groupIds: [11120], segments: [{ titleKey: 67492089, descriptionKey: 2585148003 }] },
    { listTitleKey: 786937932, groupIds: [11130], segments: [{ titleKey: 4187141271, descriptionKey: 847788836 }] },
    { listTitleKey: 2734829949, groupIds: [11140, 11145], segments: [{ titleKey: 2540582765, descriptionKey: 2791958937 }] },
    { listTitleKey: 544510998, groupIds: [11150], segments: [{ titleKey: 2605391019, descriptionKey: 1843801151 }] },
    { listTitleKey: 1290186466, groupIds: [11160], segments: [{ titleKey: 2080293366, descriptionKey: 2873970964 }] },
    { listTitleKey: 1421124701, groupIds: [11170], segments: [{ titleKey: 1849712170, descriptionKey: 2479276074 }] },
    { listTitleKey: 2341864671, groupIds: [11180], segments: [{ titleKey: 3652595243, descriptionKey: 3597989428 }] },
    { listTitleKey: 1897800515, groupIds: [11190, 11195], segments: [{ titleKey: 1822218538, descriptionKey: 2950249706 }, { titleKey: 2392026169, descriptionKey: 647272427 }] },
    { listTitleKey: 1289521797, groupIds: [11200, 11205], segments: [{ titleKey: 4008077676, descriptionKey: 1530869328 }, { titleKey: 906157151, descriptionKey: 684749186 }] }
];

const MAIN_1_CHAPTER_1_GROUP_IDS = MAIN_1_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_1_CHAPTER_1_EPISODE_GROUPS.length !== 20) throw new Error("Vol.1 Chapter 1 must contain exactly 20 episodes.");
if (MAIN_1_CHAPTER_1_GROUP_IDS.length !== 28 || new Set(MAIN_1_CHAPTER_1_GROUP_IDS).size !== 28) throw new Error("Vol.1 Chapter 1 GroupIds must contain 28 unique entries.");


const MAIN_1_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 2448344461, groupIds: [12010, 12015], segments: [{ titleKey: 4085844327, descriptionKey: 2776982583 }, { titleKey: 1339565549, descriptionKey: 1377434222 }] },
    { listTitleKey: 2952360686, groupIds: [12020], segments: [{ titleKey: 1471802853, descriptionKey: 2688547338 }] },
    { listTitleKey: 2782928980, groupIds: [12030], segments: [{ titleKey: 4195603251, descriptionKey: 1030591484 }] },
    { listTitleKey: 1586669041, groupIds: [12040], segments: [{ titleKey: 3139483916, descriptionKey: 839043873 }] },
    { listTitleKey: 427572390, groupIds: [12050], segments: [{ titleKey: 2927878713, descriptionKey: 409405033 }] },
    { listTitleKey: 3529464620, groupIds: [12060, 12065], segments: [{ titleKey: 442327204, descriptionKey: 2058754230 }] },
    { listTitleKey: 2542071437, groupIds: [12070, 12075], segments: [{ titleKey: 3802560582, descriptionKey: 2697565317 }] },
    { listTitleKey: 2452633163, groupIds: [12080, 12085], segments: [{ titleKey: 573312762, descriptionKey: 198870950 }] },
    { listTitleKey: 321926460, groupIds: [12090, 12095], segments: [{ titleKey: 1399589399, descriptionKey: 884616625 }] },
    { listTitleKey: 3334387484, groupIds: [12100], segments: [{ titleKey: 852645695, descriptionKey: 2382351824 }] },
    { listTitleKey: 2748061360, groupIds: [12110], segments: [{ titleKey: 3249776532, descriptionKey: 2043848879 }] },
    { listTitleKey: 3583147200, groupIds: [12120], segments: [{ titleKey: 1186755748, descriptionKey: 1335785770 }] },
    { listTitleKey: 4243543844, groupIds: [12130, 12135], segments: [{ titleKey: 3736543421, descriptionKey: 283862884 }] },
    { listTitleKey: 2864907292, groupIds: [12140, 12145], segments: [{ titleKey: 3093070589, descriptionKey: 310065573 }] },
    { listTitleKey: 1460181098, groupIds: [12150, 12155], segments: [{ titleKey: 3717760490, descriptionKey: 91688092 }, { titleKey: 1667111875, descriptionKey: 2023302413 }] },
    { listTitleKey: 1844946108, groupIds: [12160], segments: [{ titleKey: 4255678286, descriptionKey: 477790762 }] },
    { listTitleKey: 3865616753, groupIds: [12170, 12175], segments: [{ titleKey: 3792141633, descriptionKey: 2496658941 }, { titleKey: 488859086, descriptionKey: 4228298238 }] },
    { listTitleKey: 3892504323, groupIds: [12180, 12185], segments: [{ titleKey: 1752199803, descriptionKey: 2389071401 }, { titleKey: 2315302090, descriptionKey: 2958239043 }] },
    { listTitleKey: 3808329704, groupIds: [12190, 12195], segments: [{ titleKey: 465533926, descriptionKey: 3049385587 }, { titleKey: 3889357593, descriptionKey: 4091157200 }] },
    { listTitleKey: 551372315, groupIds: [12200], segments: [{ titleKey: 460663098, descriptionKey: 1819455677 }] }
];
const MAIN_1_CHAPTER_2_GROUP_IDS = MAIN_1_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_1_CHAPTER_2_EPISODE_GROUPS.length !== 20) throw new Error("Vol.1 Chapter 2 must contain exactly 20 episodes.");
if (MAIN_1_CHAPTER_2_GROUP_IDS.length !== 31 || new Set(MAIN_1_CHAPTER_2_GROUP_IDS).size !== 31) throw new Error("Vol.1 Chapter 2 GroupIds must contain 31 unique entries.");

const MAIN_1_CHAPTER_3_EPISODE_GROUPS = [
    { listTitleKey: 1791612964, groupIds: [13010], segments: [{ titleKey: 451759275, descriptionKey: 1467700440 }] },
    { listTitleKey: 4167012992, groupIds: [13020], segments: [{ titleKey: 2836028392, descriptionKey: 2468775960 }] },
    { listTitleKey: 2167374628, groupIds: [13030, 13035], segments: [{ titleKey: 2578507434, descriptionKey: 792808784 }, { titleKey: 2748777627, descriptionKey: 171315427 }] },
    { listTitleKey: 3080746892, groupIds: [13040], segments: [{ titleKey: 809304558, descriptionKey: 2228531499 }] },
    { listTitleKey: 1990373957, groupIds: [13050], segments: [{ titleKey: 2066588167, descriptionKey: 3245151085 }] },
    { listTitleKey: 2941418937, groupIds: [13060], segments: [{ titleKey: 4109224623, descriptionKey: 206294631 }] },
    { listTitleKey: 4072308382, groupIds: [13070], segments: [{ titleKey: 3326988594, descriptionKey: 2464018339 }] },
    { listTitleKey: 1575969353, groupIds: [13080], segments: [{ titleKey: 3791222139, descriptionKey: 4172510105 }] },
    { listTitleKey: 2714169481, groupIds: [13090], segments: [{ titleKey: 2618425109, descriptionKey: 4214382824 }] },
    { listTitleKey: 3258197167, groupIds: [13100], segments: [{ titleKey: 2384190148, descriptionKey: 3030051441 }] },
    { listTitleKey: 664322001, groupIds: [13110], segments: [{ titleKey: 3708666348, descriptionKey: 3744933892 }] },
    { listTitleKey: 3699700908, groupIds: [13120], segments: [{ titleKey: 3567623092, descriptionKey: 508127969 }] },
    { listTitleKey: 2026481998, groupIds: [13130], segments: [{ titleKey: 2830502693, descriptionKey: 3676288734 }] },
    { listTitleKey: 1731891476, groupIds: [13140], segments: [{ titleKey: 303369912, descriptionKey: 2939285746 }] },
    { listTitleKey: 3289297954, groupIds: [13150], segments: [{ titleKey: 76556335, descriptionKey: 3023125627 }] },
    { listTitleKey: 1696604184, groupIds: [13160], segments: [{ titleKey: 3787477164, descriptionKey: 2641772784 }] },
    { listTitleKey: 614717357, groupIds: [13170, 13175], segments: [{ titleKey: 2386655349, descriptionKey: 325048971 }, { titleKey: 1133678474, descriptionKey: 3426514234 }] },
    { listTitleKey: 626995549, groupIds: [13180, 13185], segments: [{ titleKey: 2385018294, descriptionKey: 410768358 }, { titleKey: 2238279328, descriptionKey: 2445287877 }] },
    { listTitleKey: 4072432968, groupIds: [13190, 13195], segments: [{ titleKey: 3612354256, descriptionKey: 276803654 }, { titleKey: 3243553383, descriptionKey: 160618110 }] },
    { listTitleKey: 227491466, groupIds: [13200], segments: [{ titleKey: 1860528585, descriptionKey: 3956099477 }] },
    { listTitleKey: 3078341701, groupIds: [13210, 13215], segments: [{ titleKey: 1239708147, descriptionKey: 984232866 }, { titleKey: 3256145921, descriptionKey: 2322627376 }] },
    { listTitleKey: 3890527554, groupIds: [13220, 13225], segments: [{ titleKey: 517692600, descriptionKey: 598179026 }, { titleKey: 2087719702, descriptionKey: 754525061 }] },
    { listTitleKey: 700990758, groupIds: [13230, 13235], segments: [{ titleKey: 3408172578, descriptionKey: 638321793 }] },
    { listTitleKey: 96769742, groupIds: [13240, 13245], segments: [{ titleKey: 768493918, descriptionKey: 2040799108 }] },
    { listTitleKey: 1442071792, groupIds: [13250, 13255], segments: [{ titleKey: 1210234653, descriptionKey: 1002703607 }] },
    { listTitleKey: 3075661127, groupIds: [13260, 13265], segments: [{ titleKey: 3797362856, descriptionKey: 3271869069 }] },
    { listTitleKey: 4282872193, groupIds: [13270], segments: [{ titleKey: 1886723209, descriptionKey: 2759992648 }] },
    { listTitleKey: 1533534721, groupIds: [13280], segments: [{ titleKey: 3121219489, descriptionKey: 2950950386 }] },
    { listTitleKey: 4248188213, groupIds: [13290], segments: [{ titleKey: 3427914090, descriptionKey: 2436668033 }] },
    { listTitleKey: 757284318, groupIds: [13300], segments: [{ titleKey: 3101230762, descriptionKey: 3803574396 }] },
    { listTitleKey: 291023169, groupIds: [13310], segments: [{ titleKey: 3874918946, descriptionKey: 132408451 }] },
    { listTitleKey: 2280601829, groupIds: [13320], segments: [{ titleKey: 1382356128, descriptionKey: 1456203716 }] },
    { listTitleKey: 3833487950, groupIds: [13330], segments: [{ titleKey: 3864663142, descriptionKey: 2262723767 }] },
    { listTitleKey: 3008201015, groupIds: [13340], segments: [{ titleKey: 938761530, descriptionKey: 1220924498 }] },
    { listTitleKey: 879418669, groupIds: [13350, 13355], segments: [{ titleKey: 675540194, descriptionKey: 3143101973 }, { titleKey: 2218727448, descriptionKey: 37327455 }] },
    { listTitleKey: 1310975738, groupIds: [13360, 13365], segments: [{ titleKey: 1657311791, descriptionKey: 3366159078 }, { titleKey: 3926366854, descriptionKey: 926354967 }] },
    { listTitleKey: 683699222, groupIds: [13370], segments: [{ titleKey: 319388679, descriptionKey: 1570618741 }] },
    { listTitleKey: 3086452993, groupIds: [13380], segments: [{ titleKey: 2188327975, descriptionKey: 1072185142 }] },
    { listTitleKey: 1351015492, groupIds: [13390, 13395], segments: [{ titleKey: 3773443473, descriptionKey: 2340870041 }] },
    { listTitleKey: 1616930688, groupIds: [13400], segments: [{ titleKey: 1985827982, descriptionKey: 1022838518 }] },
    { listTitleKey: 1894537480, groupIds: [13410], segments: [{ titleKey: 2405249657, descriptionKey: 4258312221 }] },
    { listTitleKey: 853392981, groupIds: [13420], segments: [{ titleKey: 990172089, descriptionKey: 2169764773 }] },
    { listTitleKey: 4113738179, groupIds: [13430], segments: [{ titleKey: 1959390195, descriptionKey: 832014371 }] }
];
const MAIN_1_CHAPTER_3_GROUP_IDS = MAIN_1_CHAPTER_3_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_1_CHAPTER_3_EPISODE_GROUPS.length !== 43) throw new Error("Vol.1 Chapter 3 must contain exactly 43 episodes.");
if (MAIN_1_CHAPTER_3_GROUP_IDS.length !== 56 || new Set(MAIN_1_CHAPTER_3_GROUP_IDS).size !== 56) throw new Error("Vol.1 Chapter 3 GroupIds must contain 56 unique entries.");
if (MAIN_1_CHAPTER_3_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 51) throw new Error("Vol.1 Chapter 3 must contain 51 distinct plot summaries.");


const MAIN_2_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 3052856858, groupIds: [21010], segments: [{ titleKey: 237598723, descriptionKey: 1029808550 }] },
    { listTitleKey: 1151266348, groupIds: [21020], segments: [{ titleKey: 3338381113, descriptionKey: 4264874819 }] },
    { listTitleKey: 629298339, groupIds: [21030, 21035], segments: [{ titleKey: 3931386898, descriptionKey: 4072922310 }] },
    { listTitleKey: 1343031607, groupIds: [21040], segments: [{ titleKey: 3321101212, descriptionKey: 2114828100 }] },
    { listTitleKey: 2766821830, groupIds: [21050], segments: [{ titleKey: 707980707, descriptionKey: 3869084317 }] },
    { listTitleKey: 2086818370, groupIds: [21060], segments: [{ titleKey: 2096151113, descriptionKey: 910040027 }] },
    { listTitleKey: 3670534820, groupIds: [21070, 21075], segments: [{ titleKey: 3197846671, descriptionKey: 6265887 }, { titleKey: 2828361379, descriptionKey: 295717469 }] },
    { listTitleKey: 553402463, groupIds: [21080], segments: [{ titleKey: 252928965, descriptionKey: 222860507 }] },
    { listTitleKey: 3053250450, groupIds: [21090], segments: [{ titleKey: 3447447898, descriptionKey: 2666100393 }] },
    { listTitleKey: 2764724794, groupIds: [21100, 21105], segments: [{ titleKey: 980942246, descriptionKey: 2685240113 }] },
    { listTitleKey: 1965560673, groupIds: [21110, 21115], segments: [{ titleKey: 771027366, descriptionKey: 2820527577 }] },
    { listTitleKey: 1114043455, groupIds: [21120], segments: [{ titleKey: 2728548615, descriptionKey: 3103417958 }] },
    { listTitleKey: 312507328, groupIds: [21130, 21135], segments: [{ titleKey: 2899726708, descriptionKey: 317160579 }, { titleKey: 413920948, descriptionKey: 3365649643 }] },
    { listTitleKey: 1878592591, groupIds: [21140], segments: [{ titleKey: 2494926665, descriptionKey: 14296212 }] },
    { listTitleKey: 782267288, groupIds: [21150, 21155], segments: [{ titleKey: 2780791509, descriptionKey: 3362919123 }] },
    { listTitleKey: 611756335, groupIds: [21160, 21165], segments: [{ titleKey: 4228188430, descriptionKey: 1685329725 }] },
    { listTitleKey: 26731065, groupIds: [21170], segments: [{ titleKey: 2238903513, descriptionKey: 1829805873 }] },
    { listTitleKey: 3726157504, groupIds: [21180], segments: [{ titleKey: 1086770631, descriptionKey: 2087231337 }] },
    { listTitleKey: 2625541005, groupIds: [21190, 21195], segments: [{ titleKey: 376917210, descriptionKey: 2914628993 }, { titleKey: 178004961, descriptionKey: 1644909910 }] },
    { listTitleKey: 130365107, groupIds: [21200], segments: [{ titleKey: 3999000705, descriptionKey: 1100406605 }] }
];
const MAIN_2_CHAPTER_1_GROUP_IDS = MAIN_2_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_2_CHAPTER_1_EPISODE_GROUPS.length !== 20) throw new Error("Vol.2 Chapter 1 must contain exactly 20 episodes.");
if (MAIN_2_CHAPTER_1_GROUP_IDS.length !== 28 || new Set(MAIN_2_CHAPTER_1_GROUP_IDS).size !== 28) throw new Error("Vol.2 Chapter 1 GroupIds must contain 28 unique entries.");
if (MAIN_2_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 23) throw new Error("Vol.2 Chapter 1 must contain 23 distinct plot summaries.");

const MAIN_2_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 3061669448, groupIds: [22010], segments: [{ titleKey: 854019333, descriptionKey: 350519276 }] },
    { listTitleKey: 166249351, groupIds: [22020], segments: [{ titleKey: 2171223093, descriptionKey: 950515874 }] },
    { listTitleKey: 3284187546, groupIds: [22030], segments: [{ titleKey: 258618862, descriptionKey: 1634979540 }] },
    { listTitleKey: 3375450345, groupIds: [22040], segments: [{ titleKey: 1695437540, descriptionKey: 3535563597 }] },
    { listTitleKey: 3667721022, groupIds: [22050], segments: [{ titleKey: 4226009798, descriptionKey: 331927291 }] },
    { listTitleKey: 1716015123, groupIds: [22060, 22065], segments: [{ titleKey: 3180610485, descriptionKey: 249138221 }] },
    { listTitleKey: 1547293571, groupIds: [22070], segments: [{ titleKey: 2273243370, descriptionKey: 3057433435 }] },
    { listTitleKey: 1747363242, groupIds: [22080], segments: [{ titleKey: 888978219, descriptionKey: 1905976681 }] },
    { listTitleKey: 1327347545, groupIds: [22090, 22095], segments: [{ titleKey: 2526248209, descriptionKey: 342541954 }] },
    { listTitleKey: 764646270, groupIds: [22100], segments: [{ titleKey: 4280260261, descriptionKey: 2268486821 }] },
    { listTitleKey: 1746008136, groupIds: [22110], segments: [{ titleKey: 2301390180, descriptionKey: 3091811119 }] },
    { listTitleKey: 1568909698, groupIds: [22120], segments: [{ titleKey: 1928599175, descriptionKey: 3537725688 }] },
    { listTitleKey: 945512208, groupIds: [22130, 22135], segments: [{ titleKey: 2759004737, descriptionKey: 4182520481 }, { titleKey: 37376914, descriptionKey: 2462813750 }] },
    { listTitleKey: 781969253, groupIds: [22140], segments: [{ titleKey: 229839680, descriptionKey: 918387984 }] },
    { listTitleKey: 1945263420, groupIds: [22150, 22155], segments: [{ titleKey: 235382079, descriptionKey: 1349201345 }, { titleKey: 4284078290, descriptionKey: 1075771830 }] },
    { listTitleKey: 2548713581, groupIds: [22160], segments: [{ titleKey: 1472787878, descriptionKey: 1932470324 }] },
    { listTitleKey: 514792023, groupIds: [22170, 22175], segments: [{ titleKey: 2949478604, descriptionKey: 2087519716 }, { titleKey: 2570893963, descriptionKey: 4071798167 }] },
    { listTitleKey: 3155379832, groupIds: [22180, 22185], segments: [{ titleKey: 2900133993, descriptionKey: 1637045112 }] },
    { listTitleKey: 646749291, groupIds: [22190], segments: [{ titleKey: 3331557940, descriptionKey: 706464142 }] },
    { listTitleKey: 2857848287, groupIds: [22200], segments: [{ titleKey: 859505773, descriptionKey: 3991456034 }] },
    { listTitleKey: 896579860, groupIds: [22210], segments: [{ titleKey: 1152423272, descriptionKey: 4250229177 }] },
    { listTitleKey: 3283122629, groupIds: [22220], segments: [{ titleKey: 2879188167, descriptionKey: 3410221265 }] },
    { listTitleKey: 1392396138, groupIds: [22230], segments: [{ titleKey: 324915488, descriptionKey: 1522532631 }] },
    { listTitleKey: 4065226134, groupIds: [22240], segments: [{ titleKey: 2176908388, descriptionKey: 1285561733 }] },
    { listTitleKey: 2773652032, groupIds: [22250], segments: [{ titleKey: 3880903334, descriptionKey: 544345914 }] }
];
const MAIN_2_CHAPTER_2_GROUP_IDS = MAIN_2_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_2_CHAPTER_2_EPISODE_GROUPS.length !== 25) throw new Error("Vol.2 Chapter 2 must contain exactly 25 episodes.");
if (MAIN_2_CHAPTER_2_GROUP_IDS.length !== 31 || new Set(MAIN_2_CHAPTER_2_GROUP_IDS).size !== 31) throw new Error("Vol.2 Chapter 2 GroupIds must contain 31 unique entries.");
if (MAIN_2_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 28) throw new Error("Vol.2 Chapter 2 must contain 28 distinct plot summaries.");



// Vol.3 Chapter 1: Make-Up Work Club, Here We Go!
const MAIN_3_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 2224245403, groupIds: [31010], segments: [{ titleKey: 108666912, descriptionKey: 3860334718 }] },
    { listTitleKey: 2332724558, groupIds: [31020], segments: [{ titleKey: 3383571419, descriptionKey: 1483887365 }] },
    { listTitleKey: 2014158052, groupIds: [31030], segments: [{ titleKey: 4127233795, descriptionKey: 2556827456 }] },
    { listTitleKey: 4196640172, groupIds: [31040], segments: [{ titleKey: 2736401965, descriptionKey: 2320947204 }] },
    { listTitleKey: 184229458, groupIds: [31050], segments: [{ titleKey: 4288766681, descriptionKey: 1080677386 }] },
    { listTitleKey: 4100293599, groupIds: [31060], segments: [{ titleKey: 1381682562, descriptionKey: 3807799700 }] },
    { listTitleKey: 35395757, groupIds: [31070], segments: [{ titleKey: 3720628732, descriptionKey: 968959922 }] },
    { listTitleKey: 2220831317, groupIds: [31080], segments: [{ titleKey: 42497510, descriptionKey: 2338283664 }] },
    { listTitleKey: 640420002, groupIds: [31090], segments: [{ titleKey: 604324422, descriptionKey: 3378221237 }] },
    { listTitleKey: 3859925704, groupIds: [31100], segments: [{ titleKey: 3020153020, descriptionKey: 2563693133 }] },
    { listTitleKey: 912687940, groupIds: [31110], segments: [{ titleKey: 660461531, descriptionKey: 198950639 }] },
    { listTitleKey: 2299728685, groupIds: [31120], segments: [{ titleKey: 4233186689, descriptionKey: 2960849454 }] },
    { listTitleKey: 906266650, groupIds: [31130], segments: [{ titleKey: 3382766713, descriptionKey: 848842177 }] },
    { listTitleKey: 3456550535, groupIds: [31140], segments: [{ titleKey: 3534072072, descriptionKey: 17674601 }] },
    { listTitleKey: 3464606567, groupIds: [31150], segments: [{ titleKey: 3592313078, descriptionKey: 2059845093 }] },
    { listTitleKey: 1355562987, groupIds: [31160], segments: [{ titleKey: 773890837, descriptionKey: 1756837627 }] },
    { listTitleKey: 415426612, groupIds: [31170], segments: [{ titleKey: 135674395, descriptionKey: 892831890 }] }
];
const MAIN_3_CHAPTER_1_GROUP_IDS = MAIN_3_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_3_CHAPTER_1_EPISODE_GROUPS.length !== 17) throw new Error("Vol.3 Chapter 1 must contain exactly 17 episodes.");
if (MAIN_3_CHAPTER_1_GROUP_IDS.length !== 17 || new Set(MAIN_3_CHAPTER_1_GROUP_IDS).size !== 17) throw new Error("Vol.3 Chapter 1 GroupIds must contain 17 unique entries.");
if (MAIN_3_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 17) throw new Error("Vol.3 Chapter 1 must contain 17 distinct plot summaries.");


// Vol.3 Chapter 2: Unprovable Proposition
const MAIN_3_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 3752668544, groupIds: [32010], segments: [{ titleKey: 3021188189, descriptionKey: 3984423781 }] },
    { listTitleKey: 785714005, groupIds: [32020], segments: [{ titleKey: 1502378419, descriptionKey: 1398806955 }] },
    { listTitleKey: 850371033, groupIds: [32030], segments: [{ titleKey: 3715954097, descriptionKey: 1999585029 }] },
    { listTitleKey: 2928483353, groupIds: [32040], segments: [{ titleKey: 3916469784, descriptionKey: 3001743394 }] },
    { listTitleKey: 3464206193, groupIds: [32050], segments: [{ titleKey: 1861044050, descriptionKey: 3288144026 }] },
    { listTitleKey: 2015219715, groupIds: [32060, 32065], segments: [{ titleKey: 391890716, descriptionKey: 749962361 }, { titleKey: 2432925314, descriptionKey: 4237665195 }] },
    { listTitleKey: 3216911849, groupIds: [32070], segments: [{ titleKey: 781465669, descriptionKey: 1190877624 }] },
    { listTitleKey: 3902706843, groupIds: [32080], segments: [{ titleKey: 3667360070, descriptionKey: 3554655960 }] },
    { listTitleKey: 2055676433, groupIds: [32090], segments: [{ titleKey: 3715486889, descriptionKey: 1616621734 }] },
    { listTitleKey: 3786960262, groupIds: [32100, 32105], segments: [{ titleKey: 194293672, descriptionKey: 2202623311 }, { titleKey: 1942601069, descriptionKey: 1391275365 }] },
    { listTitleKey: 574440914, groupIds: [32110], segments: [{ titleKey: 644321687, descriptionKey: 3226156325 }] },
    { listTitleKey: 1611766946, groupIds: [32120], segments: [{ titleKey: 4130588728, descriptionKey: 1896656556 }] },
    { listTitleKey: 1442078365, groupIds: [32130], segments: [{ titleKey: 2549930740, descriptionKey: 2270700848 }] },
    { listTitleKey: 934502897, groupIds: [32140], segments: [{ titleKey: 1916659997, descriptionKey: 4166289180 }] },
    { listTitleKey: 1889928018, groupIds: [32150], segments: [{ titleKey: 742150805, descriptionKey: 1216430353 }] },
    { listTitleKey: 2214818939, groupIds: [32160, 32165], segments: [{ titleKey: 492008709, descriptionKey: 3128498563 }] },
    { listTitleKey: 3603458241, groupIds: [32170, 32175], segments: [{ titleKey: 707844123, descriptionKey: 4054359883 }, { titleKey: 28576329, descriptionKey: 2791097982 }] },
    { listTitleKey: 4098926164, groupIds: [32180, 32185], segments: [{ titleKey: 3198842828, descriptionKey: 141133620 }, { titleKey: 2850369990, descriptionKey: 3969728237 }] },
    { listTitleKey: 1885371475, groupIds: [32190], segments: [{ titleKey: 1709755666, descriptionKey: 1682079203 }] },
    { listTitleKey: 115190148, groupIds: [32200], segments: [{ titleKey: 3889889279, descriptionKey: 1853472011 }] }
];
const MAIN_3_CHAPTER_2_GROUP_IDS = MAIN_3_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_3_CHAPTER_2_EPISODE_GROUPS.length !== 20) throw new Error("Vol.3 Chapter 2 must contain exactly 20 episodes.");
if (MAIN_3_CHAPTER_2_GROUP_IDS.length !== 25 || new Set(MAIN_3_CHAPTER_2_GROUP_IDS).size !== 25) throw new Error("Vol.3 Chapter 2 GroupIds must contain 25 unique entries.");
if (MAIN_3_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 24) throw new Error("Vol.3 Chapter 2 must contain 24 distinct plot summaries.");


// Vol.3 Chapter 3: Our Stories
const MAIN_3_CHAPTER_3_EPISODE_GROUPS = [
    { listTitleKey: 3725818, groupIds: [33010], segments: [{ titleKey: 1023493496, descriptionKey: 2817792322 }] },
    { listTitleKey: 764008847, groupIds: [33020], segments: [{ titleKey: 2940097782, descriptionKey: 3560240457 }] },
    { listTitleKey: 1222871700, groupIds: [33030], segments: [{ titleKey: 3451183696, descriptionKey: 1609767318 }] },
    { listTitleKey: 2862345198, groupIds: [33040], segments: [{ titleKey: 3155433875, descriptionKey: 1648638504 }] },
    { listTitleKey: 1888397106, groupIds: [33050], segments: [{ titleKey: 4236130409, descriptionKey: 1627449016 }] },
    { listTitleKey: 3752194187, groupIds: [33060], segments: [{ titleKey: 1969944314, descriptionKey: 646905301 }] },
    { listTitleKey: 577069952, groupIds: [33070, 33075], segments: [{ titleKey: 1269971397, descriptionKey: 774689524 }, { titleKey: 4175188383, descriptionKey: 1651414121 }] },
    { listTitleKey: 1025670662, groupIds: [33080, 33085], segments: [{ titleKey: 499449077, descriptionKey: 2565238774 }] },
    { listTitleKey: 1578570843, groupIds: [33090, 33095], segments: [{ titleKey: 878733393, descriptionKey: 361954059 }, { titleKey: 288823100, descriptionKey: 3006327975 }] },
    { listTitleKey: 425198883, groupIds: [33100], segments: [{ titleKey: 3724307009, descriptionKey: 272157938 }] },
    { listTitleKey: 1622937996, groupIds: [33110], segments: [{ titleKey: 1624201610, descriptionKey: 2195551207 }] },
    { listTitleKey: 3159738367, groupIds: [33120], segments: [{ titleKey: 1377799660, descriptionKey: 3800416342 }] },
    { listTitleKey: 104550416, groupIds: [33130], segments: [{ titleKey: 3662530531, descriptionKey: 3512207568 }] },
    { listTitleKey: 491489968, groupIds: [33140], segments: [{ titleKey: 2485053728, descriptionKey: 1374661261 }] },
    { listTitleKey: 636860979, groupIds: [33150], segments: [{ titleKey: 3252357257, descriptionKey: 1561913819 }] },
    { listTitleKey: 1772702597, groupIds: [33160], segments: [{ titleKey: 3162520452, descriptionKey: 3183955174 }] },
    { listTitleKey: 2377998580, groupIds: [33170], segments: [{ titleKey: 3179867525, descriptionKey: 2955441922 }] },
    { listTitleKey: 3676056171, groupIds: [33180], segments: [{ titleKey: 3510190250, descriptionKey: 3395723629 }] },
    { listTitleKey: 2965226749, groupIds: [33190, 33195], segments: [{ titleKey: 9241096, descriptionKey: 1769802021 }] },
    { listTitleKey: 3912132513, groupIds: [33200, 33205], segments: [{ titleKey: 4250678679, descriptionKey: 1990540744 }] },
    { listTitleKey: 4204930236, groupIds: [33210, 33215], segments: [{ titleKey: 4084884875, descriptionKey: 872832779 }, { titleKey: 275424097, descriptionKey: 3278894928 }] },
    { listTitleKey: 3719690599, groupIds: [33220, 33225], segments: [{ titleKey: 3228962781, descriptionKey: 3156389352 }] },
    { listTitleKey: 3880467349, groupIds: [33230, 33235], segments: [{ titleKey: 3992775096, descriptionKey: 4215258149 }] },
    { listTitleKey: 20693144, groupIds: [33240, 33245], segments: [{ titleKey: 3039086335, descriptionKey: 1305007844 }, { titleKey: 696231722, descriptionKey: 859196225 }] },
    { listTitleKey: 1668849289, groupIds: [33250], segments: [{ titleKey: 1057886975, descriptionKey: 3548500175 }] }
];
const MAIN_3_CHAPTER_3_GROUP_IDS = MAIN_3_CHAPTER_3_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_3_CHAPTER_3_EPISODE_GROUPS.length !== 25) throw new Error("Vol.3 Chapter 3 must contain exactly 25 episodes.");
if (MAIN_3_CHAPTER_3_GROUP_IDS.length !== 34 || new Set(MAIN_3_CHAPTER_3_GROUP_IDS).size !== 34) throw new Error("Vol.3 Chapter 3 GroupIds must contain 34 unique entries.");
if (MAIN_3_CHAPTER_3_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 29) throw new Error("Vol.3 Chapter 3 must contain 29 distinct plot summaries.");


// Vol.3 Chapter 4: Kyrie of the Forgotten Gods
const MAIN_3_CHAPTER_4_EPISODE_GROUPS = [
    { listTitleKey: 3910967635, groupIds: [34010], segments: [{ titleKey: 2388883385, descriptionKey: 742146611 }] },
    { listTitleKey: 3043035593, groupIds: [34020], segments: [{ titleKey: 523418069, descriptionKey: 503633399 }] },
    { listTitleKey: 126457756, groupIds: [34030], segments: [{ titleKey: 1425951884, descriptionKey: 1398756343 }] },
    { listTitleKey: 3218826825, groupIds: [34040], segments: [{ titleKey: 1644694189, descriptionKey: 2642024392 }] },
    { listTitleKey: 1914434421, groupIds: [34050], segments: [{ titleKey: 175200160, descriptionKey: 4076845186 }] },
    { listTitleKey: 391089495, groupIds: [34060], segments: [{ titleKey: 4242006093, descriptionKey: 3096862869 }] },
    { listTitleKey: 3272847714, groupIds: [34070], segments: [{ titleKey: 3473989469, descriptionKey: 137391815 }] },
    { listTitleKey: 1462416637, groupIds: [34080], segments: [{ titleKey: 3718525211, descriptionKey: 1431856600 }] },
    { listTitleKey: 2776590179, groupIds: [34090, 34095], segments: [{ titleKey: 895577034, descriptionKey: 466017759 }, { titleKey: 4233624493, descriptionKey: 2841961890 }] },
    { listTitleKey: 1930851520, groupIds: [34100, 34105], segments: [{ titleKey: 2385460060, descriptionKey: 519064440 }, { titleKey: 2048900569, descriptionKey: 2969109627 }] },
    { listTitleKey: 1449240431, groupIds: [34110], segments: [{ titleKey: 767465142, descriptionKey: 1734735203 }] },
    { listTitleKey: 4045101012, groupIds: [34120], segments: [{ titleKey: 308921891, descriptionKey: 1726588307 }] },
    { listTitleKey: 2653814858, groupIds: [34130], segments: [{ titleKey: 2189783169, descriptionKey: 1121429929 }] },
    { listTitleKey: 2213375712, groupIds: [34140, 34145], segments: [{ titleKey: 137688653, descriptionKey: 3389099 }, { titleKey: 1792504161, descriptionKey: 3516525510 }] },
    { listTitleKey: 4272703443, groupIds: [34150, 34155], segments: [{ titleKey: 4151121714, descriptionKey: 3307885360 }, { titleKey: 550001274, descriptionKey: 3997939746 }] },
    { listTitleKey: 806316271, groupIds: [34160], segments: [{ titleKey: 2688011438, descriptionKey: 2182299148 }] },
    { listTitleKey: 1550907840, groupIds: [34170], segments: [{ titleKey: 3611644228, descriptionKey: 3307253189 }] },
    { listTitleKey: 287511601, groupIds: [34180], segments: [{ titleKey: 478233283, descriptionKey: 2294972915 }] },
    { listTitleKey: 1349945465, groupIds: [34190, 34195], segments: [{ titleKey: 3895665603, descriptionKey: 977567459 }, { titleKey: 3335292298, descriptionKey: 1991311275 }] },
    { listTitleKey: 1501099020, groupIds: [34200, 34205], segments: [{ titleKey: 3974900296, descriptionKey: 3127069218 }] },
    { listTitleKey: 3412893165, groupIds: [34210, 34215], segments: [{ titleKey: 382639264, descriptionKey: 2623773402 }, { titleKey: 3665603744, descriptionKey: 3144918653 }] },
    { listTitleKey: 4160297321, groupIds: [34220, 34225], segments: [{ titleKey: 2941796748, descriptionKey: 2991478379 }, { titleKey: 1958381225, descriptionKey: 1268369978 }] },
    { listTitleKey: 2854211171, groupIds: [34230], segments: [{ titleKey: 3926608295, descriptionKey: 2994736897 }] },
    { listTitleKey: 1531541105, groupIds: [34240, 34245], segments: [{ titleKey: 3109022376, descriptionKey: 1925570620 }, { titleKey: 294127303, descriptionKey: 1887669411 }] },
    { listTitleKey: 3284629551, groupIds: [34250, 34255], segments: [{ titleKey: 1335977955, descriptionKey: 3404775232 }, { titleKey: 960412593, descriptionKey: 2369141067 }] },
    { listTitleKey: 3311172503, groupIds: [34260], segments: [{ titleKey: 3408302799, descriptionKey: 2937481946 }] },
    { listTitleKey: 2450777996, groupIds: [34270], segments: [{ titleKey: 1220533937, descriptionKey: 448684912 }] }
];
const MAIN_3_CHAPTER_4_GROUP_IDS = MAIN_3_CHAPTER_4_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_3_CHAPTER_4_EPISODE_GROUPS.length !== 27) throw new Error("Vol.3 Chapter 4 must contain exactly 27 episodes.");
if (MAIN_3_CHAPTER_4_GROUP_IDS.length !== 37 || new Set(MAIN_3_CHAPTER_4_GROUP_IDS).size !== 37) throw new Error("Vol.3 Chapter 4 GroupIds must contain 37 unique entries.");
if (MAIN_3_CHAPTER_4_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 36) throw new Error("Vol.3 Chapter 4 must contain 36 distinct plot summaries.");


// Vol.4 Chapter 1: RABBIT Squad, Operation Start
const MAIN_4_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 2397503491, groupIds: [41010], segments: [{ titleKey: 2575418392, descriptionKey: 22033557 }] },
    { listTitleKey: 4207670614, groupIds: [41020, 41025], segments: [{ titleKey: 3594487595, descriptionKey: 3574761045 }, { titleKey: 269659944, descriptionKey: 3399601485 }] },
    { listTitleKey: 3154526091, groupIds: [41030], segments: [{ titleKey: 3925139788, descriptionKey: 3147943515 }] },
    { listTitleKey: 3953685827, groupIds: [41040], segments: [{ titleKey: 3028720699, descriptionKey: 2352385492 }] },
    { listTitleKey: 3026335300, groupIds: [41050], segments: [{ titleKey: 2002976807, descriptionKey: 343907048 }] },
    { listTitleKey: 1192717401, groupIds: [41060], segments: [{ titleKey: 1691499850, descriptionKey: 1706575867 }] },
    { listTitleKey: 58574144, groupIds: [41070], segments: [{ titleKey: 3423941325, descriptionKey: 3800690627 }] },
    { listTitleKey: 3248764615, groupIds: [41080, 41085], segments: [{ titleKey: 1346916350, descriptionKey: 2689011259 }, { titleKey: 1989812613, descriptionKey: 1658521241 }] },
    { listTitleKey: 695524931, groupIds: [41090], segments: [{ titleKey: 4283874219, descriptionKey: 2057607723 }] },
    { listTitleKey: 421558596, groupIds: [41100, 41105], segments: [{ titleKey: 2671061263, descriptionKey: 1248308752 }, { titleKey: 841964058, descriptionKey: 2664679563 }] },
    { listTitleKey: 3082597649, groupIds: [41110], segments: [{ titleKey: 4069006275, descriptionKey: 3932457485 }] },
    { listTitleKey: 1015160012, groupIds: [41120], segments: [{ titleKey: 3138235130, descriptionKey: 1105239486 }] },
    { listTitleKey: 4076605926, groupIds: [41130], segments: [{ titleKey: 346541298, descriptionKey: 283423853 }] },
    { listTitleKey: 61914201, groupIds: [41140], segments: [{ titleKey: 2188950162, descriptionKey: 1844122045 }] },
    { listTitleKey: 375662107, groupIds: [41150], segments: [{ titleKey: 1905614692, descriptionKey: 3583459890 }] },
    { listTitleKey: 2327796837, groupIds: [41160], segments: [{ titleKey: 3162953850, descriptionKey: 251338756 }] },
    { listTitleKey: 988364225, groupIds: [41170], segments: [{ titleKey: 1172421243, descriptionKey: 2241435022 }] },
    { listTitleKey: 732783066, groupIds: [41180, 41185], segments: [{ titleKey: 140507024, descriptionKey: 3559020515 }, { titleKey: 1348297398, descriptionKey: 3884614313 }] },
    { listTitleKey: 1631049032, groupIds: [41190], segments: [{ titleKey: 3001093634, descriptionKey: 549448127 }] },
    { listTitleKey: 337460372, groupIds: [41200], segments: [{ titleKey: 1089763991, descriptionKey: 2732075377 }] }
];
const MAIN_4_CHAPTER_1_GROUP_IDS = MAIN_4_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_4_CHAPTER_1_EPISODE_GROUPS.length !== 20) throw new Error("Vol.4 Chapter 1 must contain exactly 20 episodes.");
if (MAIN_4_CHAPTER_1_GROUP_IDS.length !== 24 || new Set(MAIN_4_CHAPTER_1_GROUP_IDS).size !== 24) throw new Error("Vol.4 Chapter 1 GroupIds must contain 24 unique entries.");
if (MAIN_4_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 24) throw new Error("Vol.4 Chapter 1 must contain 24 distinct plot summaries.");


// Vol.4 Chapter 2: We Were RABBITs
const MAIN_4_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 2479115540, groupIds: [42010], segments: [{ titleKey: 2657253984, descriptionKey: 2098684420 }] },
    { listTitleKey: 3897198576, groupIds: [42020], segments: [{ titleKey: 3818520446, descriptionKey: 252378376 }] },
    { listTitleKey: 657249423, groupIds: [42030], segments: [{ titleKey: 1519446641, descriptionKey: 2004501637 }] },
    { listTitleKey: 1315835653, groupIds: [42040], segments: [{ titleKey: 2488756278, descriptionKey: 2671501519 }] },
    { listTitleKey: 2011282448, groupIds: [42050], segments: [{ titleKey: 942163621, descriptionKey: 3816355345 }] },
    { listTitleKey: 2725470145, groupIds: [42060], segments: [{ titleKey: 2758921771, descriptionKey: 4159709149 }] },
    { listTitleKey: 4249385104, groupIds: [42070], segments: [{ titleKey: 1587683690, descriptionKey: 1212060240 }] },
    { listTitleKey: 1517950623, groupIds: [42080], segments: [{ titleKey: 520211906, descriptionKey: 3987261099 }] },
    { listTitleKey: 1807383081, groupIds: [42090], segments: [{ titleKey: 1497265820, descriptionKey: 1641525659 }] },
    { listTitleKey: 1666090359, groupIds: [42100], segments: [{ titleKey: 1720696531, descriptionKey: 3618496825 }] },
    { listTitleKey: 3102531740, groupIds: [42110], segments: [{ titleKey: 115168734, descriptionKey: 3651125542 }] },
    { listTitleKey: 845059745, groupIds: [42120], segments: [{ titleKey: 2609050753, descriptionKey: 1905103418 }] },
    { listTitleKey: 29996248, groupIds: [42130], segments: [{ titleKey: 1718431036, descriptionKey: 1319244017 }] },
    { listTitleKey: 3778646028, groupIds: [42140], segments: [{ titleKey: 3006987774, descriptionKey: 2130705949 }] },
    { listTitleKey: 1591408418, groupIds: [42150], segments: [{ titleKey: 1786519907, descriptionKey: 1305326365 }] },
    { listTitleKey: 1041355560, groupIds: [42160], segments: [{ titleKey: 2062986205, descriptionKey: 4072771013 }] },
    { listTitleKey: 3773347584, groupIds: [42170, 42175], segments: [{ titleKey: 2788876369, descriptionKey: 318148566 }] },
    { listTitleKey: 1302872207, groupIds: [42180, 42185], segments: [{ titleKey: 1554714519, descriptionKey: 1900114770 }, { titleKey: 347599141, descriptionKey: 552425972 }] },
    { listTitleKey: 4098913271, groupIds: [42190, 42195], segments: [{ titleKey: 4105357213, descriptionKey: 2925617176 }] },
    { listTitleKey: 966506748, groupIds: [42200, 42205], segments: [{ titleKey: 965452976, descriptionKey: 1568447496 }, { titleKey: 1976030888, descriptionKey: 3156367598 }] },
    { listTitleKey: 3621858365, groupIds: [42210, 42215], segments: [{ titleKey: 892239188, descriptionKey: 2435344861 }] },
    { listTitleKey: 282798298, groupIds: [42220, 42225], segments: [{ titleKey: 3979027752, descriptionKey: 1693248650 }, { titleKey: 3373122807, descriptionKey: 2860466848 }] },
    { listTitleKey: 2136205846, groupIds: [42230, 42235], segments: [{ titleKey: 3729157719, descriptionKey: 875871241 }, { titleKey: 2757905344, descriptionKey: 340280301 }] },
    { listTitleKey: 3977308139, groupIds: [42240], segments: [{ titleKey: 696032468, descriptionKey: 253503154 }] }
];
const MAIN_4_CHAPTER_2_GROUP_IDS = MAIN_4_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_4_CHAPTER_2_EPISODE_GROUPS.length !== 24) throw new Error("Vol.4 Chapter 2 must contain exactly 24 episodes.");
if (MAIN_4_CHAPTER_2_GROUP_IDS.length !== 31 || new Set(MAIN_4_CHAPTER_2_GROUP_IDS).size !== 31) throw new Error("Vol.4 Chapter 2 GroupIds must contain 31 unique entries.");
if (MAIN_4_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 28) throw new Error("Vol.4 Chapter 2 must contain 28 distinct plot summaries.");


// Vol.5 Chapter 1: 如切切含苞时
const MAIN_5_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 19483641, groupIds: [51010], segments: [{ titleKey: 2141989400, descriptionKey: 3946132036 }] },
    { listTitleKey: 2001361300, groupIds: [51020, 51025], segments: [{ titleKey: 867945468, descriptionKey: 2534282816 }] },
    { listTitleKey: 743177683, groupIds: [51030], segments: [{ titleKey: 784650514, descriptionKey: 1005886133 }] },
    { listTitleKey: 1802339477, groupIds: [51040], segments: [{ titleKey: 3919672259, descriptionKey: 2802641052 }] },
    { listTitleKey: 2282806129, groupIds: [51050], segments: [{ titleKey: 3637226461, descriptionKey: 1078075001 }] },
    { listTitleKey: 3722936316, groupIds: [51060], segments: [{ titleKey: 2370772485, descriptionKey: 2706623289 }] },
    { listTitleKey: 877707716, groupIds: [51070], segments: [{ titleKey: 3399810198, descriptionKey: 1054335404 }] },
    { listTitleKey: 805259752, groupIds: [51080, 51085], segments: [{ titleKey: 4196717210, descriptionKey: 2076588919 }, { titleKey: 2273835101, descriptionKey: 3687320158 }] },
    { listTitleKey: 651585628, groupIds: [51090, 51095], segments: [{ titleKey: 3665538726, descriptionKey: 4273860323 }, { titleKey: 1700027356, descriptionKey: 3723106540 }] },
    { listTitleKey: 3034735417, groupIds: [51100], segments: [{ titleKey: 503705097, descriptionKey: 1747027451 }] },
    { listTitleKey: 2878631235, groupIds: [51110], segments: [{ titleKey: 2958590599, descriptionKey: 3591646746 }] },
    { listTitleKey: 3439809853, groupIds: [51120, 51125], segments: [{ titleKey: 398789845, descriptionKey: 1542367438 }] },
    { listTitleKey: 1486818554, groupIds: [51130], segments: [{ titleKey: 1013593128, descriptionKey: 1716918261 }] },
    { listTitleKey: 61222902, groupIds: [51140], segments: [{ titleKey: 3225732755, descriptionKey: 1744921907 }] },
    { listTitleKey: 102170658, groupIds: [51150], segments: [{ titleKey: 3704592008, descriptionKey: 1747430871 }] },
    { listTitleKey: 1193841508, groupIds: [51160], segments: [{ titleKey: 4268581401, descriptionKey: 143447072 }] },
    { listTitleKey: 322868110, groupIds: [51170], segments: [{ titleKey: 644791031, descriptionKey: 2513148571 }] },
    { listTitleKey: 154954208, groupIds: [51180, 51185], segments: [{ titleKey: 2982310612, descriptionKey: 1779959641 }] },
    { listTitleKey: 2798870110, groupIds: [51190], segments: [{ titleKey: 1944548097, descriptionKey: 3436163381 }] },
    { listTitleKey: 3473885457, groupIds: [51200, 51205], segments: [{ titleKey: 3203640400, descriptionKey: 1142989290 }, { titleKey: 930282140, descriptionKey: 790387478 }] },
    { listTitleKey: 2036231169, groupIds: [51210], segments: [{ titleKey: 4033191432, descriptionKey: 3274326348 }] },
    { listTitleKey: 895306301, groupIds: [51220, 51225], segments: [{ titleKey: 1742211216, descriptionKey: 1706685059 }, { titleKey: 3155421652, descriptionKey: 1197423923 }] },
    { listTitleKey: 3274601038, groupIds: [51230], segments: [{ titleKey: 3881819382, descriptionKey: 415440099 }] },
    { listTitleKey: 3189202531, groupIds: [51240, 51245], segments: [{ titleKey: 2046334446, descriptionKey: 1314809181 }, { titleKey: 3026137772, descriptionKey: 2364647164 }] },
    { listTitleKey: 1128641397, groupIds: [51250], segments: [{ titleKey: 1918408273, descriptionKey: 3492807103 }] },
    { listTitleKey: 4084189289, groupIds: [51260], segments: [{ titleKey: 2816211461, descriptionKey: 3813773295 }] }
];
const MAIN_5_CHAPTER_1_GROUP_IDS = MAIN_5_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_5_CHAPTER_1_EPISODE_GROUPS.length !== 26) throw new Error("Vol.5 Chapter 1 must contain exactly 26 episodes.");
if (MAIN_5_CHAPTER_1_GROUP_IDS.length !== 34 || new Set(MAIN_5_CHAPTER_1_GROUP_IDS).size !== 34) throw new Error("Vol.5 Chapter 1 GroupIds must contain 34 unique entries.");
if (MAIN_5_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 31) throw new Error("Vol.5 Chapter 1 must contain 31 distinct plot summaries.");


// Vol.5 Chapter 2: 致试图独自绽放的你
const MAIN_5_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 3040460587, groupIds: [52010], segments: [{ titleKey: 1478099875, descriptionKey: 2417637268 }] },
    { listTitleKey: 660149786, groupIds: [52020], segments: [{ titleKey: 2900210047, descriptionKey: 1286307520 }] },
    { listTitleKey: 3764645804, groupIds: [52030, 52035], segments: [{ titleKey: 2234435405, descriptionKey: 2388749549 }, { titleKey: 1536773814, descriptionKey: 1088037523 }] },
    { listTitleKey: 3945550559, groupIds: [52040], segments: [{ titleKey: 1501948804, descriptionKey: 2728089330 }] },
    { listTitleKey: 170790763, groupIds: [52050], segments: [{ titleKey: 756362788, descriptionKey: 3370516004 }] },
    { listTitleKey: 568071792, groupIds: [52060], segments: [{ titleKey: 1502304932, descriptionKey: 2057092328 }] },
    { listTitleKey: 2615112530, groupIds: [52070], segments: [{ titleKey: 1315750381, descriptionKey: 1205635506 }] },
    { listTitleKey: 2904752155, groupIds: [52080, 52085], segments: [{ titleKey: 3601732457, descriptionKey: 1301003702 }, { titleKey: 2063888527, descriptionKey: 639451166 }] },
    { listTitleKey: 3641881178, groupIds: [52090], segments: [{ titleKey: 3247570939, descriptionKey: 2246015017 }] },
    { listTitleKey: 1681866136, groupIds: [52100], segments: [{ titleKey: 3980407787, descriptionKey: 2999571268 }] },
    { listTitleKey: 3573756516, groupIds: [52115], segments: [{ titleKey: 1983223605, descriptionKey: 2421424457 }] },
    { listTitleKey: 2893168825, groupIds: [52120, 52125], segments: [{ titleKey: 1938968282, descriptionKey: 2793738644 }] },
    { listTitleKey: 2550093545, groupIds: [52130, 52135], segments: [{ titleKey: 3547088513, descriptionKey: 2202995269 }, { titleKey: 4125006944, descriptionKey: 1777447729 }] },
    { listTitleKey: 1445350690, groupIds: [52140, 52145], segments: [{ titleKey: 4101117820, descriptionKey: 369181728 }, { titleKey: 3465264177, descriptionKey: 3362951369 }] },
    { listTitleKey: 183187301, groupIds: [52150], segments: [{ titleKey: 2480664873, descriptionKey: 677728044 }] },
    { listTitleKey: 3119319743, groupIds: [52160], segments: [{ titleKey: 3145489761, descriptionKey: 3797308812 }] },
    { listTitleKey: 2348765235, groupIds: [52170], segments: [{ titleKey: 2543498820, descriptionKey: 3151250892 }] },
    { listTitleKey: 9483197, groupIds: [52180], segments: [{ titleKey: 2863107133, descriptionKey: 779115510 }] },
    { listTitleKey: 4171028165, groupIds: [52190, 52195], segments: [{ titleKey: 2017155360, descriptionKey: 3712861394 }, { titleKey: 1189578546, descriptionKey: 1384145819 }] },
    { listTitleKey: 2604763226, groupIds: [52200], segments: [{ titleKey: 1768696395, descriptionKey: 998522113 }] },
    { listTitleKey: 323029325, groupIds: [52210], segments: [{ titleKey: 2585962915, descriptionKey: 2317210858 }] },
    { listTitleKey: 2410040483, groupIds: [52220], segments: [{ titleKey: 3121894829, descriptionKey: 181107698 }] },
    { listTitleKey: 666607950, groupIds: [52230, 52235], segments: [{ titleKey: 1157713290, descriptionKey: 2624602144 }, { titleKey: 3836040692, descriptionKey: 4240906566 }] },
    { listTitleKey: 3211457685, groupIds: [52240, 52245], segments: [{ titleKey: 2248504721, descriptionKey: 2051393425 }] },
    { listTitleKey: 2734563438, groupIds: [52250], segments: [{ titleKey: 2455577687, descriptionKey: 1605542151 }] },
    { listTitleKey: 1205251233, groupIds: [52260, 52265], segments: [{ titleKey: 917558113, descriptionKey: 1719928471 }] },
    { listTitleKey: 1805494080, groupIds: [52270], segments: [{ titleKey: 688718966, descriptionKey: 3881859444 }] },
    { listTitleKey: 3801511261, groupIds: [52280], segments: [{ titleKey: 2049244668, descriptionKey: 2688582158 }] }
];
const MAIN_5_CHAPTER_2_GROUP_IDS = MAIN_5_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_5_CHAPTER_2_EPISODE_GROUPS.length !== 28) throw new Error("Vol.5 Chapter 2 must contain exactly 28 episodes.");
if (MAIN_5_CHAPTER_2_GROUP_IDS.length !== 37 || new Set(MAIN_5_CHAPTER_2_GROUP_IDS).size !== 37) throw new Error("Vol.5 Chapter 2 GroupIds must contain 37 unique entries.");
if (MAIN_5_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 34) throw new Error("Vol.5 Chapter 2 must contain 34 distinct plot summaries.");


// Vol.6 Chapter 1: 我们看不见的境界线
const MAIN_6_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 660159457, groupIds: [61010], segments: [{ titleKey: 4000054078, descriptionKey: 2422594773 }] },
    { listTitleKey: 848376546, groupIds: [61020], segments: [{ titleKey: 532006653, descriptionKey: 2547143426 }] },
    { listTitleKey: 898269442, groupIds: [61030], segments: [{ titleKey: 111254386, descriptionKey: 1745328622 }] },
    { listTitleKey: 2969650552, groupIds: [61040], segments: [{ titleKey: 3626524437, descriptionKey: 584715180 }] },
    { listTitleKey: 4110889738, groupIds: [61050], segments: [{ titleKey: 1890488107, descriptionKey: 4001607138 }] },
    { listTitleKey: 4112870231, groupIds: [61060], segments: [{ titleKey: 2647279451, descriptionKey: 2398297819 }] },
    { listTitleKey: 2912847546, groupIds: [61070], segments: [{ titleKey: 616126247, descriptionKey: 1590792391 }] },
    { listTitleKey: 125364875, groupIds: [61080, 61085], segments: [{ titleKey: 3549962588, descriptionKey: 2960207032 }] },
    { listTitleKey: 954693432, groupIds: [61090], segments: [{ titleKey: 441958419, descriptionKey: 1932143474 }] },
    { listTitleKey: 4201693791, groupIds: [61100], segments: [{ titleKey: 110027412, descriptionKey: 3724148201 }] },
    { listTitleKey: 3227134304, groupIds: [61110], segments: [{ titleKey: 1000503757, descriptionKey: 2403340386 }] },
    { listTitleKey: 1239802139, groupIds: [61120], segments: [{ titleKey: 2055487567, descriptionKey: 967522754 }] }
];
const MAIN_6_CHAPTER_1_GROUP_IDS = MAIN_6_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_6_CHAPTER_1_EPISODE_GROUPS.length !== 12) throw new Error("Vol.6 Chapter 1 must contain exactly 12 episodes.");
if (MAIN_6_CHAPTER_1_GROUP_IDS.length !== 13 || new Set(MAIN_6_CHAPTER_1_GROUP_IDS).size !== 13) throw new Error("Vol.6 Chapter 1 GroupIds must contain 13 unique entries.");
if (MAIN_6_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 12) throw new Error("Vol.6 Chapter 1 must contain 12 distinct plot summaries.");


// Vol.6 Chapter 2: 向那一刻宣告的诀别
const MAIN_6_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 872848962, groupIds: [62010], segments: [{ titleKey: 3636731330, descriptionKey: 1212815035 }] },
    { listTitleKey: 3128554770, groupIds: [62020, 62025], segments: [{ titleKey: 2933749245, descriptionKey: 1534532054 }] },
    { listTitleKey: 161728353, groupIds: [62030, 62035], segments: [{ titleKey: 3173705092, descriptionKey: 3227226913 }] },
    { listTitleKey: 3907677064, groupIds: [62040], segments: [{ titleKey: 3405121082, descriptionKey: 109795470 }] },
    { listTitleKey: 1476346705, groupIds: [62050], segments: [{ titleKey: 595564773, descriptionKey: 707791382 }] },
    { listTitleKey: 1460859923, groupIds: [62060], segments: [{ titleKey: 3321019633, descriptionKey: 4197219289 }] },
    { listTitleKey: 3673432265, groupIds: [62070], segments: [{ titleKey: 2868013820, descriptionKey: 2701311459 }] },
    { listTitleKey: 3369237614, groupIds: [62080], segments: [{ titleKey: 2431721991, descriptionKey: 2479727769 }] },
    { listTitleKey: 1756805644, groupIds: [62090], segments: [{ titleKey: 1126610494, descriptionKey: 2406560706 }] },
    { listTitleKey: 1742689031, groupIds: [62100, 62105], segments: [{ titleKey: 3885788221, descriptionKey: 1536976133 }, { titleKey: 3079854232, descriptionKey: 268023891 }] },
    { listTitleKey: 1223862361, groupIds: [62110, 62115], segments: [{ titleKey: 191984949, descriptionKey: 819645213 }, { titleKey: 3659317844, descriptionKey: 2478483447 }] }
];
const MAIN_6_CHAPTER_2_GROUP_IDS = MAIN_6_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_6_CHAPTER_2_EPISODE_GROUPS.length !== 11) throw new Error("Vol.6 Chapter 2 must contain exactly 11 episodes.");
if (MAIN_6_CHAPTER_2_GROUP_IDS.length !== 15 || new Set(MAIN_6_CHAPTER_2_GROUP_IDS).size !== 15) throw new Error("Vol.6 Chapter 2 GroupIds must contain 15 unique entries.");
if (MAIN_6_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 13) throw new Error("Vol.6 Chapter 2 must contain 13 distinct plot summaries.");


// Vol.6 Chapter 3: 为遗留未来而设的教会
const MAIN_6_CHAPTER_3_EPISODE_GROUPS = [
    { listTitleKey: 1311772992, groupIds: [63010], segments: [{ titleKey: 467501222, descriptionKey: 128005755 }] },
    { listTitleKey: 2258023316, groupIds: [63020], segments: [{ titleKey: 3404515189, descriptionKey: 1895929857 }] },
    { listTitleKey: 3878742547, groupIds: [63035], segments: [{ titleKey: 2295943221, descriptionKey: 539919597 }] },
    { listTitleKey: 1684276891, groupIds: [63040], segments: [{ titleKey: 1767825594, descriptionKey: 1703686333 }] },
    { listTitleKey: 3410314255, groupIds: [63050, 63055], segments: [{ titleKey: 2837190758, descriptionKey: 3901852665 }] },
    { listTitleKey: 642040734, groupIds: [63060], segments: [{ titleKey: 940208950, descriptionKey: 1386503884 }] },
    { listTitleKey: 2357991091, groupIds: [63070], segments: [{ titleKey: 2268459850, descriptionKey: 2418512983 }] },
    { listTitleKey: 2095438536, groupIds: [63080], segments: [{ titleKey: 1911255380, descriptionKey: 3554065651 }] },
    { listTitleKey: 529058699, groupIds: [63090], segments: [{ titleKey: 3711742589, descriptionKey: 2447597939 }] },
    { listTitleKey: 3125019647, groupIds: [63100], segments: [{ titleKey: 3406215762, descriptionKey: 809303219 }] }
];
const MAIN_6_CHAPTER_3_GROUP_IDS = MAIN_6_CHAPTER_3_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (MAIN_6_CHAPTER_3_EPISODE_GROUPS.length !== 10) throw new Error("Vol.6 Chapter 3 must contain exactly 10 episodes.");
if (MAIN_6_CHAPTER_3_GROUP_IDS.length !== 11 || new Set(MAIN_6_CHAPTER_3_GROUP_IDS).size !== 11) throw new Error("Vol.6 Chapter 3 GroupIds must contain 11 unique entries.");
if (MAIN_6_CHAPTER_3_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 10) throw new Error("Vol.6 Chapter 3 must contain 10 distinct plot summaries.");



const FINAL_VOLUME_CHAPTER_1_EPISODE_GROUPS = [
    { titleIndex: 0, descriptionIndexes: [0], groupIds: [101010] },
    { titleIndex: 1, descriptionIndexes: [1], groupIds: [101020] },
    { titleIndex: 2, descriptionIndexes: [2], groupIds: [101030] },
    { titleIndex: 3, descriptionIndexes: [3], groupIds: [101040] },
    { titleIndex: 4, descriptionIndexes: [4], groupIds: [101050] },
    { titleIndex: 5, descriptionIndexes: [5], groupIds: [101060] },
    { titleIndex: 6, descriptionIndexes: [6], groupIds: [101070] },
    { titleIndex: 7, descriptionIndexes: [7], groupIds: [101080] },
    { titleIndex: 8, descriptionIndexes: [8], groupIds: [101090] },
    { titleIndex: 9, descriptionIndexes: [9], groupIds: [101100] },
    { titleIndex: 10, descriptionIndexes: [10, 11], groupIds: [101110, 101115] },
    { titleIndex: 12, descriptionIndexes: [12], groupIds: [101120, 101125] },
    { titleIndex: 13, descriptionIndexes: [13, 14], groupIds: [101130, 101135] },
    { titleIndex: 15, descriptionIndexes: [15, 16], groupIds: [101140, 101145] },
    { titleIndex: 17, descriptionIndexes: [17], groupIds: [101150] }
];

for (const [index, group] of FINAL_VOLUME_CHAPTER_1_EPISODE_GROUPS.entries()) {
    if (!Number.isInteger(group.titleIndex) || !FINAL_VOLUME_CHAPTER_1_EPISODE_TITLE_TEXTS[group.titleIndex]) throw new Error(`Final Volume Chapter 1 episode group ${index} has an invalid titleIndex.`);
    if (!Array.isArray(group.descriptionIndexes) || group.descriptionIndexes.some((descriptionIndex) => !Number.isInteger(descriptionIndex) || !FINAL_VOLUME_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS[descriptionIndex])) throw new Error(`Final Volume Chapter 1 episode group ${index} has an invalid descriptionIndexes entry.`);
    if (!Array.isArray(group.groupIds) || !group.groupIds.length || group.groupIds.some((groupId) => !Number.isInteger(groupId) || groupId <= 0)) throw new Error(`Final Volume Chapter 1 episode group ${index} must contain valid GroupIds.`);
}

const FINAL_VOLUME_CHAPTER_2_EPISODE_GROUPS = [
    {
        "listTitleKey": 3803357745,
        "groupIds": [
            102010,
            102015
        ],
        "segments": [
            {
                "titleKey": 4283014959,
                "descriptionKey": 2829819827
            }
        ]
    },
    {
        "listTitleKey": 1574369200,
        "groupIds": [
            102020
        ],
        "segments": [
            {
                "titleKey": 2680676029,
                "descriptionKey": 25032020
            }
        ]
    },
    {
        "listTitleKey": 949590065,
        "groupIds": [
            102030
        ],
        "segments": [
            {
                "titleKey": 2666731161,
                "descriptionKey": 1645668012
            }
        ]
    },
    {
        "listTitleKey": 3413955509,
        "groupIds": [
            102040
        ],
        "segments": [
            {
                "titleKey": 420504687,
                "descriptionKey": 2800486956
            }
        ]
    },
    {
        "listTitleKey": 1430906894,
        "groupIds": [
            102050
        ],
        "segments": [
            {
                "titleKey": 2772818858,
                "descriptionKey": 2990932553
            }
        ]
    },
    {
        "listTitleKey": 2907173906,
        "groupIds": [
            102060,
            102065
        ],
        "segments": [
            {
                "titleKey": 3423693341,
                "descriptionKey": 2046452490
            }
        ]
    },
    {
        "listTitleKey": 1254665760,
        "groupIds": [
            102070,
            102075
        ],
        "segments": [
            {
                "titleKey": 1927454599,
                "descriptionKey": 4210922202
            }
        ]
    },
    {
        "listTitleKey": 349240534,
        "groupIds": [
            102080,
            102085
        ],
        "segments": [
            {
                "titleKey": 3817181433,
                "descriptionKey": 4286816204
            }
        ]
    },
    {
        "listTitleKey": 408346284,
        "groupIds": [
            102090,
            102095
        ],
        "segments": [
            {
                "titleKey": 3231049307,
                "descriptionKey": 1633487982
            }
        ]
    },
    {
        "listTitleKey": 1209885411,
        "groupIds": [
            102100,
            102105
        ],
        "segments": [
            {
                "titleKey": 3392176268,
                "descriptionKey": 2047690688
            }
        ]
    },
    {
        "listTitleKey": 3125061453,
        "groupIds": [
            102110,
            102115
        ],
        "segments": [
            {
                "titleKey": 1895070652,
                "descriptionKey": 2484586467
            }
        ]
    },
    {
        "listTitleKey": 2043655738,
        "groupIds": [
            102120,
            102125
        ],
        "segments": [
            {
                "titleKey": 874433887,
                "descriptionKey": 440838892
            }
        ]
    },
    {
        "listTitleKey": 1909665108,
        "groupIds": [
            102130,
            102135
        ],
        "segments": [
            {
                "titleKey": 3984911413,
                "descriptionKey": 2457016360
            }
        ]
    },
    {
        "listTitleKey": 3657994393,
        "groupIds": [
            102140,
            102145
        ],
        "segments": [
            {
                "titleKey": 1058019105,
                "descriptionKey": 660632900
            }
        ]
    },
    {
        "listTitleKey": 2755128006,
        "groupIds": [
            102150,
            102155
        ],
        "segments": [
            {
                "titleKey": 3708980353,
                "descriptionKey": 2859655258
            }
        ]
    },
    {
        "listTitleKey": 1566860373,
        "groupIds": [
            102160,
            102165
        ],
        "segments": [
            {
                "titleKey": 2432640477,
                "descriptionKey": 2053587049
            }
        ]
    },
    {
        "listTitleKey": 581500763,
        "groupIds": [
            102170,
            102175
        ],
        "segments": [
            {
                "titleKey": 3508513666,
                "descriptionKey": 1997816141
            }
        ]
    },
    {
        "listTitleKey": 147105729,
        "groupIds": [
            102180,
            102185
        ],
        "segments": [
            {
                "titleKey": 2129916519,
                "descriptionKey": 277931373
            },
            {
                "titleKey": 1644926925,
                "descriptionKey": 1124497200
            }
        ]
    },
    {
        "listTitleKey": 4141453375,
        "groupIds": [
            102190,
            102195
        ],
        "segments": [
            {
                "titleKey": 4129642388,
                "descriptionKey": 1310011068
            },
            {
                "titleKey": 581030933,
                "descriptionKey": 1263686991
            }
        ]
    },
    {
        "listTitleKey": 773760634,
        "groupIds": [
            102200,
            102205
        ],
        "segments": [
            {
                "titleKey": 3816433260,
                "descriptionKey": 3712581761
            },
            {
                "titleKey": 3792371391,
                "descriptionKey": 4154633485
            }
        ]
    },
    {
        "listTitleKey": 1450645678,
        "groupIds": [
            102210
        ],
        "segments": [
            {
                "titleKey": 1690517337,
                "descriptionKey": 1535882269
            }
        ]
    }
];

const FINAL_VOLUME_CHAPTER_3_EPISODE_GROUPS = [
    { listTitleKey: 3189127080, groupIds: [103010], segments: [{ titleKey: 762919617, descriptionKey: 411556707 }] },
    { listTitleKey: 2505152766, groupIds: [103020], segments: [{ titleKey: 1367106300, descriptionKey: 2890072437 }] },
    { listTitleKey: 4194494985, groupIds: [103030], segments: [{ titleKey: 3531850351, descriptionKey: 2437317342 }] },
    { listTitleKey: 3864681941, groupIds: [103040], segments: [{ titleKey: 267855655, descriptionKey: 1729905057 }] },
    { listTitleKey: 2563238680, groupIds: [103050, 103055], segments: [{ titleKey: 1811510733, descriptionKey: 2105960912 }, { titleKey: 4076541312, descriptionKey: 1035243973 }] },
    { listTitleKey: 101736075, groupIds: [103060], segments: [{ titleKey: 3561957851, descriptionKey: 2790127767 }] },
    { listTitleKey: 2502396845, groupIds: [103070], segments: [{ titleKey: 1997883390, descriptionKey: 1562900906 }] },
    { listTitleKey: 3098365086, groupIds: [103080], segments: [{ titleKey: 947511423, descriptionKey: 1309794530 }] },
    { listTitleKey: 1735256128, groupIds: [103090], segments: [{ titleKey: 1095169701, descriptionKey: 3567564752 }] },
    { listTitleKey: 118471668, groupIds: [103100], segments: [{ titleKey: 1605244826, descriptionKey: 743266950 }] },
    { listTitleKey: 2875986649, groupIds: [103110], segments: [{ titleKey: 1510466922, descriptionKey: 206962437 }] },
    { listTitleKey: 1651139013, groupIds: [103120], segments: [{ titleKey: 440319067, descriptionKey: 2333920900 }] },
    { listTitleKey: 2624237367, groupIds: [103130], segments: [{ titleKey: 3249116561, descriptionKey: 4072004648 }] },
    { listTitleKey: 2131226747, groupIds: [103140, 103145], segments: [{ titleKey: 535154781, descriptionKey: 2875406175 }] },
    { listTitleKey: 2439350988, groupIds: [103150], segments: [{ titleKey: 37805264, descriptionKey: 3286452789 }] },
    { listTitleKey: 2154746735, groupIds: [103160], segments: [{ titleKey: 2495904841, descriptionKey: 2599365756 }] }
];

const FINAL_VOLUME_CHAPTER_3_GROUP_IDS = FINAL_VOLUME_CHAPTER_3_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (FINAL_VOLUME_CHAPTER_3_EPISODE_GROUPS.length !== 16) throw new Error("Final Volume Chapter 3 must contain exactly 16 episodes.");
if (FINAL_VOLUME_CHAPTER_3_GROUP_IDS.length !== 18 || new Set(FINAL_VOLUME_CHAPTER_3_GROUP_IDS).size !== 18) throw new Error("Final Volume Chapter 3 GroupIds must contain 18 unique entries.");

if (FINAL_VOLUME_CHAPTER_2_EPISODE_GROUPS.length !== 21) throw new Error("Final Volume Chapter 2 must contain exactly 21 episodes.");
const FINAL_VOLUME_CHAPTER_2_GROUP_IDS = FINAL_VOLUME_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (FINAL_VOLUME_CHAPTER_2_GROUP_IDS.length !== 37 || new Set(FINAL_VOLUME_CHAPTER_2_GROUP_IDS).size !== 37) throw new Error("Final Volume Chapter 2 GroupIds must contain 37 unique entries.");

const PROLOGUE_EPISODE_GROUPS = [
    { titleKey: 2063358844, segments: [{ titleKey: 1190451628, descriptionKey: 1058709048, groupId: 11000 }, { titleKey: 2669596529, descriptionKey: 1471825002, groupId: 11001 }] },
    { titleKey: 3927454269, segments: [{ titleKey: 89362963, descriptionKey: 1661247484, groupId: 11002 }, { titleKey: 737161669, descriptionKey: 1938490976, groupId: 11006 }, { titleKey: 2421559898, descriptionKey: 516426802, groupId: 11007 }, { titleKey: 369258066, descriptionKey: 1897585705, groupId: 11003 }, { titleKey: 3240627074, descriptionKey: 3773339621, groupId: 11004 }, { titleKey: 1964993858, descriptionKey: 4155740391, groupId: 11005 }, { titleKey: 2720876549, descriptionKey: 536907202, groupId: 11008 }] }
];

function getLocalizedRecordText(record, language) {
    return record?.Key == null ? "" : getTextByKey([record], record.Key, language);
}

export function getFinalVolumeChapters(language = "cn") {
    return MAIN_STORY_CHAPTER_TEXTS.filter((chapter) => chapter.volumeId === 100).sort((a, b) => a.number - b.number).map((chapter, index) => {
        const titleRecord = MAIN_STORY_CHAPTER_TITLE_TEXTS.find((record) => record.Key === chapter.titleKey);
        const descriptionRecord = MAIN_STORY_CHAPTER_DESCRIPTION_TEXTS.find((record) => record.Key === chapter.descriptionKey);
        const title = getLocalizedRecordText(titleRecord, language);
        return { id: chapter.id, number: chapter.number, title, displayTitle: title, titleKey: chapter.titleKey, description: getLocalizedRecordText(descriptionRecord, language), descriptionKey: chapter.descriptionKey, imageFile: FINAL_VOLUME_CHAPTER_IMAGES[index] };
    });
}

export function getFinalVolumeChapter1Episodes(language = "cn") {
    return FINAL_VOLUME_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const titleRecord = FINAL_VOLUME_CHAPTER_1_EPISODE_TITLE_TEXTS[group.titleIndex];
        const groupIds = [...group.groupIds];
        const description = group.descriptionIndexes.map((descriptionIndex) => getLocalizedRecordText(FINAL_VOLUME_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS[descriptionIndex], language)).filter(Boolean).join("\n");
        return { id: `final-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: titleRecord.Key, GroupId: groupIds[0], GroupIds: groupIds, title: getLocalizedRecordText(titleRecord, language), description };
    }).reverse();
}

export function getMain1Chapter1Episodes(language = "cn") {
    return MAIN_1_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_1_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.1 Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_1_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_1_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.1 Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-1-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain1Chapter2Episodes(language = "cn") {
    return MAIN_1_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_1_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.1 Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_1_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_1_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.1 Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-1-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain1Chapter3Episodes(language = "cn") {
    return MAIN_1_CHAPTER_3_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_1_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.1 Chapter 3 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_1_CHAPTER_3_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_1_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.1 Chapter 3 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-1-chapter-3-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain2Chapter1Episodes(language = "cn") {
    return MAIN_2_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_2_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.2 Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_2_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_2_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.2 Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-2-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain2Chapter2Episodes(language = "cn") {
    return MAIN_2_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_2_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.2 Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_2_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_2_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.2 Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-2-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain3Chapter1Episodes(language = "cn") {
    return MAIN_3_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_3_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.3 Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_3_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_3_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.3 Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-3-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}



export function getMain3Chapter2Episodes(language = "cn") {
    return MAIN_3_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_3_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.3 Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_3_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_3_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.3 Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-3-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}



export function getMain3Chapter3Episodes(language = "cn") {
    return MAIN_3_CHAPTER_3_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_3_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.3 Chapter 3 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_3_CHAPTER_3_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_3_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.3 Chapter 3 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-3-chapter-3-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain3Chapter4Episodes(language = "cn") {
    return MAIN_3_CHAPTER_4_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_3_CHAPTER_4_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.3 Chapter 4 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_3_CHAPTER_4_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_3_CHAPTER_4_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.3 Chapter 4 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-3-chapter-4-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}



export function getMain4Chapter1Episodes(language = "cn") {
    return MAIN_4_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_4_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.4 Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_4_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_4_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.4 Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-4-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain4Chapter2Episodes(language = "cn") {
    return MAIN_4_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_4_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.4 Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_4_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_4_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.4 Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-4-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}



export function getMain5Chapter1Episodes(language = "cn") {
    return MAIN_5_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_5_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.5 Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_5_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_5_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.5 Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-5-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain5Chapter2Episodes(language = "cn") {
    return MAIN_5_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_5_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.5 Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_5_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_5_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.5 Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-5-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}



export function getMain6Chapter1Episodes(language = "cn") {
    return MAIN_6_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_6_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.6 Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_6_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_6_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.6 Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-6-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain6Chapter2Episodes(language = "cn") {
    return MAIN_6_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_6_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.6 Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_6_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_6_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.6 Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-6-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getMain6Chapter3Episodes(language = "cn") {
    return MAIN_6_CHAPTER_3_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = MAIN_6_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Vol.6 Chapter 3 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = MAIN_6_CHAPTER_3_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = MAIN_6_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Vol.6 Chapter 3 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `main-6-chapter-3-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getFinalVolumeChapter2Episodes(language = "cn") {
    return FINAL_VOLUME_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = FINAL_VOLUME_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length) throw new Error(`Invalid Final Volume Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = FINAL_VOLUME_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = FINAL_VOLUME_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Final Volume Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const firstSegment = segments[0];
        const groupIds = [...group.groupIds];
        return { id: `final-chapter-2-episode-${index + 1}`, number: index + 1, key: listTitleRecord.Key, title: getLocalizedRecordText(listTitleRecord, language), selectionTitle: getLocalizedRecordText(listTitleRecord, language), description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


export function getFinalVolumeChapter3Episodes(language = "cn") {
    return FINAL_VOLUME_CHAPTER_3_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = FINAL_VOLUME_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Final Volume Chapter 3 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = FINAL_VOLUME_CHAPTER_3_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = FINAL_VOLUME_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Final Volume Chapter 3 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const firstSegment = segments[0];
        const groupIds = [...group.groupIds];
        return { id: `final-chapter-3-episode-${index + 1}`, number: index + 1, key: listTitleRecord.Key, title: getLocalizedRecordText(listTitleRecord, language), selectionTitle: getLocalizedRecordText(listTitleRecord, language), description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}



const FINAL_VOLUME_CHAPTER_4_EPISODE_GROUPS = [
    { listTitleKey: 2750448144, groupIds: [104010], segments: [{ titleKey: 1490470304, descriptionKey: 1765923020 }] },
    { listTitleKey: 4058863001, groupIds: [104020], segments: [{ titleKey: 3647243136, descriptionKey: 2615819851 }] },
    { listTitleKey: 142360914, groupIds: [104030, 104035], segments: [{ titleKey: 3257700775, descriptionKey: 3695169812 }] },
    { listTitleKey: 439686079, groupIds: [104040], segments: [{ titleKey: 3387237276, descriptionKey: 2048912704 }] },
    { listTitleKey: 3030643080, groupIds: [104050], segments: [{ titleKey: 828369729, descriptionKey: 4054721821 }] },
    { listTitleKey: 1486924515, groupIds: [104060], segments: [{ titleKey: 2057330540, descriptionKey: 1214415501 }] },
    { listTitleKey: 2996757983, groupIds: [104070, 104071], segments: [{ titleKey: 2106964121, descriptionKey: 248567209 }] },
    { listTitleKey: 1194754866, groupIds: [104080], segments: [{ titleKey: 301154037, descriptionKey: 3245849038 }] },
    { listTitleKey: 294038521, groupIds: [104090], segments: [{ titleKey: 3096659346, descriptionKey: 2589530285 }] },
    { listTitleKey: 781634895, groupIds: [104100], segments: [{ titleKey: 1378875601, descriptionKey: 1401260434 }] },
    { listTitleKey: 484916959, groupIds: [104110], segments: [{ titleKey: 2819824296, descriptionKey: 3130167285 }] },
    { listTitleKey: 2971286506, groupIds: [104120], segments: [{ titleKey: 1389029183, descriptionKey: 2385825589 }] }
];
const FINAL_VOLUME_CHAPTER_4_GROUP_IDS = FINAL_VOLUME_CHAPTER_4_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (FINAL_VOLUME_CHAPTER_4_EPISODE_GROUPS.length !== 12) throw new Error("Final Volume Chapter 4 must contain exactly 12 episodes.");
if (FINAL_VOLUME_CHAPTER_4_GROUP_IDS.length !== 14 || new Set(FINAL_VOLUME_CHAPTER_4_GROUP_IDS).size !== 14) throw new Error("Final Volume Chapter 4 GroupIds must contain 14 unique entries.");

export function getFinalVolumeChapter4Episodes(language = "cn") {
    return FINAL_VOLUME_CHAPTER_4_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = FINAL_VOLUME_CHAPTER_4_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Final Volume Chapter 4 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = FINAL_VOLUME_CHAPTER_4_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = FINAL_VOLUME_CHAPTER_4_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Final Volume Chapter 4 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const firstSegment = segments[0];
        const groupIds = [...group.groupIds];
        return { id: `final-chapter-4-episode-${index + 1}`, number: index + 1, key: listTitleRecord.Key, title: getLocalizedRecordText(listTitleRecord, language), selectionTitle: getLocalizedRecordText(listTitleRecord, language), description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}

export function getPrologueEpisodes(language = "cn") {
    return PROLOGUE_EPISODE_GROUPS.map((group, index) => {
        const titleRecord = PROLOGUE_EPISODE_TITLE_TEXTS.find((record) => record.Key === group.titleKey);
        const segments = group.segments.map((segment) => {
            const segmentTitle = PROLOGUE_EPISODE_SEGMENT_TITLE_TEXTS.find((record) => record.Key === segment.titleKey);
            const descriptionRecord = PROLOGUE_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segment.descriptionKey);
            if (!segmentTitle || !descriptionRecord || !Number.isInteger(segment.groupId) || segment.groupId <= 0) throw new Error(`Invalid Prologue episode segment in group ${index}.`);
            return { title: getLocalizedRecordText(segmentTitle, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: segment.groupId };
        });
        if (!titleRecord || !segments.length) throw new Error(`Invalid Prologue episode configuration at index ${index}.`);
        const groupIds = segments.map((segment) => segment.GroupId);
        const firstSegment = segments[0];
        return {
            id: `prologue-episode-${index + 1}`,
            number: index + 1,
            key: titleRecord.Key,
            GroupId: groupIds[0],
            GroupIds: groupIds,
            title: getLocalizedRecordText(titleRecord, language),
            description: firstSegment.description,
            previewTitle: firstSegment.title,
            previewDescription: firstSegment.description,
            segments
        };
    });
}



// 第一部 EX 篇第一章：智慧之蛇
const SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 428765641, groupIds: [90000005], segments: [{ titleKey: 529494305, descriptionKey: 1469010340 }] },
    { listTitleKey: 100510045, groupIds: [90000010, 90000015], segments: [{ titleKey: 4023853209, descriptionKey: 189432679 }] },
    { listTitleKey: 3069815514, groupIds: [90000020, 90000025], segments: [{ titleKey: 1422577933, descriptionKey: 2843895192 }, { titleKey: 1059870051, descriptionKey: 3068454990 }] },
    { listTitleKey: 1962642710, groupIds: [90000030, 90000035], segments: [{ titleKey: 3315711680, descriptionKey: 3340045351 }, { titleKey: 3630681780, descriptionKey: 2698692115 }] },
    { listTitleKey: 3702125824, groupIds: [90000040, 90000045], segments: [{ titleKey: 1479814242, descriptionKey: 2680918037 }, { titleKey: 3380544103, descriptionKey: 3949064449 }] },
    { listTitleKey: 3956142769, groupIds: [90000050, 90000055], segments: [{ titleKey: 506019365, descriptionKey: 3873431977 }, { titleKey: 1863443665, descriptionKey: 1948729357 }] },
    { listTitleKey: 3964175738, groupIds: [90000060, 90000065], segments: [{ titleKey: 1314827672, descriptionKey: 1946225899 }, { titleKey: 3471734764, descriptionKey: 1319567956 }] },
    { listTitleKey: 2711103069, groupIds: [90000070, 90000075], segments: [{ titleKey: 3712282347, descriptionKey: 4242492004 }, { titleKey: 1077948220, descriptionKey: 1727121677 }] },
    { listTitleKey: 3674665076, groupIds: [90000080, 90000085], segments: [{ titleKey: 2463515054, descriptionKey: 269786633 }, { titleKey: 3486599629, descriptionKey: 1889759018 }] },
    { listTitleKey: 2995876508, groupIds: [90000090, 90000095], segments: [{ titleKey: 158189420, descriptionKey: 348646891 }, { titleKey: 2755208336, descriptionKey: 93697169 }] },
    { listTitleKey: 3683476474, groupIds: [90000100, 90000105], segments: [{ titleKey: 3308823291, descriptionKey: 4206145855 }, { titleKey: 2077878325, descriptionKey: 1447392427 }] },
    { listTitleKey: 3352446159, groupIds: [90000110], segments: [{ titleKey: 3490547011, descriptionKey: 1908426204 }] },
    { listTitleKey: 1213587257, groupIds: [90000120], segments: [{ titleKey: 1029543648, descriptionKey: 2387771660 }] },
    { listTitleKey: 2200963420, groupIds: [90000130], segments: [{ titleKey: 616793555, descriptionKey: 311130254 }] },
    { listTitleKey: 3882281779, groupIds: [90000140, 90000145], segments: [{ titleKey: 3869432926, descriptionKey: 2608662417 }] },
    { listTitleKey: 438412207, groupIds: [90000150, 90000155], segments: [{ titleKey: 713715481, descriptionKey: 3021235872 }, { titleKey: 2827062239, descriptionKey: 2856558094 }] },
    { listTitleKey: 2878541925, groupIds: [90000160, 90000165], segments: [{ titleKey: 822341698, descriptionKey: 1066916150 }, { titleKey: 3264652544, descriptionKey: 1245122403 }] },
];
const SPECIAL_OPERATION_CHAPTER_1_GROUP_IDS = SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.length !== 17) throw new Error("EX Chapter 1 must contain exactly 17 episodes.");
if (SPECIAL_OPERATION_CHAPTER_1_GROUP_IDS.length !== 30 || new Set(SPECIAL_OPERATION_CHAPTER_1_GROUP_IDS).size !== 30) throw new Error("EX Chapter 1 GroupIds must contain 30 unique entries.");
if (SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 28) throw new Error("EX Chapter 1 must contain 28 distinct plot summaries.");

export function getSpecialOperationChapter1Episodes(language = "cn") {
    return SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SPECIAL_OPERATION_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid EX Chapter 1 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = SPECIAL_OPERATION_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = SPECIAL_OPERATION_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid EX Chapter 1 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `special-operation-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


// 第一部 EX 篇第二章：炎之剑
const SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 358086936, groupIds: [90001010, 90001015], segments: [{ titleKey: 3548705024, descriptionKey: 2425401843 }] },
    { listTitleKey: 2516630131, groupIds: [90001020], segments: [{ titleKey: 551131180, descriptionKey: 2841988677 }] },
    { listTitleKey: 2294691333, groupIds: [90001030, 90001035], segments: [{ titleKey: 2043648272, descriptionKey: 2884472887 }] },
    { listTitleKey: 3534115558, groupIds: [90001040, 90001045], segments: [{ titleKey: 1005599474, descriptionKey: 2544400411 }, { titleKey: 3923341767, descriptionKey: 1904785569 }] },
    { listTitleKey: 1628002814, groupIds: [90001050], segments: [{ titleKey: 1823733174, descriptionKey: 2945817621 }] },
    { listTitleKey: 3072462656, groupIds: [90001060, 90001065], segments: [{ titleKey: 1631119254, descriptionKey: 1050651750 }, { titleKey: 574598016, descriptionKey: 4279843049 }] },
    { listTitleKey: 758736751, groupIds: [90001070, 90001075], segments: [{ titleKey: 2090944563, descriptionKey: 1718287943 }] },
    { listTitleKey: 3927093146, groupIds: [90001080, 90001085], segments: [{ titleKey: 961035866, descriptionKey: 3546030828 }] },
    { listTitleKey: 1965508337, groupIds: [90001090, 90001095], segments: [{ titleKey: 3346775331, descriptionKey: 3315060759 }] },
    { listTitleKey: 3523317706, groupIds: [90001100], segments: [{ titleKey: 2335282203, descriptionKey: 2709748594 }] },
    { listTitleKey: 496226031, groupIds: [90001110], segments: [{ titleKey: 885592867, descriptionKey: 3137797237 }] },
    { listTitleKey: 1440424260, groupIds: [90001120], segments: [{ titleKey: 1916781739, descriptionKey: 2946163375 }] },
    { listTitleKey: 3972748514, groupIds: [90001130], segments: [{ titleKey: 449608825, descriptionKey: 3964422957 }] },
    { listTitleKey: 1895532707, groupIds: [90001140], segments: [{ titleKey: 3730054126, descriptionKey: 918056516 }] },
    { listTitleKey: 526304526, groupIds: [90001150], segments: [{ titleKey: 1551417428, descriptionKey: 1503724758 }] },
    { listTitleKey: 2954617704, groupIds: [90001160], segments: [{ titleKey: 154885673, descriptionKey: 2861808365 }] },
    { listTitleKey: 833660964, groupIds: [90001170], segments: [{ titleKey: 2341910534, descriptionKey: 11687384 }] },
    { listTitleKey: 4043832319, groupIds: [90001180], segments: [{ titleKey: 1569528324, descriptionKey: 4037519386 }] },
    { listTitleKey: 3351623485, groupIds: [90001190], segments: [{ titleKey: 3790659265, descriptionKey: 155720155 }] },
    { listTitleKey: 2493224505, groupIds: [90001200], segments: [{ titleKey: 3596378136, descriptionKey: 1920548047 }] },
    { listTitleKey: 3906663605, groupIds: [90001210], segments: [{ titleKey: 1037621827, descriptionKey: 1149078827 }] },
    { listTitleKey: 1204121545, groupIds: [90001220], segments: [{ titleKey: 970117290, descriptionKey: 2535625821 }] },
    { listTitleKey: 3132673533, groupIds: [90001230], segments: [{ titleKey: 511519552, descriptionKey: 1466156168 }] },
    { listTitleKey: 4228945675, groupIds: [90001240, 90001245], segments: [{ titleKey: 936873299, descriptionKey: 4223743560 }, { titleKey: 496982772, descriptionKey: 3900875224 }] },
    { listTitleKey: 1085491515, groupIds: [90001250], segments: [{ titleKey: 1824821498, descriptionKey: 3833255451 }] },
    { listTitleKey: 363865601, groupIds: [90001260], segments: [{ titleKey: 4008661849, descriptionKey: 2525296454 }] },
    { listTitleKey: 107346474, groupIds: [90001270], segments: [{ titleKey: 2729836691, descriptionKey: 136720262 }] },
    { listTitleKey: 3286596724, groupIds: [90001280, 90001285], segments: [{ titleKey: 3073755727, descriptionKey: 3163271687 }] },
    { listTitleKey: 3128067159, groupIds: [90001290], segments: [{ titleKey: 2792903995, descriptionKey: 2134538426 }] },
    { listTitleKey: 1521450147, groupIds: [90001300], segments: [{ titleKey: 1690242507, descriptionKey: 1325603657 }] },
    { listTitleKey: 3349715230, groupIds: [90001310], segments: [{ titleKey: 184373574, descriptionKey: 3023142440 }] }
];
const SPECIAL_OPERATION_CHAPTER_2_GROUP_IDS = SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.length !== 31) throw new Error("EX Chapter 2 must contain exactly 31 episodes.");
if (SPECIAL_OPERATION_CHAPTER_2_GROUP_IDS.length !== 40 || new Set(SPECIAL_OPERATION_CHAPTER_2_GROUP_IDS).size !== 40) throw new Error("EX Chapter 2 GroupIds must contain 40 unique entries.");
if (SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 34) throw new Error("EX Chapter 2 must contain 34 distinct plot summaries.");

export function getSpecialOperationChapter2Episodes(language = "cn") {
    return SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SPECIAL_OPERATION_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid EX Chapter 2 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = SPECIAL_OPERATION_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = SPECIAL_OPERATION_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid EX Chapter 2 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `special-operation-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}

// 第一部 EX 篇第三章：不离一体的天空
const SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS = [
    { listTitleKey: 2715404679, groupIds: [90002010], segments: [{ titleKey: 1248976768, descriptionKey: 3619955884 }] },
    { listTitleKey: 1722274204, groupIds: [90002020, 90002025], segments: [{ titleKey: 1168753793, descriptionKey: 336968138 }, { titleKey: 2002638423, descriptionKey: 3028268111 }] },
    { listTitleKey: 1519283510, groupIds: [90002030, 90002035], segments: [{ titleKey: 3177071285, descriptionKey: 2303893679 }] },
    { listTitleKey: 1107490702, groupIds: [90002040, 90002045], segments: [{ titleKey: 214074372, descriptionKey: 1884002597 }, { titleKey: 2571317127, descriptionKey: 1323222179 }] },
    { listTitleKey: 3374101199, groupIds: [90002050], segments: [{ titleKey: 2992750518, descriptionKey: 3609466202 }] },
    { listTitleKey: 1209591156, groupIds: [90002060], segments: [{ titleKey: 2416613269, descriptionKey: 826414171 }] },
    { listTitleKey: 1718981839, groupIds: [90002070], segments: [{ titleKey: 3216433831, descriptionKey: 4160457237 }] },
    { listTitleKey: 3640769502, groupIds: [90002080], segments: [{ titleKey: 1631198209, descriptionKey: 3151540886 }] },
    { listTitleKey: 168299734, groupIds: [90002090], segments: [{ titleKey: 3113450790, descriptionKey: 2593411020 }] },
    { listTitleKey: 3485205928, groupIds: [90002100], segments: [{ titleKey: 268151081, descriptionKey: 1804535969 }] },
    { listTitleKey: 4007061925, groupIds: [90002110], segments: [{ titleKey: 2213748891, descriptionKey: 877292052 }] },
    { listTitleKey: 460288105, groupIds: [90002120], segments: [{ titleKey: 1610181717, descriptionKey: 1609906608 }] },
    { listTitleKey: 1059185026, groupIds: [90002130], segments: [{ titleKey: 3266951101, descriptionKey: 1429223696 }] },
    { listTitleKey: 3581890548, groupIds: [90002140], segments: [{ titleKey: 179336707, descriptionKey: 1212131679 }] },
    { listTitleKey: 1409001145, groupIds: [90002150], segments: [{ titleKey: 4252741157, descriptionKey: 1411118203 }] },
    { listTitleKey: 971524931, groupIds: [90002160], segments: [{ titleKey: 1450281282, descriptionKey: 2248275207 }] },
    { listTitleKey: 792755288, groupIds: [90002170], segments: [{ titleKey: 3039454998, descriptionKey: 387799273 }] },
    { listTitleKey: 628256789, groupIds: [90002180], segments: [{ titleKey: 2630575492, descriptionKey: 155023135 }] },
    { listTitleKey: 2279439616, groupIds: [90002190], segments: [{ titleKey: 989521324, descriptionKey: 3172741442 }] },
    { listTitleKey: 2678794434, groupIds: [90002200], segments: [{ titleKey: 788839122, descriptionKey: 4170445955 }] },
    { listTitleKey: 155885901, groupIds: [90002210], segments: [{ titleKey: 3971749784, descriptionKey: 1216215933 }] },
    { listTitleKey: 145205003, groupIds: [90002220], segments: [{ titleKey: 1621089821, descriptionKey: 2064057481 }] },
    { listTitleKey: 336130013, groupIds: [90002230], segments: [{ titleKey: 1579660491, descriptionKey: 138245217 }] },
    { listTitleKey: 6796833, groupIds: [90002240, 90002241, 90002242], segments: [{ titleKey: 837935515, descriptionKey: 107725596 }] },
    { listTitleKey: 1794790683, groupIds: [90002250], segments: [{ titleKey: 4183542679, descriptionKey: 4240432476 }] },
    { listTitleKey: 3451409310, groupIds: [90002260], segments: [{ titleKey: 117946491, descriptionKey: 146880641 }] }
];
const SPECIAL_OPERATION_CHAPTER_3_GROUP_IDS = SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.length !== 26) throw new Error("EX Chapter 3 must contain exactly 26 episodes.");
if (SPECIAL_OPERATION_CHAPTER_3_GROUP_IDS.length !== 31 || new Set(SPECIAL_OPERATION_CHAPTER_3_GROUP_IDS).size !== 31) throw new Error("EX Chapter 3 GroupIds must contain 31 unique entries.");
if (SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 28) throw new Error("EX Chapter 3 must contain 28 distinct plot summaries.");

export function getSpecialOperationChapter3Episodes(language = "cn") {
    return SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SPECIAL_OPERATION_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid EX Chapter 3 episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = SPECIAL_OPERATION_CHAPTER_3_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = SPECIAL_OPERATION_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid EX Chapter 3 segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `special-operation-chapter-3-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


// 第二部 EX 篇第1章：按提供的列表与 GroupId 映射。
const SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 2479362182, groupIds: [90100010], segments: [{ titleKey: 3599070940, descriptionKey: 1780733194 }] },
    { listTitleKey: 1142156609, groupIds: [90100020], segments: [{ titleKey: 3350929154, descriptionKey: 4268210737 }] },
    { listTitleKey: 2539227748, groupIds: [90100030], segments: [{ titleKey: 1745364049, descriptionKey: 2002791633 }] },
    { listTitleKey: 3119530007, groupIds: [90100040], segments: [{ titleKey: 1500063239, descriptionKey: 3830197242 }] },
    { listTitleKey: 3738848167, groupIds: [90100050], segments: [{ titleKey: 3890647442, descriptionKey: 462822871 }] },
    { listTitleKey: 2395262420, groupIds: [90100060], segments: [{ titleKey: 1210340112, descriptionKey: 2755602640 }] },
    { listTitleKey: 3633488086, groupIds: [90100070], segments: [{ titleKey: 2620890405, descriptionKey: 1869455062 }] },
    { listTitleKey: 2193613907, groupIds: [90100080], segments: [{ titleKey: 1289441933, descriptionKey: 1473250037 }] },
    { listTitleKey: 2982681504, groupIds: [90100090], segments: [{ titleKey: 2449096511, descriptionKey: 1411259920 }] },
    { listTitleKey: 944924438, groupIds: [90100100, 90100105], segments: [{ titleKey: 2338801941, descriptionKey: 2311301627 }, { titleKey: 1663922802, descriptionKey: 1425272534 }] },
    { listTitleKey: 3612956267, groupIds: [90100110, 90100111, 90100112], segments: [{ titleKey: 768002174, descriptionKey: 1409392123 }, { titleKey: 2813820339, descriptionKey: 738638449 }] },
];
const SERIES2_SPECIAL_OPERATION_CHAPTER_1_GROUP_IDS = SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.length !== 11) throw new Error("Series 2 EX Chapter 1 must contain exactly 11 episodes.");
if (SERIES2_SPECIAL_OPERATION_CHAPTER_1_GROUP_IDS.length !== 14 || new Set(SERIES2_SPECIAL_OPERATION_CHAPTER_1_GROUP_IDS).size !== 14) throw new Error("Series 2 EX Chapter 1 GroupIds must contain 14 unique entries.");
if (SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 13) throw new Error("Series 2 EX Chapter 1 must contain 13 distinct plot summaries.");

export function getSeries2SpecialOperationChapter1Episodes(language = "cn") {
    return SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Series 2 EX Chapter 1 episode at index ${index}.`);
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || null;
            const titleRecord = segmentConfig ? SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey) : null;
            const descriptionRecord = segmentConfig?.descriptionKey == null ? null : SERIES2_SPECIAL_OPERATION_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if ((segmentConfig && !titleRecord) || (segmentConfig?.descriptionKey != null && !descriptionRecord) || !Number.isInteger(groupId) || groupId === 0) throw new Error(`Invalid Series 2 EX Chapter 1 segment in episode ${index + 1}.`);
            return { title: titleRecord ? getLocalizedRecordText(titleRecord, language) : "", description: descriptionRecord ? getLocalizedRecordText(descriptionRecord, language) : "", GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `series2-special-operation-chapter-1-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


// 第二部 EX 篇第2章：按提供的列表与 GroupId 映射。
const SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 481098356, groupIds: [90101010], segments: [{ titleKey: 173129466, descriptionKey: 570905695 }] },
    { listTitleKey: 241503984, groupIds: [90101020], segments: [{ titleKey: 1101320102, descriptionKey: 4141877022 }] },
    { listTitleKey: 3621900012, groupIds: [90101030], segments: [{ titleKey: 1336515377, descriptionKey: 2780412479 }] },
    { listTitleKey: 207879819, groupIds: [-932732055, -932732050, -932732040, -932732030, -932731950, -932731940, -932731930, -932731850, -932731840, -932731830, -932731750, -932731740, -932731730, -932731720, -932731710, -932731700, -932731690], segments: [{ titleKey: 2563787234, descriptionKey: 2808788758 }, { titleKey: 2971010417, descriptionKey: 1660918464 }, { titleKey: 1494676020, descriptionKey: 1067607850 }, { titleKey: 3956832813, descriptionKey: 2500079061 }] },
    { listTitleKey: 1760115606, groupIds: [90101050], segments: [{ titleKey: 4131045778, descriptionKey: 24103466 }] },
    { listTitleKey: 2709535559, groupIds: [-932532055, -932532050, -932532040, -932532030, -932531950, -932531940, -932531850, -932531840, -932531750, -932531740, -932531730, -932531720, -932531710, -932531700], segments: [{ titleKey: 2040570986, descriptionKey: 2968028731 }, { titleKey: 714617311, descriptionKey: 1438816199 }, { titleKey: 2398972522, descriptionKey: 605148683 }, { titleKey: 2108578455, descriptionKey: 1569734950 }] },
    { listTitleKey: 452121726, groupIds: [90101070], segments: [{ titleKey: 516333235, descriptionKey: 105104110 }] },
    { listTitleKey: 790356928, groupIds: [-932332055, -932332050, -932331950, -932331940, -932331930, -932331850, -932331840, -932331830, -932331820, -932331810, -932331800, -932331790], segments: [{ titleKey: 950626273, descriptionKey: 2750021426 }, { titleKey: 1657414332, descriptionKey: 877460878 }, { titleKey: 372206390, descriptionKey: 1463926984 }] },
    { listTitleKey: 3712751168, groupIds: [90101090], segments: [{ titleKey: 3430867049, descriptionKey: 1540130814 }] },
    { listTitleKey: 3300740849, groupIds: [90101100], segments: [{ titleKey: 4070492427, descriptionKey: 3578537993 }] },
    { listTitleKey: 3644980020, groupIds: [90101110], segments: [{ titleKey: 2781401687, descriptionKey: 1017824045 }] },
];
const SERIES2_SPECIAL_OPERATION_CHAPTER_2_GROUP_IDS = SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.length !== 11) throw new Error("Series 2 EX Chapter 2 must contain exactly 11 episodes.");
if (SERIES2_SPECIAL_OPERATION_CHAPTER_2_GROUP_IDS.length !== 51 || new Set(SERIES2_SPECIAL_OPERATION_CHAPTER_2_GROUP_IDS).size !== 51) throw new Error("Series 2 EX Chapter 2 GroupIds must contain 51 unique entries.");
if (SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 19) throw new Error("Series 2 EX Chapter 2 must contain 19 distinct plot summaries.");

export function getSeries2SpecialOperationChapter2Episodes(language = "cn") {
    return SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Series 2 EX Chapter 2 episode at index ${index}.`);
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || null;
            const titleRecord = segmentConfig ? SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey) : null;
            const descriptionRecord = segmentConfig?.descriptionKey == null ? null : SERIES2_SPECIAL_OPERATION_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if ((segmentConfig && !titleRecord) || (segmentConfig?.descriptionKey != null && !descriptionRecord) || !Number.isInteger(groupId) || groupId === 0) throw new Error(`Invalid Series 2 EX Chapter 2 segment in episode ${index + 1}.`);
            return { title: titleRecord ? getLocalizedRecordText(titleRecord, language) : "", description: descriptionRecord ? getLocalizedRecordText(descriptionRecord, language) : "", GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `series2-special-operation-chapter-2-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


// 第二部 EX 篇第3章：按提供的列表与 GroupId 映射。
const SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS = [
    { listTitleKey: 843776207, groupIds: [90102010], segments: [{ titleKey: 3667920182, descriptionKey: 714623568 }] },
    { listTitleKey: 2952232891, groupIds: [90102020], segments: [{ titleKey: 4177125948, descriptionKey: 3792136270 }] },
    { listTitleKey: 2977149122, groupIds: [90102030], segments: [{ titleKey: 1542490081, descriptionKey: 2261865012 }] },
    { listTitleKey: 3578602917, groupIds: [90102040], segments: [{ titleKey: 3217051810, descriptionKey: 1457234732 }] },
    { listTitleKey: 566078205, groupIds: [90102050], segments: [{ titleKey: 745546688, descriptionKey: 1096681363 }] },
    { listTitleKey: 435155634, groupIds: [90102060], segments: [{ titleKey: 1050046740, descriptionKey: 3651589811 }] },
    { listTitleKey: 2396709331, groupIds: [90102070], segments: [{ titleKey: 2967418712, descriptionKey: 3976802473 }] },
    { listTitleKey: 3984385139, groupIds: [90102080], segments: [{ titleKey: 3700706023, descriptionKey: 3997188198 }] },
    { listTitleKey: 593238005, groupIds: [90102090], segments: [{ titleKey: 350050892, descriptionKey: 9593635 }] },
    { listTitleKey: 3074763493, groupIds: [90102100, 90102105], segments: [{ titleKey: 1050215819, descriptionKey: 2220200859 }, { titleKey: 3332551061, descriptionKey: 1056026822 }] },
    { listTitleKey: 58320216, groupIds: [90102110], segments: [{ titleKey: 1604545363, descriptionKey: null }] },
];
const SERIES2_SPECIAL_OPERATION_CHAPTER_3_GROUP_IDS = SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.length !== 11) throw new Error("Series 2 EX Chapter 3 must contain exactly 11 episodes.");
if (SERIES2_SPECIAL_OPERATION_CHAPTER_3_GROUP_IDS.length !== 12 || new Set(SERIES2_SPECIAL_OPERATION_CHAPTER_3_GROUP_IDS).size !== 12) throw new Error("Series 2 EX Chapter 3 GroupIds must contain 12 unique entries.");
if (SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 12) throw new Error("Series 2 EX Chapter 3 must contain 12 distinct plot summaries.");

export function getSeries2SpecialOperationChapter3Episodes(language = "cn") {
    return SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Series 2 EX Chapter 3 episode at index ${index}.`);
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || null;
            const titleRecord = segmentConfig ? SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig.titleKey) : null;
            const descriptionRecord = segmentConfig?.descriptionKey == null ? null : SERIES2_SPECIAL_OPERATION_CHAPTER_3_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig.descriptionKey);
            if ((segmentConfig && !titleRecord) || (segmentConfig?.descriptionKey != null && !descriptionRecord) || !Number.isInteger(groupId) || groupId === 0) throw new Error(`Invalid Series 2 EX Chapter 3 segment in episode ${index + 1}.`);
            return { title: titleRecord ? getLocalizedRecordText(titleRecord, language) : "", description: descriptionRecord ? getLocalizedRecordText(descriptionRecord, language) : "", GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `series2-special-operation-chapter-3-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}


// 第二部序章第一章：按提供的四话及 GroupId 映射。
const SERIES2_PROLOGUE_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 3809714008, groupIds: [200001], segments: [{ titleKey: 1243927570, descriptionKey: 1589381619 }] },
    { listTitleKey: 1892051551, groupIds: [200002], segments: [{ titleKey: 3168557994, descriptionKey: 4191685078 }] },
    { listTitleKey: 692960857, groupIds: [200003], segments: [{ titleKey: 3623875494, descriptionKey: 1715689698 }] },
    { listTitleKey: 1192887958, groupIds: [200004], segments: [{ titleKey: 1888812381, descriptionKey: 4098329356 }] }
];
const SERIES2_PROLOGUE_CHAPTER_1_GROUP_IDS = SERIES2_PROLOGUE_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SERIES2_PROLOGUE_CHAPTER_1_EPISODE_GROUPS.length !== 4) throw new Error("Series 2 Prologue Chapter 1 must contain exactly 4 episodes.");
if (SERIES2_PROLOGUE_CHAPTER_1_GROUP_IDS.length !== 4 || new Set(SERIES2_PROLOGUE_CHAPTER_1_GROUP_IDS).size !== 4) throw new Error("Series 2 Prologue Chapter 1 GroupIds must contain 4 unique entries.");
if (SERIES2_PROLOGUE_CHAPTER_1_EPISODE_GROUPS.reduce((count, episode) => count + episode.segments.length, 0) !== 4) throw new Error("Series 2 Prologue Chapter 1 must contain 4 plot summaries.");

export function getSeries2PrologueEpisodes(language = "cn") {
    return SERIES2_PROLOGUE_CHAPTER_1_EPISODE_GROUPS.map((group, index) => {
        const listTitleRecord = SERIES2_PROLOGUE_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid Series 2 Prologue episode at index ${index}.`);
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex];
            const titleRecord = SERIES2_PROLOGUE_CHAPTER_1_EPISODE_TITLE_TEXTS.find((record) => record.Key === segmentConfig?.titleKey);
            const descriptionRecord = SERIES2_PROLOGUE_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS.find((record) => record.Key === segmentConfig?.descriptionKey);
            if (!titleRecord || !descriptionRecord || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid Series 2 Prologue segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `series2-prologue-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    });
}

// 第二部主线：Vol.0 第一章、Vol.1 格黑娜篇第一至二章、Vol.2 第一章。

const SERIES2_MAIN_0_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 2074656184, groupIds: [201010], segments: [{ titleKey: 4128684242, descriptionKey: 3255574769 }] },
    { listTitleKey: 3552785127, groupIds: [201020], segments: [{ titleKey: 274943668, descriptionKey: 1711221830 }] },
    { listTitleKey: 144706697, groupIds: [201030], segments: [{ titleKey: 182317656, descriptionKey: 1354224060 }] },
    { listTitleKey: 2624215308, groupIds: [201040], segments: [{ titleKey: 1861570067, descriptionKey: 2238102298 }] },
    { listTitleKey: 2564673674, groupIds: [201050], segments: [{ titleKey: 1121617851, descriptionKey: 3900724871 }] },
    { listTitleKey: 2226164897, groupIds: [201060], segments: [{ titleKey: 3528020198, descriptionKey: 3251654458 }] },
    { listTitleKey: 4209983864, groupIds: [201070], segments: [{ titleKey: 4150457986, descriptionKey: 3940272632 }] },
    { listTitleKey: 3269849515, groupIds: [201080], segments: [{ titleKey: 562672561, descriptionKey: 1001704649 }] },
    { listTitleKey: 1781918214, groupIds: [201090], segments: [{ titleKey: 4291342361, descriptionKey: 2194592478 }] },
    { listTitleKey: 1810326558, groupIds: [201100], segments: [{ titleKey: 68071874, descriptionKey: 2049815982 }] }
];

const SERIES2_MAIN_1_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 4248973689, groupIds: [211010], segments: [{ titleKey: 3765673841, descriptionKey: 314611152 }] },
    { listTitleKey: 2684638379, groupIds: [211020], segments: [{ titleKey: 2404467793, descriptionKey: 280731846 }] },
    { listTitleKey: 2334942539, groupIds: [211030], segments: [{ titleKey: 1622727060, descriptionKey: 3973550309 }] },
    { listTitleKey: 3801283074, groupIds: [211040], segments: [{ titleKey: 1641190660, descriptionKey: 2210742662 }] },
    { listTitleKey: 3136647954, groupIds: [211050], segments: [{ titleKey: 4254754102, descriptionKey: 2990294971 }] },
    { listTitleKey: 1811791147, groupIds: [211060], segments: [{ titleKey: 3499418034, descriptionKey: 3711191844 }] },
    { listTitleKey: 342540058, groupIds: [211070], segments: [{ titleKey: 585418668, descriptionKey: 3523112257 }] },
    { listTitleKey: 3273820881, groupIds: [211080], segments: [{ titleKey: 4058431972, descriptionKey: 705014674 }] },
    { listTitleKey: 2675938375, groupIds: [211090], segments: [{ titleKey: 3161366694, descriptionKey: 3695701956 }] },
    { listTitleKey: 4185024569, groupIds: [211100], segments: [{ titleKey: 3898526130, descriptionKey: 4124917679 }] },
    { listTitleKey: 4240227451, groupIds: [211110], segments: [{ titleKey: 1319276458, descriptionKey: 200177053 }] },
    { listTitleKey: 3098489614, groupIds: [211120], segments: [{ titleKey: 1217784543, descriptionKey: 4186691531 }] },
    { listTitleKey: 2722278036, groupIds: [211130], segments: [{ titleKey: 35149090, descriptionKey: 3348675679 }] },
    { listTitleKey: 354226343, groupIds: [211140], segments: [{ titleKey: 38381485, descriptionKey: 3174880895 }] },
    { listTitleKey: 583138715, groupIds: [211150], segments: [{ titleKey: 3170845441, descriptionKey: 2615319093 }] },
    { listTitleKey: 338666292, groupIds: [211160], segments: [{ titleKey: 3130877927, descriptionKey: 1152577695 }] },
    { listTitleKey: 1087631893, groupIds: [211170], segments: [{ titleKey: 2561484869, descriptionKey: 2431496816 }] }
];

const SERIES2_MAIN_1_CHAPTER_2_EPISODE_GROUPS = [
    { listTitleKey: 1945353774, groupIds: [212010], segments: [{ titleKey: 4211088235, descriptionKey: 2745023164 }] },
    { listTitleKey: 2373765905, groupIds: [212020], segments: [{ titleKey: 3589255139, descriptionKey: 3107677907 }] },
    { listTitleKey: 2772698400, groupIds: [212030], segments: [{ titleKey: 792108159, descriptionKey: 3808986636 }] },
    { listTitleKey: 518304485, groupIds: [212040], segments: [{ titleKey: 659494854, descriptionKey: 373240233 }] },
    { listTitleKey: 1428248288, groupIds: [212050], segments: [{ titleKey: 2329517258, descriptionKey: 3212628286 }] },
    { listTitleKey: 3732873965, groupIds: [212060], segments: [{ titleKey: 1351431619, descriptionKey: 657902876 }] },
    { listTitleKey: 556605054, groupIds: [212070], segments: [{ titleKey: 2183499872, descriptionKey: 2637879427 }] },
    { listTitleKey: 3096818650, groupIds: [212080], segments: [{ titleKey: 276320167, descriptionKey: 2813606694 }] },
    { listTitleKey: 3105383593, groupIds: [212090], segments: [{ titleKey: 3573775966, descriptionKey: 1320054402 }] },
    { listTitleKey: 1435657571, groupIds: [212100], segments: [{ titleKey: 2574305810, descriptionKey: 1052683941 }] },
    { listTitleKey: 2357572882, groupIds: [212110], segments: [{ titleKey: 2108264872, descriptionKey: 694612940 }] },
    { listTitleKey: 3514041182, groupIds: [212120], segments: [{ titleKey: 3728999235, descriptionKey: 3966608263 }] },
    { listTitleKey: 1917907231, groupIds: [212130], segments: [{ titleKey: 2512307957, descriptionKey: 942929582 }] },
    { listTitleKey: 3270216889, groupIds: [212140], segments: [{ titleKey: 970775719, descriptionKey: 3347031609 }] },
    { listTitleKey: 560180335, groupIds: [212150], segments: [{ titleKey: 615477350, descriptionKey: 2403023457 }] },
    { listTitleKey: 3411047796, groupIds: [212160, 212161, 212162], segments: [{ titleKey: 3540415323, descriptionKey: 1438541752 }] },
    { listTitleKey: 1254231397, groupIds: [212170], segments: [{ titleKey: 3781429285, descriptionKey: 196335811 }] },
    { listTitleKey: 2724019153, groupIds: [212180], segments: [{ titleKey: 3226876046, descriptionKey: 3737355680 }] },
    { listTitleKey: 1705031162, groupIds: [212190], segments: [{ titleKey: 2627851490, descriptionKey: 4261624041 }] },
    { listTitleKey: 4190166336, groupIds: [212200], segments: [{ titleKey: 2393383984, descriptionKey: 151641469 }] },
    { listTitleKey: 2960710592, groupIds: [212210], segments: [{ titleKey: 2010497725, descriptionKey: null }] }
];

const SERIES2_MAIN_2_CHAPTER_1_EPISODE_GROUPS = [
    { listTitleKey: 4021215574, groupIds: [221010], segments: [{ titleKey: 3001593746, descriptionKey: 746532052 }] },
    { listTitleKey: 4041311388, groupIds: [221020], segments: [{ titleKey: 246641988, descriptionKey: 1574683535 }] },
    { listTitleKey: 3495906358, groupIds: [221030], segments: [{ titleKey: 2840471655, descriptionKey: 4107757722 }] },
    { listTitleKey: 1132489376, groupIds: [221040], segments: [{ titleKey: 902993283, descriptionKey: 206447646 }] },
    { listTitleKey: 3410173576, groupIds: [221050], segments: [{ titleKey: 1453439230, descriptionKey: 4054456941 }] },
    { listTitleKey: 3032649239, groupIds: [221060], segments: [{ titleKey: 989252645, descriptionKey: 3030870987 }] },
    { listTitleKey: 1213356270, groupIds: [221070], segments: [{ titleKey: 83253996, descriptionKey: 2355009320 }] },
    { listTitleKey: 3577098988, groupIds: [221080], segments: [{ titleKey: 1925103632, descriptionKey: 2863133021 }] },
    { listTitleKey: 3536776666, groupIds: [221090], segments: [{ titleKey: 2186991648, descriptionKey: 3964687291 }] },
    { listTitleKey: 2808912573, groupIds: [221100], segments: [{ titleKey: 2931575436, descriptionKey: 1914181232 }] },
    { listTitleKey: 775409747, groupIds: [221110], segments: [{ titleKey: 415566887, descriptionKey: 895446679 }] },
    { listTitleKey: 138857678, groupIds: [221120], segments: [{ titleKey: 3695417333, descriptionKey: 2517938056 }] },
    { listTitleKey: 248297310, groupIds: [221130], segments: [{ titleKey: 1647764844, descriptionKey: 2691008338 }] },
    { listTitleKey: 1265553395, groupIds: [221140], segments: [{ titleKey: 3094426154, descriptionKey: 174712929 }] }
];

const SERIES2_MAIN_0_CHAPTER_1_GROUP_IDS = SERIES2_MAIN_0_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
const SERIES2_MAIN_1_CHAPTER_1_GROUP_IDS = SERIES2_MAIN_1_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
const SERIES2_MAIN_1_CHAPTER_2_GROUP_IDS = SERIES2_MAIN_1_CHAPTER_2_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
const SERIES2_MAIN_2_CHAPTER_1_GROUP_IDS = SERIES2_MAIN_2_CHAPTER_1_EPISODE_GROUPS.flatMap((episode) => episode.groupIds);
if (SERIES2_MAIN_0_CHAPTER_1_EPISODE_GROUPS.length !== 10 || SERIES2_MAIN_0_CHAPTER_1_GROUP_IDS.length !== 10 || new Set(SERIES2_MAIN_0_CHAPTER_1_GROUP_IDS).size !== 10) throw new Error("Series 2 Vol.0 Chapter 1 episode/GroupId mapping is invalid.");
if (SERIES2_MAIN_1_CHAPTER_1_EPISODE_GROUPS.length !== 17 || SERIES2_MAIN_1_CHAPTER_1_GROUP_IDS.length !== 17 || new Set(SERIES2_MAIN_1_CHAPTER_1_GROUP_IDS).size !== 17) throw new Error("Series 2 Vol.1 Chapter 1 episode/GroupId mapping is invalid.");
if (SERIES2_MAIN_1_CHAPTER_2_EPISODE_GROUPS.length !== 21 || SERIES2_MAIN_1_CHAPTER_2_GROUP_IDS.length !== 23 || new Set(SERIES2_MAIN_1_CHAPTER_2_GROUP_IDS).size !== 23) throw new Error("Series 2 Vol.1 Chapter 2 episode/GroupId mapping is invalid.");
if (SERIES2_MAIN_2_CHAPTER_1_EPISODE_GROUPS.length !== 14 || SERIES2_MAIN_2_CHAPTER_1_GROUP_IDS.length !== 14 || new Set(SERIES2_MAIN_2_CHAPTER_1_GROUP_IDS).size !== 14) throw new Error("Series 2 Vol.2 Chapter 1 episode/GroupId mapping is invalid.");
function buildSeries2MainChapterEpisodes(groups, listTexts, titleTexts, descriptionTexts, language, chapterName) {
    return groups.map((group, index) => {
        const listTitleRecord = listTexts.find((record) => record.Key === group.listTitleKey);
        if (!listTitleRecord || !Array.isArray(group.groupIds) || !group.groupIds.length || !Array.isArray(group.segments) || !group.segments.length) throw new Error(`Invalid ${chapterName} episode at index ${index}.`);
        const firstSegmentConfig = group.segments[0];
        const segments = group.groupIds.map((groupId, segmentIndex) => {
            const segmentConfig = group.segments[segmentIndex] || firstSegmentConfig;
            const titleRecord = titleTexts.find((record) => record.Key === segmentConfig.titleKey);
            const descriptionRecord = segmentConfig.descriptionKey == null ? null : descriptionTexts.find((record) => record.Key === segmentConfig.descriptionKey);
            if (!titleRecord || (segmentConfig.descriptionKey != null && !descriptionRecord) || !Number.isInteger(groupId) || groupId <= 0) throw new Error(`Invalid ${chapterName} segment in episode ${index + 1}.`);
            return { title: getLocalizedRecordText(titleRecord, language), description: getLocalizedRecordText(descriptionRecord, language), GroupId: groupId };
        });
        const groupIds = [...group.groupIds];
        const firstSegment = segments[0];
        const listTitle = getLocalizedRecordText(listTitleRecord, language);
        return { id: `${chapterName}-episode-${groupIds[0]}`, number: index + 1, key: listTitleRecord.Key, title: listTitle, selectionTitle: listTitle, description: firstSegment.description, previewTitle: firstSegment.title, previewDescription: firstSegment.description, GroupId: groupIds[0], GroupIds: groupIds, segments };
    }).reverse();
}
export function getSeries2Main0Chapter1Episodes(language = "cn") {
    return buildSeries2MainChapterEpisodes(SERIES2_MAIN_0_CHAPTER_1_EPISODE_GROUPS, SERIES2_MAIN_0_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_0_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_0_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, language, "series2-main-0-chapter-1");
}
export function getSeries2Main1Chapter1Episodes(language = "cn") {
    return buildSeries2MainChapterEpisodes(SERIES2_MAIN_1_CHAPTER_1_EPISODE_GROUPS, SERIES2_MAIN_1_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, language, "series2-main-1-chapter-1");
}
export function getSeries2Main1Chapter2Episodes(language = "cn") {
    return buildSeries2MainChapterEpisodes(SERIES2_MAIN_1_CHAPTER_2_EPISODE_GROUPS, SERIES2_MAIN_1_CHAPTER_2_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_2_EPISODE_TITLE_TEXTS, SERIES2_MAIN_1_CHAPTER_2_EPISODE_DESCRIPTION_TEXTS, language, "series2-main-1-chapter-2");
}
export function getSeries2Main2Chapter1Episodes(language = "cn") {
    return buildSeries2MainChapterEpisodes(SERIES2_MAIN_2_CHAPTER_1_EPISODE_GROUPS, SERIES2_MAIN_2_CHAPTER_1_EPISODE_LIST_TITLE_TEXTS, SERIES2_MAIN_2_CHAPTER_1_EPISODE_TITLE_TEXTS, SERIES2_MAIN_2_CHAPTER_1_EPISODE_DESCRIPTION_TEXTS, language, "series2-main-2-chapter-1");
}
