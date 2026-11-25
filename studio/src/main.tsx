import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/editor.css";
import "./styles/scenes.css";
import "./styles/preview.css";
import "./styles/inspector.css";
import "./styles/timeline.css";
import "./styles/dashboard.css";
import "./styles/project-card.css";
import "./styles/dialog.css";
import "./styles/responsive.css";

const root = document.getElementById("root");

if (!root) {
    throw new Error("TAA Studio root element not found.");
}

createRoot(root).render(
    <StrictMode>
        <App />
    </StrictMode>
);