import { Injectable } from '@nestjs/common';
import { LoginHistoryRepository } from './repositories/login-history.repository';
import { QueryLoginHistoryDto } from './dto/query-login-history.dto';

@Injectable()
export class LoginHistoryService {
  constructor(
    private readonly loginHistoryRepository: LoginHistoryRepository,
  ) {}

  async findAll(query: QueryLoginHistoryDto) {
    return this.loginHistoryRepository.findAllPaginated(
      {
        userId: query.userId,
        success: query.success,
        identifier: query.identifier,
      },
      { page: query.page, limit: query.limit },
    );
  }

  async findForUser(userId: string, page = 1, limit = 20) {
    return this.loginHistoryRepository.findAllPaginated(
      { userId },
      { page, limit },
    );
  }
}
