// 固定由唯一 HTML 入口加载阅读器样式，避免动态路由 CSS 在生产环境注入失败。
import "./modules/story-reader/styles.css";
import "./shared/browser-compat.js";

// 按访问路径选择独立页面入口：/docs 文档、/read 便携剧情阅读器，其余路径进入剧情主页。
// Service Worker 注册与持久存储申请放到后台执行，不能阻塞页面启动。
const workerReady = window.__BA_STORY_SW_READY__;
if (workerReady) void workerReady.then((controlled) => {
  if (!controlled) console.warn("资源缓存未接管当前页面；请确认站点使用 HTTPS 或 localhost。");
}).catch((error) => console.warn("资源缓存初始化失败：", error));
try { const persist = navigator.storage && navigator.storage.persist; if (typeof persist === "function") void persist.call(navigator.storage).catch(() => {}); } catch {}

const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
const entryName = currentPath === "/docs" ? "文档页面" : currentPath === "/read" ? "便携剧情阅读器" : "剧情主页";
window.__BA_STORY_DIAGNOSTICS__?.setPhase?.(`正在加载${entryName}模块`);
const loadEntry = currentPath === "/docs" ? import("./modules/docs-page/main.jsx") : currentPath === "/read" ? import("./modules/story-reader/main.jsx") : import("./modules/story-page/main.jsx");
void loadEntry.catch((error) => {
  console.error("应用入口加载失败：", error);
  if (window.__BA_STORY_DIAGNOSTICS__?.showError) { window.__BA_STORY_DIAGNOSTICS__.showError("页面入口模块加载失败", error, { page: entryName, path: currentPath }); return; }
  const root = document.getElementById("root") || document.body.appendChild(document.createElement("div"));
  while (root.firstChild) root.removeChild(root.firstChild);
  const panel = document.createElement("div");
  const message = document.createElement("p");
  message.textContent = `应用入口加载失败：${String(error && error.message || error)}`;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "重新加载";
  retry.addEventListener("click", () => location.reload());
  panel.appendChild(message);
  panel.appendChild(retry);
  root.appendChild(panel);
  Object.assign(root.style, { minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", boxSizing: "border-box", color: "#a11", fontFamily: "sans-serif", textAlign: "center" });
  Object.assign(retry.style, { padding: "10px 20px", border: "0", borderRadius: "8px", background: "#344f7e", color: "#fff" });
});
