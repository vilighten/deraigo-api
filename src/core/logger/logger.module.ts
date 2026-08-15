import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { IncomingMessage, ServerResponse } from 'http';
import { randomUUID } from 'crypto';

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isProduction = configService.get<boolean>('app.isProduction');
        const logLevel = configService.get<string>('logger.level') ?? 'info';

        return {
          pinoHttp: {
            level: logLevel,

            genReqId: (req: IncomingMessage, res: ServerResponse) => {
              const existingId = req.headers['x-correlation-id'] as string;
              const id = existingId ?? randomUUID();
              res.setHeader('x-correlation-id', id);
              return id;
            },

            autoLogging: {
              ignore: (req: IncomingMessage) => {
                const url = req.url ?? '';
                return url.includes('/health');
              },
            },

            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
                'req.body.password',
                'req.body.confirmPassword',
                'req.body.currentPassword',
                'req.body.newPassword',
                'req.body.confirmNewPassword',
                'req.body.otp',
              ],
              censor: '[REDACTED]',
            },

            transport: isProduction
              ? undefined
              : {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    singleLine: true,
                    translateTime: 'yyyy-mm-dd HH:MM:ss',
                    ignore: 'pid,hostname',
                  },
                },
          },
        };
      },
    }),
  ],
  exports: [PinoLoggerModule],
})
export class LoggerModule {}
