import test from "node:test";
import assert from "node:assert/strict";

import { normalizeText, tokenizeWords } from "../src/core/preprocess.js";
import { createShingles } from "../src/core/shingling.js";
import { murmurHash3, generateSeeds } from "../src/core/hash.js";
import { computeMinHashSignature, estimateJaccardFromSignatures } from "../src/core/minhash.js";
import { computeOptimalBands, findCandidatePairs } from "../src/core/lsh.js";
import { computeExactJaccard, analyzeDocuments } from "../src/core/similarity.js";

test("normalizeText performs case folding, punctuation removal, and whitespace normalization", () => {
  const input = "  Halo, Dunia! Ini   CONTOH-teks...   123? ";
  assert.equal(normalizeText(input), "halo dunia ini contoh teks 123");
  assert.equal(normalizeText(""), "");
  assert.equal(normalizeText(null), "");
});

test("tokenizeWords splits normalized text into tokens", () => {
  assert.deepEqual(tokenizeWords("satu dua tiga"), ["satu", "dua", "tiga"]);
  assert.deepEqual(tokenizeWords(""), []);
});

test("createShingles generates word and character k-shingles", () => {
  const wordShingles = createShingles("satu dua tiga empat", 3, "word");
  assert.deepEqual(Array.from(wordShingles), ["satu dua tiga", "dua tiga empat"]);

  const shortWordShingles = createShingles("satu dua", 3, "word");
  assert.deepEqual(Array.from(shortWordShingles), ["satu dua"]);

  const charShingles = createShingles("abcd", 2, "char");
  assert.deepEqual(Array.from(charShingles), ["ab", "bc", "cd"]);
});

test("murmurHash3 is deterministic and sensitive to seed", () => {
  const h1 = murmurHash3("dokumen uji", 10);
  const h2 = murmurHash3("dokumen uji", 10);
  const h3 = murmurHash3("dokumen uji", 11);

  assert.equal(h1, h2);
  assert.notEqual(h1, h3);

  const seeds = generateSeeds(5);
  assert.equal(seeds.length, 5);
  assert.equal(new Set(seeds).size, 5);
});

test("MinHash signature estimates similarity accurately for identical and distinct sets", () => {
  const seeds = generateSeeds(100);
  const setA = createShingles("algoritma minhash untuk deteksi kemiripan dokumen teks", 2, "word");
  const setB = createShingles("algoritma minhash untuk deteksi kemiripan dokumen teks", 2, "word");
  const setC = createShingles("topik berbeda sama sekali tanpa irisan kata", 2, "word");

  const sigA = computeMinHashSignature(setA, seeds);
  const sigB = computeMinHashSignature(setB, seeds);
  const sigC = computeMinHashSignature(setC, seeds);

  assert.equal(estimateJaccardFromSignatures(sigA, sigB), 1);
  assert.ok(estimateJaccardFromSignatures(sigA, sigC) < 0.2);
  assert.equal(computeMinHashSignature(new Set(), seeds), null);
});

test("LSH finds candidate pairs for similar signatures and ignores empty signatures", () => {
  const { bands, rows } = computeOptimalBands(120, 0.5);
  assert.ok(bands >= 1 && rows >= 1 && bands * rows <= 120);

  const seeds = generateSeeds(120);
  const sig0 = computeMinHashSignature(createShingles("alpha beta gamma delta epsilon", 2, "word"), seeds);
  const sig1 = computeMinHashSignature(createShingles("alpha beta gamma delta epsilon", 2, "word"), seeds);
  const sig2 = null;

  const candidates = findCandidatePairs([sig0, sig1, sig2], bands, rows);
  assert.deepEqual(candidates, [[0, 1]]);
});

test("computeExactJaccard computes intersection, union, and similarity", () => {
  const setA = new Set(["a", "b", "c"]);
  const setB = new Set(["b", "c", "d"]);
  const result = computeExactJaccard(setA, setB);

  assert.equal(result.intersectionCount, 2);
  assert.equal(result.unionCount, 4);
  assert.equal(result.similarity, 0.5);
  assert.deepEqual(result.sharedShingles, ["b", "c"]);
});

test("analyzeDocuments detects similar pairs and groups duplicate clusters", () => {
  const docs = [
    {
      id: "1",
      name: "doc1.txt",
      content: "Sistem deteksi kemiripan dokumen menggunakan shingling minhash dan locality sensitive hashing."
    },
    {
      id: "2",
      name: "doc2.txt",
      content: "Sistem deteksi kemiripan dokumen menggunakan shingling minhash dan locality sensitive hashing untuk deduplikasi."
    },
    {
      id: "3",
      name: "doc3.txt",
      content: "Resep masakan nusantara dengan bahan rempah pilihan dan cara memasak tradisional."
    }
  ];

  const result = analyzeDocuments(docs, {
    k: 3,
    mode: "word",
    numHashes: 120,
    threshold: 0.5
  });

  assert.equal(result.pairs.length, 1);
  assert.equal(result.pairs[0].leftName, "doc1.txt");
  assert.equal(result.pairs[0].rightName, "doc2.txt");
  assert.ok(result.pairs[0].jaccardSimilarity >= 0.5);
  assert.equal(result.clusters.length, 1);
  assert.equal(result.stats.duplicateDocumentCount, 1);
  assert.equal(result.stats.uniqueDocumentCount, 2);
});
