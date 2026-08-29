import { Prisma } from '../../../generated/prisma/client';

/**
 * Recursively walks a Prisma query result and converts every Decimal
 * instance into a plain JS number. Runs on every query result for every
 * model, so `price`, `comparePrice`, `total`, `subtotal`, wallet balances,
 * etc. all come out as real numbers — no per-field wiring needed, and no
 * dependency on ClassSerializerInterceptor honoring Decimal.toJSON().
 */
function convertDecimals<T>(value: T): T {
  if (value === null || value === undefined) return value;

  if (value instanceof Prisma.Decimal) {
    return Number(value) as unknown as T;
  }

  // Dates, Buffers etc. should pass through untouched
  if (value instanceof Date || Buffer.isBuffer(value)) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => convertDecimals(item)) as unknown as T;
  }

  if (typeof value === 'object') {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      (value as Record<string, unknown>)[key] = convertDecimals(
        (value as Record<string, unknown>)[key],
      );
    }
    return value;
  }

  return value;
}

export const decimalExtension = Prisma.defineExtension({
  name: 'decimal-to-number',
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        const result = await query(args);
        return convertDecimals(result);
      },
    },
  },
});
