## 环境要求

- Node.js 20.19 或更高版本
- pnpm 10
- Python 3（仅构建 Data DB 时需要）

## 获取源码

克隆主仓库：

```bash
git clone https://github.com/BlueArchive-Story/BA-Story.git
cd BA-Story
```

如需接入登录接口，还需克隆私有登录库（无权限将无法克隆，且无法登录 Yostar / Nexon 账号，但可正常打包运行主站）：

```bash
git clone https://github.com/BlueArchive-Story/ba-story-login.git
```

## 开发与构建

```bash
pnpm install --frozen-lockfile
pnpm check:public
pnpm dev
pnpm build
pnpm preview
```

启用登录接口时，在执行 `pnpm dev` 或 `pnpm build` 前设置 `YOSTAR_PRIVATE_PATH` 指向私有库目录。

建议写入 `.env` 长期生效。

```env
YOSTAR_PRIVATE_PATH=路径
```
