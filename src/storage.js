import { mkdir, readFile, writeFile } from 'node:fs/promises';
import * as tf from '@tensorflow/tfjs';

const DATA_DIR = 'data';
const MODEL_DIR = 'model';

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));

export async function loadData() {
  return {
    products: await readJson(`${DATA_DIR}/products.json`),
    customers: await readJson(`${DATA_DIR}/customers.json`),
  };
}

export async function saveModel(model, vocabulary) {
  await mkdir(MODEL_DIR, { recursive: true });
  await model.save(tf.io.withSaveHandler(async ({ weightData, ...artifacts }) => {
    await writeFile(`${MODEL_DIR}/model.json`, JSON.stringify(artifacts));
    await writeFile(`${MODEL_DIR}/weights.bin`, Buffer.from(weightData));
    return { modelArtifactsInfo: tf.io.getModelArtifactsInfoForJSON(artifacts) };
  }));
  await writeFile(`${MODEL_DIR}/vocabulary.json`, JSON.stringify(vocabulary));
}

export async function loadModel() {
  const artifacts = await readJson(`${MODEL_DIR}/model.json`);
  const weights = await readFile(`${MODEL_DIR}/weights.bin`);
  const weightData = weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength);
  return {
    model: await tf.loadLayersModel(tf.io.fromMemory({ ...artifacts, weightData })),
    vocabulary: await readJson(`${MODEL_DIR}/vocabulary.json`),
  };
}
