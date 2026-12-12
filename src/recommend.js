import { createEncoder, createRanker } from './recommender.js';
import { loadData, loadModel } from './storage.js';

const DEFAULT_LIMIT = 10;

async function recommend(customerId, limit) {
  const { products, customers } = await loadData();
  const { model, vocabulary } = await loadModel();
  const customer = customers.find(({ id }) => id === customerId);
  if (!customer) throw new Error(`Cliente ${customerId} não encontrado`);

  const encoder = createEncoder(products, vocabulary);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const activeIds = products.filter(({ active }) => active).map(({ id }) => id);
  const history = [...new Set(customer.purchases.map(({ productId }) => productId))];

  const ranker = createRanker(model, activeIds, encoder);
  const ranked = ranker.rank(encoder.encodeCustomerHistory(customer, history), new Set(history));
  ranker.dispose();

  console.log('Histórico de compras:');
  console.table(history.map((productId) => productsById.get(productId)));
  console.log('Recomendações:');
  console.table(ranked.slice(0, limit).map(({ productId, score }) => ({ ...productsById.get(productId), score })));
}

const [customerId, limit = DEFAULT_LIMIT] = process.argv.slice(2).map(Number);
await recommend(customerId, limit);
