import { murmurHash3 } from "./hash.js";

const MAX_UINT32 = 0xffffffff;

export function computeMinHashSignature(shingles, seeds) {
  const numHashes = seeds.length;

  if (!shingles || shingles.size === 0) {
    return null;
  }

  const signature = new Uint32Array(numHashes);
  signature.fill(MAX_UINT32);

  for (const shingle of shingles) {
    for (let i = 0; i < numHashes; i += 1) {
      const hashValue = murmurHash3(shingle, seeds[i]);
      if (hashValue < signature[i]) {
        signature[i] = hashValue;
      }
    }
  }

  return signature;
}

export function estimateJaccardFromSignatures(signatureA, signatureB) {
  if (!signatureA || !signatureB || signatureA.length !== signatureB.length) {
    return 0;
  }

  const length = signatureA.length;
  if (length === 0) {
    return 0;
  }

  let matches = 0;
  for (let i = 0; i < length; i += 1) {
    if (signatureA[i] === signatureB[i]) {
      matches += 1;
    }
  }

  return matches / length;
}
