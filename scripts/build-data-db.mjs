#!/usr/bin/env node
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync, constants as zlibConstants } from 'node:zlib';
import { spawnSync } from 'node:child_process';

const MAGIC = Buffer.from('BASTDB03', 'ascii');
const SCRIPT = resolve(import.meta.dirname, 'build-memorypack-data.py');
const MAIN_SCHEMA_OUTPUT = resolve(import.meta.dirname, '../shared/data/memorypack-structures.json');
const SCENARIO_SCHEMA_OUTPUT = resolve(import.meta.dirname, '../shared/data/memorypack-scenario-structures.json');
const COMPRESSION_GZIP = 1;
const COMPRESSION_BROTLI = 2;
const MANIFEST_FORMAT = 'BA-STORY-DATA-MANIFEST';
const MANIFEST_VERSION = 1;
const DATABASE_FILES = { main: 'DB', scenario: 'ScenarioScript.DB' };
const DATABASE_SCHEMAS = { main: MAIN_SCHEMA_OUTPUT, scenario: SCENARIO_SCHEMA_OUTPUT };
const HASH_PATTERN = /^[a-f0-9]{64}$/i;

function usage() {
  console.error('用法：node scripts/build-data-db.mjs <data-source-dir> <output-data-dir> [--database=main|scenario|both] [--brotli-quality=10|11] [--sha256=<hash>] [--main-sha256=<hash>] [--scenario-sha256=<hash>]');
  console.error('示例：node scripts/build-data-db.mjs ./data ./deploy/data --database=both');
  console.error('示例：node scripts/build-data-db.mjs ./data ./deploy/data --database=main --scenario-sha256=<剧情DB的64位SHA-256>');
  console.error('示例：node scripts/build-data-db.mjs ./data ./deploy/data --database=scenario --main-sha256=<普通DB的64位SHA-256>');
  process.exit(1);
}

function parseOptions(options) {
  const result = { database: 'both', quality: 11, hashes: {} };
  let genericHash = '';
  let genericHashProvided = false;
  let databaseProvided = false;
  let qualityProvided = false;
  for (const option of options) {
    if (option.startsWith('--database=') || option.startsWith('--only=')) {
      if (databaseProvided) usage();
      databaseProvided = true;
      result.database = option.slice(option.indexOf('=') + 1);
    } else if (/^--brotli-quality=(10|11)$/.test(option)) {
      if (qualityProvided) usage();
      qualityProvided = true;
      result.quality = Number(option.split('=')[1]);
    } else if (option.startsWith('--sha256=')) {
      if (genericHashProvided) usage();
      genericHashProvided = true;
      genericHash = option.slice('--sha256='.length).toLowerCase();
    } else if (option.startsWith('--main-sha256=')) {
      if (Object.hasOwn(result.hashes, 'main')) usage();
      result.hashes.main = option.slice('--main-sha256='.length).toLowerCase();
    } else if (option.startsWith('--scenario-sha256=')) {
      if (Object.hasOwn(result.hashes, 'scenario')) usage();
      result.hashes.scenario = option.slice('--scenario-sha256='.length).toLowerCase();
    } else {
      usage();
    }
  }
  if (!['main', 'scenario', 'both'].includes(result.database)) usage();
  if (genericHashProvided) {
    if (!HASH_PATTERN.test(genericHash) || result.database === 'both') usage();
    const kind = result.database;
    if (Object.hasOwn(result.hashes, kind)) usage();
    result.hashes[kind] = genericHash;
  }
  for (const [kind, hash] of Object.entries(result.hashes)) {
    if (!HASH_PATTERN.test(hash)) throw new Error(`${kind} 数据库的 SHA-256 必须是 64 位十六进制字符串。`);
  }
  return result;
}

function runPython(sourceDir, files, schemas, statsFile, database) {
  const python = process.env.BA_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const result = spawnSync(python, [SCRIPT, sourceDir, files.main, files.scenario, schemas.main, schemas.scenario, statsFile, database], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${result.stdout || ''}${result.stderr || ''}`.trim() || `MemoryPack 构建脚本退出，状态码：${result.status}`);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}

function compressDatabase(packed, quality) {
  const brotli = brotliCompressSync(packed, {
    params: {
      [zlibConstants.BROTLI_PARAM_QUALITY]: quality,
      [zlibConstants.BROTLI_PARAM_LGWIN]: 22,
      [zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
    },
  });
  const gzip = gzipSync(packed, { level: 9, mtime: 0, strategy: zlibConstants.Z_DEFAULT_STRATEGY });
  const compressed = brotli.length <= gzip.length
    ? { bytes: brotli, method: COMPRESSION_BROTLI, name: `Brotli-${quality}`, brotliSize: brotli.length, gzipSize: gzip.length }
    : { bytes: gzip, method: COMPRESSION_GZIP, name: 'gzip-9', brotliSize: brotli.length, gzipSize: gzip.length };
  const header = Buffer.alloc(4);
  header[0] = compressed.method;
  return { ...compressed, bytes: Buffer.concat([MAGIC, header, compressed.bytes]) };
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function findLocalDatabaseHash(kind, sourceDir, outputDir, databaseFiles) {
  const filename = databaseFiles[kind];
  const candidates = [...new Set([resolve(outputDir, filename), resolve(sourceDir, filename), resolve(outputDir, DATABASE_FILES[kind]), resolve(sourceDir, DATABASE_FILES[kind])])];
  for (const candidate of candidates) {
    try {
      const bytes = await readFile(candidate);
      return { hash: sha256(bytes), path: candidate };
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
  return null;
}

async function readPreviousManifest(outputDir) {
  try {
    const value = JSON.parse(await readFile(resolve(outputDir, 'DB.manifest.json'), 'utf8'));
    if (!value || value.format !== MANIFEST_FORMAT || value.formatVersion !== MANIFEST_VERSION || !value.databases) throw new Error('现有 DB.manifest.json 格式不正确或版本不受支持。');
    return value;
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

function getRetainedFileCount(entry, kind, databaseFiles) {
  if (!entry) return undefined;
  if (entry.file !== databaseFiles[kind] || entry.encoding !== undefined) throw new Error(`现有 DB.manifest.json 中的 ${kind} 数据库文件名或编码格式不正确。`);
  if (entry.fileCount !== undefined && (!Number.isInteger(entry.fileCount) || entry.fileCount <= 0)) throw new Error(`现有 DB.manifest.json 中的 ${kind} 数据库 fileCount 无效。`);
  return entry.fileCount;
}

async function main() {
  const [sourceArg, outputArg, ...rawOptions] = process.argv.slice(2);
  if (!sourceArg || !outputArg) usage();
  const options = parseOptions(rawOptions);
  const sourceDir = resolve(sourceArg);
  const outputDir = resolve(outputArg);
  const databaseFiles = DATABASE_FILES;
  await mkdir(outputDir, { recursive: true });

  const selected = options.database === 'both' ? ['main', 'scenario'] : [options.database];
  const previousManifest = selected.length === 2 ? null : await readPreviousManifest(outputDir);
  const retainedKind = selected.length === 1 ? (selected[0] === 'main' ? 'scenario' : 'main') : null;
  const retainedEntry = retainedKind ? previousManifest?.databases?.[retainedKind] : null;
  let retainedHashInfo = null;

  if (retainedKind) {
    const localRetained = await findLocalDatabaseHash(retainedKind, sourceDir, outputDir, databaseFiles);
    retainedHashInfo = options.hashes[retainedKind] ? { hash: options.hashes[retainedKind], path: null } : localRetained;
    if (!retainedHashInfo) {
      const label = retainedKind === 'main' ? '普通 DB（DB）' : '剧情 DB（ScenarioScript.DB）';
      const optionName = retainedKind === 'main' ? '--main-sha256' : '--scenario-sha256';
      throw new Error(`单独构建 ${selected[0] === 'main' ? '普通 DB' : '剧情 DB'} 时，必须提供未构建的 ${label} SHA-256：使用 ${optionName}=<64 位 SHA-256>，或将 ${DATABASE_FILES[retainedKind]} 放在数据源目录或输出目录中供脚本计算。`);
    }
  }

  const tempDir = resolve(outputDir, `.db-build-${process.pid}`);
  await rm(tempDir, { recursive: true, force: true });
  await mkdir(tempDir, { recursive: true });
  const files = { main: resolve(tempDir, 'DB.memorypack'), scenario: resolve(tempDir, 'ScenarioScript.memorypack') };
  const schemas = { main: resolve(tempDir, 'memorypack-structures.json'), scenario: resolve(tempDir, 'memorypack-scenario-structures.json') };
  const statsFile = resolve(tempDir, 'stats.json');

  try {
    runPython(sourceDir, files, schemas, statsFile, options.database);
    const stats = JSON.parse(await readFile(statsFile, 'utf8'));
    const manifestDatabases = {};
    const built = {};

    for (const kind of selected) {
      const packed = await readFile(files[kind]);
      const compressed = compressDatabase(packed, options.quality);
      const hash = sha256(compressed.bytes);
      if (options.hashes[kind] && hash !== options.hashes[kind]) {
        throw new Error(`${DATABASE_FILES[kind]} SHA-256 与传入值不一致：传入 ${options.hashes[kind]}，实际 ${hash}。未写入数据库文件或版本清单。`);
      }
      const fileCount = stats[kind]?.fileCount;
      if (!Number.isInteger(fileCount) || fileCount <= 0) throw new Error(`${kind} 数据库构建统计无效。`);
      const outputBytes = compressed.bytes;
      built[kind] = { compressed, outputBytes, schemaBytes: await readFile(schemas[kind]), fileCount, hash };
      manifestDatabases[kind] = { file: databaseFiles[kind], sha256: hash, fileCount };
    }

    if (retainedKind) {
      const retainedHash = retainedHashInfo.hash.toLowerCase();
      if (!HASH_PATTERN.test(retainedHash)) {
        throw new Error(`未选择构建的 ${DATABASE_FILES[retainedKind]} 缺少有效 SHA-256。`);
      }
      const previousRetainedHash = String(retainedEntry?.sha256 || '').toLowerCase();
      const previousRetainedFileCount = retainedEntry ? getRetainedFileCount(retainedEntry, retainedKind, databaseFiles) : undefined;
      const retainedFileCount = previousRetainedHash === retainedHash ? previousRetainedFileCount : undefined;
      manifestDatabases[retainedKind] = {
        file: databaseFiles[retainedKind],
        sha256: retainedHash,
        ...(retainedFileCount ? { fileCount: retainedFileCount } : {}),
      };
    }

    const manifest = {
      format: MANIFEST_FORMAT,
      formatVersion: MANIFEST_VERSION,
      databases: {
        main: manifestDatabases.main,
        scenario: manifestDatabases.scenario,
      },
    };

    for (const kind of selected) {
      await writeFile(resolve(outputDir, databaseFiles[kind]), built[kind].outputBytes);
      await writeFile(DATABASE_SCHEMAS[kind], built[kind].schemaBytes);
    }
    await writeFile(resolve(outputDir, 'DB.manifest.json'), JSON.stringify(manifest), 'utf8');

    console.log('Data DB 构建完成：');
    for (const kind of selected) {
      const item = built[kind];
      const label = kind === 'main' ? '普通 JSON' : 'ScenarioScript';
      console.log(`  ${label}：${item.fileCount} 个文件，${(item.compressed.bytes.length / 1024 / 1024).toFixed(2)} MiB，${item.compressed.name}`);
      console.log(`  ${label} SHA-256：${item.hash}`);
      console.log(`  ${label} 结构配置：${DATABASE_SCHEMAS[kind]}`);
    }
    if (retainedKind) {
      const source = retainedHashInfo.path ? `本地文件 ${retainedHashInfo.path}` : `命令行参数 --${retainedKind}-sha256`;
      console.log(`  保留未修改的 ${retainedKind === 'main' ? '普通 DB' : '剧情 DB'}：SHA-256 ${manifestDatabases[retainedKind].sha256}`);
      console.log(`  SHA-256 来源：${source}`);
      console.log(`  未重新生成或覆盖 ${databaseFiles[retainedKind]}`);
    }
    console.log(`  输出：${outputDir}${sep}${selected.map(kind => databaseFiles[kind]).join('、')}、DB.manifest.json`);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}


main().catch(error => { console.error(`Data DB 构建失败：${error?.stack || error}`); process.exitCode = 1; });
