import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiSuccessResponse } from '../interfaces/api-response.interface';

interface ControllerShapedResult<T> {
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
}

/**
 * Wraps every successful response in one consistent envelope. A controller
 * method can either return the raw payload directly (wrapped as `data`
 * with a generic "Success" message) or opt into a custom message/meta by
 * returning `{ message, data, meta }` — this interceptor detects the
 * shape and adapts, so most handlers stay a plain `return this.service.x()`.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiSuccessResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse<T>> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request>();
    const response = httpContext.getResponse<Response>();

    return next.handle().pipe(
      map((result: T | ControllerShapedResult<T>) => {
        const shaped = (result ?? {}) as ControllerShapedResult<T>;

        const hasEnvelope =
          shaped && typeof shaped === 'object' && 'message' in shaped;

        const data = hasEnvelope ? (shaped.data ?? (null as T)) : (result as T);
        const message = hasEnvelope ? (shaped.message ?? 'Success') : 'Success';
        const meta = hasEnvelope ? shaped.meta : undefined;

        return {
          success: true,
          statusCode: response.statusCode,
          message,
          data,
          meta,
          timestamp: new Date().toISOString(),
          path: request.originalUrl ?? request.url,
          requestId: (request as unknown as { id?: string }).id,
        };
      }),
    );
  }
}
