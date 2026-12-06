import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity';
import type { PublicUser } from './interfaces/public-user.interface';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
  ) {}

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.usersRepo.findOneBy({ email });
  }

  findById(id: string): Promise<UserEntity | null> {
    return this.usersRepo.findOneBy({ id });
  }

  create(data: Pick<UserEntity, 'email' | 'passwordHash'>): Promise<UserEntity> {
    return this.usersRepo.save(this.usersRepo.create(data));
  }

  toPublic({ passwordHash, ...rest }: UserEntity): PublicUser {
    return rest;
  }
}