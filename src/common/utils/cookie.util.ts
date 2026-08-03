import { Response } from 'express';
import { ConfigService } from '@nestjs/config';

import { parseDurationToMs } from './duration.util';

export function setAuthCookies(
  res: Response,
  configService: ConfigService,
  tokens: {
    accessToken: string;
    refreshToken: string;
    refreshTokenExpiresIn: string;
  },
  rememberMe = false,
): void {
  const secure = configService.get<boolean>('cookie.secure') ?? false;
  const sameSite = (configService.get<string>('cookie.sameSite') ?? 'lax') as
    'lax' | 'strict' | 'none';
  const domain = configService.get<string>('cookie.domain') || undefined;
  const refreshCookieName =
    configService.get<string>('cookie.refreshCookieName') ?? 'refresh_token';

  const accessExpiresIn =
    configService.get<string>('jwt.access.expires') ?? '15m';

  res.cookie('access_token', tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite,
    domain,
    maxAge: parseDurationToMs(accessExpiresIn),
    path: '/',
  });

  res.cookie(refreshCookieName, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite,
    domain,
    ...(rememberMe
      ? { maxAge: parseDurationToMs(tokens.refreshTokenExpiresIn) }
      : {}),
    path: '/',
  });
}

export function clearAuthCookies(
  res: Response,
  configService: ConfigService,
): void {
  const refreshCookieName =
    configService.get<string>('cookie.refreshCookieName') ?? 'refresh_token';
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie(refreshCookieName, { path: '/' });
}
