import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, ChevronDown, ChevronRight, FileText, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { MarkdownContent } from "./components/MarkdownContent.jsx";
import Overview from "../../README.md?raw";
const navigation = [
  {
    id: "about",
    title: "关于本站",
    items: [
      { id: "overview", title: "关于", content: Overview },
      { id: "changelog", title: "更新日志", file: "Changelog.md" }
    ]
  },
  {
    id: "deployment",
    title: "自主部署",
    items: [
      { id: "development", title: "基础开发", file: "Base.md" },
      { id: "database", title: "DB部署", file: "DB_Build_Instructions.md" }
    ]
  }
];

function findDocument(id) {
  for (const group of navigation) {
    const document = group.items.find(item => item.id === id);
    if (document) return { ...document, groupTitle: group.title };
  }
  return { ...navigation[0].items[0], groupTitle: navigation[0].title };
}

async function readDocument(document) {
  if (typeof document.content === "string") return document.content;
  const source = `/docs/${encodeURIComponent(document.file)}`;
  const response = await fetch(source, { cache: "no-store" });
  if (!response.ok) throw new Error(`无法加载 ${document.file}（HTTP ${response.status}）。请确认文件位于 public/docs/${document.file}，并已重新部署。`);
  const content = await response.text();
  if (/^\s*<!doctype html|^\s*<html[\s>]/i.test(content)) throw new Error(`无法加载 ${document.file}：服务器返回了 HTML 页面而不是 Markdown 文件，请检查 public/docs/ 路径。`);
  return content;
}

export function DocsApp() {
  const [activeDocumentId, setActiveDocumentId] = useState("overview");
  const [expandedGroups, setExpandedGroups] = useState({ about: true, deployment: false });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [documentContent, setDocumentContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const activeDocument = useMemo(() => findDocument(activeDocumentId), [activeDocumentId]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 860px)");
    const syncSidebar = () => setSidebarOpen(!media.matches);
    syncSidebar();
    media.addEventListener?.("change", syncSidebar);
    return () => media.removeEventListener?.("change", syncSidebar);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    readDocument(activeDocument).then(content => {
      if (cancelled) return;
      setDocumentContent(content);
      setLoading(false);
    }).catch(error => {
      if (cancelled) return;
      setDocumentContent("");
      setLoadError(error?.message || "文档加载失败，请稍后重试。");
      setLoading(false);
    });
    document.title = "开发文档 - 蔚蓝档案剧情站";
    window.scrollTo({ top: 0, behavior: "auto" });
    return () => { cancelled = true; };
  }, [activeDocument]);

  const toggleGroup = (groupId) => setExpandedGroups(current => ({ ...current, [groupId]: !current[groupId] }));
  const selectDocument = (documentId) => {
    setActiveDocumentId(documentId);
    if (window.matchMedia("(max-width: 860px)").matches) setSidebarOpen(false);
  };

  return (
    <div className={`docs-app ${sidebarOpen ? "docs-sidebar-open" : "docs-sidebar-closed"}`}>
      {sidebarOpen && <button type="button" className="docs-backdrop" aria-label="关闭导航" onClick={() => setSidebarOpen(false)} />}
      <aside className="docs-sidebar" aria-label="文档导航">
        <div className="docs-brand" aria-label="蔚蓝档案剧情站开发文档">
          <span className="docs-brand-mark"><BookOpen size={20} strokeWidth={2.2} /></span>
          <span className="docs-brand-copy"><strong>开发文档</strong><small>蔚蓝档案剧情站</small></span>
        </div>
        <div className="docs-sidebar-caption">文档目录</div>
        <nav className="docs-navigation">
          {navigation.map(group => {
            const expanded = Boolean(expandedGroups[group.id]);
            return (
              <section className="docs-nav-group" key={group.id}>
                <button type="button" className={`docs-nav-group-button ${expanded ? "is-expanded" : ""}`} onClick={() => toggleGroup(group.id)} aria-expanded={expanded}>
                  <span>{group.title}</span>
                  {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>
                {expanded && <div className="docs-nav-items">{group.items.map(item => (
                  <button type="button" key={item.id} className={`docs-nav-item ${activeDocumentId === item.id ? "is-active" : ""}`} onClick={() => selectDocument(item.id)} aria-current={activeDocumentId === item.id ? "page" : undefined}>
                    <FileText size={15} strokeWidth={1.8} /><span>{item.title}</span>
                  </button>
                ))}</div>}
              </section>
            );
          })}
        </nav>
      </aside>

      <main className="docs-main">
        <header className="docs-topbar">
          <button type="button" className="docs-menu-button" onClick={() => setSidebarOpen(open => !open)} aria-label={sidebarOpen ? "收起侧边栏" : "展开侧边栏"} title={sidebarOpen ? "收起侧边栏" : "展开侧边栏"}>
            {sidebarOpen ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
          </button>
          <div className="docs-topbar-divider" />
          <span className="docs-topbar-section">{activeDocument.groupTitle}</span>
          <ChevronRight size={14} className="docs-topbar-chevron" />
          <span className="docs-topbar-current">{activeDocument.title}</span>
        </header>

        <article className="docs-article" key={activeDocument.id}>
          <div className="docs-article-heading">
            <div className="docs-eyebrow">{activeDocument.groupTitle}</div>
            <h1>{activeDocument.title}</h1>
          </div>
          {loading ? <div className="docs-message"><span className="docs-loading-indicator" />正在加载文档…</div> : loadError ? (
            <div className="docs-error"><strong>文档暂时无法显示</strong><p>{loadError}</p><p className="docs-error-hint">请将对应的 Markdown 文件放在项目的 public/docs/ 目录，并确认已随站点重新部署。</p></div>
          ) : <MarkdownContent content={documentContent} />}
        </article>
      </main>
    </div>
  );
}
