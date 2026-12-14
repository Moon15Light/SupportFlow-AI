import prisma from '../config/prisma.js';
import { serializeTicket } from '../utils/serialize.js';
import { accessibleTicketsWhere, UNASSIGNED_WHERE, TICKET_INCLUDE } from '../services/ticketService.js';
import { getRecentActivity } from '../services/activityService.js';

const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

/** Build an array of the last `days` day-keys (oldest → newest). */
function lastNDays(days) {
  const out = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

/** GET /api/dashboard/stats — every number derived from real DB records. */
export async function getStats(req, res) {
  const scope = accessibleTicketsWhere(req.user);

  const [
    total, open, inProgress, pending, resolved, closed, highPriority, unassigned, aiPending, aiFailed,
  ] = await Promise.all([
    prisma.ticket.count({ where: scope }),
    prisma.ticket.count({ where: { AND: [scope, { status: 'Open' }] } }),
    prisma.ticket.count({ where: { AND: [scope, { status: 'InProgress' }] } }),
    prisma.ticket.count({ where: { AND: [scope, { status: 'Pending' }] } }),
    prisma.ticket.count({ where: { AND: [scope, { status: 'Resolved' }] } }),
    prisma.ticket.count({ where: { AND: [scope, { status: 'Closed' }] } }),
    prisma.ticket.count({ where: { AND: [scope, { priority: 'High', status: { in: ['Open', 'InProgress', 'Pending'] } }] } }),
    prisma.ticket.count({ where: { AND: [scope, UNASSIGNED_WHERE] } }),
    prisma.ticket.count({ where: { AND: [scope, { aiAnalysisStatus: 'PENDING' }] } }),
    prisma.ticket.count({ where: { AND: [scope, { aiAnalysisStatus: 'FAILED' }] } }),
  ]);

  // Average resolution time over resolved/closed tickets that have a replyApprovedAt or updatedAt.
  const resolvedSamples = await prisma.ticket.findMany({
    where: { AND: [scope, { status: { in: ['Resolved', 'Closed'] } }] },
    select: { createdAt: true, updatedAt: true },
    take: 200,
    orderBy: { updatedAt: 'desc' },
  });
  const avgResolutionHours = resolvedSamples.length
    ? Number(
      (
        resolvedSamples.reduce((sum, t) => sum + (new Date(t.updatedAt) - new Date(t.createdAt)), 0) /
        resolvedSamples.length /
        3_600_000
      ).toFixed(1),
    )
    : 0;

  const resolutionRate = total ? Math.round(((resolved + closed) / total) * 100) : 0;

  res.json({
    success: true,
    data: {
      totalTickets: total,
      openTickets: open,
      inProgressTickets: inProgress,
      pendingTickets: pending,
      resolvedTickets: resolved + closed,
      highPriorityTickets: highPriority,
      unassignedTickets: unassigned,
      aiPendingTickets: aiPending,
      aiFailedTickets: aiFailed,
      resolutionRate,
      avgResolutionHours,
    },
  });
}

/** GET /api/dashboard/charts — aggregated data for Recharts. */
export async function getCharts(req, res) {
  const scope = accessibleTicketsWhere(req.user);

  const [tickets, agents] = await Promise.all([
    prisma.ticket.findMany({
      where: scope,
      select: {
        id: true, createdAt: true, category: true, priority: true, sentiment: true,
        status: true, assignedTo: true, assignedToUser: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.user.findMany({ select: { id: true, name: true, role: true } }),
  ]);

  // Tickets created over time (last 14 days, zero-filled)
  const days = lastNDays(14);
  const createdCounts = new Map(days.map((d) => [d, 0]));
  const resolvedCounts = new Map(days.map((d) => [d, 0]));

  for (const t of tickets) {
    const key = dayKey(t.createdAt);
    if (createdCounts.has(key)) createdCounts.set(key, createdCounts.get(key) + 1);
    if (['Resolved', 'Closed'].includes(t.status)) {
      const rkey = dayKey(new Date(t.createdAt));
      if (resolvedCounts.has(rkey)) resolvedCounts.set(rkey, resolvedCounts.get(rkey) + 1);
    }
  }

  const ticketsOverTime = days.map((d) => ({
    date: d,
    label: new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
    created: createdCounts.get(d),
    resolved: resolvedCounts.get(d),
  }));

  const tally = (key, values) => {
    const counts = new Map(values.map((v) => [v, 0]));
    for (const t of tickets) counts.set(t[key], (counts.get(t[key]) || 0) + 1);
    return [...counts.entries()].map(([name, value]) => ({ name, value }));
  };

  const byCategory = tally('category', ['Billing', 'Technical', 'Account', 'Delivery', 'General']);
  const byPriority = tally('priority', ['Low', 'Medium', 'High']);
  const bySentiment = tally('sentiment', ['Positive', 'Neutral', 'Negative']);
  const byStatus = tally('status', ['Open', 'InProgress', 'Pending', 'Resolved', 'Closed']);

  // Workload per agent
  const workloadMap = new Map(agents.map((a) => [a.id, { id: a.id, name: a.name, role: a.role, assigned: 0, open: 0, resolved: 0 }]));
  for (const t of tickets) {
    if (!t.assignedTo) continue;
    const entry = workloadMap.get(t.assignedTo);
    if (!entry) continue;
    entry.assigned += 1;
    if (['Open', 'InProgress', 'Pending'].includes(t.status)) entry.open += 1;
    if (['Resolved', 'Closed'].includes(t.status)) entry.resolved += 1;
  }
  const agentWorkload = [...workloadMap.values()].sort((a, b) => b.assigned - a.assigned);

  res.json({
    success: true,
    data: { ticketsOverTime, byCategory, byPriority, bySentiment, byStatus, agentWorkload },
  });
}

/** GET /api/dashboard/overview — recent / high-priority / resolved lists + activity feed. */
export async function getOverview(req, res) {
  const scope = accessibleTicketsWhere(req.user);

  const [recentTickets, highPriorityTickets, recentlyResolved, recentActivity] = await Promise.all([
    prisma.ticket.findMany({
      where: scope,
      include: TICKET_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.ticket.findMany({
      where: { AND: [scope, { priority: 'High', status: { in: ['Open', 'InProgress', 'Pending'] } }] },
      include: TICKET_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.ticket.findMany({
      where: { AND: [scope, { status: { in: ['Resolved', 'Closed'] } }] },
      include: TICKET_INCLUDE,
      orderBy: { updatedAt: 'desc' },
      take: 5,
    }),
    getRecentActivity(10),
  ]);

  res.json({
    success: true,
    data: {
      recentTickets: recentTickets.map(serializeTicket),
      highPriorityTickets: highPriorityTickets.map(serializeTicket),
      recentlyResolved: recentlyResolved.map(serializeTicket),
      recentActivity,
    },
  });
}
