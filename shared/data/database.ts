import { dataUrl } from "../utils";
import memoryPackStructures from "./memorypack-structures.json";
import decompressBrotliBytes from "./brotli-decoder";

const DB_FORMAT = "BA-STORY-DATA-DB";
const DB_FORMAT_VERSION = 1;
const DB_MAGIC = "BASTDB03";
const DB_GZIP_MAGIC = "BASTDB02";
const DB_LEGACY_MAGIC = "BASTDB01";
const MEMORYPACK_DB_MAGIC = "BAMPMDB2";
const MEMORYPACK_DB_VERSION = 2;
const MEMORYPACK_SCHEMA_FORMAT = "BA-MEMORYPACK-JSON-SCHEMA";
const DB_HEADER_SIZE = 12;
const DB_COMPRESSION_GZIP = 1;
const DB_COMPRESSION_BROTLI = 2;
const DB_IDB_NAME = "ba-story-data-db";
const DB_IDB_STORE = "records";
const DB_IDB_KEY = "active";
const DB_HASH_PATTERN = /^[a-f0-9]{64}$/i;

type StoredDBRecord = { hash: string; bytes: ArrayBuffer; savedAt: number };
type MemoryPackSchema =
  | { type: "null" | "bool" | "int32" | "int64" | "float64" | "string" | "any" }
  | { type: "optional"; inner: MemoryPackSchema }
  | { type: "union"; variants: MemoryPackSchema[] }
  | { type: "array"; item: MemoryPackSchema }
  | { type: "object"; fields: Array<{ name: string; schema: MemoryPackSchema; optional?: boolean }> }
  | { type: "map"; value: MemoryPackSchema };
type MemoryPackSchemaConfig = { format: string; formatVersion: number; schemaHash: string; directories: Record<string, MemoryPackSchema>; files: Record<string, MemoryPackSchema> };
type DecodedDB = { fileCount: number; files?: Record<string, string> };
type StoredFileContent = string | Uint8Array;
type DataDBStatus = { hash: string; fileCount: number; cached: boolean; stale: boolean };
export type DataDBProgressStage = "checking-cache" | "checking-version" | "verifying" | "downloading" | "decompressing" | "indexing" | "caching" | "ready";
export type DataDBProgress = { stage: DataDBProgressStage; progress: number; loaded?: number; total?: number };
export type DataDBProgressCallback = (progress: DataDBProgress) => void;

let initializePromise: Promise<DataDBStatus> | null = null;
let activeDBHash = "";
let rawFiles = new Map<string, StoredFileContent>();
const parsedFiles = new Map<string, unknown>();
const memoryPackSchemaConfig = memoryPackStructures as unknown as MemoryPackSchemaConfig;
const memoryPackSchemas = new Map<string, MemoryPackSchema>(
  Object.entries(memoryPackSchemaConfig.files || {}).map(([path, schema]) => [normalizeDataPath(path).toLocaleLowerCase("en-US"), schema])
);
const memoryPackDirectorySchemas = new Map<string, MemoryPackSchema>(
  Object.entries(memoryPackSchemaConfig.directories || {}).map(([path, schema]) => [normalizeDataPath(path).toLocaleLowerCase("en-US"), schema])
);

function normalizeDataPath(path: string): string {
  return String(path || "").replace(/\\/g, "/").replace(/^\/+/, "").replace(/^data\//i, "").replace(/\/{2,}/g, "/");
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  if (bytes.buffer instanceof ArrayBuffer && bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength) return bytes.buffer;
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function sha256(bytes: Uint8Array): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes))));
}

async function decompressBrotli(compressed: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(decompressBrotliBytes(compressed));
}

async function decompressGzip(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("当前浏览器不支持 gzip 解压，请使用较新版本浏览器。");
  const stream = new Blob([toArrayBuffer(compressed)]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

class MemoryPackReader {
  private offset = 0;
  private view: DataView;
  private decoder = new TextDecoder("utf-8", { fatal: true });

  constructor(private bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  remaining(): number {
    return this.bytes.byteLength - this.offset;
  }

  readBytes(length: number): Uint8Array {
    if (!Number.isInteger(length) || length < 0 || length > this.remaining()) throw new Error(`MemoryPack 数据长度越界：offset=${this.offset}, need=${length}, remaining=${this.remaining()}`);
    const result = this.bytes.subarray(this.offset, this.offset + length);
    this.offset += length;
    return result;
  }

  byte(): number {
    return this.readBytes(1)[0];
  }

  bool(): boolean {
    return this.byte() !== 0;
  }

  int32(): number {
    const value = this.view.getInt32(this.offset, true);
    this.offset += 4;
    if (this.offset > this.bytes.byteLength) throw new Error("MemoryPack 数据意外结束。");
    return value;
  }

  int64(): number {
    const value = this.view.getBigInt64(this.offset, true);
    this.offset += 8;
    if (this.offset > this.bytes.byteLength) throw new Error("MemoryPack 数据意外结束。");
    return Number(value);
  }

  float64(): number {
    const value = this.view.getFloat64(this.offset, true);
    this.offset += 8;
    if (this.offset > this.bytes.byteLength) throw new Error("MemoryPack 数据意外结束。");
    return value;
  }

  string(): string | null {
    const header = this.int32();
    if (header === -1) return null;
    if (header === 0) return "";
    if (header > -1) throw new Error(`MemoryPack 字符串头无效：${header}`);
    const byteLength = ~header;
    if (byteLength < 0) throw new Error(`MemoryPack 字符串长度无效：${byteLength}`);
    this.int32();
    return this.decoder.decode(this.readBytes(byteLength));
  }

  collectionLength(): number | null {
    const length = this.int32();
    if (length === -1) return null;
    if (length < -1) throw new Error(`MemoryPack 集合长度无效：${length}`);
    return length;
  }
}

function setDecodedProperty(target: Record<string, unknown>, key: string, value: unknown): void {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
}

function decodeMemoryPackAny(reader: MemoryPackReader): unknown {
  const tag = reader.byte();
  if (tag === 0) return null;
  if (tag === 1) return false;
  if (tag === 2) return true;
  if (tag === 3) return reader.int32();
  if (tag === 4) return reader.int64();
  if (tag === 5) return reader.float64();
  if (tag === 6) return reader.string();
  if (tag === 7) {
    const length = reader.collectionLength();
    return Array.from({ length: length || 0 }, () => decodeMemoryPackAny(reader));
  }
  if (tag === 8) {
    const length = reader.int32();
    if (length < 0) throw new Error(`MemoryPack 对象长度无效：${length}`);
    const result: Record<string, unknown> = {};
    for (let index = 0; index < length; index += 1) {
      const key = reader.string();
      if (key === null) throw new Error("MemoryPack 对象键不能为 null。");
      setDecodedProperty(result, key, decodeMemoryPackAny(reader));
    }
    return result;
  }
  throw new Error(`MemoryPack 动态 JSON 标记无效：${tag}`);
}

function decodeMemoryPackValue(reader: MemoryPackReader, schema: MemoryPackSchema): unknown {
  if (schema.type === "optional") return reader.bool() ? decodeMemoryPackValue(reader, schema.inner) : null;
  if (schema.type === "union") {
    const variant = reader.byte();
    if (variant >= schema.variants.length) throw new Error(`MemoryPack 联合类型索引无效：${variant}`);
    return decodeMemoryPackValue(reader, schema.variants[variant]);
  }
  if (schema.type === "null") return null;
  if (schema.type === "bool") return reader.bool();
  if (schema.type === "int32") return reader.int32();
  if (schema.type === "int64") return reader.int64();
  if (schema.type === "float64") return reader.float64();
  if (schema.type === "string") return reader.string();
  if (schema.type === "array") {
    const length = reader.collectionLength();
    if (length === null) return null;
    return Array.from({ length }, () => decodeMemoryPackValue(reader, schema.item));
  }
  if (schema.type === "object") {
    const fieldCount = reader.byte();
    if (fieldCount === 0xff) return null;
    if (fieldCount !== schema.fields.length) throw new Error(`MemoryPack 对象字段数不匹配：配置 ${schema.fields.length}，数据 ${fieldCount}`);
    const result: Record<string, unknown> = {};
    for (const field of schema.fields) {
      if (field.optional && !reader.bool()) continue;
      setDecodedProperty(result, field.name, decodeMemoryPackValue(reader, field.schema));
    }
    return result;
  }
  if (schema.type === "map") {
    const length = reader.collectionLength();
    if (length === null) return null;
    const result: Record<string, unknown> = {};
    for (let index = 0; index < length; index += 1) {
      const key = reader.string();
      if (key === null) throw new Error("MemoryPack Map 键不能为 null。");
      setDecodedProperty(result, key, decodeMemoryPackValue(reader, schema.value));
    }
    return result;
  }
  if (schema.type === "any") return decodeMemoryPackAny(reader);
  throw new Error(`不支持的 MemoryPack 结构类型：${(schema as { type: string }).type}`);
}

function decodeMemoryPackFile(bytes: Uint8Array, schema: MemoryPackSchema): unknown {
  const reader = new MemoryPackReader(bytes);
  const value = decodeMemoryPackValue(reader, schema);
  if (reader.remaining() !== 0) throw new Error(`MemoryPack 文件存在 ${reader.remaining()} 字节尾随数据。`);
  return value;
}

function getMemoryPackSchema(path: string): MemoryPackSchema | undefined {
  const normalized = normalizeDataPath(path);
  const key = normalized.toLocaleLowerCase("en-US");
  const exact = memoryPackSchemas.get(key);
  if (exact) return exact;
  const directory = normalized.split("/", 1)[0].toLocaleLowerCase("en-US");
  return memoryPackDirectorySchemas.get(directory);
}

function decodeMemoryPackDatabase(bytes: Uint8Array): DecodedDB {
  const reader = new MemoryPackReader(bytes);
  const magic = new TextDecoder().decode(reader.readBytes(8));
  if (magic !== MEMORYPACK_DB_MAGIC) throw new Error("MemoryPack DB 文件头不正确。");
  const version = reader.int32();
  if (version !== MEMORYPACK_DB_VERSION) throw new Error(`不支持的 MemoryPack DB 版本：${version}`);
  const schemaHash = reader.string();
  if (memoryPackSchemaConfig.format !== MEMORYPACK_SCHEMA_FORMAT || memoryPackSchemaConfig.formatVersion !== MEMORYPACK_DB_VERSION || !schemaHash || schemaHash !== memoryPackSchemaConfig.schemaHash) throw new Error("MemoryPack 结构配置与 DB 不匹配，请使用同一批数据重新生成结构配置并打包前端。");
  const fileCount = reader.int32();
  if (fileCount < 0 || fileCount > 1000000) throw new Error(`MemoryPack DB 文件数量无效：${fileCount}`);

  const files = new Map<string, StoredFileContent>();
  for (let index = 0; index < fileCount; index += 1) {
    const path = reader.string();
    if (!path) throw new Error("MemoryPack DB 中存在空文件路径。");
    const normalized = normalizeDataPath(path);
    const key = normalized.toLocaleLowerCase("en-US");
    if (files.has(key)) throw new Error(`MemoryPack DB 中存在大小写冲突的路径：${path}`);
    const size = reader.int32();
    if (size < 0) throw new Error(`MemoryPack DB 文件长度无效：${path}`);
    if (!getMemoryPackSchema(normalized)) throw new Error(`源码中的 MemoryPack 结构配置缺少文件：${normalized}。请使用同一批数据重新生成结构配置并打包前端。`);
    files.set(key, reader.readBytes(size));
  }
  if (reader.remaining() !== 0) throw new Error(`MemoryPack DB 存在 ${reader.remaining()} 字节尾随数据。`);
  rawFiles = files;
  parsedFiles.clear();
  return { fileCount };
}

async function decodeDBBytes(bytes: Uint8Array, onProgress?: DataDBProgressCallback): Promise<DecodedDB> {
  reportProgress(onProgress, "verifying", 78);
  if (bytes.byteLength < DB_HEADER_SIZE) throw new Error("DB 文件长度不足。");
  const magic = new TextDecoder().decode(bytes.subarray(0, 8));
  let payload = bytes.subarray(DB_HEADER_SIZE);
  let decodedBytes: Uint8Array;

  if (magic === DB_MAGIC) {
    const method = bytes[8];
    if (bytes[9] !== 0 || bytes[10] !== 0 || bytes[11] !== 0) throw new Error("DB 文件头保留字段不正确。");
    reportProgress(onProgress, "decompressing", 88);
    if (method === DB_COMPRESSION_BROTLI) decodedBytes = await decompressBrotli(payload);
    else if (method === DB_COMPRESSION_GZIP) decodedBytes = await decompressGzip(payload);
    else throw new Error(`DB 压缩方式不受支持：${method}`);
  } else if (magic === DB_GZIP_MAGIC || magic === DB_LEGACY_MAGIC) {
    if (bytes[8] !== DB_COMPRESSION_GZIP || bytes[9] !== 0 || bytes[10] !== 0 || bytes[11] !== 0) throw new Error("该旧版数据库格式不受支持，请重新生成数据库。");
    reportProgress(onProgress, "decompressing", 88);
    decodedBytes = await decompressGzip(payload);
  } else {
    throw new Error("DB 文件头不正确，请重新生成 DB。");
  }

  reportProgress(onProgress, "indexing", 94);
  const bodyMagic = decodedBytes.byteLength >= 8 ? new TextDecoder().decode(decodedBytes.subarray(0, 8)) : "";
  if (bodyMagic === MEMORYPACK_DB_MAGIC) return decodeMemoryPackDatabase(decodedBytes);

  const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decodedBytes)) as { format: string; formatVersion: number; fileCount?: number; files: Record<string, string> };
  if (!parsed || parsed.format !== DB_FORMAT || parsed.formatVersion !== DB_FORMAT_VERSION || !parsed.files || typeof parsed.files !== "object" || Array.isArray(parsed.files)) throw new Error("DB 内容格式不正确或版本不受支持。");
  const files = new Map<string, StoredFileContent>();
  for (const [path, content] of Object.entries(parsed.files)) {
    const normalized = normalizeDataPath(path);
    if (!normalized || typeof content !== "string") throw new Error(`DB 文件条目无效：${path}`);
    const key = normalized.toLocaleLowerCase("en-US");
    if (files.has(key)) throw new Error(`DB 中存在大小写冲突的路径：${path}`);
    files.set(key, content);
  }
  if (Number.isFinite(Number(parsed.fileCount)) && Number(parsed.fileCount) !== files.size) throw new Error("DB 文件数量与 fileCount 元数据不一致。");
  rawFiles = files;
  parsedFiles.clear();
  return { fileCount: files.size, files: parsed.files };
}

function openDBStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("浏览器不支持 IndexedDB，无法持久缓存完整 DB。"));
    const request = indexedDB.open(DB_IDB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DB_IDB_STORE)) request.result.createObjectStore(DB_IDB_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("打开 DB 本地缓存失败。"));
    request.onblocked = () => reject(new Error("DB 本地缓存升级被其他页面阻塞，请关闭旧页面后重试。"));
  });
}

async function readStoredRecord(): Promise<StoredDBRecord | null> {
  const db = await openDBStorage();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(DB_IDB_STORE, "readonly").objectStore(DB_IDB_STORE).get(DB_IDB_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("读取 DB 本地缓存失败。"));
    });
  } finally { db.close(); }
}

async function writeStoredRecord(record: StoredDBRecord): Promise<void> {
  const db = await openDBStorage();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(DB_IDB_STORE, "readwrite");
      transaction.objectStore(DB_IDB_STORE).put(record, DB_IDB_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("写入 DB 本地缓存失败。"));
      transaction.onabort = () => reject(transaction.error || new Error("DB 本地缓存事务已中止。"));
    });
  } finally { db.close(); }
}

async function fetchRemoteHash(onProgress?: DataDBProgressCallback): Promise<string> {
  reportProgress(onProgress, "checking-version", 8);
  // DB.hash 是唯一版本指针：每次启动都绕过浏览器 HTTP Cache，并用 nonce 兼容中间层缓存配置错误。
  const url = `${dataUrl}/data/DB.hash?__ba_v=${Date.now()}`;
  const response = await fetch(url, { method: "GET", cache: "no-store", headers: { Accept: "text/plain" } });
  if (!response.ok) throw new Error(`获取 DB.hash 失败：HTTP ${response.status}`);
  const hash = (await response.text()).trim().replace(/^sha256:/i, "").toLowerCase();
  if (!DB_HASH_PATTERN.test(hash)) throw new Error("data/DB.hash 必须是 64 位 SHA-256 十六进制文本。");
  return hash;
}

async function fetchRemoteDB(hash: string, onProgress?: DataDBProgressCallback): Promise<Uint8Array> {
  const response = await fetch(`${dataUrl}/data/DB?v=${encodeURIComponent(hash)}`, { method: "GET", cache: "no-store" });
  if (!response.ok) throw new Error(`下载 DB 失败：HTTP ${response.status}`);
  const total = Number(response.headers.get("Content-Length")) || undefined;
  const reader = response.body?.getReader();
  let bytes: Uint8Array;
  if (!reader) {
    bytes = new Uint8Array(await response.arrayBuffer());
    reportProgress(onProgress, "downloading", 70, bytes.byteLength, total || bytes.byteLength);
  } else {
    let chunks: Uint8Array[] | null = total ? null : [];
    let buffer = total ? new Uint8Array(total) : null;
    let loaded = 0;
    reportProgress(onProgress, "downloading", 12, 0, total);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      if (buffer && loaded + value.byteLength <= buffer.byteLength) buffer.set(value, loaded);
      else {
        if (!chunks) { chunks = [buffer!.subarray(0, loaded)]; buffer = null; }
        chunks.push(value);
      }
      loaded += value.byteLength;
      const percent = total ? 12 + Math.min(58, loaded / total * 58) : 12;
      reportProgress(onProgress, "downloading", percent, loaded, total);
    }
    if (buffer) bytes = buffer.subarray(0, loaded);
    else {
      bytes = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks || []) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    }
    reportProgress(onProgress, "downloading", 70, loaded, total || loaded);
  }
  reportProgress(onProgress, "verifying", 74, bytes.byteLength, total || bytes.byteLength);
  const actualHash = await sha256(bytes);
  if (actualHash !== hash) throw new Error(`DB SHA-256 校验失败：期望 ${hash}，实际 ${actualHash}`);
  reportProgress(onProgress, "verifying", 77, bytes.byteLength, total || bytes.byteLength);
  return bytes;
}

async function activateDB(bytes: Uint8Array, hash: string, onProgress?: DataDBProgressCallback): Promise<number> {
  const parsed = await decodeDBBytes(bytes, onProgress);
  activeDBHash = hash;
  const fileCount = rawFiles.size;
  return fileCount || Number(parsed.fileCount) || Object.keys(parsed.files || {}).length;
}

async function initializeDataDBInternal(onProgress?: DataDBProgressCallback): Promise<DataDBStatus> {
  reportProgress(onProgress, "checking-cache", 2);
  let cached: StoredDBRecord | null = null;
  let cacheReadError: unknown;
  try { cached = await readStoredRecord(); }
  catch (error) { cacheReadError = error; console.warn("读取本地 Data DB 缓存失败：", error); }
  reportProgress(onProgress, "checking-version", 5);
  let remoteHash = "";
  let hashError: unknown;
  try { remoteHash = await fetchRemoteHash(onProgress); }
  catch (error) { hashError = error; console.warn("获取服务器 DB.hash 失败：", error); }

  let cachedBytes: Uint8Array | null = null;
  let cachedContentHash = "";
  let cachedRecordValid = false;
  let cachedMatchesServer = false;
  if (cached?.bytes instanceof ArrayBuffer) {
    cachedBytes = new Uint8Array(cached.bytes);
    reportProgress(onProgress, "verifying", 16);
    // 不信任 IndexedDB 中单独保存的 hash 字段：每次启动都重新对缓存的 DB 原始字节计算 SHA-256。
    cachedContentHash = await sha256(cachedBytes).catch(() => "");
    cachedRecordValid = Boolean(cachedContentHash && DB_HASH_PATTERN.test(cached.hash || "") && cachedContentHash === cached.hash.toLowerCase());
    // 关键校验：直接将本地 DB 内容计算出的 hash 与服务器 DB.hash 比较，而不是只比较缓存元数据。
    cachedMatchesServer = Boolean(remoteHash && cachedContentHash && cachedContentHash === remoteHash);
  }

  if (cachedMatchesServer && cachedBytes) {
    const fileCount = await activateDB(cachedBytes, remoteHash, onProgress);
    // 修复可能过期/损坏的缓存元数据，保存服务器当前 hash 与实际字节一致的记录。
    if (!cachedRecordValid || String(cached?.hash || "").toLowerCase() !== remoteHash) {
      try { await writeStoredRecord({ hash: remoteHash, bytes: toArrayBuffer(cachedBytes), savedAt: cached?.savedAt || Date.now() }); }
      catch (error) { console.warn("Data DB 已载入内存，但无法修复 IndexedDB 元数据：", error); }
    }
    reportProgress(onProgress, "ready", 100);
    return { hash: remoteHash, fileCount, cached: true, stale: false };
  }

  if (remoteHash) {
    try {
      const latestBytes = await fetchRemoteDB(remoteHash, onProgress);
      const fileCount = await activateDB(latestBytes, remoteHash, onProgress);
      reportProgress(onProgress, "caching", 97);
      try { await writeStoredRecord({ hash: remoteHash, bytes: latestBytes.buffer.slice(latestBytes.byteOffset, latestBytes.byteOffset + latestBytes.byteLength) as ArrayBuffer, savedAt: Date.now() }); }
      catch (error) { console.warn("Data DB 已载入内存，但写入 IndexedDB 失败：", error); }
      reportProgress(onProgress, "ready", 100);
      return { hash: remoteHash, fileCount, cached: false, stale: false };
    } catch (error) {
      console.error("更新 Data DB 失败：", error);
      // 只有本地字节与本地记录 hash 自洽时，才允许在服务器暂时不可用时回退旧缓存。
      if (cachedRecordValid && cached && cachedBytes) {
        const fileCount = await activateDB(cachedBytes, cachedContentHash, onProgress);
        console.warn(`服务器 DB 更新失败，暂时使用本地旧版 DB（${cachedContentHash}）。`, error);
        reportProgress(onProgress, "ready", 100);
        return { hash: cachedContentHash, fileCount, cached: true, stale: true };
      }
      throw error;
    }
  }

  if (cachedRecordValid && cached && cachedBytes) {
    const fileCount = await activateDB(cachedBytes, cachedContentHash, onProgress);
    console.warn("服务器版本号暂不可用，使用已缓存且通过本地 SHA-256 完整性校验的 Data DB。", hashError || cacheReadError);
    reportProgress(onProgress, "ready", 100);
    return { hash: cachedContentHash, fileCount, cached: true, stale: true };
  }
  throw new Error(`无法加载剧情数据库：服务器版本校验失败，且本地没有可用缓存。${hashError ? `\n${String((hashError as Error).message || hashError)}` : ""}${cacheReadError ? `\n${String((cacheReadError as Error).message || cacheReadError)}` : ""}`);
}

function reportProgress(callback: DataDBProgressCallback | undefined, stage: DataDBProgressStage, progress: number, loaded?: number, total?: number): void {
  if (!callback) return;
  try { callback({ stage, progress: Math.max(0, Math.min(100, Math.round(progress))), ...(Number.isFinite(loaded) ? { loaded } : {}), ...(Number.isFinite(total) ? { total } : {}) }); }
  catch (error) { console.warn("Data DB 进度回调异常：", error); }
}

/** 启动动画阶段调用：校验 DB.hash，按需下载，校验后缓存并解压到内存；进度回调提供实际下载字节数。 */
export function initializeDataDB(onProgress?: DataDBProgressCallback): Promise<DataDBStatus> {
  if (!initializePromise) initializePromise = initializeDataDBInternal(onProgress).catch(error => { initializePromise = null; throw error; });
  return initializePromise;
}

/** 从已加载的完整 DB 中读取 JSON；每个文件首次解析后会在内存中复用。 */
export function getDataDBJson<T = unknown>(path: string): T {
  if (!rawFiles.size) throw new Error("Data DB 尚未初始化，请先在启动阶段调用 initializeDataDB()。");
  const normalized = normalizeDataPath(path);
  const key = normalized.toLocaleLowerCase("en-US");
  const raw = rawFiles.get(key);
  if (raw === undefined) throw new Error(`Data DB 中不存在文件：${normalized}`);
  if (!parsedFiles.has(key)) {
    try {
      if (typeof raw === "string") parsedFiles.set(key, JSON.parse(raw));
      else {
        const schema = getMemoryPackSchema(normalized);
        if (!schema) throw new Error("缺少对应的 MemoryPack 结构配置。");
        parsedFiles.set(key, decodeMemoryPackFile(raw, schema));
      }
    } catch (error) { throw new Error(`Data DB JSON 解析失败：${normalized}；${String((error as Error)?.message || error)}`); }
  }
  return structuredClone(parsedFiles.get(key)) as T;
}

export function getDataDBStatus(): { hash: string; fileCount: number } {
  return { hash: activeDBHash, fileCount: rawFiles.size };
}
