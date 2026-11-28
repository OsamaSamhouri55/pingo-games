// Anonymous per-device id (PLAN 9.1): stored locally, never the typed name.
const KEY = "pingo.playerId";

export function getPlayerId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
