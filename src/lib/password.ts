import crypto from "crypto";

// Password hashing with scrypt (node built-in, no extra dependency).
// Stored format: scrypt$N$r$p$saltB64$hashB64
const N = 16384;
const R = 8;
const P = 1;
const KEY_LEN = 64;
const PREFIX = "scrypt$";

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(plain, salt, KEY_LEN, { N, r: R, p: P });
  return `${PREFIX}${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function isHashedPassword(stored: string): boolean {
  return typeof stored === "string" && stored.startsWith(PREFIX);
}

export function verifyPassword(plain: string, stored: string): boolean {
  if (!stored) return false;
  if (!isHashedPassword(stored)) {
    // Legacy plaintext (pre-migration). Constant-time compare, then the
    // caller re-hashes on successful login.
    const a = Buffer.from(plain);
    const b = Buffer.from(stored);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  try {
    const parts = stored.split("$");
    // ["scrypt", N, r, p, salt, hash]
    if (parts.length !== 6) return false;
    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");
    if (!n || !r || !p || expected.length === 0) return false;
    const actual = crypto.scryptSync(plain, salt, expected.length, {
      N: n,
      r,
      p,
    });
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
