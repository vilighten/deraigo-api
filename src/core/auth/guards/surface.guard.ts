import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUDIENCE_KEY } from '../../../common/constants/metadata.constants';
import { AuthenticatedUserPayload } from '../../../common/interfaces/api-response.interface';
import { LoginSurface } from '../../../generated/prisma/client';

/**
 * Runs after JwtAuthGuard. Rejects a session whose live LoginSurface
 * (resolved by JwtStrategy from the Session row, not from the JWT itself)
 * doesn't match what the route requires — this is the mechanism that
 * stops a deraigo-store login from ever being usable against
 * deraigo-admin endpoints, independent of Roles/Permissions/Membership.
 * This is defense-in-depth; the frontend middleware checks are a
 * separate first line of defense (see architecture doc §3/§4).
 */
@Injectable()
export class SurfaceGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredSurfaces = this.reflector.getAllAndOverride<LoginSurface[]>(
      AUDIENCE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredSurfaces || requiredSurfaces.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: AuthenticatedUserPayload = request.user;
    if (!user || !requiredSurfaces.includes(user.surface as LoginSurface)) {
      throw new ForbiddenException(
        'This endpoint is not available on the current surface',
      );
    }
    return true;
  }
}
