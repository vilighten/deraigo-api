import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';

import { PrismaService } from '../../../database/prisma/prisma.service';
import { MembershipStatus } from '../../../generated/prisma/client';
import { REQUIRE_MEMBERSHIP_KEY } from '../../../common/constants/metadata.constants';
import { AuthenticatedUserPayload } from '../../../common/interfaces/api-response.interface';

@Injectable()
export class MembershipGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_MEMBERSHIP_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required) return true;

    const request = context
      .switchToHttp()
      .getRequest<Request & { user: AuthenticatedUserPayload }>();
    const user = request.user;
    if (!user) throw new ForbiddenException('Authentication required');

    // Live DB check, not baked into the JWT — membership can expire or get
    // cancelled well before a 15-minute access token naturally expires,
    // exactly like the session-revocation check already done in JwtStrategy.
    const membership = await this.prisma.userMembership.findFirst({
      where: {
        userId: user.sub,
        status: MembershipStatus.ACTIVE,
        endDate: { gt: new Date() },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'An active Insider membership is required for this resource',
      );
    }

    return true;
  }
}
