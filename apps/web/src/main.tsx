import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { STRINGS, type Lang } from "./lib/i18n";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./index.css";
import { watchForUpdates } from "./lib/version";
import { initTheme } from "./lib/theme";
import { setupAnalytics } from "./lib/analytics";
import { ConsentBanner } from "./consent-banner";
import { startAnnouncer } from "./lib/announce";

initTheme();
watchForUpdates();

// Amplitude analytics, only after the player accepts, and loaded after the first paint (see lib/analytics.ts). The
// project key is public (ingestion-only). Session replay is off (SEC-013); what autocapture records is listed there.
setupAnalytics(import.meta.env.VITE_AMPLITUDE_API_KEY);

// A skip link as the first stop on every screen (A11Y-023): it moves focus to the page's main content.
function SkipLink() {
  // The English pages live under /en; the app screens follow the saved language.
  const lang: Lang = location.pathname.startsWith("/en") ? "en" : ((localStorage.getItem("pingo.lang") as Lang) || "ar");
  const label = STRINGS[lang].skipToContent;
  return (
    <a className="skip-link" href="#main" onClick={(e) => {
      e.preventDefault();
      const main = document.querySelector("main");
      if (main) { main.setAttribute("tabindex", "-1"); main.focus(); }
    }}>{label}</a>
  );
}

startAnnouncer();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SkipLink />
    <App />
    <ConsentBanner lang={(localStorage.getItem("pingo.lang") as Lang) || "ar"} />
  </StrictMode>,
);
