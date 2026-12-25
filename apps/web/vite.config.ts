import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { PAGES, fileFor, renderPage } from "./src/lib/seo";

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

// Each public page gets its own HTML file with its own head (src/lib/seo.ts): index.html for "/", en.html, privacy.html
// and en/privacy.html. Every file loads the same app. In development every path gets the "/" head.
function pageHeads(): Plugin[] {
  return [
    { name: "pingo-page-head-dev", apply: "serve", transformIndexHtml: (html) => renderPage(html, "/") },
    {
      name: "pingo-page-heads",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        const index = bundle["index.html"];
        if (!index || index.type !== "asset") throw new Error("seo: the build has no index.html");
        const built = String(index.source);
        for (const page of PAGES) {
          const html = renderPage(built, page.path);
          if (page.path === "/") index.source = html;
          else this.emitFile({ type: "asset", fileName: fileFor(page.path), source: html });
        }
      },
    },
  ];
}

export default defineConfig({
  plugins: [react(), versionFile(), ...pageHeads()],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  // Pre-bundle the analytics SDK at start-up, so the first page load is not reloaded while Vite discovers it.
  optimizeDeps: { include: ["@amplitude/unified"] },
  server: { proxy: { "/ws": { target: "ws://localhost:8787", ws: true }, "/api": "http://localhost:8787" } },
});
