import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

describe('PaymentsController', () => {
  let controller: PaymentsController;
  let service: jest.Mocked<PaymentsService>;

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
      controllers: [PaymentsController],
      providers: [{ provide: PaymentsService, useValue: mockService }],
    }).compile();

    controller = module.get<PaymentsController>(PaymentsController);
    service = module.get(PaymentsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a payment', async () => {
      const dto = { userId: 1, amount: 49.99 };
      const payment = { id: 1, ...dto, currency: 'USD', status: 'PENDING' };
      service.create.mockResolvedValue(payment as any);

      const result = await controller.create(dto);
      expect(result).toEqual(payment);
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('should return array of payments', async () => {
      const payments = [{ id: 1, amount: 50 }];
      service.findAll.mockResolvedValue(payments);

      const result = await controller.findAll();
      expect(result).toEqual(payments);
    });
  });

  describe('findOne', () => {
    it('should return a payment by id', async () => {
      const payment = { id: 1, amount: 50 };
      service.findOne.mockResolvedValue(payment);

      const result = await controller.findOne(1);
      expect(result).toEqual(payment);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('findByUser', () => {
    it('should return payments for a user', async () => {
      const payments = [{ id: 1, userId: 1, amount: 50 }];
      service.findByUser.mockResolvedValue(payments);

      const result = await controller.findByUser(1);
      expect(result).toEqual(payments);
      expect(service.findByUser).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('should update a payment', async () => {
      const dto = { status: 'COMPLETED' as any };
      const payment = { id: 1, amount: 50, status: 'COMPLETED' };
      service.update.mockResolvedValue(payment as any);

      const result = await controller.update(1, dto);
      expect(result).toEqual(payment);
      expect(service.update).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('remove', () => {
    it('should delete a payment', async () => {
      service.remove.mockResolvedValue({ id: 1, deleted: true });

      const result = await controller.remove(1);
      expect(result).toEqual({ id: 1, deleted: true });
      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
