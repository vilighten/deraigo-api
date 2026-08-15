import { SetMetadata } from '@nestjs/common';
import { ROLES_KEY } from '../../../common/constants/metadata.constants';

/**
 * Restricts a route to users holding at least one of the given roles.
 * Usage: @Roles('ADMIN', 'SUPER_ADMIN')
 */

export const Roles = (...roles: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
