import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@app/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

@Injectable()
export class PaymentServiceService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a payment using a Prisma transaction to ensure
   * user existence check and payment creation are atomic.
   */
  async create(dto: CreatePaymentDto) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: dto.userId },
      });
      if (!user) {
        throw new BadRequestException(
          `User ${dto.userId} does not exist`,
        );
      }

      const payment = await tx.payment.create({
        data: {
          userId: dto.userId,
          amount: dto.amount,
          currency: dto.currency ?? 'USD',
          status: dto.status ?? 'PENDING',
        },
      });

      return payment;
    });
  }

  findAll() {
    return this.prisma.payment.findMany({
      orderBy: { id: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }

  async findOne(id: number) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!payment) throw new NotFoundException(`Payment ${id} not found`);
    return payment;
  }

  findByUser(userId: number) {
    return this.prisma.payment.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
    });
  }

  async update(id: number, dto: UpdatePaymentDto) {
    await this.findOne(id);
    try {
      return await this.prisma.payment.update({
        where: { id },
        data: dto,
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2003'
      ) {
        throw new BadRequestException('Invalid userId');
      }
      throw err;
    }
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.payment.delete({ where: { id } });
    return { id, deleted: true };
  }
}
