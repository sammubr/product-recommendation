import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildVocabulary, customerSize, encodeCustomer, encodeProduct, productSize } from '../src/features.js';
import { products } from './fixtures.js';

const vocabulary = buildVocabulary(products, [{ history: [1, 3] }, { history: [3] }]);

test('encodeProduct normalizes price and sales and one-hot encodes attributes', () => {
  const vector = encodeProduct(products[2], vocabulary);

  assert.equal(vector.length, productSize(vocabulary));
  assert.equal(vector[0], 0);
  assert.equal(vector[1], 1);
  assert.equal(vector.slice(2).reduce((sum, value) => sum + value), 3);
});

test('encodeProduct marks missing attributes as unknown', () => {
  const vector = encodeProduct(products[1], vocabulary);

  assert.equal(vector[0], 1);
  assert.equal(vector[1], 0);
  assert.equal(vector[2 + vocabulary.categories.length + vocabulary.colors.indexOf('DESCONHECIDO')], 1);
});

test('encodeCustomer averages history and flags unknown age', () => {
  const history = [encodeProduct(products[0], vocabulary), encodeProduct(products[2], vocabulary)];
  const known = encodeCustomer({ age: 50, gender: 'FEMININE' }, history, vocabulary);
  const unknown = encodeCustomer({ age: null, gender: null }, [], vocabulary);

  assert.equal(known.length, customerSize(vocabulary));
  assert.deepEqual(known.slice(0, 5), [0.5, 0, 0, 1, 0]);
  assert.deepEqual(unknown.slice(0, 5), [0, 1, 0, 0, 0]);
  assert.ok(unknown.slice(5).every((value) => value === 0));
});
