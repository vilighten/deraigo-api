import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incomingId = req.headers['x-correlation-id'] as string | undefined;
    const requestId = incomingId ?? uuidv4();

    (req as unknown as { id: string }).id = requestId;
    res.setHeader('x-correlation-id', requestId);

    next();
  }
}
