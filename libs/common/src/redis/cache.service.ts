import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

@Injectable()
export class CacheService {
  private readonly defaultTtl: number;

  constructor(
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {
    this.defaultTtl = Number(
      this.config.get<string>('CACHE_TTL_SECONDS', '60'),
    );
  }

  /**
   * Returns the cached value for `key` or computes it via `loader`,
   * stores and returns it.
   */
  async wrap<T>(
    key: string,
    loader: () => Promise<T>,
    ttlSeconds?: number,
  ): Promise<T> {
    const cached = await this.redis.get<T>(key);
    if (cached !== null && cached !== undefined) return cached;

    const fresh = await loader();
    if (fresh !== null && fresh !== undefined) {
      await this.redis.set(key, fresh, ttlSeconds ?? this.defaultTtl);
    }
    return fresh;
  }

  async invalidate(...keys: string[]): Promise<void> {
    await this.redis.del(...keys);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    await this.redis.delByPattern(pattern);
  }
}
