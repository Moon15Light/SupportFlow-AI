import prisma from '../config/prisma.js';
import { NotFoundError, ForbiddenError } from '../utils/errors.js';

export const TICKET_INCLUDE = {
  assignedToUser: { select: { id: true, name: true, email: true, role: true } },
  createdByUser: { select: { id: true, name: true, email: true, role: true } },
};

/** Fetches a ticket or throws a 404. */
export async function getTicketOrThrow(id) {
  const ticket = await prisma.ticket.findUnique({ where: { id }, include: TICKET_INCLUDE });
  if (!ticket) throw new NotFoundError('Ticket not found');
  return ticket;
}

/**
 * Access rules:
 *  - ADMIN can access every ticket.
 *  - AGENT can access tickets assigned to them, tickets they created,
 *    and unassigned tickets (so they can pick work up).
 * Anything else is denied — preventing horizontal privilege escalation.
 */
export function assertTicketAccess(user, ticket) {
  if (!user) throw new ForbiddenError('Authentication required');
  if (user.role === 'ADMIN') return;
  const allowed =
    ticket.assignedTo === user.id ||
    ticket.createdBy === user.id ||
    ticket.assignedTo === null ||
    ticket.assignedTo === undefined;
  if (!allowed) {
    throw new ForbiddenError('You are not authorized to access this ticket');
  }
}

/** Agents may only modify tickets assigned to them (or created by them). */
export function assertTicketWriteAccess(user, ticket) {
  if (!user) throw new ForbiddenError('Authentication required');
  if (user.role === 'ADMIN') return;
  const allowed = ticket.assignedTo === user.id || ticket.createdBy === user.id;
  if (!allowed) {
    throw new ForbiddenError('You can only modify tickets that are assigned to you');
  }
}

/**
 * MongoDB quirk: an unset relation foreign key is stored as "missing" rather
 * than `null`, so Prisma's `{ assignedTo: null }` alone does not match it.
 * Combining both covers tickets that were never assigned and tickets whose
 * assignee was explicitly cleared.
 */
export const UNASSIGNED_WHERE = {
  OR: [{ assignedTo: null }, { assignedTo: { isSet: false } }],
};

/** Build the Prisma `where` clause that scopes a ticket list to the caller. */
export function accessibleTicketsWhere(user) {
  if (user.role === 'ADMIN') return {};
  return {
    OR: [
      { assignedTo: user.id },
      { createdBy: user.id },
      { assignedTo: null },
      { assignedTo: { isSet: false } },
    ],
  };
}
