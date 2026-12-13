const textEncoder = new TextEncoder();

// MurmurHash3 x86 32-bit with deterministic seed support
export function murmurHash3(input, seed = 0) {
  const data = textEncoder.encode(input);
  const length = data.length;
  const remainder = length & 3;
  const bytes = length - remainder;

  const c1 = 0xcc9e2d51;
  const c2 = 0x1b873593;
  let h1 = seed >>> 0;

  for (let i = 0; i < bytes; i += 4) {
    let k1 =
      (data[i] & 0xff) |
      ((data[i + 1] & 0xff) << 8) |
      ((data[i + 2] & 0xff) << 16) |
      ((data[i + 3] & 0xff) << 24);

    k1 = Math.imul(k1, c1);
    k1 = (k1 << 15) | (k1 >>> 17);
    k1 = Math.imul(k1, c2);

    h1 ^= k1;
    h1 = (h1 << 13) | (h1 >>> 19);
    h1 = (Math.imul(h1, 5) + 0xe6546b64) >>> 0;
  }

  let k1 = 0;
  if (remainder === 3) {
    k1 ^= (data[bytes + 2] & 0xff) << 16;
  }
  if (remainder >= 2) {
    k1 ^= (data[bytes + 1] & 0xff) << 8;
  }
  if (remainder >= 1) {
    k1 ^= data[bytes] & 0xff;
    k1 = Math.imul(k1, c1);
    k1 = (k1 << 15) | (k1 >>> 17);
    k1 = Math.imul(k1, c2);
    h1 ^= k1;
  }

  h1 ^= length;
  h1 ^= h1 >>> 16;
  h1 = Math.imul(h1, 0x85ebca6b);
  h1 ^= h1 >>> 13;
  h1 = Math.imul(h1, 0xc2b2ae35);
  h1 ^= h1 >>> 16;

  return h1 >>> 0;
}

// SplitMix32 PRNG for reproducible hash seed generation
export function generateSeeds(count) {
  const total = Math.max(1, Math.floor(Number(count) || 1));
  const seeds = new Uint32Array(total);
  let state = 0x9e3779b9;

  for (let i = 0; i < total; i += 1) {
    state = (state + 0x9e3779b9) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    seeds[i] = (z ^ (z >>> 16)) >>> 0;
  }

  return seeds;
}
