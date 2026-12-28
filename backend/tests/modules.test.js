const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'pms_ci_test_secret_key_min_32_characters_long';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/personal_maintenance_system_test';

const app = require('../src/app');
const { computeStreaks } = require('../src/controllers/habitController');
const { formatLocalDateKey } = require('../src/utils/helpers');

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

describe('Habit streaks calculation', () => {
  it('computes current and best streaks accurately', () => {
    const today = new Date();
    const d0 = formatLocalDateKey(today);
    const y = new Date(today);
    y.setDate(today.getDate() - 1);
    const d1 = formatLocalDateKey(y);
    const y2 = new Date(today);
    y2.setDate(today.getDate() - 2);
    const d2 = formatLocalDateKey(y2);

    const { currentStreak, bestStreak } = computeStreaks([d2, d1, d0]);
    assert.equal(currentStreak, 3);
    assert.equal(bestStreak, 3);
    assert.deepEqual(computeStreaks([]), { currentStreak: 0, bestStreak: 0 });
  });
});

describe('Habits, Expenses, and Global Search APIs', () => {
  before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    const ts = Date.now();
    const regA = await api('POST', '/auth/register', {
      body: { name: 'Module Alpha', email: `m_alpha_${ts}@pms.test`, password: 'password123' },
    });
    tokenA = regA.data.token;
    userAId = regA.data.user._id;

    const regB = await api('POST', '/auth/register', {
      body: { name: 'Module Beta', email: `m_beta_${ts}@pms.test`, password: 'password123' },
    });
    tokenB = regB.data.token;
    userBId = regB.data.user._id;
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const ids = [userAId, userBId].map((id) => new mongoose.Types.ObjectId(id));
      for (const col of ['habits', 'expenses', 'notes', 'activities']) {
        await db.collection(col).deleteMany({ user: { $in: ids } });
      }
      await db.collection('users').deleteMany({ _id: { $in: ids } });
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('creates habits, toggles today check-in, and enforces user isolation', async () => {
    const created = await api('POST', '/habits', {
      token: tokenA,
      body: { title: 'Morning Run', category: 'Fitness', targetPerWeek: 5, color: '#10b981' },
    });
    assert.equal(created.status, 201);
    const id = created.data.habit._id;

    const toggled = await api('POST', `/habits/${id}/toggle`, { token: tokenA, body: {} });
    assert.equal(toggled.status, 200);
    assert.equal(toggled.data.completed, true);
    assert.equal(toggled.data.habit.currentStreak, 1);

    const betaHabits = await api('GET', '/habits', { token: tokenB });
    assert.equal(betaHabits.data.habits.length, 0);
  });

  it('tracks income, expenses, balance, and category breakdown', async () => {
    const inc = await api('POST', '/expenses', {
      token: tokenA,
      body: { title: 'Freelance Gig', type: 'income', amount: 500, category: 'Freelance' },
    });
    const exp = await api('POST', '/expenses', {
      token: tokenA,
      body: { title: 'Healthy Groceries', type: 'expense', amount: 120.5, category: 'Food' },
    });
    assert.equal(inc.status, 201);
    assert.equal(exp.status, 201);

    const list = await api('GET', '/expenses', { token: tokenA });
    assert.equal(list.data.stats.totalIncome, 500);
    assert.equal(list.data.stats.totalExpense, 120.5);
    assert.equal(list.data.stats.balance, 379.5);
    assert.equal(list.data.monthlyChart.length, 6);
  });

  it('searches across modules with strict per-user isolation', async () => {
    await api('POST', '/notes', {
      token: tokenA,
      body: { title: 'Marathon Prep Plan', content: 'Long runs on Sunday', category: 'Health' },
    });

    const alphaSearch = await api('GET', '/search?q=run', { token: tokenA });
    assert.equal(alphaSearch.status, 200);
    assert.ok(alphaSearch.data.results.length >= 2, 'Expected habit + note matches');

    const betaSearch = await api('GET', '/search?q=run', { token: tokenB });
    assert.equal(betaSearch.status, 200);
    assert.equal(betaSearch.data.results.length, 0);
  });
});
