import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import { PaymentsService } from './payments.service';
import { CacheService, SERVICE_TOKENS } from '@app/common';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let clientProxy: { send: jest.Mock };
  let cacheService: {
    wrap: jest.Mock;
    invalidate: jest.Mock;
    invalidatePattern: jest.Mock;
  };

  beforeEach(async () => {
    clientProxy = { send: jest.fn() };
    cacheService = {
      wrap: jest.fn((key, loader) => loader()),
      invalidate: jest.fn().mockResolvedValue(undefined),
      invalidatePattern: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: SERVICE_TOKENS.PAYMENT_SERVICE, useValue: clientProxy },
        { provide: CacheService, useValue: cacheService },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should send create message and invalidate cache', async () => {
      const dto = { userId: 1, amount: 50 };
      const payment = { id: 1, ...dto, currency: 'USD', status: 'PENDING' };
      clientProxy.send.mockReturnValue(of(payment));

      const result = await service.create(dto);

      expect(result).toEqual(payment);
      expect(clientProxy.send).toHaveBeenCalledWith('payment.create', dto);
      expect(cacheService.invalidate).toHaveBeenCalledWith(
        'payments:all',
        'payments:user:1',
      );
    });
  });

  describe('findAll', () => {
    it('should use cache wrap', async () => {
      const payments = [{ id: 1, amount: 50 }];
      clientProxy.send.mockReturnValue(of(payments));

      const result = await service.findAll();

      expect(result).toEqual(payments);
      expect(cacheService.wrap).toHaveBeenCalledWith(
        'payments:all',
        expect.any(Function),
      );
    });
  });

  describe('findOne', () => {
    it('should use cache wrap with payment key', async () => {
      const payment = { id: 1, amount: 50 };
      clientProxy.send.mockReturnValue(of(payment));

      const result = await service.findOne(1);

      expect(result).toEqual(payment);
      expect(cacheService.wrap).toHaveBeenCalledWith(
        'payments:1',
        expect.any(Function),
      );
    });
  });

  describe('findByUser', () => {
    it('should use cache wrap with user key', async () => {
      const payments = [{ id: 1, userId: 1, amount: 50 }];
      clientProxy.send.mockReturnValue(of(payments));

      const result = await service.findByUser(1);

      expect(result).toEqual(payments);
      expect(cacheService.wrap).toHaveBeenCalledWith(
        'payments:user:1',
        expect.any(Function),
      );
    });
  });

  describe('update', () => {
    it('should send update message and invalidate cache', async () => {
      const dto = { status: 'COMPLETED' };
      const payment = { id: 1, userId: 1, amount: 50, status: 'COMPLETED' };
      clientProxy.send.mockReturnValue(of(payment));

      const result = await service.update(1, dto as any);

      expect(result).toEqual(payment);
      expect(cacheService.invalidate).toHaveBeenCalledWith(
        'payments:1',
        'payments:all',
      );
    });
  });

  describe('remove', () => {
    it('should send delete message and invalidate all related cache', async () => {
      clientProxy.send.mockReturnValue(of({ id: 1, deleted: true }));

      const result = await service.remove(1);

      expect(result).toEqual({ id: 1, deleted: true });
      expect(cacheService.invalidate).toHaveBeenCalledWith(
        'payments:1',
        'payments:all',
      );
      expect(cacheService.invalidatePattern).toHaveBeenCalledWith(
        'payments:user:*',
      );
    });
  });
});
