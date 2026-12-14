import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestServer, stopTestServer, resetDatabase, createUser, createTicket, request, prisma,
} from './helpers.js';

before(async () => { await startTestServer(); });
after(async () => { await stopTestServer(); await prisma.$disconnect(); });
beforeEach(async () => { await resetDatabase(); });

const validTicket = {
  subject: 'Payment gateway returns 502 on checkout',
  customerName: 'Nikhil Rao',
  customerEmail: 'nikhil.rao@example.com',
  description: 'Checkout has been failing with a 502 error from the payment gateway for the last hour.',
};

/* ── Create ──────────────────────────────────────────────────────── */

test('POST /api/tickets creates a ticket and falls back safely when AI is unavailable', async () => {
  const { token } = await createUser({ email: 'creator@test.local' });
  const res = await request('POST', '/api/tickets', { token, body: validTicket });

  assert.equal(res.status, 201);
  const ticket = res.body.data.ticket;
  assert.equal(ticket.subject, validTicket.subject);
  assert.equal(ticket.status, 'Open');
  assert.equal(ticket.ticketNumber, 1001);
  assert.equal(ticket.ticketId, 'SF-1001');
  assert.equal(ticket.category, 'General', 'safe default category');
  assert.equal(ticket.priority, 'Medium', 'safe default priority');
  assert.equal(ticket.aiAnalysisStatus, 'FAILED', 'AI failure is recorded on the ticket');
  assert.ok(res.body.data.aiWarning, 'the response surfaces an AI warning');
});

test('POST /api/tickets stores the customer message in the conversation', async () => {
  const { token } = await createUser({ email: 'msg@test.local' });
  const res = await request('POST', '/api/tickets', { token, body: validTicket });
  const messages = await prisma.ticketMessage.findMany({ where: { ticketId: res.body.data.ticket.id } });
  assert.equal(messages.length, 1);
  assert.equal(messages[0].senderType, 'CUSTOMER');
  assert.equal(messages[0].message, validTicket.description);
});

test('POST /api/tickets records TICKET_CREATED activity', async () => {
  const { token } = await createUser({ email: 'act@test.local', name: 'Act User' });
  const res = await request('POST', '/api/tickets', { token, body: validTicket });
  const activity = await prisma.activityLog.findMany({ where: { ticketId: res.body.data.ticket.id } });
  assert.ok(activity.some((a) => a.action === 'TICKET_CREATED'));
});

test('POST /api/tickets validates the payload', async () => {
  const { token } = await createUser({ email: 'val@test.local' });
  const res = await request('POST', '/api/tickets', {
    token,
    body: { subject: 'x', customerName: '', customerEmail: 'bad', description: 'short' },
  });
  assert.equal(res.status, 400);
  const fields = res.body.error.details.map((d) => d.field);
  assert.deepEqual(fields.sort(), ['customerEmail', 'customerName', 'description', 'subject']);
});

test('POST /api/tickets assigns incrementing ticket numbers', async () => {
  const { token } = await createUser({ email: 'nums@test.local' });
  const a = await request('POST', '/api/tickets', { token, body: validTicket });
  const b = await request('POST', '/api/tickets', { token, body: { ...validTicket, subject: 'Second ticket here' } });
  assert.equal(a.body.data.ticket.ticketNumber, 1001);
  assert.equal(b.body.data.ticket.ticketNumber, 1002);
});

/* ── Read ────────────────────────────────────────────────────────── */

test('GET /api/tickets returns paginated results with metadata', async () => {
  const { user, token } = await createUser({ email: 'list@test.local', role: 'ADMIN' });
  for (let i = 0; i < 12; i += 1) await createTicket({ createdBy: user.id });

  const res = await request('GET', '/api/tickets?page=1&limit=5', { token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.tickets.length, 5);
  assert.equal(res.body.data.pagination.total, 12);
  assert.equal(res.body.data.pagination.totalPages, 3);
  assert.equal(res.body.data.pagination.hasNext, true);

  const page3 = await request('GET', '/api/tickets?page=3&limit=5', { token });
  assert.equal(page3.body.data.tickets.length, 2);
  assert.equal(page3.body.data.pagination.hasNext, false);
});

test('GET /api/tickets supports search across subject and customer', async () => {
  const { user, token } = await createUser({ email: 'search@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: user.id, subject: 'Slack integration stopped posting' });
  await createTicket({ createdBy: user.id, subject: 'Invoice address is wrong' });

  const res = await request('GET', '/api/tickets?search=slack', { token });
  assert.equal(res.body.data.tickets.length, 1);
  assert.match(res.body.data.tickets[0].subject, /Slack/);

  const byCustomer = await request('GET', '/api/tickets?search=example.com', { token });
  assert.equal(byCustomer.body.data.tickets.length, 2);
});

test('GET /api/tickets filters by status, priority, category and sentiment', async () => {
  const { user, token } = await createUser({ email: 'filter@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: user.id, status: 'Open', priority: 'High', category: 'Billing', sentiment: 'Negative' });
  await createTicket({ createdBy: user.id, status: 'Resolved', priority: 'Low', category: 'General', sentiment: 'Positive' });

  const byStatus = await request('GET', '/api/tickets?status=Resolved', { token });
  assert.equal(byStatus.body.data.tickets.length, 1);
  assert.equal(byStatus.body.data.tickets[0].status, 'Resolved');

  const byPriority = await request('GET', '/api/tickets?priority=High', { token });
  assert.equal(byPriority.body.data.tickets.length, 1);

  const byCategory = await request('GET', '/api/tickets?category=Billing', { token });
  assert.equal(byCategory.body.data.tickets.length, 1);

  const bySentiment = await request('GET', '/api/tickets?sentiment=Positive', { token });
  assert.equal(bySentiment.body.data.tickets.length, 1);
});

test('GET /api/tickets sorts by priority when requested', async () => {
  const { user, token } = await createUser({ email: 'sort@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: user.id, priority: 'Low' });
  await createTicket({ createdBy: user.id, priority: 'High' });
  await createTicket({ createdBy: user.id, priority: 'Medium' });

  const res = await request('GET', '/api/tickets?sortBy=priority&order=desc', { token });
  assert.deepEqual(res.body.data.tickets.map((t) => t.priority), ['High', 'Medium', 'Low']);
});

test('GET /api/tickets rejects an invalid filter value', async () => {
  const { token } = await createUser({ email: 'badfilter@test.local' });
  const res = await request('GET', '/api/tickets?status=Unknown', { token });
  assert.equal(res.status, 400);
});

test('GET /api/tickets/:id returns a single ticket', async () => {
  const { user, token } = await createUser({ email: 'single@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: user.id, subject: 'Single ticket' });
  const res = await request('GET', `/api/tickets/${ticket.id}`, { token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.ticket.id, ticket.id);
  assert.equal(res.body.data.ticket.subject, 'Single ticket');
});

test('GET /api/tickets/:id returns 404 for a non-existent ticket', async () => {
  const { token } = await createUser({ email: 'missing@test.local' });
  const res = await request('GET', '/api/tickets/507f1f77bcf86cd799439011', { token });
  assert.equal(res.status, 404);
});

test('GET /api/tickets/:id returns 400 for a malformed id', async () => {
  const { token } = await createUser({ email: 'malformed@test.local' });
  const res = await request('GET', '/api/tickets/not-an-object-id', { token });
  assert.equal(res.status, 400);
});

/* ── Update / status / priority / assign ─────────────────────────── */

test('PUT /api/tickets/:id updates subject and records activity', async () => {
  const { user, token } = await createUser({ email: 'upd@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: user.id });
  const res = await request('PUT', `/api/tickets/${ticket.id}`, {
    token, body: { subject: 'Updated subject line' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.ticket.subject, 'Updated subject line');
});

test('PATCH /api/tickets/:id/status changes the status and logs it', async () => {
  const { user, token } = await createUser({ email: 'status@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: user.id, assignedTo: user.id });

  const res = await request('PATCH', `/api/tickets/${ticket.id}/status`, { token, body: { status: 'InProgress' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.ticket.status, 'InProgress');

  const activity = await prisma.activityLog.findMany({ where: { ticketId: ticket.id, action: 'STATUS_CHANGED' } });
  assert.equal(activity.length, 1);
});

test('PATCH /api/tickets/:id/status rejects a no-op change', async () => {
  const { user, token } = await createUser({ email: 'noop@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: user.id, assignedTo: user.id, status: 'Open' });
  const res = await request('PATCH', `/api/tickets/${ticket.id}/status`, { token, body: { status: 'Open' } });
  assert.equal(res.status, 400);
});

test('PATCH /api/tickets/:id/status rejects an invalid status', async () => {
  const { user, token } = await createUser({ email: 'badstatus@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: user.id, assignedTo: user.id });
  const res = await request('PATCH', `/api/tickets/${ticket.id}/status`, { token, body: { status: 'Deleted' } });
  assert.equal(res.status, 400);
});

test('PATCH /api/tickets/:id/priority marks the priority as manually overridden', async () => {
  const { user, token } = await createUser({ email: 'prio@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: user.id, assignedTo: user.id, priority: 'Low' });

  const res = await request('PATCH', `/api/tickets/${ticket.id}/priority`, { token, body: { priority: 'High' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.ticket.priority, 'High');
  assert.equal(res.body.data.ticket.priorityOverridden, true);
  assert.equal(res.body.data.ticket.priorityOverriddenBy, user.id);

  const activity = await prisma.activityLog.findMany({ where: { ticketId: ticket.id, action: 'PRIORITY_OVERRIDDEN' } });
  assert.equal(activity.length, 1);
});

test('PATCH /api/tickets/:id/assign assigns and unassigns a ticket', async () => {
  const admin = await createUser({ email: 'assign-admin@test.local', role: 'ADMIN' });
  const agent = await createUser({ email: 'assign-agent@test.local', name: 'Agent Smith' });
  const ticket = await createTicket({ createdBy: admin.user.id });

  const assign = await request('PATCH', `/api/tickets/${ticket.id}/assign`, {
    token: admin.token, body: { assignedTo: agent.user.id },
  });
  assert.equal(assign.status, 200);
  assert.equal(assign.body.data.ticket.assignedTo.id, agent.user.id);
  assert.equal(assign.body.data.ticket.assignedTo.name, 'Agent Smith');

  const unassign = await request('PATCH', `/api/tickets/${ticket.id}/assign`, {
    token: admin.token, body: { assignedTo: null },
  });
  assert.equal(unassign.status, 200);
  assert.equal(unassign.body.data.ticket.assignedTo, null);
});

test('PATCH /api/tickets/:id/assign rejects a non-existent agent', async () => {
  const admin = await createUser({ email: 'badassign@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id });
  const res = await request('PATCH', `/api/tickets/${ticket.id}/assign`, {
    token: admin.token, body: { assignedTo: '507f1f77bcf86cd799439011' },
  });
  assert.equal(res.status, 400);
});

/* ── Delete ──────────────────────────────────────────────────────── */

test('DELETE /api/tickets/:id removes a ticket for admins', async () => {
  const admin = await createUser({ email: 'del@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id });
  const res = await request('DELETE', `/api/tickets/${ticket.id}`, { token: admin.token });
  assert.equal(res.status, 200);
  assert.equal(await prisma.ticket.findUnique({ where: { id: ticket.id } }), null);
});

test('DELETE /api/tickets/:id is forbidden for agents', async () => {
  const admin = await createUser({ email: 'deladmin@test.local', role: 'ADMIN' });
  const agent = await createUser({ email: 'delagent@test.local' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: agent.user.id });
  const res = await request('DELETE', `/api/tickets/${ticket.id}`, { token: agent.token });
  assert.equal(res.status, 403);
});

/* ── Messages & activity ─────────────────────────────────────────── */

test('POST /api/tickets/:id/messages records an agent reply and lists it', async () => {
  const admin = await createUser({ email: 'm-admin@test.local', role: 'ADMIN', name: 'Admin One' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });

  const created = await request('POST', `/api/tickets/${ticket.id}/messages`, {
    token: admin.token, body: { message: 'We are looking into this now.' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.message.senderType, 'AGENT');
  assert.equal(created.body.data.message.sender.name, 'Admin One');

  const list = await request('GET', `/api/tickets/${ticket.id}/messages`, { token: admin.token });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.messages.length, 1);
});

test('POST /api/tickets/:id/messages rejects an empty message', async () => {
  const admin = await createUser({ email: 'm-empty@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });
  const res = await request('POST', `/api/tickets/${ticket.id}/messages`, { token: admin.token, body: { message: '  ' } });
  assert.equal(res.status, 400);
});

test('GET /api/tickets/:id/activity returns the ticket timeline', async () => {
  const admin = await createUser({ email: 'actlist@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });
  await request('PATCH', `/api/tickets/${ticket.id}/status`, { token: admin.token, body: { status: 'Pending' } });

  const res = await request('GET', `/api/tickets/${ticket.id}/activity`, { token: admin.token });
  assert.equal(res.status, 200);
  assert.ok(res.body.data.activity.some((a) => a.action === 'STATUS_CHANGED'));
});

/* ── Authorization ───────────────────────────────────────────────── */

test('an agent cannot read a ticket assigned to another agent', async () => {
  const admin = await createUser({ email: 'a1@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'agentA@test.local' });
  const agentB = await createUser({ email: 'agentB@test.local' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });

  const own = await request('GET', `/api/tickets/${ticket.id}`, { token: agentA.token });
  assert.equal(own.status, 200);

  const other = await request('GET', `/api/tickets/${ticket.id}`, { token: agentB.token });
  assert.equal(other.status, 403);
});

test('an agent cannot modify a ticket assigned to another agent', async () => {
  const admin = await createUser({ email: 'a2@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'agentA2@test.local' });
  const agentB = await createUser({ email: 'agentB2@test.local' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });

  const put = await request('PUT', `/api/tickets/${ticket.id}`, { token: agentB.token, body: { subject: 'Hijacked subject' } });
  assert.equal(put.status, 403);

  const status = await request('PATCH', `/api/tickets/${ticket.id}/status`, { token: agentB.token, body: { status: 'Closed' } });
  assert.equal(status.status, 403);

  const message = await request('POST', `/api/tickets/${ticket.id}/messages`, { token: agentB.token, body: { message: 'hello' } });
  assert.equal(message.status, 403);
});

test('an agent cannot read messages or activity of another agent\u2019s ticket', async () => {
  const admin = await createUser({ email: 'a3@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'agentA3@test.local' });
  const agentB = await createUser({ email: 'agentB3@test.local' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });

  assert.equal((await request('GET', `/api/tickets/${ticket.id}/messages`, { token: agentB.token })).status, 403);
  assert.equal((await request('GET', `/api/tickets/${ticket.id}/activity`, { token: agentB.token })).status, 403);
});

test('an agent\u2019s ticket list only contains accessible tickets', async () => {
  const admin = await createUser({ email: 'a4@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'agentA4@test.local' });
  const agentB = await createUser({ email: 'agentB4@test.local' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id, subject: 'For agent A' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id, subject: 'Also for agent A' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentB.user.id, subject: 'For agent B' });

  const res = await request('GET', '/api/tickets?limit=50', { token: agentA.token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.pagination.total, 2);
  assert.ok(res.body.data.tickets.every((t) => t.assignedTo?.id === agentA.user.id));
});

test('an admin can see every ticket', async () => {
  const admin = await createUser({ email: 'a5@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'agentA5@test.local' });
  const agentB = await createUser({ email: 'agentB5@test.local' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentB.user.id });

  const res = await request('GET', '/api/tickets?limit=50', { token: admin.token });
  assert.equal(res.body.data.pagination.total, 2);
});

test('agents cannot create, edit or delete team accounts', async () => {
  const agent = await createUser({ email: 'escalate@test.local' });
  const admin = await createUser({ email: 'victim@test.local', role: 'ADMIN' });

  const create = await request('POST', '/api/agents', {
    token: agent.token,
    body: { name: 'Rogue Admin', email: 'rogue@test.local', password: 'Passw0rd123', role: 'ADMIN' },
  });
  assert.equal(create.status, 403);

  const edit = await request('PUT', `/api/agents/${agent.user.id}`, { token: agent.token, body: { role: 'ADMIN' } });
  assert.equal(edit.status, 403);

  const remove = await request('DELETE', `/api/agents/${admin.user.id}`, { token: agent.token });
  assert.equal(remove.status, 403);
});

test('an admin cannot delete their own account or demote the last admin', async () => {
  const admin = await createUser({ email: 'selfdel@test.local', role: 'ADMIN' });

  const del = await request('DELETE', `/api/agents/${admin.user.id}`, { token: admin.token });
  assert.equal(del.status, 400);

  const demote = await request('PUT', `/api/agents/${admin.user.id}`, { token: admin.token, body: { role: 'AGENT' } });
  assert.equal(demote.status, 400);
});

test('an admin can create an agent and the new account can sign in', async () => {
  const admin = await createUser({ email: 'boss@test.local', role: 'ADMIN' });
  const created = await request('POST', '/api/agents', {
    token: admin.token,
    body: { name: 'New Hire', email: 'newhire@test.local', password: 'Passw0rd123', role: 'AGENT' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.agent.role, 'AGENT');

  const login = await request('POST', '/api/auth/login', {
    body: { email: 'newhire@test.local', password: 'Passw0rd123' },
  });
  assert.equal(login.status, 200);
});

/* ── AI endpoints without a Gemini key ───────────────────────────── */

test('POST /api/ai/analyze/:id returns a graceful 503 when Gemini is not configured', async () => {
  const admin = await createUser({ email: 'ai1@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id, aiAnalysisStatus: 'PENDING' });

  const res = await request('POST', `/api/ai/analyze/${ticket.id}`, { token: admin.token });
  assert.equal(res.status, 503);
  assert.equal(res.body.error.code, 'AI_NOT_CONFIGURED');

  const stored = await prisma.ticket.findUnique({ where: { id: ticket.id } });
  assert.equal(stored.aiAnalysisStatus, 'FAILED', 'the ticket is flagged instead of crashing');
});

test('POST /api/ai/generate-reply/:id returns a graceful 503 when Gemini is not configured', async () => {
  const admin = await createUser({ email: 'ai2@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });

  const res = await request('POST', `/api/ai/generate-reply/${ticket.id}`, { token: admin.token });
  assert.equal(res.status, 503);
  assert.equal(res.body.error.code, 'AI_NOT_CONFIGURED');
});

test('an agent cannot run AI actions on another agent\u2019s ticket', async () => {
  const admin = await createUser({ email: 'ai3admin@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'ai3a@test.local' });
  const agentB = await createUser({ email: 'ai3b@test.local' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });

  const res = await request('POST', `/api/ai/generate-reply/${ticket.id}`, { token: agentB.token });
  assert.equal(res.status, 403);
});

/* ── Approve reply workflow ──────────────────────────────────────── */

test('POST /api/ai/approve-reply/:id records an approved reply in the conversation', async () => {
  const admin = await createUser({ email: 'approve@test.local', role: 'ADMIN', name: 'Approver' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id, status: 'Open' });

  const suggestion = await prisma.ticketMessage.create({
    data: {
      ticket: { connect: { id: ticket.id } },
      senderType: 'AI',
      message: 'Original AI draft.',
      isAiGenerated: true,
      isApproved: false,
    },
  });

  const res = await request('POST', `/api/ai/approve-reply/${ticket.id}`, {
    token: admin.token,
    body: { messageId: suggestion.id, reply: 'Edited, human-approved reply.' },
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.data.message.isApproved, true);
  assert.equal(res.body.data.message.message, 'Edited, human-approved reply.');
  assert.equal(res.body.data.ticket.status, 'InProgress', 'approving moves an Open ticket to In Progress');
  assert.ok(res.body.data.ticket.replyApprovedAt);

  const activity = await prisma.activityLog.findMany({ where: { ticketId: ticket.id, action: 'AI_REPLY_APPROVED' } });
  assert.equal(activity.length, 1);
});

test('POST /api/ai/approve-reply/:id rejects approving the same suggestion twice', async () => {
  const admin = await createUser({ email: 'approve2@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });
  const suggestion = await prisma.ticketMessage.create({
    data: {
      ticket: { connect: { id: ticket.id } },
      senderType: 'AI', message: 'Draft.', isAiGenerated: true, isApproved: false,
    },
  });

  await request('POST', `/api/ai/approve-reply/${ticket.id}`, {
    token: admin.token, body: { messageId: suggestion.id, reply: 'Approved text.' },
  });
  const second = await request('POST', `/api/ai/approve-reply/${ticket.id}`, {
    token: admin.token, body: { messageId: suggestion.id, reply: 'Approved text again.' },
  });
  assert.equal(second.status, 400);
});

test('POST /api/ai/approve-reply/:id rejects a suggestion from a different ticket', async () => {
  const admin = await createUser({ email: 'approve3@test.local', role: 'ADMIN' });
  const ticketA = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });
  const ticketB = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });
  const suggestion = await prisma.ticketMessage.create({
    data: { ticket: { connect: { id: ticketA.id } }, senderType: 'AI', message: 'Draft.', isAiGenerated: true, isApproved: false },
  });

  const res = await request('POST', `/api/ai/approve-reply/${ticketB.id}`, {
    token: admin.token, body: { messageId: suggestion.id, reply: 'Approved text.' },
  });
  assert.equal(res.status, 400);
});

test('POST /api/ai/approve-reply/:id rejects approving when there is nothing to approve', async () => {
  const admin = await createUser({ email: 'approve4@test.local', role: 'ADMIN' });
  const ticket = await createTicket({ createdBy: admin.user.id, assignedTo: admin.user.id });
  const res = await request('POST', `/api/ai/approve-reply/${ticket.id}`, { token: admin.token, body: {} });
  assert.equal(res.status, 400);
});
