import Decimal from 'decimal.js';

/**
 * All money math MUST go through this helper (or Decimal directly) — never
 * cast a Prisma Decimal field to a JS `number` for arithmetic. `number` is
 * a float; repeated arithmetic on prices/discounts/totals will drift.
 *
 * Prisma returns Decimal fields as `Prisma.Decimal` instances, which are
 * decimal.js-compatible — these helpers just standardize rounding.
 */
export class Money {
  /** Round to 2dp using standard "round half up" — the norm for currency. */
  static round(value: Decimal.Value): Decimal {
    return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  static add(...values: Decimal.Value[]): Decimal {
    return values.reduce<Decimal>((sum, v) => sum.plus(v), new Decimal(0));
  }

  static subtract(a: Decimal.Value, b: Decimal.Value): Decimal {
    return new Decimal(a).minus(b);
  }

  static multiply(a: Decimal.Value, b: Decimal.Value): Decimal {
    return new Decimal(a).times(b);
  }

  static percentageOf(amount: Decimal.Value, percent: number): Decimal {
    return this.round(new Decimal(amount).times(percent).dividedBy(100));
  }

  static isPositive(value: Decimal.Value): boolean {
    return new Decimal(value).greaterThan(0);
  }

  static toNumber(value: Decimal.Value): number {
    // Only for display/serialization at the API boundary — never feed the
    // result back into further money math.
    return new Decimal(value).toNumber();
  }
}
