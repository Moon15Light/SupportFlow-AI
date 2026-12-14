import dotenv from 'dotenv';

dotenv.config();

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: toInt(process.env.PORT, 5000),

  databaseUrl: process.env.DATABASE_URL || '',

  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',

  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  authRateLimitMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  aiRateLimitMax: toInt(process.env.AI_RATE_LIMIT_MAX, 30),
};

/**
 * Fail fast on missing critical configuration so misconfiguration is obvious
 * at boot instead of surfacing as confusing runtime errors.
 */
export function assertEnv() {
  const missing = [];
  if (!env.databaseUrl) missing.push('DATABASE_URL');
  if (!env.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Copy .env.example to .env and fill them in.`,
    );
  }

  if (env.jwtSecret.length < 32 && !env.isTest) {
    // eslint-disable-next-line no-console
    console.warn('[config] JWT_SECRET should be at least 32 characters for production use.');
  }
}

export const isGeminiConfigured = () => Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 10);
