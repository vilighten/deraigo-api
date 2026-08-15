import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma/prisma.service';

interface DecodedAccessToken {
  sub: string;
  sessionId?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGINS?.split(',') ?? true,
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  // FIX: this gateway is namespace-scoped, so Nest injects the actual
  // /notifications Namespace instance at runtime - not the root Server.
  // Typing it as `Server` made TypeScript resolve `.sockets` as
  // `Server.sockets` (the default "/" namespace, type Namespace), which
  // has no `.get()` of its own - only ITS nested `.sockets` Map does.
  // That mismatch between the declared type and the real runtime object
  // is exactly what caused the original "Cannot read properties of
  // undefined (reading 'get')" crash. Typing it as `Namespace` makes
  // `server.sockets` resolve directly to `Map<string, Socket>`, which
  // matches both the runtime object and gives correct `.get()` typing.
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(NotificationsGateway.name);

  private readonly userSockets = new Map<string, Set<string>>();
  private readonly sessionSockets = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const { userId, sessionId } = await this.authenticateSocket(client);

      client.data.userId = userId;
      client.data.sessionId = sessionId;

      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(client.id);

      if (sessionId) {
        if (!this.sessionSockets.has(sessionId)) {
          this.sessionSockets.set(sessionId, new Set());
        }
        this.sessionSockets.get(sessionId)!.add(client.id);
      }

      client.join(`user:${userId}`);
      this.logger.log(
        `Socket connected -> user: ${userId}, session: ${sessionId ?? 'n/a'}, socket: ${client.id}`,
      );
    } catch (error) {
      this.logger.warn(
        `Socket authentication failed -> ${client.id}: ${(error as Error).message}`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const userId = client.data.userId as string | undefined;
    const sessionId = client.data.sessionId as string | undefined;

    if (userId) {
      const sockets = this.userSockets.get(userId);
      if (sockets) {
        sockets.delete(client.id);
        if (sockets.size === 0) this.userSockets.delete(userId);
      }
    }

    if (sessionId) {
      const sockets = this.sessionSockets.get(sessionId);
      if (sockets) {
        sockets.delete(client.id);
        if (sockets.size === 0) this.sessionSockets.delete(sessionId);
      }
    }

    this.logger.debug(
      `Socket disconnected -> user: ${userId ?? 'n/a'}, session: ${sessionId ?? 'n/a'}, socket: ${client.id}`,
    );
  }

  pushToUser(userId: string, payload: unknown): void {
    this.server.to(`user:${userId}`).emit('notification', payload);
  }

  forceLogoutSession(sessionId: string): void {
    const socketIds = this.sessionSockets.get(sessionId);
    if (!socketIds || socketIds.size === 0) return;

    for (const socketId of [...socketIds]) {
      this.server.to(socketId).emit('force-logout');
      this.server.sockets.get(socketId)?.disconnect(true);
    }

    this.sessionSockets.delete(sessionId);
  }

  forceLogoutAllSessionsForUser(userId: string): void {
    this.server.to(`user:${userId}`).emit('force-logout');

    const socketIds = this.userSockets.get(userId);
    if (!socketIds || socketIds.size === 0) return;

    for (const socketId of [...socketIds]) {
      this.server.sockets.get(socketId)?.disconnect(true);
    }

    this.userSockets.delete(userId);
  }

  private async authenticateSocket(
    client: Socket,
  ): Promise<{ userId: string; sessionId?: string }> {
    const cookieHeader = client.handshake.headers.cookie;
    const token = this.extractAccessToken(cookieHeader);

    if (!token) {
      throw new UnauthorizedException('Access token missing');
    }

    const payload = await this.jwtService.verifyAsync<DecodedAccessToken>(
      token,
      {
        secret: this.configService.getOrThrow<string>('jwt.access.secret'),
      },
    );

    if (!payload.sub) {
      throw new UnauthorizedException('Invalid token payload');
    }

    if (payload.sessionId) {
      const session = await this.prisma.session.findFirst({
        where: { id: payload.sessionId },
        select: { revoked: true, expiresAt: true },
      });

      if (!session || session.revoked || session.expiresAt < new Date()) {
        throw new UnauthorizedException('Session has been revoked');
      }
    }

    return {
      userId: payload.sub,
      sessionId: payload.sessionId,
    };
  }

  private extractAccessToken(cookieHeader?: string): string | null {
    if (!cookieHeader) return null;

    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('access_token='));

    if (!match) return null;

    try {
      return decodeURIComponent(match.split('=')[1]);
    } catch {
      return null;
    }
  }
}
