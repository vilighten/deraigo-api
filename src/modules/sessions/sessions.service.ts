import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionsRepository } from './repositories/sessions.repository';
import { QuerySessionsDto } from './dto/query-sessions.dto';
import { RevokeSessionDto } from './dto/revoke-session.dto';

@Injectable()
export class SessionsService {
  constructor(private readonly sessionsRepository: SessionsRepository) {}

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
    return { message: 'Session revoked successfully' };
  }

  async revokeAllForUser(userId: string, dto: RevokeSessionDto) {
    await this.sessionsRepository.revokeAllForUser(
      userId,
      dto.reason ?? 'Revoked by admin',
    );
    return { message: 'All sessions revoked for this user' };
  }
}
