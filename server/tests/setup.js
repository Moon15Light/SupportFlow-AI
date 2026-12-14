/**
 * Test bootstrap — loaded with `node --import ./tests/setup.js` before the test files.
 * Sets deterministic env vars so tests never touch real credentials.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-unit-and-api-tests-0123456789';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/supportflow_test?replicaSet=rs0';
process.env.GEMINI_API_KEY = '';
process.env.AUTH_RATE_LIMIT_MAX = '10000';
process.env.AI_RATE_LIMIT_MAX = '10000';
