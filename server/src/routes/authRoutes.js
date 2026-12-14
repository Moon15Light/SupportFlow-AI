import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import {
  registerSchema, loginSchema, updateProfileSchema, changePasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(auth.register));
router.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(auth.login));
router.post('/logout', asyncHandler(auth.logout));
router.get('/me', authenticate, asyncHandler(auth.me));
router.put('/me', authenticate, validate({ body: updateProfileSchema }), asyncHandler(auth.updateProfile));
router.put('/me/password', authenticate, validate({ body: changePasswordSchema }), asyncHandler(auth.changePassword));

export default router;
