import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient, Prisma } from '../../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { decimalExtension } from './extensions/decimal.extension';

/**
 * Thrown when an optimistic-locking write loses the race (the `version`
 * column no longer matches what the caller read). Callers should catch
 * this and retry the whole read-modify-write cycle, not just the write.
 */
export class OptimisticLockError extends Error {
  constructor(entity: string) {
    super(
      `Optimistic lock failed on ${entity} — row was modified concurrently. Retry the operation.`,
    );
    this.name = 'OptimisticLockError';
  }
}

const DEFAULT_TX_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5_000,
  timeout: 15_000,
} as const;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required');
    }

    const adapter = new PrismaPg({ connectionString });

    super({
      adapter,
      log: [
        { emit: 'event', level: 'warn' },
        { emit: 'event', level: 'error' },
      ],
    });

    // Apply the Decimal→Number extension onto this instance. $extends()
    // returns a new client (it can't mutate `this` since we're subclassing
    // PrismaClient), so we copy its methods onto `this` — every `prisma.x.y()`
    // and `$transaction()` call from here on runs through the extension.
    Object.assign(this, this.$extends(decimalExtension));

    // Properly typed event listeners
    this.$on('warn' as never, (e: unknown) => {
      this.logger.warn(e as string);
    });

    this.$on('error' as never, (e: unknown) => {
      this.logger.error(e as string);
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Prisma connected to PostgreSQL');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Prisma disconnected from PostgreSQL');
  }

  /**
   * Call this from main.ts after creating the Nest application:
   *   app.enableShutdownHooks();
   *   prisma.enableShutdownHooks(app);
   *
   * Note: Prefer Nest's built-in `app.enableShutdownHooks()` over
   * process.on('beforeExit') for container / K8s environments — beforeExit
   * only fires once the event loop is naturally empty, not on SIGTERM.
   */
  enableShutdownHooks(app: { close: () => Promise<void> }): void {
    process.on('beforeExit', () => {
      void app.close();
    });
  }

  /**
   * Plain transaction wrapper for writes that don't need optimistic-lock
   * retry (e.g. reads, or single-statement writes with no version column).
   */
  async executeInTransaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(fn, DEFAULT_TX_OPTIONS);
  }

  /**
   * Runs `fn` inside a transaction and retries the whole thing (bounded)
   * when it fails with an optimistic-lock conflict or a transient
   * database error (deadlock / serialization failure).
   *
   * Use this for every write against a `version`-guarded model —
   * Wallet, StoreCredit, GiftCard, Product, ProductVariant, WarehouseStock.
   *
   * `fn` must throw OptimisticLockError itself after an
   * `UPDATE ... WHERE id = ? AND version = ?` affects 0 rows.
   */
  async withOptimisticRetry<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options: { retries?: number; entity?: string } = {},
  ): Promise<T> {
    const maxRetries = Math.max(0, options.retries ?? 3);
    const entity = options.entity ?? 'unknown entity';
    let attempt = 0;

    while (true) {
      try {
        return await this.$transaction(fn, DEFAULT_TX_OPTIONS);
      } catch (err) {
        attempt += 1;

        const isRetryable =
          err instanceof OptimisticLockError || this.isTransientError(err);
        const message = err instanceof Error ? err.message : 'unknown error';

        if (!isRetryable || attempt > maxRetries) {
          this.logger.error(
            `Giving up on ${entity} after ${attempt} attempt(s) — ${message}`,
          );
          throw err;
        }

        this.logger.warn(
          `Retry ${attempt}/${maxRetries} on ${entity} — ${message}`,
        );

        // Jittered backoff to reduce collision probability
        await new Promise((resolve) =>
          setTimeout(resolve, 20 + Math.random() * 80),
        );
      }
    }
  }

  /**
   * Detects common transient Postgres / Prisma errors that are safe to retry.
   * - P2034 → transaction conflict / deadlock
   * - P2028 → transaction API error (sometimes transient)
   */
  private isTransientError(err: unknown): boolean {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === 'P2034' || err.code === 'P2028')
    ) {
      return true;
    }
    return false;
  }
}
