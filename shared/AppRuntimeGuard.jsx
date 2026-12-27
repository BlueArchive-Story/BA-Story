import React, { useLayoutEffect } from "react";

/** 在 React 首次提交后通知独立启动监控：入口模块已成功执行。 */
export function StartupReadySignal() {
  useLayoutEffect(() => { window.__BA_STORY_DIAGNOSTICS__?.markAppReady?.(); }, []);
  return null;
}

/** 捕获 React 渲染阶段异常，并交由 index.html 中的独立诊断层展示。 */
export class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) {
    console.error(`${this.props.label || "页面"}渲染失败：`, error, info);
    window.__BA_STORY_DIAGNOSTICS__?.showError?.("页面组件渲染失败", error, { page: this.props.label || "unknown", componentStack: info?.componentStack || "" });
  }
  render() {
    if (!this.state.error) return this.props.children;
    if (window.__BA_STORY_DIAGNOSTICS__?.showError) return null;
    return <main role="alert" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, boxSizing: "border-box", background: "#fff", color: "#344f7e", fontFamily: "-apple-system,BlinkMacSystemFont,sans-serif" }}><div style={{ maxWidth: 640 }}><h1>页面暂时无法显示</h1><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{String(this.state.error?.stack || this.state.error?.message || this.state.error)}</pre><button type="button" onClick={() => window.location.reload()}>重新加载</button></div></main>;
  }
}
