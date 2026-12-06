import type { Role } from '../../users/enums/role.enum';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}