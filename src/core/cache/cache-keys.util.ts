/**
 * Every cache key MUST go through this builder — never hardcode a raw
 * string key in a service. Keeps namespacing collision-free across
 * modules (products, users, settings, etc. all cache through here).
 */
export class CacheKeys {
  static product(id: string): string {
    return `cache:product:${id}`;
  }

  static productList(params: string): string {
    return `cache:product-list:${params}`;
  }

  static userPermissions(userId: string): string {
    return `cache:user-permissions:${userId}`;
  }

  static settings(): string {
    return `cache:settings:global`;
  }

  // naya module add ho to yahan ek static method add karo — hardcoded
  // string key kahin bhi service ke andar mat likhna
}
