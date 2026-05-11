import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import {
  CacheService,
  PAYMENT_PATTERNS,
  SERVICE_TOKENS,
} from '@app/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

const REQUEST_TIMEOUT_MS = 5_000;
const PAYMENTS_LIST_KEY = 'payments:all';
const paymentKey = (id: number) => `payments:${id}`;
const paymentsByUserKey = (userId: number) => `payments:user:${userId}`;

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(SERVICE_TOKENS.PAYMENT_SERVICE)
    private readonly client: ClientProxy,
    private readonly cache: CacheService,
  ) {}

  private send<T>(pattern: string, data: unknown): Promise<T> {
    return firstValueFrom(
      this.client.send<T>(pattern, data).pipe(timeout(REQUEST_TIMEOUT_MS)),
    );
  }

  async create(dto: CreatePaymentDto) {
    const payment = await this.send<{ userId: number }>(
      PAYMENT_PATTERNS.CREATE,
      dto,
    );
    await this.cache.invalidate(
      PAYMENTS_LIST_KEY,
      paymentsByUserKey(dto.userId),
    );
    return payment;
  }

  findAll() {
    return this.cache.wrap(PAYMENTS_LIST_KEY, () =>
      this.send(PAYMENT_PATTERNS.FIND_ALL, {}),
    );
  }

  findOne(id: number) {
    return this.cache.wrap(paymentKey(id), () =>
      this.send(PAYMENT_PATTERNS.FIND_ONE, { id }),
    );
  }

  findByUser(userId: number) {
    return this.cache.wrap(paymentsByUserKey(userId), () =>
      this.send(PAYMENT_PATTERNS.FIND_BY_USER, { userId }),
    );
  }

  async update(id: number, dto: UpdatePaymentDto) {
    const payment = await this.send<{ userId: number }>(
      PAYMENT_PATTERNS.UPDATE,
      { id, data: dto },
    );
    await this.cache.invalidate(paymentKey(id), PAYMENTS_LIST_KEY);
    if (payment?.userId) {
      await this.cache.invalidate(paymentsByUserKey(payment.userId));
    }
    return payment;
  }

  async remove(id: number) {
    const result = await this.send(PAYMENT_PATTERNS.DELETE, { id });
    await this.cache.invalidate(paymentKey(id), PAYMENTS_LIST_KEY);
    await this.cache.invalidatePattern('payments:user:*');
    return result;
  }
}
