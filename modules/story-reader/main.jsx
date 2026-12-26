import React from "react";
import { createRoot } from "react-dom/client";
import { ReaderApp } from "./components/ReaderApp.jsx";
import { AppErrorBoundary, StartupReadySignal } from "../../shared/AppRuntimeGuard.jsx";
import "./styles.css";

const rootElement = document.getElementById("root");
if (rootElement) createRoot(rootElement).render(<><StartupReadySignal /><AppErrorBoundary label="便携剧情阅读器"><ReaderApp /></AppErrorBoundary></>);
