import React from "react";
import { createRoot } from "react-dom/client";
import { DocsApp } from "./App.jsx";
import { AppErrorBoundary, StartupReadySignal } from "../../shared/AppRuntimeGuard.jsx";
import "./styles.css";

const rootElement = document.getElementById("root");
if (rootElement) createRoot(rootElement).render(<><StartupReadySignal /><AppErrorBoundary label="文档页面"><DocsApp /></AppErrorBoundary></>);
