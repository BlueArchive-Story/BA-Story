/** Lightweight runtime fallbacks for older Safari / embedded WebKit. */
const root = typeof window !== "undefined" ? window : null;
if (typeof String.prototype.replaceAll !== "function") {
  Object.defineProperty(String.prototype, "replaceAll", { configurable: true, writable: true, value: function(search, replacement) {
    const source = String(this);
    if (search instanceof RegExp) {
      if (!search.global) throw new TypeError("replaceAll requires a global RegExp");
      return source.replace(search, replacement);
    }
    return source.split(String(search)).join(replacement);
  } });
}
if (typeof Array.prototype.at !== "function") {
  Object.defineProperty(Array.prototype, "at", { configurable: true, writable: true, value: function(index) {
    const length = this.length >>> 0;
    const offset = Number(index) || 0;
    const position = offset < 0 ? length + Math.trunc(offset) : Math.trunc(offset);
    return position < 0 || position >= length ? undefined : this[position];
  } });
}
if (typeof Object.hasOwn !== "function") {
  Object.defineProperty(Object, "hasOwn", { configurable: true, writable: true, value: (object, property) => Object.prototype.hasOwnProperty.call(Object(object), property) });
}
if (typeof Object.fromEntries !== "function") {
  Object.defineProperty(Object, "fromEntries", { configurable: true, writable: true, value: function(entries) {
    const result = {};
    for (const entry of entries) {
      if (!entry || entry.length < 2) throw new TypeError("Iterator value is not an entry object");
      Object.defineProperty(result, entry[0], { configurable: true, enumerable: true, writable: true, value: entry[1] });
    }
    return result;
  } });
}
if (typeof Array.prototype.flat !== "function") {
  Object.defineProperty(Array.prototype, "flat", { configurable: true, writable: true, value: function(depth = 1) {
    const flatten = (items, level) => {
      const result = [];
      for (let index = 0; index < items.length; index++) {
        if (!(index in items)) continue;
        const value = items[index];
        if (level > 0 && Array.isArray(value)) result.push(...flatten(value, level - 1));
        else result.push(value);
      }
      return result;
    };
    const level = Number(depth);
    return flatten(this, Number.isNaN(level) ? 0 : Math.max(0, Math.floor(level)));
  } });
}
if (typeof Array.prototype.flatMap !== "function") {
  Object.defineProperty(Array.prototype, "flatMap", { configurable: true, writable: true, value: function(callback, thisArg) {
    return Array.prototype.map.call(this, callback, thisArg).flat(1);
  } });
}
if (typeof String.prototype.matchAll !== "function") {
  Object.defineProperty(String.prototype, "matchAll", { configurable: true, writable: true, value: function(regexp) {
    const expression = regexp instanceof RegExp ? new RegExp(regexp.source, regexp.flags) : new RegExp(String(regexp), "g");
    if (!expression.global) throw new TypeError("String.prototype.matchAll requires a global RegExp");
    const source = String(this), matches = [];
    let match;
    while ((match = expression.exec(source)) !== null) {
      matches.push(match);
      if (match[0] === "") expression.lastIndex++;
    }
    return matches[Symbol.iterator]();
  } });
}
if (typeof Promise.allSettled !== "function") {
  Promise.allSettled = function(items) {
    return Promise.all(Array.from(items, item => Promise.resolve(item).then(value => ({ status: "fulfilled", value }), reason => ({ status: "rejected", reason }))));
  };
}
if (root && typeof root.matchMedia === "function") {
  try {
    const media = root.matchMedia("all");
    if (media && typeof media.addEventListener !== "function" && typeof media.addListener === "function") {
      const originalMatchMedia = root.matchMedia.bind(root);
      root.matchMedia = query => {
        const result = originalMatchMedia(query);
        if (result && typeof result.addEventListener !== "function") {
          result.addEventListener = (type, listener) => { if (type === "change") result.addListener(listener); };
          result.removeEventListener = (type, listener) => { if (type === "change") result.removeListener(listener); };
        }
        return result;
      };
    }
  } catch {}
}
