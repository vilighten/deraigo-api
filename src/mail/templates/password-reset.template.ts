import { baseEmailLayout } from './base-layout.template';

export function passwordResetEmailTemplate(
  otp: string,
  ttlSeconds: number,
): string {
  const body = `
    <p style="margin:0 0 16px;">We received a request to reset your password.</p>
    <div style="margin:24px 0;text-align:center;">
      <span style="display:inline-block;padding:14px 28px;background-color:#f3f4f6;border-radius:8px;font-size:28px;font-weight:700;letter-spacing:6px;color:#111827;">${otp}</span>
    </div>
    <p style="margin:0 0 8px;">This code will expire in <strong>${ttlSeconds} seconds</strong>.</p>
    <p style="margin:0;color:#6b7280;">If you did not request a password reset, please secure your account immediately.</p>
  `;
  return baseEmailLayout('Reset your password', body);
}
