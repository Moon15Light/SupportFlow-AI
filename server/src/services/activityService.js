import prisma from '../config/prisma.js';
import { serializeActivity } from '../utils/serialize.js';

/** Human-readable labels for the ActivityLog.action field. */
export const ACTIONS = {
  TICKET_CREATED: 'TICKET_CREATED',
  TICKET_UPDATED: 'TICKET_UPDATED',
  TICKET_DELETED: 'TICKET_DELETED',
  TICKET_ASSIGNED: 'TICKET_ASSIGNED',
  TICKET_UNASSIGNED: 'TICKET_UNASSIGNED',
  STATUS_CHANGED: 'STATUS_CHANGED',
  PRIORITY_CHANGED: 'PRIORITY_CHANGED',
  PRIORITY_OVERRIDDEN: 'PRIORITY_OVERRIDDEN',
  AI_ANALYSIS_COMPLETED: 'AI_ANALYSIS_COMPLETED',
  AI_ANALYSIS_FAILED: 'AI_ANALYSIS_FAILED',
  AI_REPLY_GENERATED: 'AI_REPLY_GENERATED',
  AI_REPLY_APPROVED: 'AI_REPLY_APPROVED',
  MESSAGE_ADDED: 'MESSAGE_ADDED',
  AGENT_CREATED: 'AGENT_CREATED',
  AGENT_UPDATED: 'AGENT_UPDATED',
  AGENT_DELETED: 'AGENT_DELETED',
};

/**
 * Records an activity entry. Never throws — a logging failure must not
 * break the primary operation.
 */
export async function logActivity({ ticketId = null, userId = null, action, details = null }) {
  try {
    await prisma.activityLog.create({
      data: {
        ...(ticketId ? { ticket: { connect: { id: ticketId } } } : {}),
        ...(userId ? { user: { connect: { id: userId } } } : {}),
        action,
        details,
      },
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[activity] failed to record activity:', error.message);
  }
}

export async function getTicketActivity(ticketId, limit = 50) {
  const logs = await prisma.activityLog.findMany({
    where: { ticketId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { user: { select: { id: true, name: true, role: true } } },
  });
  return logs.map(serializeActivity);
}

export async function getRecentActivity(limit = 12) {
  const logs = await prisma.activityLog.findMany({
    where: { ticketId: { not: null } },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      user: { select: { id: true, name: true, role: true } },
      ticket: { select: { id: true, ticketNumber: true, subject: true } },
    },
  });
  return logs.map((log) => ({
    ...serializeActivity(log),
    ticket: log.ticket
      ? { id: log.ticket.id, ticketId: `SF-${log.ticket.ticketNumber}`, subject: log.ticket.subject }
      : null,
  }));
}
