import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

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
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  // Maps a userId -> set of connected socket ids (a user can have multiple
  // tabs/devices open at once, each needs its own socket).
  private readonly userSockets = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const userId = await this.authenticateSocket(client);
      client.data.userId = userId;

      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(client.id);

      client.join(`user:${userId}`);
      this.logger.log(`Socket connected: user ${userId}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket): void {
    const userId = client.data.userId as string | undefined;
    if (userId) {
      this.userSockets.get(userId)?.delete(client.id);
    }
  }

  /**
   * Pushes a notification to a specific user's connected sockets in real
   * time (all their open tabs/devices). Called from NotificationsService
   * right after the DB row is created.
   */
  pushToUser(userId: string, payload: unknown): void {
    this.server.to(`user:${userId}`).emit('notification', payload);
  }

  private async authenticateSocket(client: Socket): Promise<string> {
    // Token comes from the httpOnly cookie, same as normal HTTP requests -
    // parsed manually here since socket.io doesn't run through cookie-parser.
    const cookieHeader = client.handshake.headers.cookie;
    const token = this.extractAccessToken(cookieHeader);

    if (!token) throw new UnauthorizedException();

    const payload = await this.jwtService.verifyAsync<{ sub: string }>(token, {
      secret: this.configService.get<string>('jwt.access.secret'),
    });

    return payload.sub;
  }

  private extractAccessToken(cookieHeader?: string): string | null {
    if (!cookieHeader) return null;
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('access_token='));
    return match ? decodeURIComponent(match.split('=')[1]) : null;
  }
}
