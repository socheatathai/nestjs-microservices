import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { CacheService } from './cache.service';
import { RedisService } from './redis.service';

describe('CacheService', () => {
  let service: CacheService;
  let redis: jest.Mocked<RedisService>;

  beforeEach(async () => {
    const mockRedis = {
      get: jest.fn(),
      set: jest.fn().mockResolvedValue(undefined),
      del: jest.fn().mockResolvedValue(undefined),
      delByPattern: jest.fn().mockResolvedValue(undefined),
    };

    const mockConfig = {
      get: jest.fn().mockReturnValue('60'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CacheService,
        { provide: RedisService, useValue: mockRedis },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<CacheService>(CacheService);
    redis = module.get(RedisService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('wrap', () => {
    it('should return cached value if exists', async () => {
      redis.get.mockResolvedValue({ id: 1, name: 'Cached' });

      const loader = jest.fn();
      const result = await service.wrap('test-key', loader);

      expect(result).toEqual({ id: 1, name: 'Cached' });
      expect(loader).not.toHaveBeenCalled();
    });

    it('should call loader and cache result if not cached', async () => {
      redis.get.mockResolvedValue(null);
      const freshData = { id: 1, name: 'Fresh' };
      const loader = jest.fn().mockResolvedValue(freshData);

      const result = await service.wrap('test-key', loader);

      expect(result).toEqual(freshData);
      expect(loader).toHaveBeenCalled();
      expect(redis.set).toHaveBeenCalledWith('test-key', freshData, 60);
    });

    it('should use custom TTL when provided', async () => {
      redis.get.mockResolvedValue(null);
      const loader = jest.fn().mockResolvedValue({ data: true });

      await service.wrap('key', loader, 120);

      expect(redis.set).toHaveBeenCalledWith('key', { data: true }, 120);
    });

    it('should not cache null results', async () => {
      redis.get.mockResolvedValue(null);
      const loader = jest.fn().mockResolvedValue(null);

      const result = await service.wrap('key', loader);

      expect(result).toBeNull();
      expect(redis.set).not.toHaveBeenCalled();
    });
  });

  describe('invalidate', () => {
    it('should delete specified keys', async () => {
      await service.invalidate('key1', 'key2');
      expect(redis.del).toHaveBeenCalledWith('key1', 'key2');
    });
  });

  describe('invalidatePattern', () => {
    it('should delete keys matching pattern', async () => {
      await service.invalidatePattern('users:*');
      expect(redis.delByPattern).toHaveBeenCalledWith('users:*');
    });
  });
});
