// Reload when a newer build is live, so phones never run an old version against a new server.
const CHECK_MS = 60_000;

async function check() {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    const { id } = (await res.json()) as { id?: string };
    if (id && id !== __BUILD_ID__) location.reload();
  } catch {
    /* offline: try again later */
  }
}

export function watchForUpdates() {
  if (!import.meta.env.PROD) return;
  window.setInterval(check, CHECK_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void check();
  });
}

// A view this build doesn't understand means the server is newer: reload once.
export function reloadForNewVersion() {
  const key = `pingo.reloaded.${__BUILD_ID__}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  location.reload();
}
