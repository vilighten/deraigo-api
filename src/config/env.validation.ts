import { plainToInstance } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  validateSync,
} from 'class-validator';

enum NodeEnv {
  Development = 'development',
  Production = 'production',
  Staging = 'staging',
  Test = 'test',
}

/**
 * Only the variables the app cannot safely run without get `@IsNotEmpty`.
 * Everything with a sane default in configuration.ts is `@IsOptional` here —
 * this is a startup safety net, not a mirror of every env var.
 */
class EnvironmentVariables {
  @IsEnum(NodeEnv)
  @IsOptional()
  NODE_ENV?: NodeEnv;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  REDIS_URL!: string;

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REGISTER_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  FIELD_ENCRYPTION_KEY!: string;

  @IsString()
  @IsNotEmpty()
  COOKIE_SECRET!: string;

  @IsNumberString()
  @IsOptional()
  APP_PORT?: string;
}

/**
 * Wired as ConfigModule.forRoot({ validate }) — throws and stops the
 * process on boot if a required var is missing, instead of failing later
 * mid-request with a confusing "secret is undefined" error.
 */
export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const messages = errors
      .map((e) => Object.values(e.constraints ?? {}).join(', '))
      .join('; ');
    throw new Error(`Invalid environment configuration: ${messages}`);
  }
  return validatedConfig;
}
