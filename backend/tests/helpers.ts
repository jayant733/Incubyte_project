import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { prisma } from '../src/config/prisma';

export async function createTestUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}) {
  const email = (overrides?.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase();
  const passwordHash = await bcrypt.hash(overrides?.password ?? 'Password123!', 10);

  const user = await prisma.user.create({
    data: {
      name: overrides?.name ?? 'Test User',
      email,
      passwordHash,
      role: overrides?.role ?? UserRole.USER,
    },
  });

  const token = jwt.sign(
    { email: user.email, role: user.role },
    process.env.JWT_SECRET as string,
    { subject: user.id, expiresIn: '1h' }
  );

  return { user, token };
}

export function futureDateIso(daysFromNow = 7): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

export function pastDateIso(daysAgo = 2): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}
