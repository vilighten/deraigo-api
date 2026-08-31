import { baseEmailLayout } from './base-layout.template';
import { otpCard } from './components';

export function otpEmailTemplate(
  otp: string,
  purposeLabel: string,
  ttlSeconds: number,
): string {
  const body = `
    <p style="margin:0 0 6px;font-size:15px;color:#111827;">Hello,</p>
    <p style="margin:0 0 8px;">Your verification code for <strong>${purposeLabel}</strong> is:</p>
    ${otpCard(otp)}
    <p style="margin:0 0 8px;">This code will expire in <strong>${ttlSeconds} seconds</strong>.</p>
    <p style="margin:0;color:#6b7280;font-size:13px;">If you did not request this code, you can safely ignore this email.</p>
  `;
  return baseEmailLayout('Your verification code', body);
}
