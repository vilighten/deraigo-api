import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client';
import { ApiErrorResponse } from '../interfaces/api-response.interface';

interface NormalizedError {
  statusCode: number;
  message: string;
  error: string;
  errors?: Array<{ field: string; message: string }>;
  internalMessage?: string;
}

const isProduction = process.env.NODE_ENV === 'production';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);
  private static readonly SERVER_ERROR_THRESHOLD: number =
    HttpStatus.INTERNAL_SERVER_ERROR;

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const normalized = this.normalize(exception);

    const payload: ApiErrorResponse = {
      success: false,
      statusCode: normalized.statusCode,
      message: normalized.message,
      error: normalized.error,
      errors: normalized.errors,
      timestamp: new Date().toISOString(),
      path: request.originalUrl ?? request.url,
      requestId: (request as unknown as { id?: string }).id,
    };

    if (normalized.statusCode >= GlobalExceptionFilter.SERVER_ERROR_THRESHOLD) {
      this.logger.error(
        `${request.method} ${request.url} -> ${normalized.statusCode} ${
          normalized.internalMessage ?? normalized.message
        }`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} -> ${normalized.statusCode} ${normalized.message}`,
      );
    }

    response.status(normalized.statusCode).json(payload);
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'object' && body !== null) {
        const bodyObj = body as {
          message?: string | string[];
          error?: string;
        };
        const rawMessage = bodyObj.message;
        const isValidationArray = Array.isArray(rawMessage);

        return {
          statusCode: status,
          message: isValidationArray
            ? 'Validation failed'
            : (rawMessage ?? exception.message),
          error: bodyObj.error ?? exception.name,
          errors: isValidationArray
            ? this.mapValidationMessages(rawMessage)
            : undefined,
        };
      }

      return {
        statusCode: status,
        message: exception.message,
        error: exception.name,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.mapPrismaError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Invalid database query payload',
        error: 'PrismaValidationError',
      };
    }

    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message: 'Service temporarily unavailable — please try again shortly',
        error: 'DatabaseUnavailable',
        internalMessage: exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientUnknownRequestError) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: this.publicMessage('Internal server error', exception.message),
        error: 'UnknownDatabaseError',
        internalMessage: exception.message,
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: this.publicMessage(
        'Internal server error',
        exception instanceof Error ? exception.message : undefined,
      ),
      error: 'InternalServerError',
      internalMessage:
        exception instanceof Error ? exception.message : undefined,
    };
  }

  private mapPrismaError(
    exception: Prisma.PrismaClientKnownRequestError,
  ): NormalizedError {
    switch (exception.code) {
      case 'P2002': {
        const target = (exception.meta?.target as string[])?.join(', ');
        return {
          statusCode: HttpStatus.CONFLICT,
          message: `A record with this ${target ?? 'value'} already exists`,
          error: 'UniqueConstraintViolation',
        };
      }
      case 'P2025':
        return {
          statusCode: HttpStatus.CONFLICT,
          message:
            'Record not found or was modified concurrently — please retry.',
          error: 'RecordConflict',
        };
      case 'P2003':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Related record does not exist',
          error: 'ForeignKeyConstraintViolation',
        };
      case 'P2014':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'This change would break a required relation',
          error: 'RelationViolation',
        };
      case 'P2016':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Malformed database query',
          error: 'QueryInterpretationError',
        };
      default:
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Database request error',
          error: `Prisma:${exception.code}`,
          internalMessage: exception.message,
        };
    }
  }

  private mapValidationMessages(
    messages: string[],
  ): Array<{ field: string; message: string }> {
    return messages.map((msg) => {
      const [field] = msg.split(' ');
      return { field, message: msg };
    });
  }

  /**
   * In production, unexpected/internal errors never leak their real message
   * to the client (could contain DB schema, file paths, etc). In dev, the
   * real message is shown to speed up debugging.
   */
  private publicMessage(fallback: string, real?: string): string {
    if (isProduction || !real) return fallback;
    return real;
  }
}
