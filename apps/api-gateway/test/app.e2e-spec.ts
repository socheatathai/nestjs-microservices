import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER } from '@nestjs/core';
import {
  AllExceptionsFilter,
  CacheService,
  CorrelationIdMiddleware,
  JwtStrategy,
  PrismaService,
} from '@app/common';
import { ApiGatewayController } from '../src/api-gateway.controller';
import { ApiGatewayService } from '../src/api-gateway.service';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';

// Mock PrismaService for e2e tests
const mockUsers: any[] = [];
let userIdCounter = 0;

const mockPrisma = {
  user: {
    findUnique: jest.fn(({ where }) => {
      return Promise.resolve(
        mockUsers.find(
          (u) => u.id === where.id || u.email === where.email,
        ) || null,
      );
    }),
    findMany: jest.fn(() => Promise.resolve(mockUsers)),
    create: jest.fn(({ data }) => {
      const user = { id: ++userIdCounter, ...data, role: 'USER', createdAt: new Date(), updatedAt: new Date() };
      mockUsers.push(user);
      return Promise.resolve(user);
    }),
    update: jest.fn(),
    delete: jest.fn(),
  },
  payment: {
    findMany: jest.fn(() => Promise.resolve([])),
    findUnique: jest.fn(() => Promise.resolve(null)),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  $connect: jest.fn(),
  $disconnect: jest.fn(),
};

const mockCacheService = {
  wrap: jest.fn((key, loader) => loader()),
  invalidate: jest.fn().mockResolvedValue(undefined),
  invalidatePattern: jest.fn().mockResolvedValue(undefined),
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: () => ({
        secret: 'test-secret',
        signOptions: { expiresIn: '1h' },
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
  ],
  controllers: [ApiGatewayController, AuthController],
  providers: [
    ApiGatewayService,
    AuthService,
    JwtStrategy,
    { provide: PrismaService, useValue: mockPrisma },
    { provide: CacheService, useValue: mockCacheService },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
class TestAppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}

describe('API Gateway (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  beforeAll(async () => {
    // Reset state
    mockUsers.length = 0;
    userIdCounter = 0;

    process.env.JWT_SECRET = 'test-secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TestAppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    jwtService = moduleFixture.get<JwtService>(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health', () => {
    it('GET /health should return ok', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect((res) => {
          expect(res.body.status).toBe('ok');
          expect(res.body.service).toBe('api-gateway');
          expect(res.body.timestamp).toBeDefined();
        });
    });
  });

  describe('Auth - Register', () => {
    const testUser = {
      name: 'E2E Test User',
      email: 'e2e@test.com',
      password: 'TestPass123',
    };

    it('POST /auth/register should register a user', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send(testUser)
        .expect(201)
        .expect((res) => {
          expect(res.body.accessToken).toBeDefined();
          expect(res.body.user.email).toBe(testUser.email);
        });
    });

    it('POST /auth/register should reject duplicate email', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send(testUser)
        .expect(409);
    });

    it('POST /auth/register should reject invalid email', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Test', email: 'not-an-email', password: 'pass123' })
        .expect(400);
    });

    it('POST /auth/register should reject short password', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Test', email: 'valid@test.com', password: '12' })
        .expect(400);
    });

    it('POST /auth/register should reject missing name', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'valid@test.com', password: 'pass123' })
        .expect(400);
    });

    it('POST /auth/register should reject extra fields', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Test',
          email: 'extra@test.com',
          password: 'pass123',
          isAdmin: true,
        })
        .expect(400);
    });
  });

  describe('Auth - Login', () => {
    it('POST /auth/login should login with valid credentials', async () => {
      // First register
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Login Test', email: 'login@test.com', password: 'pass123' });

      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'login@test.com', password: 'pass123' })
        .expect(201)
        .expect((res) => {
          expect(res.body.accessToken).toBeDefined();
        });
    });

    it('POST /auth/login should reject wrong password', async () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'login@test.com', password: 'wrongpass' })
        .expect(401);
    });

    it('POST /auth/login should reject non-existent user', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nobody@test.com', password: 'pass123' })
        .expect(401);
    });
  });

  describe('Auth - Profile', () => {
    it('GET /auth/profile should return profile with valid token', async () => {
      const token = jwtService.sign({
        sub: 1,
        email: 'e2e@test.com',
        role: 'USER',
      });

      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    });

    it('GET /auth/profile should reject without token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);
    });

    it('GET /auth/profile should reject invalid token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('Correlation ID', () => {
    it('should return x-correlation-id header', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect((res) => {
          expect(res.headers['x-correlation-id']).toBeDefined();
        });
    });

    it('should echo provided x-correlation-id', () => {
      const correlationId = 'test-correlation-123';
      return request(app.getHttpServer())
        .get('/health')
        .set('x-correlation-id', correlationId)
        .expect(200)
        .expect((res) => {
          expect(res.headers['x-correlation-id']).toBe(correlationId);
        });
    });
  });

  describe('Validation', () => {
    it('POST /auth/login should reject empty body', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({})
        .expect(400);
    });

    it('POST /auth/login should reject missing password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@test.com' })
        .expect(400);
    });
  });
});
