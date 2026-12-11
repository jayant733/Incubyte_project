import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, UserRole } from '@prisma/client';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { ConflictError, UnauthorizedError } from '../../errors/AppError';
import { authRepository, AuthRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schema';

const BCRYPT_SALT_ROUNDS = 12;

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export interface AuthResponse {
  user: SafeUser;
  token: string;
}

function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signToken(user: User): string {
  return jwt.sign(
    {
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    }
  );
}

export class AuthService {
  constructor(private readonly repository: AuthRepository = authRepository) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await this.repository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    const user = await this.repository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: UserRole.USER,
    });

    logger.info({ userId: user.id, role: user.role }, 'User registered');

    return {
      user: toSafeUser(user),
      token: signToken(user),
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await this.repository.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      logger.warn({ userId: user.id }, 'Failed login attempt');
      throw new UnauthorizedError('Invalid email or password');
    }

    logger.info({ userId: user.id }, 'User logged in');

    return {
      user: toSafeUser(user),
      token: signToken(user),
    };
  }
}

export const authService = new AuthService();
