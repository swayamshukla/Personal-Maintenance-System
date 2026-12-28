const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  escapeRegex,
  getStartOfDay,
  getLast7DayKeys,
  formatLocalDateKey,
  parseTagsInput,
  computeElapsedSeconds,
} = require('../src/utils/helpers');

describe('backend utils/helpers', () => {
  it('escapes regex special characters safely', () => {
    const escaped = escapeRegex('react.js (v18)+ [test]?');
    const rx = new RegExp(escaped);
    assert.equal(rx.test('react.js (v18)+ [test]?'), true);
    assert.equal(rx.test('reactXjs'), false);
  });

  it('computes start of day at local midnight', () => {
    const start = getStartOfDay(new Date('2026-05-10T15:42:19.250'));
    assert.equal(start.getHours(), 0);
    assert.equal(start.getMinutes(), 0);
    assert.equal(start.getSeconds(), 0);
    assert.equal(start.getMilliseconds(), 0);
  });

  it('returns 7 chronological day buckets ending today', () => {
    const days = getLast7DayKeys();
    assert.equal(days.length, 7);
    assert.equal(days[6].key, formatLocalDateKey(new Date()));
  });

  it('parses tags from both comma-separated strings and arrays', () => {
    assert.deepEqual(parseTagsInput('react, node,  mongodb ,'), ['react', 'node', 'mongodb']);
    assert.deepEqual(parseTagsInput([' api ', '', 'jwt']), ['api', 'jwt']);
    assert.deepEqual(parseTagsInput(null), []);
  });

  it('computes elapsed seconds accurately across completed, paused, and running states', () => {
    assert.equal(computeElapsedSeconds(null), 0);
    assert.equal(computeElapsedSeconds({ status: 'completed', durationSeconds: 1200 }), 1200);
    assert.equal(computeElapsedSeconds({ status: 'paused', accumulatedSeconds: 345 }), 345);

    const fiveSecondsAgo = new Date(Date.now() - 5200);
    const runningElapsed = computeElapsedSeconds({
      status: 'running',
      accumulatedSeconds: 100,
      lastResumedAt: fiveSecondsAgo,
    });
    assert.ok(runningElapsed >= 104 && runningElapsed <= 107, `Expected ~105, got ${runningElapsed}`);
  });
});
