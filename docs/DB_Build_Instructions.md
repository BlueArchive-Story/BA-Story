# Data DB 构建

安装依赖后，先生成 DB 和 MemoryPack 结构配置：

```bash
node scripts/build-data-db.mjs ./data ./deploy/data
```

默认使用 Brotli 10，并与 gzip 9 比较，选择体积更小的结果。需要更高压缩等级时可以执行：

```bash
node scripts/build-data-db.mjs ./data ./deploy/data --brotli-quality=11
```

质量 11 的构建时间可能显著增加。构建完成后再执行前端打包：

```bash
pnpm build
```

`shared/data/memorypack-structures.json` 会在 DB 构建时自动生成，前端构建会把该文件打入代码。`ScenarioScript` 目录使用一份共用结构，其他 JSON 文件使用各自的结构。部署时将 `DB` 和 `DB.hash` 放在数据服务的 `/data/` 目录中。
