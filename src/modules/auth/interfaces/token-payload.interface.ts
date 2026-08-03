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
