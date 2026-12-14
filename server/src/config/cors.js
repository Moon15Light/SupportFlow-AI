import cors from 'cors';
import { env } from './env.js';

/**
 * CORS configuration.
 * - Explicit allow-list from CORS_ORIGINS / CLIENT_URL.
 * - Production strictly permits only exact origins in CORS_ORIGINS / CLIENT_URL (no wildcards).
 * - Requests without an Origin header (Postman, curl, health checks) are allowed.
 */
export const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);

    // In development, any localhost / 127.0.0.1 port is allowed so the Vite
    // dev/preview servers work regardless of port.
    const isLocalDev =
      !env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

    // Hosted dev previews (Arena/E2B sandboxes) serve the built frontend from
    // https://<port>-<id>.e2b.app. A same-origin POST still sends that Origin
    // through the preview's /api proxy, so allow it outside production.
    const isSandboxPreview =
      !env.isProduction && /^https:\/\/[a-z0-9-]+\.e2b\.app$/i.test(origin);

    const isAllowed =
      env.corsOrigins.includes(origin) ||
      isLocalDev ||
      isSandboxPreview;

    if (isAllowed) return callback(null, true);

    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
};

export default cors(corsOptions);
