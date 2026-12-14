/**
 * 密码学级真随机起卦熵池与无偏拒绝采样引擎
 * 结合 OS CSPRNG (crypto.getRandomValues) 与用户交互微秒级熵源，
 * 经 SHA-256 混洗白化，杜绝伪随机规律与取模偏差。
 */

const POOL_SIZE = 64;

class EntropyPool {
  constructor() {
    this.buffer = new Uint8Array(POOL_SIZE);
    this.cursor = 0;
    this.sampleCount = 0;
    this.seedInitial();
  }

  seedInitial() {
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(this.buffer);
    } else {
      for (let i = 0; i < POOL_SIZE; i++) {
        this.buffer[i] = Math.floor(Math.random() * 256);
      }
    }
    this.mixNumber(Date.now());
    this.mixNumber(typeof performance !== 'undefined' ? performance.now() : 0);
  }

  mixByte(byte) {
    const idx = this.cursor % POOL_SIZE;
    const prev = this.buffer[(idx + POOL_SIZE - 1) % POOL_SIZE];
    // 轻量非线性旋转混洗
    const rotated = ((prev << 3) | (prev >>> 5)) & 0xff;
    this.buffer[idx] = (this.buffer[idx] ^ byte ^ rotated ^ (this.sampleCount & 0xff)) & 0xff;
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    this.sampleCount++;
  }

  mixNumber(num) {
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, Number(num) || 0, true);
    for (let i = 0; i < 8; i++) {
      this.mixByte(view.getUint8(i));
    }
  }

  mixPointer(x, y) {
    const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.mixByte((Math.round(x * 13) ^ Math.round(y * 29)) & 0xff);
    this.mixByte(Math.floor((t * 1000) % 256) & 0xff);
  }

  attachDOMListeners() {
    if (typeof window === 'undefined') return () => {};
    let lastMove = 0;
    const onMove = (e) => {
      const now = performance.now();
      if (now - lastMove < 24) return;
      lastMove = now;
      this.mixPointer(e.clientX || 0, e.clientY || 0);
    };
    const onPointerDown = (e) => {
      this.mixPointer(e.clientX || 0, e.clientY || 0);
      this.mixNumber(performance.now());
    };
    const onKey = (e) => {
      this.mixByte((e.keyCode || e.key?.charCodeAt(0) || 0) & 0xff);
      this.mixNumber(performance.now());
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKey, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }
}

export const entropyPool = new EntropyPool();

/**
 * 纯 JS SHA-256 回退实现（仅当运行在非安全上下文且 crypto.subtle 不可用时启用）
 */
function sha256Fallback(bytes) {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const len = bytes.length;
  const bitLen = len * 8;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[len] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i], false);
  return out;
}

async function sha256(bytes) {
  if (globalThis.crypto?.subtle?.digest) {
    try {
      const hash = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return new Uint8Array(hash);
    } catch {
      return sha256Fallback(bytes);
    }
  }
  return sha256Fallback(bytes);
}

function getFreshUint32() {
  if (globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0];
  }
  return (Math.random() * 0x100000000) >>> 0;
}

/**
 * 无偏拒绝采样：返回 [0, maxExclusive - 1] 的完全均匀整数
 * 通过 XOR 将外部白化熵与实时 OS CSPRNG 融合，确保统计分布严格均匀。
 */
export function uniformRandomInt(maxExclusive, whiteningMask = 0) {
  if (maxExclusive <= 1) return 0;
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  let val = 0;
  let mask = whiteningMask >>> 0;
  do {
    val = (getFreshUint32() ^ mask) >>> 0;
    // 若发生拒绝，下次迭代不再复使用同一 mask，仅以黄金比例扰动保持独立
    mask = (mask + 0x9e3779b9) >>> 0;
  } while (val >= limit);
  return val % maxExclusive;
}

/**
 * 梅花易数真随机抽卦：返回完全独立且无偏的 (upper 1-8, lower 1-8, movingLine 1-6)
 * 共 8 × 8 × 6 = 384 种等概率状态，每次抽卦均融合新 OS 熵与实时交互熵。
 */
export async function drawTrueRandomMeihua({ holdDurationMs = 0, question = '' } = {}) {
  entropyPool.mixNumber(holdDurationMs);
  entropyPool.mixNumber(Date.now());
  entropyPool.mixNumber(typeof performance !== 'undefined' ? performance.now() : 0);

  const osBytes = new Uint8Array(64);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(osBytes);
  } else {
    for (let i = 0; i < 64; i++) osBytes[i] = Math.floor(Math.random() * 256);
  }

  const questionBytes = new TextEncoder().encode(question || '');
  const combined = new Uint8Array(osBytes.length + POOL_SIZE + questionBytes.length + 16);
  combined.set(osBytes, 0);
  combined.set(entropyPool.buffer, osBytes.length);
  combined.set(questionBytes, osBytes.length + POOL_SIZE);

  const tail = new DataView(combined.buffer, osBytes.length + POOL_SIZE + questionBytes.length);
  tail.setFloat64(0, typeof performance !== 'undefined' ? performance.now() : Date.now(), true);
  tail.setFloat64(8, holdDurationMs, true);

  const digest = await sha256(combined);
  const digestView = new DataView(digest.buffer);

  // 将摘要回灌进熵池，形成前向保密链
  for (let i = 0; i < digest.length; i++) {
    entropyPool.mixByte(digest[i]);
  }

  const upper = uniformRandomInt(8, digestView.getUint32(0, false)) + 1;
  const lower = uniformRandomInt(8, digestView.getUint32(4, false)) + 1;
  const movingLine = uniformRandomInt(6, digestView.getUint32(8, false)) + 1;

  const fingerprint = Array.from(digest.slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return {
    upper,
    lower,
    movingLine,
    entropyMeta: {
      source: globalThis.crypto?.getRandomValues ? 'Web Crypto CSPRNG + 交互微秒熵 + SHA-256' : 'Fallback PRNG',
      samples: entropyPool.sampleCount,
      holdDurationMs: Math.round(holdDurationMs),
      fingerprint,
    },
  };
}

/**
 * 随机性自检：现场执行 N 次无偏 CSPRNG 抽卦，计算卡方检验（χ²）与均匀度统计
 */
export function runRandomnessAudit(trials = 10000) {
  const upperCounts = new Array(8).fill(0);
  const lowerCounts = new Array(8).fill(0);
  const movingCounts = new Array(6).fill(0);
  const hexCounts = new Array(64).fill(0);

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  for (let i = 0; i < trials; i++) {
    const u = uniformRandomInt(8);
    const l = uniformRandomInt(8);
    const m = uniformRandomInt(6);
    upperCounts[u]++;
    lowerCounts[l]++;
    movingCounts[m]++;
    hexCounts[u * 8 + l]++;
  }
  const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

  const chiSquare = (counts) => {
    const expected = trials / counts.length;
    return counts.reduce((sum, c) => sum + ((c - expected) ** 2) / expected, 0);
  };

  const upperChi2 = chiSquare(upperCounts);
  const lowerChi2 = chiSquare(lowerCounts);
  const movingChi2 = chiSquare(movingCounts);

  // 显著性水平 α = 0.01 临界值：df=7 -> 18.48，df=5 -> 15.09
  const passed = upperChi2 < 18.48 && lowerChi2 < 18.48 && movingChi2 < 15.09;

  return {
    trials,
    elapsedMs: Number(elapsedMs.toFixed(1)),
    upperCounts,
    lowerCounts,
    movingCounts,
    hexMin: Math.min(...hexCounts),
    hexMax: Math.max(...hexCounts),
    upperChi2: Number(upperChi2.toFixed(2)),
    lowerChi2: Number(lowerChi2.toFixed(2)),
    movingChi2: Number(movingChi2.toFixed(2)),
    passed,
  };
}
