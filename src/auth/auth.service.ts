import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { PublicUser } from '../users/interfaces/public-user.interface';
import { UsersService } from '../users/users.service';
import { SALT_ROUNDS } from './auth.constants';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register({ email, password }: RegisterDto): Promise<PublicUser> {
    const mail = email.toLowerCase();
    if (await this.usersService.findByEmail(mail)) {
      throw new ConflictException(`user ${mail} already exists`);
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await this.usersService.create({ email: mail, passwordHash });
    return this.usersService.toPublic(user);
  }

  async login({ email, password }: LoginDto): Promise<{ accessToken: string }> {
    const user = await this.usersService.findByEmail(email.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('wrong pass or login');
    }
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return { accessToken: await this.jwtService.signAsync(payload) };
  }

  async getProfile(id: string): Promise<PublicUser> {
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new UnauthorizedException('user not found');
    }
    return this.usersService.toPublic(user);
  }
}