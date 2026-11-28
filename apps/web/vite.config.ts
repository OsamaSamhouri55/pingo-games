import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Every build gets an id; open pages compare it with /version.json and reload themselves
// when a newer version is deployed (phones stay open for hours at a gathering).
const BUILD_ID = Date.now().toString(36);

function versionFile(): Plugin {
  return {
    name: "pingo-version",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ id: BUILD_ID }) });
    },
  };
}

export default defineConfig({
  plugins: [react(), versionFile()],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  // Pre-bundle the analytics SDK at start-up, so the first page load is not reloaded while Vite discovers it.
  optimizeDeps: { include: ["@amplitude/unified"] },
  server: { proxy: { "/ws": { target: "ws://localhost:8787", ws: true }, "/api": "http://localhost:8787" } },
});
