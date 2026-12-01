// Looks up one game's entry in host-settings.json by slug (ARCH-028). A missing slug throws a named error that the
// unit test in host-settings.test.ts catches before deploy, instead of an unexplained undefined at import time.
import hostSettings from "./host-settings.json";

const GAMES: { slug: string }[] = hostSettings.games;

export function settingsFor<T = unknown>(slug: string): T {
  const entry = GAMES.find((g) => g.slug === slug);
  if (!entry) throw new Error(`host-settings.json has no entry for slug "${slug}"`);
  return entry as T;
}
