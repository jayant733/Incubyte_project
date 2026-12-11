import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();

describe('Auth API (/api/auth)', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT without exposing passwordHash', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeTypeOf('string');
      expect(response.body.data.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(response.body.data.user.id).toBeTypeOf('string');
      expect(response.body.data.user.passwordHash).toBeUndefined();
      expect(response.body.data.user.password).toBeUndefined();

      const decoded = jwt.verify(
        response.body.data.token,
        process.env.JWT_SECRET as string
      ) as jwt.JwtPayload;
      expect(decoded.sub).toBe(response.body.data.user.id);
      expect(decoded.role).toBe('USER');
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'Password123!',
      });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.success).toBe(false);
      expect(duplicate.body.error.code).toBe('CONFLICT');
    });

    it('prevents privilege escalation if role is supplied during registration', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      // Either rejected as validation error or forced to USER role
      if (response.status === 201) {
        expect(response.body.data.user.role).toBe('USER');
      } else {
        expect(response.status).toBe(400);
      }
    });

    it('rejects invalid email, empty name, or weak password with 400', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: ' ',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(response.body.error.details)).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    it('authenticates an existing user with valid credentials', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'StrongPassword1!',
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'StrongPassword1!',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data.token).toBeTypeOf('string');
      expect(loginRes.body.data.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'USER',
      });
      expect(loginRes.body.data.user.passwordHash).toBeUndefined();
    });

    it('returns 401 for wrong password without leaking whether email exists', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'StrongPassword1!',
      });

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'StrongPassword1!',
      });

      expect(wrongPass.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPass.body.error.message).toBe(unknownEmail.body.error.message);
    });

    it('returns 400 when login payload is incomplete', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
