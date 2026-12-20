# 协作约定

## 目录与职责

- 前端功能模块统一放在 `modules/`，每个模块只维护自己的页面、组件、状态和样式。
- 跨模块的稳定类型、数据访问、文本和通用工具放在 `shared/`。`shared/` 不应反向依赖 `modules/` 中的具体业务模块。
- `story-page` 集成播放器时，从 `modules/story-player/public.ts` 引用播放器公开 API；不要直接依赖播放器内部目录。
- 服务端代码放在 `server/`，可执行维护脚本放在 `scripts/`，运维和构建文档放在 `docs/`。
- 新增大厅时使用 `modules/lobby/`，不要重新使用旧 `lobby/` 名称来存放剧情页面。

## 提交前检查

```bash
pnpm check:public
pnpm build
python3 -m py_compile scripts/build-memorypack-data.py scripts/lib/memorypack.py
node --check scripts/build-data-db.mjs
```

涉及 Data DB 构建脚本时，同时检查 `docs/DB_Build_Instructions.md` 中的命令和参数说明。单库构建必须为未构建的数据库提供 SHA-256，或确保对应 DB 文件存在于数据源目录或输出目录。

## 变更原则

- 不提交本地生成目录、部署产物、私有扩展和密钥。
- 不将版本相关 SHA-256、资源目录或开发机绝对路径写死在构建逻辑中。
- 修改模块边界时，同步更新 `modules/README.md` 和受影响的路径别名/类型配置。
- PR 尽量聚焦单一业务或重构目标，并说明行为变化、验证方式和需要同步部署的数据文件。
