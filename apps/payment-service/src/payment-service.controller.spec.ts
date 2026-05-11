import { Test, TestingModule } from '@nestjs/testing';
import { PaymentServiceController } from './payment-service.controller';
import { PaymentServiceService } from './payment-service.service';

describe('PaymentServiceController', () => {
  let controller: PaymentServiceController;
  let service: jest.Mocked<PaymentServiceService>;

  beforeEach(async () => {
    const mockService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByUser: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentServiceController],
      providers: [{ provide: PaymentServiceService, useValue: mockService }],
    }).compile();

    controller = module.get<PaymentServiceController>(PaymentServiceController);
    service = module.get(PaymentServiceService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return array of payments', async () => {
      service.findAll.mockResolvedValue([]);
      const result = await controller.findAll();
      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a payment', async () => {
      const payment = { id: 1, amount: 50 };
      service.findOne.mockResolvedValue(payment as any);

      const result = await controller.findOne({ id: 1 });
      expect(result).toEqual(payment);
    });
  });

  describe('findByUser', () => {
    it('should return payments for a user', async () => {
      const payments = [{ id: 1, userId: 1, amount: 50 }];
      service.findByUser.mockResolvedValue(payments as any);

      const result = await controller.findByUser({ userId: 1 });
      expect(result).toEqual(payments);
    });
  });

  describe('create', () => {
    it('should create a payment', async () => {
      const dto = { userId: 1, amount: 50 };
      const created = { id: 1, ...dto, currency: 'USD', status: 'PENDING' };
      service.create.mockResolvedValue(created as any);

      const result = await controller.create(dto);
      expect(result).toEqual(created);
    });
  });
});
