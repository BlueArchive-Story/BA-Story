import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AppErrorBoundary, StartupReadySignal } from "../../shared/AppRuntimeGuard.jsx";
import "./styles.css";

const rootElement = document.getElementById("root");
if (rootElement) createRoot(rootElement).render(<><StartupReadySignal /><AppErrorBoundary label="剧情主页"><App /></AppErrorBoundary></>);
