import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./index.css";
import { watchForUpdates } from "./lib/version";
import { initTheme } from "./lib/theme";
import { startAnalytics } from "./lib/analytics";

initTheme();
watchForUpdates();

// Amplitude analytics starts after the first paint (see lib/analytics.ts). The project key is public (ingestion-only).
// Session replay is off and autocapture is off (SEC-013): only the events the code sends are recorded.
startAnalytics(import.meta.env.VITE_AMPLITUDE_API_KEY);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
