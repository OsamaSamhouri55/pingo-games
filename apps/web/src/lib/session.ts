// The guest's resume secret (SEC-012): the server issues it once, in the hello to the device that joined. It keeps
// the guest's seat; the seat id itself is public and is not stored here. (The key name is kept from before.)
const KEY = "pingo.playerId";

export function getResumeToken(): string | undefined {
  return localStorage.getItem(KEY) ?? undefined;
}

export function saveResumeToken(token: string): void {
  localStorage.setItem(KEY, token);
}
