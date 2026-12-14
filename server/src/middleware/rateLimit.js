import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const skipInTest = () => env.isTest;

const baseOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please slow down and try again shortly.',
      },
    });
  },
};

/** Brute-force protection on login / register. */
export const authLimiter = rateLimit({
  ...baseOptions,
  windowMs: 15 * 60 * 1000,
  limit: env.authRateLimitMax,
  message: 'Too many authentication attempts',
});

/** Expensive Gemini calls are throttled per IP. */
export const aiLimiter = rateLimit({
  ...baseOptions,
  windowMs: 60 * 1000,
  limit: env.aiRateLimitMax,
});

/** General API safeguard. */
export const apiLimiter = rateLimit({
  ...baseOptions,
  windowMs: 60 * 1000,
  limit: 300,
});

export default { authLimiter, aiLimiter, apiLimiter };
