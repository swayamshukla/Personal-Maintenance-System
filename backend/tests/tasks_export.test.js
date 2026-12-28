const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'pms_ci_test_secret_key_min_32_characters_long';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/personal_maintenance_system_test';

const app = require('../src/app');
const { sanitizeObject } = require('../src/middleware/security');
const { isOverdue } = require('../src/controllers/taskController');

let server;
let baseUrl;
let tokenA;
let tokenB;
let userAId;
let userBId;

async function api(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

describe('Security sanitizer & task helpers', () => {
  it('strips MongoDB operator keys recursively', () => {
    const cleaned = sanitizeObject({
      email: 'user@test.com',
      $gt: '',
      nested: { ok: 1, $ne: null, 'a.b': 'evil' },
    });
    assert.deepEqual(cleaned, { email: 'user@test.com', nested: { ok: 1 } });
  });

  it('detects overdue incomplete tasks accurately', () => {
    const yesterday = new Date(Date.now() - 2 * 86400000);
    const tomorrow = new Date(Date.now() + 2 * 86400000);
    assert.equal(isOverdue({ dueDate: yesterday, status: 'todo' }), true);
    assert.equal(isOverdue({ dueDate: yesterday, status: 'done' }), false);
    assert.equal(isOverdue({ dueDate: tomorrow, status: 'todo' }), false);
    assert.equal(isOverdue({ dueDate: null, status: 'todo' }), false);
  });
});

describe('Tasks and JSON Export APIs', () => {
  before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    const ts = Date.now();
    const regA = await api('POST', '/auth/register', {
      body: { name: 'Task Alpha', email: `t_alpha_${ts}@pms.test`, password: 'password123' },
    });
    tokenA = regA.data.token;
    userAId = regA.data.user._id;

    const regB = await api('POST', '/auth/register', {
      body: { name: 'Task Beta', email: `t_beta_${ts}@pms.test`, password: 'password123' },
    });
    tokenB = regB.data.token;
    userBId = regB.data.user._id;
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const ids = [userAId, userBId].map((id) => new mongoose.Types.ObjectId(id));
      for (const col of ['tasks', 'activities']) {
        await db.collection(col).deleteMany({ user: { $in: ids } });
      }
      await db.collection('users').deleteMany({ _id: { $in: ids } });
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('creates, toggles, counts overdue tasks, and isolates per user', async () => {
    const yesterdayIso = new Date(Date.now() - 2 * 86400000).toISOString();
    const created = await api('POST', '/tasks', {
      token: tokenA,
      body: { title: 'Pay rent', priority: 'high', category: 'Finance', dueDate: yesterdayIso },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.task.isOverdue, true);
    const id = created.data.task._id;

    const betaList = await api('GET', '/tasks', { token: tokenB });
    assert.equal(betaList.data.tasks.length, 0);

    const toggled = await api('PATCH', `/tasks/${id}/toggle`, { token: tokenA });
    assert.equal(toggled.status, 200);
    assert.equal(toggled.data.task.status, 'done');
    assert.equal(toggled.data.task.isOverdue, false);
  });

  it('exports isolated JSON backup for authenticated user', async () => {
    const expA = await api('GET', '/export/json', { token: tokenA });
    assert.equal(expA.status, 200);
    assert.equal(expA.data.counts.tasks, 1);
    assert.equal(expA.data.data.tasks[0].title, 'Pay rent');

    const expB = await api('GET', '/export/json', { token: tokenB });
    assert.equal(expB.status, 200);
    assert.equal(expB.data.counts.tasks, 0);
  });
});
