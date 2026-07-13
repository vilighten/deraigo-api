// import { ConfigService } from '@nestjs/config';
// import { Logger } from 'nestjs-pino';

// const CONTEXT = 'Bootstrap';

// /**
//  * Masks credentials in a connection string so it's safe to print
//  * in production logs (e.g. mongodb+srv://user:pass@host -> user:****@host).
//  */
// function maskUri(uri?: string): string {
//   if (!uri) return 'not configured';

//   try {
//     const url = new URL(uri);

//     if (url.password) {
//       url.password = '****';
//     }

//     return url.toString();
//   } catch {
//     // Fallback for URIs the URL parser can't handle (e.g. some mongodb+srv edge cases)
//     return uri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:****@');
//   }
// }

// /**
//  * Prints a clean, production-safe summary of the app's external
//  * dependencies (DB, cache, media, docs) during bootstrap, before
//  * the server actually starts listening.
//  */
// export function logStartupConfig(
//   configService: ConfigService,
//   logger: Logger,
// ): void {
//   logger.log('Loading environment configuration...', CONTEXT);

//   // ---- MongoDB -------------------------------------------------------
//   const mongoUri = configService.get<string>('database.mongodbUri');
//   logger.log(`MongoDB URI: ${maskUri(mongoUri)}`, CONTEXT);

//   // ---- Redis -----------------------------------------------------------
//   const redisUrl = configService.get<string>('redis.url');
//   const redisHost = configService.get<string>('redis.host');
//   const redisPort = configService.get<number>('redis.port');

//   const redisTarget = redisUrl
//     ? maskUri(redisUrl)
//     : `${redisHost ?? 'localhost'}:${redisPort ?? 6379}`;

//   logger.log(`Redis target: ${redisTarget}`, CONTEXT);

//   // ---- Cloudinary --------------------------------------------------
//   const cloudinaryName = configService.get<string>('cloudinary.cloudName');
//   const cloudinaryConfigured = Boolean(
//     cloudinaryName && configService.get<string>('cloudinary.apiKey'),
//   );

//   logger.log(
//     cloudinaryConfigured
//       ? `Cloudinary configured: cloud="${cloudinaryName}"`
//       : 'Cloudinary: not configured',
//     CONTEXT,
//   );

//   // ---- API / Swagger ---------------------------------------------------
//   const apiPrefix = configService.get<string>('app.apiPrefix');
//   const port = configService.get<number>('app.port');

//   logger.log(`API prefix: /${apiPrefix}`, CONTEXT);
//   logger.log(`Port: ${port}`, CONTEXT);
// }
