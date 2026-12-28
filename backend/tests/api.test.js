const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const http = require('node:http');

// Allow running with a dedicated test DB or local default
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'pms_ci_test_secret_key_min_32_characters_long';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/personal_maintenance_system_test';

const app = require('../src/app');

let server;
let baseUrl;
let tokenA;
let tokenB;
let userAId;
let userBId;

async function api(method, path, { token, body, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.arrayBuffer();
  return { status: res.status, data };
}

describe('PMS REST API integration suite', () => {
  before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    const ts = Date.now();
    const regA = await api('POST', '/auth/register', {
      body: { name: 'Test Alpha', email: `alpha_${ts}@pms.test`, password: 'password123' },
    });
    assert.equal(regA.status, 201);
    tokenA = regA.data.token;
    userAId = regA.data.user._id;

    const regB = await api('POST', '/auth/register', {
      body: { name: 'Test Beta', email: `beta_${ts}@pms.test`, password: 'password123' },
    });
    assert.equal(regB.status, 201);
    tokenB = regB.data.token;
    userBId = regB.data.user._id;
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const ids = [userAId, userBId].filter(Boolean).map((id) => new mongoose.Types.ObjectId(id));
      for (const col of ['documents', 'pictures', 'notes', 'worksessions', 'workouts', 'activities']) {
        await db.collection(col).deleteMany({ user: { $in: ids } });
      }
      await db.collection('users').deleteMany({ _id: { $in: ids } });
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('returns API health check status', async () => {
    const res = await api('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    assert.equal((await api('GET', '/dashboard/summary')).status, 401);
    assert.equal((await api('GET', '/notes')).status, 401);
    assert.equal((await api('GET', '/documents')).status, 401);
  });

  it('isolates notes per user and supports pinning and CRUD', async () => {
    const created = await api('POST', '/notes', {
      token: tokenA,
      body: { title: 'Private Note', content: 'Only Alpha sees this', category: 'Work', tags: ['secret'] },
    });
    assert.equal(created.status, 201);
    const noteId = created.data.note._id;

    const betaList = await api('GET', '/notes', { token: tokenB });
    assert.equal(betaList.data.notes.length, 0);

    const betaDelete = await api('DELETE', `/notes/${noteId}`, { token: tokenB });
    assert.equal(betaDelete.status, 404);

    const pinned = await api('PATCH', `/notes/${noteId}/pin`, { token: tokenA });
    assert.equal(pinned.data.note.isPinned, true);

    assert.equal((await api('DELETE', `/notes/${noteId}`, { token: tokenA })).status, 200);
  });

  it('validates document upload type and protects downloads', async () => {
    const badFd = new FormData();
    badFd.append('file', new Blob(['bad'], { type: 'text/plain' }), 'evil.txt');
    const badRes = await api('POST', '/documents', { token: tokenA, formData: badFd });
    assert.equal(badRes.status, 400);

    const okFd = new FormData();
    okFd.append('file', new Blob(['%PDF-1.4\n%test\n'], { type: 'application/pdf' }), 'test.pdf');
    okFd.append('title', 'Unit Test PDF');
    okFd.append('category', 'Academic');
    const okRes = await api('POST', '/documents', { token: tokenA, formData: okFd });
    assert.equal(okRes.status, 201);
    const docId = okRes.data.document._id;

    assert.equal((await api('GET', `/documents/${docId}/file`, { token: tokenB })).status, 404);
    assert.equal((await api('GET', `/documents/${docId}/file`, { token: tokenA })).status, 200);
    assert.equal((await api('DELETE', `/documents/${docId}`, { token: tokenA })).status, 200);
  });

  it('supports manual work session logging and dashboard aggregation', async () => {
    const manual = await api('POST', '/work/manual', {
      token: tokenA,
      body: { description: 'Manual Deep Work', category: 'Coding', durationMinutes: 90 },
    });
    assert.equal(manual.status, 201);
    assert.equal(manual.data.session.durationSeconds, 5400);

    const dash = await api('GET', '/dashboard/summary', { token: tokenA });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.stats.totalWorkSeconds, 5400);
    assert.equal(dash.data.weeklyChart.length, 7);
  });

  it('flags personal record (PR) weight on workouts', async () => {
    const first = await api('POST', '/workouts', {
      token: tokenA,
      body: { exerciseName: 'Squat', category: 'Legs', sets: 3, reps: 8, weightKg: 80, durationMinutes: 30 },
    });
    const second = await api('POST', '/workouts', {
      token: tokenA,
      body: { exerciseName: 'Squat', category: 'Legs', sets: 3, reps: 5, weightKg: 100, durationMinutes: 35 },
    });
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);

    const list = await api('GET', '/workouts', { token: tokenA });
    const w100 = list.data.workouts.find((w) => w.weightKg === 100);
    const w80 = list.data.workouts.find((w) => w.weightKg === 80);
    assert.equal(w100.isPR, true);
    assert.equal(w80.isPR, false);
  });

  it('supports password change and cascading account deletion for Beta', async () => {
    const badChange = await api('PUT', '/auth/password', {
      token: tokenB,
      body: { currentPassword: 'wrongpassword', newPassword: 'newpassword456' },
    });
    assert.equal(badChange.status, 401);

    const okChange = await api('PUT', '/auth/password', {
      token: tokenB,
      body: { currentPassword: 'password123', newPassword: 'newpassword456' },
    });
    assert.equal(okChange.status, 200);

    const badDel = await api('DELETE', '/auth/account', {
      token: tokenB,
      body: { password: 'password123' },
    });
    assert.equal(badDel.status, 401);

    const okDel = await api('DELETE', '/auth/account', {
      token: tokenB,
      body: { password: 'newpassword456' },
    });
    assert.equal(okDel.status, 200);
    userBId = null;
  });
});
