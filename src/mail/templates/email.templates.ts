/**
 * Lightweight, dependency-free HTML email templates.
 * Kept as plain functions (not a template engine) to avoid an extra
 * runtime dependency for what is fundamentally simple string composition.
 */

const wrapper = (title: string, bodyHtml: string): string => `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:'Helvetica Neue',Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background-color:#111827;padding:24px 32px;">
                <span style="color:#ffffff;font-size:18px;font-weight:600;">Enterprise Platform</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:#1f2937;font-size:15px;line-height:1.6;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background-color:#f9fafb;color:#9ca3af;font-size:12px;">
                If you didn't request this, you can safely ignore this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

export function otpEmailTemplate(params: {
  firstName?: string;
  otp: string;
  purposeLabel: string;
  ttlSeconds: number;
}): { subject: string; html: string } {
  const { firstName, otp, purposeLabel, ttlSeconds } = params;
  return {
    subject: `Your verification code: ${otp}`,
    html: wrapper(
      'Your verification code',
      `
      <p>Hi ${firstName ?? 'there'},</p>
      <p>Your ${purposeLabel} code is:</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#111827;margin:24px 0;">${otp}</p>
      <p>This code expires in ${ttlSeconds} seconds. Do not share it with anyone.</p>
      `,
    ),
  };
}

export function welcomeEmailTemplate(params: {
  firstName: string;
  username: string;
}): { subject: string; html: string } {
  return {
    subject: 'Welcome aboard!',
    html: wrapper(
      'Welcome',
      `
      <p>Hi ${params.firstName},</p>
      <p>Your account <strong>@${params.username}</strong> has been created successfully.</p>
      <p>We're excited to have you with us.</p>
      `,
    ),
  };
}

export function passwordResetEmailTemplate(params: {
  firstName?: string;
  otp: string;
  ttlSeconds: number;
}): { subject: string; html: string } {
  return {
    subject: 'Reset your password',
    html: wrapper(
      'Reset your password',
      `
      <p>Hi ${params.firstName ?? 'there'},</p>
      <p>Use the code below to reset your password:</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#111827;margin:24px 0;">${params.otp}</p>
      <p>This code expires in ${params.ttlSeconds} seconds. If you didn't request a password reset, please secure your account immediately.</p>
      `,
    ),
  };
}

export function emailVerificationTemplate(params: {
  firstName?: string;
  otp: string;
  ttlSeconds: number;
}): { subject: string; html: string } {
  return {
    subject: 'Verify your email address',
    html: wrapper(
      'Verify your email',
      `
      <p>Hi ${params.firstName ?? 'there'},</p>
      <p>Please use the following code to verify your email address:</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#111827;margin:24px 0;">${params.otp}</p>
      <p>This code expires in ${params.ttlSeconds} seconds.</p>
      `,
    ),
  };
}

export function loginAlertEmailTemplate(params: {
  firstName?: string;
  ipAddress?: string;
  device?: string;
  location?: string;
  timestamp: string;
}): { subject: string; html: string } {
  return {
    subject: 'New login to your account',
    html: wrapper(
      'New login detected',
      `
      <p>Hi ${params.firstName ?? 'there'},</p>
      <p>We noticed a new login to your account:</p>
      <ul>
        <li><strong>Time:</strong> ${params.timestamp}</li>
        <li><strong>Device:</strong> ${params.device ?? 'Unknown'}</li>
        <li><strong>IP Address:</strong> ${params.ipAddress ?? 'Unknown'}</li>
        <li><strong>Location:</strong> ${params.location ?? 'Unknown'}</li>
      </ul>
      <p>If this wasn't you, please reset your password immediately and review your active sessions.</p>
      `,
    ),
  };
}
