import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { AuthenticatedUserPayload } from '../../../common/interfaces/api-response.interface';

interface JwtPayload {
  sub: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId: string;
  type: 'access';
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const secret = configService.get<string>('jwt.access.secret');

    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) =>
          (req?.cookies?.access_token as string | undefined) ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUserPayload> {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
      select: { id: true, status: true },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('User is not active or does not exist');
    }

    // Critical: without this check, revoking a session only blocks future
    // refresh calls - the existing access token stays valid for up to 15
    // more minutes. Checking here makes revocation take effect on the very
    // next API call, not just after the access token naturally expires.
    // The same lookup also gives us the session's LoginSurface — see
    // token-payload.interface.ts doc comment on why that's read live here
    // instead of being baked into the JWT payload.
    let surface: string | undefined;

    if (payload.sessionId) {
      const session = await this.prisma.session.findFirst({
        where: { id: payload.sessionId },
        select: { revoked: true, expiresAt: true, loginSurface: true },
      });

      if (!session || session.revoked || session.expiresAt < new Date()) {
        throw new UnauthorizedException('Session has been revoked');
      }

      surface = session.loginSurface;
    }

    return {
      sub: payload.sub,
      username: payload.username,
      email: payload.email,
      roles: payload.roles,
      permissions: payload.permissions,
      sessionId: payload.sessionId,
      surface,
    };
  }
}
