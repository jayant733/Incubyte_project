import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit.middleware';
import { validate } from '../../middleware/validate.middleware';
import { authController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schema';

const authRouter = Router();

authRouter.post(
  '/register',
  authLimiter,
  validate({ body: registerSchema }),
  (req, res) => authController.register(req, res)
);

authRouter.post(
  '/login',
  authLimiter,
  validate({ body: loginSchema }),
  (req, res) => authController.login(req, res)
);

export { authRouter };
