import * as argon2 from 'argon2';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';

/**
 * Password hashing — argon2id, the OWASP-recommended variant (resistant to
 * both GPU cracking and side-channel attacks, unlike argon2i/argon2d alone).
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(
  hash: string,
  password: string,
): Promise<boolean> {
  return argon2.verify(hash, password);
}

/**
 * Refresh-token hashing — SHA-256, not argon2. Refresh tokens are already
 * high-entropy random JWTs (not human-guessable passwords), so a fast,
 * deterministic hash is correct here: it lets `findUnique({ tokenHash })`
 * look the token up in O(1) rather than argon2-verifying against every
 * stored hash. Never use this function for passwords.
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Constant-time compare against a stored hash — recomputes the SHA-256 of
 * the presented token and compares digests with timingSafeEqual so a
 * failed match can't be timed to leak how many prefix bytes matched.
 */
export function verifyToken(
  storedHash: string,
  presentedToken: string,
): boolean {
  const presentedHash = hashToken(presentedToken);
  const a = Buffer.from(storedHash, 'hex');
  const b = Buffer.from(presentedHash, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function generateSecureToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}
