import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import { UsersService } from './users.service';
import { CacheService, SERVICE_TOKENS } from '@app/common';

describe('UsersService', () => {
  let service: UsersService;
  let clientProxy: { send: jest.Mock };
  let cacheService: { wrap: jest.Mock; invalidate: jest.Mock };

  beforeEach(async () => {
    clientProxy = { send: jest.fn() };
    cacheService = {
      wrap: jest.fn((key, loader) => loader()),
      invalidate: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: SERVICE_TOKENS.USER_SERVICE, useValue: clientProxy },
        { provide: CacheService, useValue: cacheService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should send create message and invalidate cache', async () => {
      const dto = { name: 'Test', email: 'test@test.com' };
      const user = { id: 1, ...dto };
      clientProxy.send.mockReturnValue(of(user));

      const result = await service.create(dto);

      expect(result).toEqual(user);
      expect(clientProxy.send).toHaveBeenCalledWith('user.create', dto);
      expect(cacheService.invalidate).toHaveBeenCalledWith('users:all');
    });
  });

  describe('findAll', () => {
    it('should use cache wrap to get all users', async () => {
      const users = [{ id: 1, name: 'Test' }];
      clientProxy.send.mockReturnValue(of(users));

      const result = await service.findAll();

      expect(result).toEqual(users);
      expect(cacheService.wrap).toHaveBeenCalledWith(
        'users:all',
        expect.any(Function),
      );
    });
  });

  describe('findOne', () => {
    it('should use cache wrap to get a user by id', async () => {
      const user = { id: 1, name: 'Test' };
      clientProxy.send.mockReturnValue(of(user));

      const result = await service.findOne(1);

      expect(result).toEqual(user);
      expect(cacheService.wrap).toHaveBeenCalledWith(
        'users:1',
        expect.any(Function),
      );
    });
  });

  describe('update', () => {
    it('should send update message and invalidate cache', async () => {
      const dto = { name: 'Updated' };
      const user = { id: 1, name: 'Updated' };
      clientProxy.send.mockReturnValue(of(user));

      const result = await service.update(1, dto);

      expect(result).toEqual(user);
      expect(clientProxy.send).toHaveBeenCalledWith('user.update', {
        id: 1,
        data: dto,
      });
      expect(cacheService.invalidate).toHaveBeenCalledWith(
        'users:1',
        'users:all',
      );
    });
  });

  describe('remove', () => {
    it('should send delete message and invalidate cache', async () => {
      const result = { id: 1, deleted: true };
      clientProxy.send.mockReturnValue(of(result));

      const res = await service.remove(1);

      expect(res).toEqual(result);
      expect(clientProxy.send).toHaveBeenCalledWith('user.delete', { id: 1 });
      expect(cacheService.invalidate).toHaveBeenCalledWith(
        'users:1',
        'users:all',
      );
    });
  });

  describe('error handling', () => {
    it('should propagate errors from microservice', async () => {
      clientProxy.send.mockReturnValue(
        throwError(() => new Error('Service unavailable')),
      );

      await expect(service.findOne(999)).rejects.toThrow('Service unavailable');
    });
  });
});
