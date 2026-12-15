(function (global) {
  'use strict';

  function mod256(n) {
    return ((n % 256) + 256) & 255;
  }

  function modInverse256(a) {
    a = mod256(a);
    if ((a & 1) === 0) return null; // even numbers have no inverse mod 256
    let t = 0, newT = 1;
    let r = 256, newR = a;
    while (newR !== 0) {
      const q = Math.floor(r / newR);
      const tmpT = t - q * newT;
      t = newT;
      newT = tmpT;
      const tmpR = r - q * newR;
      r = newR;
      newR = tmpR;
    }
    if (r > 1) return null;
    return mod256(t);
  }

  function invert3x3Mod256(mat) {
    const a = mat[0][0], b = mat[0][1], c = mat[0][2];
    const d = mat[1][0], e = mat[1][1], f = mat[1][2];
    const g = mat[2][0], h = mat[2][1], i = mat[2][2];

    const c00 = +(e * i - f * h);
    const c01 = -(d * i - f * g);
    const c02 = +(d * h - e * g);
    const c10 = -(b * i - c * h);
    const c11 = +(a * i - c * g);
    const c12 = -(a * h - b * g);
    const c20 = +(b * f - c * e);
    const c21 = -(a * f - c * d);
    const c22 = +(a * e - b * d);

    const det = mod256(a * c00 + b * c01 + c * c02);
    const detInv = modInverse256(det);
    if (detInv === null) return null;

    const adj = [
      [c00, c10, c20],
      [c01, c11, c21],
      [c02, c12, c22]
    ];
    return adj.map(function (row) {
      return row.map(function (v) { return mod256(detInv * v); });
    });
  }

  // Single transparent polynomial hash: S = (S * 31 + charCode) mod 1000000007
  // Order matters ("AL" != "LA"), single number S, 100% verifiable step by step!
  const HASH_MOD = 1000000007;

  function hashPassWithSteps(pass) {
    const str = String(pass || 'A');
    let s = 0;
    const steps = [];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      const prev = s;
      s = (s * 31 + code) % HASH_MOD;
      steps.push({ ch: str[i], code: code, prev: prev, next: s });
    }
    return { s: s, steps: steps };
  }

  function derivePixelKeys(passphrase) {
    const rawPass = String(passphrase || 'A');
    const hashed = hashPassWithSteps(rawPass);
    const s = hashed.s;
    const charCodes = hashed.steps.map(function (st) {
      return { ch: st.ch, code: st.code };
    });

    // 1. Sezar (mod 256): k = S mod 256 (0 çıkarsa 1 yapılır ki resim değişsin)
    const caesarRaw = s % 256;
    const caesarK = caesarRaw === 0 ? 1 : caesarRaw;

    // 2. Affine (mod 256): a tek sayı olmalı -> 128 tek sayıdan (1 hariç) seçilir; b = S mod 256
    const affineRem = s % 127;
    const affineA = (affineRem * 2) + 3;
    const affineB = s % 256;
    const affineAInv = modInverse256(affineA);

    // 3. Hill 3x3 (mod 256): start with det = 7 (odd -> always invertible mod 256),
    // split S in base 256 (mod 256, /256 mod 256, /256^2 mod 256; 0 -> 1)
    const hillBase = [
      [1, 2, 1],
      [0, 1, 2],
      [2, 1, 3]
    ];
    const hill = hillBase.map(function (r) { return r.slice(); });

    const q1 = Math.floor(s / 256);
    const r1 = s % 256;
    const q2 = Math.floor(q1 / 256);
    const r2 = q1 % 256;
    const q3 = Math.floor(q2 / 256);
    const r3 = q2 % 256;

    const c1 = r1 === 0 ? 1 : r1;
    const c2 = r2 === 0 ? 1 : r2;
    const c3 = r3 === 0 ? 1 : r3;

    const rowOps = [];
    const opSpecs = [
      { target: 0, source: 1, factor: c1, raw: r1, divLine: s + ' ÷ 256 = ' + q1 + ', kalan = ' + r1 },
      { target: 1, source: 2, factor: c2, raw: r2, divLine: q1 + ' ÷ 256 = ' + q2 + ', kalan = ' + r2 },
      { target: 2, source: 0, factor: c3, raw: r3, divLine: q2 + ' ÷ 256 = ' + q3 + ', kalan = ' + r3 }
    ];

    opSpecs.forEach(function (spec) {
      const beforeTarget = hill[spec.target].slice();
      const sourceVals = hill[spec.source].slice();
      for (let col = 0; col < 3; col++) {
        hill[spec.target][col] = (hill[spec.target][col] + spec.factor * hill[spec.source][col]) & 255;
      }
      rowOps.push({
        targetRow: spec.target + 1,
        sourceRow: spec.source + 1,
        factor: spec.factor,
        wasZero: spec.raw === 0,
        divLine: spec.divLine,
        beforeTarget: beforeTarget,
        sourceVals: sourceVals,
        afterTarget: hill[spec.target].slice()
      });
    });

    const hillInv = invert3x3Mod256(hill);

    // Chaining IV directly uses the same 3 base-256 pieces [c1, c2, c3]
    const iv = [c1, c2, c3];

    return {
      passphrase: rawPass,
      charCodes: charCodes,
      hashSteps: hashed.steps,
      hashValue: s,
      caesarRaw: caesarRaw,
      caesarK: caesarK,
      affineRem: affineRem,
      affineA: affineA,
      affineB: affineB,
      affineAInv: affineAInv,
      hillBase: hillBase,
      hillRowOps: rowOps,
      hill: hill,
      hillInv: hillInv,
      iv: iv
    };
  }

  function processPixels(src, level, passphrase, decrypt) {
    const keys = derivePixelKeys(passphrase);
    const len = src.length;
    const out = new Uint8ClampedArray(len);

    if (level === 'basic') {
      // Sezar: E(v) = (v + k) mod 256, D(c) = (c - k) mod 256
      const shift = decrypt ? (256 - keys.caesarK) : keys.caesarK;
      for (let i = 0; i < len; i += 4) {
        out[i] = (src[i] + shift) & 255;
        out[i + 1] = (src[i + 1] + shift) & 255;
        out[i + 2] = (src[i + 2] + shift) & 255;
        out[i + 3] = 255;
      }
      return out;
    }

    if (level === 'medium') {
      // Affine: E(v) = (a*v + b) mod 256, D(c) = a^-1*(c - b) mod 256
      // Precompute 256-entry lookup table for instant speed!
      const lut = new Uint8Array(256);
      const a = keys.affineA, b = keys.affineB, aInv = keys.affineAInv;
      for (let v = 0; v < 256; v++) {
        lut[v] = decrypt ? ((aInv * (v - b + 256)) & 255) : ((a * v + b) & 255);
      }
      for (let i = 0; i < len; i += 4) {
        out[i] = lut[src[i]];
        out[i + 1] = lut[src[i + 1]];
        out[i + 2] = lut[src[i + 2]];
        out[i + 3] = 255;
      }
      return out;
    }

    // level === 'high': Hill 3x3 over RGB triplets + CBC pixel chaining (mod 256)
    const M = decrypt ? keys.hillInv : keys.hill;
    const m00 = M[0][0], m01 = M[0][1], m02 = M[0][2];
    const m10 = M[1][0], m11 = M[1][1], m12 = M[1][2];
    const m20 = M[2][0], m21 = M[2][1], m22 = M[2][2];

    let prev0 = keys.iv[0];
    let prev1 = keys.iv[1];
    let prev2 = keys.iv[2];

    if (!decrypt) {
      for (let i = 0; i < len; i += 4) {
        // Chain with previous cipher pixel
        const x0 = (src[i] + prev0) & 255;
        const x1 = (src[i + 1] + prev1) & 255;
        const x2 = (src[i + 2] + prev2) & 255;

        // 3x3 Hill matrix multiplication mod 256
        const c0 = (m00 * x0 + m01 * x1 + m02 * x2) & 255;
        const c1 = (m10 * x0 + m11 * x1 + m12 * x2) & 255;
        const c2 = (m20 * x0 + m21 * x1 + m22 * x2) & 255;

        out[i] = c0;
        out[i + 1] = c1;
        out[i + 2] = c2;
        out[i + 3] = 255;

        prev0 = c0;
        prev1 = c1;
        prev2 = c2;
      }
    } else {
      for (let i = 0; i < len; i += 4) {
        const c0 = src[i];
        const c1 = src[i + 1];
        const c2 = src[i + 2];

        // Inverse 3x3 Hill matrix multiplication mod 256
        const x0 = (m00 * c0 + m01 * c1 + m02 * c2) & 255;
        const x1 = (m10 * c0 + m11 * c1 + m12 * c2) & 255;
        const x2 = (m20 * c0 + m21 * c1 + m22 * c2) & 255;

        // Unchain previous cipher pixel
        out[i] = (x0 - prev0 + 256) & 255;
        out[i + 1] = (x1 - prev1 + 256) & 255;
        out[i + 2] = (x2 - prev2 + 256) & 255;
        out[i + 3] = 255;

        prev0 = c0;
        prev1 = c1;
        prev2 = c2;
      }
    }
    return out;
  }

  // Frequency / Histogram & Security Analysis on Image Pixels
  function analyzeImageSecurity(data, width, height) {
    const histR = new Uint32Array(256);
    const histG = new Uint32Array(256);
    const histB = new Uint32Array(256);
    const histAll = new Uint32Array(256);
    const totalPixels = (data.length / 4) | 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      histR[r]++;
      histG[g]++;
      histB[b]++;
      histAll[r]++;
      histAll[g]++;
      histAll[b]++;
    }

    // Shannon Entropy (max = 8.00 bits for perfectly uniform distribution)
    const totalSamples = totalPixels * 3;
    let entropy = 0;
    for (let v = 0; v < 256; v++) {
      if (histAll[v] > 0) {
        const p = histAll[v] / totalSamples;
        entropy -= p * Math.log2(p);
      }
    }

    // Adjacent horizontal pixel correlation (sampled for instant speed)
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0, count = 0;
    const stepY = Math.max(1, Math.floor(height / 80));
    const stepX = Math.max(1, Math.floor(width / 100));
    for (let y = 0; y < height; y += stepY) {
      for (let x = 0; x < width - 1; x += stepX) {
        const idx1 = (y * width + x) * 4;
        const idx2 = idx1 + 4;
        const lum1 = (data[idx1] + data[idx1 + 1] + data[idx1 + 2]) / 3;
        const lum2 = (data[idx2] + data[idx2 + 1] + data[idx2 + 2]) / 3;
        sumX += lum1;
        sumY += lum2;
        sumXY += lum1 * lum2;
        sumX2 += lum1 * lum1;
        sumY2 += lum2 * lum2;
        count++;
      }
    }
    let corr = 0;
    if (count > 1) {
      const num = count * sumXY - sumX * sumY;
      const den = Math.sqrt((count * sumX2 - sumX * sumX) * (count * sumY2 - sumY * sumY));
      corr = den > 0 ? Math.abs(num / den) : 0;
    }

    // Overall security score (0..100): combines high entropy (flat frequency) + near-zero neighbor correlation (no silhouette)
    const entropyScore = Math.max(0, Math.min(1, (entropy - 4.5) / 3.5));
    const corrScore = Math.max(0, Math.min(1, 1 - corr * 1.15));
    const securityPct = Math.round((entropyScore * 0.45 + corrScore * 0.55) * 100);

    let rating = 'Zayıf';
    let verdict = 'Piksel frekansları ve görüntü konturları hâlâ seçilebiliyor.';
    if (securityPct >= 88) {
      rating = 'Güçlü';
      verdict = 'Frekans dağılımı tamamen düzleşti; görüntüden hiçbir şekil veya yazı seçilemiyor.';
    } else if (securityPct >= 55) {
      rating = 'Orta';
      verdict = 'Renkler karıştı ancak piksel tekrarı nedeniyle kenar ve şekiller hâlâ sızıyor.';
    }

    return {
      histR: histR,
      histG: histG,
      histB: histB,
      entropy: entropy,
      correlation: corr,
      securityPct: securityPct,
      rating: rating,
      verdict: verdict
    };
  }

  const LEVELS = {
    basic: { id: 'basic', name: 'Temel', algo: 'Sezar (Piksel Kaydırma · mod 256)' },
    medium: { id: 'medium', name: 'Orta', algo: 'Affine (Doğrusal Piksel · mod 256)' },
    high: { id: 'high', name: 'Yüksek', algo: 'Hill 3×3 (RGB Matris + Zincirleme · mod 256)' }
  };

  global.ImgCrypto = {
    LEVELS: LEVELS,
    derivePixelKeys: derivePixelKeys,
    processPixels: processPixels,
    analyzeImageSecurity: analyzeImageSecurity
  };
})(window);
