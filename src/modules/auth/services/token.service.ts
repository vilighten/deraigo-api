import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { v4 as uuidv4 } from 'uuid';

import { parseDurationToMs } from '../../../common/utils/duration.util';
import {
  AccessTokenPayload,
  RefreshTokenPayload,
  RegistrationTokenPayload,
  TokenPair,
} from '../interfaces/token-payload.interface';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async generateTokenPair(params: {
    userId: string;
    username: string;
    email: string;
    roles: string[];
    permissions: string[];
    sessionId: string;
    rememberMe?: boolean;
  }): Promise<TokenPair & { refreshTokenId: string }> {
    const refreshTokenId = uuidv4();
    const rememberMe = params.rememberMe ?? false;

    const accessPayload: AccessTokenPayload = {
      sub: params.userId,
      username: params.username,
      email: params.email,
      roles: params.roles,
      permissions: params.permissions,
      sessionId: params.sessionId,
      type: 'access',
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: params.userId,
      sessionId: params.sessionId,
      tokenId: refreshTokenId,
      type: 'refresh',
    };

    const accessSecret =
      this.configService.getOrThrow<string>('jwt.access.secret');
    const accessExpires = this.configService.getOrThrow<string>(
      'jwt.access.expires',
    ) as never;

    const refreshSecret =
      this.configService.getOrThrow<string>('jwt.refresh.secret');
    const refreshExpires = (
      rememberMe
        ? this.configService.getOrThrow<string>('jwt.refresh.rememberMeExpires')
        : this.configService.getOrThrow<string>('jwt.refresh.expires')
    ) as never;

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: accessSecret,
        expiresIn: accessExpires,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        expiresIn: refreshExpires,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: accessExpires,
      refreshTokenExpiresIn: refreshExpires,
      refreshTokenId,
      rememberMe,
    };
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const secret =
        this.configService.getOrThrow<string>('jwt.refresh.secret');
      return await this.jwtService.verifyAsync<RefreshTokenPayload>(token, {
        secret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async generateRegistrationToken(email: string): Promise<string> {
    const payload: RegistrationTokenPayload = {
      email,
      purpose: 'registration',
      type: 'registration',
    };

    const secret = this.configService.getOrThrow<string>('jwt.register.secret');
    const expiresIn = this.configService.getOrThrow<string>(
      'jwt.register.expires',
    ) as never;

    return this.jwtService.signAsync(payload, { secret, expiresIn });
  }

  async verifyRegistrationToken(
    token: string,
  ): Promise<RegistrationTokenPayload> {
    try {
      const secret = this.configService.getOrThrow<string>(
        'jwt.register.secret',
      );
      return await this.jwtService.verifyAsync<RegistrationTokenPayload>(
        token,
        { secret },
      );
    } catch {
      throw new UnauthorizedException(
        'Registration session expired. Please start again.',
      );
    }
  }

  /**
   * Short-lived challenge token issued between "password verified" and
   * "2FA OTP verified" during login, so the OTP-verification step doesn't
   * need to re-accept the raw password.
   */
  async generateLoginChallengeToken(
    userId: string,
    rememberMe: boolean = false,
  ): Promise<string> {
    const secret = this.configService.getOrThrow<string>('jwt.register.secret');

    return this.jwtService.signAsync(
      { sub: userId, rememberMe, type: 'login_challenge' },
      { secret, expiresIn: '5m' },
    );
  }

  async verifyLoginChallengeToken(
    token: string,
  ): Promise<{ sub: string; rememberMe: boolean }> {
    try {
      const secret = this.configService.getOrThrow<string>(
        'jwt.register.secret',
      );
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        rememberMe?: boolean;
        type: string;
      }>(token, {
        secret,
      });
      if (payload.type !== 'login_challenge') {
        throw new UnauthorizedException('Invalid login challenge token');
      }
      return {
        sub: payload.sub,
        rememberMe: payload.rememberMe ?? false,
      };
    } catch {
      throw new UnauthorizedException(
        'Login session expired. Please log in again.',
      );
    }
  }

  getRefreshTokenExpiryDate(rememberMe = false): Date {
    const duration = rememberMe
      ? this.configService.getOrThrow<string>('jwt.refresh.rememberMeExpires')
      : this.configService.getOrThrow<string>('jwt.refresh.expires');
    return new Date(Date.now() + parseDurationToMs(String(duration)));
  }
}
