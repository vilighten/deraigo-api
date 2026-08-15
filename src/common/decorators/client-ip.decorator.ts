import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/**
 * Prefer this over `req.ip` directly — centralizes the "trust the LB's
 * X-Forwarded-For" decision in one place. Set `app.set('trust proxy', 1)`
 * (or the equivalent) at the infra layer when deploying behind a load
 * balancer / reverse proxy so this reads the real client IP.
 */
export const ClientIp = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): string | undefined => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.length > 0) {
      return forwarded.split(',')[0].trim();
    }
    return req.ip;
  },
);
