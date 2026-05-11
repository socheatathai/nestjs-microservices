import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { USER_PATTERNS } from '@app/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserServiceService } from './user-service.service';

@Controller()
export class UserServiceController {
  constructor(private readonly userService: UserServiceService) {}

  @MessagePattern(USER_PATTERNS.CREATE)
  create(@Payload() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  @MessagePattern(USER_PATTERNS.FIND_ALL)
  findAll() {
    return this.userService.findAll();
  }

  @MessagePattern(USER_PATTERNS.FIND_ONE)
  findOne(@Payload() payload: { id: number }) {
    return this.userService.findOne(Number(payload.id));
  }

  @MessagePattern(USER_PATTERNS.UPDATE)
  update(@Payload() payload: { id: number; data: UpdateUserDto }) {
    return this.userService.update(Number(payload.id), payload.data);
  }

  @MessagePattern(USER_PATTERNS.DELETE)
  remove(@Payload() payload: { id: number }) {
    return this.userService.remove(Number(payload.id));
  }
}
