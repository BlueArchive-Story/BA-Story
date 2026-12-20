# Data DB 构建

安装依赖后，可以一次生成普通 DB 和剧情 DB：

```bash
node scripts/build-data-db.mjs ./data ./deploy/data --database=both
```

默认使用最高等级 Brotli 11，并与 gzip 9 比较，选择体积更小的结果。需要降低构建耗时、接受稍大的文件时，可以显式使用 Brotli 10：

```bash
node scripts/build-data-db.mjs ./data ./deploy/data --database=both --brotli-quality=10
```

JSON 在构建时会先解析为结构化数据，再编码为 MemoryPack；因此 JSON 缩进、换行以及冒号/逗号周围的格式空白不会写入 DB。字符串值中的空格会保留，因为它们可能属于剧情对白、英文文本或本地化内容；不要对所有字符串做全局去空格处理。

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
