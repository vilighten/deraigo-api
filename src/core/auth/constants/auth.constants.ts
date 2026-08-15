export const OTP_PURPOSE = {
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  REGISTRATION: 'REGISTRATION',
  LOGIN_2FA: 'LOGIN_2FA',
  PASSWORD_RESET: 'PASSWORD_RESET',
  ENABLE_2FA: 'ENABLE_2FA',
} as const;

export type OtpPurposeType = (typeof OTP_PURPOSE)[keyof typeof OTP_PURPOSE];

export const OTP_PURPOSE_LABELS: Record<OtpPurposeType, string> = {
  REGISTRATION: 'account registration',
  LOGIN_2FA: 'login verification',
  PASSWORD_RESET: 'password reset',
  EMAIL_VERIFICATION: 'email verification',
  ENABLE_2FA: 'two-factor authentication setup',
};

export const AUTH_ERROR_MESSAGES = {
  EMAIL_ALREADY_REGISTERED: 'Email already registered',
  EMAIL_NOT_FOUND: 'No account found with this email',
  INVALID_CREDENTIALS: 'Invalid email/username or password',
  ACCOUNT_INACTIVE: 'Your account is inactive. Please contact support.',
  ACCOUNT_SUSPENDED: 'Your account has been suspended. Please contact support.',
  ACCOUNT_BANNED: 'This account has been permanently banned.',
  ACCOUNT_DELETED: 'This account no longer exists.',
  EMAIL_NOT_VERIFIED: 'Please verify your email before logging in',
  INVALID_OTP: 'Invalid or expired verification code',
  OTP_MAX_ATTEMPTS:
    'Maximum verification attempts exceeded. Please request a new code.',
  OTP_COOLDOWN: 'Please wait before requesting another code',
  INVALID_REGISTRATION_TOKEN:
    'Registration session expired. Please start again.',
  USERNAME_TAKEN: 'This username is already taken',
  INVALID_REFRESH_TOKEN: 'Invalid or expired refresh token',
  SESSION_NOT_FOUND: 'Session not found or already revoked',
  TWO_FACTOR_ALREADY_ENABLED: 'Two-factor authentication is already enabled',
  TWO_FACTOR_NOT_ENABLED: 'Two-factor authentication is not enabled',
  INVALID_CURRENT_PASSWORD: 'Current password is incorrect',
  LOCKED_ACCOUNT: 'Account temporarily locked due to too many failed attempts',
  // Surface enforcement — see AuthService.assertSurfaceAccess()
  ADMIN_PORTAL_STAFF_ONLY: 'This portal is only available to staff accounts',
  NO_ROLE_ASSIGNED:
    'Your account has no role assigned. Contact an administrator.',
  STAFF_MUST_USE_ADMIN_PORTAL:
    'Staff accounts must sign in through the admin portal',
} as const;

export const AUTH_COOKIE_NAMES = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
} as const;
