import React from "react";
import { getCostumeCollectionTextureUrl, getCostumeDisplayName } from "../stories/AffinityStories.ts";
import { AFFINITY_STUDENT_STORY_EPISODES } from "../../../shared/texts/affinitytexts.js";
import { getLocalizedText, SCHOOL_CLUB_TEXTS } from "../../../shared/texts.js";
import { StudentSpinePreview } from "./StudentSpinePreview";
import { StoryEpisodeList } from "./StoryEpisodeList.jsx";
import "../styles/affinity-student-story.css";

export function AffinityStudentStoryPanel({ student, language = "cn", t, onEpisodeSelect, onClickSound }) {
    if (!student) return null;
    const displayName = getCostumeDisplayName(student, language);
    const spineResourceName = student.ScenarioCharacter || student.SpineResourceName || "";
    const portraitUrl = getCostumeCollectionTextureUrl(student.CollectionTexturePath);
    const schoolKey = SCHOOL_CLUB_TEXTS.School[student.School]?.Key ?? SCHOOL_CLUB_TEXTS.None.Key;
    const clubKey = student.Club ? SCHOOL_CLUB_TEXTS.Club[student.Club]?.Key : undefined;
    const schoolName = getLocalizedText(schoolKey, language);
    const clubName = clubKey ? getLocalizedText(clubKey, language) : "";
    const affiliationName = [schoolName, clubName].filter(Boolean).join(" · ");
    const episodes = (AFFINITY_STUDENT_STORY_EPISODES[String(student.CostumeGroupId)] || []).map(episode => ({
        id: episode.id,
        number: episode.number,
        GroupId: episode.GroupId,
        title: getLocalizedText(episode.key, language)
    })).sort((left, right) => Number(right.number ?? right.id) - Number(left.number ?? left.id));
    const story = { id: String(student.CostumeGroupId), title: displayName };
    return <section className="affinity-student-story-layout" aria-label={displayName}>
        <section className="affinity-student-visual" aria-label={displayName}>
            <StudentSpinePreview resourceName={spineResourceName} label={displayName} t={t} />
            <div className="affinity-student-info">
                {portraitUrl && <img className="affinity-student-avatar" src={portraitUrl} alt={displayName} draggable="false" />}
                <div className="affinity-student-info-copy">
                    <div className="affinity-student-school"><span className="affinity-student-school-text">{affiliationName}</span></div>
                    <div className="affinity-student-name">{displayName}</div>
                </div>
            </div>
        </section>
        <section className="affinity-student-episodes story-detail-episodes story-detail-episodes-event" aria-label={t.affinityStudentEpisodesTitle}>
            <h2 className="story-detail-episodes-heading affinity-student-episodes-heading">{t.affinityStudentEpisodesTitle}</h2>
            <StoryEpisodeList episodes={episodes} enterLabel={t.enterEpisode} emptyLabel={t.noEpisodes || t.affinityNoCharacters} eventEpisodeEntry onEpisodeSelect={(episode) => onEpisodeSelect?.(story, episode)} onClickSound={onClickSound} />
        </section>
    </section>;
}
