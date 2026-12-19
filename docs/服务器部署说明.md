# 服务器部署说明

## 运行要求

- Ubuntu 22.04 或更高版本。
- Node.js 20.19 或更高版本，建议 Node.js 22。
- pnpm 10。
- 正式域名和 HTTPS 证书。

项目使用同一个 Node 服务提供网页和 `/api/` 接口，不要只将 `dist` 目录作为纯静态网站托管。

## 模式一：仅部署公开版

公开仓库单独构建和运行，不提供账号登录服务：

```bash
pnpm install --frozen-lockfile
pnpm check:public
YOSTAR_PRIVATE_PATH=../no-private-extension pnpm build
YOSTAR_PRIVATE_PATH=../no-private-extension PORT=8787 pnpm start
```

如果私有仓库不在默认同级目录，直接不设置私有扩展路径也会以公开模式运行。

## 模式二：部署公开版与私有登录扩展

服务器目录建议如下：

```text
/var/www/
  ba-story-public/
  ba-story-yostar-private/
```

两个仓库都需要放在服务器上。私有仓库不要放在公开仓库目录内。

在公开仓库目录构建：

```bash
cd /var/www/ba-story-public
export YOSTAR_PRIVATE_PATH=/var/www/ba-story-yostar-private
pnpm install --frozen-lockfile
pnpm build
```

启动时同样需要设置 `YOSTAR_PRIVATE_PATH`：

```bash
YOSTAR_PRIVATE_PATH=/var/www/ba-story-yostar-private PORT=8787 pnpm start
```

若未设置该变量，程序默认查找公开仓库同级的 `ba-story-yostar-private` 目录。

## 一、安装基础工具

```bash
sudo apt update
sudo apt install -y nginx unzip curl
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pnpm@10
node -v
pnpm -v
```

## 二、创建运行用户

```bash
sudo useradd --system --create-home --home-dir /var/lib/ba-story --shell /usr/sbin/nologin ba-story
```

将公开仓库和私有仓库（若使用）放到 `/var/www/` 下，并确保 `ba-story` 用户可以读取两个目录。私有目录不应向其他系统用户开放读取权限。

## 三、配置 systemd

创建服务文件：

```bash
sudo nano /etc/systemd/system/ba-story.service
```

仅公开版使用：

```ini
[Unit]
Description=Blue Archive Story Website
After=network.target

[Service]
Type=simple
User=ba-story
Group=ba-story
WorkingDirectory=/var/www/ba-story-public
Environment=NODE_ENV=production
Environment=PORT=8787
ExecStart=/usr/bin/node /var/www/ba-story-public/server/index.mjs --prod
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

组合私有扩展时，在相同服务配置中增加：

```ini
Environment=YOSTAR_PRIVATE_PATH=/var/www/ba-story-yostar-private
```

启用服务：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ba-story
sudo systemctl status ba-story
sudo journalctl -u ba-story -f
```

若 Node.js 不在 `/usr/bin/node`，使用 `command -v node` 查询实际路径并修改 `ExecStart`。

## 四、配置 Nginx

将 `story.example.com` 替换成自己的域名：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name bluearchive.help;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

启用配置并申请 HTTPS：

```bash
sudo ln -s /etc/nginx/sites-available/ba-story /etc/nginx/sites-enabled/ba-story
sudo nginx -t
sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d story.example.com
```

防火墙只开放 SSH、HTTP 和 HTTPS，不要将 8787 端口直接暴露到公网：

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

## 五、检查服务状态

```bash
curl http://127.0.0.1:8787/api/health
```

`loginEnabled: false` 表示仅公开版；`loginEnabled: true` 表示已加载私有扩展。

## 六、更新项目

公开版更新后，在公开仓库目录重新安装依赖和构建：

```bash
sudo -u ba-story -H bash -lc 'cd /var/www/ba-story-public && pnpm install --frozen-lockfile && pnpm build'
sudo systemctl restart ba-story
```

组合版构建时必须注入 `YOSTAR_PRIVATE_PATH`，并确保私有仓库工作目录存在且可读：

```bash
sudo -u ba-story -H bash -lc 'cd /var/www/ba-story-public && YOSTAR_PRIVATE_PATH=/var/www/ba-story-yostar-private pnpm build'
sudo systemctl restart ba-story
```

如果仅更新私有仓库，重新构建公开项目后再重启服务。

## 数据与注意事项

- 服务默认监听 8787 端口，可通过 `PORT` 修改。
- 快捷账号记录保存在服务运行用户主目录下的 `.local/share/yostar-sdk/quick-accounts`。示例服务使用 `ba-story` 用户，因此位于 `/var/lib/ba-story/.local/share/yostar-sdk/quick-accounts`。不要将其提交到 Git。
- 当前登录会话保存在 Node 进程内存中，重启服务后用户需要重新登录；快捷登录记录文件不会因普通重启自动删除。
- 当前版本建议使用单个 Node 服务实例，不要直接启动多个实例做负载均衡。
- HTTPS 是正式部署的必要条件。
- 浏览器端代码会被发送到访问者设备。私有仓库可以保护源代码仓库和服务端认证实现，但不能让浏览器端登录 UI 对访问者保密。
