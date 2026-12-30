const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const http = require('node:http');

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

describe('LeetCode & Codeforces Problems API', () => {
  before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    const ts = Date.now();
    const regA = await api('POST', '/auth/register', {
      body: { name: 'Coder Alpha', email: `c_alpha_${ts}@pms.test`, password: 'password123' },
    });
    tokenA = regA.data.token;
    userAId = regA.data.user._id;

    const regB = await api('POST', '/auth/register', {
      body: { name: 'Coder Beta', email: `c_beta_${ts}@pms.test`, password: 'password123' },
    });
    tokenB = regB.data.token;
    userBId = regB.data.user._id;
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const ids = [userAId, userBId].map((id) => new mongoose.Types.ObjectId(id));
      for (const col of ['problems', 'activities']) {
        await db.collection(col).deleteMany({ user: { $in: ids } });
      }
      await db.collection('users').deleteMany({ _id: { $in: ids } });
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('saves LeetCode & Codeforces solutions with code and notes and isolates per user', async () => {
    const lc = await api('POST', '/problems', {
      token: tokenA,
      body: {
        platform: 'LeetCode',
        problemId: '1',
        title: 'Two Sum',
        difficulty: 'Easy',
        language: 'C++',
        topics: ['arrays', 'hashmap'],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
        code: 'vector<int> twoSum(vector<int>& nums, int target) { return {}; }',
        notes: 'Use unordered_map for O(n) lookup.',
      },
    });
    assert.equal(lc.status, 201);

    const cf = await api('POST', '/problems', {
      token: tokenA,
      body: {
        platform: 'Codeforces',
        problemId: '1900C',
        title: "Anji's Binary Tree",
        difficulty: 'Medium',
        rating: 1300,
        status: 'Revisit',
        language: 'Python',
        topics: ['trees', 'dfs'],
        code: 'def dfs(u): pass',
        notes: 'Track cost of flipping left/right directions.',
      },
    });
    assert.equal(cf.status, 201);

    const listAll = await api('GET', '/problems', { token: tokenA });
    assert.equal(listAll.status, 200);
    assert.equal(listAll.data.stats.total, 2);
    assert.equal(listAll.data.stats.leetcode, 1);
    assert.equal(listAll.data.stats.codeforces, 1);
    assert.equal(listAll.data.stats.revisit, 1);

    const onlyCF = await api('GET', '/problems?platform=Codeforces', { token: tokenA });
    assert.equal(onlyCF.data.problems.length, 1);
    assert.equal(onlyCF.data.problems[0].problemId, '1900C');

    // User B cannot see User A's solutions
    const listB = await api('GET', '/problems', { token: tokenB });
    assert.equal(listB.data.problems.length, 0);

    // Search matches code/notes/title
    const searchRes = await api('GET', '/search?q=unordered_map', { token: tokenA });
    assert.equal(searchRes.status, 200);
    const searchTitle = await api('GET', '/search?q=Two+Sum', { token: tokenA });
    assert.ok(searchTitle.data.results.some((r) => r.type === 'problem'));

    // Update & Delete
    const upd = await api('PUT', `/problems/${lc.data.problem._id}`, {
      token: tokenA,
      body: { notes: 'Updated intuition.' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.problem.notes, 'Updated intuition.');

    assert.equal((await api('DELETE', `/problems/${cf.data.problem._id}`, { token: tokenB })).status, 404);
    assert.equal((await api('DELETE', `/problems/${cf.data.problem._id}`, { token: tokenA })).status, 200);
  });
});
