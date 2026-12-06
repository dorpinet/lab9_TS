import type { UserEntity } from '../entities/user.entity';

export type PublicUser = Omit<UserEntity, 'passwordHash'>;