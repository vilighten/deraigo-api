import { LoginSurface } from '../../../generated/prisma/client';

export interface AccessTokenPayload {
  sub: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
  tokenId: string;
  type: 'refresh';
}

export interface RegistrationTokenPayload {
  email: string;
  purpose: 'registration';
  type: 'registration';
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresIn: string;
  rememberMe: boolean;
}

/**
 * NOTE: LoginSurface is deliberately NOT baked into AccessTokenPayload —
 * unlike roles/permissions (which are fine to cache in the token for its
 * short 15m life), the surface a token is valid for is a security boundary
 * (store token must never work against admin routes) and is instead read
 * live from the Session row on every request, alongside the existing
 * revocation check in JwtStrategy. This means changing a session's surface
 * mid-flight isn't a real scenario to worry about, and there's no separate
 * "surface claim" that could be forged independently of the signed token's
 * sessionId. See SurfaceGuard (guards/surface.guard.ts).
 */
export interface RequestUser {
  sub: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId?: string;
  surface: LoginSurface;
}
