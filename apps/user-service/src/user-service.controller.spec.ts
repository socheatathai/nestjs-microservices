import { Test, TestingModule } from '@nestjs/testing';
import { UserServiceController } from './user-service.controller';
import { UserServiceService } from './user-service.service';

describe('UserServiceController', () => {
  let controller: UserServiceController;
  let service: jest.Mocked<UserServiceService>;

  beforeEach(async () => {
    const mockService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserServiceController],
      providers: [{ provide: UserServiceService, useValue: mockService }],
    }).compile();

    controller = module.get<UserServiceController>(UserServiceController);
    service = module.get(UserServiceService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return array of users', async () => {
      const users = [{ id: 1, name: 'Test', email: 'test@test.com' }];
      service.findAll.mockResolvedValue(users as any);

      const result = await controller.findAll();
      expect(result).toEqual(users);
    });
  });

  describe('findOne', () => {
    it('should return a user', async () => {
      const user = { id: 1, name: 'Test', email: 'test@test.com' };
      service.findOne.mockResolvedValue(user as any);

      const result = await controller.findOne({ id: 1 });
      expect(result).toEqual(user);
    });
  });

  describe('create', () => {
    it('should create a user', async () => {
      const dto = { name: 'New', email: 'new@test.com', password: 'pass123' };
      const created = { id: 1, ...dto };
      service.create.mockResolvedValue(created as any);

      const result = await controller.create(dto);
      expect(result).toEqual(created);
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const updated = { id: 1, name: 'Updated', email: 'test@test.com' };
      service.update.mockResolvedValue(updated as any);

      const result = await controller.update({
        id: 1,
        data: { name: 'Updated' },
      });
      expect(result).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('should delete a user', async () => {
      service.remove.mockResolvedValue({ id: 1, deleted: true });

      const result = await controller.remove({ id: 1 });
      expect(result).toEqual({ id: 1, deleted: true });
    });
  });
});
