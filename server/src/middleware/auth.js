import prisma from '../config/prisma.js';
import { verifyToken } from '../utils/jwt.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';
import { publicUser } from '../utils/serialize.js';

/**
 * Verifies the Bearer JWT and attaches the (fresh) user record to req.user.
 * The user is re-read from the database so deleted/role-changed accounts
 * immediately lose access.
 */
export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (!token || scheme?.toLowerCase() !== 'bearer') {
      throw new UnauthorizedError('Missing or malformed Authorization header');
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedError('Account no longer exists');

    req.user = publicUser(user);
    return next();
  } catch (error) {
    return next(error);
  }
}

/** Restricts a route to the given roles. Must run after `authenticate`. */
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new UnauthorizedError());
  if (!roles.includes(req.user.role)) {
    return next(new ForbiddenError(`This action requires one of the following roles: ${roles.join(', ')}`));
  }
  return next();
};

export const requireAdmin = authorize('ADMIN');
export const requireAgent = authorize('ADMIN', 'AGENT');
