import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * AES-256-GCM field-level encryption for PII that must never be logged or
 * returned in plaintext — Profile.cnic, Invoice.customerTaxId,
 * WithdrawalRequest.accountTitle/accountNumber, TwoFactorAuth.secret.
 *
 * Stored format: "<ivHex>:<authTagHex>:<ciphertextHex>".
 */
@Injectable()
export class EncryptionService implements OnModuleInit {
  private key!: Buffer;
  private readonly algorithm = 'aes-256-gcm';

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const rawKey = this.configService.get<string>(
      'security.fieldEncryptionKey',
    );
    if (!rawKey) {
      throw new Error('FIELD_ENCRYPTION_KEY environment variable is required');
    }

    const decoded = Buffer.from(rawKey, 'base64');
    if (decoded.length !== 32) {
      throw new Error(
        `FIELD_ENCRYPTION_KEY must decode to exactly 32 bytes (got ${decoded.length}). `,
      );
    }
    this.key = decoded;
  }

  encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decrypt(payload: string): string {
    const [ivHex, authTagHex, dataHex] = payload.split(':');
    if (!ivHex || !authTagHex || !dataHex) {
      throw new Error('Malformed encrypted payload');
    }
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.key,
      Buffer.from(ivHex, 'hex'),
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  /** Masks a decrypted value for list views — e.g. "••••••7890" */
  mask(value: string, visibleTail = 4): string {
    if (value.length <= visibleTail) return '••••';
    return '•'.repeat(value.length - visibleTail) + value.slice(-visibleTail);
  }
}
