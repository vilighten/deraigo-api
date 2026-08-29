import { SetMetadata } from '@nestjs/common';
import { AUDIENCE_KEY } from '../../../common/constants/metadata.constants';
import { LoginSurface } from '../../../generated/prisma/client';

/**
 * Restricts a controller/route to sessions whose LoginSurface matches.
 * Apply `@RequireSurface(LoginSurface.ADMIN)` on the whole admin-facing
 * controller set. The check itself reads the surface live from the
 * Session row (via JwtStrategy), not from the JWT payload — see
 * token-payload.interface.ts doc comment.
 */
export const RequireSurface = (...surfaces: LoginSurface[]) =>
  SetMetadata(AUDIENCE_KEY, surfaces);
