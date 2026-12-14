import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestServer, stopTestServer, resetDatabase, createUser, request, prisma,
} from './helpers.js';

before(async () => { await startTestServer(); });
after(async () => { await stopTestServer(); await prisma.$disconnect(); });
beforeEach(async () => { await resetDatabase(); });

/* ── Registration ────────────────────────────────────────────────── */

test('POST /api/auth/register creates an account and returns a token', async () => {
  const res = await request('POST', '/api/auth/register', {
    body: { name: 'New Agent', email: 'new.agent@test.local', password: 'Passw0rd123' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.ok(res.body.data.token);
  assert.equal(res.body.data.user.email, 'new.agent@test.local');
  assert.equal(res.body.data.user.role, 'AGENT');
  assert.equal(res.body.data.user.passwordHash, undefined, 'password hash must never be returned');
});

test('POST /api/auth/register never lets a user self-assign the ADMIN role', async () => {
  const res = await request('POST', '/api/auth/register', {
    body: { name: 'Sneaky User', email: 'sneaky@test.local', password: 'Passw0rd123', role: 'ADMIN' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.user.role, 'AGENT');

  const stored = await prisma.user.findUnique({ where: { email: 'sneaky@test.local' } });
  assert.equal(stored.role, 'AGENT');
});

test('POST /api/auth/register rejects a duplicate email with 409', async () => {
  await request('POST', '/api/auth/register', {
    body: { name: 'First', email: 'dupe@test.local', password: 'Passw0rd123' },
  });
  const res = await request('POST', '/api/auth/register', {
    body: { name: 'Second', email: 'dupe@test.local', password: 'Passw0rd123' },
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'CONFLICT');
});

test('POST /api/auth/register validates the payload', async () => {
  const res = await request('POST', '/api/auth/register', {
    body: { name: 'A', email: 'not-an-email', password: 'short' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'BAD_REQUEST');
  const fields = res.body.error.details.map((d) => d.field);
  assert.ok(fields.includes('name'));
  assert.ok(fields.includes('email'));
  assert.ok(fields.includes('password'));
});

test('passwords are stored as bcrypt hashes, never plain text', async () => {
  await request('POST', '/api/auth/register', {
    body: { name: 'Hash Check', email: 'hash@test.local', password: 'Passw0rd123' },
  });
  const stored = await prisma.user.findUnique({ where: { email: 'hash@test.local' } });
  assert.notEqual(stored.passwordHash, 'Passw0rd123');
  assert.match(stored.passwordHash, /^\$2[aby]\$\d{2}\$/);
});

/* ── Login ───────────────────────────────────────────────────────── */

test('POST /api/auth/login succeeds with correct credentials', async () => {
  const { user, password } = await createUser({ email: 'login@test.local' });
  const res = await request('POST', '/api/auth/login', {
    body: { email: user.email, password },
  });
  assert.equal(res.status, 200);
  assert.ok(res.body.data.token);
  assert.equal(res.body.data.user.id, user.id);
});

test('POST /api/auth/login rejects an invalid password with 401', async () => {
  const { user } = await createUser({ email: 'badpass@test.local' });
  const res = await request('POST', '/api/auth/login', {
    body: { email: user.email, password: 'WrongPassword1' },
  });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.message, 'Invalid email or password');
});

test('POST /api/auth/login rejects an unknown email with the same generic message', async () => {
  const res = await request('POST', '/api/auth/login', {
    body: { email: 'nobody@test.local', password: 'Passw0rd123' },
  });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.message, 'Invalid email or password');
});

/* ── Session / protected routes ──────────────────────────────────── */

test('GET /api/auth/me returns the current user', async () => {
  const { user, token } = await createUser({ name: 'Me User', email: 'me@test.local' });
  const res = await request('GET', '/api/auth/me', { token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.user.id, user.id);
  assert.equal(res.body.data.user.name, 'Me User');
});

test('GET /api/auth/me rejects a missing token with 401', async () => {
  const res = await request('GET', '/api/auth/me');
  assert.equal(res.status, 401);
});

test('GET /api/auth/me rejects a malformed token with 401', async () => {
  const res = await request('GET', '/api/auth/me', { token: 'not.a.jwt' });
  assert.equal(res.status, 401);
});

test('GET /api/auth/me rejects a token signed with the wrong secret', async () => {
  const { user } = await createUser({ email: 'forge@test.local' });
  const jwt = await import('jsonwebtoken');
  const forged = jwt.default.sign({ sub: user.id, role: 'ADMIN' }, 'wrong-secret');
  const res = await request('GET', '/api/auth/me', { token: forged });
  assert.equal(res.status, 401);
});

test('a valid token for a deleted account is rejected', async () => {
  const { user, token } = await createUser({ email: 'ghost@test.local' });
  await prisma.user.delete({ where: { id: user.id } });
  const res = await request('GET', '/api/auth/me', { token });
  assert.equal(res.status, 401);
});

test('protected endpoints reject unauthenticated requests', async () => {
  for (const [method, path] of [
    ['GET', '/api/tickets'],
    ['GET', '/api/dashboard/stats'],
    ['GET', '/api/agents'],
    ['POST', '/api/ai/analyze/507f1f77bcf86cd799439011'],
  ]) {
    const res = await request(method, path);
    assert.equal(res.status, 401, `${method} ${path} should require auth`);
  }
});

/* ── Profile ─────────────────────────────────────────────────────── */

test('PUT /api/auth/me updates the profile name', async () => {
  const { token } = await createUser({ name: 'Old Name', email: 'rename@test.local' });
  const res = await request('PUT', '/api/auth/me', { token, body: { name: 'New Name' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.user.name, 'New Name');
});

test('PUT /api/auth/me rejects an email already in use', async () => {
  await createUser({ email: 'taken@test.local' });
  const { token } = await createUser({ email: 'mine@test.local' });
  const res = await request('PUT', '/api/auth/me', { token, body: { email: 'taken@test.local' } });
  assert.equal(res.status, 409);
});

test('PUT /api/auth/me/password changes the password after verifying the current one', async () => {
  const { user, token, password } = await createUser({ email: 'pwd@test.local' });
  const res = await request('PUT', '/api/auth/me/password', {
    token,
    body: { currentPassword: password, newPassword: 'BrandNew456' },
  });
  assert.equal(res.status, 200);

  const oldLogin = await request('POST', '/api/auth/login', { body: { email: user.email, password } });
  assert.equal(oldLogin.status, 401);

  const newLogin = await request('POST', '/api/auth/login', {
    body: { email: user.email, password: 'BrandNew456' },
  });
  assert.equal(newLogin.status, 200);
});

test('PUT /api/auth/me/password rejects a wrong current password', async () => {
  const { token } = await createUser({ email: 'wrongcur@test.local' });
  const res = await request('PUT', '/api/auth/me/password', {
    token,
    body: { currentPassword: 'NotThePassword1', newPassword: 'BrandNew456' },
  });
  assert.equal(res.status, 401);
});
