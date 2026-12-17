import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, remainingTime } from '../public/clock.js';

test('computes time from the deadline and preserves time while paused', () => {
  assert.equal(remainingTime({ remaining: 60000, endsAt: 9000 }, 6500), 2500);
  assert.equal(remainingTime({ remaining: 60000, endsAt: 9000 }, 10000), -1000);
  assert.equal(remainingTime({ remaining: 2500, endsAt: null }, 500000), 2500);
  assert.equal(formatTime(2500), '00:03');
  assert.equal(formatTime(-1500), '+00:01');
});
