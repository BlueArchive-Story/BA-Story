import memoryPackStructures from "./memorypack-structures.json";
import memoryPackScenarioStructures from "./memorypack-scenario-structures.json";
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
const DB_IDB_NAME = "ba-story-data-db-v2";
const DB_IDB_STORE = "records";
const DB_HASH_PATTERN = /^[a-f0-9]{64}$/i;
const DB_MANIFEST_FORMAT = "BA-STORY-DATA-MANIFEST";
const DB_MANIFEST_VERSION = 1;
const RESOURCE_BASE_URL = String(import.meta.env.VITE_BA_STORY_RESOURCE_URL || "https://res.bluearchive.help/image/ba-all-data").replace(/\/+$/, "");
const DATABASE_BASE_URL = String(import.meta.env.VITE_BA_STORY_DB_URL || `${RESOURCE_BASE_URL}/data`).replace(/\/+$/, "");

type DatabaseKind = "main" | "scenario";
type StoredDBRecord = { hash: string; bytes: ArrayBuffer; savedAt: number };
type RemoteDatabase = { file: string; sha256: string; fileCount?: number };
type RemoteManifest = { format: string; formatVersion: number; databases: Record<DatabaseKind, RemoteDatabase> };
type MemoryPackSchema =
  | { type: "null" | "bool" | "int32" | "int64" | "float64" | "string" | "any" }
  | { type: "optional"; inner: MemoryPackSchema }
  | { type: "union"; variants: MemoryPackSchema[] }
  | { type: "array"; item: MemoryPackSchema }
  | { type: "object"; fields: Array<{ name: string; schema: MemoryPackSchema; optional?: boolean }> }
  | { type: "map"; value: MemoryPackSchema };
type MemoryPackSchemaConfig = { format: string; formatVersion: number; schemaHash: string; directories: Record<string, MemoryPackSchema>; files: Record<string, MemoryPackSchema> };
type DatabaseSchemaContext = { config: MemoryPackSchemaConfig; files: Map<string, MemoryPackSchema>; directories: Map<string, MemoryPackSchema> };
type StoredFileContent = string | Uint8Array;
type CachedDatabaseState = { record: StoredDBRecord | null; bytes: Uint8Array | null; actualHash: string; recordValid: boolean };
type LoadedDatabase = { hash: string; fileCount: number; cached: boolean; stale: boolean };
type DataDBStatus = { hash: string; mainHash: string; scenarioHash: string; fileCount: number; cached: boolean; stale: boolean };
export type DataDBProgressStage = "checking-cache" | "checking-version" | "verifying" | "downloading" | "decompressing" | "indexing" | "caching" | "ready";
export type DataDBProgress = { stage: DataDBProgressStage; progress: number; loaded?: number; total?: number };
export type DataDBProgressCallback = (progress: DataDBProgress) => void;

let initializePromise: Promise<DataDBStatus> | null = null;
let activeDBHash = "";
let rawMainFiles = new Map<string, StoredFileContent>();
let rawScenarioFiles = new Map<string, StoredFileContent>();
const parsedMainFiles = new Map<string, unknown>();
const parsedScenarioFiles = new Map<string, unknown>();

function normalizeDataPath(path: string): string {
  return String(path || "").replace(/\\/g, "/").replace(/^\/+/, "").replace(/^data\//i, "").replace(/\/{2,}/g, "/");
}

function createSchemaContext(config: MemoryPackSchemaConfig): DatabaseSchemaContext {
  return {
    config,
    files: new Map(Object.entries(config.files || {}).map(([path, schema]) => [normalizeDataPath(path).toLocaleLowerCase("en-US"), schema])),
    directories: new Map(Object.entries(config.directories || {}).map(([path, schema]) => [normalizeDataPath(path).toLocaleLowerCase("en-US"), schema])),
  };
}

const schemaContexts: Record<DatabaseKind, DatabaseSchemaContext> = {
  main: createSchemaContext(memoryPackStructures as unknown as MemoryPackSchemaConfig),
  scenario: createSchemaContext(memoryPackScenarioStructures as unknown as MemoryPackSchemaConfig),
};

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

function getRemoteDatabaseUrl(filename: string): string {
  return new URL(encodeURIComponent(filename), `${DATABASE_BASE_URL}/`).href;
}

function getManifestUrl(attempt: number): string {
  const url = new URL("DB.manifest.json", `${DATABASE_BASE_URL}/`);
  url.searchParams.set("__ba_v", `${Date.now()}-${attempt}`);
  return url.href;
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
    if (this.remaining() < 4) throw new Error("MemoryPack 数据意外结束。");
    const value = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return value;
  }

  int64(): number {
    if (this.remaining() < 8) throw new Error("MemoryPack 数据意外结束。");
    let value: number;
    if (typeof this.view.getBigInt64 === "function") value = Number(this.view.getBigInt64(this.offset, true));
    else {
      const low = this.view.getUint32(this.offset, true);
      const high = this.view.getInt32(this.offset + 4, true);
      value = high * 4294967296 + low;
    }
    this.offset += 8;
    return value;
  }

  float64(): number {
    if (this.remaining() < 8) throw new Error("MemoryPack 数据意外结束。");
    const value = this.view.getFloat64(this.offset, true);
    this.offset += 8;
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

function getMemoryPackSchema(path: string, context: DatabaseSchemaContext): MemoryPackSchema | undefined {
  const normalized = normalizeDataPath(path);
  const key = normalized.toLocaleLowerCase("en-US");
  const exact = context.files.get(key);
  if (exact) return exact;
  const directory = normalized.split("/", 1)[0].toLocaleLowerCase("en-US");
  return context.directories.get(directory);
}

function validateDatabasePath(path: string, kind: DatabaseKind): string {
  const normalized = normalizeDataPath(path);
  const isScenario = normalized.toLocaleLowerCase("en-US").startsWith("scenarioscript/");
  if (!normalized || (kind === "scenario" && !isScenario) || (kind === "main" && isScenario)) throw new Error(`数据库文件路径与数据库类型不匹配：${normalized}`);
  return normalized;
}

function decodeMemoryPackDatabase(bytes: Uint8Array, context: DatabaseSchemaContext, kind: DatabaseKind): Map<string, StoredFileContent> {
  const reader = new MemoryPackReader(bytes);
  const magic = new TextDecoder().decode(reader.readBytes(8));
  if (magic !== MEMORYPACK_DB_MAGIC) throw new Error("MemoryPack DB 文件头不正确。");
  const version = reader.int32();
  if (version !== MEMORYPACK_DB_VERSION) throw new Error(`不支持的 MemoryPack DB 版本：${version}`);
  const schemaHash = reader.string();
  if (context.config.format !== MEMORYPACK_SCHEMA_FORMAT || context.config.formatVersion !== MEMORYPACK_DB_VERSION || !schemaHash || schemaHash !== context.config.schemaHash) throw new Error("MemoryPack 结构配置与 DB 不匹配，请使用同一批数据重新生成结构配置并打包前端。");
  const fileCount = reader.int32();
  if (fileCount < 0 || fileCount > 1000000) throw new Error(`MemoryPack DB 文件数量无效：${fileCount}`);

  const files = new Map<string, StoredFileContent>();
  for (let index = 0; index < fileCount; index += 1) {
    const path = reader.string();
    if (!path) throw new Error("MemoryPack DB 中存在空文件路径。");
    const normalized = validateDatabasePath(path, kind);
    const key = normalized.toLocaleLowerCase("en-US");
    if (files.has(key)) throw new Error(`MemoryPack DB 中存在大小写冲突的路径：${path}`);
    const size = reader.int32();
    if (size < 0) throw new Error(`MemoryPack DB 文件长度无效：${path}`);
    if (!getMemoryPackSchema(normalized, context)) throw new Error(`源码中的 MemoryPack 结构配置缺少文件：${normalized}。请使用同一批数据重新生成结构配置并打包前端。`);
    files.set(key, reader.readBytes(size));
  }
  if (reader.remaining() !== 0) throw new Error(`MemoryPack DB 存在 ${reader.remaining()} 字节尾随数据。`);
  return files;
}

async function decodeDBBytes(bytes: Uint8Array, kind: DatabaseKind, expectedFileCount?: number, onProgress?: DataDBProgressCallback): Promise<Map<string, StoredFileContent>> {
  reportProgress(onProgress, "verifying", 78);
  if (bytes.byteLength < DB_HEADER_SIZE) throw new Error("DB 文件长度不足。");
  const magic = new TextDecoder().decode(bytes.subarray(0, 8));
  const payload = bytes.subarray(DB_HEADER_SIZE);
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
  let files: Map<string, StoredFileContent>;
  if (bodyMagic === MEMORYPACK_DB_MAGIC) {
    files = decodeMemoryPackDatabase(decodedBytes, schemaContexts[kind], kind);
  } else {
    const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decodedBytes)) as { format: string; formatVersion: number; fileCount?: number; files: Record<string, string> };
    if (!parsed || parsed.format !== DB_FORMAT || parsed.formatVersion !== DB_FORMAT_VERSION || !parsed.files || typeof parsed.files !== "object" || Array.isArray(parsed.files)) throw new Error("DB 内容格式不正确或版本不受支持。");
    files = new Map<string, StoredFileContent>();
    for (const [path, content] of Object.entries(parsed.files)) {
      const normalized = validateDatabasePath(path, kind);
      if (typeof content !== "string") throw new Error(`DB 文件条目无效：${path}`);
      const key = normalized.toLocaleLowerCase("en-US");
      if (files.has(key)) throw new Error(`DB 中存在大小写冲突的路径：${path}`);
      files.set(key, content);
    }
    if (Number.isFinite(Number(parsed.fileCount)) && Number(parsed.fileCount) !== files.size) throw new Error("DB 文件数量与 fileCount 元数据不一致。");
  }

  if (files.size === 0) throw new Error(`${kind === "scenario" ? "ScenarioScript" : "普通 JSON"} 数据库为空，没有可用资源。`);
  if (expectedFileCount !== undefined && files.size !== expectedFileCount) throw new Error(`数据库文件数量不匹配：服务器清单为 ${expectedFileCount}，实际为 ${files.size}。`);
  return files;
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

async function readStoredRecord(kind: DatabaseKind): Promise<StoredDBRecord | null> {
  const db = await openDBStorage();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(DB_IDB_STORE, "readonly").objectStore(DB_IDB_STORE).get(kind);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error(`读取 ${kind} DB 本地缓存失败。`));
    });
  } finally { db.close(); }
}

async function writeStoredRecord(kind: DatabaseKind, record: StoredDBRecord): Promise<void> {
  const db = await openDBStorage();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(DB_IDB_STORE, "readwrite");
      transaction.objectStore(DB_IDB_STORE).put(record, kind);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error(`写入 ${kind} DB 本地缓存失败。`));
      transaction.onabort = () => reject(transaction.error || new Error(`${kind} DB 本地缓存事务已中止。`));
    });
  } finally { db.close(); }
}

async function prepareCachedState(record: StoredDBRecord | null): Promise<CachedDatabaseState> {
  if (!record || !(record.bytes instanceof ArrayBuffer)) return { record, bytes: null, actualHash: "", recordValid: false };
  const bytes = new Uint8Array(record.bytes);
  const actualHash = await sha256(bytes).catch(() => "");
  const recordValid = Boolean(actualHash && DB_HASH_PATTERN.test(record.hash || "") && actualHash === record.hash.toLowerCase());
  return { record, bytes, actualHash, recordValid };
}

async function fetchRemoteManifest(onProgress?: DataDBProgressCallback): Promise<RemoteManifest> {
  const maxAttempts = 3;
  const requestTimeoutMs = 30000;
  const retryDelays = [1500, 3000];
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    reportProgress(onProgress, "checking-version", 8);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
    try {
      const url = getManifestUrl(attempt);
      const response = await fetch(url, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(`获取 DB.manifest.json 失败：HTTP ${response.status} ${response.statusText || ""}${detail ? `\n${detail.slice(0, 2000)}` : ""}`.trim());
      }

      const text = await response.text();
      let manifest: RemoteManifest;
      try { manifest = JSON.parse(text) as RemoteManifest; }
      catch (error) { throw new Error(`DB.manifest.json 解析失败：${String((error as Error)?.message || error)}`); }

      if (!manifest || manifest.format !== DB_MANIFEST_FORMAT || manifest.formatVersion !== DB_MANIFEST_VERSION || !manifest.databases) throw new Error("DB.manifest.json 格式不正确或版本不受支持。");
      const expectedFiles: Record<DatabaseKind, string> = { main: "DB", scenario: "ScenarioScript.DB" };
      for (const kind of ["main", "scenario"] as const) {
        const entry = manifest.databases[kind];
        const hasFileCount = entry?.fileCount !== undefined;
        if (!entry || entry.file !== expectedFiles[kind] || entry.encoding !== undefined || !DB_HASH_PATTERN.test(String(entry.sha256 || "")) || (hasFileCount && (!Number.isInteger(entry.fileCount) || Number(entry.fileCount) <= 0))) throw new Error(`DB.manifest.json 中的 ${kind} 数据库描述无效。`);
      }
      return manifest;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) await new Promise(resolve => setTimeout(resolve, retryDelays[attempt - 1]));
    } finally {
      clearTimeout(timeout);
    }
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError || "未知网络错误");
  if (lastError instanceof DOMException && lastError.name === "AbortError") throw new Error(`等待 DB.manifest.json 超时（单次最多 ${requestTimeoutMs / 1000} 秒），已重试 ${maxAttempts} 次。${message}`);
  throw new Error(`DB.manifest.json 加载失败，已重试 ${maxAttempts} 次：${message}`);
}

function reportProgress(callback: DataDBProgressCallback | undefined, stage: DataDBProgressStage, progress: number, loaded?: number, total?: number): void {
  if (!callback) return;
  try { callback({ stage, progress: Math.max(0, Math.min(100, Math.round(progress))), ...(Number.isFinite(loaded) ? { loaded } : {}), ...(Number.isFinite(total) ? { total } : {}) }); }
  catch (error) { console.warn("Data DB 进度回调异常：", error); }
}

function createScopedProgress(kind: DatabaseKind, callback?: DataDBProgressCallback): DataDBProgressCallback {
  const start = kind === "main" ? 6 : 51;
  return progress => reportProgress(callback, progress.stage, start + progress.progress * 0.44, progress.loaded, progress.total);
}

async function fetchRemoteDB(entry: RemoteDatabase, onProgress?: DataDBProgressCallback): Promise<Uint8Array> {
  const resourceUrl = getRemoteDatabaseUrl(entry.file);
  const requestUrl = new URL(resourceUrl);
  requestUrl.searchParams.set("v", entry.sha256);
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timeout = setTimeout(() => controller?.abort(), 180000);
  try {
    const response = await fetch(requestUrl.href, { method: "GET", cache: "no-store", ...(controller ? { signal: controller.signal } : {}) });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`下载 ${entry.file} 失败：HTTP ${response.status}${detail ? `\n${detail.slice(0, 2000)}` : ""}`);
    }
    const total = Number(response.headers.get("Content-Length")) || undefined;
    let bytes: Uint8Array;
    const reader = response.body?.getReader();
    if (!reader) {
      bytes = new Uint8Array(await response.arrayBuffer());
      reportProgress(onProgress, "downloading", 70, bytes.byteLength, total || bytes.byteLength);
    } else {
      const chunks: Uint8Array[] = [];
      let loaded = 0;
      reportProgress(onProgress, "downloading", 12, 0, total);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        chunks.push(value);
        loaded += value.byteLength;
        const progress = total ? 12 + Math.min(58, loaded / total * 58) : 12;
        reportProgress(onProgress, "downloading", progress, loaded, total);
      }
      bytes = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      reportProgress(onProgress, "downloading", 70, loaded, total || loaded);
    }
    reportProgress(onProgress, "verifying", 74, bytes.byteLength, total || bytes.byteLength);
    const actualHash = await sha256(bytes);
    if (actualHash !== entry.sha256.toLowerCase()) throw new Error(`${entry.file} SHA-256 校验失败：期望 ${entry.sha256}，实际 ${actualHash}`);
    reportProgress(onProgress, "verifying", 77, bytes.byteLength, total || bytes.byteLength);
    return bytes;
  } catch (error) {
    const detail = String((error as Error)?.message || error);
    console.error("[资源加载失败]", { url: requestUrl.href, source: "Data DB download", reason: detail });
    if (controller?.signal.aborted) throw new Error(`下载 ${entry.file} 超时（单次最多 180 秒），请检查网络后重试。`);
    throw new Error(`下载 ${entry.file} 失败；资源 URL: ${requestUrl.href}；${detail}`);
  } finally { clearTimeout(timeout); }
}
function installDatabase(kind: DatabaseKind, files: Map<string, StoredFileContent>): void {
  if (kind === "main") {
    rawMainFiles = files;
    parsedMainFiles.clear();
  } else {
    rawScenarioFiles = files;
    parsedScenarioFiles.clear();
  }
}

async function persistDatabase(kind: DatabaseKind, bytes: Uint8Array, hash: string): Promise<void> {
  try {
    await writeStoredRecord(kind, {
      hash,
      bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      savedAt: Date.now(),
    });
  } catch (error) {
    console.warn(`${kind} Data DB 已载入内存，但写入 IndexedDB 失败：`, error);
  }
}

async function loadDatabase(kind: DatabaseKind, entry: RemoteDatabase | null, cached: CachedDatabaseState, manifestError: unknown, onProgress?: DataDBProgressCallback): Promise<LoadedDatabase> {
  const progress = createScopedProgress(kind, onProgress);
  if (entry && cached.bytes && cached.actualHash === entry.sha256.toLowerCase()) {
    try {
      progress({ stage: "verifying", progress: 48 });
      const files = await decodeDBBytes(cached.bytes, kind, entry.fileCount, progress);
      installDatabase(kind, files);
      if (!cached.recordValid || cached.record?.hash.toLowerCase() !== entry.sha256.toLowerCase()) await persistDatabase(kind, cached.bytes, entry.sha256);
      return { hash: entry.sha256, fileCount: files.size, cached: true, stale: false };
    } catch (error) {
      console.warn(`${kind} 本地 DB 与服务器哈希一致，但内容解析失败，将重新下载：`, error);
    }
  }

  if (entry) {
    try {
      progress({ stage: "downloading", progress: 8, loaded: 0 });
      const bytes = await fetchRemoteDB(entry, progress);
      const files = await decodeDBBytes(bytes, kind, entry.fileCount, progress);
      installDatabase(kind, files);
      progress({ stage: "caching", progress: 97 });
      await persistDatabase(kind, bytes, entry.sha256);
      return { hash: entry.sha256, fileCount: files.size, cached: false, stale: false };
    } catch (error) {
      if (cached.recordValid && cached.bytes) {
        try {
          const files = await decodeDBBytes(cached.bytes, kind, undefined, progress);
          installDatabase(kind, files);
          console.warn(`服务器 ${kind} DB 更新失败，暂时使用本地旧版 DB（${cached.actualHash}）。`, error);
          return { hash: cached.actualHash, fileCount: files.size, cached: true, stale: true };
        } catch (cacheError) {
          console.warn(`${kind} 本地旧版 DB 也无法使用：`, cacheError);
        }
      }
      throw error;
    }
  }

  if (cached.recordValid && cached.bytes) {
    const files = await decodeDBBytes(cached.bytes, kind, undefined, progress);
    installDatabase(kind, files);
    console.warn(`服务器数据库清单暂不可用，使用本地 ${kind} DB。`, manifestError);
    return { hash: cached.actualHash, fileCount: files.size, cached: true, stale: true };
  }

  throw new Error(`无法加载 ${kind === "scenario" ? "ScenarioScript" : "普通 JSON"} 数据库：服务器清单不可用，且本地没有可用缓存。${manifestError ? `\n${String((manifestError as Error)?.message || manifestError)}` : ""}`);
}

async function initializeDataDBInternal(onProgress?: DataDBProgressCallback): Promise<DataDBStatus> {
  reportProgress(onProgress, "checking-cache", 2);
  const cacheResults = await Promise.all((["main", "scenario"] as const).map(async kind => {
    try { return [kind, await readStoredRecord(kind)] as const; }
    catch (error) { console.warn(`读取本地 ${kind} Data DB 缓存失败：`, error); return [kind, null] as const; }
  }));
  const records = Object.fromEntries(cacheResults) as Record<DatabaseKind, StoredDBRecord | null>;

  reportProgress(onProgress, "checking-version", 5);
  let manifest: RemoteManifest | null = null;
  let manifestError: unknown;
  try { manifest = await fetchRemoteManifest(onProgress); }
  catch (error) { manifestError = error; console.warn("获取服务器 Data DB 清单失败：", error); }

  reportProgress(onProgress, "verifying", 10);
  const cachedStates = await Promise.all((["main", "scenario"] as const).map(async kind => [kind, await prepareCachedState(records[kind])] as const));
  const cached = Object.fromEntries(cachedStates) as Record<DatabaseKind, CachedDatabaseState>;

  const main = await loadDatabase("main", manifest?.databases.main || null, cached.main, manifestError, onProgress);
  const scenario = await loadDatabase("scenario", manifest?.databases.scenario || null, cached.scenario, manifestError, onProgress);
  const fileCount = main.fileCount + scenario.fileCount;
  if (rawMainFiles.size === 0 || rawScenarioFiles.size === 0 || fileCount === 0) throw new Error("数据库校验完成，但没有可用资源文件，已阻止启动。");

  activeDBHash = `${main.hash}:${scenario.hash}`;
  reportProgress(onProgress, "ready", 100);
  return {
    hash: activeDBHash,
    mainHash: main.hash,
    scenarioHash: scenario.hash,
    fileCount,
    cached: main.cached && scenario.cached,
    stale: main.stale || scenario.stale,
  };
}

export function initializeDataDB(onProgress?: DataDBProgressCallback): Promise<DataDBStatus> {
  if (!initializePromise) initializePromise = initializeDataDBInternal(onProgress).catch(error => { initializePromise = null; throw error; });
  return initializePromise;
}

export function getDataDBJson<T = unknown>(path: string): T {
  const normalized = normalizeDataPath(path);
  const isScenario = normalized.toLocaleLowerCase("en-US").startsWith("scenarioscript/");
  const key = normalized.toLocaleLowerCase("en-US");
  const rawFiles = isScenario ? rawScenarioFiles : rawMainFiles;
  const parsedFiles = isScenario ? parsedScenarioFiles : parsedMainFiles;
  if (!rawMainFiles.size || !rawScenarioFiles.size) throw new Error("Data DB 尚未完整初始化，请先在启动阶段调用 initializeDataDB()。");
  const raw = rawFiles.get(key);
  if (raw === undefined) throw new Error(`Data DB 中不存在文件：${normalized}`);
  if (!parsedFiles.has(key)) {
    try {
      if (typeof raw === "string") parsedFiles.set(key, JSON.parse(raw));
      else {
        const schema = getMemoryPackSchema(normalized, schemaContexts[isScenario ? "scenario" : "main"]);
        if (!schema) throw new Error("缺少对应的 MemoryPack 结构配置。");
        const reader = new MemoryPackReader(raw);
        const value = decodeMemoryPackValue(reader, schema);
        if (reader.remaining() !== 0) throw new Error(`MemoryPack 文件存在 ${reader.remaining()} 字节尾随数据。`);
        parsedFiles.set(key, value);
      }
    } catch (error) {
      throw new Error(`Data DB JSON 解析失败：${normalized}；${String((error as Error)?.message || error)}`);
    }
  }
  const value = parsedFiles.get(key);
  if (typeof structuredClone === "function") return structuredClone(value) as T;
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getDataDBStatus(): { hash: string; fileCount: number } {
  return { hash: activeDBHash, fileCount: rawMainFiles.size + rawScenarioFiles.size };
}
