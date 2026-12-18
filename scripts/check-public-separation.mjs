import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const forbidden = [
  'account-manager',
  'account-manager.html',
  'public/geetest',
  'public/assets/native',
  'server/sdk',
  'server/config.mjs',
  'server/quick-store.mjs',
  'server/signature.mjs',
  'server/yostar-api.mjs'
];
const found = forbidden.filter((path) => existsSync(resolve(root, path)));
if (found.length) {
  process.stderr.write(`公开仓库中检测到私有模块路径：\n${found.join('\n')}\n`);
  process.exit(1);
}
const adapter = await readFile(resolve(root, 'integrations/yostar/disabled-client.ts'), 'utf8');
if (!adapter.includes('loginEnabled = false')) {
  process.stderr.write('公开版登录适配器未声明登录服务关闭状态。\n');
  process.exit(1);
}
process.stdout.write('公开仓库隔离检查通过。\n');
