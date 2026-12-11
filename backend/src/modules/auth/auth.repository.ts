import { User, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}

export class AuthRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async createUser(data: CreateUserParams): Promise<User> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        passwordHash: data.passwordHash,
        role: data.role ?? UserRole.USER,
      },
    });
  }
}

export const authRepository = new AuthRepository();
