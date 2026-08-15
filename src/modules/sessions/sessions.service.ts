import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SessionsRepository } from './repositories/sessions.repository';
import { QuerySessionsDto } from './dto/query-sessions.dto';
import { RevokeSessionDto } from './dto/revoke-session.dto';
import { NotificationsGateway } from '../../core/notifications/notifications.gateway';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    private readonly sessionsRepository: SessionsRepository,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  async findAll(query: QuerySessionsDto) {
    return this.sessionsRepository.findAllPaginated(
      { userId: query.userId, revoked: query.revoked },
      { page: query.page, limit: query.limit },
    );
  }

  async findActiveForUser(userId: string) {
    return this.sessionsRepository.findActiveForUser(userId);
  }

  async revoke(id: string, dto: RevokeSessionDto) {
    const session = await this.sessionsRepository.findById(id);
    if (!session) throw new NotFoundException('Session not found');

    await this.sessionsRepository.revokeById(
      id,
      dto.reason ?? 'Revoked by admin',
    );

    // Instant logout for that exact device - doesn't wait for the next
    // failing API call or access-token expiry.
    try {
      this.notificationsGateway.forceLogoutSession(id);
    } catch (err) {
      this.logger.warn(
        `forceLogoutSession failed for session ${id}: ${(err as Error).message}`,
      );
    }
    return { message: 'Session revoked successfully' };
  }

  async revokeAllForUser(userId: string, dto: RevokeSessionDto) {
    await this.sessionsRepository.revokeAllForUser(
      userId,
      dto.reason ?? 'Revoked by admin',
    );
    try {
      this.notificationsGateway.forceLogoutAllSessionsForUser(userId);
    } catch (err) {
      this.logger.warn(
        `forceLogoutAllSessionsForUser failed for user ${userId}: ${(err as Error).message}`,
      );
    }
    return { message: 'All sessions revoked for this user' };
  }
}
