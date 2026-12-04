import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import type { Lang } from "./lib/i18n";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./index.css";
import { watchForUpdates } from "./lib/version";
import { initTheme } from "./lib/theme";
import { setupAnalytics } from "./lib/analytics";
import { ConsentBanner } from "./consent-banner";

initTheme();
watchForUpdates();

// Amplitude analytics starts after the first paint (see lib/analytics.ts). The project key is public (ingestion-only).
// Session replay is off and autocapture is off (SEC-013): only the events the code sends are recorded.
setupAnalytics(import.meta.env.VITE_AMPLITUDE_API_KEY);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <ConsentBanner lang={(localStorage.getItem("pingo.lang") as Lang) || "ar"} />
  </StrictMode>,
);
