import { normalizeText } from "./preprocess.js";
import { createShingles } from "./shingling.js";
import { generateSeeds } from "./hash.js";
import { computeMinHashSignature, estimateJaccardFromSignatures } from "./minhash.js";
import { computeOptimalBands, findCandidatePairs } from "./lsh.js";

export function computeExactJaccard(setA, setB) {
  if (!setA || !setB || (setA.size === 0 && setB.size === 0)) {
    return {
      similarity: 0,
      intersectionCount: 0,
      unionCount: 0,
      sharedShingles: []
    };
  }

  const [smaller, larger] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  const sharedShingles = [];

  for (const item of smaller) {
    if (larger.has(item)) {
      sharedShingles.push(item);
    }
  }

  const intersectionCount = sharedShingles.length;
  const unionCount = setA.size + setB.size - intersectionCount;
  const similarity = unionCount === 0 ? 0 : intersectionCount / unionCount;

  return {
    similarity,
    intersectionCount,
    unionCount,
    sharedShingles
  };
}

export function buildDuplicateClusters(docCount, matchedPairs) {
  const parent = Array.from({ length: docCount }, (_, index) => index);

  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  function union(a, b) {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) {
      parent[rootB] = rootA;
    }
  }

  for (const pair of matchedPairs) {
    union(pair.leftIndex, pair.rightIndex);
  }

  const groups = new Map();
  for (let i = 0; i < docCount; i += 1) {
    const root = find(i);
    let group = groups.get(root);
    if (!group) {
      group = [];
      groups.set(root, group);
    }
    group.push(i);
  }

  return Array.from(groups.values()).filter((group) => group.length > 1);
}

export function extractNormalizedSentences(text, minWords = 4) {
  if (typeof text !== "string" || text.length === 0) {
    return new Set();
  }

  const rawSentences = text.split(/[.!?\n]+/);
  const sentences = new Set();

  for (const raw of rawSentences) {
    const normalized = normalizeText(raw);
    if (!normalized || /^\d[\d\s]*$/.test(normalized)) {
      continue;
    }

    const wordCount = normalized.split(" ").length;
    if (wordCount >= minWords) {
      sentences.add(normalized);
    }
  }

  return sentences;
}

function getCharTrigrams(text) {
  const trigrams = new Set();
  if (text.length < 3) {
    trigrams.add(text);
    return trigrams;
  }
  for (let i = 0; i <= text.length - 3; i += 1) {
    trigrams.add(text.slice(i, i + 3));
  }
  return trigrams;
}

export function findSharedSentences(setA, setB, fuzzyThreshold = 0.8) {
  if (!setA || !setB || setA.size === 0 || setB.size === 0) {
    return [];
  }

  const shared = [];
  const unmatchedA = [];
  const unmatchedB = new Set(setB);

  for (const sentenceA of setA) {
    if (unmatchedB.has(sentenceA)) {
      shared.push(sentenceA);
      unmatchedB.delete(sentenceA);
    } else {
      unmatchedA.push(sentenceA);
    }
  }

  if (unmatchedA.length === 0 || unmatchedB.size === 0) {
    return shared;
  }

  const trigramsB = Array.from(unmatchedB).map((sentence) => ({
    sentence,
    trigrams: getCharTrigrams(sentence)
  }));

  for (const sentenceA of unmatchedA) {
    const triA = getCharTrigrams(sentenceA);
    let bestMatch = null;
    let bestScore = 0;

    for (const candidate of trigramsB) {
      if (!unmatchedB.has(candidate.sentence)) {
        continue;
      }

      const { similarity } = computeExactJaccard(triA, candidate.trigrams);
      if (similarity >= fuzzyThreshold && similarity > bestScore) {
        bestScore = similarity;
        bestMatch = candidate.sentence;
      }
    }

    if (bestMatch) {
      shared.push(`${sentenceA} ≈ ${bestMatch}`);
      unmatchedB.delete(bestMatch);
    }
  }

  return shared;
}

export function analyzeDocuments(documents, options = {}) {
  const k = Math.max(1, Math.floor(Number(options.k) || 3));
  const mode = options.mode === "char" ? "char" : "word";
  const numHashes = Math.max(10, Math.floor(Number(options.numHashes) || 120));
  const threshold = Math.min(1, Math.max(0, Number(options.threshold ?? 0.5)));

  const seeds = generateSeeds(numHashes);
  const documentsMeta = documents.map((doc, index) => {
    const normalized = normalizeText(doc.content);
    const shingles = createShingles(normalized, k, mode);
    const sentences = extractNormalizedSentences(doc.content);
    const signature = computeMinHashSignature(shingles, seeds);

    return {
      index,
      id: doc.id ?? String(index),
      name: doc.name ?? `Document ${index + 1}`,
      rawContent: typeof doc.content === "string" ? doc.content : "",
      normalizedLength: normalized.length,
      shingleCount: shingles.size,
      shingles,
      sentences,
      signature
    };
  });

  const signatures = documentsMeta.map((doc) => doc.signature);
  const hasExplicitBands =
    Number.isInteger(options.bands) &&
    Number.isInteger(options.rows) &&
    options.bands >= 1 &&
    options.rows >= 1 &&
    options.bands * options.rows <= numHashes;

  const { bands, rows } = hasExplicitBands
    ? { bands: options.bands, rows: options.rows }
    : computeOptimalBands(numHashes, threshold);

  const candidateIndices = findCandidatePairs(signatures, bands, rows);
  const pairs = [];

  for (const [leftIndex, rightIndex] of candidateIndices) {
    const leftDoc = documentsMeta[leftIndex];
    const rightDoc = documentsMeta[rightIndex];
    const jaccard = computeExactJaccard(leftDoc.shingles, rightDoc.shingles);

    if (jaccard.similarity < threshold) {
      continue;
    }

    const estimatedSimilarity = estimateJaccardFromSignatures(
      leftDoc.signature,
      rightDoc.signature
    );
    const sharedSentences = findSharedSentences(
      leftDoc.sentences,
      rightDoc.sentences
    );

    pairs.push({
      leftIndex,
      rightIndex,
      leftName: leftDoc.name,
      rightName: rightDoc.name,
      leftContent: leftDoc.rawContent,
      rightContent: rightDoc.rawContent,
      leftShingleCount: leftDoc.shingleCount,
      rightShingleCount: rightDoc.shingleCount,
      jaccardSimilarity: jaccard.similarity,
      estimatedSimilarity,
      intersectionCount: jaccard.intersectionCount,
      unionCount: jaccard.unionCount,
      sharedShingles: jaccard.sharedShingles,
      sharedSentences,
      sharedSentenceCount: sharedSentences.length
    });
  }

  pairs.sort((a, b) => b.jaccardSimilarity - a.jaccardSimilarity);

  const clusters = buildDuplicateClusters(documentsMeta.length, pairs);
  const duplicateDocumentCount = clusters.reduce(
    (total, cluster) => total + (cluster.length - 1),
    0
  );

  return {
    pairs,
    clusters,
    documentsMeta,
    stats: {
      totalDocuments: documentsMeta.length,
      nonEmptyDocuments: documentsMeta.filter((doc) => doc.shingleCount > 0).length,
      candidatePairsCount: candidateIndices.length,
      matchedPairsCount: pairs.length,
      duplicateClusterCount: clusters.length,
      duplicateDocumentCount,
      uniqueDocumentCount: documentsMeta.length - duplicateDocumentCount,
      bands,
      rows,
      numHashes,
      k,
      mode,
      threshold
    }
  };
}
