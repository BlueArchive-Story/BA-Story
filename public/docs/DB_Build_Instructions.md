安装依赖后，通过 `scripts/build-data-db.mjs` 将 JSON 数据打包为 MemoryPack 格式的数据库文件。

### 1. 全量构建

首次构建或同时更新两份数据库时使用，无需提供保留库哈希：

```bash
node scripts/build-data-db.mjs ./data ./deploy/data --database=both
```

> **压缩加速**：默认对比 **Brotli 11** 与 **gzip 9** 并输出体积更小的结果。如需缩短构建耗时（允许体积略增），可显式指定 `--brotli-quality=10`：
>
> ```bash
> node scripts/build-data-db.mjs ./data ./deploy/data --database=both --brotli-quality=10
> ```

### 2. 单库构建

`main` 对应 `DB`，`scenario` 对应 `ScenarioScript.DB`。单库模式仅重新生成并覆盖目标数据库及其 MemoryPack 结构文件：

#### 仅构建普通 DB（需指定未改动的剧情 DB 哈希）

```bash
node scripts/build-data-db.mjs ./data ./deploy/data \
  --database=main \
  --scenario-sha256=<剧情DB的64位SHA-256>
```

#### 仅构建剧情 DB（需指定未改动的普通 DB 哈希）

```bash
node scripts/build-data-db.mjs ./data ./deploy/data \
  --database=scenario \
  --main-sha256=<普通DB的64位SHA-256>
```

> **自动查找**：若未传入未构建库的 SHA-256 参数，脚本会依次在**输出目录**（`./deploy/data`）和**数据源目录**（`./data`）中查找对应文件并自动计算哈希。

### 3. 哈希校验（可选）

传入预期 SHA-256 可在构建完成后执行严格校验；校验不匹配时将中止更新，保留原有 DB 与版本清单：

#### 校验新生成的普通 DB

```bash
node scripts/build-data-db.mjs ./data ./deploy/data \
  --database=main \
  --sha256=<新普通DB的64位SHA-256> \
  --scenario-sha256=<保留的剧情DB的64位SHA-256>
```

#### 校验新生成的剧情 DB

```bash
node scripts/build-data-db.mjs ./data ./deploy/data \
  --database=scenario \
  --sha256=<新剧情DB的64位SHA-256> \
  --main-sha256=<保留的普通DB的64位SHA-256>
```

### Help

| 参数 | 说明 |
| :--- | :--- |
| `--database=<mode>` | 构建目标：`both`（默认全量）、`main`（普通 DB）、`scenario`（剧情 DB） |
| `--brotli-quality=<n>` | 指定 Brotli 压缩等级（默认 `11`，追求速度可用 `10`） |
| `--sha256=<hash>` | 校验**当前正在构建**的单库 64 位 SHA-256 |
| `--main-sha256=<hash>` | 指定普通 DB 的 64 位 SHA-256（用于校验目标库或声明保留库） |
| `--scenario-sha256=<hash>` | 指定剧情 DB 的 64 位 SHA-256（用于校验目标库或声明保留库） |
