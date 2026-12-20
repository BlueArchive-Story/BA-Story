import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getFinalStoryVolume, getMainStoryVolumes, getFinalVolumeChapters, getFinalVolumeChapter1Episodes, getFinalVolumeChapter2Episodes, getFinalVolumeChapter3Episodes, getFinalVolumeChapter4Episodes, getMain1Chapter1Episodes, getMain1Chapter2Episodes, getMain1Chapter3Episodes, getMain2Chapter1Episodes, getMain2Chapter2Episodes, getMain3Chapter1Episodes, getMain3Chapter2Episodes, getMain3Chapter3Episodes, getMain3Chapter4Episodes, getMain4Chapter1Episodes, getMain4Chapter2Episodes, getMain5Chapter1Episodes, getMain5Chapter2Episodes, getMain6Chapter1Episodes, getMain6Chapter2Episodes, getMain6Chapter3Episodes, getSpecialOperationChapter1Episodes, getSpecialOperationChapter2Episodes, getSpecialOperationChapter3Episodes, getSeries2SpecialOperationChapter1Episodes, getSeries2SpecialOperationChapter2Episodes, getSeries2SpecialOperationChapter3Episodes, getPrologueEpisodes, getSeries2PrologueEpisodes, getSeries2Main0Chapter1Episodes, getSeries2Main1Chapter1Episodes, getSeries2Main1Chapter2Episodes, getSeries2Main2Chapter1Episodes } from "../stories/MainStories.js";
import { MAIN_STORY_UI_TEXTS } from "../../../shared/texts/mainstorytexts.js";
import { getLocalizedText } from "../../../shared/texts.js";
import { MAIN_STORY_RESOURCES } from "../../../shared/utils.ts";
import { MainStoryVolumeCard } from "./MainStoryVolumeCard.jsx";
import { MainStoryChapterPanel } from "./MainStoryChapterPanel.jsx";
import { MainStoryChapterDetailPanel } from "./MainStoryChapterDetailPanel.jsx";
import { isVerticalDominantGesture } from "../utils/storyScroll.js";
import { preloadImageResource } from "../utils/preloadResource.ts";
import "../styles/main-story.css";

export function MainStoryPanel({ language, backLabel, onBack, onPartTwo, onPartOne, onClickSound, onEpisodeEnter, onFinalSceneChange, runBlackoutTransition, series = 1 }) {
    const seriesId = Number(series) === 2 ? 2 : 1;
    const defaultVolumeId = seriesId === 2 ? "series2-prologue" : "main-1";
    const volumes = useMemo(() => getMainStoryVolumes(language, seriesId).map((volume) => ({
        ...volume,
        chapterBackgroundUrl: MAIN_STORY_RESOURCES.chapterBackground()
    })), [language, seriesId]);
    const finalVolume = useMemo(() => ({
        ...getFinalStoryVolume(language),
        backgroundImageUrl: MAIN_STORY_RESOURCES.finalVolumeBackground(),
        chapterBackgroundUrl: MAIN_STORY_RESOURCES.finalChapterBackground()
    }), [language]);
    const [selectedVolumeId, setSelectedVolumeId] = useState(defaultVolumeId);
    const [selectedChapterId, setSelectedChapterId] = useState(seriesId === 2 ? "series2-prologue-chapter-1" : "main-1-chapter-3");
    const [selectedFinalChapterId, setSelectedFinalChapterId] = useState("final-chapter-1");
    const [isFinalChapterPage, setIsFinalChapterPage] = useState(false);
    const [isPrologueChapterPage, setIsPrologueChapterPage] = useState(false);
    const [isMain1ChapterPage, setIsMain1ChapterPage] = useState(false);
    const [isMain2ChapterPage, setIsMain2ChapterPage] = useState(false);
    const [isMain3ChapterPage, setIsMain3ChapterPage] = useState(false);
    const [isMain4ChapterPage, setIsMain4ChapterPage] = useState(false);
    const [isMain5ChapterPage, setIsMain5ChapterPage] = useState(false);
    const [isMain6ChapterPage, setIsMain6ChapterPage] = useState(false);
    const [isSpecialOperationChapterPage, setIsSpecialOperationChapterPage] = useState(false);
    const [isSeries2SpecialOperationChapterPage, setIsSeries2SpecialOperationChapterPage] = useState(false);
    const [isSeries2Main0ChapterPage, setIsSeries2Main0ChapterPage] = useState(false);
    const [isSeries2Main1ChapterPage, setIsSeries2Main1ChapterPage] = useState(false);
    const [isSeries2Main2ChapterPage, setIsSeries2Main2ChapterPage] = useState(false);
    const [selectedPrologueChapterId, setSelectedPrologueChapterId] = useState(seriesId === 2 ? "series2-prologue-chapter-1" : "prologue-chapter-1");
    const [selectedSpecialOperationChapterId, setSelectedSpecialOperationChapterId] = useState("special-operation-chapter-1");
    const [selectedSeries2SpecialOperationChapterId, setSelectedSeries2SpecialOperationChapterId] = useState("series2-special-operation-chapter-1");
    const [isFinalPage, setIsFinalPage] = useState(false);
    const [isFinalExiting, setIsFinalExiting] = useState(false);
    const [mainContentVisible, setMainContentVisible] = useState(true);
    const [hasReturnedFromFinal, setHasReturnedFromFinal] = useState(false);
    const [finalBackgroundVisible, setFinalBackgroundVisible] = useState(false);
    const [finalVolumeEntered, setFinalVolumeEntered] = useState(false);
    const railRef = useRef(null);
    const finalReturnTimerRef = useRef(null);
    const lastVolumeIndex = Math.max(0, volumes.length - 1);
    const lastVolumeLeft = volumes.length ? 6.5 + Math.floor(lastVolumeIndex / 2) * 45 + (lastVolumeIndex % 2) * 27 : 0;
    const selectedVolume = volumes.find((volume) => volume.id === selectedVolumeId) || volumes[1] || volumes[0];
    const chapterPanelVolume = selectedVolume;
    const finalChapterDetails = useMemo(() => getFinalVolumeChapters(language), [language]);
    const finalChapterEpisodes = useMemo(() => getFinalVolumeChapter1Episodes(language), [language]);
    const finalChapter2Episodes = useMemo(() => getFinalVolumeChapter2Episodes(language), [language]);
    const finalChapter3Episodes = useMemo(() => getFinalVolumeChapter3Episodes(language), [language]);
    const finalChapter4Episodes = useMemo(() => getFinalVolumeChapter4Episodes(language), [language]);
    const prologueEpisodes = useMemo(() => getPrologueEpisodes(language), [language]);
    const series2PrologueEpisodes = useMemo(() => getSeries2PrologueEpisodes(language), [language]);
    const series2Main0Chapter1Episodes = useMemo(() => getSeries2Main0Chapter1Episodes(language), [language]);
    const series2Main1Chapter1Episodes = useMemo(() => getSeries2Main1Chapter1Episodes(language), [language]);
    const series2Main1Chapter2Episodes = useMemo(() => getSeries2Main1Chapter2Episodes(language), [language]);
    const series2Main2Chapter1Episodes = useMemo(() => getSeries2Main2Chapter1Episodes(language), [language]);
    const main1Chapter1Episodes = useMemo(() => getMain1Chapter1Episodes(language), [language]);
    const main1Chapter2Episodes = useMemo(() => getMain1Chapter2Episodes(language), [language]);
    const main1Chapter3Episodes = useMemo(() => getMain1Chapter3Episodes(language), [language]);
    const main2Chapter1Episodes = useMemo(() => getMain2Chapter1Episodes(language), [language]);
    const main2Chapter2Episodes = useMemo(() => getMain2Chapter2Episodes(language), [language]);
    const main3Chapter1Episodes = useMemo(() => getMain3Chapter1Episodes(language), [language]);
    const main3Chapter2Episodes = useMemo(() => getMain3Chapter2Episodes(language), [language]);
    const main3Chapter3Episodes = useMemo(() => getMain3Chapter3Episodes(language), [language]);
    const main3Chapter4Episodes = useMemo(() => getMain3Chapter4Episodes(language), [language]);
    const main4Chapter1Episodes = useMemo(() => getMain4Chapter1Episodes(language), [language]);
    const main4Chapter2Episodes = useMemo(() => getMain4Chapter2Episodes(language), [language]);
    const main5Chapter1Episodes = useMemo(() => getMain5Chapter1Episodes(language), [language]);
    const main5Chapter2Episodes = useMemo(() => getMain5Chapter2Episodes(language), [language]);
    const main6Chapter1Episodes = useMemo(() => getMain6Chapter1Episodes(language), [language]);
    const main6Chapter2Episodes = useMemo(() => getMain6Chapter2Episodes(language), [language]);
    const main6Chapter3Episodes = useMemo(() => getMain6Chapter3Episodes(language), [language]);
    const specialOperationChapter1Episodes = useMemo(() => getSpecialOperationChapter1Episodes(language), [language]);
    const specialOperationChapter2Episodes = useMemo(() => getSpecialOperationChapter2Episodes(language), [language]);
    const specialOperationChapter3Episodes = useMemo(() => getSpecialOperationChapter3Episodes(language), [language]);
    const series2SpecialOperationChapter1Episodes = useMemo(() => getSeries2SpecialOperationChapter1Episodes(language), [language]);
    const series2SpecialOperationChapter2Episodes = useMemo(() => getSeries2SpecialOperationChapter2Episodes(language), [language]);
    const series2SpecialOperationChapter3Episodes = useMemo(() => getSeries2SpecialOperationChapter3Episodes(language), [language]);
    const main1Chapters = volumes.find((volume) => volume.id === "main-1")?.chapters || [];
    const main2Chapters = volumes.find((volume) => volume.id === "main-2")?.chapters || [];
    const main3Chapters = volumes.find((volume) => volume.id === "main-3")?.chapters || [];
    const main4Chapters = volumes.find((volume) => volume.id === "main-4")?.chapters || [];
    const main5Chapters = volumes.find((volume) => volume.id === "main-5")?.chapters || [];
    const main6Chapters = volumes.find((volume) => volume.id === "main-6")?.chapters || [];
    const specialOperationChapters = volumes.find((volume) => volume.id === "special-operation")?.chapters || [];
    const series2Main0Chapters = volumes.find((volume) => volume.id === "series2-0")?.chapters || [];
    const series2Main1Chapters = volumes.find((volume) => volume.id === "series2-1")?.chapters || [];
    const series2Main2Chapters = volumes.find((volume) => volume.id === "series2-2")?.chapters || [];
    const selectedSeries2Main0Chapter = series2Main0Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedSeries2Main1Chapter = series2Main1Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedSeries2Main2Chapter = series2Main2Chapters.find((chapter) => chapter.id === selectedChapterId);
    const series2SpecialOperationChapters = volumes.find((volume) => volume.id === "series2-special-operation")?.chapters || [];
    const series2SpecialOperationImageChapters = series2SpecialOperationChapters;
    const selectedMain1Chapter = main1Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedMain2Chapter = main2Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedMain3Chapter = main3Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedMain4Chapter = main4Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedMain5Chapter = main5Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedMain6Chapter = main6Chapters.find((chapter) => chapter.id === selectedChapterId);
    const selectedSpecialOperationChapter = specialOperationChapters.find((chapter) => chapter.id === selectedSpecialOperationChapterId);
    const selectedSeries2SpecialOperationChapter = series2SpecialOperationChapters.find((chapter) => chapter.id === selectedSeries2SpecialOperationChapterId);
    const selectedFinalChapter = finalChapterDetails.find((chapter) => chapter.id === selectedFinalChapterId) || finalChapterDetails[0];
    const prologueVolume = volumes.find((volume) => volume.id === (seriesId === 2 ? "series2-prologue" : "prologue"));
    const prologueChapters = prologueVolume?.chapters || [];
    const selectedPrologueChapter = prologueChapters.find((chapter) => chapter.id === selectedPrologueChapterId);
    const ui = useMemo(() => Object.fromEntries(Object.entries(MAIN_STORY_UI_TEXTS).map(([key, record]) => [key, getLocalizedText(record.Key, language)])), [language]);

    useEffect(() => () => {
        if (finalReturnTimerRef.current) window.clearTimeout(finalReturnTimerRef.current);
    }, []);

    useEffect(() => () => onFinalSceneChange?.(false), [onFinalSceneChange]);

    useEffect(() => {
        if (!isFinalPage) return undefined;
        const frameId = window.requestAnimationFrame(() => {
            setFinalBackgroundVisible(true);
            setFinalVolumeEntered(true);
        });
        return () => window.cancelAnimationFrame(frameId);
    }, [isFinalPage]);

    const handleVolumeSelect = (volume) => {
        onClickSound?.();
        setSelectedVolumeId(volume.id);
        const selectableChapters = volume.chapters;
        setSelectedChapterId(selectableChapters.at(-1)?.id || null);
    };

    const handleChapterSelect = (chapter) => {
        setSelectedChapterId(chapter.id);
    };

    const handleRailWheel = (event) => {
        const rail = railRef.current;
        if (!rail || !isVerticalDominantGesture(event.deltaX, event.deltaY)) return;
        rail.scrollLeft += event.deltaY;
    };

    const handleFinalVolumeOpen = () => {
        setSelectedFinalChapterId("final-chapter-1");
        setIsFinalChapterPage(false);
        setHasReturnedFromFinal(false);
        setMainContentVisible(false);
        setIsFinalExiting(false);
        setFinalBackgroundVisible(false);
        setFinalVolumeEntered(false);
        setIsFinalPage(true);
        onFinalSceneChange?.(true);
    };

    const handleFinalChapterOpen = (chapter) => {
        if (chapter?.id) setSelectedFinalChapterId(chapter.id);
        const openPage = () => setIsFinalChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || (seriesId === 2 ? "Prologue_Chapter_Series2_1_1.png" : "Main_Chapter_100_1.png"))));
        else openPage();
    };

    const handleFinalChapterBack = () => {
        const closePage = () => setIsFinalChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handlePrologueChapterOpen = (chapter) => {
        if (chapter?.id) setSelectedPrologueChapterId(chapter.id);
        const openPage = () => setIsPrologueChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_100_1.png")));
        else openPage();
    };

    const handlePrologueChapterBack = () => {
        const closePage = () => setIsPrologueChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleMain1ChapterOpen = (chapter) => {
        if (!["main-1-chapter-1", "main-1-chapter-2", "main-1-chapter-3"].includes(chapter?.id)) return;
        const openPage = () => setIsMain1ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_1_1.png")));
        else openPage();
    };

    const handleMain1ChapterBack = () => {
        const closePage = () => setIsMain1ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };


    const handleMain2ChapterOpen = (chapter) => {
        if (!["main-2-chapter-1", "main-2-chapter-2"].includes(chapter?.id)) return;
        const openPage = () => setIsMain2ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_2_1.png")));
        else openPage();
    };

    const handleMain2ChapterBack = () => {
        const closePage = () => setIsMain2ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };


    const handleMain3ChapterOpen = (chapter) => {
        if (!main3Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsMain3ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_3_1.png")));
        else openPage();
    };

    const handleMain3ChapterBack = () => {
        const closePage = () => setIsMain3ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };


    const handleMain4ChapterOpen = (chapter) => {
        if (!main4Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsMain4ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_4_1.png")));
        else openPage();
    };

    const handleMain4ChapterBack = () => {
        const closePage = () => setIsMain4ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };


    const handleMain5ChapterOpen = (chapter) => {
        if (!main5Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsMain5ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_5_1.png")));
        else openPage();
    };

    const handleMain5ChapterBack = () => {
        const closePage = () => setIsMain5ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };


    const handleMain6ChapterOpen = (chapter) => {
        if (!main6Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsMain6ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_6_1.png")));
        else openPage();
    };

    const handleMain6ChapterBack = () => {
        const closePage = () => setIsMain6ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleSpecialOperationChapterOpen = (chapter) => {
        if (!specialOperationChapters.some((item) => item.id === chapter?.id)) return;
        setSelectedSpecialOperationChapterId(chapter.id);
        const openPage = () => setIsSpecialOperationChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "SpecialOperation_Chapter_1_1.png")));
        else openPage();
    };

    const handleSpecialOperationChapterBack = () => {
        const closePage = () => setIsSpecialOperationChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleSeries2Main0ChapterOpen = (chapter) => {
        if (!series2Main0Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsSeries2Main0ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_Series2_1_1.png")));
        else openPage();
    };

    const handleSeries2Main1ChapterOpen = (chapter) => {
        if (!series2Main1Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsSeries2Main1ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_Series2_2_1.png")));
        else openPage();
    };

    const handleSeries2Main0ChapterBack = () => {
        const closePage = () => setIsSeries2Main0ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleSeries2Main1ChapterBack = () => {
        const closePage = () => setIsSeries2Main1ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleSeries2Main2ChapterOpen = (chapter) => {
        if (!series2Main2Chapters.some((item) => item.id === chapter?.id)) return;
        const openPage = () => setIsSeries2Main2ChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(MAIN_STORY_RESOURCES.chapterImage(chapter?.imageFile || "Main_Chapter_Series2_3_1.png")));
        else openPage();
    };

    const handleSeries2Main2ChapterBack = () => {
        const closePage = () => setIsSeries2Main2ChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleSeries2SpecialOperationChapterOpen = (chapter) => {
        if (!series2SpecialOperationChapters.some((item) => item.id === chapter?.id)) return;
        setSelectedSeries2SpecialOperationChapterId(chapter.id);
        const openPage = () => setIsSeries2SpecialOperationChapterPage(true);
        if (runBlackoutTransition) runBlackoutTransition(openPage, () => preloadImageResource(chapter?.imageFile ? MAIN_STORY_RESOURCES.chapterImage(chapter.imageFile) : MAIN_STORY_RESOURCES.chapterBackground()));
        else openPage();
    };

    const handleSeries2SpecialOperationChapterBack = () => {
        const closePage = () => setIsSeries2SpecialOperationChapterPage(false);
        if (runBlackoutTransition) runBlackoutTransition(closePage);
        else closePage();
    };

    const handleFinalBack = () => {
        onClickSound?.();
        setIsFinalChapterPage(false);
        setIsFinalExiting(true);
        setHasReturnedFromFinal(true);
        setMainContentVisible(false);
        setFinalBackgroundVisible(false);
        setFinalVolumeEntered(false);
        onFinalSceneChange?.(false);
        if (finalReturnTimerRef.current) window.clearTimeout(finalReturnTimerRef.current);
        window.requestAnimationFrame(() => setMainContentVisible(true));
        finalReturnTimerRef.current = window.setTimeout(() => {
            setIsFinalPage(false);
            setIsFinalExiting(false);
            setMainContentVisible(true);
            setSelectedVolumeId("main-1");
            setSelectedChapterId("main-1-chapter-3");
            finalReturnTimerRef.current = null;
        }, 740);
    };

    return (
        <section
            className={`main-story-scene ${isFinalPage ? "is-final-story" : ""} ${isFinalExiting ? "is-final-exiting" : ""}`}
            style={{ backgroundImage: `url("${MAIN_STORY_RESOURCES.sceneBackground()}")` }}
        >
            <button className="main-story-back-button story-list-back-button" type="button" onClick={isFinalChapterPage ? handleFinalChapterBack : isPrologueChapterPage ? handlePrologueChapterBack : isMain1ChapterPage ? handleMain1ChapterBack : isMain2ChapterPage ? handleMain2ChapterBack : isMain3ChapterPage ? handleMain3ChapterBack : isMain4ChapterPage ? handleMain4ChapterBack : isMain5ChapterPage ? handleMain5ChapterBack : isMain6ChapterPage ? handleMain6ChapterBack : isSpecialOperationChapterPage ? handleSpecialOperationChapterBack : isSeries2Main0ChapterPage ? handleSeries2Main0ChapterBack : isSeries2Main1ChapterPage ? handleSeries2Main1ChapterBack : isSeries2Main2ChapterPage ? handleSeries2Main2ChapterBack : isSeries2SpecialOperationChapterPage ? handleSeries2SpecialOperationChapterBack : onBack} aria-label={backLabel}>
                <ArrowLeft size={36} strokeWidth={2.4} />
            </button>
            {(!isFinalPage || isFinalExiting) && !isPrologueChapterPage && !isMain1ChapterPage && !isMain2ChapterPage && !isMain3ChapterPage && !isMain4ChapterPage && !isMain5ChapterPage && !isMain6ChapterPage && !isSpecialOperationChapterPage && !isSeries2Main0ChapterPage && !isSeries2Main1ChapterPage && !isSeries2Main2ChapterPage && !isSeries2SpecialOperationChapterPage && <div className={`main-story-normal-content ${hasReturnedFromFinal ? "is-returning" : ""} ${mainContentVisible ? "is-visible" : ""}`}>
                <div className="main-story-grid-overlay" aria-hidden="true" />
                <div className="main-story-light-overlay" aria-hidden="true" />
                <div className="main-story-rail" ref={railRef} onWheel={handleRailWheel}>
                    <div className="main-story-track" style={{ "--main-story-last-volume-left": `${lastVolumeLeft}cqw` }}>
                        {volumes.map((volume, index) => (
                            <MainStoryVolumeCard
                                key={volume.id}
                                volume={volume}
                                index={index}
                                selected={selectedVolumeId === volume.id}
                                onSelect={handleVolumeSelect}
                            />
                        ))}
                    </div>
                </div>
                {seriesId === 1 ? <button className="main-story-part-two-button" type="button" onClick={onPartTwo}>
                    <img src={MAIN_STORY_RESOURCES.partSwitchIcon()} alt="" draggable="false" />
                    <span>{ui.secondPartSwitch}</span>
                </button> : <button className="main-story-part-two-button is-return" type="button" onClick={onPartOne}>
                    <img src={MAIN_STORY_RESOURCES.partSwitchIcon()} alt="" draggable="false" />
                    <span>{ui.firstPartSwitch}</span>
                </button>}
                <MainStoryChapterPanel
                    volume={chapterPanelVolume}
                    language={language}
                    selectedChapterId={selectedChapterId}
                    onChapterSelect={handleChapterSelect}
                    onChapterOpen={["prologue", "series2-prologue"].includes(selectedVolume.id) ? handlePrologueChapterOpen : selectedVolume.id === "main-1" ? handleMain1ChapterOpen : selectedVolume.id === "main-2" ? handleMain2ChapterOpen : selectedVolume.id === "main-3" ? handleMain3ChapterOpen : selectedVolume.id === "main-4" ? handleMain4ChapterOpen : selectedVolume.id === "main-5" ? handleMain5ChapterOpen : selectedVolume.id === "main-6" ? handleMain6ChapterOpen : selectedVolume.id === "special-operation" ? handleSpecialOperationChapterOpen : selectedVolume.id === "series2-0" ? handleSeries2Main0ChapterOpen : selectedVolume.id === "series2-1" ? handleSeries2Main1ChapterOpen : selectedVolume.id === "series2-2" ? handleSeries2Main2ChapterOpen : selectedVolume.id === "series2-special-operation" ? handleSeries2SpecialOperationChapterOpen : undefined}
                    onClickSound={onClickSound}
                    onFinalChapterClick={seriesId === 1 ? handleFinalVolumeOpen : undefined}
                    showFinalChapter={seriesId === 1}
                />
                {seriesId === 1 && <div className="main-story-progress" aria-hidden="true">
                    <span>{ui.episodeClear}</span>
                </div>}
            </div>}
            {isFinalPage && <>
                <div className={`main-story-final-background ${finalBackgroundVisible ? "is-visible" : ""}`} style={{ backgroundImage: `url("${MAIN_STORY_RESOURCES.finalSceneBackground()}")` }} aria-hidden="true" />
                {!isFinalChapterPage && <>
                    <button className={`main-story-part-two-button is-return main-story-final-return-button ${finalVolumeEntered ? "is-visible" : ""}`} type="button" onClick={handleFinalBack} aria-label={ui.otherStories}>
                        <img src={MAIN_STORY_RESOURCES.partSwitchIcon()} alt="" draggable="false" />
                        <span>{ui.otherStories}</span>
                    </button>
                    <div className={`main-story-final-volume ${finalVolumeEntered ? "is-visible" : ""} ${isFinalExiting ? "is-exiting" : ""}`}>
                        <MainStoryVolumeCard volume={finalVolume} index={0} selected={false} staticCard centered descriptionBelow />
                    </div>
                    <div className={`main-story-final-chapters ${finalVolumeEntered ? "is-visible" : ""}`}>
                        <MainStoryChapterPanel
                            volume={finalVolume}
                            language={language}
                            selectedChapterId={selectedFinalChapterId}
                            onChapterSelect={(chapter) => setSelectedFinalChapterId(chapter.id)}
                            onChapterOpen={handleFinalChapterOpen}
                            onClickSound={onClickSound}
                            onFinalChapterClick={undefined}
                            showFinalChapter={false}
                            showChapterDescription={false}
                        />
                    </div>
                </>}
                {isFinalChapterPage && selectedFinalChapter && <MainStoryChapterDetailPanel
                    chapter={selectedFinalChapter}
                    chapters={finalChapterDetails}
                    episodes={selectedFinalChapter.id === "final-chapter-1" ? finalChapterEpisodes : selectedFinalChapter.id === "final-chapter-2" ? finalChapter2Episodes : selectedFinalChapter.id === "final-chapter-3" ? finalChapter3Episodes : selectedFinalChapter.id === "final-chapter-4" ? finalChapter4Episodes : []}
                    language={language}
                    onChapterChange={(chapter) => setSelectedFinalChapterId(chapter.id)}
                    onEpisodeEnter={onEpisodeEnter}
                    onClickSound={onClickSound}
                />}
            </>}
            {isPrologueChapterPage && selectedPrologueChapter && <MainStoryChapterDetailPanel
                chapter={selectedPrologueChapter}
                chapters={prologueChapters}
                episodes={seriesId === 2 ? series2PrologueEpisodes : prologueEpisodes}
                language={language}
                onChapterChange={(chapter) => setSelectedPrologueChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
                showChapterNumber={false}
            />}
            {isMain1ChapterPage && selectedMain1Chapter && <MainStoryChapterDetailPanel
                chapter={selectedMain1Chapter}
                chapters={main1Chapters}
                episodes={selectedMain1Chapter.id === "main-1-chapter-1" ? main1Chapter1Episodes : selectedMain1Chapter.id === "main-1-chapter-2" ? main1Chapter2Episodes : selectedMain1Chapter.id === "main-1-chapter-3" ? main1Chapter3Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isMain2ChapterPage && selectedMain2Chapter && <MainStoryChapterDetailPanel
                chapter={selectedMain2Chapter}
                chapters={main2Chapters}
                episodes={selectedMain2Chapter.id === "main-2-chapter-1" ? main2Chapter1Episodes : selectedMain2Chapter.id === "main-2-chapter-2" ? main2Chapter2Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isMain3ChapterPage && selectedMain3Chapter && <MainStoryChapterDetailPanel
                chapter={selectedMain3Chapter}
                chapters={main3Chapters}
                episodes={selectedMain3Chapter.id === "main-3-chapter-1" ? main3Chapter1Episodes : selectedMain3Chapter.id === "main-3-chapter-2" ? main3Chapter2Episodes : selectedMain3Chapter.id === "main-3-chapter-3" ? main3Chapter3Episodes : selectedMain3Chapter.id === "main-3-chapter-4" ? main3Chapter4Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isMain4ChapterPage && selectedMain4Chapter && <MainStoryChapterDetailPanel
                chapter={selectedMain4Chapter}
                chapters={main4Chapters}
                episodes={selectedMain4Chapter.id === "main-4-chapter-1" ? main4Chapter1Episodes : selectedMain4Chapter.id === "main-4-chapter-2" ? main4Chapter2Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isMain5ChapterPage && selectedMain5Chapter && <MainStoryChapterDetailPanel
                chapter={selectedMain5Chapter}
                chapters={main5Chapters}
                episodes={selectedMain5Chapter.id === "main-5-chapter-1" ? main5Chapter1Episodes : selectedMain5Chapter.id === "main-5-chapter-2" ? main5Chapter2Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isMain6ChapterPage && selectedMain6Chapter && <MainStoryChapterDetailPanel
                chapter={selectedMain6Chapter}
                chapters={main6Chapters}
                episodes={selectedMain6Chapter.id === "main-6-chapter-1" ? main6Chapter1Episodes : selectedMain6Chapter.id === "main-6-chapter-2" ? main6Chapter2Episodes : selectedMain6Chapter.id === "main-6-chapter-3" ? main6Chapter3Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isSpecialOperationChapterPage && selectedSpecialOperationChapter && <MainStoryChapterDetailPanel
                chapter={selectedSpecialOperationChapter}
                chapters={specialOperationChapters}
                episodes={selectedSpecialOperationChapter.id === "special-operation-chapter-1" ? specialOperationChapter1Episodes : selectedSpecialOperationChapter.id === "special-operation-chapter-2" ? specialOperationChapter2Episodes : selectedSpecialOperationChapter.id === "special-operation-chapter-3" ? specialOperationChapter3Episodes : []}
                language={language}
                onChapterChange={(chapter) => { setSelectedSpecialOperationChapterId(chapter.id); setSelectedChapterId(chapter.id); }}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isSeries2Main0ChapterPage && selectedSeries2Main0Chapter && <MainStoryChapterDetailPanel
                chapter={selectedSeries2Main0Chapter}
                chapters={series2Main0Chapters}
                episodes={series2Main0Chapter1Episodes}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isSeries2Main1ChapterPage && selectedSeries2Main1Chapter && <MainStoryChapterDetailPanel
                chapter={selectedSeries2Main1Chapter}
                chapters={series2Main1Chapters}
                episodes={selectedSeries2Main1Chapter.id === "series2-1-chapter-1" ? series2Main1Chapter1Episodes : selectedSeries2Main1Chapter.id === "series2-1-chapter-2" ? series2Main1Chapter2Episodes : []}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isSeries2Main2ChapterPage && selectedSeries2Main2Chapter && <MainStoryChapterDetailPanel
                chapter={selectedSeries2Main2Chapter}
                chapters={series2Main2Chapters}
                episodes={series2Main2Chapter1Episodes}
                language={language}
                onChapterChange={(chapter) => setSelectedChapterId(chapter.id)}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
            {isSeries2SpecialOperationChapterPage && selectedSeries2SpecialOperationChapter && <MainStoryChapterDetailPanel
                chapter={selectedSeries2SpecialOperationChapter}
                chapters={series2SpecialOperationImageChapters}
                episodes={selectedSeries2SpecialOperationChapter.id === "series2-special-operation-chapter-1" ? series2SpecialOperationChapter1Episodes : selectedSeries2SpecialOperationChapter.id === "series2-special-operation-chapter-2" ? series2SpecialOperationChapter2Episodes : selectedSeries2SpecialOperationChapter.id === "series2-special-operation-chapter-3" ? series2SpecialOperationChapter3Episodes : []}
                language={language}
                onChapterChange={(chapter) => { setSelectedSeries2SpecialOperationChapterId(chapter.id); setSelectedChapterId(chapter.id); }}
                onEpisodeEnter={onEpisodeEnter}
                onClickSound={onClickSound}
            />}
        </section>
    );
}
