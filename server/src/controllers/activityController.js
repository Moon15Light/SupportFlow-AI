import { getTicketActivity, getRecentActivity } from '../services/activityService.js';
import { getTicketOrThrow, assertTicketAccess } from '../services/ticketService.js';

/** GET /api/tickets/:id/activity */
export async function ticketActivity(req, res) {
  const ticket = await getTicketOrThrow(req.params.id);
  assertTicketAccess(req.user, ticket);

  const activity = await getTicketActivity(ticket.id);
  res.json({ success: true, data: { activity } });
}

/** GET /api/activity — global recent activity feed. */
export async function recentActivity(_req, res) {
  const activity = await getRecentActivity(20);
  res.json({ success: true, data: { activity } });
}
