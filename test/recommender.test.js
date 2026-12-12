import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildVocabulary } from '../src/features.js';
import { createEncoder, createModel, createRanker } from '../src/recommender.js';
import { products } from './fixtures.js';

test('createRanker scores every product except the excluded ones', () => {
  const vocabulary = buildVocabulary(products, [{ history: [1] }]);
  const encoder = createEncoder(products, vocabulary);
  const ranker = createRanker(createModel(vocabulary), [1, 2, 3], encoder);

  const ranked = ranker.rank(encoder.encodeCustomerHistory({ age: 40, gender: 'MASCULINE' }, [1]), new Set([1]));
  ranker.dispose();

  assert.deepEqual(ranked.map(({ productId }) => productId).sort(), [2, 3]);
  assert.ok(ranked[0].score >= ranked[1].score);
});
