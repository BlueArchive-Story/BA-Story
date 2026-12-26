const memory = new Map();
function nativeStorage() {
  try { return typeof window !== "undefined" ? window.localStorage : null; }
  catch { return null; }
}
export const safeStorage = {
  getItem(key) {
    try { const value = nativeStorage()?.getItem(String(key)); return value == null ? (memory.has(String(key)) ? memory.get(String(key)) : null) : value; }
    catch { return memory.has(String(key)) ? memory.get(String(key)) : null; }
  },
  setItem(key, value) {
    const name = String(key), content = String(value);
    memory.set(name, content);
    try { nativeStorage()?.setItem(name, content); } catch {}
  },
  removeItem(key) {
    const name = String(key);
    memory.delete(name);
    try { nativeStorage()?.removeItem(name); } catch {}
  },
};
export function readStorageObject(key) {
  try { const value = JSON.parse(safeStorage.getItem(key) || "{}"); return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
  catch { return {}; }
}
