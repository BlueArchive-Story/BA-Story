/**
 * Shared top-bar resource state. API responses can update any subset of fields
 * through updateResourceData(); subscribers (including Header) refresh automatically.
 */
const RESOURCE_KEYS = ["stamina", "maxStamina", "gold", "diamond"];
const initialResourceData = Object.freeze({ stamina: 0, maxStamina: 0, gold: 0, diamond: 0 });
let resourceData = initialResourceData;
const listeners = new Set();

export function getResourceData() { return resourceData; }
export function subscribeResourceData(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function updateResourceData(patch = {}) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new TypeError("updateResourceData expects an object patch.");
  const next = { ...resourceData };
  for (const key of RESOURCE_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
    const value = patch[key];
    if (value === "" || value === null || value === undefined) continue;
    const numericValue = Number(value);
    if (Number.isFinite(numericValue)) next[key] = numericValue;
  }
  if (RESOURCE_KEYS.some((key) => next[key] !== resourceData[key])) {
    resourceData = Object.freeze(next);
    listeners.forEach((listener) => listener());
  }
  return resourceData;
}
export function resetResourceData() {
  if (RESOURCE_KEYS.some((key) => resourceData[key] !== initialResourceData[key])) {
    resourceData = initialResourceData;
    listeners.forEach((listener) => listener());
  }
  return resourceData;
}
