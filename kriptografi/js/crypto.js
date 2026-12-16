(function (global) {
  'use strict';

  // Not: Telif hakkı kısıtlamaları nedeniyle şiir/eserlerin tam özgün metinleri yerine
  // Türkçe harf frekans dağılımını doğru yansıtan örnek metinler yer alır.
  // Kullanıcı arayüzdeki "Kaynak Metin" alanından dilediği tam metni yapıştırıp şifreleyebilir.
  const TR_PRESET_TEXTS = {
    istiklal: {
      id: 'istiklal',
      title: 'İstiklal Marşı (Örnek Metin)',
      note: 'İstiklal Marşı metnini dilerseniz aşağıdaki kaynak alana doğrudan yapıştırabilirsiniz.',
      text:
        'BAĞIMSIZLIK VE ÖZGÜRLÜK MÜCADELESİNİN EN GÜÇLÜ SEMBOLÜ OLAN ULUSAL MARŞIMIZ MİLLETİMİZİN KARARLILIĞINI VE İNANCINI ANLATIR. VATAN TOPRAKLARININ HER KARIŞINDA EMEK VE FEDAKARLIK VARDIR. TARİH BOYUNCA ESARETİ KABUL ETMEYEN BU MİLLET GELECEK NESİLLERE ONURLU VE AYDINLIK BİR ÜLKE BIRAKMAK İÇİN ÇALIŞMIŞTIR. AL BAYRAĞIN GÖLGESİNDE BİRLİK VE DAYANIŞMA HER ZAMAN EN BÜYÜK GÜCÜMÜZ OLMUŞTUR.'
    },
    genclik: {
      id: 'genclik',
      title: 'Gençliğe Hitabe (Örnek Metin)',
      note: 'Gençliğe Hitabe tam metnini dilerseniz aşağıdaki kaynak alana doğrudan yapıştırabilirsiniz.',
      text:
        'CUMHURİYETİN KORUNMASI VE GELECEĞE TAŞINMASI GENÇ KUŞAKLARIN EN TEMEL GÖREVİ VE SORUMLULUĞUDUR. ZOR KOŞULLAR ALTINDA BİLE AKIL BİLİM VE KARARLILIK YOL GÖSTERİCİ OLMALIDIR. ÜLKENİN BAĞIMSIZLIĞI VE ÇAĞDAŞ UYGARLIK DÜZEYİNE ULAŞMASI İÇİN HER BİREYİN SORUMLULUK ALMASI GEREKİR. TARİHTEN ALINAN DERSLER VE ÖZGÜR DÜŞÜNCE GELECEĞİ GÜVENLE KURMANIN ANAHTARIDIR.'
    },
    bayrak: {
      id: 'bayrak',
      title: 'Bayrak Şiiri (Örnek Metin)',
      note: 'Telif hakkı nedeniyle Bayrak şiirinin tam metni gömülü değildir; kaynak alana yapıştırarak analiz edebilirsiniz.',
      text:
        'GÖKYÜZÜNDE DALGALANAN AL BAYRAK MİLLETİN BİRLİĞİNİ BAĞIMSIZLIĞINI VE TARİHSEL MİRASINI TEMSİL EDER. RÜZGARLA BİRLİKTE YÜKSELEN AY VE YILDIZ UMUDUN VE GÜVENİN SİMGESİDİR. ANADOLUNUN DÖRT BİR YANINDA OKULLARDA MEYDANLARDA VE EVLERDE BÜYÜK BİR SAYGIYLA TAŞINIR. NESİLDEN NESİLE AKTARILAN BU DEĞER ULUSAL KİMLİĞİN VE ORTAK GELECEĞİN EN ANLAMLI İFADESİDİR.'
    }
  };

  const EN_PRESET_TEXTS = {
    istiklal: {
      id: 'istiklal',
      title: 'Text 1 · Independence Essay',
      note: 'You can paste any custom English text into the source box below.',
      text:
        'INDEPENDENCE AND LIBERTY STAND AT THE HEART OF NATIONAL HISTORY AND COLLECTIVE MEMORY. ACROSS GENERATIONS CITIZENS HAVE WORKED WITH DETERMINATION TO PROTECT THEIR HOMELAND AND PRESERVE FREEDOM. UNITY COURAGE AND SHARED PURPOSE REMAIN THE STRONGEST FOUNDATIONS FOR A PEACEFUL AND BRIGHT FUTURE FOR EVERY GENERATION TO COME.'
    },
    genclik: {
      id: 'genclik',
      title: 'Text 2 · Address to Youth',
      note: 'You can paste any custom English text into the source box below.',
      text:
        'PROTECTING THE REPUBLIC AND ADVANCING SCIENCE AND REASON ARE THE PRIMARY DUTIES OF EVERY NEW GENERATION. EVEN UNDER DIFFICULT CIRCUMSTANCES CRITICAL THINKING AND DETERMINATION MUST GUIDE EVERY DECISION. EDUCATION INTEGRITY AND RESPONSIBILITY CREATE THE PATH TOWARD LASTING PROGRESS AND NATIONAL STRENGTH.'
    },
    bayrak: {
      id: 'bayrak',
      title: 'Text 3 · Banner Prose',
      note: 'You can paste any custom English text into the source box below.',
      text:
        'THE BANNER RISING AGAINST THE OPEN SKY REPRESENTS UNITY HERITAGE AND ENDURING HOPE ACROSS THE ENTIRE NATION. CARRIED WITH RESPECT FROM GENERATION TO GENERATION IT CONNECTS HISTORY WITH THE PROMISE OF TOMORROW. ITS PRESENCE IN SCHOOLS AND PUBLIC SQUARES REMINDS EVERYONE OF SHARED VALUES AND RESILIENCE.'
    }
  };

  const ALPHABETS = {
    TR29: {
      id: 'TR29',
      name: 'Türk Alfabesi (29 Harf)',
      shortName: 'TR · 29',
      chars: 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ',
      padChar: 'Z',
      freqs: {
        A: 11.92, B: 2.84, C: 0.96, Ç: 1.16, D: 4.71, E: 8.91, F: 0.46,
        G: 1.25, Ğ: 1.13, H: 1.21, I: 5.11, İ: 8.60, J: 0.03, K: 4.68,
        L: 5.92, M: 3.75, N: 7.49, O: 2.48, Ö: 0.78, P: 0.89, R: 6.72,
        S: 3.01, Ş: 1.78, T: 3.31, U: 3.23, Ü: 1.85, V: 0.96, Y: 3.33,
        Z: 1.50
      },
      sampleCaesar: 'KRİPTOGRAFİ',
      sampleAffine: 'ŞİFRELEME',
      sampleHill: 'KARAANNE',
      presets: TR_PRESET_TEXTS
    },
    EN26: {
      id: 'EN26',
      name: 'İngiliz Alfabesi (26 Harf)',
      shortName: 'EN · 26',
      chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      padChar: 'X',
      freqs: {
        A: 8.17, B: 1.49, C: 2.78, D: 4.25, E: 12.70, F: 2.23, G: 2.02,
        H: 6.09, I: 6.97, J: 0.15, K: 0.77, L: 4.03, M: 2.41, N: 6.75,
        O: 7.51, P: 1.93, Q: 0.10, R: 5.99, S: 6.33, T: 9.06, U: 2.76,
        V: 0.98, W: 2.36, X: 0.15, Y: 1.97, Z: 0.07
      },
      sampleCaesar: 'CAESAR',
      sampleAffine: 'CIPHER',
      sampleHill: 'HILLCODE',
      presets: EN_PRESET_TEXTS
    }
  };

  function getAlphabet(mode) {
    return ALPHABETS[mode] || ALPHABETS.TR29;
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function gcd(a, b) {
    a = Math.abs(Math.trunc(a));
    b = Math.abs(Math.trunc(b));
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  function modInverse(a, m) {
    a = mod(a, m);
    if (a === 0 || gcd(a, m) !== 1) return null;
    let t = 0, newT = 1;
    let r = m, newR = a;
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
    if (t < 0) t += m;
    return t;
  }

  function upperTR(str) {
    return String(str || '')
      .replace(/i/g, 'İ')
      .replace(/ı/g, 'I')
      .replace(/ç/g, 'Ç')
      .replace(/ğ/g, 'Ğ')
      .replace(/ö/g, 'Ö')
      .replace(/ş/g, 'Ş')
      .replace(/ü/g, 'Ü')
      .toUpperCase();
  }

  function upperEN(str) {
    return upperTR(str)
      .replace(/Ç/g, 'C')
      .replace(/Ğ/g, 'G')
      .replace(/İ/g, 'I')
      .replace(/Ö/g, 'O')
      .replace(/Ş/g, 'S')
      .replace(/Ü/g, 'U');
  }

  function normalizeText(text, mode, keepSpaces) {
    const alpha = getAlphabet(mode);
    const upper = mode === 'TR29' ? upperTR(text) : upperEN(text);
    let out = '';
    for (let i = 0; i < upper.length; i++) {
      const ch = upper[i];
      if (alpha.chars.indexOf(ch) !== -1) {
        out += ch;
      } else if (keepSpaces && (ch === ' ' || ch === '.' || ch === ',' || ch === '\n')) {
        out += ch;
      }
    }
    return out;
  }

  function onlyLetters(text, mode) {
    return normalizeText(text, mode, false);
  }

  function charToIndex(ch, mode) {
    return getAlphabet(mode).chars.indexOf(ch);
  }

  function indexToChar(idx, mode) {
    const alpha = getAlphabet(mode);
    return alpha.chars[mod(idx, alpha.chars.length)];
  }

  // ==================== 1. CAESAR CIPHER ====================
  function caesarTransform(text, shift, mode, decrypt) {
    const alpha = getAlphabet(mode);
    const m = alpha.chars.length;
    const k = mod(decrypt ? -shift : shift, m);
    const clean = normalizeText(text, mode, true);
    const steps = [];
    let result = '';

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const idx = alpha.chars.indexOf(ch);
      if (idx === -1) {
        result += ch;
        steps.push({ isSpace: true, inputChar: ch, outputChar: ch });
      } else {
        const raw = decrypt ? idx - shift : idx + shift;
        const outIdx = mod(idx + k, m);
        const outChar = alpha.chars[outIdx];
        result += outChar;
        steps.push({
          isSpace: false,
          inputChar: ch,
          inputIdx: idx,
          shift: shift,
          decrypt: !!decrypt,
          raw: raw,
          outputIdx: outIdx,
          outputChar: outChar,
          m: m
        });
      }
    }
    return { input: clean, output: result, steps: steps, m: m, shift: mod(shift, m) };
  }

  // ==================== 2. AFFINE CIPHER ====================
  function getValidAffineAs(mode) {
    const m = getAlphabet(mode).chars.length;
    const list = [];
    for (let a = 1; a < m; a++) {
      if (gcd(a, m) === 1) list.push(a);
    }
    return list;
  }

  function getAffineMapping(a, b, mode) {
    const alpha = getAlphabet(mode);
    const m = alpha.chars.length;
    const g = gcd(a, m);
    const valid = g === 1;
    const aInv = modInverse(a, m);
    const mapping = [];
    const targetBuckets = {};

    for (let x = 0; x < m; x++) {
      const y = mod(a * x + b, m);
      if (!targetBuckets[y]) targetBuckets[y] = [];
      targetBuckets[y].push(x);
      mapping.push({
        x: x,
        inChar: alpha.chars[x],
        y: y,
        outChar: alpha.chars[y]
      });
    }

    const collisions = [];
    Object.keys(targetBuckets).forEach(function (yStr) {
      const y = Number(yStr);
      if (targetBuckets[y].length > 1) {
        collisions.push({
          y: y,
          outChar: alpha.chars[y],
          sources: targetBuckets[y].map(function (x) {
            return { x: x, char: alpha.chars[x] };
          })
        });
      }
    });

    mapping.forEach(function (item) {
      item.collides = targetBuckets[item.y].length > 1;
    });

    return { valid: valid, gcd: g, a: a, b: b, aInv: aInv, m: m, mapping: mapping, collisions: collisions };
  }

  function affineTransform(text, a, b, mode, decrypt) {
    const alpha = getAlphabet(mode);
    const m = alpha.chars.length;
    const aInv = modInverse(a, m);
    const valid = aInv !== null;
    const clean = normalizeText(text, mode, true);
    const steps = [];
    let result = '';

    if (decrypt && !valid) {
      return {
        valid: false,
        a: a,
        b: b,
        aInv: null,
        m: m,
        input: clean,
        output: '',
        steps: [],
        error: 'ebob(' + a + ', ' + m + ') = ' + gcd(a, m) + ' ≠ 1 olduğu için modüler tersi yok; geri çözülemez.'
      };
    }

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const idx = alpha.chars.indexOf(ch);
      if (idx === -1) {
        result += ch;
        steps.push({ isSpace: true, inputChar: ch, outputChar: ch });
      } else {
        let outIdx, mid1, mid2;
        if (!decrypt) {
          mid1 = a * idx;
          mid2 = mid1 + b;
          outIdx = mod(mid2, m);
        } else {
          mid1 = idx - b;
          mid2 = aInv * mid1;
          outIdx = mod(mid2, m);
        }
        const outChar = alpha.chars[outIdx];
        result += outChar;
        steps.push({
          isSpace: false,
          inputChar: ch,
          inputIdx: idx,
          mid1: mid1,
          mid2: mid2,
          outputIdx: outIdx,
          outputChar: outChar,
          a: a,
          b: b,
          aInv: aInv,
          m: m,
          decrypt: !!decrypt
        });
      }
    }

    return {
      valid: valid,
      a: a,
      b: b,
      aInv: aInv,
      m: m,
      input: clean,
      output: result,
      steps: steps
    };
  }

  // ==================== 3. FREQUENCY ANALYSIS ====================
  function analyzeFrequencies(text, mode) {
    const alpha = getAlphabet(mode);
    const letters = onlyLetters(text, mode);
    const total = letters.length;
    const counts = {};
    for (let i = 0; i < alpha.chars.length; i++) {
      counts[alpha.chars[i]] = 0;
    }
    for (let i = 0; i < total; i++) {
      counts[letters[i]]++;
    }
    const items = [];
    for (let i = 0; i < alpha.chars.length; i++) {
      const ch = alpha.chars[i];
      const pct = total > 0 ? (counts[ch] / total) * 100 : 0;
      items.push({
        char: ch,
        index: i,
        count: counts[ch],
        percent: pct,
        expected: alpha.freqs[ch] || 0
      });
    }
    const sortedObserved = items.slice().sort(function (a, b) {
      return b.percent - a.percent;
    });
    const sortedExpected = items.slice().sort(function (a, b) {
      return b.expected - a.expected;
    });
    return {
      total: total,
      items: items,
      sortedObserved: sortedObserved,
      sortedExpected: sortedExpected
    };
  }

  function scorePlaintextCandidate(text, mode) {
    const analysis = analyzeFrequencies(text, mode);
    if (analysis.total === 0) {
      return { chiSq: Infinity, similarity: 0, analysis: analysis };
    }
    let chiSq = 0;
    let dot = 0;
    let magObs = 0;
    let magExp = 0;

    for (let i = 0; i < analysis.items.length; i++) {
      const item = analysis.items[i];
      const exp = Math.max(item.expected, 0.05);
      const diff = item.percent - item.expected;
      chiSq += (diff * diff) / exp;
      dot += item.percent * item.expected;
      magObs += item.percent * item.percent;
      magExp += item.expected * item.expected;
    }

    const cosine = (magObs > 0 && magExp > 0) ? dot / (Math.sqrt(magObs) * Math.sqrt(magExp)) : 0;
    const similarity = Math.max(0, Math.min(100, Math.round(cosine * 100)));

    return {
      chiSq: chiSq,
      similarity: similarity,
      analysis: analysis
    };
  }

  function crackCaesarByFrequency(cipherText, mode) {
    const alpha = getAlphabet(mode);
    const m = alpha.chars.length;
    const candidates = [];

    for (let shift = 0; shift < m; shift++) {
      const res = caesarTransform(cipherText, shift, mode, true);
      const score = scorePlaintextCandidate(res.output, mode);
      candidates.push({
        shift: shift,
        plaintext: res.output,
        chiSq: score.chiSq,
        similarity: score.similarity,
        analysis: score.analysis
      });
    }

    const sorted = candidates.slice().sort(function (a, b) {
      return a.chiSq - b.chiSq;
    });

    return {
      best: sorted[0],
      all: candidates,
      ranked: sorted
    };
  }

  function crackAffineByFrequency(cipherText, mode) {
    const alpha = getAlphabet(mode);
    const m = alpha.chars.length;
    const validAs = getValidAffineAs(mode);
    let best = null;
    const sampleTrail = [];

    // Fast frequency-based scoring directly on letter counts (no repeated full-string allocation)
    const rawFreq = analyzeFrequencies(cipherText, mode);
    const countsArr = rawFreq.items.map(function (it) { return it.count; });
    const expArr = rawFreq.items.map(function (it) { return it.expected; });
    const total = rawFreq.total || 1;

    for (let ai = 0; ai < validAs.length; ai++) {
      const a = validAs[ai];
      const aInv = modInverse(a, m);
      let bestForA = null;

      for (let b = 0; b < m; b++) {
        let chiSq = 0;
        let dot = 0;
        let magObs = 0;
        let magExp = 0;

        for (let p = 0; p < m; p++) {
          const cIdx = mod(a * p + b, m);
          const pct = (countsArr[cIdx] / total) * 100;
          const exp = expArr[p];
          const diff = pct - exp;
          chiSq += (diff * diff) / Math.max(exp, 0.05);
          dot += pct * exp;
          magObs += pct * pct;
          magExp += exp * exp;
        }

        const cosine = (magObs > 0 && magExp > 0) ? dot / (Math.sqrt(magObs) * Math.sqrt(magExp)) : 0;
        const similarity = Math.max(0, Math.min(100, Math.round(cosine * 100)));

        if (!bestForA || chiSq < bestForA.chiSq) {
          bestForA = { a: a, b: b, aInv: aInv, chiSq: chiSq, similarity: similarity };
        }
        if (!best || chiSq < best.chiSq) {
          best = { a: a, b: b, aInv: aInv, chiSq: chiSq, similarity: similarity };
        }
      }
      sampleTrail.push(bestForA);
    }

    const bestDec = affineTransform(cipherText, best.a, best.b, mode, true);
    best.plaintext = bestDec.output;
    best.analysis = analyzeFrequencies(bestDec.output, mode);

    return {
      best: best,
      trail: sampleTrail
    };
  }

  // ==================== 4. HILL CIPHER (2x2 & 3x3) ====================
  function analyzeHillMatrix(matrix, mode) {
    const m = getAlphabet(mode).chars.length;
    const n = matrix.length; // 2 or 3
    const mat = [];
    for (let r = 0; r < n; r++) {
      const row = [];
      for (let c = 0; c < n; c++) {
        row.push(mod(matrix[r][c], m));
      }
      mat.push(row);
    }

    let rawDet = 0;
    let adj = null;

    if (n === 2) {
      const a = mat[0][0], b = mat[0][1], c = mat[1][0], d = mat[1][1];
      rawDet = a * d - b * c;
      adj = [
        [d, -b],
        [-c, a]
      ];
    } else {
      // 3x3 determinant & adjugate (transpose of cofactor matrix)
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

      rawDet = a * c00 + b * c01 + c * c02;
      adj = [
        [c00, c10, c20],
        [c01, c11, c21],
        [c02, c12, c22]
      ];
    }

    const det = mod(rawDet, m);
    const gVal = gcd(det, m);
    const detInv = modInverse(det, m);
    const invertible = detInv !== null;
    let inverse = null;

    if (invertible) {
      inverse = [];
      for (let r = 0; r < n; r++) {
        const invRow = [];
        for (let c = 0; c < n; c++) {
          invRow.push(mod(detInv * adj[r][c], m));
        }
        inverse.push(invRow);
      }
    }

    return {
      size: n,
      m: m,
      matrix: mat,
      rawDet: rawDet,
      det: det,
      gcd: gVal,
      detInv: detInv,
      invertible: invertible,
      inverse: inverse
    };
  }

  function hillTransform(text, matrix, mode, decrypt) {
    const alpha = getAlphabet(mode);
    const m = alpha.chars.length;
    const info = analyzeHillMatrix(matrix, mode);
    const n = info.size;

    if (!info.invertible && decrypt) {
      return {
        valid: false,
        info: info,
        error: 'det(K) = ' + info.det + ' (mod ' + m + ') ve ebob(' + info.det + ', ' + m + ') = ' + info.gcd + ' ≠ 1. Matrisin tersi yok.'
      };
    }

    const activeMatrix = decrypt ? info.inverse : info.matrix;
    let letters = onlyLetters(text, mode);
    let padCount = 0;
    while (letters.length > 0 && letters.length % n !== 0) {
      letters += alpha.padChar;
      padCount++;
    }

    const blocks = [];
    let output = '';

    for (let i = 0; i < letters.length; i += n) {
      const inChars = [];
      const inVec = [];
      for (let j = 0; j < n; j++) {
        const ch = letters[i + j];
        inChars.push(ch);
        inVec.push(charToIndex(ch, mode));
      }

      const rows = [];
      const outChars = [];
      const outVec = [];

      for (let r = 0; r < n; r++) {
        const terms = [];
        let sum = 0;
        for (let c = 0; c < n; c++) {
          const kVal = activeMatrix[r][c];
          const pVal = inVec[c];
          const prod = kVal * pVal;
          terms.push({ k: kVal, p: pVal, prod: prod });
          sum += prod;
        }
        const modVal = mod(sum, m);
        const outChar = alpha.chars[modVal];
        rows.push({ terms: terms, sum: sum, modVal: modVal, outChar: outChar });
        outChars.push(outChar);
        outVec.push(modVal);
        output += outChar;
      }

      blocks.push({
        blockIndex: i / n,
        inChars: inChars,
        inVec: inVec,
        rows: rows,
        outChars: outChars,
        outVec: outVec
      });
    }

    return {
      valid: info.invertible,
      info: info,
      size: n,
      activeMatrix: activeMatrix,
      decrypt: !!decrypt,
      padded: padCount > 0,
      padCount: padCount,
      padChar: alpha.padChar,
      input: letters,
      output: output,
      blocks: blocks
    };
  }

  // Space-preserving Hill wrapper for Frequency Analysis display
  function hillEncryptPreserveSpacing(text, matrix, mode) {
    const clean = normalizeText(text, mode, true);
    const res = hillTransform(clean, matrix, mode, false);
    if (!res.output) return '';
    let out = '';
    let ptr = 0;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === ' ' || ch === '.' || ch === ',' || ch === '\n') {
        out += ch;
      } else if (ptr < res.output.length) {
        out += res.output[ptr++];
      }
    }
    while (ptr < res.output.length) {
      out += res.output[ptr++];
    }
    return out;
  }

  const HILL_PRESETS_2X2 = [
    { name: 'Klasik [3,3; 2,5]', matrix: [[3, 3], [2, 5]], desc: 'det = 9' },
    { name: 'Yüksek Yayılım [5,8; 17,3]', matrix: [[5, 8], [17, 3]], desc: 'Güçlü lineer karışım' },
    { name: 'Unimodüler [1,1; 1,2]', matrix: [[1, 1], [1, 2]], desc: 'det = 1, her modda tersinir' },
    { name: 'Tekil [2,4; 1,2]', matrix: [[2, 4], [1, 2]], desc: 'det = 0, tersi yok' }
  ];

  const HILL_PRESETS_3X3 = [
    { name: 'Klasik 3×3 (GYBNQKURP)', matrix: [[6, 24, 1], [13, 16, 10], [20, 17, 15]], desc: 'Ünlü 3×3 ders kitabı matrisi' },
    { name: 'Yüksek Yayılım 3×3', matrix: [[2, 1, 3], [1, 4, 2], [3, 2, 1]], desc: 'TR·29 ve EN·26 tersinir' },
    { name: 'Unimodüler 3×3', matrix: [[1, 2, 0], [0, 1, 2], [0, 0, 1]], desc: 'det = 1, her modda tersinir' },
    { name: 'Tekil 3×3', matrix: [[1, 2, 3], [2, 4, 6], [1, 1, 1]], desc: 'det = 0, tersi yok' }
  ];

  global.KriptoCrypto = {
    ALPHABETS: ALPHABETS,
    HILL_PRESETS_2X2: HILL_PRESETS_2X2,
    HILL_PRESETS_3X3: HILL_PRESETS_3X3,
    getAlphabet: getAlphabet,
    mod: mod,
    gcd: gcd,
    modInverse: modInverse,
    normalizeText: normalizeText,
    onlyLetters: onlyLetters,
    charToIndex: charToIndex,
    indexToChar: indexToChar,
    caesarTransform: caesarTransform,
    getValidAffineAs: getValidAffineAs,
    getAffineMapping: getAffineMapping,
    affineTransform: affineTransform,
    analyzeFrequencies: analyzeFrequencies,
    scorePlaintextCandidate: scorePlaintextCandidate,
    crackCaesarByFrequency: crackCaesarByFrequency,
    crackAffineByFrequency: crackAffineByFrequency,
    analyzeHillMatrix: analyzeHillMatrix,
    hillTransform: hillTransform,
    hillEncryptPreserveSpacing: hillEncryptPreserveSpacing
  };
})(window);
