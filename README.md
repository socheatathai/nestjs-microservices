<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# NestJS Microservices

A production-ready microservices architecture built with NestJS featuring an API Gateway, User Service, and Payment Service. Services communicate via RabbitMQ, persist to PostgreSQL through Prisma ORM, and the API Gateway uses Redis for response caching.

## Features

| # | Feature | Implementation |
|---|---------|----------------|
| 1 | DTO validation | `class-validator` + global `ValidationPipe` (whitelist, transform) |
| 2 | ConfigModule for .env | `@nestjs/config` with `isGlobal: true` across all services |
| 3 | Shared constants | `libs/common` — message patterns, DI tokens, reusable modules |
| 4 | Health check endpoint | `GET /health` — returns status, service name, timestamp |
| 5 | Redis cache | `CacheService.wrap()` on reads, auto-invalidation on writes |
| 6 | RabbitMQ message constants | Typed `USER_PATTERNS` and `PAYMENT_PATTERNS` objects |
| 7 | Global error handling | `AllExceptionsFilter` — HTTP, RPC, and unknown errors |
| 8 | Logging with Pino | `nestjs-pino` — structured JSON in prod, pretty-print in dev |
| 9 | Auth service with JWT | Register/login/profile, bcrypt hashing, configurable expiry |
| 10 | Role-based access control | `@Roles(Role.ADMIN)` + `RolesGuard`, `@Public()` for open routes |
| 11 | Swagger DTO schemas | `@ApiProperty` on all DTOs, Bearer auth, grouped by tag |
| 12 | Prisma transactions | Payment creation uses `$transaction` for atomic operations |
| 13 | Database seeding | `prisma/seed.ts` — admin + 2 users + sample payments |
| 14 | Dockerfile per service | Multi-stage builds (builder → production alpine) |
| 15 | Docker Compose | Full stack: Postgres, RabbitMQ, Redis + 3 app services |
| 16 | Rate limiting | `@nestjs/throttler` — configurable TTL and limit via env |
| 17 | Request correlation ID | Middleware generates/propagates `x-correlation-id` header |
| 18 | Unit tests | 76 tests across 14 suites (controllers, services, guards, filters) |
| 19 | E2E tests | Auth flow, validation, correlation ID, health check |
| 20 | CI/CD pipeline | GitHub Actions — lint, test, e2e, build, docker (5 jobs) |

## Architecture

```
             ┌──────────────────────────────┐
             │          Clients             │
             │   (browser / curl / apps)    │
             └──────────────┬───────────────┘
                            │ HTTP / REST
                            ▼
             ┌──────────────────────────────┐
             │         API Gateway          │
             │       (HTTP, port 3000)      │
             │                              │
             │  • Swagger UI (/docs)        │
             │  • JWT Authentication        │
             │  • Role-based Access Control │
             │  • Redis Response Cache      │
             │  • Rate Limiting             │
             │  • Correlation ID Tracking   │
             │  • Pino Structured Logging   │
             │  • Global Exception Filter   │
             └──────┬────────────────┬──────┘
                    │ RMQ            │ RMQ
         user_queue │                │ payment_queue
                    ▼                ▼
    ┌─────────────────────┐   ┌─────────────────────┐
    │     User Service    │   │   Payment Service   │
    │   (RMQ consumer)    │   │   (RMQ consumer)    │
    │                     │   │                     │
    │  • CRUD operations  │   │  • CRUD operations  │
    │  • Password hashing │   │  • Prisma txns      │
    │  • Email uniqueness │   │  • User validation  │
    └──────────┬──────────┘   └──────────┬──────────┘
               │                         │
               └────────────┬────────────┘
                            ▼
               ┌────────────────────────┐
               │      PostgreSQL 16     │
               │     (via Prisma ORM)   │
               └────────────────────────┘
```

## Database Schema

```prisma
model User {
  id        Int       @id @default(autoincrement())
  name      String
  email     String    @unique
  password  String
  role      UserRole  @default(USER)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @default(now()) @updatedAt
  payments  Payment[]
}

model Payment {
  id        Int           @id @default(autoincrement())
  userId    Int
  amount    Float
  currency  String        @default("USD")
  status    PaymentStatus @default(PENDING)
  createdAt DateTime      @default(now())
  updatedAt DateTime      @default(now()) @updatedAt
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
}

enum UserRole { USER, ADMIN }
enum PaymentStatus { PENDING, COMPLETED, FAILED, REFUNDED }
```

## Prerequisites

- Node.js 18+
- Docker and Docker Compose

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start infrastructure (Postgres, RabbitMQ, Redis)
docker-compose up -d postgres rabbitmq redis

# 3. Configure environment
copy .env.example .env

# 4. Generate Prisma client and run migrations
npm run prisma:generate
npm run prisma:migrate

# 5. Seed the database (optional)
npm run prisma:seed

# 6. Start services (each in a separate terminal)
npm run start:api-gateway       # Terminal 1
npm run start:user-service      # Terminal 2
npm run start:payment-service   # Terminal 3
```

Open Swagger UI: http://localhost:3000/docs

## API Endpoints

### Auth (public)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login, returns JWT token |
| GET | `/auth/profile` | Get current user profile (requires token) |

### Users

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/users` | Public | List all users |
| GET | `/users/:id` | Public | Get user by ID |
| POST | `/users` | Admin | Create user |
| PATCH | `/users/:id` | Authenticated | Update user |
| DELETE | `/users/:id` | Admin | Delete user |

### Payments

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/payments` | Public | List all payments |
| GET | `/payments/:id` | Public | Get payment by ID |
| GET | `/payments/user/:userId` | Public | List payments for user |
| POST | `/payments` | Authenticated | Create payment |
| PATCH | `/payments/:id` | Authenticated | Update payment |
| DELETE | `/payments/:id` | Admin | Delete payment |

### Health

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/health` | Public | Health check |

## Example Usage

### Register and login

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Socheata","email":"socheata@example.com","password":"StrongP@ss1"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"socheata@example.com","password":"StrongP@ss1"}'

# Use the returned token
TOKEN="eyJhbGciOi..."
```

### CRUD operations

```bash
# Create a payment (authenticated)
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"userId":1,"amount":49.99,"currency":"USD"}'

# List all payments (public)
curl http://localhost:3000/payments

# Get payments for a user
curl http://localhost:3000/payments/user/1

# Update a payment
curl -X PATCH http://localhost:3000/payments/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"status":"COMPLETED"}'
```

## Caching Behavior

The API Gateway caches GET responses in Redis and invalidates on writes:

| Operation | Cache Key | Invalidated By |
|-----------|-----------|----------------|
| `GET /users` | `users:all` | Any user create/update/delete |
| `GET /users/:id` | `users:{id}` | Update/delete of that user |
| `GET /payments` | `payments:all` | Any payment write |
| `GET /payments/:id` | `payments:{id}` | Update/delete of that payment |
| `GET /payments/user/:userId` | `payments:user:{userId}` | Create/update/delete involving user |

Default TTL: `CACHE_TTL_SECONDS` (60s). Configurable via environment variable.

## Seed Credentials

After running `npm run prisma:seed`:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | admin123 |
| User | socheata@example.com | user123 |
| User | dara@example.com | user123 |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:root@localhost:5432/db_local_micro?schema=public` |
| `RABBITMQ_URL` | RabbitMQ connection URL | `amqp://localhost:5672` |
| `USER_QUEUE` | User service queue name | `user_queue` |
| `PAYMENT_QUEUE` | Payment service queue name | `payment_queue` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `API_GATEWAY_PORT` | API Gateway HTTP port | `3000` |
| `CACHE_TTL_SECONDS` | Redis cache TTL | `60` |
| `JWT_SECRET` | JWT signing secret | `super-secret-key` |
| `JWT_EXPIRES_IN` | JWT token expiry | `1d` |
| `THROTTLE_TTL` | Rate limit window (ms) | `60000` |
| `THROTTLE_LIMIT` | Max requests per window | `100` |
| `LOG_LEVEL` | Pino log level | `info` |
| `NODE_ENV` | Environment | `development` |

## Testing

```bash
# Unit tests (76 tests, 14 suites)
npm run test

# Unit tests in watch mode
npm run test:watch

# E2E tests
npm run test:e2e

# Test coverage report
npm run test:cov
```

### Test coverage includes:
- **API Gateway**: controllers, services (users, payments, auth, health)
- **User Service**: controller, service (CRUD, error handling)
- **Payment Service**: controller, service (CRUD, transactions)
- **Shared Library**: CacheService, RolesGuard, AllExceptionsFilter, CorrelationIdMiddleware

## CI/CD Pipeline

GitHub Actions (`.github/workflows/ci.yml`) triggers on push/PR to `main` and `develop`:

```
┌────────┐     ┌────────────┐     ┌─────────┐     ┌───────┐     ┌────────┐
│  Lint  │────▶│ Unit Tests │────▶│  Build  │────▶│  E2E  │────▶│ Docker │
└────────┘     └────────────┘     └─────────┘     └───────┘     └────────┘
                                                                  (main only)
```

- **Lint**: ESLint + Prettier formatting check
- **Unit Tests**: Jest with coverage artifact upload
- **E2E Tests**: Full integration with Postgres, RabbitMQ, Redis services
- **Build**: Compile all three services
- **Docker**: Build images using matrix strategy (main branch only)

## Docker

### Development (infrastructure only)

```bash
docker-compose up -d postgres rabbitmq redis
```

### Full stack (all services containerized)

```bash
docker-compose up --build
```

### Individual service images

```bash
docker build -f apps/api-gateway/Dockerfile -t nestjs/api-gateway .
docker build -f apps/user-service/Dockerfile -t nestjs/user-service .
docker build -f apps/payment-service/Dockerfile -t nestjs/payment-service .
```

### Infrastructure ports

| Service | Port(s) | Credentials |
|---------|---------|-------------|
| PostgreSQL | 5432 | postgres / root |
| RabbitMQ | 5672 (AMQP), 15672 (UI) | guest / guest |
| Redis | 6379 | — |
| API Gateway | 3000 | — |

## Project Structure

```
nestjs-microservices/
├── .github/
│   └── workflows/
│       └── ci.yml                   # CI/CD pipeline (5 jobs)
├── apps/
│   ├── api-gateway/                 # HTTP API Gateway
│   │   ├── Dockerfile
│   │   ├── src/
│   │   │   ├── auth/               # JWT auth (register, login, profile)
│   │   │   │   ├── dto/            # LoginDto, RegisterDto
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   └── auth.module.ts
│   │   │   ├── users/              # Users CRUD proxy + cache
│   │   │   │   ├── dto/            # CreateUserDto, UpdateUserDto
│   │   │   │   ├── users.controller.ts
│   │   │   │   ├── users.service.ts
│   │   │   │   └── users.module.ts
│   │   │   ├── payments/           # Payments CRUD proxy + cache
│   │   │   │   ├── dto/            # CreatePaymentDto, UpdatePaymentDto
│   │   │   │   ├── payments.controller.ts
│   │   │   │   ├── payments.service.ts
│   │   │   │   └── payments.module.ts
│   │   │   ├── api-gateway.controller.ts  # /health
│   │   │   ├── api-gateway.service.ts
│   │   │   ├── api-gateway.module.ts
│   │   │   └── main.ts
│   │   └── test/
│   │       ├── app.e2e-spec.ts      # E2E tests
│   │       └── jest-e2e.json
│   ├── user-service/                # RMQ User microservice
│   │   ├── Dockerfile
│   │   └── src/
│   │       ├── dto/                 # CreateUserDto, UpdateUserDto
│   │       ├── user-service.controller.ts
│   │       ├── user-service.service.ts
│   │       ├── user-service.module.ts
│   │       └── main.ts
│   └── payment-service/             # RMQ Payment microservice
│       ├── Dockerfile
│       └── src/
│           ├── dto/                 # CreatePaymentDto, UpdatePaymentDto
│           ├── payment-service.controller.ts
│           ├── payment-service.service.ts
│           ├── payment-service.module.ts
│           └── main.ts
├── libs/
│   └── common/                      # Shared library (@app/common)
│       └── src/
│           ├── auth/
│           │   ├── decorators/      # @Public(), @Roles(), @CurrentUser()
│           │   ├── guards/          # JwtAuthGuard, RolesGuard
│           │   └── strategies/      # JwtStrategy
│           ├── constants/
│           │   └── messages.ts      # USER_PATTERNS, PAYMENT_PATTERNS, SERVICE_TOKENS
│           ├── filters/
│           │   └── rpc-exception.filter.ts  # AllExceptionsFilter
│           ├── logger/
│           │   └── logger.module.ts # Pino logger config
│           ├── middleware/
│           │   └── correlation-id.middleware.ts
│           ├── prisma/
│           │   ├── prisma.module.ts # Global PrismaModule
│           │   └── prisma.service.ts
│           ├── redis/
│           │   ├── redis.module.ts  # Global RedisModule
│           │   ├── redis.service.ts # Low-level Redis ops
│           │   └── cache.service.ts # wrap(), invalidate(), invalidatePattern()
│           └── index.ts             # Barrel exports
├── prisma/
│   ├── schema.prisma                # User + Payment models
│   ├── seed.ts                      # Database seeder
│   └── migrations/
├── docker-compose.yml               # Full stack with healthchecks
├── .dockerignore
├── .env.example
├── nest-cli.json                    # Monorepo config
├── tsconfig.json                    # Path aliases (@app/common)
└── package.json
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Build all three services |
| `npm run build:api-gateway` | Build API Gateway only |
| `npm run build:user-service` | Build User Service only |
| `npm run build:payment-service` | Build Payment Service only |
| `npm run start:api-gateway` | Start API Gateway in watch mode |
| `npm run start:user-service` | Start User Service in watch mode |
| `npm run start:payment-service` | Start Payment Service in watch mode |
| `npm run start:prod:api-gateway` | Start API Gateway (production) |
| `npm run start:prod:user-service` | Start User Service (production) |
| `npm run start:prod:payment-service` | Start Payment Service (production) |
| `npm run prisma:generate` | Regenerate Prisma client |
| `npm run prisma:migrate` | Run database migrations |
| `npm run prisma:seed` | Seed the database |
| `npm run prisma:studio` | Open Prisma Studio GUI |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:e2e` | Run E2E tests |
| `npm run test:cov` | Run tests with coverage |
| `npm run lint` | Run ESLint with auto-fix |
| `npm run format` | Format code with Prettier |

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `ECONNREFUSED :5432` | Run `docker-compose up -d postgres` |
| `ECONNREFUSED :5672` | Run `docker-compose up -d rabbitmq` |
| `ECONNREFUSED :6379` | Run `docker-compose up -d redis` |
| Gateway returns stale data | Clear Redis: `docker exec nestjs_microservices_redis redis-cli FLUSHALL` |
| `request timeout` from gateway | Target microservice not running — check its terminal |
| Prisma client missing types | Run `npm run prisma:generate` |
| Migration failed | Check `npx prisma migrate status` and resolve |
| `Cannot find module @app/common` | Ensure `tsconfig.json` has path alias configured |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS 10 |
| Language | TypeScript 5 |
| Database | PostgreSQL 16 |
| ORM | Prisma 6 |
| Message Broker | RabbitMQ 3 |
| Cache | Redis 7 |
| Auth | Passport + JWT |
| Validation | class-validator + class-transformer |
| Docs | Swagger (OpenAPI 3) |
| Logging | Pino |
| Testing | Jest + Supertest |
| CI/CD | GitHub Actions |
| Containerization | Docker + Docker Compose |

## License

MIT
