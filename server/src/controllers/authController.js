import bcrypt from 'bcryptjs';
import prisma from '../config/prisma.js';
import { signToken } from '../utils/jwt.js';
import { publicUser } from '../utils/serialize.js';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors.js';
import { logActivity, ACTIONS } from '../services/activityService.js';

const SALT_ROUNDS = 12;

/**
 * POST /api/auth/register
 * Self-registration always creates an AGENT account — the `role` field in the
 * request body is ignored for public sign-ups so nobody can self-promote to ADMIN.
 * (Admins are created by the seed script or by an existing admin via /api/agents.)
 */
export async function register(req, res) {
  const { name, email, password } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: 'AGENT' },
  });

  const token = signToken(user);
  res.status(201).json({ success: true, data: { token, user: publicUser(user) } });
}

/** POST /api/auth/login */
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  // Same generic message for unknown email and wrong password (no account enumeration).
  if (!user) throw new UnauthorizedError('Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new UnauthorizedError('Invalid email or password');

  const token = signToken(user);
  res.json({ success: true, data: { token, user: publicUser(user) } });
}

/** POST /api/auth/logout — JWTs are stateless; client discards the token. */
export async function logout(_req, res) {
  res.json({ success: true, data: { message: 'Logged out successfully' } });
}

/** GET /api/auth/me */
export async function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

/** PUT /api/auth/me */
export async function updateProfile(req, res) {
  const { name, email } = req.body;
  const data = {};

  if (name !== undefined) data.name = name;
  if (email !== undefined && email !== req.user.email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictError('That email is already in use');
    data.email = email;
  }

  if (!Object.keys(data).length) throw new BadRequestError('Nothing to update');

  const updated = await prisma.user.update({ where: { id: req.user.id }, data });
  res.json({ success: true, data: { user: publicUser(updated) } });
}

/** PUT /api/auth/me/password */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new UnauthorizedError('Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  await logActivity({
    userId: user.id,
    action: ACTIONS.AGENT_UPDATED,
    details: `${user.name} changed their password`,
  });

  res.json({ success: true, data: { message: 'Password updated successfully' } });
}
