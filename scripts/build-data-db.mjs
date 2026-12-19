#!/usr/bin/env node
import { readFile, mkdir, writeFile, rm, readdir } from 'node:fs/promises';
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

function usage() {
  console.error('用法：node scripts/build-data-db.mjs <data-source-dir> <output-data-dir> [--brotli-quality=10|11]');
  console.error('示例：node scripts/build-data-db.mjs ./data ./deploy/data');
  process.exit(1);
}

function runPython(sourceDir, mainPackFile, scenarioPackFile, statsFile) {
  const python = process.env.BA_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const result = spawnSync(python, [SCRIPT, sourceDir, mainPackFile, scenarioPackFile, MAIN_SCHEMA_OUTPUT, SCENARIO_SCHEMA_OUTPUT, statsFile], { encoding: 'utf8' });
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

async function main() {
  const [sourceArg, outputArg, ...options] = process.argv.slice(2);
  const qualityOption = options.find(option => /^--brotli-quality=(10|11)$/.test(option));
  if (!sourceArg || !outputArg || options.length !== (qualityOption ? 1 : 0)) usage();
  const quality = qualityOption ? Number(qualityOption.split('=')[1]) : 10;
  const sourceDir = resolve(sourceArg);
  const outputDir = resolve(outputArg);
  await mkdir(outputDir, { recursive: true });

  const mainPackFile = resolve(outputDir, `.DB-main-memorypack-${process.pid}.tmp`);
  const scenarioPackFile = resolve(outputDir, `.DB-scenario-memorypack-${process.pid}.tmp`);
  const statsFile = resolve(outputDir, `.DB-stats-${process.pid}.tmp.json`);

  try {
    runPython(sourceDir, mainPackFile, scenarioPackFile, statsFile);
    const [mainPacked, scenarioPacked, stats] = await Promise.all([
      readFile(mainPackFile),
      readFile(scenarioPackFile),
      readFile(statsFile, 'utf8').then(JSON.parse),
    ]);
    const mainDB = compressDatabase(mainPacked, quality);
    const scenarioDB = compressDatabase(scenarioPacked, quality);
    const manifest = {
      format: MANIFEST_FORMAT,
      formatVersion: MANIFEST_VERSION,
      databases: {
        main: {
          file: 'DB',
          sha256: sha256(mainDB.bytes),
          fileCount: stats.main.fileCount,
        },
        scenario: {
          file: 'ScenarioScript.DB',
          sha256: sha256(scenarioDB.bytes),
          fileCount: stats.scenario.fileCount,
        },
      },
    };

    const oldHashFiles = (await readdir(outputDir)).filter(name => name.endsWith('.hash'));
    await Promise.all([
      writeFile(resolve(outputDir, 'DB'), mainDB.bytes),
      writeFile(resolve(outputDir, 'ScenarioScript.DB'), scenarioDB.bytes),
      writeFile(resolve(outputDir, 'DB.manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8'),
      ...oldHashFiles.map(name => rm(resolve(outputDir, name), { force: true })),
    ]);

    console.log('Data DB 构建完成：');
    console.log(`  普通 JSON：${stats.main.fileCount} 个文件，${(mainDB.bytes.length / 1024 / 1024).toFixed(2)} MiB，${mainDB.name}`);
    console.log(`  ScenarioScript：${stats.scenario.fileCount} 个文件，${(scenarioDB.bytes.length / 1024 / 1024).toFixed(2)} MiB，${scenarioDB.name}`);
    console.log(`  普通 JSON SHA-256：${manifest.databases.main.sha256}`);
    console.log(`  ScenarioScript SHA-256：${manifest.databases.scenario.sha256}`);
    console.log(`  普通 JSON 结构配置：${MAIN_SCHEMA_OUTPUT}`);
    console.log(`  ScenarioScript 结构配置：${SCENARIO_SCHEMA_OUTPUT}`);
    console.log(`  输出：${outputDir}${sep}DB、ScenarioScript.DB、DB.manifest.json`);
  } finally {
    await Promise.all([
      rm(mainPackFile, { force: true }),
      rm(scenarioPackFile, { force: true }),
      rm(statsFile, { force: true }),
    ]);
  }
}

main().catch(error => { console.error(`Data DB 构建失败：${error?.stack || error}`); process.exitCode = 1; });
