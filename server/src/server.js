import app from './app.js';
import { env, assertEnv, isGeminiConfigured } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/prisma.js';

async function start() {
  try {
    assertEnv();
    await connectDatabase();

    const server = app.listen(env.port, '0.0.0.0', () => {
      // eslint-disable-next-line no-console
      console.log(`\n  SupportFlow AI API`);
      // eslint-disable-next-line no-console
      console.log(`  ➜  http://localhost:${env.port}`);
      // eslint-disable-next-line no-console
      console.log(`  ➜  Environment: ${env.nodeEnv}`);
      // eslint-disable-next-line no-console
      console.log(
        isGeminiConfigured()
          ? `  ➜  Gemini: configured (${env.geminiModel})`
          : '  ➜  Gemini: NOT configured — set GEMINI_API_KEY in .env to enable AI features\n',
      );
    });

    const shutdown = async (signal) => {
      // eslint-disable-next-line no-console
      console.log(`\n[server] ${signal} received — shutting down gracefully`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10_000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[server] failed to start:', error.message);
    process.exit(1);
  }
}

start();
