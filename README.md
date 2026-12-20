# Blue Archive Story

这是公开版项目仓库，包含剧情页面、独立剧情播放器、共享资源数据、通用设置和基础 Web 服务。

账号认证被拆分为独立的私有扩展。公开版不包含 Yostar 登录界面、认证协议实现、签名逻辑、验证码资源或快捷账号存储代码。

## 环境要求

- Node.js 20.19 或更高版本
- pnpm 10

## 只使用公开仓库

```bash
pnpm install --frozen-lockfile
pnpm check:public
pnpm build
pnpm start
```

开发模式：

```bash
pnpm dev
```

公开版可以独立安装、构建和运行。它不提供账号登录服务，`/api/auth/session` 会返回未登录状态，登录相关 API 会返回 HTTP 503 和 `LOGIN_SERVICE_DISABLED`。剧情页面、播放器及其他公开功能不依赖私有扩展。若私有仓库恰好位于默认同级目录，但本次希望构建公开版，请在构建和启动时将 `YOSTAR_PRIVATE_PATH` 指向一个不存在的目录，例如 `YOSTAR_PRIVATE_PATH=../no-private-extension`。

## 与私有扩展组合

将两个 Git 仓库并排放置，不要把私有仓库复制进公开仓库目录：

```text
workspace/
  ba-story-public/
  ba-story-yostar-private/
```

克隆完成后，在公开仓库目录执行：

```bash
cd ba-story-public
export YOSTAR_PRIVATE_PATH=../ba-story-yostar-private
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

开发模式使用相同环境变量：

```bash
export YOSTAR_PRIVATE_PATH=../ba-story-yostar-private
pnpm dev
```

`YOSTAR_PRIVATE_PATH` 必须同时用于构建和运行。构建阶段会从私有仓库读取前端模块和验证码静态资源；运行阶段会加载私有服务端插件。若路径未设置，程序默认查找公开仓库同级目录下的 `ba-story-yostar-private`。

可以在 `.env` 或服务器服务配置中设置 `YOSTAR_PRIVATE_PATH`，但当前 Node 服务不会自动读取 `.env` 文件，应由 shell、systemd 或部署平台注入环境变量。

## 服务状态检查

```bash
curl http://127.0.0.1:8787/api/health
```

公开版返回的 `loginEnabled` 为 `false`；组合私有扩展构建后为 `true`。

## 重要说明

- 不要将私有仓库放在公开仓库目录内，也不要把私有源码复制到公开仓库后提交。
- 生产环境部署组合版时，构建和运行服务的服务器都必须能访问私有仓库工作目录。
- 浏览器端功能在构建后会发送到访问者浏览器，因此前端代码无法对网站访问者保密。拆分只能保护 Git 仓库中的源代码以及留在服务端的认证实现；不要把账号密码、Token、私钥或其他凭据写入前端代码。
- 快捷账号数据保存在服务运行用户主目录下的 `.local/share/yostar-sdk/quick-accounts`，不要提交到任何 Git 仓库。


## 项目结构

前端功能统一放在 `modules/`，每个目录对应一个可独立维护的业务模块：

- `modules/story-page/`：剧情浏览页面，是当前应用入口。
- `modules/story-player/`：剧情播放引擎，与页面模块分离；跨模块入口是 `modules/story-player/public.ts`。
- `modules/lobby/`：为后续新大厅预留；新大厅不再沿用旧剧情页面目录。
- `shared/`：跨模块共享的数据、文本、工具和样式。
- `server/`、`scripts/`、`docs/`：分别存放服务端、维护脚本和项目文档。

模块职责与协作边界见 [`modules/README.md`](modules/README.md)，提交与代码协作约定见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。
