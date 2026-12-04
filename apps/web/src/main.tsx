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
// Autocapture and session replay are on (the Amplitude setup defaults). Replay masks text inputs by default,
// so passwords and typed text are not recorded.
startAnalytics(import.meta.env.VITE_AMPLITUDE_API_KEY);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
