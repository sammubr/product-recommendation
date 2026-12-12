export function hitRateAtK(rankings, k) {
  if (rankings.length === 0) return 0;
  const hits = rankings.filter(({ ranked, targets }) => {
    const top = new Set(ranked.slice(0, k));
    return targets.some((target) => top.has(target));
  });
  return hits.length / rankings.length;
}

export function rankByPopularity(examples) {
  const counts = new Map();
  for (const { history } of examples) {
    for (const productId of history) counts.set(productId, (counts.get(productId) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([productId]) => productId);
}
