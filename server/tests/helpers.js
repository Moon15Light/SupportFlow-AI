import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { signToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

/** Starts the Express app on an ephemeral port for HTTP tests. */
export async function startTestServer() {
  if (server) return baseUrl;
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
  return baseUrl;
}

export async function stopTestServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
    baseUrl = null;
  }
}

export const url = (path) => `${baseUrl}${path}`;

/** Thin fetch wrapper returning `{ status, body }`. */
export async function request(method, path, { token, body } = {}) {
  const res = await fetch(url(path), {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  let parsed = null;
  const text = await res.text();
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { raw: text };
  }
  return { status: res.status, body: parsed };
}

/** Removes all test data. */
export async function resetDatabase() {
  await prisma.ticketMessage.deleteMany({});
  await prisma.activityLog.deleteMany({});
  await prisma.ticket.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.counter.deleteMany({});
}

let counter = 0;

export async function createUser({ name = 'Test User', role = 'AGENT', email, password = 'Passw0rd123' } = {}) {
  counter += 1;
  const passwordHash = await bcrypt.hash(password, 4); // low cost = fast tests
  const user = await prisma.user.create({
    data: {
      name,
      email: email || `user${counter}@test.local`,
      passwordHash,
      role,
    },
  });
  return { user, token: signToken(user), password };
}

export async function createTicket({ createdBy, assignedTo, ...overrides } = {}) {
  counter += 1;
  return prisma.ticket.create({
    data: {
      ticketNumber: 9000 + counter,
      subject: overrides.subject || `Test ticket ${counter}`,
      customerName: overrides.customerName || 'Customer Name',
      customerEmail: overrides.customerEmail || `customer${counter}@example.com`,
      description: overrides.description || 'This is a sufficiently long test description of an issue.',
      ...(overrides.category ? { category: overrides.category } : {}),
      ...(overrides.priority ? { priority: overrides.priority } : {}),
      ...(overrides.status ? { status: overrides.status } : {}),
      ...(overrides.sentiment ? { sentiment: overrides.sentiment } : {}),
      ...(overrides.aiAnalysisStatus ? { aiAnalysisStatus: overrides.aiAnalysisStatus } : {}),
      ...(assignedTo ? { assignedToUser: { connect: { id: assignedTo } } } : {}),
      createdByUser: { connect: { id: createdBy } },
    },
  });
}

export { prisma };
