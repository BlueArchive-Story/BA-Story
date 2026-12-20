import React from "react";
import { createRoot } from "react-dom/client";
import { DocsApp } from "./App.jsx";
import "./styles.css";

const rootElement = document.getElementById("root");
if (rootElement) createRoot(rootElement).render(<DocsApp />);
