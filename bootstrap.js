// 按访问路径选择独立页面入口：/docs 文档、/read 便携剧情阅读器，其余路径进入剧情主页。
// Service Worker 注册与持久存储申请放到后台执行，不能阻塞页面启动。
const workerReady = window.__BA_STORY_SW_READY__;
if (workerReady) void workerReady.then((controlled) => {
  if (!controlled) console.warn("资源缓存未接管当前页面；请确认站点使用 HTTPS 或 localhost。");
}).catch((error) => console.warn("资源缓存初始化失败：", error));
try { void navigator.storage?.persist?.()?.catch(() => {}); } catch {}

const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
const loadEntry = currentPath === "/docs" ? import("./modules/docs-page/main.jsx") : currentPath === "/read" ? import("./modules/story-reader/main.jsx") : import("./modules/story-page/main.jsx");
void loadEntry.catch((error) => {
  console.error("应用入口加载失败：", error);
  const root = document.getElementById("root") || document.body.appendChild(document.createElement("div"));
  root.textContent = `应用入口加载失败：${String(error?.message || error)}`;
  Object.assign(root.style, { minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", boxSizing: "border-box", color: "#a11", fontFamily: "sans-serif" });
});
