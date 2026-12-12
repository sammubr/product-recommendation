import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hitRateAtK, rankByPopularity } from '../src/metrics.js';

test('hitRateAtK counts rankings with a target in the top k', () => {
  const rankings = [
    { ranked: [1, 2, 3], targets: [2] },
    { ranked: [1, 2, 3], targets: [3] },
  ];

  assert.equal(hitRateAtK(rankings, 2), 0.5);
  assert.equal(hitRateAtK(rankings, 3), 1);
  assert.equal(hitRateAtK([], 3), 0);
});

test('rankByPopularity orders products by number of buyers', () => {
  assert.deepEqual(rankByPopularity([{ history: [1, 2] }, { history: [2] }]), [2, 1]);
});
