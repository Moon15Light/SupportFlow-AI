import prisma from '../config/prisma.js';
import { nextTicketNumber } from '../utils/ticketNumber.js';
import { serializeTicket } from '../utils/serialize.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import {
  TICKET_INCLUDE,
  getTicketOrThrow,
  assertTicketAccess,
  assertTicketWriteAccess,
  accessibleTicketsWhere,
  UNASSIGNED_WHERE,
} from '../services/ticketService.js';
import { analyzeTicket as runGeminiAnalysis } from '../services/geminiService.js';
import { logActivity, ACTIONS } from '../services/activityService.js';
import { env } from '../config/env.js';
import { AiServiceError } from '../services/geminiService.js';

const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };
const STATUS_WEIGHT = { Open: 5, InProgress: 4, Pending: 3, Resolved: 2, Closed: 1 };

/**
 * Runs Gemini classification on a ticket and persists the outcome.
 * On any failure the ticket is flagged FAILED and keeps its safe defaults —
 * ticket creation must never depend on the AI being available.
 */
async function analyzeAndPersist(ticket, userId) {
  try {
    const result = await runGeminiAnalysis(ticket);

    // Respect values a human already set manually before AI ran.
    const updated = await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        category: ticket.categoryOverridden ? ticket.category : result.category,
        sentiment: ticket.sentimentOverridden ? ticket.sentiment : result.sentiment,
        priority: ticket.priorityOverridden ? ticket.priority : result.priority,
        aiReason: result.reason,
        aiAnalysisStatus: 'COMPLETED',
        aiAnalyzedAt: new Date(),
      },
      include: TICKET_INCLUDE,
    });

    await logActivity({
      ticketId: ticket.id,
      userId,
      action: ACTIONS.AI_ANALYSIS_COMPLETED,
      details: `AI classified as ${result.category} · ${result.priority} priority · ${result.sentiment} sentiment`,
    });

    return { ticket: updated, analysis: result, error: null };
  } catch (error) {
    const reason = error instanceof AiServiceError ? error.message : 'AI analysis failed';

    const updated = await prisma.ticket.update({
      where: { id: ticket.id },
      data: { aiAnalysisStatus: 'FAILED', aiReason: null },
      include: TICKET_INCLUDE,
    });

    await logActivity({
      ticketId: ticket.id,
      userId,
      action: ACTIONS.AI_ANALYSIS_FAILED,
      details: reason.slice(0, 250),
    });

    return { ticket: updated, analysis: null, error: reason };
  }
}

/** GET /api/tickets */
export async function listTickets(req, res) {
  const {
    page, limit, search, status, priority, category, sentiment, assignedTo, sortBy, order,
  } = req.query;

  const filters = [];

  if (status && status !== 'all') filters.push({ status });
  if (priority && priority !== 'all') filters.push({ priority });
  if (category && category !== 'all') filters.push({ category });
  if (sentiment && sentiment !== 'all') filters.push({ sentiment });

  if (assignedTo === 'me') filters.push({ assignedTo: req.user.id });
  else if (assignedTo === 'unassigned') filters.push(UNASSIGNED_WHERE);
  else if (assignedTo && assignedTo !== 'all') filters.push({ assignedTo });

  if (search) {
    const rx = { contains: search, mode: 'insensitive' };
    filters.push({
      OR: [
        { subject: rx },
        { customerName: rx },
        { customerEmail: rx },
        { description: rx },
      ],
    });
  }

  const where = { AND: [accessibleTicketsWhere(req.user), ...filters] };

  // Fetch, then sort in-memory for priority/status (enum ordering can't be
  // expressed in a Mongo sort), or let the DB sort on dates.
  const needsCustomSort = sortBy === 'priority' || sortBy === 'status';

  const [total, tickets] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      include: TICKET_INCLUDE,
      orderBy: needsCustomSort ? { createdAt: 'desc' } : { [sortBy]: order },
      take: needsCustomSort ? undefined : limit,
      skip: needsCustomSort ? undefined : (page - 1) * limit,
    }),
  ]);

  let rows = tickets;
  if (needsCustomSort) {
    const weight = sortBy === 'priority' ? PRIORITY_WEIGHT : STATUS_WEIGHT;
    const dir = order === 'asc' ? 1 : -1;
    rows = [...tickets]
      .sort((a, b) => (weight[a[sortBy]] - weight[b[sortBy]]) * dir || new Date(b.createdAt) - new Date(a.createdAt))
      .slice((page - 1) * limit, page * limit);
  }

  res.json({
    success: true,
    data: {
      tickets: rows.map(serializeTicket),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    },
  });
}

/** POST /api/tickets */
export async function createTicket(req, res) {
  const { subject, customerName, customerEmail, description, assignedTo, status, runAiAnalysis } = req.body;
  const autoAnalyze = runAiAnalysis ?? (req.body.category === undefined || req.body.priority === undefined);

  if (assignedTo) {
    const agent = await prisma.user.findUnique({ where: { id: assignedTo } });
    if (!agent) throw new BadRequestError('Assigned agent does not exist');
  }

  const ticketNumber = await nextTicketNumber();

  let ticket = await prisma.ticket.create({
    data: {
      ticketNumber,
      subject,
      customerName,
      customerEmail,
      description,
      category: req.body.category ?? 'General',
      priority: req.body.priority ?? 'Medium',
      status: status ?? 'Open',
      categoryOverridden: req.body.category !== undefined,
      priorityOverridden: req.body.priority !== undefined,
      ...(assignedTo ? { assignedToUser: { connect: { id: assignedTo } } } : {}),
      createdByUser: { connect: { id: req.user.id } },
    },
    include: TICKET_INCLUDE,
  });

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: ACTIONS.TICKET_CREATED,
    details: `${req.user.name} created ticket SF-${ticketNumber}`,
  });

  // Store the customer's original message in the conversation thread.
  await prisma.ticketMessage.create({
    data: {
      ticket: { connect: { id: ticket.id } },
      senderType: 'CUSTOMER',
      message: description,
      isAiGenerated: false,
      isApproved: true,
    },
  });

  let aiError = null;
  if (autoAnalyze) {
    const result = await analyzeAndPersist(ticket, req.user.id);
    ticket = result.ticket;
    aiError = result.error;
  }

  res.status(201).json({
    success: true,
    data: { ticket: serializeTicket(ticket), ...(aiError ? { aiWarning: aiError } : {}) },
  });
}

/** GET /api/tickets/:id */
export async function getTicket(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketAccess(req.user, ticket);
  res.json({ success: true, data: { ticket: serializeTicket(ticket) } });
}

/** PUT /api/tickets/:id */
export async function updateTicket(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  const { assignedTo, priority, category, sentiment, status, ...rest } = req.body;
  const data = { ...rest };
  const activities = [];

  if (priority !== undefined && priority !== ticket.priority) {
    data.priority = priority;
    data.priorityOverridden = true;
    data.priorityOverriddenBy = req.user.id;
    activities.push({
      action: ACTIONS.PRIORITY_CHANGED,
      details: `${req.user.name} changed priority from ${ticket.priority} to ${priority}`,
    });
  }
  if (category !== undefined && category !== ticket.category) {
    data.category = category;
    data.categoryOverridden = true;
    activities.push({
      action: ACTIONS.TICKET_UPDATED,
      details: `${req.user.name} changed category from ${ticket.category} to ${category}`,
    });
  }
  if (sentiment !== undefined && sentiment !== ticket.sentiment) {
    data.sentiment = sentiment;
    data.sentimentOverridden = true;
  }
  if (status !== undefined && status !== ticket.status) {
    data.status = status;
    activities.push({
      action: ACTIONS.STATUS_CHANGED,
      details: `${req.user.name} changed status from ${ticket.status} to ${status}`,
    });
  }
  if (assignedTo !== undefined && assignedTo !== ticket.assignedTo) {
    if (assignedTo) {
      const agent = await prisma.user.findUnique({ where: { id: assignedTo } });
      if (!agent) throw new BadRequestError('Assigned agent does not exist');
      data.assignedToUser = { connect: { id: assignedTo } };
      activities.push({
        action: ACTIONS.TICKET_ASSIGNED,
        details: `${req.user.name} assigned ticket to ${agent.name}`,
      });
    } else {
      data.assignedToUser = { disconnect: true };
      activities.push({
        action: ACTIONS.TICKET_UNASSIGNED,
        details: `${req.user.name} removed the assignee`,
      });
    }
  }

  if (Object.keys(data).length === 0) throw new BadRequestError('No changes to apply');

  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data,
    include: TICKET_INCLUDE,
  });

  for (const activity of activities) {
    await logActivity({ ticketId: ticket.id, userId: req.user.id, ...activity });
  }

  res.json({ success: true, data: { ticket: serializeTicket(updated) } });
}

/** DELETE /api/tickets/:id — ADMIN only (enforced in routes) */
export async function deleteTicket(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);

  await prisma.ticketMessage.deleteMany({ where: { ticketId: ticket.id } });
  await prisma.activityLog.deleteMany({ where: { ticketId: ticket.id } });
  await prisma.ticket.delete({ where: { id: ticket.id } });

  res.json({ success: true, data: { message: `Ticket SF-${ticket.ticketNumber} deleted` } });
}

/** PATCH /api/tickets/:id/assign */
export async function assignTicket(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  const { assignedTo } = req.body;
  let details;

  if (assignedTo) {
    const agent = await prisma.user.findUnique({ where: { id: assignedTo } });
    if (!agent) throw new BadRequestError('Assigned agent does not exist');
    if (ticket.assignedTo === assignedTo) throw new BadRequestError('Ticket is already assigned to this agent');
    details = `${req.user.name} assigned ticket to ${agent.name}`;
  } else {
    if (!ticket.assignedTo) throw new BadRequestError('Ticket is already unassigned');
    details = `${req.user.name} unassigned the ticket`;
  }

  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: assignedTo
      ? { assignedToUser: { connect: { id: assignedTo } } }
      : { assignedToUser: { disconnect: true } },
    include: TICKET_INCLUDE,
  });

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: assignedTo ? ACTIONS.TICKET_ASSIGNED : ACTIONS.TICKET_UNASSIGNED,
    details,
  });

  res.json({ success: true, data: { ticket: serializeTicket(updated) } });
}

/** PATCH /api/tickets/:id/status */
export async function updateStatus(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  const { status } = req.body;
  if (status === ticket.status) throw new BadRequestError(`Ticket is already ${status}`);

  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: { status },
    include: TICKET_INCLUDE,
  });

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: ACTIONS.STATUS_CHANGED,
    details: `${req.user.name} changed status from ${ticket.status} to ${status}`,
  });

  res.json({ success: true, data: { ticket: serializeTicket(updated) } });
}

/** PATCH /api/tickets/:id/priority */
export async function updatePriority(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  const { priority } = req.body;
  if (priority === ticket.priority) throw new BadRequestError(`Ticket is already ${priority} priority`);

  const wasAiPriority = !ticket.priorityOverridden;

  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: { priority, priorityOverridden: true, priorityOverriddenBy: req.user.id },
    include: TICKET_INCLUDE,
  });

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: wasAiPriority ? ACTIONS.PRIORITY_OVERRIDDEN : ACTIONS.PRIORITY_CHANGED,
    details: `${req.user.name} changed priority from ${ticket.priority} to ${priority}`,
  });

  res.json({ success: true, data: { ticket: serializeTicket(updated) } });
}

/** GET /api/tickets/:id/messages */
export async function listMessages(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketAccess(req.user, ticket);

  const messages = await prisma.ticketMessage.findMany({
    where: { ticketId: ticket.id },
    orderBy: { createdAt: 'asc' },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });

  res.json({
    success: true,
    data: {
      messages: messages.map((m) => ({
        id: m.id,
        ticketId: m.ticketId,
        senderType: m.senderType,
        message: m.message,
        isAiGenerated: m.isAiGenerated,
        isApproved: m.isApproved,
        createdAt: m.createdAt,
        sender: m.sender ? { id: m.sender.id, name: m.sender.name, role: m.sender.role } : null,
      })),
    },
  });
}

/** POST /api/tickets/:id/messages */
export async function addMessage(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  const created = await prisma.ticketMessage.create({
    data: {
      ticket: { connect: { id: ticket.id } },
      sender: { connect: { id: req.user.id } },
      senderType: 'AGENT',
      message: req.body.message,
    },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: ACTIONS.MESSAGE_ADDED,
    details: `${req.user.name} added a reply to the conversation`,
  });

  res.status(201).json({
    success: true,
    data: {
      message: {
        id: created.id,
        ticketId: created.ticketId,
        senderType: created.senderType,
        message: created.message,
        isAiGenerated: created.isAiGenerated,
        isApproved: created.isApproved,
        createdAt: created.createdAt,
        sender: created.sender,
      },
    },
  });
}

export { analyzeAndPersist, env as aiEnv };
