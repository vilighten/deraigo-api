export interface ApiSuccessResponse<T = unknown> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  timestamp: string;
  path: string;
  requestId?: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  error: string;
  errors?: Array<{ field: string; message: string }>;
  timestamp: string;
  path: string;
  requestId?: string;
}

/**
 * Request-scoped shape attached to `req.user` by JwtStrategy. Deliberately
 * flat (roles/permissions baked in at token-issue time) rather than a
 * live DB lookup per request — see auth.service.ts doc comment on the
 * trade-off this implies for permission-change propagation delay.
 * `surface` IS a live lookup though (from Session, not the JWT) — see
 * token-payload.interface.ts for why that one field is treated differently.
 */
export interface AuthenticatedUserPayload {
  sub: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId?: string;
  surface?: string;
}
