/**
 * Central place for shaping API responses so that sensitive fields
 * (e.g. passwordHash) can never leak to the client.
 */

export const publicUser = (user) => {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

export const serializeTicket = (ticket) => {
  if (!ticket) return null;

  const {
    assignedToUser,
    createdByUser,
    ticketNumber,
    ...rest
  } = ticket;

  return {
    ...rest,
    ticketNumber,
    ticketId: `SF-${ticketNumber}`,
    assignedTo: assignedToUser
      ? { id: assignedToUser.id, name: assignedToUser.name, email: assignedToUser.email, role: assignedToUser.role }
      : null,
    createdBy: createdByUser
      ? { id: createdByUser.id, name: createdByUser.name, email: createdByUser.email, role: createdByUser.role }
      : null,
    // Drop raw foreign keys + nested users from the payload
    assignedToId: ticket.assignedTo ?? null,
    createdById: ticket.createdBy ?? null,
  };
};

export const serializeMessage = (message) => {
  if (!message) return null;
  return {
    id: message.id,
    ticketId: message.ticketId,
    senderType: message.senderType,
    message: message.message,
    isAiGenerated: message.isAiGenerated,
    isApproved: message.isApproved,
    createdAt: message.createdAt,
    sender: message.sender
      ? { id: message.sender.id, name: message.sender.name, role: message.sender.role }
      : null,
  };
};

export const serializeActivity = (activity) => {
  if (!activity) return null;
  return {
    id: activity.id,
    ticketId: activity.ticketId,
    action: activity.action,
    details: activity.details,
    createdAt: activity.createdAt,
    user: activity.user
      ? { id: activity.user.id, name: activity.user.name, role: activity.user.role }
      : null,
  };
};
