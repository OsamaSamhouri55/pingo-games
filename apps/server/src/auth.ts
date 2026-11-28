// Accounts: username + password (PBKDF2-SHA256, salted) and session cookies. Uses only Web Crypto, which Workers
// provide for free. The iteration count is set for the free plan's CPU limits; raise it if the plan allows.

export const PBKDF2_ITERATIONS = 50_000;
export const SESSION_DAYS = 30;

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => Uint8Array.from(h.match(/.{2}/g)!.map((x) => parseInt(x, 16)));

export function validUsername(u: string): boolean {
  return /^[A-Za-z0-9_؀-ۿ]{3,20}$/.test(u);
}
export function validPassword(p: string): boolean {
  return p.length >= 8 && p.length <= 128;
}

export async function hashPassword(password: string, saltHex?: string): Promise<{ hash: string; salt: string }> {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  return { hash: hex(bits), salt: hex(salt.buffer) };
}

export async function verifyPassword(password: string, hash: string, saltHex: string): Promise<boolean> {
  const { hash: got } = await hashPassword(password, saltHex);
  // constant-time comparison
  if (got.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

// A random session token for the cookie; only its hash is stored.
export function newSessionToken(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
}
export async function hashToken(token: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(token)));
}

export function sessionCookie(token: string): string {
  return `pingo_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
export function clearCookie(): string {
  return "pingo_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}
export function tokenFromCookie(header: string | null): string | null {
  const m = header?.match(/(?:^|;\s*)pingo_session=([0-9a-f]{64})/);
  return m ? m[1] : null;
}
