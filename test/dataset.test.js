import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRandom, sampleTrainingPairs, splitByLastOrder } from '../src/dataset.js';
import { customers } from './fixtures.js';

test('splitByLastOrder holds out the last order of customers with more than one order', () => {
  const { train, test: testSet } = splitByLastOrder(customers);

  assert.deepEqual(train.map(({ history }) => history), [[1, 3], [3]]);
  assert.deepEqual(testSet.map(({ history, targets }) => ({ history, targets })), [{ history: [1, 3], targets: [2] }]);
});

test('sampleTrainingPairs creates negatives only from products not bought', () => {
  const { train } = splitByLastOrder(customers);
  const pairs = sampleTrainingPairs(train, [1, 2, 3], 2, createRandom(1));

  const positives = pairs.filter(({ label }) => label === 1);
  const negatives = pairs.filter(({ label }) => label === 0);
  assert.equal(positives.length, 3);
  assert.equal(negatives.length, 6);
  assert.ok(negatives.every(({ history, productId }) => !history.includes(productId)));
});
