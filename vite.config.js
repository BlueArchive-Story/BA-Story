import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, relative, resolve, sep } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import ElementPlus from 'unplugin-element-plus/vite';

const root = import.meta.dirname;
const privateRoot = resolve(process.cwd(), process.env.YOSTAR_PRIVATE_PATH || '../ba-story-yostar-private');
const privateAdapter = resolve(privateRoot, 'client/adapter.ts');
const privatePlugin = resolve(privateRoot, 'server/plugin.mjs');
const privateWorkerPlugin = [resolve(privateRoot, 'worker/index.mjs'), resolve(privateRoot, 'worker/index.ts')].find(path => existsSync(path));
const hasPrivateAuth = existsSync(privateAdapter) && (existsSync(privatePlugin) || Boolean(privateWorkerPlugin));
const privatePublicRoot = resolve(privateRoot, 'public');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function listFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

function docsMarkdownAssets() {
  const docsRoot = resolve(root, 'docs');
  return {
    name: 'docs-markdown-assets',
    configureServer(server) {
      server.middlewares.use('/docs-content/', (req, res, next) => {
        let pathname;
        try { pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname); }
        catch { next(); return; }
        if (!/\.md$/i.test(pathname)) { next(); return; }
        const candidate = resolve(docsRoot, `.${pathname}`);
        if (!candidate.startsWith(`${docsRoot}${sep}`)) { next(); return; }
        try {
          if (!statSync(candidate).isFile()) { next(); return; }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(readFileSync(candidate));
        } catch { next(); }
      });
    },
    generateBundle() {
      for (const file of listFiles(docsRoot).filter(path => extname(path).toLowerCase() === '.md')) {
        const fileName = relative(docsRoot, file).split(sep).join('/');
        this.emitFile({ type: 'asset', fileName: `docs-content/${fileName}`, source: readFileSync(file) });
      }
    }
  };
}

function privateAuthAssets() {
  if (!hasPrivateAuth) return { name: 'private-auth-assets-disabled' };
  return {
    name: 'private-auth-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let pathname;
        try { pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname); }
        catch { next(); return; }
        const prefixes = ['/assets/native/', '/geetest/'];
        const prefix = prefixes.find((item) => pathname.startsWith(item));
        if (!prefix) { next(); return; }
        const candidate = resolve(privatePublicRoot, `.${pathname}`);
        if (!candidate.startsWith(`${privatePublicRoot}${sep}`)) { next(); return; }
        try {
          if (!statSync(candidate).isFile()) { next(); return; }
          res.statusCode = 200;
          res.setHeader('Content-Type', mimeTypes[extname(candidate)] || 'application/octet-stream');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(readFileSync(candidate));
        } catch { next(); }
      });
    },
    generateBundle() {
      const assets = [resolve(privatePublicRoot, 'assets/native'), resolve(privatePublicRoot, 'geetest')];
      for (const directory of assets) {
        for (const file of listFiles(directory)) {
          const fileName = relative(privatePublicRoot, file).split(sep).join('/');
          this.emitFile({ type: 'asset', fileName, source: readFileSync(file) });
        }
      }
    }
  };
}

export default defineConfig(() => ({
  // 站点部署在域名根目录，路由使用 /read 与 /docs；必须使用根绝对路径，
  // 否则相对 base 在 /read/ 等路径下会将 CSS、JS、loading 图片解析到 /read/assets。
  base: '/',
  plugins: [
    react(),
    vue(),
    AutoImport({ resolvers: [ElementPlusResolver()] }),
    Components({ resolvers: [ElementPlusResolver()] }),
    ElementPlus({ useSource: true }),
    docsMarkdownAssets(),
    privateAuthAssets()
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@private-auth/client': hasPrivateAuth ? privateAdapter : resolve(root, './integrations/yostar/disabled-client.ts'),
      '@': resolve(root, './modules/story-player'),
      '@assets': resolve(root, './modules/story-player/player-scss')
    }
  },
  server: {
    fs: { allow: hasPrivateAuth ? [root, privateRoot] : [root] }
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: '@use "@assets/index.scss" as *;',
        api: 'modern-compiler'
      }
    }
  },
  build: {
    target: ["es2017", "safari12"],
    cssTarget: "safari12",
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html')
      }
    }
  }
}));
