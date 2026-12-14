import { ZodError } from 'zod';
import { BadRequestError } from '../utils/errors.js';

/**
 * Validates req.body / req.query / req.params against Zod schemas.
 * Replaces the source with the parsed (and type-coerced) value.
 */
export const validate = (schemas) => (req, _res, next) => {
  for (const source of ['body', 'query', 'params']) {
    if (!schemas[source]) continue;

    try {
      req[source] = schemas[source].parse(req[source]);
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.issues.map((issue) => ({
          field: issue.path.join('.') || source,
          message: issue.message,
        }));
        return next(new BadRequestError('Validation failed', details));
      }
      return next(error);
    }
  }
  return next();
};

export default validate;
