#!/usr/bin/env node
import { readFile, mkdir, writeFile, rm } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import { brotliCompressSync, gzipSync, constants as zlibConstants } from "node:zlib";
import { spawnSync } from "node:child_process";

const MAGIC = Buffer.from("BASTDB03", "ascii");
const SCRIPT = resolve(import.meta.dirname, "build-memorypack-data.py");
const SCHEMA_OUTPUT = resolve(import.meta.dirname, "../shared/data/memorypack-structures.json");
const COMPRESSION_GZIP = 1;
const COMPRESSION_BROTLI = 2;

function usage() {
  console.error("用法：node scripts/build-data-db.mjs <data-source-dir> <output-data-dir> [--brotli-quality=10|11]");
  console.error("示例：node scripts/build-data-db.mjs ./data ./deploy/data");
  process.exit(1);
}

function runPython(sourceDir, outputFile) {
  const python = process.env.BA_PYTHON || (process.platform === "win32" ? "python" : "python3");
  const result = spawnSync(python, [SCRIPT, sourceDir, outputFile, SCHEMA_OUTPUT], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${result.stdout || ""}${result.stderr || ""}`.trim() || `MemoryPack 构建脚本退出，状态码：${result.status}`);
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
  return brotli.length <= gzip.length
    ? { bytes: brotli, method: COMPRESSION_BROTLI, name: `Brotli-${quality}`, brotliSize: brotli.length, gzipSize: gzip.length }
    : { bytes: gzip, method: COMPRESSION_GZIP, name: "gzip-9", brotliSize: brotli.length, gzipSize: gzip.length };
}

async function main() {
  const [sourceArg, outputArg, ...options] = process.argv.slice(2);
  const qualityOption = options.find(option => /^--brotli-quality=(10|11)$/.test(option));
  if (!sourceArg || !outputArg || options.length !== (qualityOption ? 1 : 0)) usage();
  const quality = qualityOption ? Number(qualityOption.split("=")[1]) : 10;
  const sourceDir = resolve(sourceArg);
  const outputDir = resolve(outputArg);
  await mkdir(outputDir, { recursive: true });
  const packFile = resolve(outputDir, `.DB-memorypack-${process.pid}.tmp`);

  try {
    runPython(sourceDir, packFile);
    const packed = await readFile(packFile);
    const compressed = compressDatabase(packed, quality);
    const header = Buffer.alloc(4);
    header[0] = compressed.method;
    const dbBytes = Buffer.concat([MAGIC, header, compressed.bytes]);
    const hash = createHash("sha256").update(dbBytes).digest("hex");

    await writeFile(resolve(outputDir, "DB"), dbBytes);
    await writeFile(resolve(outputDir, "DB.hash"), `${hash}\n`, "utf8");

    console.log("Data DB 构建完成：");
    console.log(`  MemoryPack 数据包：${(packed.length / 1024 / 1024).toFixed(2)} MiB`);
    console.log(`  Brotli-${quality}：${(compressed.brotliSize / 1024 / 1024).toFixed(2)} MiB`);
    console.log(`  gzip-9：${(compressed.gzipSize / 1024 / 1024).toFixed(2)} MiB`);
    console.log(`  实际使用：${compressed.name}`);
    console.log(`  DB 文件：${(dbBytes.length / 1024 / 1024).toFixed(2)} MiB`);
    console.log(`  SHA-256：${hash}`);
    console.log(`  结构配置：${SCHEMA_OUTPUT}`);
    console.log(`  输出：${outputDir}${sep}DB 与 DB.hash`);
  } finally {
    await rm(packFile, { force: true });
  }
}

main().catch(error => { console.error(`Data DB 构建失败：${error?.stack || error}`); process.exitCode = 1; });
