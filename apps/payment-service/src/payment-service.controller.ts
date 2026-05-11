import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PAYMENT_PATTERNS } from '@app/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentServiceService } from './payment-service.service';

@Controller()
export class PaymentServiceController {
  constructor(private readonly paymentService: PaymentServiceService) {}

  @MessagePattern(PAYMENT_PATTERNS.CREATE)
  create(@Payload() dto: CreatePaymentDto) {
    return this.paymentService.create(dto);
  }

  @MessagePattern(PAYMENT_PATTERNS.FIND_ALL)
  findAll() {
    return this.paymentService.findAll();
  }

  @MessagePattern(PAYMENT_PATTERNS.FIND_ONE)
  findOne(@Payload() payload: { id: number }) {
    return this.paymentService.findOne(Number(payload.id));
  }

  @MessagePattern(PAYMENT_PATTERNS.FIND_BY_USER)
  findByUser(@Payload() payload: { userId: number }) {
    return this.paymentService.findByUser(Number(payload.userId));
  }

  @MessagePattern(PAYMENT_PATTERNS.UPDATE)
  update(@Payload() payload: { id: number; data: UpdatePaymentDto }) {
    return this.paymentService.update(Number(payload.id), payload.data);
  }

  @MessagePattern(PAYMENT_PATTERNS.DELETE)
  remove(@Payload() payload: { id: number }) {
    return this.paymentService.remove(Number(payload.id));
  }
}
