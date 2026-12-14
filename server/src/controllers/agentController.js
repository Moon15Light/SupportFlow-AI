import bcrypt from 'bcryptjs';
import prisma from '../config/prisma.js';
import { publicUser } from '../utils/serialize.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';
import { logActivity, ACTIONS } from '../services/activityService.js';

const SALT_ROUNDS = 12;

/** GET /api/agents — list every admin/agent with workload counters. */
export async function listAgents(_req, res) {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });

  const tickets = await prisma.ticket.findMany({
    where: { assignedTo: { not: null } },
    select: { assignedTo: true, status: true },
  });

  const counts = new Map();
  for (const t of tickets) {
    const entry = counts.get(t.assignedTo) || { assigned: 0, open: 0, resolved: 0 };
    entry.assigned += 1;
    if (['Open', 'InProgress', 'Pending'].includes(t.status)) entry.open += 1;
    if (['Resolved', 'Closed'].includes(t.status)) entry.resolved += 1;
    counts.set(t.assignedTo, entry);
  }

  res.json({
    success: true,
    data: {
      agents: users.map((u) => ({
        ...publicUser(u),
        workload: counts.get(u.id) || { assigned: 0, open: 0, resolved: 0 },
      })),
    },
  });
}

/** POST /api/agents — ADMIN creates an agent/admin account. */
export async function createAgent(req, res) {
  const { name, email, password, role } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({ data: { name, email, passwordHash, role } });

  await logActivity({
    userId: req.user.id,
    action: ACTIONS.AGENT_CREATED,
    details: `${req.user.name} created ${role.toLowerCase()} account for ${name}`,
  });

  res.status(201).json({ success: true, data: { agent: publicUser(user) } });
}

/** PUT /api/agents/:id — ADMIN edits name/role. */
export async function updateAgent(req, res) {
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) throw new NotFoundError('Agent not found');

  const { name, role } = req.body;
  const data = {};
  if (name !== undefined) data.name = name;
  if (role !== undefined && role !== target.role) {
    if (target.id === req.user.id) throw new BadRequestError('You cannot change your own role');
    if (target.role === 'ADMIN') {
      const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
      if (adminCount <= 1) throw new BadRequestError('At least one admin must remain');
    }
    data.role = role;
  }
  if (!Object.keys(data).length) throw new BadRequestError('Nothing to update');

  const updated = await prisma.user.update({ where: { id: target.id }, data });

  await logActivity({
    userId: req.user.id,
    action: ACTIONS.AGENT_UPDATED,
    details: `${req.user.name} updated ${target.name}${data.role ? ` → ${data.role}` : ''}`,
  });

  res.json({ success: true, data: { agent: publicUser(updated) } });
}

/** DELETE /api/agents/:id — ADMIN removes an account and unassigns their tickets. */
export async function deleteAgent(req, res) {
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) throw new NotFoundError('Agent not found');
  if (target.id === req.user.id) throw new BadRequestError('You cannot delete your own account');

  if (target.role === 'ADMIN') {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    if (adminCount <= 1) throw new BadRequestError('At least one admin must remain');
  }

  await prisma.ticket.updateMany({
    where: { assignedTo: target.id },
    data: { assignedTo: null },
  });
  await prisma.user.delete({ where: { id: target.id } });

  await logActivity({
    userId: req.user.id,
    action: ACTIONS.AGENT_DELETED,
    details: `${req.user.name} removed ${target.name} (${target.email})`,
  });

  res.json({ success: true, data: { message: `${target.name} was removed` } });
}
