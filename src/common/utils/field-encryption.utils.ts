import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * AES-256-GCM helper for the PII fields the schema flags for application-
 * layer encryption: Profile.cnic, Invoice.customerTaxId,
 * WithdrawalRequest.accountTitle / accountNumber.
 *
 * Never call these fields' raw value directly from a controller response —
 * decrypt only where the business flow genuinely needs the plaintext
 * (e.g. the single admin withdrawal-approval screen), and mask everywhere
 * else with `maskSensitive`.
 *
 * Output format: base64(iv).base64(authTag).base64(ciphertext) so it's a
 * single string column-friendly value.
 */
export class FieldEncryption {
  private static readonly ALGORITHM = 'aes-256-gcm';

  private static getKey(): Buffer {
    const key = process.env.FIELD_ENCRYPTION_KEY;
    if (!key) {
      throw new Error(
        'FIELD_ENCRYPTION_KEY is not set — refusing to encrypt/decrypt PII.',
      );
    }
    const buf = Buffer.from(key, 'base64');
    if (buf.length !== 32) {
      throw new Error(
        'FIELD_ENCRYPTION_KEY must decode to exactly 32 bytes for AES-256-GCM.',
      );
    }
    return buf;
  }

  static encrypt(plaintext: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(this.ALGORITHM, this.getKey(), iv);
    const ciphertext = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return [
      iv.toString('base64'),
      authTag.toString('base64'),
      ciphertext.toString('base64'),
    ].join('.');
  }

  static decrypt(payload: string): string {
    const [ivB64, tagB64, dataB64] = payload.split('.');
    if (!ivB64 || !tagB64 || !dataB64) {
      throw new Error('Malformed encrypted field payload.');
    }
    const decipher = createDecipheriv(
      this.ALGORITHM,
      this.getKey(),
      Buffer.from(ivB64, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64')),
      decipher.final(),
    ]);
    return plaintext.toString('utf8');
  }

  /** For logs / list endpoints — never return decrypt() output in bulk views. */
  static mask(plaintext: string, visibleTail = 4): string {
    if (plaintext.length <= visibleTail) return '*'.repeat(plaintext.length);
    return (
      '*'.repeat(plaintext.length - visibleTail) + plaintext.slice(-visibleTail)
    );
  }
}
