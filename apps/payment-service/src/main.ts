import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { PaymentServiceModule } from './payment-service.module';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(
    PaymentServiceModule,
    { logger: ['log', 'error', 'warn'] },
  );
  const config = appContext.get(ConfigService);
  const rabbitUrl = config.get<string>('RABBITMQ_URL', 'amqp://localhost:5672');
  const queue = config.get<string>('PAYMENT_QUEUE', 'payment_queue');
  await appContext.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    PaymentServiceModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [rabbitUrl],
        queue,
        queueOptions: { durable: false },
      },
    },
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen();
  Logger.log(
    `Payment service listening on RabbitMQ queue "${queue}"`,
    'Bootstrap',
  );
}

bootstrap();
