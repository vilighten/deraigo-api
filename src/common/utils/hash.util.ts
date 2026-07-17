import * as argon2 from 'argon2';

const HASH_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: parseInt(process.env.ARGON2_MEMORY_COST ?? '19456', 10),
  timeCost: parseInt(process.env.ARGON2_TIME_COST ?? '2', 10),
  parallelism: parseInt(process.env.ARGON2_PARALLELISM ?? '1', 10),
};

export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, HASH_OPTIONS);
}

export async function verifyPassword(
  hash: string,
  plain: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

/**
 * Hashes tokens (refresh tokens, registration tokens) for at-rest storage.
 * Uses a faster, lower-cost profile since these are high-entropy random
 * tokens (not user-chosen passwords) and are hashed/verified far more often.
 */
export async function hashToken(token: string): Promise<string> {
  return argon2.hash(token, {
    type: argon2.argon2id,
    memoryCost: 4096,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyToken(
  hash: string,
  token: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hash, token);
  } catch {
    return false;
  }
}
