import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { AuthenticatedUserPayload } from '../../../common/interfaces/api-response.interface';

/**
 * Injects the authenticated user's JWT payload into a controller method.
 * Usage: getMe(@CurrentUser() user: AuthenticatedUserPayload)
 * Usage: getMe(@CurrentUser('sub') userId: string)
 */
export const CurrentUser = createParamDecorator(
  (
    field: keyof AuthenticatedUserPayload | undefined,
    ctx: ExecutionContext,
  ) => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user: AuthenticatedUserPayload }>();
    return field ? request.user?.[field] : request.user;
  },
);
