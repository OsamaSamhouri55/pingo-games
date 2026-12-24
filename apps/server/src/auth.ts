// Accounts: username + password (PBKDF2-SHA256, salted) and session cookies. Uses only Web Crypto, which Workers
// provide for free. The iteration count is set for the free plan's CPU limits; raise it if the plan allows.

export const PBKDF2_ITERATIONS = 50_000;
export const SESSION_DAYS = 30;

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => Uint8Array.from(h.match(/.{2}/g)!.map((x) => parseInt(x, 16)));

// One way to read a username for sign-in, the rate limit and the account delete. Letter case is compared by the database
// (NOCASE, migration 0010), so this only trims and lower-cases the key (ARCH-012).
export const normaliseUsername = (u: string): string => u.trim().toLowerCase();

// Arabic or English letters, digits (Latin or Arabic-Indic) and underscores, 3 to 20 characters (the register form shows the same rule). BIZ-021.
export function validUsername(u: string): boolean {
  return /^[A-Za-z0-9_\u0621-\u064A\u0660-\u0669]{3,20}$/.test(u);
}
// At least 8 characters, at most 128, and at least one digit.
export function validPassword(p: string): boolean {
  return p.length >= 8 && p.length <= 128 && /\d/.test(p);
}

// The count is stored with each account (password_iterations), so an old hash is checked at the count it was made with.
export async function hashPassword(password: string, saltHex?: string, iterations = PBKDF2_ITERATIONS): Promise<{ hash: string; salt: string; iterations: number }> {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return { hash: hex(bits), salt: hex(salt.buffer), iterations };
}

export async function verifyPassword(password: string, hash: string, saltHex: string, iterations = PBKDF2_ITERATIONS): Promise<boolean> {
  const { hash: got } = await hashPassword(password, saltHex, iterations);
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
