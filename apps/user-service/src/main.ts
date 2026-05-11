import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { UserServiceModule } from './user-service.module';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(
    UserServiceModule,
    { logger: ['log', 'error', 'warn'] },
  );
  const config = appContext.get(ConfigService);
  const rabbitUrl = config.get<string>('RABBITMQ_URL', 'amqp://localhost:5672');
  const queue = config.get<string>('USER_QUEUE', 'user_queue');
  await appContext.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    UserServiceModule,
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
    `User service listening on RabbitMQ queue "${queue}"`,
    'Bootstrap',
  );
}

bootstrap();
