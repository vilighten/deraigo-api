import { Transform, Type, plainToInstance } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  validateSync,
} from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
  Staging = 'staging',
}

enum JwtAlgorithm {
  HS256 = 'HS256',
  HS384 = 'HS384',
  HS512 = 'HS512',
}

enum CookieSameSite {
  Strict = 'strict',
  Lax = 'lax',
  None = 'none',
}

enum UploadProvider {
  Local = 'local',
  Cloudinary = 'cloudinary',
  S3 = 's3',
}

enum LogLevel {
  Error = 'error',
  Warn = 'warn',
  Log = 'log',
  Debug = 'debug',
  Verbose = 'verbose',
}

export class EnvironmentVariables {
  /* ============================================================================
   * APPLICATIONS
   * ========================================================================== */

  @IsEnum(Environment)
  NODE_ENV!: Environment;

  @IsString()
  @IsNotEmpty()
  APP_NAME!: string;

  @IsString()
  APP_VERSION!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  APP_PORT!: number;

  @IsString()
  APP_HOST!: string;

  @IsString()
  @IsNotEmpty()
  APP_URL!: string;

  @IsString()
  @IsNotEmpty()
  API_PREFIX!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  API_DEFAULT_VERSION!: number;

  /* ============================================================================
   * FRONTEND URLS
   * ========================================================================== */

  @IsUrl({ require_tld: false })
  STORE_URL!: string;

  @IsUrl({ require_tld: false })
  ADMIN_URL!: string;

  @IsUrl({ require_tld: false })
  INSIDER_URL!: string;

  /* ============================================================================
   * CORS
   * ========================================================================== */

  @IsOptional()
  @IsString()
  CORS_ORIGINS!: string;

  @IsOptional()
  @IsString()
  CORS_EXTRA_ORIGINS?: string;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  CORS_CREDENTIALS!: boolean;

  /* ============================================================================
   * DATABASE
   * ========================================================================== */

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  DATABASE_SHADOW_URL!: string;

  /* ============================================================================
   * REDIS
   * ========================================================================== */

  @IsOptional()
  @IsUrl({ require_tld: false, protocols: ['redis', 'rediss'] })
  REDIS_URL!: string;

  @IsString()
  @IsNotEmpty()
  REDIS_HOST!: string;

  @IsInt()
  REDIS_PORT!: number;

  @IsString()
  REDIS_PASSWORD!: string;

  /* ============================================================================
   * JWT
   * ========================================================================== */

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_EXPIRES!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_EXPIRES!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REGISTER_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REGISTER_EXPIRES!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_REMEMBER_ME_EXPIRES!: string;

  @IsString()
  @IsNotEmpty()
  JWT_PASSWORD_RESET_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_PASSWORD_RESET_EXPIRES!: string;

  @IsString()
  @IsNotEmpty()
  JWT_TWO_FACTOR_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_TWO_FACTOR_EXPIRES!: string;

  @IsString()
  @IsNotEmpty()
  JWT_ISSUER!: string;

  @IsString()
  @IsNotEmpty()
  JWT_AUDIENCE!: string;

  @IsEnum(JwtAlgorithm)
  JWT_ALGORITHM!: JwtAlgorithm;

  /* ============================================================================
   * COOKIES
   * ========================================================================== */

  @IsString()
  REFRESH_COOKIE_NAME!: string;

  @IsString()
  COOKIE_SECRET!: string;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  COOKIE_SECURE!: boolean;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  COOKIE_HTTP_ONLY!: boolean;

  @IsEnum(CookieSameSite)
  COOKIE_SAME_SITE!: CookieSameSite;

  @IsOptional()
  @IsString()
  COOKIE_DOMAIN?: string;

  @IsString()
  COOKIE_MAX_AGE!: string;

  @IsString()
  COOKIE_REMEMBER_ME_MAX_AGE!: string;

  /* ============================================================================
   * SECURITY
   * ========================================================================== */

  @Type(() => Number)
  @IsNumber()
  BCRYPT_ROUNDS!: number;

  @Type(() => Number)
  @IsNumber()
  MAX_LOGIN_ATTEMPTS!: number;

  @IsString()
  LOGIN_LOCK_DURATION!: string;

  /* ============================================================================
   * OTP
   * ========================================================================== */

  @IsString()
  OTP_SECRET!: string;

  @Type(() => Number)
  @IsNumber()
  OTP_LENGTH!: number;

  @IsString()
  OTP_EXPIRES!: string;

  @Type(() => Number)
  @IsNumber()
  OTP_MAX_ATTEMPTS!: number;

  @IsString()
  OTP_RESEND_COOLDOWN!: string;

  @Type(() => Number)
  @IsNumber()
  OTP_MAX_RESENDS!: number;

  /* ============================================================================
   * MAIL
   * ========================================================================== */

  @IsString()
  @IsNotEmpty()
  RESEND_API_KEY!: string;

  @IsString()
  @IsNotEmpty()
  EMAIL_FROM_AUTH!: string;

  @IsString()
  @IsNotEmpty()
  EMAIL_FROM_SUPPORT!: string;

  @IsString()
  @IsNotEmpty()
  EMAIL_FROM_ORDERS!: string;

  /* ============================================================================
   * RATE LIMIT
   * ========================================================================== */

  @IsString()
  RATE_LIMIT_WINDOW!: string;

  @Type(() => Number)
  @IsNumber()
  RATE_LIMIT_MAX!: number;

  @IsString()
  AUTH_RATE_LIMIT_WINDOW!: string;

  @Type(() => Number)
  @IsNumber()
  AUTH_RATE_LIMIT_MAX!: number;

  @IsString()
  OTP_RATE_LIMIT_WINDOW!: string;

  @Type(() => Number)
  @IsNumber()
  OTP_RATE_LIMIT_MAX!: number;

  @Type(() => Number)
  @IsNumber()
  THROTTLE_TTL!: number;

  @Type(() => Number)
  @IsNumber()
  THROTTLE_LIMIT!: number;

  /* ============================================================================
   * FILE STORAGE
   * ========================================================================== */

  @IsEnum(UploadProvider)
  UPLOAD_PROVIDER!: UploadProvider;

  @IsString()
  UPLOAD_LOCAL_DIR!: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_CLOUD_NAME?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_API_KEY?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_API_SECRET?: string;

  @IsString()
  CLOUDINARY_FOLDER!: string;

  @IsString()
  CLOUDINARY_UPLOAD_PRESET!: string;

  @IsOptional()
  @IsUrl({
    require_tld: false,
    protocols: ['cloudinary'],
    require_protocol: true,
  })
  CLOUDINARY_URL?: string;

  @IsOptional()
  @IsString()
  AWS_S3_BUCKET?: string;

  @IsOptional()
  @IsString()
  AWS_S3_REGION?: string;

  @IsOptional()
  @IsString()
  AWS_ACCESS_KEY_ID?: string;

  @IsOptional()
  @IsString()
  AWS_SECRET_ACCESS_KEY?: string;

  @Type(() => Number)
  @IsNumber()
  MAX_FILE_SIZE_MB!: number;

  @Type(() => Number)
  @IsNumber()
  MAX_FILES_PER_UPLOAD!: number;

  @IsString()
  ALLOWED_IMAGE_TYPES!: string;

  /* ============================================================================
   * LOGGING
   * ========================================================================== */

  @IsEnum(LogLevel)
  LOG_LEVEL!: LogLevel;

  /* ============================================================================
   * SWAGGER
   * ========================================================================== */

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  ENABLE_SWAGGER!: string;

  @IsString()
  SWAGGER_USERNAME!: string;

  @IsString()
  SWAGGER_PASSWORD!: string;

  /* ============================================================================
   * SUPER ADMIN
   * ========================================================================== */

  @IsEmail()
  SUPER_ADMIN_EMAIL!: string;

  @IsString()
  SUPER_ADMIN_USERNAME!: string;

  @IsString()
  SUPER_ADMIN_FIRST_NAME!: string;

  @IsString()
  SUPER_ADMIN_LAST_NAME!: string;

  @IsString()
  SUPER_ADMIN_PASSWORD!: string;

  /* ============================================================================
   * REFERRAL SYSTEM
   * ========================================================================== */

  @Type(() => Number)
  @IsNumber()
  REFERRAL_CODE_LENGTH!: number;

  @Type(() => Number)
  @IsNumber()
  REFERRAL_MAX_DEPTH!: number;

  @Type(() => Number)
  @IsNumber()
  REFERRAL_SIGNUP_BONUS!: number;

  @Type(() => Number)
  @IsNumber()
  REFERRAL_ORDER_COMMISSION_PERCENT!: number;

  /* ============================================================================
   * WALLET
   * ========================================================================== */

  @IsString()
  WALLET_DEFAULT_CURRENCY!: string;

  @Type(() => Number)
  @IsNumber()
  WALLET_MIN_WITHDRAWAL!: number;

  @Type(() => Number)
  @IsNumber()
  WALLET_MAX_WITHDRAWAL_PER_DAY!: number;
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
    whitelist: true,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    throw new Error(
      `Environment Validation Error:\n` +
        errors
          .map(
            (error) =>
              `${error.property}: ${Object.values(error.constraints ?? {}).join(', ')}`,
          )
          .join('\n'),
    );
  }

  return validatedConfig;
}
