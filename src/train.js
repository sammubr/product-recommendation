import { createRandom, sampleTrainingPairs, shuffle, splitByLastOrder } from './dataset.js';
import { buildVocabulary } from './features.js';
import { hitRateAtK, rankByPopularity } from './metrics.js';
import { createEncoder, createModel, createRanker, trainModel } from './recommender.js';
import { loadData, saveModel } from './storage.js';

const EPOCHS = 10;
const NEGATIVES_PER_POSITIVE = 4;
const EVALUATION_SAMPLE = 500;
const TOP_K = [5, 10, 20];
const SEED = 42;

function evaluate(examples, rank) {
  const rankings = examples.map((example) => ({ ranked: rank(example), targets: example.targets }));
  return Object.fromEntries(TOP_K.map((k) => [`hitRate@${k}`, Number(hitRateAtK(rankings, k).toFixed(3))]));
}

async function train() {
  const random = createRandom(SEED);
  const { products, customers } = await loadData();
  const { train: trainExamples, test } = splitByLastOrder(customers);
  const vocabulary = buildVocabulary(products, trainExamples);
  const encoder = createEncoder(products, vocabulary);
  const productIds = products.map((product) => product.id);
  const evaluationExamples = shuffle(test, random).slice(0, EVALUATION_SAMPLE);

  const pairs = sampleTrainingPairs(trainExamples, productIds, NEGATIVES_PER_POSITIVE, random);
  console.log(`Treino: ${trainExamples.length} clientes, ${pairs.length} pares | Teste: ${evaluationExamples.length} clientes`);

  const model = createModel(vocabulary);
  await trainModel(model, pairs, encoder, {
    epochs: EPOCHS,
    onEpochEnd: (epoch, logs) =>
      console.log(`Época ${epoch + 1}/${EPOCHS} loss=${logs.loss.toFixed(4)} val_loss=${logs.val_loss.toFixed(4)} val_acc=${logs.val_acc.toFixed(4)}`),
  });

  const popular = rankByPopularity(trainExamples);
  console.log('Baseline (mais vendidos):', evaluate(evaluationExamples, ({ history }) => popular.filter((id) => !history.includes(id))));

  const ranker = createRanker(model, productIds, encoder);
  console.log('Modelo:', evaluate(evaluationExamples, ({ customer, history }) =>
    ranker.rank(encoder.encodeCustomerHistory(customer, history), new Set(history)).map(({ productId }) => productId)));
  ranker.dispose();

  await saveModel(model, vocabulary);
  console.log('Modelo salvo em ./model');
}

await train();
