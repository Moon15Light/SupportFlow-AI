import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

/**
 * Centralised error handler — the single place where errors become responses.
 * Never leaks stack traces or internal details in production.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, _next) {
  let statusCode = error.statusCode || 500;
  let code = error.code || 'INTERNAL_ERROR';
  let message = error.message || 'Something went wrong';
  let details = error.details;

  if (error instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      statusCode = 409;
      code = 'CONFLICT';
      message = 'A record with these unique values already exists';
    } else if (error.code === 'P2025') {
      statusCode = 404;
      code = 'NOT_FOUND';
      message = 'Resource not found';
    } else if (error.code === 'P2023') {
      statusCode = 400;
      code = 'BAD_REQUEST';
      message = 'Malformed identifier';
    } else {
      statusCode = 500;
      code = 'DATABASE_ERROR';
      message = 'A database error occurred';
    }
  } else if (error instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    code = 'BAD_REQUEST';
    message = 'Invalid request data';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'BAD_JSON';
    message = 'Malformed JSON in request body';
  } else if (error.message?.includes('not allowed by CORS')) {
    statusCode = 403;
    code = 'CORS_REJECTED';
    message = 'Origin not allowed';
  }

  if (statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error(`[error] ${req.method} ${req.originalUrl} →`, error.message);
    if (!env.isProduction) {
      // eslint-disable-next-line no-console
      console.error(error.stack);
    }
    if (env.isProduction) message = 'An unexpected error occurred. Please try again later.';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      ...(!env.isProduction && statusCode >= 500 && error.stack ? { stack: error.stack } : {}),
    },
  });
}
