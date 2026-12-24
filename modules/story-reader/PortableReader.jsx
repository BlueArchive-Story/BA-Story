import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronRight, Download, Headphones, List, MessageCircle, Moon, MoreVertical, Pause, PlayCircle, RotateCcw, Search, Settings2, Sun, X } from "lucide-react";
import { getDataDBJson } from "../../shared/data/database.ts";
import { buildStoryCatalog } from "./storyCatalog.js";
import { buildCharacterNameIndex, parseStoryUnit } from "./storyTextParser.js";
import "./styles.css";

const READER_TEXTS = {
  cn: {
    title: "便携式剧情阅读器", language: "语言", subtitle: "像阅读小说一样，随时回顾基沃托斯的故事。", back: "首页", all: "全部", main: "主线剧情", event: "活动剧情", mini: "小故事", club: "社团故事", affinity: "好感剧情", work: "工作剧情", search: "搜索剧情标题或章节…", catalog: "剧情目录", episodes: "章节", selectStory: "选择一篇剧情开始阅读", selectEpisode: "选择章节", loading: "正在整理剧情目录…", loadingText: "正在加载剧情文本…", loadError: "剧情加载失败", noStories: "没有找到符合条件的剧情。", noText: "该 GroupId 暂无可阅读的文本内容。", narrator: "旁白", option: "选项", titleLabel: "标题", place: "地点", unknownSpeaker: "未知角色", segment: "剧情分段", previous: "上一章", next: "下一章", font: "字号", dark: "深色模式", light: "浅色模式", sepia: "护眼模式", episodeCount: "章", groupCount: "段", showCatalog: "目录", hideCatalog: "收起目录", scriptError: "无法读取剧情脚本，请确认数据包已完成加载。", noAffinity: "好感剧情数据暂不可用。", voice: "配音", voiceCn: "中配", voiceJp: "日配", voiceKr: "韩配", voiceError: "语音加载失败，请检查网络连接。", voiceUnavailable: "该对白没有此语言的语音。", playVoice: "播放语音", pauseVoice: "暂停语音", settings: "阅读设置", autoPlay: "自动播放", stopAutoPlay: "停止自动播放", readMode: "阅读方式", pageMode: "翻页模式", scrollMode: "竖屏下滑", progress: "语音进度", nowPlaying: "正在播放", pause: "暂停播放", resume: "继续播放", fromCurrentPage: "从当前页开始播放", close: "关闭"
  },
  en: {
    title: "Portable Story Reader", language: "Language", subtitle: "Read and revisit stories from Kivotos like a novel.", back: "Home", all: "All", main: "Main Story", event: "Event Stories", mini: "Mini Stories", club: "Club Stories", affinity: "Relationship Stories", work: "Work Stories", search: "Search story or episode titles…", catalog: "Story Catalog", episodes: "Episodes", selectStory: "Select a story to start reading", selectEpisode: "Select an episode", loading: "Preparing story catalog…", loadingText: "Loading story text…", loadError: "Could not load story", noStories: "No stories match your search.", noText: "No readable text was found for this GroupId.", narrator: "Narration", option: "Choice", titleLabel: "Title", place: "Location", unknownSpeaker: "Unknown", segment: "Story segment", previous: "Previous", next: "Next", font: "Text size", dark: "Dark mode", light: "Light mode", sepia: "Sepia mode", episodeCount: "episodes", groupCount: "parts", showCatalog: "Catalog", hideCatalog: "Hide catalog", scriptError: "Could not read the story script. Check that the data package has finished loading.", noAffinity: "Relationship story data is currently unavailable.", voice: "Voice", voiceCn: "Chinese", voiceJp: "Japanese", voiceKr: "Korean", voiceError: "Voice playback failed. Check your connection.", voiceUnavailable: "No voice is available for this dialogue in the selected language.", playVoice: "Play voice", pauseVoice: "Pause voice", settings: "Reading settings", autoPlay: "Autoplay", stopAutoPlay: "Stop autoplay", readMode: "Reading mode", pageMode: "Page turning", scrollMode: "Vertical scrolling", progress: "Voice progress", nowPlaying: "Now playing", pause: "Pause", resume: "Resume", fromCurrentPage: "Play from this page", close: "Close"
  },
  kr: {
    title: "휴대용 스토리 리더", language: "언어", subtitle: "키보토스의 이야기를 소설처럼 편하게 다시 읽어 보세요.", back: "홈", all: "전체", main: "메인 스토리", event: "이벤트 스토리", mini: "미니 스토리", club: "동아리 스토리", affinity: "인연 스토리", work: "업무 스토리", search: "스토리 또는 에피소드 제목 검색…", catalog: "스토리 목록", episodes: "에피소드", selectStory: "읽을 스토리를 선택하세요", selectEpisode: "에피소드 선택", loading: "스토리 목록을 준비하는 중…", loadingText: "스토리 텍스트를 불러오는 중…", loadError: "스토리를 불러오지 못했습니다", noStories: "검색 결과가 없습니다.", noText: "이 GroupId에는 읽을 수 있는 텍스트가 없습니다.", narrator: "내레이션", option: "선택지", titleLabel: "제목", place: "장소", unknownSpeaker: "알 수 없음", segment: "스토리 구간", previous: "이전 에피소드", next: "다음 에피소드", font: "글자 크기", dark: "다크 모드", light: "라이트 모드", sepia: "눈 보호 모드", episodeCount: "개 에피소드", groupCount: "개 구간", showCatalog: "목록", hideCatalog: "목록 닫기", scriptError: "스토리 스크립트를 읽을 수 없습니다. 데이터 패키지 로딩을 확인해 주세요.", noAffinity: "인연 스토리 데이터를 현재 사용할 수 없습니다.", voice: "음성", voiceCn: "중국어", voiceJp: "일본어", voiceKr: "한국어", voiceError: "음성 재생에 실패했습니다. 네트워크를 확인해 주세요.", voiceUnavailable: "선택한 언어의 음성이 없습니다.", playVoice: "음성 재생", pauseVoice: "음성 일시 정지", settings: "읽기 설정", autoPlay: "자동 재생", stopAutoPlay: "자동 재생 중지", readMode: "읽기 방식", pageMode: "페이지 넘기기", scrollMode: "세로 스크롤", progress: "음성 진행", nowPlaying: "재생 중", pause: "일시 정지", resume: "계속 재생", fromCurrentPage: "현재 페이지부터 재생", close: "닫기"
  },
  jp: {
    title: "ポータブルストーリーリーダー", language: "言語", subtitle: "キヴォトスの物語を小説のように、いつでも読み返せます。", back: "ホーム", all: "すべて", main: "メインストーリー", event: "イベントストーリー", mini: "ミニストーリー", club: "グループストーリー", affinity: "絆ストーリー", work: "お仕事ストーリー", search: "ストーリー・エピソード名を検索…", catalog: "ストーリー一覧", episodes: "エピソード", selectStory: "読みたいストーリーを選択してください", selectEpisode: "エピソードを選択", loading: "ストーリー一覧を準備中…", loadingText: "ストーリーテキストを読み込み中…", loadError: "ストーリーを読み込めませんでした", noStories: "該当するストーリーがありません。", noText: "このGroupIdには読めるテキストがありません。", narrator: "ナレーション", option: "選択肢", titleLabel: "タイトル", place: "場所", unknownSpeaker: "不明", segment: "ストーリー区分", previous: "前のエピソード", next: "次のエピソード", font: "文字サイズ", dark: "ダークモード", light: "ライトモード", sepia: "セピアモード", episodeCount: "話", groupCount: "区分", showCatalog: "一覧", hideCatalog: "一覧を閉じる", scriptError: "スクリプトを読み込めません。データパッケージの読み込みを確認してください。", noAffinity: "絆ストーリーのデータは現在利用できません。", voice: "音声", voiceCn: "中国語", voiceJp: "日本語", voiceKr: "韓国語", voiceError: "音声を再生できませんでした。ネットワークを確認してください。", voiceUnavailable: "選択した言語の音声はありません。", playVoice: "音声を再生", pauseVoice: "音声を一時停止", settings: "読書設定", autoPlay: "自動再生", stopAutoPlay: "自動再生を停止", readMode: "読書モード", pageMode: "ページ送り", scrollMode: "縦スクロール", progress: "音声の進行状況", nowPlaying: "再生中", pause: "一時停止", resume: "再生を再開", fromCurrentPage: "現在のページから再生", close: "閉じる"
  },
  tw: {
    title: "便攜式劇情閱讀器", language: "語言", subtitle: "像閱讀小說一樣，隨時回顧基沃托斯的故事。", back: "首頁", all: "全部", main: "主線劇情", event: "活動劇情", mini: "小故事", club: "社團劇情", affinity: "好感劇情", work: "工作劇情", search: "搜尋劇情標題或章節…", catalog: "劇情目錄", episodes: "章節", selectStory: "選擇一篇劇情開始閱讀", selectEpisode: "選擇章節", loading: "正在整理劇情目錄…", loadingText: "正在載入劇情文字…", loadError: "劇情載入失敗", noStories: "找不到符合條件的劇情。", noText: "此 GroupId 暫無可閱讀的文字內容。", narrator: "旁白", option: "選項", titleLabel: "標題", place: "地點", unknownSpeaker: "未知角色", segment: "劇情分段", previous: "上一章", next: "下一章", font: "字體大小", dark: "深色模式", light: "淺色模式", sepia: "護眼模式", episodeCount: "章", groupCount: "段", showCatalog: "目錄", hideCatalog: "收起目錄", scriptError: "無法讀取劇情腳本，請確認資料包已完成載入。", noAffinity: "好感劇情資料暫時無法使用。", voice: "配音", voiceCn: "中配", voiceJp: "日配", voiceKr: "韓配", voiceError: "語音播放失敗，請檢查網路連線。", voiceUnavailable: "此對白沒有所選語言的語音。", playVoice: "播放語音", pauseVoice: "暫停語音", settings: "閱讀設定", autoPlay: "自動播放", stopAutoPlay: "停止自動播放", readMode: "閱讀方式", pageMode: "翻頁模式", scrollMode: "直向下滑", progress: "語音進度", nowPlaying: "正在播放", pause: "暫停播放", resume: "繼續播放", fromCurrentPage: "從目前頁面開始播放", close: "關閉"
  },
  th: {
    title: "เครื่องอ่านเนื้อเรื่องแบบพกพา", language: "ภาษา", subtitle: "ย้อนอ่านเรื่องราวในคิโวทอสได้ทุกที่เหมือนอ่านนิยาย", back: "หน้าหลัก", all: "ทั้งหมด", main: "เนื้อเรื่องหลัก", event: "เนื้อเรื่องกิจกรรม", mini: "เรื่องราวสั้น", club: "เรื่องราวชมรม", affinity: "เรื่องราวความสัมพันธ์", work: "เรื่องราวการทำงาน", search: "ค้นหาชื่อเรื่องหรือตอน…", catalog: "รายการเรื่องราว", episodes: "ตอน", selectStory: "เลือกเรื่องราวเพื่อเริ่มอ่าน", selectEpisode: "เลือกตอน", loading: "กำลังเตรียมรายการเรื่องราว…", loadingText: "กำลังโหลดข้อความเนื้อเรื่อง…", loadError: "โหลดเรื่องราวไม่สำเร็จ", noStories: "ไม่พบเรื่องราวที่ตรงกับการค้นหา", noText: "ไม่มีข้อความให้อ่านสำหรับ GroupId นี้", narrator: "คำบรรยาย", option: "ตัวเลือก", titleLabel: "ชื่อเรื่อง", place: "สถานที่", unknownSpeaker: "ไม่ทราบชื่อ", segment: "ช่วงของเรื่องราว", previous: "ตอนก่อนหน้า", next: "ตอนถัดไป", font: "ขนาดตัวอักษร", dark: "โหมดมืด", light: "โหมดสว่าง", sepia: "โหมดถนอมสายตา", episodeCount: "ตอน", groupCount: "ช่วง", showCatalog: "รายการ", hideCatalog: "ซ่อนรายการ", scriptError: "อ่านสคริปต์ไม่สำเร็จ โปรดตรวจสอบว่าดาวน์โหลดชุดข้อมูลเสร็จแล้ว", noAffinity: "ข้อมูลเรื่องราวความสัมพันธ์ยังไม่พร้อมใช้งาน", voice: "เสียงพากย์", voiceCn: "ภาษาจีน", voiceJp: "ภาษาญี่ปุ่น", voiceKr: "ภาษาเกาหลี", voiceError: "เล่นเสียงไม่สำเร็จ โปรดตรวจสอบการเชื่อมต่อ", voiceUnavailable: "ไม่มีเสียงในภาษาที่เลือกสำหรับบทพูดนี้", playVoice: "เล่นเสียง", pauseVoice: "หยุดเสียงชั่วคราว", settings: "การตั้งค่าการอ่าน", autoPlay: "เล่นอัตโนมัติ", stopAutoPlay: "หยุดเล่นอัตโนมัติ", readMode: "รูปแบบการอ่าน", pageMode: "พลิกหน้า", scrollMode: "เลื่อนแนวตั้ง", progress: "ความคืบหน้าเสียง", nowPlaying: "กำลังเล่น", pause: "หยุดชั่วคราว", resume: "เล่นต่อ", fromCurrentPage: "เล่นจากหน้านี้", close: "ปิด"
  },
};

const SEARCH_LABELS = {
  cn: { fullText: "全文", community: "社区", searchAction: "搜索", comprehensive: "综合", mostMentioned: "提到最多", byChapter: "按章节顺序", searchLoading: "正在搜索全文…", noResults: "没有找到相关文本。", searchNeedStory: "请先从目录选择一篇剧情，再搜索全文。", communityUnavailable: "社区搜索暂未接入。" },
  en: { fullText: "Full text", community: "Community", searchAction: "Search", comprehensive: "Top matches", mostMentioned: "Most mentioned", byChapter: "Chapter order", searchLoading: "Searching full text…", noResults: "No matching text was found.", searchNeedStory: "Choose a story from the catalog before searching its full text.", communityUnavailable: "Community search is not available yet." },
  kr: { fullText: "전체", community: "커뮤니티", searchAction: "검색", comprehensive: "종합", mostMentioned: "언급순", byChapter: "챕터순", searchLoading: "전체 텍스트 검색 중…", noResults: "검색 결과가 없습니다.", searchNeedStory: "전체 검색 전에 목록에서 스토리를 선택하세요.", communityUnavailable: "커뮤니티 검색은 아직 지원되지 않습니다." },
  jp: { fullText: "全文", community: "コミュニティ", searchAction: "検索", comprehensive: "総合", mostMentioned: "言及順", byChapter: "章順", searchLoading: "全文を検索中…", noResults: "一致するテキストがありません。", searchNeedStory: "全文検索する前に一覧からストーリーを選択してください。", communityUnavailable: "コミュニティ検索はまだ利用できません。" },
  tw: { fullText: "全文", community: "社群", searchAction: "搜尋", comprehensive: "綜合", mostMentioned: "提到最多", byChapter: "按章節順序", searchLoading: "正在搜尋全文…", noResults: "找不到相關文字。", searchNeedStory: "請先從目錄選擇一篇劇情，再搜尋全文。", communityUnavailable: "社群搜尋尚未接入。" },
  th: { fullText: "全文", community: "ชุมชน", searchAction: "ค้นหา", comprehensive: "รวม", mostMentioned: "กล่าวถึงมาก", byChapter: "ตาม章节", searchLoading: "กำลังค้นหาข้อความ…", noResults: "ไม่พบข้อความที่ตรงกัน", searchNeedStory: "โปรดเลือกเรื่องจากสารบัญก่อนค้นหาข้อความ", communityUnavailable: "ยังไม่รองรับการค้นหาชุมชน" },
};
function renderSearchHighlight(value, query) {
  const text = String(value || "");
  const keyword = String(query || "").trim();
  if (!keyword) return text;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, index) => part.toLocaleLowerCase() === keyword.toLocaleLowerCase() ? <mark className="reader-search-hit" key={`${index}-${part}`}>{part}</mark> : <React.Fragment key={`${index}-${part}`}>{part}</React.Fragment>);
}

const CATEGORIES = ["all", "main", "event", "mini", "club", "affinity", "work"];
const READER_UI = {
  cn: { back: "返回首页", export: "导出本章文本", directory: "目录", day: "日间", settings: "设置", voiceSettings: "配音设置", chapterList: "章节目录", listen: "听", readProgress: "阅读进度", brightness: "亮度", eye: "护眼模式", font: "字号", systemFont: "系统字体", background: "背景", color: "颜色", readingMode: "翻页", page: "翻页", scroll: "上下", simulate: "仿真", cover: "覆盖", slide: "平移", vertical: "上下", none: "无动画", spacing: "行距", more: "更多", search: "搜索全文和相关剧情", bookInfo: "剧情信息", episodeList: "章节列表", chooseEpisode: "选择章节", selected: "当前阅读", noEpisode: "请选择章节", plain: "纯色", mist: "雾面", wave: "波纹", texture: "纹理", custom: "自定义", sage: "青灰", slate: "蓝灰", midnight: "夜幕", charcoal: "炭黑", light: "日间", sepia: "护眼", dark: "深色", fontSerif: "衬线字体", fontSans: "系统字体", exportDone: "文本已导出", close: "关闭" },
  en: { back: "Back home", export: "Export chapter text", directory: "Catalog", day: "Day", settings: "Settings", voiceSettings: "Voice settings", chapterList: "Chapters", listen: "Listen", readProgress: "Reading progress", brightness: "Brightness", eye: "Eye care", font: "Font size", systemFont: "System font", background: "Background", color: "Color", readingMode: "Page turn", page: "Pages", scroll: "Scroll", simulate: "Simulated", cover: "Cover", slide: "Slide", vertical: "Vertical", none: "None", spacing: "Line spacing", more: "More", search: "Search stories and related text", bookInfo: "Story information", episodeList: "Episodes", chooseEpisode: "Choose an episode", selected: "Now reading", noEpisode: "Choose an episode", plain: "Plain", mist: "Mist", wave: "Waves", texture: "Texture", custom: "Custom", sage: "Sage", slate: "Slate", midnight: "Midnight", charcoal: "Charcoal", light: "Day", sepia: "Sepia", dark: "Dark", fontSerif: "Serif font", fontSans: "System font", exportDone: "Text exported", close: "Close" },
  kr: { back: "홈으로", export: "본문 내보내기", directory: "목록", day: "주간", settings: "설정", voiceSettings: "음성 설정", chapterList: "에피소드", listen: "듣기", readProgress: "읽기 진행", brightness: "밝기", eye: "눈 보호", font: "글자 크기", systemFont: "시스템 글꼴", background: "배경", color: "색상", readingMode: "페이지 넘김", page: "페이지", scroll: "스크롤", simulate: "시뮬레이션", cover: "덮기", slide: "이동", vertical: "상하", none: "없음", spacing: "줄 간격", more: "더 보기", search: "스토리 검색", bookInfo: "스토리 정보", episodeList: "에피소드 목록", chooseEpisode: "에피소드 선택", selected: "읽는 중", noEpisode: "에피소드를 선택하세요", plain: "단색", mist: "안개", wave: "물결", texture: "질감", custom: "사용자 지정", sage: "세이지", slate: "슬레이트", midnight: "미드나잇", charcoal: "차콜", light: "라이트", sepia: "세피아", dark: "다크", fontSerif: "명조체", fontSans: "시스템 글꼴", exportDone: "텍스트를 내보냈습니다", close: "닫기" },
  jp: { back: "ホームへ戻る", export: "本文を書き出す", directory: "目録", day: "昼間", settings: "設定", voiceSettings: "音声設定", chapterList: "エピソード", listen: "聴く", readProgress: "読書の進行状況", brightness: "明るさ", eye: "目に優しいモード", font: "文字サイズ", systemFont: "システムフォント", background: "背景", color: "色", readingMode: "ページ送り", page: "ページ", scroll: "スクロール", simulate: "シミュレーション", cover: "カバー", slide: "スライド", vertical: "上下", none: "なし", spacing: "行間", more: "その他", search: "ストーリーを検索", bookInfo: "ストーリー情報", episodeList: "エピソード一覧", chooseEpisode: "エピソードを選択", selected: "読書中", noEpisode: "エピソードを選択してください", plain: "単色", mist: "霧", wave: "波紋", texture: "テクスチャ", custom: "カスタム", sage: "セージ", slate: "スレート", midnight: "ミッドナイト", charcoal: "チャコール", light: "ライト", sepia: "セピア", dark: "ダーク", fontSerif: "明朝体", fontSans: "システムフォント", exportDone: "テキストを書き出しました", close: "閉じる" },
  tw: { back: "返回首頁", export: "匯出本章文字", directory: "目錄", day: "日間", settings: "設定", voiceSettings: "配音設定", chapterList: "章節目錄", listen: "聽", readProgress: "閱讀進度", brightness: "亮度", eye: "護眼模式", font: "字體大小", systemFont: "系統字體", background: "背景", color: "顏色", readingMode: "翻頁", page: "翻頁", scroll: "上下", simulate: "仿真", cover: "覆蓋", slide: "平移", vertical: "上下", none: "無動畫", spacing: "行距", more: "更多", search: "搜尋劇情與相關文字", bookInfo: "劇情資訊", episodeList: "章節列表", chooseEpisode: "選擇章節", selected: "目前閱讀", noEpisode: "請選擇章節", plain: "純色", mist: "霧面", wave: "波紋", texture: "紋理", custom: "自訂", sage: "青灰", slate: "藍灰", midnight: "夜幕", charcoal: "炭黑", light: "日間", sepia: "護眼", dark: "深色", fontSerif: "襯線字體", fontSans: "系統字體", exportDone: "文字已匯出", close: "關閉" },
  th: { back: "กลับหน้าหลัก", export: "ส่งออกข้อความ", directory: "สารบัญ", day: "กลางวัน", settings: "ตั้งค่า", voiceSettings: "ตั้งค่าเสียง", chapterList: "รายการตอน", listen: "ฟัง", readProgress: "ความคืบหน้าการอ่าน", brightness: "ความสว่าง", eye: "ถนอมสายตา", font: "ขนาดตัวอักษร", systemFont: "แบบอักษรระบบ", background: "พื้นหลัง", color: "สี", readingMode: "พลิกหน้า", page: "หน้า", scroll: "เลื่อน", simulate: "จำลอง", cover: "ปก", slide: "เลื่อน", vertical: "บน-ล่าง", none: "ไม่มี", spacing: "ระยะบรรทัด", more: "เพิ่มเติม", search: "ค้นหาเรื่องราว", bookInfo: "ข้อมูลเรื่องราว", episodeList: "รายการตอน", chooseEpisode: "เลือกตอน", selected: "กำลังอ่าน", noEpisode: "โปรดเลือกตอน", plain: "สีพื้น", mist: "หมอก", wave: "คลื่น", texture: "พื้นผิว", custom: "กำหนดเอง", sage: "เขียวหม่น", slate: "เทาอมฟ้า", midnight: "รัตติกาล", charcoal: "ถ่าน", light: "สว่าง", sepia: "ถนอมสายตา", dark: "มืด", fontSerif: "Serif", fontSans: "แบบอักษรระบบ", exportDone: "ส่งออกข้อความแล้ว", close: "ปิด" },
};
const THEME_SWATCHES = [
  { id: "paper", color: "#d5d5d5", key: "light" }, { id: "sepia", color: "#c5c0ae", key: "sepia" }, { id: "sage", color: "#aeb8ac", key: "sage" }, { id: "slate", color: "#9ca6b4", key: "slate" }, { id: "dark", color: "#0d0d0f", key: "dark" }, { id: "midnight", color: "#191a1d", key: "midnight" }, { id: "charcoal", color: "#292a2d", key: "charcoal" },
];
const BACKGROUND_SWATCHES = ["plain", "silhouette", "mist", "wave", "custom"];

function MarqueeText({ children, className = "" }) {
  const ref = useRef(null);
  const [overflow, setOverflow] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setOverflow(Math.max(0, element.scrollWidth - element.clientWidth));
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [children]);
  const style = { "--reader-marquee-distance": `-${overflow}px`, "--reader-marquee-duration": `${Math.max(4, overflow / 26 + 1.8)}s` };
  return <span ref={ref} className={`reader-marquee ${overflow > 4 ? "is-overflowing" : ""} ${className}`.trim()} style={style}><span className="reader-marquee-track">{children}</span></span>;
}

function groupSelectionBranches(sourceLines, optionLabel = "Option") {
  const output = [];
  let clusterId = 0;
  for (let index = 0; index < sourceLines.length;) {
    const marker = sourceLines[index];
    if (marker?.type !== "selectionMarker" || !(Number(marker.selectionGroup) > 0)) {
      if (marker?.type !== "selectionMarker") output.push(marker);
      index += 1;
      continue;
    }
    const branches = [];
    while (index < sourceLines.length && sourceLines[index]?.type === "selectionMarker" && Number(sourceLines[index].selectionGroup) > 0) {
      const group = Number(sourceLines[index].selectionGroup);
      index += 1;
      const branchLines = [];
      while (index < sourceLines.length && sourceLines[index]?.type !== "selectionMarker") branchLines.push(sourceLines[index++]);
      branches.push({ group, lines: branchLines });
      if (sourceLines[index]?.type === "selectionMarker" && Number(sourceLines[index].selectionGroup) === 0) { index += 1; break; }
    }
    if (!branches.some((branch) => branch.lines.some((line) => line.type === "line" || line.type === "option"))) continue;
    const optionLines = [];
    while (output.length && output[output.length - 1]?.type === "option") optionLines.unshift(output.pop());
    const optionByIndex = new Map(optionLines.map((line, optionIndex) => [Number(line.optionIndex) || optionIndex + 1, line.text]));
    clusterId += 1;
    branches.forEach((branch, branchIndex) => {
      const optionText = optionByIndex.get(branch.group) || optionLines[branchIndex]?.text || "";
      const label = optionText ? `${optionLabel} ${branchIndex + 1} · ${optionText}` : `${optionLabel} ${branchIndex + 1}`;
      output.push({ type: "branchStart", label, branchCluster: clusterId, selectionGroup: branch.group });
      branch.lines.forEach((line) => output.push({ ...line, branchCluster: clusterId, autoPlayEligible: branchIndex === 0 }));
      output.push({ type: "branchEnd", branchCluster: clusterId, selectionGroup: branch.group });
    });
  }
  return output;
}

export function PortableReader({ language = "cn", onLanguageChange, userName = "sensei" }) {
  const t = READER_TEXTS[language] || READER_TEXTS.cn;
  const [catalog, setCatalog] = useState([]);
  const [characterNames, setCharacterNames] = useState(new Map());
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [textQuery, setTextQuery] = useState("");
  const [textSearchResults, setTextSearchResults] = useState([]);
  const [textSearchLoading, setTextSearchLoading] = useState(false);
  const [textSearchError, setTextSearchError] = useState("");
  const [searchSort, setSearchSort] = useState("comprehensive");
  const [searchTab, setSearchTab] = useState("full");
  const [pendingSearchJump, setPendingSearchJump] = useState(null);
  const [selectedStoryId, setSelectedStoryId] = useState("");
  const [selectedEpisodeId, setSelectedEpisodeId] = useState("");
  const [lines, setLines] = useState([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState("");
  const [theme, setTheme] = useState(() => {
    try { const value = localStorage.getItem("ba-story-reader-theme"); return ["paper", "sepia", "sage", "slate", "dark", "midnight", "charcoal"].includes(value) ? value : "dark"; } catch { return "dark"; }
  });
  const [fontSize, setFontSize] = useState(() => {
    try { return Math.min(34, Math.max(16, Number(localStorage.getItem("ba-story-reader-font-size")) || 22)); } catch { return 22; }
  });
  const [pageEffect, setPageEffect] = useState(() => {
    try { const saved = localStorage.getItem("ba-story-reader-page-effect"); if (["simulate", "cover", "slide", "vertical", "none"].includes(saved)) return saved; return localStorage.getItem("ba-story-reader-mode") === "page" ? "cover" : "vertical"; } catch { return "vertical"; }
  });
  const [readingMode, setReadingMode] = useState(() => {
    try { const savedEffect = localStorage.getItem("ba-story-reader-page-effect"); if (["simulate", "cover", "slide", "none"].includes(savedEffect)) return "page"; if (savedEffect === "vertical") return "scroll"; const value = localStorage.getItem("ba-story-reader-mode"); return value === "page" ? "page" : "scroll"; } catch { return "scroll"; }
  });
  const [pageColumnWidth, setPageColumnWidth] = useState(600);
  const [currentPage, setCurrentPage] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [activePanel, setActivePanel] = useState("");
  const [brightness, setBrightness] = useState(() => { try { return Math.min(130, Math.max(55, Number(localStorage.getItem("ba-story-reader-brightness")) || 100)); } catch { return 100; } });
  const [lineSpacing, setLineSpacing] = useState(() => { try { return Math.min(2.6, Math.max(1.45, Number(localStorage.getItem("ba-story-reader-line-spacing")) || 2.1)); } catch { return 2.1; } });
  const [fontFamily, setFontFamily] = useState(() => { try { return localStorage.getItem("ba-story-reader-font-family") === "serif" ? "serif" : "system"; } catch { return "system"; } });
  const [backgroundStyle, setBackgroundStyle] = useState(() => { try { return localStorage.getItem("ba-story-reader-background") || "plain"; } catch { return "plain"; } });
  const [readerProgress, setReaderProgress] = useState(0);
  const [uiScale, setUiScale] = useState(1);
  const [voiceLanguage, setVoiceLanguage] = useState(() => {
    try { const saved = localStorage.getItem("ba-story-reader-voice-language"); return ["cn", "jp", "kr"].includes(saved) ? saved : "jp"; } catch { return "jp"; }
  });
  const [playingVoiceKey, setPlayingVoiceKey] = useState("");
  const [voicePlaybackError, setVoicePlaybackError] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [audioPaused, setAudioPaused] = useState(true);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const autoPlayActiveRef = useRef(false);
  const autoPlayQueueRef = useRef([]);
  const autoPlayIndexRef = useRef(-1);
  const readerContentRef = useRef(null);
  const lineElementRefs = useRef(new Map());
  const requestIdRef = useRef(0);
  const voiceAudioRef = useRef(null);
  const voiceAudioKeyRef = useRef("");
  const textSearchRequestRef = useRef(0);
  const touchStartRef = useRef(null);
  const pageWheelLockRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError("");
    Promise.all([buildStoryCatalog(language), Promise.resolve().then(() => getDataDBJson("ScenarioCharacterNameExcel.json"))]).then(([stories, rows]) => {
      if (cancelled) return;
      setCatalog(stories);
      setCharacterNames(buildCharacterNameIndex(rows));
      setSelectedStoryId((current) => stories.some((story) => story.id === current) ? current : stories[0]?.id || "");
    }).catch((error) => {
      if (cancelled) return;
      console.error("[便携式阅读器] 剧情目录初始化失败：", error);
      setCatalogError(error?.message || t.scriptError);
      setCatalog([]);
    }).finally(() => { if (!cancelled) setCatalogLoading(false); });
    return () => { cancelled = true; };
  }, [language]);

  const visibleStories = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase();
    return catalog.filter((story) => {
      if (category !== "all" && story.category !== category) return false;
      if (!keyword) return true;
      const episodeText = story.episodes.map((episode) => `${episode.title} ${episode.description}`).join(" ");
      return `${story.title} ${story.subtitle} ${story.volume} ${story.chapter} ${episodeText}`.toLocaleLowerCase().includes(keyword);
    });
  }, [catalog, category, search]);
  const selectedStory = useMemo(() => catalog.find((story) => story.id === selectedStoryId) || null, [catalog, selectedStoryId]);
  const selectedEpisode = useMemo(() => selectedStory?.episodes.find((episode) => episode.id === selectedEpisodeId) || selectedStory?.episodes[0] || null, [selectedStory, selectedEpisodeId]);
  const labels = useMemo(() => ({ narrator: t.narrator, option: t.option, title: t.titleLabel, place: t.place, unknownSpeaker: t.unknownSpeaker }), [language]);
  const getLineVoiceUrl = useCallback((line) => line?.voiceUrls?.[voiceLanguage] || ((voiceLanguage === "cn" || voiceLanguage === "kr") ? line?.voiceUrls?.jp : "") || "", [voiceLanguage]);

  useEffect(() => {
    if (selectedStoryId && !visibleStories.some((story) => story.id === selectedStoryId)) setSelectedStoryId("");
  }, [visibleStories, selectedStoryId]);
  useEffect(() => {
    if (!selectedStoryId) { setSelectedEpisodeId(""); return; }
    setSelectedEpisodeId(selectedStory?.episodes[0]?.id || "");
  }, [selectedStoryId]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-voice-language", voiceLanguage); } catch {} }, [voiceLanguage]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-mode", readingMode); } catch {} }, [readingMode]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-page-effect", pageEffect); } catch {} }, [pageEffect]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-theme", theme); } catch {} }, [theme]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-brightness", String(brightness)); } catch {} }, [brightness]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-line-spacing", String(lineSpacing)); } catch {} }, [lineSpacing]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-font-family", fontFamily); } catch {} }, [fontFamily]);
  useEffect(() => { try { localStorage.setItem("ba-story-reader-background", backgroundStyle); } catch {} }, [backgroundStyle]);
  useEffect(() => {
    if (!activePanel) return undefined;
    const closeOnEscape = (event) => { if (event.key === "Escape") setActivePanel(""); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activePanel]);
  useEffect(() => {
    const measure = () => {
      if (window.matchMedia?.("(min-width: 900px)").matches) { setUiScale(1); return; }
      const width = window.visualViewport?.width || window.innerWidth || 390;
      const height = window.visualViewport?.height || window.innerHeight || 844;
      const scale = Math.min(width / 390, height / 844);
      setUiScale(Math.max(.86, Math.min(1.2, scale)));
    };
    measure();
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => { window.removeEventListener("resize", measure); window.visualViewport?.removeEventListener("resize", measure); };
  }, []);

  useEffect(() => {
    if (typeof Audio === "undefined") return undefined;
    const audio = new Audio();
    audio.preload = "none";
    const updateProgress = () => setAudioProgress(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    const updateDuration = () => setAudioDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => setAudioPaused(false);
    const onPause = () => { if (audio.paused) setAudioPaused(true); };
    const onEnded = () => {
      setAudioProgress(0);
      if (!autoPlayActiveRef.current) { setPlayingVoiceKey(""); voiceAudioKeyRef.current = ""; setAudioPaused(true); return; }
      const nextIndex = autoPlayIndexRef.current + 1;
      const nextItem = autoPlayQueueRef.current[nextIndex];
      if (!nextItem) {
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        voiceAudioKeyRef.current = "";
        setPlayingVoiceKey("");
        setAudioDuration(0);
        setAudioPaused(true);
        setAutoPlay(false);
        return;
      }
      autoPlayIndexRef.current = nextIndex;
      setAudioPaused(true);
      audio.src = nextItem.url;
      audio.load();
      audio.currentTime = 0;
      voiceAudioKeyRef.current = nextItem.key;
      setPlayingVoiceKey(nextItem.key);
      setAudioProgress(0);
      setAudioDuration(0);
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch((error) => {
        console.warn("[剧情阅读器] 自动播放失败：", error);
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        setAutoPlay(false);
        setPlayingVoiceKey("");
        setVoicePlaybackError(true);
      });
    };
    const onError = () => {
      setPlayingVoiceKey("");
      setAudioPaused(true);
      setVoicePlaybackError(true);
      voiceAudioKeyRef.current = "";
      if (autoPlayActiveRef.current) {
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        setAutoPlay(false);
      }
    };
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("durationchange", updateDuration);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    voiceAudioRef.current = audio;
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("durationchange", updateDuration);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.src = "";
      voiceAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = voiceAudioRef.current;
    if (audio) { audio.pause(); audio.currentTime = 0; }
    autoPlayActiveRef.current = false;
    autoPlayQueueRef.current = [];
    autoPlayIndexRef.current = -1;
    setAutoPlay(false);
    setAudioPaused(true);
    setAudioProgress(0);
    setAudioDuration(0);
    voiceAudioKeyRef.current = "";
    setPlayingVoiceKey("");
    setVoicePlaybackError(false);
  }, [selectedStoryId, selectedEpisodeId, voiceLanguage, language]);

  useEffect(() => {
    if (!selectedEpisode) { setLines([]); return; }
    let cancelled = false;
    const requestId = ++requestIdRef.current;
    setContentLoading(true);
    setContentError("");
    setLines([]);
    const load = async () => {
      const result = [];
      let activeSelectionGroup = 0;
      for (let index = 0; index < selectedEpisode.groupIds.length; index += 1) {
        const groupId = selectedEpisode.groupIds[index];
        if (activeSelectionGroup !== 0) { result.push({ type: "selectionMarker", selectionGroup: 0 }); activeSelectionGroup = 0; }
        if (index > 0) {
          const segmentTitle = selectedEpisode.segments?.[index]?.title;
          result.push({ type: "divider", label: segmentTitle || `${t.segment} ${index + 1}`, groupId });
        }
        const data = getDataDBJson(`ScenarioScript/${groupId}.json`);
        if (!Array.isArray(data?.content)) throw new Error(`ScenarioScript/${groupId}.json 格式无效`);
        for (const unit of data.content) {
          const selectionGroup = Number(unit?.SelectionGroup) || 0;
          if (selectionGroup !== activeSelectionGroup) { result.push({ type: "selectionMarker", selectionGroup }); activeSelectionGroup = selectionGroup; }
          const parsed = parseStoryUnit(unit, { language, characterNames, labels, userName });
          if (parsed.length) result.push(...parsed);
        }
      }
      if (activeSelectionGroup !== 0) result.push({ type: "selectionMarker", selectionGroup: 0 });
      return groupSelectionBranches(result, labels.option);
    };
    Promise.resolve().then(load).then((result) => {
      if (cancelled || requestId !== requestIdRef.current) return;
      setLines(result);
    }).catch((error) => {
      if (cancelled || requestId !== requestIdRef.current) return;
      console.error("[便携式阅读器] 剧情文本读取失败：", error);
      setContentError(error?.message || t.scriptError);
    }).finally(() => { if (!cancelled && requestId === requestIdRef.current) setContentLoading(false); });
    return () => { cancelled = true; };
  }, [selectedStoryId, selectedEpisodeId, selectedEpisode, language, characterNames, labels, t.segment, userName]);

  useEffect(() => {
    if (readerContentRef.current) { readerContentRef.current.scrollTop = 0; readerContentRef.current.scrollLeft = 0; }
    setReaderProgress(0);
    setCurrentPage(0);
  }, [selectedStoryId, selectedEpisodeId, readingMode]);
  useEffect(() => {
    const element = readerContentRef.current;
    if (!element || readingMode !== "page") return undefined;
    let frame = 0;
    const measure = () => {
      const style = window.getComputedStyle(element);
      const width = element.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      const nextWidth = Math.max(180, Math.floor(width));
      setPageColumnWidth(nextWidth);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const maxPage = Math.max(0, Math.ceil(Math.max(0, element.scrollWidth - element.clientWidth) / nextWidth));
        setCurrentPage(Math.min(maxPage, Math.max(0, Math.round(element.scrollLeft / nextWidth))));
      });
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [readingMode, selectedStoryId, selectedEpisodeId, lines.length, controlsVisible]);

  const updateFontSize = useCallback((next) => {
    const value = Math.min(34, Math.max(16, next));
    setFontSize(value);
    try { localStorage.setItem("ba-story-reader-font-size", String(value)); } catch {}
  }, []);
  const goToPage = useCallback((nextPage) => {
    const element = readerContentRef.current;
    if (!element || readingMode !== "page") return;
    const step = Math.max(1, pageColumnWidth || element.clientWidth);
    const maxPage = Math.max(0, Math.ceil(Math.max(0, element.scrollWidth - element.clientWidth) / step));
    const target = Math.max(0, Math.min(maxPage, Number(nextPage) || 0));
    element.scrollLeft = target * step;
    setCurrentPage(target);
    setReaderProgress(maxPage > 0 ? target / maxPage * 100 : 0);
  }, [readingMode, pageColumnWidth]);
  const turnPage = useCallback((direction) => goToPage(currentPage + (direction < 0 ? -1 : 1)), [goToPage, currentPage]);
  const getCurrentVisibleLineIndex = useCallback(() => {
    const container = readerContentRef.current;
    if (!container) return 0;
    const bounds = container.getBoundingClientRect();
    const visible = [];
    lineElementRefs.current.forEach((element, index) => {
      if (!element?.isConnected) return;
      const rect = element.getBoundingClientRect();
      if (rect.bottom > bounds.top + 2 && rect.top < bounds.bottom - 2 && rect.right > bounds.left + 2 && rect.left < bounds.right - 2) visible.push({ index, left: rect.left, top: rect.top });
    });
    visible.sort((a, b) => readingMode === "page" ? (a.left - b.left || a.top - b.top) : (a.top - b.top || a.left - b.left));
    return visible[0]?.index ?? lines.findIndex((line) => line.type === "line");
  }, [readingMode, lines]);
  const handlePageTouchStart = useCallback((event) => {
    if (readingMode !== "page" || !event.touches?.length) return;
    touchStartRef.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, [readingMode]);
  const handlePageTouchEnd = useCallback((event) => {
    if (readingMode !== "page" || !touchStartRef.current || !event.changedTouches?.length) return;
    const start = touchStartRef.current;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) turnPage(dx < 0 ? 1 : -1);
  }, [readingMode, turnPage]);

  useEffect(() => {
    if (!pendingSearchJump || contentLoading || selectedEpisodeId !== pendingSearchJump.episodeId || !lines.length) return undefined;
    let frame = 0;
    frame = requestAnimationFrame(() => {
      const lineIndex = lines.findIndex((line) => line.type === "line" && String(line.groupId) === String(pendingSearchJump.groupId) && line.speaker === pendingSearchJump.speaker && line.text === pendingSearchJump.text);
      const lineElement = lineElementRefs.current.get(lineIndex);
      const container = readerContentRef.current;
      if (lineElement && container) {
        if (readingMode === "page") {
          const lineRect = lineElement.getBoundingClientRect();
          const containerRect = container.getBoundingClientRect();
          const absoluteLeft = lineRect.left - containerRect.left + container.scrollLeft;
          goToPage(Math.floor(Math.max(0, absoluteLeft) / Math.max(1, pageColumnWidth)));
        } else lineElement.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      setPendingSearchJump(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingSearchJump, contentLoading, selectedEpisodeId, lines, readingMode, pageColumnWidth, goToPage]);

  const playVoice = useCallback((line, key, fromAutoPlay = false) => {
    const audio = voiceAudioRef.current;
    const url = getLineVoiceUrl(line);
    if (!fromAutoPlay) {
      autoPlayActiveRef.current = false;
      autoPlayQueueRef.current = [];
      autoPlayIndexRef.current = -1;
      setAutoPlay(false);
    }
    if (!audio || !url) { setVoicePlaybackError(true); return; }
    const targetUrl = new URL(url, window.location.href).href;
    if (voiceAudioKeyRef.current === key && audio.src === targetUrl && !audio.paused) {
      audio.pause();
      return;
    }
    if (voiceAudioKeyRef.current !== key || audio.src !== targetUrl) {
      audio.pause();
      audio.src = targetUrl;
      audio.load();
      audio.currentTime = 0;
      voiceAudioKeyRef.current = key;
      setAudioProgress(0);
      setAudioDuration(0);
    }
    setVoicePlaybackError(false);
    setPlayingVoiceKey(key);
    const result = audio.play();
    if (result && typeof result.catch === "function") result.catch((error) => {
      console.warn("[剧情阅读器] 语音播放失败：", error);
      setAudioPaused(true);
      setVoicePlaybackError(true);
      if (fromAutoPlay) {
        autoPlayActiveRef.current = false;
        autoPlayQueueRef.current = [];
        autoPlayIndexRef.current = -1;
        setAutoPlay(false);
        setPlayingVoiceKey("");
      }
    });
  }, [getLineVoiceUrl]);

  const startAutoPlayFromIndex = useCallback((startIndex) => {
    const audio = voiceAudioRef.current;
    const start = Math.max(0, Number(startIndex) || 0);
    const queue = lines.map((line, index) => ({ line, index, key: `${line.groupId || "story"}-${index}`, url: getLineVoiceUrl(line) }))
      .filter((item) => item.index >= start && item.line.type === "line" && item.line.autoPlayEligible !== false && item.url)
      .map((item) => ({ ...item, url: new URL(item.url, window.location.href).href }));
    if (!queue.length || !audio) { setVoicePlaybackError(false); return false; }
    audio.pause();
    audio.currentTime = 0;
    autoPlayQueueRef.current = queue;
    autoPlayIndexRef.current = 0;
    autoPlayActiveRef.current = true;
    setAutoPlay(true);
    setAudioProgress(0);
    setAudioDuration(0);
    setVoicePlaybackError(false);
    playVoice(queue[0].line, queue[0].key, true);
    return true;
  }, [lines, getLineVoiceUrl, playVoice]);
  const startAutoPlayFromCurrentPage = useCallback(() => {
    const startIndex = getCurrentVisibleLineIndex();
    const started = startAutoPlayFromIndex(startIndex < 0 ? 0 : startIndex);
    if (!started) setVoicePlaybackError(false);
  }, [getCurrentVisibleLineIndex, startAutoPlayFromIndex]);
  const toggleAutoPlay = useCallback(() => {
    const audio = voiceAudioRef.current;
    if (autoPlayActiveRef.current) {
      autoPlayActiveRef.current = false;
      autoPlayQueueRef.current = [];
      autoPlayIndexRef.current = -1;
      if (audio) { audio.pause(); audio.currentTime = 0; }
      voiceAudioKeyRef.current = "";
      setPlayingVoiceKey("");
      setAudioProgress(0);
      setAudioDuration(0);
      setAutoPlay(false);
      setAudioPaused(true);
      return;
    }
    startAutoPlayFromCurrentPage();
  }, [startAutoPlayFromCurrentPage]);
  const toggleAudioPause = useCallback(() => {
    const audio = voiceAudioRef.current;
    if (!audio || !playingVoiceKey) return;
    if (audio.paused) {
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => setVoicePlaybackError(true));
    } else audio.pause();
  }, [playingVoiceKey]);
  const seekAudio = useCallback((value) => {
    const audio = voiceAudioRef.current;
    const next = Math.max(0, Math.min(audioDuration || 0, Number(value) || 0));
    setAudioProgress(next);
    if (audio && Number.isFinite(next)) audio.currentTime = next;
  }, [audioDuration]);
  const formatTime = (value) => {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };

  const chooseCategory = (next) => {
    setCategory(next);
    setSelectedStoryId("");
    setSelectedEpisodeId("");
    setActivePanel("catalog");
    setSearch("");
  };
  const changeEpisode = (delta) => {
    if (!selectedStory || !selectedEpisode) return;
    const index = selectedStory.episodes.findIndex((episode) => episode.id === selectedEpisode.id);
    const next = Math.max(0, Math.min(selectedStory.episodes.length - 1, index + delta));
    if (next !== index) setSelectedEpisodeId(selectedStory.episodes[next].id);
  };
  const searchUi = SEARCH_LABELS[language] || SEARCH_LABELS.cn;
  const runTextSearch = useCallback(async () => {
    const keyword = textQuery.trim();
    if (!keyword) { setTextSearchResults([]); setTextSearchError(""); return; }
    if (!selectedStory) { setTextSearchResults([]); setTextSearchError(searchUi.searchNeedStory); return; }
    const requestId = ++textSearchRequestRef.current;
    const normalizedKeyword = keyword.toLocaleLowerCase();
    const results = [];
    setTextSearchLoading(true);
    setTextSearchError("");
    setSearchTab("full");
    try {
      for (let episodeIndex = 0; episodeIndex < selectedStory.episodes.length; episodeIndex += 1) {
        const episode = selectedStory.episodes[episodeIndex];
        const visitedGroups = new Set();
        let sourceLineIndex = 0;
        for (const groupId of episode.groupIds) {
          if (visitedGroups.has(groupId)) continue;
          visitedGroups.add(groupId);
          const data = getDataDBJson(`ScenarioScript/${groupId}.json`);
          if (!Array.isArray(data?.content)) continue;
          for (const unit of data.content) {
            const parsedLines = parseStoryUnit(unit, { language, characterNames, labels, userName }).map((line) => ({ ...line, groupId: line.groupId ?? Number(groupId) }));
            for (const line of parsedLines) {
              if (line.type !== "line" && line.type !== "option") continue;
              const body = String(line.text || "");
              const normalizedBody = body.toLocaleLowerCase();
              if (!normalizedBody.includes(normalizedKeyword)) continue;
              const occurrences = normalizedBody.split(normalizedKeyword).length - 1;
              results.push({ episodeId: episode.id, episodeIndex, episodeNumber: episode.number, episodeTitle: episode.title, groupId: Number(groupId), speaker: line.speaker || "", text: body, lineIndex: sourceLineIndex, occurrences });
            }
            sourceLineIndex += 1;
          }
          if (visitedGroups.size % 3 === 0) await new Promise((resolve) => requestAnimationFrame(resolve));
          if (requestId !== textSearchRequestRef.current) return;
        }
      }
      if (requestId !== textSearchRequestRef.current) return;
      setTextSearchResults(results);
      if (!results.length) setTextSearchError(searchUi.noResults);
    } catch (error) {
      console.error("[便携式阅读器] 全文搜索失败：", error);
      if (requestId === textSearchRequestRef.current) setTextSearchError(error?.message || searchUi.noResults);
    } finally {
      if (requestId === textSearchRequestRef.current) setTextSearchLoading(false);
    }
  }, [textQuery, selectedStory, language, characterNames, labels, userName, searchUi]);
  const sortedTextSearchResults = useMemo(() => {
    const results = [...textSearchResults];
    const episodeTotals = new Map();
    for (const result of results) episodeTotals.set(result.episodeId, (episodeTotals.get(result.episodeId) || 0) + 1);
    if (searchSort === "most") results.sort((a, b) => (episodeTotals.get(b.episodeId) - episodeTotals.get(a.episodeId)) || (b.occurrences - a.occurrences) || (a.episodeIndex - b.episodeIndex) || (a.lineIndex - b.lineIndex));
    else if (searchSort === "chapter") results.sort((a, b) => (a.episodeIndex - b.episodeIndex) || (a.lineIndex - b.lineIndex));
    else results.sort((a, b) => (b.occurrences - a.occurrences) || (a.episodeIndex - b.episodeIndex) || (a.lineIndex - b.lineIndex));
    return results;
  }, [textSearchResults, searchSort]);
  const groupedTextSearchResults = useMemo(() => {
    const groups = [];
    const byEpisode = new Map();
    for (const result of sortedTextSearchResults) {
      let group = byEpisode.get(result.episodeId);
      if (!group) { group = { episodeId: result.episodeId, episodeIndex: result.episodeIndex, episodeNumber: result.episodeNumber, episodeTitle: result.episodeTitle, items: [] }; byEpisode.set(result.episodeId, group); groups.push(group); }
      group.items.push(result);
    }
    return groups;
  }, [sortedTextSearchResults]);
  const openTextSearch = () => { setActivePanel("search"); setSearchTab("full"); setTextSearchResults([]); setTextSearchError(""); window.setTimeout(() => document.getElementById("reader-full-search")?.focus(), 90); };
  const jumpToSearchResult = (result) => {
    setPendingSearchJump({ episodeId: result.episodeId, groupId: result.groupId, speaker: result.speaker, text: result.text });
    setSelectedEpisodeId(result.episodeId);
    setControlsVisible(false);
    setActivePanel("");
  };
  const handleReaderBackgroundClick = (event) => {
    const target = event.target;
    if (target.closest('button, input, select, textarea, a, [role="button"], .reader-chapter-heading, .reader-dialogue-line, .reader-branch-heading, .reader-group-divider, .reader-bottom-sheet')) return;
    setControlsVisible((visible) => !visible);
  };

  const categoryLabel = (value) => t[value] || value;
  const choosePageEffect = (effect) => { setPageEffect(effect); setReadingMode(effect === "vertical" ? "scroll" : "page"); };
  const selectedIndex = selectedStory?.episodes.findIndex((episode) => episode.id === selectedEpisode?.id) ?? -1;
  const canAutoPlay = lines.some((line) => line.type === "line" && line.autoPlayEligible !== false && getLineVoiceUrl(line));
  const currentAutoPlayItem = autoPlayQueueRef.current[autoPlayIndexRef.current] || null;
  const progressPercent = audioDuration > 0 ? Math.min(100, Math.max(0, audioProgress / audioDuration * 100)) : 0;
  const ui = READER_UI[language] || READER_UI.cn;
  const updateReaderProgress = useCallback((event) => {
    const element = event?.currentTarget || readerContentRef.current;
    if (!element) return;
    if (readingMode === "page") {
      const step = Math.max(1, pageColumnWidth || element.clientWidth);
      const maxPage = Math.max(0, Math.ceil(Math.max(0, element.scrollWidth - element.clientWidth) / step));
      const page = Math.max(0, Math.min(maxPage, Math.round(element.scrollLeft / step)));
      setCurrentPage(page);
      setReaderProgress(maxPage > 0 ? page / maxPage * 100 : 0);
      return;
    }
    const max = element.scrollHeight - element.clientHeight;
    setReaderProgress(max > 0 ? Math.max(0, Math.min(100, element.scrollTop / max * 100)) : 0);
  }, [readingMode, pageColumnWidth]);
  const seekReaderProgress = useCallback((value) => {
    const element = readerContentRef.current;
    if (!element) return;
    const ratio = Math.max(0, Math.min(100, Number(value) || 0)) / 100;
    if (readingMode === "page") {
      const step = Math.max(1, pageColumnWidth || element.clientWidth);
      const maxPage = Math.max(0, Math.ceil(Math.max(0, element.scrollWidth - element.clientWidth) / step));
      goToPage(Math.round(ratio * maxPage));
    } else {
      element.scrollTo({ top: ratio * Math.max(0, element.scrollHeight - element.clientHeight), behavior: "auto" });
      setReaderProgress(ratio * 100);
    }
  }, [readingMode, pageColumnWidth, goToPage]);
  const exportCurrentEpisode = useCallback(() => {
    if (!selectedStory || !selectedEpisode) return;
    const text = lines.filter((line) => line.type === "line" || line.type === "option").map((line) => `${line.speaker || t.narrator}: ${line.text || ""}`).join("\n\n");
    const blob = new Blob([`# ${selectedStory.title}\n## ${selectedEpisode.title}\n\n${text}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${selectedStory.title}-${selectedEpisode.title}.txt`.replace(/[\\/:*?"<>|]/g, "_");
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [selectedStory, selectedEpisode, lines, t.narrator]);
  const openCatalog = () => setActivePanel("catalog");
  const openSettings = () => setActivePanel("settings");
  const toggleDayTheme = () => setTheme((current) => current === "dark" || current === "midnight" || current === "charcoal" ? "paper" : "dark");

  return <div className={`portable-reader theme-${theme}`} data-wallpaper={backgroundStyle} style={{ "--reader-brightness": brightness / 100, "--reader-ui-scale": uiScale }}>
    <header className="reader-topbar">
      <button type="button" className="reader-top-back" onClick={() => { if (activePanel) setActivePanel(""); else openCatalog(); }} aria-label={ui.directory} title={ui.directory}><ArrowLeft size={25} /></button>
      <div className="reader-top-title">
        <strong><MarqueeText>{selectedStory?.title || t.title}</MarqueeText></strong>
        <small><MarqueeText>{selectedEpisode?.title || t.selectEpisode}</MarqueeText></small>
      </div>
      <div className="reader-top-actions">
        <button type="button" onClick={exportCurrentEpisode} aria-label={ui.export} title={ui.export} disabled={!selectedEpisode}><Download size={22} /></button>
        <button type="button" onClick={openCatalog} aria-label={ui.directory} title={ui.directory}><MessageCircle size={22} /></button>
        <button type="button" onClick={openTextSearch} aria-label={t.search} title={t.search}><Search size={23} /></button>
        <button type="button" onClick={openSettings} aria-label={ui.settings} title={ui.settings}><MoreVertical size={23} /></button>
      </div>
    </header>

    <main className={`reader-main ${controlsVisible ? "controls-visible" : "controls-hidden"}`} onClick={handleReaderBackgroundClick}>
      <section className="reader-reading-area">
        {catalogLoading && <div className="reader-empty-state"><BookOpen size={42} /><p>{t.loading}</p></div>}
        {!catalogLoading && catalogError && <div className="reader-empty-state is-error"><BookOpen size={42} /><p>{catalogError}</p><small>{t.scriptError}</small></div>}
        {!catalogLoading && !catalogError && !selectedStory && <div className="reader-empty-state"><BookOpen size={42} /><p>{t.selectStory}</p><button type="button" className="reader-empty-action" onClick={openCatalog}>{ui.directory}</button></div>}
        {!catalogLoading && !catalogError && selectedStory && <>
          <div className="reader-current-episode" onClick={openCatalog} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") openCatalog(); }}>
            <span>{selectedStory.chapter || selectedStory.volume || categoryLabel(selectedStory.category)}</span>
            <strong><MarqueeText>{selectedEpisode?.title || t.selectEpisode}</MarqueeText></strong>
            <ChevronDown size={17} />
          </div>
          {voicePlaybackError && <div className="reader-voice-error" role="status">{t.voiceError}</div>}
          <article className={`reader-book-page ${readingMode === "page" ? "is-page-mode" : "is-scroll-mode"} effect-${pageEffect} font-${fontFamily}`} ref={readerContentRef} data-reading-mode={readingMode} style={readingMode === "page" ? { "--reader-page-column-width": `${pageColumnWidth}px` } : undefined} tabIndex={0} onScroll={updateReaderProgress} onTouchStart={handlePageTouchStart} onTouchEnd={handlePageTouchEnd} onWheel={(event) => { if (readingMode !== "page") return; const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX; if (Math.abs(delta) < 8) return; event.preventDefault(); const now = Date.now(); if (now - pageWheelLockRef.current < 260) return; pageWheelLockRef.current = now; turnPage(delta > 0 ? 1 : -1); }} onKeyDown={(event) => { if (readingMode === "page" && ["ArrowLeft", "ArrowRight", "PageUp", "PageDown", " "].includes(event.key)) { event.preventDefault(); turnPage(["ArrowLeft", "PageUp"].includes(event.key) ? -1 : 1); } }}>
            {selectedEpisode && <div className="reader-chapter-heading"><span>{selectedStory.title}</span><h2>{selectedEpisode.title}</h2>{selectedEpisode.description && <p>{selectedEpisode.description}</p>}</div>}
            {contentLoading && <div className="reader-state-message">{t.loadingText}</div>}
            {contentError && <div className="reader-state-message is-error">{contentError}</div>}
            {!contentLoading && !contentError && lines.length === 0 && <div className="reader-state-message">{t.noText}</div>}
            {!contentLoading && !contentError && lines.map((line, index) => {
              if (line.type === "divider") return <div className="reader-group-divider" key={`divider-${line.groupId}-${index}`}><span>{line.label}</span></div>;
              if (line.type === "branchStart") return <div className="reader-branch-heading" key={`branch-start-${line.branchCluster}-${line.selectionGroup}`}><span>{line.label}</span></div>;
              if (line.type === "branchEnd") return <div className="reader-branch-end" key={`branch-end-${line.branchCluster}-${line.selectionGroup}`} />;
              const voiceKey = `${line.groupId || "story"}-${index}`;
              const voiceUrl = getLineVoiceUrl(line);
              const hasVoice = Boolean(line.voiceUrls && Object.values(line.voiceUrls).some(Boolean));
              const actualVoiceLanguage = line.voiceUrls?.[voiceLanguage] ? voiceLanguage : line.voiceUrls?.jp ? "jp" : voiceLanguage;
              const isCurrentVoice = playingVoiceKey === voiceKey;
              const isPlaying = isCurrentVoice && !audioPaused;
              return <p ref={(element) => { if (element) lineElementRefs.current.set(index, element); else lineElementRefs.current.delete(index); }} className={`reader-dialogue-line ${isCurrentVoice ? "is-voice-current" : ""}`} key={`line-${index}`} data-line-index={index} style={{ fontSize: `${fontSize * uiScale}px`, lineHeight: lineSpacing }}><strong>{line.speaker}:</strong><span className="reader-dialogue-text">{line.text}</span>{hasVoice && <button type="button" className={`reader-voice-button ${isPlaying ? "is-playing" : ""} ${isCurrentVoice ? "is-current" : ""}`} onClick={() => playVoice(line, voiceKey)} disabled={!voiceUrl} title={voiceUrl ? `${t.voice} · ${t[`voice${actualVoiceLanguage[0].toUpperCase()}${actualVoiceLanguage.slice(1)}`] || actualVoiceLanguage.toUpperCase()}` : t.voiceUnavailable} aria-label={isPlaying ? t.pauseVoice : t.playVoice}>{isPlaying ? <Pause size={14} /> : <PlayCircle size={15} />}</button>}</p>;
            })}
          </article>
          <button type="button" className={`reader-listen-fab ${autoPlay ? "is-active" : ""}`} onClick={toggleAutoPlay} disabled={!canAutoPlay && !autoPlay} aria-label={autoPlay ? t.stopAutoPlay : ui.listen} title={autoPlay ? t.stopAutoPlay : ui.listen}>{autoPlay ? <Pause size={22} /> : <Headphones size={25} />}<span>{ui.listen}</span></button>
        </>}
      </section>
    </main>

    {autoPlay && controlsVisible && <section className="reader-autoplay-dock" aria-label={t.autoPlay}>
      <div className="reader-autoplay-progress-row">
        <span className="reader-autoplay-progress-label">{t.progress}</span>
        <input className="reader-autoplay-progress" type="range" min="0" max={Math.max(audioDuration, 0.1)} step="0.1" value={Math.min(audioProgress, audioDuration || 0)} onChange={(event) => seekAudio(event.target.value)} disabled={!audioDuration} style={{ "--reader-progress": `${progressPercent}%` }} aria-label={t.progress} />
        <span className="reader-autoplay-time">{formatTime(audioProgress)} / {formatTime(audioDuration)}</span>
      </div>
      <div className="reader-autoplay-controls">
        <div className="reader-autoplay-now"><span className="reader-autoplay-pulse" /><div><small>{t.nowPlaying}</small><strong>{currentAutoPlayItem?.line?.speaker || "—"}: {currentAutoPlayItem?.line?.text || "—"}</strong></div></div>
        <div className="reader-autoplay-actions">
          <button className="reader-autoplay-pause" type="button" onClick={toggleAudioPause} disabled={!playingVoiceKey}>{audioPaused ? <PlayCircle size={18} /> : <Pause size={18} />}<span>{audioPaused ? t.resume : t.pause}</span></button>
          <button className="reader-autoplay-restart" type="button" onClick={startAutoPlayFromCurrentPage}><RotateCcw size={16} /><span>{t.fromCurrentPage}</span></button>
        </div>
      </div>
    </section>}

    {controlsVisible && <footer className="reader-bottom-area">
      <div className="reader-chapter-progress-row">
        <button type="button" onClick={() => changeEpisode(-1)} disabled={!selectedStory || selectedIndex <= 0}>{t.previous}</button>
        <input type="range" min="0" max="100" step="0.1" value={readerProgress} onChange={(event) => seekReaderProgress(event.target.value)} aria-label={ui.readProgress} style={{ "--reader-progress": `${readerProgress}%` }} />
        <button type="button" onClick={() => changeEpisode(1)} disabled={!selectedStory || selectedIndex >= (selectedStory?.episodes.length || 0) - 1}>{t.next}</button>
      </div>
    </footer>}

    {(controlsVisible || Boolean(activePanel)) && <nav className="reader-bottom-nav" aria-label="Reader navigation">
      <button type="button" className={activePanel === "catalog" ? "is-active" : ""} onClick={() => setActivePanel((current) => current === "catalog" ? "" : "catalog")} aria-pressed={activePanel === "catalog"}><List size={23} /><span>{ui.directory}</span></button>
      <button type="button" onClick={toggleDayTheme}><Sun size={25} /><span>{ui.day}</span></button>
      <button type="button" className={activePanel === "settings" ? "is-active" : ""} onClick={() => setActivePanel((current) => current === "settings" ? "" : "settings")} aria-pressed={activePanel === "settings"}><Settings2 size={23} /><span>{ui.settings}</span></button>
    </nav>}

    {activePanel && <button type="button" className="reader-panel-backdrop" aria-label={ui.close} onClick={() => setActivePanel("")} />}

    {activePanel === "search" && <section className="reader-bottom-sheet reader-search-sheet" role="dialog" aria-modal="true" aria-label={t.search}>
      <div className="reader-sheet-handle" />
      <div className="reader-search-top">
        <button type="button" className="reader-search-back" onClick={() => setActivePanel("")} aria-label={ui.close}><ArrowLeft size={24} /></button>
        <label className="reader-search-input-wrap"><Search size={19} /><input id="reader-full-search" value={textQuery} onChange={(event) => { textSearchRequestRef.current += 1; setTextSearchLoading(false); setTextSearchResults([]); setTextQuery(event.target.value); setTextSearchError(""); }} onKeyDown={(event) => { if (event.key === "Enter") runTextSearch(); }} placeholder={ui.search} /><button type="button" onClick={() => { setTextQuery(""); setTextSearchResults([]); setTextSearchError(""); }} aria-label="Clear search"><X size={18} /></button></label>
        <button type="button" className="reader-search-submit" onClick={runTextSearch}>{searchUi.searchAction}</button>
      </div>
      <div className="reader-search-tabs"><button type="button" className={searchTab === "full" ? "is-active" : ""} onClick={() => setSearchTab("full")}>{searchUi.fullText}</button><button type="button" className={searchTab === "community" ? "is-active" : ""} onClick={() => setSearchTab("community")}>{searchUi.community}</button></div>
      {searchTab === "full" ? <>
        <div className="reader-search-sort"><button type="button" className={searchSort === "comprehensive" ? "is-active" : ""} onClick={() => setSearchSort("comprehensive")}>{searchUi.comprehensive}</button><button type="button" className={searchSort === "most" ? "is-active" : ""} onClick={() => setSearchSort("most")}>{searchUi.mostMentioned}</button><button type="button" className={searchSort === "chapter" ? "is-active" : ""} onClick={() => setSearchSort("chapter")}>{searchUi.byChapter}</button></div>
        <div className="reader-search-results" aria-live="polite">
          {textSearchLoading && <div className="reader-search-state">{searchUi.searchLoading}</div>}
          {!textSearchLoading && textSearchError && <div className="reader-search-state">{textSearchError}</div>}
          {!textSearchLoading && !textSearchError && !textSearchResults.length && <div className="reader-search-state">{selectedStory ? `${selectedStory.title} · ${searchUi.fullText}` : searchUi.searchNeedStory}</div>}
          {!textSearchLoading && groupedTextSearchResults.map((group) => <section className="reader-search-result-group" key={group.episodeId}>
            <h3>第{group.episodeNumber}章 {group.episodeTitle}</h3>
            {group.items.map((result, resultIndex) => <button type="button" className="reader-search-result-card" key={`${result.groupId}-${result.lineIndex}-${resultIndex}`} onClick={() => jumpToSearchResult(result)}><span>{result.speaker ? `${result.speaker}: ` : ""}{renderSearchHighlight(result.text, textQuery)}</span></button>)}
          </section>)}
        </div>
      </> : <div className="reader-search-state">{searchUi.communityUnavailable}</div>}
    </section>}

    {activePanel === "catalog" && <section className="reader-bottom-sheet reader-catalog-sheet" role="dialog" aria-modal="true" aria-label={t.catalog}>
      <div className="reader-sheet-handle" />
      <label className="reader-catalog-search"><Search size={19} /><input id="reader-catalog-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ui.search} /></label>
      <div className="reader-catalog-book-info">
        <div className="reader-catalog-cover"><BookOpen size={29} /></div>
        <div className="reader-catalog-book-text"><strong>{selectedStory?.title || t.catalog}</strong><span>{selectedStory ? `${categoryLabel(selectedStory.category)}${selectedStory.volume ? ` · ${selectedStory.volume}` : ""}` : ui.bookInfo}</span><small>{selectedStory?.subtitle || t.subtitle}</small></div>
        <button type="button" className="reader-catalog-more" onClick={() => setActivePanel("settings")}><MoreVertical size={19} /></button>
      </div>
      <nav className="reader-category-tabs" aria-label={t.catalog}>
        {CATEGORIES.map((item) => <button key={item} className={category === item ? "is-active" : ""} type="button" onClick={() => chooseCategory(item)}><MarqueeText>{categoryLabel(item)}</MarqueeText></button>)}
      </nav>
      <div className="reader-catalog-body">
        <div className="reader-catalog-stories">
          {catalogLoading && <div className="reader-state-message">{t.loading}</div>}
          {!catalogLoading && !catalogError && visibleStories.length === 0 && <div className="reader-state-message">{t.noStories}</div>}
          {!catalogLoading && visibleStories.map((story) => <button key={story.id} type="button" className={`reader-catalog-story ${selectedStoryId === story.id ? "is-active" : ""}`} onClick={() => setSelectedStoryId(story.id)}>
            <span className={`reader-story-category category-${story.category}`}>{categoryLabel(story.category)}</span>
            <strong><MarqueeText>{story.title}</MarqueeText></strong>
            <small><MarqueeText>{story.volume ? `${story.volume}${story.chapter ? ` · ${story.chapter}` : ""}` : story.subtitle}</MarqueeText></small>
          </button>)}
        </div>
        <div className="reader-catalog-episodes">
          <div className="reader-catalog-section-title">{ui.episodeList}</div>
          {!selectedStory && <div className="reader-state-message">{ui.chooseEpisode}</div>}
          {selectedStory?.episodes.map((episode) => <button key={episode.id} type="button" className={`reader-catalog-episode ${selectedEpisode?.id === episode.id ? "is-active" : ""}`} onClick={() => { setSelectedEpisodeId(episode.id); setActivePanel(""); }}>
            <span>{episode.number}.</span><strong>{episode.title}</strong>{selectedEpisode?.id === episode.id && <Check size={17} />}
          </button>)}
        </div>
      </div>
    </section>}

    {activePanel === "settings" && <section className="reader-bottom-sheet reader-settings-sheet" role="dialog" aria-modal="true" aria-label={ui.settings}>
      <div className="reader-sheet-handle" />
      <div className="reader-settings-content">
        <div className="reader-setting-row reader-brightness-row"><span className="reader-setting-label">{ui.brightness}</span><input type="range" min="55" max="130" step="1" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} /><button type="button" onClick={() => setTheme("sepia")}><span>{ui.eye}</span><Moon size={18} /></button></div>
        <div className="reader-setting-row reader-font-row"><span className="reader-setting-label">{ui.font}</span><div className="reader-font-adjust"><button type="button" onClick={() => updateFontSize(fontSize - 1)} aria-label="Decrease font size">A<sup>−</sup></button><strong>{fontSize}</strong><button type="button" onClick={() => updateFontSize(fontSize + 1)} aria-label="Increase font size">A<sup>+</sup></button></div><button className="reader-font-family" type="button" onClick={() => setFontFamily((value) => value === "system" ? "serif" : "system")}>{fontFamily === "system" ? ui.fontSans : ui.fontSerif} <ChevronRight size={16} /></button></div>
        <div className="reader-setting-row reader-palette-row"><span className="reader-setting-label">{ui.color}</span><div className="reader-palette">{THEME_SWATCHES.map((swatch) => <button key={swatch.id} type="button" className={`reader-palette-swatch ${theme === swatch.id ? "is-active" : ""}`} style={{ "--swatch-color": swatch.color }} onClick={() => setTheme(swatch.id)} aria-label={ui[swatch.key] || t[swatch.key] || swatch.key} aria-pressed={theme === swatch.id} />)}</div></div>
        <div className="reader-setting-row reader-wallpaper-row"><span className="reader-setting-label">{ui.background}</span><div className="reader-wallpapers">{BACKGROUND_SWATCHES.map((item) => <button key={item} type="button" className={`reader-wallpaper wallpaper-${item} ${backgroundStyle === item ? "is-active" : ""}`} onClick={() => setBackgroundStyle(item)} aria-label={ui[item] || item}><span>{item === "custom" ? "+" : ""}</span><small>{ui[item] || item}</small></button>)}</div></div>
        <div className="reader-setting-row reader-mode-row"><span className="reader-setting-label">{ui.readingMode}</span><div className="reader-mode-segment">{["simulate", "cover", "slide", "vertical", "none"].map((effect) => <button key={effect} type="button" className={pageEffect === effect ? "is-active" : ""} onClick={() => choosePageEffect(effect)} aria-pressed={pageEffect === effect}>{ui[effect]}</button>)}</div></div>
        <div className="reader-setting-row reader-spacing-row"><span className="reader-setting-label">{ui.spacing}</span><input type="range" min="1.45" max="2.6" step="0.05" value={lineSpacing} onChange={(event) => setLineSpacing(Number(event.target.value))} /><strong>{lineSpacing.toFixed(2)}</strong></div>
        <div className="reader-setting-row reader-extra-row"><span className="reader-setting-label">{ui.voice}</span><select value={voiceLanguage} onChange={(event) => setVoiceLanguage(event.target.value)} aria-label={t.voice}><option value="cn">{t.voiceCn}</option><option value="jp">{t.voiceJp}</option><option value="kr">{t.voiceKr}</option></select><select value={language} onChange={(event) => onLanguageChange?.(event.target.value)} aria-label={t.language}><option value="cn">简体中文</option><option value="en">English</option><option value="kr">한국어</option><option value="jp">日本語</option><option value="tw">繁體中文</option><option value="th">ไทย</option></select></div>
      </div>
      <button className="reader-settings-autoplay" type="button" onClick={() => { setActivePanel(""); toggleAutoPlay(); }}>{autoPlay ? t.stopAutoPlay : t.autoPlay} {autoPlay ? <Pause size={17} /> : <PlayCircle size={17} />}</button>
    </section>}
  </div>;
}
