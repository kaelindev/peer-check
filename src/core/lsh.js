// LSH threshold approximation: t ≈ (1 / b)^(1 / r)
export function computeOptimalBands(numHashes, threshold) {
  const n = Math.max(1, Math.floor(Number(numHashes) || 1));
  const t = Math.min(1, Math.max(0, Number(threshold) || 0));

  if (t <= 0) {
    return { bands: n, rows: 1 };
  }
  if (t >= 1) {
    return { bands: 1, rows: n };
  }

  let bestBands = 1;
  let bestRows = n;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let rows = 1; rows <= n; rows += 1) {
    const bands = Math.floor(n / rows);
    if (bands < 1) {
      continue;
    }

    const approxThreshold = Math.pow(1 / bands, 1 / rows);
    const remainderPenalty = (n - bands * rows) * 0.001;
    const distance = Math.abs(approxThreshold - t) + remainderPenalty;

    if (distance < bestScore) {
      bestScore = distance;
      bestBands = bands;
      bestRows = rows;
    }
  }

  return { bands: bestBands, rows: bestRows };
}

export function findCandidatePairs(signatures, bands, rows) {
  const pairKeys = new Set();
  const docCount = signatures.length;

  for (let b = 0; b < bands; b += 1) {
    const buckets = new Map();
    const start = b * rows;
    const end = start + rows;

    for (let docIndex = 0; docIndex < docCount; docIndex += 1) {
      const signature = signatures[docIndex];
      if (!signature || signature.length < end) {
        continue;
      }

      const bandKey = buildBandKey(signature, start, end);
      let bucket = buckets.get(bandKey);
      if (!bucket) {
        bucket = [];
        buckets.set(bandKey, bucket);
      }
      bucket.push(docIndex);
    }

    for (const bucket of buckets.values()) {
      if (bucket.length < 2) {
        continue;
      }

      for (let i = 0; i < bucket.length; i += 1) {
        for (let j = i + 1; j < bucket.length; j += 1) {
          const left = bucket[i];
          const right = bucket[j];
          const key = left < right ? `${left}:${right}` : `${right}:${left}`;
          pairKeys.add(key);
        }
      }
    }
  }

  const pairs = [];
  for (const key of pairKeys) {
    const [left, right] = key.split(":").map(Number);
    pairs.push([left, right]);
  }

  return pairs;
}

function buildBandKey(signature, start, end) {
  let key = "";
  for (let i = start; i < end; i += 1) {
    if (i > start) {
      key += ",";
    }
    key += signature[i].toString(36);
  }
  return key;
}
