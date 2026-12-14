import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cors from 'cors';
import { env, isGeminiConfigured } from './config/env.js';
import { corsOptions } from './config/cors.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { requestId } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';
import { checkGeminiConnection } from './services/geminiService.js';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(requestId);

if (!env.isTest) {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Root + health endpoints (useful for Render health checks)
app.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      name: 'SupportFlow AI API',
      version: '1.0.0',
      status: 'running',
      docs: '/api',
      health: '/api/health',
    },
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      uptime: Math.round(process.uptime()),
      environment: env.nodeEnv,
      geminiConfigured: isGeminiConfigured(),
      timestamp: new Date().toISOString(),
    },
  });
});

app.get('/api/health/gemini', async (_req, res, next) => {
  try {
    const result = await checkGeminiConnection();
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

app.use('/api', apiLimiter, routes);

// 404 + centralised error handling (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
