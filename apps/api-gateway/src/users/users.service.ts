import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { CacheService, SERVICE_TOKENS, USER_PATTERNS } from '@app/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const REQUEST_TIMEOUT_MS = 5_000;
const USERS_LIST_KEY = 'users:all';
const userKey = (id: number) => `users:${id}`;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @Inject(SERVICE_TOKENS.USER_SERVICE)
    private readonly client: ClientProxy,
    private readonly cache: CacheService,
  ) {}

  private send<T>(pattern: string, data: unknown): Promise<T> {
    return firstValueFrom(
      this.client.send<T>(pattern, data).pipe(timeout(REQUEST_TIMEOUT_MS)),
    );
  }

  async create(dto: CreateUserDto) {
    const user = await this.send(USER_PATTERNS.CREATE, dto);
    await this.cache.invalidate(USERS_LIST_KEY);
    return user;
  }

  findAll() {
    return this.cache.wrap(USERS_LIST_KEY, () =>
      this.send(USER_PATTERNS.FIND_ALL, {}),
    );
  }

  findOne(id: number) {
    return this.cache.wrap(userKey(id), () =>
      this.send(USER_PATTERNS.FIND_ONE, { id }),
    );
  }

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.send(USER_PATTERNS.UPDATE, { id, data: dto });
    await this.cache.invalidate(userKey(id), USERS_LIST_KEY);
    return user;
  }

  async remove(id: number) {
    const result = await this.send(USER_PATTERNS.DELETE, { id });
    await this.cache.invalidate(userKey(id), USERS_LIST_KEY);
    return result;
  }
}
