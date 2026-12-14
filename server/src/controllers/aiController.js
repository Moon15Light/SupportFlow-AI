import prisma from '../config/prisma.js';
import { serializeTicket, serializeMessage } from '../utils/serialize.js';
import { BadRequestError, ServiceUnavailableError } from '../utils/errors.js';
import { TICKET_INCLUDE, getTicketOrThrow, assertTicketWriteAccess, assertTicketAccess } from '../services/ticketService.js';
import { analyzeTicket as geminiAnalyze, generateReply as geminiReply, AiServiceError } from '../services/geminiService.js';
import { logActivity, ACTIONS } from '../services/activityService.js';

const aiErrorResponse = (error) => {
  if (error instanceof AiServiceError) {
    return new ServiceUnavailableError(error.message, error.code);
  }
  return error;
};

/** POST /api/ai/analyze/:id — (re)run classification for a ticket. */
export async function analyzeTicket(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  let result;
  try {
    result = await geminiAnalyze(ticket);
  } catch (error) {
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { aiAnalysisStatus: 'FAILED' },
    });
    await logActivity({
      ticketId: ticket.id,
      userId: req.user.id,
      action: ACTIONS.AI_ANALYSIS_FAILED,
      details: (error.message || 'AI analysis failed').slice(0, 250),
    });
    throw aiErrorResponse(error);
  }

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
    userId: req.user.id,
    action: ACTIONS.AI_ANALYSIS_COMPLETED,
    details: `${req.user.name} re-ran AI analysis — ${result.category} · ${result.priority} · ${result.sentiment}`,
  });

  res.json({ success: true, data: { ticket: serializeTicket(updated), analysis: result } });
}

/** POST /api/ai/generate-reply/:id — creates a SUGGESTED reply (not sent). */
export async function generateReply(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  let result;
  try {
    result = await geminiReply(ticket);
  } catch (error) {
    throw aiErrorResponse(error);
  }

  const [updated, message] = await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: { aiSuggestedReply: result.reply, aiReplyGeneratedAt: new Date() },
      include: TICKET_INCLUDE,
    }),
    prisma.ticketMessage.create({
      data: {
        ticket: { connect: { id: ticket.id } },
        senderType: 'AI',
        message: result.reply,
        isAiGenerated: true,
        isApproved: false,
      },
    }),
  ]);

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: ACTIONS.AI_REPLY_GENERATED,
    details: `${req.user.name} generated an AI reply suggestion — awaiting human approval`,
  });

  res.status(201).json({
    success: true,
    data: { ticket: serializeTicket(updated), message: serializeMessage(message), reply: result.reply },
  });
}

/**
 * POST /api/ai/approve-reply/:id
 * Records a human-approved reply in the conversation history.
 * Nothing is emailed or sent externally — approval only stores it.
 */
export async function approveReply(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketWriteAccess(req.user, ticket);

  const { messageId, reply } = req.body;
  const finalText = (reply ?? ticket.aiSuggestedReply ?? '').trim();

  if (!finalText) throw new BadRequestError('There is no reply to approve. Generate an AI reply first.');

  let message;

  if (messageId) {
    const existing = await prisma.ticketMessage.findUnique({ where: { id: messageId } });
    if (!existing || existing.ticketId !== ticket.id) {
      throw new BadRequestError('Reply suggestion not found for this ticket');
    }
    if (existing.isApproved) throw new BadRequestError('This reply has already been approved');

    message = await prisma.ticketMessage.update({
      where: { id: existing.id },
      data: {
        message: finalText,
        isApproved: true,
        sender: { connect: { id: req.user.id } },
      },
    });
  } else {
    message = await prisma.ticketMessage.create({
      data: {
        ticket: { connect: { id: ticket.id } },
        sender: { connect: { id: req.user.id } },
        senderType: 'AGENT',
        message: finalText,
        isAiGenerated: true,
        isApproved: true,
      },
    });
  }

  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      aiSuggestedReply: null,
      replyApprovedAt: new Date(),
      status: ticket.status === 'Open' ? 'InProgress' : ticket.status,
    },
    include: TICKET_INCLUDE,
  });

  await logActivity({
    ticketId: ticket.id,
    userId: req.user.id,
    action: ACTIONS.AI_REPLY_APPROVED,
    details: `${req.user.name} reviewed and approved a reply`,
  });

  // Reload the message so the sender relation is populated for the response.
  const fullMessage = await prisma.ticketMessage.findUnique({
    where: { id: message.id },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });

  res.json({
    success: true,
    data: {
      ticket: serializeTicket(updated),
      message: serializeMessage(fullMessage),
      note: 'Reply approved and recorded in the ticket conversation. No external message was sent.',
    },
  });
}

/** GET /api/ai/status — reports whether Gemini is configured (no secrets returned). */
export async function getAiStatus(req, res) {
  const { isGeminiConfigured } = await import('../config/env.js');
  res.json({
    success: true,
    data: {
      configured: isGeminiConfigured(),
      model: (await import('../config/env.js')).env.geminiModel,
    },
  });
}

export { assertTicketAccess };
