import { randomBytes, randomInt } from 'crypto';

/**
 * Generates a cryptographically secure numeric OTP of the given length.
 * Uses crypto.randomInt (not Math.random) so it's safe for security tokens.
 */
export function generateNumericOtp(length = 6): string {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return randomInt(min, max + 1).toString();
}

/**
 * Generates a URL-safe random token for registration/reset tokens
 * that aren't short numeric OTPs (e.g. email verification links).
 */
export function generateSecureToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}
