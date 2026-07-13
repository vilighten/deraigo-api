import { SetMetadata } from '@nestjs/common';

import { IS_PUBLIC_KEY } from '../constants/metadata.constants';

/**
 * Marks a route or controller as public, bypassing JwtAuthGuard.
 * Usage: @Public()
 */

export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC_KEY, true);
