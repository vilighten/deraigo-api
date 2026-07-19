import { Module } from '@nestjs/common';
import { LoginHistoryController } from './login-history.controller';
import { LoginHistoryService } from './login-history.service';
import { LoginHistoryRepository } from './repositories/login-history.repository';

@Module({
  controllers: [LoginHistoryController],
  providers: [LoginHistoryService, LoginHistoryRepository],
  exports: [LoginHistoryService, LoginHistoryRepository],
})
export class LoginHistoryModule {}
