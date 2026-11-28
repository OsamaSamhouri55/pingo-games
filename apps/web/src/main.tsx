import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./index.css";
import { watchForUpdates } from "./lib/version";
import { initTheme } from "./lib/theme";
import { initAll } from "@amplitude/unified";

initTheme();
watchForUpdates();

// Amplitude analytics. The project key is public (ingestion-only) and comes from .env.local.
// Autocapture and session replay are on (the Amplitude setup defaults). Replay masks text inputs by default,
// so passwords and typed text are not recorded.
const amplitudeKey = import.meta.env.VITE_AMPLITUDE_API_KEY;
if (!amplitudeKey) {
  console.error("[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent");
} else {
  initAll(amplitudeKey, { serverZone: "US", analytics: { autocapture: true }, sessionReplay: { sampleRate: 1 } });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
