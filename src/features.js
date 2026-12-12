const UNKNOWN = 'DESCONHECIDO';
const GENDERS = ['MASCULINE', 'FEMININE', 'OTHER'];
const MAX_AGE = 100;

const valueOf = (value) => value ?? UNKNOWN;
const uniqueValues = (products, field) => [...new Set(products.map((product) => valueOf(product[field])))].sort();

const oneHot = (values, value) => values.map((candidate) => (candidate === valueOf(value) ? 1 : 0));

function countSales(examples) {
  const counts = {};
  for (const { history } of examples) {
    for (const productId of history) counts[productId] = (counts[productId] ?? 0) + 1;
  }
  return counts;
}

export function buildVocabulary(products, trainExamples) {
  const prices = products.map((product) => Math.log1p(product.price));
  const salesCount = countSales(trainExamples);
  return {
    salesCount,
    maxLogSales: Math.log1p(Math.max(0, ...Object.values(salesCount))),
    categories: uniqueValues(products, 'category'),
    colors: uniqueValues(products, 'color'),
    materials: uniqueValues(products, 'material'),
    minLogPrice: Math.min(...prices),
    maxLogPrice: Math.max(...prices),
  };
}

function normalizePrice(price, vocabulary) {
  const range = vocabulary.maxLogPrice - vocabulary.minLogPrice || 1;
  return (Math.log1p(price) - vocabulary.minLogPrice) / range;
}

function normalizeSales(productId, vocabulary) {
  return Math.log1p(vocabulary.salesCount[productId] ?? 0) / (vocabulary.maxLogSales || 1);
}

export function encodeProduct(product, vocabulary) {
  return [
    normalizePrice(product.price, vocabulary),
    normalizeSales(product.id, vocabulary),
    ...oneHot(vocabulary.categories, product.category),
    ...oneHot(vocabulary.colors, product.color),
    ...oneHot(vocabulary.materials, product.material),
  ];
}

export const productSize = (vocabulary) =>
  2 + vocabulary.categories.length + vocabulary.colors.length + vocabulary.materials.length;

function averageVectors(vectors, size) {
  if (vectors.length === 0) return new Array(size).fill(0);
  const sum = vectors.reduce((acc, vector) => acc.map((value, index) => value + vector[index]));
  return sum.map((value) => value / vectors.length);
}

export function encodeCustomer(customer, historyVectors, vocabulary) {
  return [
    customer.age === null ? 0 : Math.min(customer.age, MAX_AGE) / MAX_AGE,
    customer.age === null ? 1 : 0,
    ...oneHot(GENDERS, customer.gender),
    ...averageVectors(historyVectors, productSize(vocabulary)),
  ];
}

export const customerSize = (vocabulary) => 2 + GENDERS.length + productSize(vocabulary);
