export default () => ({
  app: {
    env: process.env.NODE_ENV,
    name: process.env.APP_NAME,
    version: process.env.APP_VERSION,
    port: parseInt(process.env.APP_PORT!),
    host: process.env.APP_HOST,
    url: process.env.APP_URL,
    apiPrefix: process.env.API_PREFIX,
    apiDefaultVersion: process.env.API_DEFAULT_VERSION,
    isProduction: process.env.NODE_ENV === 'production',
    isDevelopment: process.env.NODE_ENV === 'development',
    isTest: process.env.NODE_ENV === 'test',
    isStaging: process.env.NODE_ENV === 'staging',
  },

  urls: {
    store: process.env.STORE_URL,
    admin: process.env.ADMIN_URL,
    insider: process.env.INSIDER_URL,
  },

  cors: {
    origins: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),
    extraOrigins: process.env.CORS_EXTRA_ORIGINS
      ? process.env.CORS_EXTRA_ORIGINS.split(',').map((origin) => origin.trim())
      : [],
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },

  database: {
    url: process.env.DATABASE_URL,
    shadowUrl: process.env.DATABASE_SHADOW_URL,
  },

  redis: {
    url: process.env.REDIS_URL,
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT) : undefined,
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
    tls: process.env.REDIS_TLS === 'true',
  },

  jwt: {
    access: {
      secret: process.env.JWT_ACCESS_SECRET,
      expires: process.env.JWT_ACCESS_EXPIRES,
    },
    refresh: {
      secret: process.env.JWT_REFRESH_SECRET,
      expires: process.env.JWT_REFRESH_EXPIRES,
      rememberMeExpires: process.env.JWT_REFRESH_REMEMBER_ME_EXPIRES,
    },
    register: {
      secret: process.env.JWT_REGISTER_SECRET,
      expires: process.env.JWT_REGISTER_EXPIRES,
    },
    passwordReset: {
      secret: process.env.JWT_PASSWORD_RESET_SECRET,
      expires: process.env.JWT_PASSWORD_RESET_EXPIRES,
    },
    twoFactor: {
      secret: process.env.JWT_TWO_FACTOR_SECRET,
      expires: process.env.JWT_TWO_FACTOR_EXPIRES,
    },
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
    algorithm: process.env.JWT_ALGORITHM,
  },

  cookie: {
    refreshCookieName: process.env.REFRESH_COOKIE_NAME,
    secret: process.env.COOKIE_SECRET,
    secure: process.env.COOKIE_SECURE === 'true',
    httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
    sameSite: process.env.COOKIE_SAME_SITE,
    domain: process.env.COOKIE_DOMAIN,
    maxAge: process.env.COOKIE_MAX_AGE,
    rememberMeMaxAge: process.env.COOKIE_REMEMBER_ME_MAX_AGE,
  },

  security: {
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS),
    maxLoginAttempts: Number(process.env.MAX_LOGIN_ATTEMPTS),
    loginLockDuration: process.env.LOGIN_LOCK_DURATION,
    fieldEncryptionKey: process.env.FIELD_ENCRYPTION_KEY,
  },

  otp: {
    secret: process.env.OTP_SECRET,
    length: Number(process.env.OTP_LENGTH),
    expires: Number(process.env.OTP_EXPIRES),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS),
    resendCooldown: Number(process.env.OTP_RESEND_COOLDOWN),
    maxResends: Number(process.env.OTP_MAX_RESENDS),
  },

  mail: {
    provider: process.env.EMAIL_PROVIDER,
    resendApiKey: process.env.RESEND_API_KEY,
    from: {
      auth: process.env.EMAIL_FROM_AUTH,
      support: process.env.EMAIL_FROM_SUPPORT,
      orders: process.env.EMAIL_FROM_ORDERS,
    },
    ses: {
      region: process.env.SES_REGION,
      accessKey: process.env.SES_ACCESS_KEY,
      secretKey: process.env.SES_SECRET_KEY,
    },
  },

  sms: {
    provider: process.env.SMS_PROVIDER ?? 'twilio',
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
    },
  },

  push: {
    fcmServerKey: process.env.FCM_SERVER_KEY,
  },

  throttle: {
    global: {
      ttl: Number(process.env.THROTTLE_TTL),
      limit: Number(process.env.THROTTLE_LIMIT),
    },
    rateLimit: {
      window: process.env.RATE_LIMIT_WINDOW,
      max: Number(process.env.RATE_LIMIT_MAX),
    },
    auth: {
      window: process.env.AUTH_RATE_LIMIT_WINDOW,
      max: Number(process.env.AUTH_RATE_LIMIT_MAX),
    },
    otp: {
      window: process.env.OTP_RATE_LIMIT_WINDOW,
      max: Number(process.env.OTP_RATE_LIMIT_MAX),
    },
  },

  upload: {
    provider: process.env.UPLOAD_PROVIDER,
    local: {
      directory: process.env.UPLOAD_LOCAL_DIR,
    },
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
      folder: process.env.CLOUDINARY_FOLDER,
      uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET,
      url: process.env.CLOUDINARY_URL,
    },
    s3: {
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_S3_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    limits: {
      maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB),
      maxFilesPerUpload: Number(process.env.MAX_FILES_PER_UPLOAD),
      allowedImageTypes: process.env
        .ALLOWED_IMAGE_TYPES!.split(',')
        .map((type) => type.trim()),
    },
  },

  logger: {
    level: process.env.LOG_LEVEL,
  },

  swagger: {
    enabled: process.env.ENABLE_SWAGGER,
    path: process.env.SWAGGER_PATH,
    username: process.env.SWAGGER_USERNAME,
    password: process.env.SWAGGER_PASSWORD,
  },

  superAdmin: {
    email: process.env.SUPER_ADMIN_EMAIL,
    username: process.env.SUPER_ADMIN_USERNAME,
    firstName: process.env.SUPER_ADMIN_FIRST_NAME,
    lastName: process.env.SUPER_ADMIN_LAST_NAME,
    password: process.env.SUPER_ADMIN_PASSWORD,
  },

  referral: {
    codeLength: Number(process.env.REFERRAL_CODE_LENGTH),
    maxDepth: Number(process.env.REFERRAL_MAX_DEPTH),
    signupBonus: Number(process.env.REFERRAL_SIGNUP_BONUS),
    orderCommissionPercent: Number(
      process.env.REFERRAL_ORDER_COMMISSION_PERCENT,
    ),
  },

  wallet: {
    defaultCurrency: process.env.WALLET_DEFAULT_CURRENCY,
    minWithdrawal: Number(process.env.WALLET_MIN_WITHDRAWAL),
    maxWithdrawalPerDay: Number(process.env.WALLET_MAX_WITHDRAWAL_PER_DAY),
  },
});
