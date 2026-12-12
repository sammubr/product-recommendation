import * as tf from '@tensorflow/tfjs';
import { customerSize, encodeCustomer, encodeProduct, productSize } from './features.js';

export function createModel(vocabulary) {
  const model = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [customerSize(vocabulary) + productSize(vocabulary)], units: 64, activation: 'relu' }),
      tf.layers.dropout({ rate: 0.2 }),
      tf.layers.dense({ units: 32, activation: 'relu' }),
      tf.layers.dense({ units: 1, activation: 'sigmoid' }),
    ],
  });
  model.compile({ optimizer: tf.train.adam(0.001), loss: 'binaryCrossentropy', metrics: ['accuracy'] });
  return model;
}

export function createEncoder(products, vocabulary) {
  const productVectors = new Map(products.map((product) => [product.id, encodeProduct(product, vocabulary)]));
  const encodeCustomerHistory = (customer, history) =>
    encodeCustomer(customer, history.map((productId) => productVectors.get(productId)), vocabulary);
  return { productVectors, encodeCustomerHistory };
}

function toTensors(pairs, encoder) {
  const customerVectors = new Map();
  const rows = pairs.map(({ customer, history, productId }) => {
    if (!customerVectors.has(customer.id)) customerVectors.set(customer.id, encoder.encodeCustomerHistory(customer, history));
    return [...customerVectors.get(customer.id), ...encoder.productVectors.get(productId)];
  });
  return {
    xs: tf.tensor2d(rows),
    ys: tf.tensor2d(pairs.map(({ label }) => [label])),
  };
}

export async function trainModel(model, pairs, encoder, { epochs, onEpochEnd }) {
  const { xs, ys } = toTensors(pairs, encoder);
  try {
    await model.fit(xs, ys, {
      epochs,
      batchSize: 256,
      shuffle: true,
      validationSplit: 0.1,
      callbacks: { onEpochEnd },
    });
  } finally {
    tf.dispose([xs, ys]);
  }
}

export function createRanker(model, productIds, encoder) {
  const productMatrix = tf.tensor2d(productIds.map((productId) => encoder.productVectors.get(productId)));

  const rank = (customerVector, excludedIds = new Set()) => {
    const scores = tf.tidy(() => {
      const customers = tf.tensor2d([customerVector]).tile([productIds.length, 1]);
      return model.predict(tf.concat([customers, productMatrix], 1)).dataSync();
    });
    return productIds
      .map((productId, index) => ({ productId, score: scores[index] }))
      .filter(({ productId }) => !excludedIds.has(productId))
      .sort((a, b) => b.score - a.score);
  };

  return { rank, dispose: () => productMatrix.dispose() };
}
