import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestServer, stopTestServer, resetDatabase, createUser, createTicket, request, prisma,
} from './helpers.js';

before(async () => { await startTestServer(); });
after(async () => { await stopTestServer(); await prisma.$disconnect(); });
beforeEach(async () => { await resetDatabase(); });

test('GET /api/dashboard/stats reflects real ticket records', async () => {
  const admin = await createUser({ email: 'dash@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: admin.user.id, status: 'Open', priority: 'High' });
  await createTicket({ createdBy: admin.user.id, status: 'Open', priority: 'Low' });
  await createTicket({ createdBy: admin.user.id, status: 'InProgress', priority: 'Medium' });
  await createTicket({ createdBy: admin.user.id, status: 'Pending', priority: 'High' });
  await createTicket({ createdBy: admin.user.id, status: 'Resolved', priority: 'Low' });
  await createTicket({ createdBy: admin.user.id, status: 'Closed', priority: 'Low' });

  const res = await request('GET', '/api/dashboard/stats', { token: admin.token });
  assert.equal(res.status, 200);
  const s = res.body.data;

  assert.equal(s.totalTickets, 6);
  assert.equal(s.openTickets, 2);
  assert.equal(s.inProgressTickets, 1);
  assert.equal(s.pendingTickets, 1);
  assert.equal(s.resolvedTickets, 2, 'resolved + closed');
  assert.equal(s.highPriorityTickets, 2, 'high priority and still active');
  assert.equal(s.resolutionRate, 33);
});

test('GET /api/dashboard/stats returns zeros for an empty workspace', async () => {
  const admin = await createUser({ email: 'empty@test.local', role: 'ADMIN' });
  const res = await request('GET', '/api/dashboard/stats', { token: admin.token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.totalTickets, 0);
  assert.equal(res.body.data.resolutionRate, 0);
  assert.equal(res.body.data.avgResolutionHours, 0);
});

test('GET /api/dashboard/stats counts unassigned tickets', async () => {
  const admin = await createUser({ email: 'unassigned@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: admin.user.id });
  const res = await request('GET', '/api/dashboard/stats', { token: admin.token });
  assert.equal(res.body.data.unassignedTickets, 1);
});

test('GET /api/dashboard/stats scopes results to an agent\u2019s accessible tickets', async () => {
  const admin = await createUser({ email: 'scopedadmin@test.local', role: 'ADMIN' });
  const agentA = await createUser({ email: 'scopedA@test.local' });
  const agentB = await createUser({ email: 'scopedB@test.local' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentA.user.id });
  await createTicket({ createdBy: admin.user.id, assignedTo: agentB.user.id });

  const adminStats = await request('GET', '/api/dashboard/stats', { token: admin.token });
  assert.equal(adminStats.body.data.totalTickets, 3);

  const agentStats = await request('GET', '/api/dashboard/stats', { token: agentA.token });
  assert.equal(agentStats.body.data.totalTickets, 2);
});

test('GET /api/dashboard/charts returns all chart series', async () => {
  const admin = await createUser({ email: 'charts@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: admin.user.id, category: 'Billing', priority: 'High', sentiment: 'Negative', status: 'Open' });
  await createTicket({ createdBy: admin.user.id, category: 'Technical', priority: 'Low', sentiment: 'Positive', status: 'Resolved' });

  const res = await request('GET', '/api/dashboard/charts', { token: admin.token });
  assert.equal(res.status, 200);
  const c = res.body.data;

  assert.equal(c.ticketsOverTime.length, 14, 'last 14 days, zero-filled');
  assert.equal(c.ticketsOverTime[13].created, 2, 'both tickets were created today');

  const category = Object.fromEntries(c.byCategory.map((d) => [d.name, d.value]));
  assert.equal(category.Billing, 1);
  assert.equal(category.Technical, 1);
  assert.equal(category.Account, 0);

  const priority = Object.fromEntries(c.byPriority.map((d) => [d.name, d.value]));
  assert.equal(priority.High, 1);
  assert.equal(priority.Low, 1);

  const sentiment = Object.fromEntries(c.bySentiment.map((d) => [d.name, d.value]));
  assert.equal(sentiment.Negative, 1);
  assert.equal(sentiment.Positive, 1);

  assert.ok(Array.isArray(c.agentWorkload));
});

test('GET /api/dashboard/charts aggregates agent workload', async () => {
  const admin = await createUser({ email: 'wl-admin@test.local', role: 'ADMIN' });
  const agent = await createUser({ email: 'wl-agent@test.local', name: 'Workload Agent' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agent.user.id, status: 'Open' });
  await createTicket({ createdBy: admin.user.id, assignedTo: agent.user.id, status: 'Resolved' });

  const res = await request('GET', '/api/dashboard/charts', { token: admin.token });
  const entry = res.body.data.agentWorkload.find((a) => a.id === agent.user.id);
  assert.equal(entry.assigned, 2);
  assert.equal(entry.open, 1);
  assert.equal(entry.resolved, 1);
});

test('GET /api/dashboard/overview returns recent, high-priority and resolved lists', async () => {
  const admin = await createUser({ email: 'over@test.local', role: 'ADMIN' });
  await createTicket({ createdBy: admin.user.id, priority: 'High', status: 'Open', subject: 'Urgent outage' });
  await createTicket({ createdBy: admin.user.id, priority: 'Low', status: 'Resolved', subject: 'Fixed already' });
  await createTicket({ createdBy: admin.user.id, priority: 'Medium', status: 'Open', subject: 'Normal question' });

  const res = await request('GET', '/api/dashboard/overview', { token: admin.token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.recentTickets.length, 3);
  assert.equal(res.body.data.highPriorityTickets.length, 1);
  assert.equal(res.body.data.highPriorityTickets[0].subject, 'Urgent outage');
  assert.equal(res.body.data.recentlyResolved.length, 1);
  assert.equal(res.body.data.recentlyResolved[0].subject, 'Fixed already');
  assert.ok(Array.isArray(res.body.data.recentActivity));
});

test('dashboard routes require authentication', async () => {
  assert.equal((await request('GET', '/api/dashboard/stats')).status, 401);
  assert.equal((await request('GET', '/api/dashboard/charts')).status, 401);
  assert.equal((await request('GET', '/api/dashboard/overview')).status, 401);
});

test('GET /api/health reports service status without leaking secrets', async () => {
  const res = await request('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'ok');
  assert.equal(res.body.data.geminiConfigured, false);
  const serialized = JSON.stringify(res.body);
  assert.equal(serialized.includes('secret'), false);
  assert.equal(serialized.includes('GEMINI_API_KEY'), false);
});

test('unknown routes return a structured 404', async () => {
  const res = await request('GET', '/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
});
