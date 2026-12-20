# Data DB 构建

安装依赖后，可以一次生成普通 DB 和剧情 DB：

```bash
node scripts/build-data-db.mjs ./data ./deploy/data --database=both
```

默认使用最高等级 Brotli 11，并与 gzip 9 比较，选择体积更小的结果。需要降低构建耗时、接受稍大的文件时，可以显式使用 Brotli 10：

JSON 在构建时会先解析为结构化数据，再编码为 MemoryPack；因此 JSON 缩进、换行以及冒号/逗号周围的格式空白不会写入 DB，相当于已自动完成 JSON 语法级压缩。字符串值中的空格会保留，因为它们可能属于剧情对白、英文文本或本地化内容；不要对所有字符串做全局去空格处理。

```bash
node scripts/build-data-db.mjs ./data ./deploy/data --database=both --brotli-quality=10
```

也可以只构建其中一份数据库。普通数据库和剧情数据库独立打包、独立计算 SHA-256；单库模式只会覆盖被选择的 DB 文件和对应 MemoryPack 结构文件，不会重新生成或覆盖另一份数据库。

```bash
# 只构建普通 DB：必须提供未改动剧情 DB 的 SHA-256
node scripts/build-data-db.mjs ./data ./deploy/data --database=main --scenario-sha256=<剧情DB的64位SHA-256>

# 只构建剧情 DB：必须提供未改动普通 DB 的 SHA-256
node scripts/build-data-db.mjs ./data ./deploy/data --database=scenario --main-sha256=<普通DB的64位SHA-256>
```

`main` 对应 `DB`，`scenario` 对应 `ScenarioScript.DB`。单库构建必须明确未构建数据库的 SHA-256：优先使用 `--scenario-sha256`（构建 main 时）或 `--main-sha256`（构建 scenario 时）；如果没有传入，脚本会先在输出目录中查找对应的 `DB` / `ScenarioScript.DB`，再在数据源目录中查找，并直接对本地文件计算 SHA-256。两个目录都找不到时会报错，不会从源码内置固定哈希或仅凭旧 manifest 猜测。

可以传入 SHA-256 作为预期值进行校验。`--sha256` 用于当前正在构建的单库；`--main-sha256` 和 `--scenario-sha256` 分别指定对应数据库的 SHA-256，可用于校验正在构建的库，也可用于声明单库模式中保持不变的另一份数据库。不匹配时构建失败，不会更新 DB 文件或版本清单。

```bash
# 校验新生成的普通 DB
node scripts/build-data-db.mjs ./data ./deploy/data --database=main --sha256=<新普通DB的64位SHA-256> --scenario-sha256=<保持不变的剧情DB的SHA-256>

# 校验新生成的剧情 DB
node scripts/build-data-db.mjs ./data ./deploy/data --database=scenario --sha256=<新剧情DB的64位SHA-256> --main-sha256=<保持不变的普通DB的SHA-256>
```

第一次构建或同时更新两份数据库时，使用 `--database=both`，无需提供保留库哈希。旧的 `DB.manifest.json` 只用于在哈希一致时保留文件数等元数据；它不再作为未构建数据库 SHA-256 的来源。

普通 DB 变更时，只上传新的 `DB` 和更新后的 `DB.manifest.json`；剧情 DB 变更时，只上传新的 `ScenarioScript.DB` 和更新后的 `DB.manifest.json`。未变更数据库的 SHA-256 保持不变，客户端会继续使用本地 IndexedDB 缓存，不会重新下载该数据库。两份数据库的 MemoryPack 结构文件分别是 `shared/data/memorypack-structures.json` 和 `shared/data/memorypack-scenario-structures.json`，单库构建只更新对应的一份。构建完成后再执行前端打包：

```bash
pnpm build
```

部署时将更新过的 DB 文件和 `DB.manifest.json` 放在数据服务的 `/data/` 目录中。不要删除或重新生成未变化的另一份 DB 文件。


## 剧情信息弹窗奖励数据

在生成 Data DB 前，先根据原始 ExcelDB 表生成弹窗使用的精简奖励表：

当原始 `ExcelDB` 文件夹与项目目录同级时，在 `ba-story-public` 目录执行：

```bash
python scripts/build-scenario-mode-reward-db.py ../ExcelDB
```

如果原始表位于 `data/ExcelDB/`，则执行：

```bash
python scripts/build-scenario-mode-reward-db.py ./data
node scripts/build-data-db.mjs ./data ./deploy/data --database=main --scenario-sha256=<当前剧情DB的64位SHA-256>
```

如果原始表位于项目同级的 `../ExcelDB/`，脚本会在原始目录生成两张奖励表。将新生成的 `ScenarioModeRewardDisplayExcel.json` 和 `ScenarioModeRewardResourceExcel.json` 复制到 `data/ExcelDB/`，然后确认原始 `LocalizeEtcExcel.json` 仍在 `data/ExcelDB/` 且内容未被替换，再构建 Data DB。不要把本地化名称复制进奖励资源表。

脚本会读取 `data/ExcelDB/` 中的 `ScenarioModeRewardExcel.json`、`CurrencyExcel.json`、`ItemExcel.json`、`EmblemExcel.json`、`CharacterExcel.json`、`CostumeExcel.json` 和 `LocalizeEtcExcel.json`，并生成两份文件：

- `ScenarioModeRewardDisplayExcel.json`：仅包含 `IsDisplayed=true` 的剧情奖励 ID、资源类型、资源 ID 和数量。
- `ScenarioModeRewardResourceExcel.json`：仅保存实际出现在剧情奖励中的资源 ID、本地化 ID、稀有度、图标路径和背景路径，不复制任何本地化文本。

弹窗根据 episode 的 `GroupIds` 查询所有对应 `ScenarioModeRewardId`，同一资源会合并并累加数量。`ScenarioModeRewardResourceExcel.json` 只保存 `LocalizeEtcId`，客户端从保留在 Data DB 中的原始 `ExcelDB/LocalizeEtcExcel.json` 按 `Key` 关联名称。不要删除或用精简表覆盖 `LocalizeEtcExcel.json`；后续扩展语言时只需在原始本地化表中增加对应的 `NameCn`、`NameTw`、`NameEn`、`NameJp`、`NameKr` 或 `NameTh` 字段，前端会按当前语言优先读取并回退到已有语言。生成 Data DB 时必须把原始 `LocalizeEtcExcel.json` 与两张新增奖励表一起保留在 `data/ExcelDB/`。

本次奖励表只属于普通 JSON 数据库，不会修改 `ScenarioScript` 剧情资源。更新奖励数据建议只执行 `node scripts/build-data-db.mjs ./data ./deploy/data --database=main --scenario-sha256=<当前剧情DB的SHA-256>`；如果 `./deploy/data/ScenarioScript.DB` 已存在，也可以省略该参数，脚本会读取本地文件并计算 SHA-256。这样保持 `ScenarioScript.DB` 不变，避免用户重新下载剧情资源。


奖励卡片背景从项目静态资源目录 `public/assets/` 加载，文件名如下：

- `Card_Bg.png`
- `Card_Item_Bg_N.png`
- `Card_Item_Bg_R.png`
- `Card_Item_Bg_SR.png`
- `Card_Item_Bg_SSR.png`

前端通过 `getPublicAssetUrl()` 生成 `/assets/` 下的路径。

奖励图标暂时不渲染。资源表的 `IconPath`、`BackgroundPath` 和 `PortraitPath` 均为不带 `.png` 扩展名的资源路径；后续添加图片时可直接读取这些字段并补上 `.png`。角色奖励的头像路径来自 `CostumeExcel.TextureDir`，角色收藏立绘和背景分别保存在 `PortraitPath` 与 `BackgroundPath`。
