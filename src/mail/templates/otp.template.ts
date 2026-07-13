import { baseEmailLayout } from './base-layout.template';

export function otpEmailTemplate(
  otp: string,
  purposeLabel: string,
  ttlSeconds: number,
): string {
  const body = `
    <p style="margin:0 0 16px;">Hello,</p>
    <p style="margin:0 0 16px;">Your verification code for <strong>${purposeLabel}</strong> is:</p>
    <div style="margin:24px 0;text-align:center;">
      <span style="display:inline-block;padding:14px 28px;background-color:#f3f4f6;border-radius:8px;font-size:28px;font-weight:700;letter-spacing:6px;color:#111827;">${otp}</span>
    </div>
    <p style="margin:0 0 8px;">This code will expire in <strong>${ttlSeconds} seconds</strong>.</p>
    <p style="margin:0;color:#6b7280;">If you did not request this code, you can safely ignore this email.</p>
  `;
  return baseEmailLayout('Your verification code', body);
}
