export function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

export function shuffle(items, random) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const uniqueProductIds = (purchases) => [...new Set(purchases.map((purchase) => purchase.productId))];

export function splitByLastOrder(customers) {
  const train = [];
  const test = [];
  for (const customer of customers) {
    const lastOrderId = customer.purchases.at(-1).orderId;
    const history = customer.purchases.filter((purchase) => purchase.orderId !== lastOrderId);
    if (history.length === 0) {
      train.push({ customer, history: uniqueProductIds(customer.purchases) });
      continue;
    }
    const targets = customer.purchases.filter((purchase) => purchase.orderId === lastOrderId);
    train.push({ customer, history: uniqueProductIds(history) });
    test.push({ customer, history: uniqueProductIds(history), targets: uniqueProductIds(targets) });
  }
  return { train, test };
}

export function sampleTrainingPairs(examples, productIds, negativesPerPositive, random) {
  const pairs = [];
  for (const { customer, history } of examples) {
    const bought = new Set(history);
    for (const productId of history) {
      pairs.push({ customer, history, productId, label: 1 });
      for (let i = 0; i < negativesPerPositive; i++) {
        let negativeId;
        do {
          negativeId = productIds[Math.floor(random() * productIds.length)];
        } while (bought.has(negativeId));
        pairs.push({ customer, history, productId: negativeId, label: 0 });
      }
    }
  }
  return shuffle(pairs, random);
}
