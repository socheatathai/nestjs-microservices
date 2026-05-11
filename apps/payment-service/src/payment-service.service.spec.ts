import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PaymentServiceService } from './payment-service.service';
import { PrismaService } from '@app/common';

describe('PaymentServiceService', () => {
  let service: PaymentServiceService;
  let prisma: any;

  beforeEach(async () => {
    const mockPrisma = {
      payment: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
      $transaction: jest.fn((fn) => fn(mockPrisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentServiceService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PaymentServiceService>(PaymentServiceService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a payment when user exists', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1 });
      const payment = {
        id: 1,
        userId: 1,
        amount: 50,
        currency: 'USD',
        status: 'PENDING',
      };
      prisma.payment.create.mockResolvedValue(payment);

      const result = await service.create({ userId: 1, amount: 50 });
      expect(result).toEqual(payment);
    });

    it('should throw BadRequestException when user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.create({ userId: 999, amount: 50 })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return array of payments', async () => {
      const payments = [{ id: 1, amount: 50 }];
      prisma.payment.findMany.mockResolvedValue(payments);

      const result = await service.findAll();
      expect(result).toEqual(payments);
    });
  });

  describe('findOne', () => {
    it('should return a payment', async () => {
      const payment = { id: 1, amount: 50 };
      prisma.payment.findUnique.mockResolvedValue(payment);

      const result = await service.findOne(1);
      expect(result).toEqual(payment);
    });

    it('should throw NotFoundException if not found', async () => {
      prisma.payment.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a payment', async () => {
      prisma.payment.findUnique.mockResolvedValue({ id: 1 });
      prisma.payment.delete.mockResolvedValue({ id: 1 });

      const result = await service.remove(1);
      expect(result).toEqual({ id: 1, deleted: true });
    });
  });
});
