import { tokenizeWords } from "./preprocess.js";

export function createShingles(normalizedText, k = 3, mode = "word") {
  const shingleSize = Math.max(1, Math.floor(Number(k) || 1));

  if (!normalizedText) {
    return new Set();
  }

  if (mode === "char") {
    return createCharShingles(normalizedText, shingleSize);
  }

  return createWordShingles(normalizedText, shingleSize);
}

function createWordShingles(normalizedText, k) {
  const words = tokenizeWords(normalizedText);
  const shingles = new Set();

  if (words.length === 0) {
    return shingles;
  }

  if (words.length < k) {
    shingles.add(words.join(" "));
    return shingles;
  }

  for (let i = 0; i <= words.length - k; i += 1) {
    shingles.add(words.slice(i, i + k).join(" "));
  }

  return shingles;
}

function createCharShingles(normalizedText, k) {
  const shingles = new Set();

  if (normalizedText.length < k) {
    shingles.add(normalizedText);
    return shingles;
  }

  for (let i = 0; i <= normalizedText.length - k; i += 1) {
    shingles.add(normalizedText.slice(i, i + k));
  }

  return shingles;
}
