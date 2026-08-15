import { SetMetadata } from '@nestjs/common';
import { PERMISSIONS_KEY } from '../../../common/constants/metadata.constants';

/**
 * Restricts a route to users holding ALL of the given permissions.
 * Usage: @Permissions('users.delete', 'users.update')
 */

export const Permissions = (
  ...permissions: string[]
): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);
