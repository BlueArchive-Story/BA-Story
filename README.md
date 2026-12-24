# 蔚蓝档案剧情站（BA-Story）

面向浏览器的《蔚蓝档案》（Blue Archive）剧情与相关内容还原站点，目标是**免下载、开箱即玩**，在网页端尽可能 1:1 还原原版演出、交互与阅读体验。项目基于并修改自开源项目 [ba-archive/blue-archive](https://github.com/ba-archive/blue-archive)，并结合当前仓库结构与构建流程进行了二次开发。

完整使用说明、构建流程与相关文档请前往：[www.bluearchive.help/docs](https://www.bluearchive.help/docs)。便携式剧情阅读器可独立访问：[www.bluearchive.help/read](https://www.bluearchive.help/read)。

> **免责声明**：本项目为独立维护的非官方同人／技术交流项目，与 NEXON Games、Yostar 及《蔚蓝档案》官方不存在任何隶属、授权、赞助或合作关系。所有游戏名称、角色、剧情、立绘、音频、视频、动画及衍生素材均归其各自权利人所有。

## 致谢

本项目在开发过程中参考、复刻或集成了以下开源项目与组件：

### 原项目

| 项目 | 地址 | 说明 |
|---|---|---|
| 碧蓝档案剧情站 | https://github.com/ba-archive/blue-archive | 本项目的复刻与修改基础，请遵守原仓库声明与许可 |

### 核心框架

| 项目 | 地址 | 用途 | 许可证（按版本核验） |
|---|---|---|---|
| React | https://react.dev/ · https://github.com/facebook/react | `lobby/` 大厅组件与 JSX | MIT |
| Vue | https://vuejs.org/ · https://github.com/vuejs/core | 播放器 SFC 与界面 | MIT |
| PixiJS | https://pixijs.com/ · https://github.com/pixijs/pixijs | `player-lib/` 渲染、精灵、滤镜与特效 | MIT |
| Vite | https://vite.dev/ · https://github.com/vitejs/vite | 开发服务与构建工具 | MIT |
| TypeScript | https://www.typescriptlang.org/ · https://github.com/microsoft/TypeScript | 类型定义与源码 | Apache-2.0 |

### UI 与样式

| 项目 | 地址 | 用途 | 许可证（按版本核验） |
|---|---|---|---|
| Element Plus | https://element-plus.org/ · https://github.com/element-plus/element-plus | Vue 播放器界面组件 | MIT |
| Lucide | https://lucide.dev/ · https://github.com/lucide-icons/lucide | `lucide-react` 图标 | ISC |
| Sass | https://sass-lang.com/ · https://github.com/sass/sass | SCSS 样式 | MIT |

### 第三方库与工具

| 项目 | 地址 | 用途 | 许可证 / 备注 |
|---|---|---|---|
| GSAP | https://gsap.com/ · https://github.com/greensock/GSAP | 角色与 UI 动画编排 | GSAP |
| Spine Runtimes | https://esotericsoftware.com/ · https://github.com/EsotericSoftware/spine-runtimes | `@esotericsoftware/spine-pixi-v7` | Spine Runtime License |
| Howler.js | https://howlerjs.com/ · https://github.com/goldfire/howler.js | 音频播放 | MIT |
| Pinia | https://pinia.vuejs.org/ · https://github.com/vuejs/pinia | 播放器状态管理 | MIT |
| VueUse | https://vueuse.org/ · https://github.com/vueuse/vueuse | Composables 与工具 | MIT |
| Axios | https://axios-http.com/ · https://github.com/axios/axios | HTTP 请求 | MIT |
| mitt | https://github.com/developit/mitt | 事件总线 | MIT |
| lodash-es | https://lodash.com/ · https://github.com/lodash/lodash | 通用工具函数 | MIT |
| radash | https://radash-docs.vercel.app/ · https://github.com/radash-docs/radash | 通用辅助工具 | MIT |
| uuid | https://github.com/uuidjs/uuid | UUID 生成 | MIT |
| xxhashjs | https://github.com/piercional/xxhashjs | 哈希工具 | MIT |
| `@ungap/structured-clone` | https://github.com/ungap/structured-clone | 结构化克隆辅助 | ISC |
| ba-click-fx | https://github.com/CialloKing/ba-click-fx | 大厅点击交互特效 | MIT |
| vue-responsive-video-background-player | https://www.npmjs.com/package/vue-responsive-video-background-player | 响应式视频背景播放器集成 | 未知 |

## 开源协议与权利声明

- **代码协议**：本仓库原创代码部分采用 [MIT License](./LICENSE)。
- **素材与上游条款**：MIT 协议**不**涵盖《蔚蓝档案》游戏资源（立绘、剧情文本、语音、BGM、视频、Spine/Live2D 资产等），亦不代表官方授权。上游仓库与第三方依赖请各自遵守其原始许可证。
- **合规与反馈**：本项目仅限个人学习、技术研究与非官方社群交流，请勿用于商业侵权或违反相关法律法规的用途。如权利人或原作者对仓库内容有异议，请通过 Issue 联系处理。

## 项目结构

```text
.
├── ba-story-public/
│   ├── integrations/
│   │   └── yostar/
│   │       └── disabled-client.ts
│   ├── modules/
│   │   ├── docs-page/
│   │   │   ├── components/
│   │   │   │   └── MarkdownContent.jsx
│   │   │   ├── App.jsx
│   │   │   ├── main.jsx
│   │   │   └── styles.css
│   │   ├── story-page/
│   │   │   ├── components/
│   │   │   │   ├── AffinityStoryPanel.jsx
│   │   │   │   ├── AffinityStudentStoryPanel.jsx
│   │   │   │   ├── ArchivePanel.jsx
│   │   │   │   ├── EventStoryCategoryCard.jsx
│   │   │   │   ├── Header.jsx
│   │   │   │   ├── LoadingNowAnimation.jsx
│   │   │   │   ├── MainStoryChapterDetailPanel.jsx
│   │   │   │   ├── MainStoryChapterPanel.jsx
│   │   │   │   ├── MainStoryPanel.jsx
│   │   │   │   ├── MainStoryVolumeCard.jsx
│   │   │   │   ├── OrientationOverlay.jsx
│   │   │   │   ├── PlayerSettingsHost.jsx
│   │   │   │   ├── PlayerSettingsModal.vue
│   │   │   │   ├── StoryCard.jsx
│   │   │   │   ├── StoryCategoryCard.jsx
│   │   │   │   ├── StoryDetailPanel.jsx
│   │   │   │   ├── StoryEpisodeList.jsx
│   │   │   │   ├── StoryEpisodesPanel.jsx
│   │   │   │   ├── StoryInfoModal.jsx
│   │   │   │   ├── StoryListPanel.jsx
│   │   │   │   ├── StoryPlayerHost.jsx
│   │   │   │   └── StudentSpinePreview.jsx
│   │   │   ├── hooks/
│   │   │   │   ├── useClickEffect.js
│   │   │   │   ├── useOrientation.js
│   │   │   │   └── useStoryCardTouch.js
│   │   │   ├── stores/
│   │   │   │   └── resourceData.js
│   │   │   ├── stories/
│   │   │   │   ├── AffinityStories.ts
│   │   │   │   ├── ClubStories.js
│   │   │   │   ├── EventStories.js
│   │   │   │   ├── MainStories.js
│   │   │   │   ├── MiniStories.js
│   │   │   │   └── WorkStories.js
│   │   │   ├── styles/
│   │   │   │   ├── affinity-stories.css
│   │   │   │   ├── affinity-student-story.css
│   │   │   │   ├── main-story.css
│   │   │   │   ├── story-detail.css
│   │   │   │   ├── story-info-modal.css
│   │   │   │   └── story-list.css
│   │   │   ├── utils/
│   │   │   │   ├── preloadResource.ts
│   │   │   │   └── storyScroll.js
│   │   │   ├── App.jsx
│   │   │   ├── main.jsx
│   │   │   └── styles.css
│   │   └── story-player/
│   │       ├── api/
│   │       │   └── index.ts
│   │       ├── layers/
│   │       │   ├── bgLayer/
│   │       │   │   └── index.ts
│   │       │   ├── characterLayer/
│   │       │   │   ├── options/
│   │       │   │   │   ├── actionOptions.ts
│   │       │   │   │   ├── emotionOptions.ts
│   │       │   │   │   └── fxOptions.ts
│   │       │   │   ├── actionPlayer.ts
│   │       │   │   ├── animationControl.ts
│   │       │   │   ├── emotionPlayer.ts
│   │       │   │   ├── fxPlayer.ts
│   │       │   │   └── index.ts
│   │       │   ├── effectLayer/
│   │       │   │   ├── effectFunctions/
│   │       │   │   │   ├── BG_Cherryblossom_Fly_Sound.ts
│   │       │   │   │   ├── BG_Dust_L.ts
│   │       │   │   │   ├── BG_Filter_Gray_BG.ts
│   │       │   │   │   ├── BG_Fireworks_L_BGOff_02.ts
│   │       │   │   │   ├── BG_Flash_Sound.ts
│   │       │   │   │   ├── BG_FocusLine.ts
│   │       │   │   │   ├── BG_Love_L_BGOff.ts
│   │       │   │   │   ├── BG_Love_L.ts
│   │       │   │   │   ├── BG_Rain_L.ts
│   │       │   │   │   ├── BG_SandStorm_L.ts
│   │       │   │   │   ├── BG_Shining_L_BGOff.ts
│   │       │   │   │   ├── BG_Shining_L.ts
│   │       │   │   │   ├── BG_TvNoise_Sound.ts
│   │       │   │   │   └── BG_UnderFire.ts
│   │       │   │   ├── emitterConfigs/
│   │       │   │   │   ├── dust_fire.json
│   │       │   │   │   ├── fire.json
│   │       │   │   │   ├── fireline.json
│   │       │   │   │   ├── focusline.json
│   │       │   │   │   ├── love_heart.json
│   │       │   │   │   ├── love_ring.json
│   │       │   │   │   ├── rain.json
│   │       │   │   │   ├── shining_flare.json
│   │       │   │   │   ├── shining_ring.json
│   │       │   │   │   └── smoke.json
│   │       │   │   ├── bgEffectHandlers.ts
│   │       │   │   ├── emitterUtils.ts
│   │       │   │   ├── index.ts
│   │       │   │   └── resourcesUtils.ts
│   │       │   ├── l2dLayer/
│   │       │   │   ├── L2D.ts
│   │       │   │   └── l2dConfig.ts
│   │       │   ├── soundLayer/
│   │       │   │   └── index.ts
│   │       │   ├── textLayer/
│   │       │   │   ├── components/
│   │       │   │   │   ├── StUnit.vue
│   │       │   │   │   └── TypingUnit.vue
│   │       │   │   ├── types/
│   │       │   │   │   └── index.d.ts
│   │       │   │   ├── utils/
│   │       │   │   │   ├── clickOutside.ts
│   │       │   │   │   ├── index.ts
│   │       │   │   │   ├── scenarioTitleFrame.ts
│   │       │   │   │   └── typingEmitter.ts
│   │       │   │   └── BaDialog.vue
│   │       │   ├── translationLayer/
│   │       │   │   ├── index.ts
│   │       │   │   └── utils.ts
│   │       │   └── uiLayer/
│   │       │       ├── components/
│   │       │       │   ├── BaChatLog/
│   │       │       │   │   ├── BaChatLog.vue
│   │       │       │   │   └── BaChatMessage.vue
│   │       │       │   ├── BaPlayerSetting/
│   │       │       │   │   ├── BaLoginAccount.vue
│   │       │       │   │   ├── BaPlayerSetting.ts
│   │       │       │   │   ├── BaPlayerSetting.vue
│   │       │       │   │   ├── BaPlayerSettingAbout.vue
│   │       │       │   │   ├── BaPlayerSettingDialog.vue
│   │       │       │   │   ├── BaPlayerSettingGame.vue
│   │       │       │   │   ├── BaPlayerSettingPlaying.vue
│   │       │       │   │   ├── BaPlayerSettingVolume.vue
│   │       │       │   │   ├── BaSliderBar.vue
│   │       │       │   │   └── settings.ts
│   │       │       │   ├── BaTab/
│   │       │       │   │   ├── BaTabPanel.vue
│   │       │       │   │   ├── BaTabs.vue
│   │       │       │   │   └── utils.ts
│   │       │       │   ├── BaButton.vue
│   │       │       │   ├── BaDialog.vue
│   │       │       │   └── BaSelector.vue
│   │       │       ├── BaUI.vue
│   │       │       ├── README.md
│   │       │       ├── userInteract.ts
│   │       │       └── utils.ts
│   │       ├── middlewares/
│   │       │   └── howlerPixiLoader.ts
│   │       ├── player-scss/
│   │       │   └── index.scss
│   │       ├── stores/
│   │       │   ├── index.ts
│   │       │   └── state.ts
│   │       ├── types/
│   │       │   ├── bgLayer.ts
│   │       │   ├── characterLayer.ts
│   │       │   ├── common.ts
│   │       │   ├── effectLayer.ts
│   │       │   ├── events.ts
│   │       │   ├── excels.ts
│   │       │   ├── l2d.ts
│   │       │   ├── resources.ts
│   │       │   ├── state.ts
│   │       │   └── store.ts
│   │       ├── BaStoryPlayer.vue
│   │       ├── eventBus.ts
│   │       ├── index.ts
│   │       └── public.ts
│   ├── public/
│   │   ├── assets/
│   │   │   ├── Card_Bg.png
│   │   │   ├── Card_Item_Bg_N.png
│   │   │   ├── Card_Item_Bg_R.png
│   │   │   ├── Card_Item_Bg_SR.png
│   │   │   ├── Card_Item_Bg_SSR.png
│   │   │   ├── close.svg
│   │   │   ├── Common_AutoBg.png
│   │   │   ├── Common_Btn_Arrow.png
│   │   │   ├── Common_Btn_Blue.png
│   │   │   ├── Common_Btn_Gray.png
│   │   │   ├── Common_Btn_Normal_Y_S_Pt.webp
│   │   │   ├── Common_Icon_Diamond.png
│   │   │   ├── Common_Icon_Gold.png
│   │   │   ├── Common_Icon_Option.png
│   │   │   ├── Common_Icon_Stamina.png
│   │   │   ├── Common_Icon_ZoomChar.png
│   │   │   ├── Common_Log_Icon.png
│   │   │   ├── Common_Raid_Jump_Icon.png
│   │   │   ├── Common_Skip_Icon.png
│   │   │   ├── Common_Top_Home_Btn.png
│   │   │   ├── Common_Top_Menu_Bg.png
│   │   │   ├── Common_Top_Option_Btn.png
│   │   │   ├── Common_UIHide_Icon.png
│   │   │   ├── Common_UIHide_Icon2.png
│   │   │   ├── Deco_GachaItemBg.webp
│   │   │   ├── Growth_Bg.png
│   │   │   ├── Popup_Img_Deco_1.png
│   │   │   ├── Popup_Img_Deco_2.png
│   │   │   ├── Scenario_Complete.png
│   │   │   ├── Scenario_Icon_Clear.png
│   │   │   ├── Scenario_Title_Deco.png
│   │   │   ├── Scenario_Title_Frame.png
│   │   │   ├── slider_point.png
│   │   │   ├── text-next.webp
│   │   │   ├── UITex_BGPoliLight_1.svg
│   │   │   ├── volume_full.png
│   │   │   └── volume_mute.png
│   │   ├── docs/
│   │   │   ├── Base.md
│   │   │   ├── Changelog.md
│   │   │   └── DB_Build_Instructions.md
│   │   ├── font/
│   │   │   ├── FZLanTingYuanS-B-GB.otf
│   │   │   ├── NotoSansTC-Bold.otf
│   │   │   ├── ShinMGoUpr-DeBold.otf
│   │   │   └── TVPS-Vain-Capital-2.cca90a05.ttf
│   │   ├── loading/
│   │   │   ├── avatar1.c18ce793.png
│   │   │   ├── avatar2.916294c1.png
│   │   │   ├── avatar3.5e643647.png
│   │   │   ├── avatar4.be61bf91.png
│   │   │   ├── loading_bg_pc.ba246778.png
│   │   │   └── loading_bg_sp.07a2330c.png
│   │   ├── sprites/
│   │   │   ├── Loading_a.png
│   │   │   ├── Loading_Arona.png
│   │   │   ├── Loading_d.png
│   │   │   ├── Loading_dot.png
│   │   │   ├── Loading_g.png
│   │   │   ├── Loading_Halo_2.png
│   │   │   ├── Loading_Halo.png
│   │   │   ├── Loading_i.png
│   │   │   ├── Loading_l.png
│   │   │   ├── Loading_n.png
│   │   │   ├── Loading_n1.png
│   │   │   ├── Loading_o.png
│   │   │   └── Loading_w.png
│   │   ├── favicon.ico
│   │   └── sw.js
│   ├── scripts/
│   │   ├── lib/
│   │   │   ├── __init__.py
│   │   │   └── memorypack.py
│   │   ├── build-data-db.mjs
│   │   ├── build-memorypack-data.py
│   │   └── check-public-separation.mjs
│   ├── shared/
│   │   ├── data/
│   │   │   ├── brotli-decoder.js
│   │   │   ├── database.ts
│   │   │   ├── memorypack-scenario-structures.json
│   │   │   ├── memorypack-structures.json
│   │   │   └── scenarioModeRewards.ts
│   │   ├── styles/
│   │   │   └── ba-dialog-frame.css
│   │   ├── texts/
│   │   │   ├── affinitytexts.js
│   │   │   ├── clubtexts.js
│   │   │   ├── eventtexts.js
│   │   │   ├── mainstorytexts.js
│   │   │   ├── minitexts.js
│   │   │   ├── schoolclubtexts.js
│   │   │   └── worktexts.js
│   │   ├── types/
│   │   │   ├── excels.ts
│   │   │   └── resources.ts
│   │   ├── resourceDebug.js
│   │   ├── texts.js
│   │   └── utils.ts
│   ├── .editorconfig
│   ├── .gitignore
│   ├── auto-imports.d.ts
│   ├── bootstrap.js
│   ├── index.html
│   ├── LICENSE
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── pnpm-workspace.yaml
│   ├── README.md
│   ├── scaffold.mjs
│   ├── tsconfig.json
│   ├── vite-env.d.ts
│   └── vite.config.js
└──────────
```
