/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Origin of the deployed Worker, e.g. wss://pingo-server.<subdomain>.workers.dev. Empty = same origin (local dev via Vite proxy).
  readonly VITE_WS_BASE?: string;
}

declare const __BUILD_ID__: string;
