(function () {
  'use strict';

  const C = window.KriptoCrypto;
  const A = window.KriptoAudio;
  const V = window.KriptoVisuals;

  const state = {
    scene: 0,
    alphaMode: 'TR29',
    animToken: 0,
    isPlaying: false,

    caesar: {
      decrypt: false,
      shift: 3,
      activeStep: -1
    },
    affine: {
      decrypt: false,
      a: 5,
      b: 8,
      activeStep: -1
    },
    freq: {
      textKey: 'metin1',
      algo: 'caesar', // 'caesar' | 'affine' | 'hill'
      secretCaesarK: 7,
      secretAffineA: 5,
      secretAffineB: 8,
      secretHillMat: [[3, 3], [2, 5]],
      testShift: 0,
      solved: false,
      failedHill: false,
      solvedInfo: null, // { algo, k, a, b, aInv, similarity, chiSq, plaintext }
      activeStepCard: 0
    },
    hill: {
      size: 2, // 2 or 3
      decrypt: false,
      matrix: [[3, 3], [2, 5]],
      activeBlock: 0
    }
  };

  let caesarWheel = null;
  let affineGraph = null;
  let freqChart = null;

  function $(id) {
    return document.getElementById(id);
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function cancelAnimations() {
    state.animToken++;
    state.isPlaying = false;
    $('subtitleDot').classList.remove('playing');
  }

  function setStatus(text, playing) {
    $('subtitleText').textContent = text;
    if (playing) {
      $('subtitleDot').classList.add('playing');
    } else {
      $('subtitleDot').classList.remove('playing');
    }
  }

  // ==================== SCENE NAVIGATION ====================
  const SCENE_STATUS = {
    0: 'Hazır — Modüller arasında geçiş için alt çubuğu veya ← → tuşlarını kullanabilirsiniz.',
    1: '01 · Sezar Şifresi — E(x) = (x + k) mod m. İndeksleme A = 0 ile başlar.',
    2: '02 · Affine Şifre — E(x) = (a·x + b) mod m. Tersinirlik için ebob(a, m) = 1 gereklidir.',
    3: '03 · Frekans Analizi — Metin ve şifreleme algoritmasını seçip istatistiksel çözümü başlatın.',
    4: '04 · Hill Şifreleme — C = (K · P) mod m. Harf çiftleri 2×2 matrisle dönüştürülür.'
  };

  function goToScene(index) {
    index = Math.max(0, Math.min(4, index));
    cancelAnimations();
    state.scene = index;

    document.querySelectorAll('.scene').forEach(function (el) {
      el.classList.toggle('active', Number(el.dataset.scene) === index);
    });
    document.querySelectorAll('.film-tab').forEach(function (el) {
      el.classList.toggle('active', Number(el.dataset.goto) === index);
    });

    A.playClick();
    setStatus(SCENE_STATUS[index], false);

    if (index === 0) {
      scrambleHeroTitle();
    } else if (index === 1) {
      renderCaesar();
    } else if (index === 2) {
      renderAffine();
    } else if (index === 3) {
      renderFrequency();
    } else if (index === 4) {
      renderHill('all');
    }
  }

  // ==================== HERO SCRAMBLE ====================
  function scrambleHeroTitle() {
    const el = $('heroTitle');
    if (!el) return;
    const target = el.dataset.final || 'KRİPTOGRAFİ';
    const pool = C.getAlphabet(state.alphaMode).chars;
    const token = ++state.animToken;
    let frame = 0;
    const totalFrames = 22;

    function step() {
      if (token !== state.animToken) return;
      let out = '';
      for (let i = 0; i < target.length; i++) {
        if (target[i] === ' ') {
          out += ' ';
        } else if (frame / totalFrames > i / target.length) {
          out += target[i];
        } else {
          out += pool[Math.floor(Math.random() * pool.length)];
        }
      }
      el.textContent = out;
      frame++;
      if (frame <= totalFrames) {
        setTimeout(step, 32);
      } else {
        el.textContent = target;
      }
    }
    step();
  }

  // ==================== ALPHABET MODE SWITCH ====================
  function setAlphaMode(mode, keepCustomText) {
    cancelAnimations();
    state.alphaMode = mode;
    const alpha = C.getAlphabet(mode);
    const m = alpha.chars.length;

    $('btnAlphaTR').classList.toggle('active', mode === 'TR29');
    $('btnAlphaEN').classList.toggle('active', mode === 'EN26');

    $('caesarShift').max = m - 1;
    state.caesar.shift = C.mod(state.caesar.shift, m);
    $('caesarShift').value = state.caesar.shift;

    $('affineA').max = m - 1;
    $('affineB').max = m - 1;
    if (state.affine.a >= m) state.affine.a = 5;
    if (state.affine.b >= m) state.affine.b = 8;
    $('affineA').value = state.affine.a;
    $('affineB').value = state.affine.b;

    $('freqTestShift').max = m - 1;
    state.freq.testShift = 0;
    $('freqTestShift').value = 0;

    if (!keepCustomText) {
      $('caesarInput').value = alpha.sampleCaesar;
      $('affineInput').value = alpha.sampleAffine;
      $('hillInput').value = alpha.sampleHill;
      loadFreqPreset(state.freq.textKey, true);
    } else {
      encryptFreqSource(true);
    }

    buildHillMatrixInputs();
    renderSampleChips();
    updateSummaryNumbers();

    renderCaesar();
    renderAffine();
    renderFrequency();
    renderHill('all');
  }

  function renderSampleChips() {
    const caesarSamples = state.alphaMode === 'TR29'
      ? ['KRİPTOGRAFİ', 'SEZAR', 'GİZLİ MESAJ']
      : ['CRYPTOGRAPHY', 'CAESAR', 'SECRET'];
    const cWrap = $('caesarPresets');
    cWrap.innerHTML = '';
    caesarSamples.forEach(function (word) {
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = word;
      btn.addEventListener('click', function () {
        cancelAnimations();
        $('caesarInput').value = word;
        state.caesar.activeStep = -1;
        renderCaesar();
      });
      cWrap.appendChild(btn);
    });

    const hillSamples = state.alphaMode === 'TR29'
      ? ['KARAANNE', 'KRİPTO', 'GİZLİ']
      : ['HILLCODE', 'ATTACK', 'HELLO'];
    const hWrap = $('hillSampleChips');
    hWrap.innerHTML = '';
    hillSamples.forEach(function (word) {
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = word;
      btn.addEventListener('click', function () {
        cancelAnimations();
        $('hillInput').value = word;
        state.hill.activeBlock = 0;
        renderHill('all');
      });
      hWrap.appendChild(btn);
    });

    const hpWrap = $('hillPresetChips');
    hpWrap.innerHTML = '';
    const presets = state.hill.size === 3 ? C.HILL_PRESETS_3X3 : C.HILL_PRESETS_2X2;
    presets.forEach(function (preset) {
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = preset.name;
      btn.title = preset.desc;
      btn.addEventListener('click', function () {
        cancelAnimations();
        state.hill.matrix = preset.matrix.map(function (row) { return row.slice(); });
        $('hillCrackPanel').classList.add('hidden');
        buildHillMatrixInputs();
        renderHill('all');
        setStatus('Matris güncellendi: ' + preset.name + ' (' + preset.desc + ').', false);
      });
      hpWrap.appendChild(btn);
    });
  }

  function updateSummaryNumbers() {
    const m = C.getAlphabet(state.alphaMode).chars.length;
    const validAs = C.getValidAffineAs(state.alphaMode).length;
    $('caesarKeyCount').textContent = m - 1;
    $('sumCaesarKeys').textContent = (m - 1) + ' (mod ' + m + ')';
    $('sumAffineKeys').textContent = (validAs * m) + ' (' + validAs + '×' + m + ')';
    $('sumHillKeys').textContent = state.alphaMode === 'TR29'
      ? '682.080 (2×2) / 14,2 Trilyon (3×3)'
      : '157.248 (2×2) / 1,6 Trilyon (3×3)';
  }

  // ==================== 01 · CAESAR ====================
  function renderCaesar(revealUpTo) {
    const alpha = C.getAlphabet(state.alphaMode);
    const inputVal = $('caesarInput').value;
    const res = C.caesarTransform(inputVal, state.caesar.shift, state.alphaMode, state.caesar.decrypt);

    $('caesarShiftVal').textContent = 'k = ' + state.caesar.shift;
    $('caesarInTag').textContent = state.caesar.decrypt ? 'ŞİFRELİ METİN' : 'DÜZ METİN';
    $('caesarOutTag').textContent = state.caesar.decrypt ? 'ÇÖZÜLMÜŞ METİN' : 'ŞİFRELİ METİN';

    const inTrack = $('caesarInTrack');
    const outTrack = $('caesarOutTrack');
    inTrack.innerHTML = '';
    outTrack.innerHTML = '';

    let activeStepObj = null;
    res.steps.forEach(function (st, idx) {
      const inTile = document.createElement('div');
      const outTile = document.createElement('div');

      if (st.isSpace) {
        inTile.className = 'char-tile space-tile';
        outTile.className = 'char-tile space-tile';
      } else {
        const isCurrent = idx === state.caesar.activeStep;
        const isHidden = revealUpTo !== undefined && idx > revealUpTo;
        if (isCurrent) activeStepObj = st;

        inTile.className = 'char-tile' + (isCurrent ? ' active-tile' : '');
        inTile.innerHTML = '<span class="ct-ch">' + st.inputChar + '</span><span class="ct-idx">' + st.inputIdx + '</span>';

        outTile.className = 'char-tile out-tile' + (isCurrent ? ' active-tile' : '') + (isHidden ? ' pending-tile' : '');
        outTile.innerHTML = '<span class="ct-ch">' + (isHidden ? '·' : st.outputChar) + '</span><span class="ct-idx">' + (isHidden ? '' : st.outputIdx) + '</span>';

        inTile.style.cursor = 'pointer';
        inTile.addEventListener('click', function () {
          cancelAnimations();
          state.caesar.activeStep = idx;
          renderCaesar();
        });
      }
      inTrack.appendChild(inTile);
      outTrack.appendChild(outTile);
    });

    if (!activeStepObj) {
      activeStepObj = res.steps.find(function (s) { return !s.isSpace; }) || null;
    }

    if (activeStepObj) {
      const opSign = state.caesar.decrypt ? ' − ' : ' + ';
      $('caesarEqText').textContent =
        activeStepObj.inputChar + '(' + activeStepObj.inputIdx + ')' +
        opSign + state.caesar.shift + ' ≡ ' +
        activeStepObj.outputIdx + ' (mod ' + res.m + ') → ' + activeStepObj.outputChar;

      caesarWheel.update({
        chars: alpha.chars,
        shift: state.caesar.shift,
        decrypt: state.caesar.decrypt,
        activeInputIdx: activeStepObj.inputIdx,
        activeOutputIdx: activeStepObj.outputIdx
      });
    } else {
      $('caesarEqText').textContent = 'Giriş metni bekleniyor';
      caesarWheel.update({
        chars: alpha.chars,
        shift: state.caesar.shift,
        decrypt: state.caesar.decrypt,
        activeInputIdx: -1,
        activeOutputIdx: -1
      });
    }
  }

  async function playCaesarAnimation() {
    cancelAnimations();
    const token = state.animToken;
    state.isPlaying = true;

    const res = C.caesarTransform($('caesarInput').value, state.caesar.shift, state.alphaMode, state.caesar.decrypt);
    if (!res.steps.length) return;

    for (let i = 0; i < res.steps.length; i++) {
      if (token !== state.animToken) return;
      const st = res.steps[i];
      if (st.isSpace) continue;

      state.caesar.activeStep = i;
      renderCaesar(i);
      A.playBeam(i);

      const sign = state.caesar.decrypt ? '−' : '+';
      setStatus(
        st.inputChar + '(' + st.inputIdx + ') ' + sign + ' ' + state.caesar.shift +
        ' ≡ ' + st.outputIdx + ' (mod ' + st.m + ') → ' + st.outputChar,
        true
      );
      await sleep(680);
    }

    if (token !== state.animToken) return;
    state.isPlaying = false;
    setStatus('Sonuç: ' + res.output + ' (k = ' + state.caesar.shift + ', mod ' + res.m + ')', false);
    A.playUnlockChord();
  }

  async function playCaesarBruteForce() {
    cancelAnimations();
    const token = state.animToken;
    state.isPlaying = true;
    const m = C.getAlphabet(state.alphaMode).chars.length;
    const savedK = state.caesar.shift;
    const input = $('caesarInput').value;

    for (let k = 1; k < m; k++) {
      if (token !== state.animToken) return;
      state.caesar.shift = k;
      state.caesar.activeStep = 0;
      $('caesarShift').value = k;
      renderCaesar();
      A.playScanTick((k / m) * 70);
      const res = C.caesarTransform(input, k, state.alphaMode, state.caesar.decrypt);
      setStatus('Kaba kuvvet taraması · k = ' + k + '/' + (m - 1) + ' → ' + res.output, true);
      await sleep(105);
    }

    if (token !== state.animToken) return;
    state.caesar.shift = savedK;
    $('caesarShift').value = savedK;
    renderCaesar();
    state.isPlaying = false;
    setStatus('Kaba kuvvet tamamlandı: toplam ' + (m - 1) + ' olası anahtar tarandı.', false);
  }

  // ==================== 02 · AFFINE ====================
  function updateAffinePipeline(stepObj, activeStage) {
    const nodes = ['pipeIn', 'pipeMul', 'pipeAdd', 'pipeMod', 'pipeOut'];
    const stg = activeStage !== undefined ? activeStage : 4;
    nodes.forEach(function (id, idx) {
      $(id).classList.toggle('lit', idx <= stg);
    });

    if (!stepObj) {
      nodes.forEach(function (id) {
        $(id).querySelector('.pipe-val').textContent = '—';
      });
      $('affineLiveEq').textContent = 'Geçerli giriş bekleniyor';
      return;
    }

    if (!stepObj.decrypt) {
      $('pipeIn').querySelector('.pipe-label').textContent = 'GİRİŞ (x)';
      $('pipeMul').querySelector('.pipe-label').textContent = 'ÇARPMA (×' + stepObj.a + ')';
      $('pipeAdd').querySelector('.pipe-label').textContent = 'TOPLAMA (+' + stepObj.b + ')';
      $('pipeMod').querySelector('.pipe-label').textContent = 'MOD (mod ' + stepObj.m + ')';
      $('pipeOut').querySelector('.pipe-label').textContent = 'ÇIKIŞ E(x)';

      $('pipeIn').querySelector('.pipe-val').textContent = stepObj.inputChar + ' (' + stepObj.inputIdx + ')';
      $('pipeMul').querySelector('.pipe-val').textContent = stg >= 1 ? String(stepObj.mid1) : '·';
      $('pipeAdd').querySelector('.pipe-val').textContent = stg >= 2 ? String(stepObj.mid2) : '·';
      $('pipeMod').querySelector('.pipe-val').textContent = stg >= 3 ? String(stepObj.outputIdx) : '·';
      $('pipeOut').querySelector('.pipe-val').textContent = stg >= 4 ? stepObj.outputChar : '·';

      $('affineLiveEq').textContent =
        'E(' + stepObj.inputChar + ') = (' + stepObj.a + ' · ' + stepObj.inputIdx + ' + ' + stepObj.b + ') mod ' + stepObj.m +
        ' = (' + stepObj.mid1 + ' + ' + stepObj.b + ') mod ' + stepObj.m +
        ' = ' + stepObj.mid2 + ' mod ' + stepObj.m + ' = ' + stepObj.outputIdx + ' → ' + stepObj.outputChar;
    } else {
      $('pipeIn').querySelector('.pipe-label').textContent = 'ŞİFRE (y)';
      $('pipeMul').querySelector('.pipe-label').textContent = 'ÇIKARMA (−' + stepObj.b + ')';
      $('pipeAdd').querySelector('.pipe-label').textContent = 'TERS ÇARP (×' + stepObj.aInv + ')';
      $('pipeMod').querySelector('.pipe-label').textContent = 'MOD (mod ' + stepObj.m + ')';
      $('pipeOut').querySelector('.pipe-label').textContent = 'ÇIKIŞ D(y)';

      $('pipeIn').querySelector('.pipe-val').textContent = stepObj.inputChar + ' (' + stepObj.inputIdx + ')';
      $('pipeMul').querySelector('.pipe-val').textContent = stg >= 1 ? String(stepObj.mid1) : '·';
      $('pipeAdd').querySelector('.pipe-val').textContent = stg >= 2 ? String(stepObj.mid2) : '·';
      $('pipeMod').querySelector('.pipe-val').textContent = stg >= 3 ? String(stepObj.outputIdx) : '·';
      $('pipeOut').querySelector('.pipe-val').textContent = stg >= 4 ? stepObj.outputChar : '·';

      $('affineLiveEq').textContent =
        'D(' + stepObj.inputChar + ') = ' + stepObj.aInv + ' · (' + stepObj.inputIdx + ' − ' + stepObj.b + ') mod ' + stepObj.m +
        ' = ' + stepObj.aInv + ' · (' + stepObj.mid1 + ') mod ' + stepObj.m +
        ' = ' + stepObj.mid2 + ' mod ' + stepObj.m + ' = ' + stepObj.outputIdx + ' → ' + stepObj.outputChar;
    }
  }

  function renderAffine(revealUpTo, pipeStage) {
    const m = C.getAlphabet(state.alphaMode).chars.length;
    const mapData = C.getAffineMapping(state.affine.a, state.affine.b, state.alphaMode);
    const res = C.affineTransform($('affineInput').value, state.affine.a, state.affine.b, state.alphaMode, state.affine.decrypt);
    const validAList = C.getValidAffineAs(state.alphaMode);
    const validAs = validAList.length;

    $('affineAVal').textContent = 'a = ' + state.affine.a;
    $('affineBVal').textContent = 'b = ' + state.affine.b;
    $('affineInTag').textContent = state.affine.decrypt ? 'ŞİFRELİ METİN' : 'DÜZ METİN';
    $('affineOutTag').textContent = state.affine.decrypt ? 'ÇÖZÜLMÜŞ METİN' : 'ŞİFRELİ METİN';

    const gcdEl = $('affineGcdVal');
    const invEl = $('affineInvVal');
    gcdEl.textContent = mapData.gcd + (mapData.valid ? ' ✓' : ' ✕');
    gcdEl.classList.toggle('invalid', !mapData.valid);
    invEl.textContent = mapData.valid ? String(mapData.aInv) : 'YOK';
    invEl.classList.toggle('invalid', !mapData.valid);
    $('affineSpaceVal').textContent = String(validAs * m);

    // Live hover calculation tooltips for all 3 boxes
    // 1) ebob(a, m) via Euclidean algorithm steps
    const eucSteps = [];
    let ea = m, eb = state.affine.a;
    while (eb !== 0) {
      const q = Math.floor(ea / eb);
      const r = ea % eb;
      eucSteps.push(ea + ' = ' + q + ' × ' + eb + ' + ' + r);
      ea = eb;
      eb = r;
    }
    $('affineGcdTip').innerHTML =
      '<strong>ebob(' + state.affine.a + ', ' + m + ') Nasıl Hesaplanır?</strong><br>' +
      'Öklid bölmesiyle son sıfırdan farklı kalan bulunur:' +
      '<div class="tip-steps-mono">' + eucSteps.join('<br>') + '</div>' +
      (mapData.valid
        ? 'Sonuç <strong>1</strong> (aralarında asal) → çakışma yok, geri çözülebilir.'
        : 'Sonuç <strong>' + mapData.gcd + ' ≠ 1</strong> → ortak bölen var, harfler çakışır!');

    // 2) Modular inverse a^-1 mod m
    if (mapData.valid) {
      const prod = state.affine.a * mapData.aInv;
      $('affineInvTip').innerHTML =
        '<strong>Modüler Ters (a⁻¹) Nasıl Bulunur?</strong><br>' +
        '<code>(a × a⁻¹) mod ' + m + ' = 1</code> şartını sağlayan sayı aranır:' +
        '<div class="tip-steps-mono">' + state.affine.a + ' × <strong>' + mapData.aInv + '</strong> = ' + prod + '<br>' + prod + ' mod ' + m + ' = <strong>1</strong> ✓</div>' +
        'Çözerken çarpma işlemini geri almak için <strong>' + mapData.aInv + '</strong> ile çarparız.';
    } else {
      $('affineInvTip').innerHTML =
        '<strong>Neden Modüler Ters YOK?</strong><br>' +
        '<code>ebob(' + state.affine.a + ', ' + m + ') = ' + mapData.gcd + ' ≠ 1</code> olduğu için ' +
        '<code>(' + state.affine.a + ' × x) mod ' + m + ' = 1</code> eşitliğini sağlayan hiçbir sayı yoktur.';
    }

    // 3) Key Space = phi(m) * m
    const aListPreview = validAList.length <= 14
      ? validAList.join(', ')
      : '1, 2, 3, … , ' + (m - 1) + ' (29 asal olduğu için hepsi)';
    $('affineSpaceTip').innerHTML =
      '<strong>Anahtar Uzayı Nasıl Hesaplanır?</strong><br>' +
      'Geçerli <code>a</code> sayısı × olası <code>b</code> sayısı:' +
      '<div class="tip-steps-mono">• Geçerli a (' + validAs + ' adet): ' + aListPreview + '<br>• Olası b (' + m + ' adet): 0 .. ' + (m - 1) + '<br>• Toplam: ' + validAs + ' × ' + m + ' = <strong>' + (validAs * m) + '</strong></div>';

    $('affineCollisionBanner').classList.toggle('hidden', mapData.valid);

    const inTrack = $('affineInTrack');
    const outTrack = $('affineOutTrack');
    inTrack.innerHTML = '';
    outTrack.innerHTML = '';

    if (state.affine.decrypt && !res.valid) {
      outTrack.innerHTML = '<span style="color:#fda4af;font-size:0.82rem;font-family:var(--font-mono)">' + res.error + '</span>';
      updateAffinePipeline(null);
      affineGraph.update({ mappingData: mapData, activeX: -1, decrypt: true });
      return;
    }

    let activeStepObj = null;
    res.steps.forEach(function (st, idx) {
      const inTile = document.createElement('div');
      const outTile = document.createElement('div');
      if (st.isSpace) {
        inTile.className = 'char-tile space-tile';
        outTile.className = 'char-tile space-tile';
      } else {
        const isCurrent = idx === state.affine.activeStep;
        const isHidden = revealUpTo !== undefined && idx > revealUpTo;
        if (isCurrent) activeStepObj = st;

        inTile.className = 'char-tile' + (isCurrent ? ' active-tile' : '');
        inTile.innerHTML = '<span class="ct-ch">' + st.inputChar + '</span><span class="ct-idx">' + st.inputIdx + '</span>';

        outTile.className = 'char-tile out-tile' + (isCurrent ? ' active-tile' : '') + (isHidden ? ' pending-tile' : '');
        outTile.innerHTML = '<span class="ct-ch">' + (isHidden ? '·' : st.outputChar) + '</span><span class="ct-idx">' + (isHidden ? '' : st.outputIdx) + '</span>';

        inTile.style.cursor = 'pointer';
        inTile.addEventListener('click', function () {
          cancelAnimations();
          state.affine.activeStep = idx;
          renderAffine();
        });
      }
      inTrack.appendChild(inTile);
      outTrack.appendChild(outTile);
    });

    if (!activeStepObj) {
      activeStepObj = res.steps.find(function (s) { return !s.isSpace; }) || null;
    }

    updateAffinePipeline(activeStepObj, pipeStage !== undefined ? pipeStage : 4);
    const activeX = activeStepObj ? (state.affine.decrypt ? activeStepObj.outputIdx : activeStepObj.inputIdx) : -1;
    affineGraph.update({ mappingData: mapData, activeX: activeX, decrypt: state.affine.decrypt });
  }

  async function playAffineAnimation() {
    cancelAnimations();
    const token = state.animToken;
    state.isPlaying = true;

    const res = C.affineTransform($('affineInput').value, state.affine.a, state.affine.b, state.alphaMode, state.affine.decrypt);
    if (state.affine.decrypt && !res.valid) {
      A.playError();
      setStatus(res.error, false);
      state.isPlaying = false;
      return;
    }

    for (let i = 0; i < res.steps.length; i++) {
      if (token !== state.animToken) return;
      const st = res.steps[i];
      if (st.isSpace) continue;

      state.affine.activeStep = i;
      for (let stage = 0; stage <= 4; stage++) {
        if (token !== state.animToken) return;
        renderAffine(i - (stage < 4 ? 1 : 0), stage);
        if (stage === 0) A.playClick();
        if (stage === 4) A.playBeam(i);
        if (stage === 1) {
          setStatus(
            !st.decrypt
              ? 'E(' + st.inputChar + ') = (' + st.a + '·' + st.inputIdx + ' + ' + st.b + ') mod ' + st.m + ' = ' + st.outputIdx + ' → ' + st.outputChar
              : 'D(' + st.inputChar + ') = ' + st.aInv + '·(' + st.inputIdx + ' − ' + st.b + ') mod ' + st.m + ' = ' + st.outputIdx + ' → ' + st.outputChar,
            true
          );
        }
        await sleep(170);
      }
      await sleep(200);
    }

    if (token !== state.animToken) return;
    state.isPlaying = false;
    setStatus('Affine dönüşüm tamamlandı · Çıktı: ' + res.output, false);
    A.playUnlockChord();
  }

  function triggerAffineCollisionDemo() {
    cancelAnimations();
    if (state.alphaMode === 'TR29') {
      setAlphaMode('EN26', false);
    }
    state.affine.decrypt = false;
    $('affineModeEnc').classList.add('active');
    $('affineModeDec').classList.remove('active');
    state.affine.a = 2;
    state.affine.b = 3;
    $('affineA').value = 2;
    $('affineB').value = 3;
    renderAffine();
    A.playError();
    setStatus('EN·26, a = 2, b = 3: ebob(2, 26) = 2 ≠ 1. A(0) ve N(13) aynı D(3) çıkışına eşleniyor.', false);
  }

  // ==================== 03 · FREQUENCY ANALYSIS ====================
  function loadFreqPreset(key, silent) {
    state.freq.textKey = key;
    const alpha = C.getAlphabet(state.alphaMode);
    const preset = alpha.presets[key] || alpha.presets.metin1;
    $('freqSourceInput').value = preset.text;
    $('freqSourceNote').textContent = preset.note;

    document.querySelectorAll('#freqTextTabs .seg-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.text === key);
    });

    encryptFreqSource(silent);
  }

  function setFreqAlgo(algo, silent) {
    state.freq.algo = algo;
    document.querySelectorAll('#freqAlgoTabs .seg-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.algo === algo);
    });
    encryptFreqSource(silent);
  }

  function encryptFreqSource(silent) {
    const alpha = C.getAlphabet(state.alphaMode);
    const m = alpha.chars.length;
    const plain = $('freqSourceInput').value || alpha.presets.metin1.text;

    state.freq.testShift = 0;
    state.freq.solved = false;
    state.freq.failedHill = false;
    state.freq.solvedInfo = null;
    state.freq.activeStepCard = 0;
    $('freqTestShift').value = 0;

    let cipher = '';
    if (state.freq.algo === 'caesar') {
      const k = 4 + Math.floor(Math.random() * (m - 8));
      state.freq.secretCaesarK = k;
      cipher = C.caesarTransform(plain, k, state.alphaMode, false).output;
    } else if (state.freq.algo === 'affine') {
      const validAs = C.getValidAffineAs(state.alphaMode).filter(function (v) { return v >= 3; });
      const a = validAs[Math.floor(Math.random() * validAs.length)] || 5;
      const b = 3 + Math.floor(Math.random() * (m - 6));
      state.freq.secretAffineA = a;
      state.freq.secretAffineB = b;
      cipher = C.affineTransform(plain, a, b, state.alphaMode, false).output;
    } else {
      state.freq.secretHillMat = [[3, 3], [2, 5]];
      cipher = C.hillEncryptPreserveSpacing(plain, state.freq.secretHillMat, state.alphaMode);
    }

    $('freqCipherInput').value = cipher;
    renderFrequency({ snapImmediate: true });

    if (!silent) {
      A.playClick();
      const algoNames = { caesar: 'Sezar', affine: 'Affine', hill: 'Hill (2×2)' };
      setStatus('Kaynak metin ' + algoNames[state.freq.algo] + ' algoritmasıyla yeni rastgele anahtar kullanılarak şifrelendi.', false);
    }
  }

  function setActiveStepHighlight(stepNum, mode) {
    for (let i = 1; i <= 4; i++) {
      const el = $('fStep' + i);
      el.classList.remove('active-step', 'solved-step', 'failed-step');
      if (mode === 'solved') {
        el.classList.add('solved-step');
      } else if (mode === 'failed' && i >= 3) {
        el.classList.add('failed-step');
      } else if (i === stepNum) {
        el.classList.add('active-step');
      }
    }
  }

  function renderFrequency(chartOpts) {
    const alpha = C.getAlphabet(state.alphaMode);
    const m = alpha.chars.length;
    const cipherText = $('freqCipherInput').value;
    const algo = state.freq.algo;

    // Keep manual shift slider visible for Sezar, Affine, and Hill so user can test simple shifting on all three
    $('freqManualShiftGroup').classList.remove('hidden');

    // Update explicit cipher source meta pill
    const pill = $('freqCipherMetaPill');
    pill.classList.toggle('hill-warn', algo === 'hill');
    if (algo === 'caesar') {
      pill.textContent = state.freq.solved
        ? 'Algoritma: Sezar · Bulunan Anahtar: k = ' + state.freq.solvedInfo.k
        : 'Algoritma: Sezar (x + k) · Gizli Anahtar: k = ?';
    } else if (algo === 'affine') {
      pill.textContent = state.freq.solved
        ? 'Algoritma: Affine · Bulunan: a = ' + state.freq.solvedInfo.a + ', b = ' + state.freq.solvedInfo.b
        : 'Algoritma: Affine (ax + b) · Gizli Anahtar: (a, b) = ?';
    } else {
      pill.textContent = 'Algoritma: Hill (2×2 Matris) · Tek Harfli Frekans Bozuldu';
    }

    // Raw ciphertext frequency stats (Adım 1 & Adım 2)
    const rawFreq = C.analyzeFrequencies(cipherText, state.alphaMode);
    const obsTop3 = rawFreq.sortedObserved.slice(0, 3);
    const expTop3 = rawFreq.sortedExpected.slice(0, 3);

    $('fStep1Body').innerHTML = obsTop3.map(function (it) {
      return '<strong>' + it.char + '</strong>: ' + it.count + ' (%' + it.percent.toFixed(1) + ')';
    }).join(' · ');

    $('fStep2Body').innerHTML = expTop3.map(function (it) {
      return '<strong>' + it.char + '</strong>: %' + it.expected.toFixed(1);
    }).join(' · ') + ' <span style="color:#64748b">(' + alpha.shortName + ')</span>';

    // Determine currently displayed text & spectrogram data
    let displayedText = cipherText;
    let currentScore = null;
    let isUnlocked = false;

    if (state.freq.solved && state.freq.solvedInfo) {
      displayedText = state.freq.solvedInfo.plaintext;
      currentScore = C.scorePlaintextCandidate(displayedText, state.alphaMode);
      isUnlocked = true;
    } else {
      const cand = C.caesarTransform(cipherText, state.freq.testShift, state.alphaMode, true);
      displayedText = cand.output;
      currentScore = C.scorePlaintextCandidate(displayedText, state.alphaMode);
      if (algo === 'caesar' && currentScore.similarity >= 93) isUnlocked = true;
    }

    // Adım 3 & Adım 4 content
    const topObs = obsTop3[0];
    const topExp = expTop3[0];

    if (algo === 'caesar') {
      const estK = topObs && topExp ? C.mod(topObs.index - topExp.index, m) : 0;
      if (state.freq.solved && state.freq.solvedInfo) {
        const k = state.freq.solvedInfo.k;
        $('fStep3Body').innerHTML =
          'En sık <strong>' + topObs.char + '(' + topObs.index + ')</strong> ↔ <strong>' + topExp.char + '(' + topExp.index + ')</strong> ⇒ ' +
          'k = (' + topObs.index + ' − ' + topExp.index + ') mod ' + m + ' = <strong>' + k + '</strong> (χ² = ' + state.freq.solvedInfo.chiSq.toFixed(1) + ')';

        // Concrete recovered letter mappings for Top 5 expected letters
        const chips = expTop3.concat(rawFreq.sortedExpected.slice(3, 5)).map(function (e) {
          const cChar = alpha.chars[C.mod(e.index + k, m)];
          return '<span class="map-chip">' + cChar + ' → ' + e.char + '</span>';
        }).join('');
        $('fStep4Body').innerHTML = chips;
      } else {
        $('fStep3Body').innerHTML =
          'İlk tahmin: ' + (topObs ? topObs.char + '(' + topObs.index + ')' : '?') + ' ↔ ' +
          (topExp ? topExp.char + '(' + topExp.index + ')' : '?') + ' ⇒ k ≈ <strong>' + estK + '</strong>. ' +
          'Denenen k = ' + state.freq.testShift + ' (χ² = ' + currentScore.chiSq.toFixed(1) + ')';
        $('fStep4Body').innerHTML = state.freq.testShift > 0
          ? expTop3.map(function (e) {
              const cChar = alpha.chars[C.mod(e.index + state.freq.testShift, m)];
              return '<span class="map-chip">' + cChar + ' → ' + e.char + '</span>';
            }).join('')
          : '<span style="color:#64748b">"Frekans Analizi ile Çöz" butonuna basın veya kaydırmayı deneyin.</span>';
      }
    } else if (algo === 'affine') {
      const obs2 = obsTop3[1];
      const exp2 = expTop3[1];
      if (state.freq.solved && state.freq.solvedInfo) {
        const info = state.freq.solvedInfo;
        $('fStep3Body').innerHTML =
          'Doğrusal sistem ve χ² taraması ⇒ <strong>a = ' + info.a + ', b = ' + info.b + '</strong> · Ters: <strong>a⁻¹ = ' + info.aInv + '</strong> (χ² = ' + info.chiSq.toFixed(1) + ')';

        const chips = expTop3.concat(rawFreq.sortedExpected.slice(3, 5)).map(function (e) {
          const cChar = alpha.chars[C.mod(info.a * e.index + info.b, m)];
          return '<span class="map-chip">' + cChar + ' → ' + e.char + '</span>';
        }).join('');
        $('fStep4Body').innerHTML = chips;
      } else {
        $('fStep3Body').innerHTML = state.freq.testShift > 0
          ? 'Basit kaydırma <strong>k = ' + state.freq.testShift + '</strong> (χ² = ' + currentScore.chiSq.toFixed(1) + ') — <span style="color:#fda4af">Yalnızca kaydırma Affine şifresini çözemez</span>; (a, b) doğrusal sistemi gerekir.'
          : '2 bilinmeyenli sistem: a·' + expTop3[0].index + ' + b ≡ ' + (topObs ? topObs.index : '?') +
            ' ve a·' + exp2.index + ' + b ≡ ' + (obs2 ? obs2.index : '?') + ' (mod ' + m + ')';
        $('fStep4Body').innerHTML = '<span style="color:#64748b">Manuel kaydırma ile hizalanmadığını test edin, ardından "Frekans Analizi ile Çöz" ile (a, b) anahtarını bulun.</span>';
      }
    } else {
      // Hill (2x2)
      const peakDiff = topObs ? topObs.percent.toFixed(1) : '0';
      if (state.freq.failedHill) {
        $('fStep3Body').innerHTML =
          '<span style="color:#fda4af">BAŞARISIZ:</span> Hill 2×2 harfleri ikili bloklarla karıştırdı (en yüksek harf: %' + peakDiff + '). Tüm tek harfli kaydırmalarda dil uyumu düşük kaldı.';
        $('fStep4Body').innerHTML =
          '<span style="color:#fda4af">Bire bir harf eşleştirmesi yok!</span> Aynı açık harf farklı bloklarda farklı şifreli harflere dağıldığı için tek harfli frekans analizi geçersizdir.';
      } else {
        $('fStep3Body').innerHTML =
          'Hill 2×2 matrisi frekans zirvelerini bastırır (en sık harf yalnızca %' + peakDiff + '). Çözmeyi deneyip sonucu gözlemleyin.';
        $('fStep4Body').innerHTML =
          '<span style="color:#64748b">Tek harfli eşleştirme bekleniyor...</span>';
      }
    }

    // Update gauges & terminal
    $('freqTestShiftVal').textContent = 'k = ' + state.freq.testShift;
    $('freqMatchPct').textContent = '%' + currentScore.similarity;
    $('freqMatchFill').style.width = currentScore.similarity + '%';
    $('freqOutputText').textContent = displayedText || 'Metin bekleniyor...';

    const termTitle = $('freqTermStatus');
    const shiftPill = $('freqShiftPill');
    const termBody = $('freqOutputText');

    if (state.freq.failedHill) {
      termTitle.textContent = 'ANALİZ SONUCU: TEK HARFLİ FREKANS ANALİZİ HILL ŞİFRESİNİ ÇÖZEMEDİ';
      termTitle.classList.remove('unlocked');
      termBody.classList.remove('cracked');
      shiftPill.textContent = 'Hill 2×2 · En iyi tek-harf uyumu: %' + currentScore.similarity;
    } else if (isUnlocked) {
      termTitle.textContent = 'ÇÖZÜLMÜŞ METİN · YÜKSEK DİL UYUMU';
      termTitle.classList.add('unlocked');
      termBody.classList.add('cracked');
      if (algo === 'affine' && state.freq.solvedInfo) {
        shiftPill.textContent = 'Affine Çözüldü · a = ' + state.freq.solvedInfo.a + ', b = ' + state.freq.solvedInfo.b + ', a⁻¹ = ' + state.freq.solvedInfo.aInv;
      } else {
        const kVal = state.freq.solvedInfo ? state.freq.solvedInfo.k : state.freq.testShift;
        shiftPill.textContent = 'Sezar Çözüldü · k = ' + kVal;
      }
    } else {
      termTitle.textContent = 'ŞİFRELİ / ADAY METİN';
      termTitle.classList.remove('unlocked');
      termBody.classList.remove('cracked');
      if (algo === 'affine') {
        shiftPill.textContent = state.freq.testShift > 0
          ? 'Algoritma: Affine · Manuel kaydırma k = ' + state.freq.testShift + ' (yetersiz)'
          : 'Algoritma: Affine · Manuel k = 0';
      } else if (algo === 'hill') {
        shiftPill.textContent = 'Algoritma: Hill 2×2 · Denenen k = ' + state.freq.testShift;
      } else {
        shiftPill.textContent = 'Algoritma: Sezar · Denenen k = ' + state.freq.testShift;
      }
    }

    if (algo === 'affine' && state.freq.solved && state.freq.solvedInfo) {
      const permMap = [];
      const info = state.freq.solvedInfo;
      for (let c = 0; c < m; c++) {
        permMap.push(C.mod(info.aInv * (c - info.b), m));
      }
      freqChart.update({
        rawItems: rawFreq.items,
        modeType: 'perm',
        permMap: permMap,
        snapImmediate: !!(chartOpts && chartOpts.snapImmediate),
        isLocked: isUnlocked
      });
    } else {
      freqChart.update({
        rawItems: rawFreq.items,
        modeType: 'shift',
        shift: state.freq.testShift,
        continuousForward: !!(chartOpts && chartOpts.continuousForward),
        snapImmediate: !!(chartOpts && chartOpts.snapImmediate),
        isLocked: isUnlocked
      });
    }
  }

  async function playFrequencyAutoCrack() {
    cancelAnimations();
    const token = state.animToken;
    state.isPlaying = true;
    state.freq.solved = false;
    state.freq.failedHill = false;
    state.freq.solvedInfo = null;

    const cipherText = $('freqCipherInput').value;
    const algo = state.freq.algo;
    const m = C.getAlphabet(state.alphaMode).chars.length;

    // Step 1 & 2 brief visual spotlight
    setActiveStepHighlight(1);
    setStatus('Adım 1/4: Şifreli metindeki harf frekansları sayılıyor...', true);
    A.playClick();
    await sleep(480);
    if (token !== state.animToken) return;

    setActiveStepHighlight(2);
    setStatus('Adım 2/4: Gözlenen dağılım dil referans profiliyle karşılaştırılıyor...', true);
    A.playClick();
    await sleep(480);
    if (token !== state.animToken) return;

    setActiveStepHighlight(3);

    if (algo === 'caesar') {
      const crack = C.crackCaesarByFrequency(cipherText, state.alphaMode);
      state.freq.testShift = 0;
      $('freqTestShift').value = 0;
      renderFrequency({ snapImmediate: true });
      await sleep(220);

      for (let k = 1; k < m; k++) {
        if (token !== state.animToken) return;
        state.freq.testShift = k;
        $('freqTestShift').value = k;
        renderFrequency({ continuousForward: true });
        const cand = crack.all[k];
        A.playScanTick(cand.similarity);
        setStatus('Adım 3/4: Grafik kaydırılıyor · k = ' + k + ' · Dil Uyumu: %' + cand.similarity + ' · χ² = ' + cand.chiSq.toFixed(1), true);
        await sleep(175);
      }
      if (token !== state.animToken) return;
      const best = crack.best;
      state.freq.testShift = best.shift;
      $('freqTestShift').value = best.shift;
      state.freq.solved = true;
      state.freq.solvedInfo = {
        algo: 'caesar',
        k: best.shift,
        similarity: best.similarity,
        chiSq: best.chiSq,
        plaintext: best.plaintext
      };
      setActiveStepHighlight(4, 'solved');
      renderFrequency();
      A.playUnlockChord();
      setStatus('Çözüm tamamlandı (Sezar): k = ' + best.shift + ' · Dil Uyumu %' + best.similarity + ' · χ² = ' + best.chiSq.toFixed(1), false);
    } else if (algo === 'affine') {
      const rawFreq = C.analyzeFrequencies(cipherText, state.alphaMode);
      const crack = C.crackAffineByFrequency(cipherText, state.alphaMode);
      for (let i = 0; i < crack.trail.length; i++) {
        if (token !== state.animToken) return;
        const t = crack.trail[i];
        const dec = C.affineTransform(cipherText, t.a, t.b, state.alphaMode, true);
        const sc = C.scorePlaintextCandidate(dec.output, state.alphaMode);
        $('freqOutputText').textContent = dec.output;
        $('freqMatchPct').textContent = '%' + sc.similarity;
        $('freqMatchFill').style.width = sc.similarity + '%';
        $('freqShiftPill').textContent = 'Denenen: a = ' + t.a + ', b = ' + t.b + ' (a⁻¹ = ' + t.aInv + ')';
        const permMap = [];
        for (let c = 0; c < m; c++) permMap.push(C.mod(t.aInv * (c - t.b), m));
        freqChart.update({ rawItems: rawFreq.items, modeType: 'perm', permMap: permMap, isLocked: false });
        A.playScanTick(sc.similarity);
        setStatus('Adım 3/4: Affine taraması · a = ' + t.a + ', b = ' + t.b + ' · Dil Uyumu: %' + sc.similarity, true);
        await sleep(220);
      }
      if (token !== state.animToken) return;
      const best = crack.best;
      state.freq.solved = true;
      state.freq.solvedInfo = {
        algo: 'affine',
        a: best.a,
        b: best.b,
        aInv: best.aInv,
        similarity: best.similarity,
        chiSq: best.chiSq,
        plaintext: best.plaintext
      };
      setActiveStepHighlight(4, 'solved');
      renderFrequency();
      A.playUnlockChord();
      setStatus('Çözüm tamamlandı (Affine): a = ' + best.a + ', b = ' + best.b + ', a⁻¹ = ' + best.aInv + ' · Dil Uyumu %' + best.similarity, false);
    } else {
      const crack = C.crackCaesarByFrequency(cipherText, state.alphaMode);
      state.freq.testShift = 0;
      $('freqTestShift').value = 0;
      renderFrequency({ snapImmediate: true });
      await sleep(200);

      for (let k = 1; k < m; k++) {
        if (token !== state.animToken) return;
        state.freq.testShift = k;
        $('freqTestShift').value = k;
        renderFrequency({ continuousForward: true });
        A.playScanTick(crack.all[k].similarity * 0.5);
        setStatus('Hill 2×2 test ediliyor · k = ' + k + ' · Dil Uyumu: %' + crack.all[k].similarity + ' (düzleşmiş dağılım)', true);
        await sleep(145);
      }
      if (token !== state.animToken) return;
      state.freq.testShift = crack.best.shift;
      $('freqTestShift').value = crack.best.shift;
      state.freq.failedHill = true;
      setActiveStepHighlight(3, 'failed');
      renderFrequency();
      A.playError();
      setStatus('Hill (2×2) tek harfli frekans analizine direndi: harf çiftleri karıştığı için anlamlı eşleşme bulunamadı.', false);
    }

    state.isPlaying = false;
  }

  // ==================== 04 · HILL CIPHER (2x2 & 3x3) ====================
  function setHillSize(n) {
    cancelAnimations();
    state.hill.size = n;
    state.hill.activeBlock = 0;
    state.hill.decrypt = false;
    $('hillModeEnc').classList.add('active');
    $('hillModeDec').classList.remove('active');
    $('hillSize2Btn').classList.toggle('active', n === 2);
    $('hillSize3Btn').classList.toggle('active', n === 3);
    $('hillCrackPanel').classList.add('hidden');

    const defaultPreset = n === 3 ? C.HILL_PRESETS_3X3[0] : C.HILL_PRESETS_2X2[0];
    state.hill.matrix = defaultPreset.matrix.map(function (row) { return row.slice(); });

    $('hillInputLabel').textContent = n === 3 ? 'Giriş Metni (3’lü bloklar)' : 'Giriş Metni (2’li bloklar)';
    $('hillMatrixTitle').textContent = n + '×' + n + ' Anahtar Matrisi (K)';
    $('hStep1Title').textContent = n === 3 ? 'Üçlü Harf Bloğunu Sayıya Çevir' : 'İkili Harf Bloğunu Sayıya Çevir';
    $('hStepRow2').classList.toggle('hidden', n !== 3);
    $('hStepFinalNum').textContent = n === 3 ? '5' : '4';

    buildHillMatrixInputs();
    renderSampleChips();
    renderHill('all');
    A.playClick();
    setStatus('Hill şifreleme ' + n + '×' + n + ' matris moduna geçirildi.', false);
  }

  function buildHillMatrixInputs() {
    const box = $('hillMatrixInputBox');
    const n = state.hill.size;
    const m = C.getAlphabet(state.alphaMode).chars.length;
    box.classList.toggle('mat-3x3', n === 3);
    box.innerHTML = '';

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.max = String(m - 1);
        inp.value = String(state.hill.matrix[r][c]);
        inp.dataset.r = String(r);
        inp.dataset.c = String(c);
        inp.addEventListener('input', function () {
          cancelAnimations();
          const rr = Number(this.dataset.r);
          const cc = Number(this.dataset.c);
          state.hill.matrix[rr][cc] = Number(this.value) || 0;
          $('hillCrackPanel').classList.add('hidden');
          renderHill('all');
        });
        box.appendChild(inp);
      }
    }
  }

  function highlightDiffusionProof(blocks) {
    const mapByLetter = {};
    blocks.forEach(function (b) {
      for (let j = 0; j < b.inChars.length; j++) {
        const ch = b.inChars[j];
        const out = b.outChars[j];
        if (!mapByLetter[ch]) mapByLetter[ch] = [];
        mapByLetter[ch].push(out);
      }
    });

    let proof = null;
    Object.keys(mapByLetter).forEach(function (ch) {
      const outs = mapByLetter[ch];
      const unique = outs.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; });
      if (outs.length >= 2 && unique.length >= 2 && !proof) {
        proof = { letter: ch, count: outs.length, outputs: unique };
      }
    });

    const banner = $('hillDiffusionText');
    if (proof && !state.hill.decrypt) {
      banner.innerHTML =
        '<strong>Yayılım (Diffusion):</strong> Girişte <strong>"' + proof.letter + '"</strong> harfi ' +
        proof.count + ' kez geçti ve çıkışta <strong>' + proof.outputs.join(', ') +
        '</strong> harflerine dönüştü (bire bir harf eşleşmesi bozuldu).';
    } else if (state.hill.decrypt) {
      banner.textContent = 'Ters matris K⁻¹ (mod m) ile çarpılarak orijinal bloklar geri hesaplanıyor.';
    } else {
      banner.textContent = 'Tekrar eden harfler içeren bir metin girin (örn. KARAANNE) ve aynı harfin farklı çıkışlar ürettiğini inceleyin.';
    }
  }

  function renderHill(choreoPhase) {
    const info = C.analyzeHillMatrix(state.hill.matrix, state.alphaMode);
    const n = info.size;
    const detBadge = $('hillDetBadge');
    const invGrid = $('hillInvGrid');
    invGrid.classList.toggle('mat-3x3', n === 3);

    if (info.invertible) {
      detBadge.textContent = 'det = ' + info.det + ' · Tersinir ✓';
      detBadge.classList.remove('invalid');
      let invHTML = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          invHTML += '<span>' + info.inverse[r][c] + '</span>';
        }
      }
      invGrid.innerHTML = invHTML;
    } else {
      detBadge.textContent = 'det = ' + info.det + ' · TERSİ YOK ✕';
      detBadge.classList.add('invalid');
      invGrid.innerHTML = new Array(n * n + 1).join('<span>✕</span>');
    }

    const res = C.hillTransform($('hillInput').value, state.hill.matrix, state.alphaMode, state.hill.decrypt);
    const blocksWrap = $('hillBlocksTrack');
    blocksWrap.innerHTML = '';

    if (state.hill.decrypt && !res.valid) {
      $('hillActiveBlockTag').textContent = 'HATA';
      $('hCalcRow0').innerHTML = '<span style="color:#fda4af">' + res.error + '</span>';
      $('hCalcRow1').innerHTML = '<span style="color:#94a3b8">Çözme için ebob(det(K), ' + info.m + ') = 1 olan bir matris gerekir.</span>';
      $('hCalcRow2').innerHTML = '';
      $('hBlockResultVisual').innerHTML = '<span class="br-pair in">—</span><span class="br-arrow">━━▶</span><span class="br-pair out">—</span>';
      return;
    }

    const activeMat = res.activeMatrix;
    const phase = choreoPhase || 'all';

    // Mini active matrix in Step 1
    const miniMatEl = $('hillMiniMatrix');
    miniMatEl.classList.toggle('mat-3x3', n === 3);
    let miniHTML = '';
    for (let r = 0; r < n; r++) {
      const litCls = (r === 0 && phase === 's2') ? ' lit-r0'
        : ((r === 1 && phase === 's3') ? ' lit-r1'
          : ((r === 2 && phase === 's4') ? ' lit-r2' : ''));
      for (let c = 0; c < n; c++) {
        miniHTML += '<span class="mmc' + litCls + '">' + activeMat[r][c] + '</span>';
      }
    }
    miniMatEl.innerHTML = miniHTML;
    $('hActiveMatLbl').textContent = state.hill.decrypt ? 'Ters K⁻¹:' : 'Anahtar K:';
    $('hillMatrixRoleTag').textContent = state.hill.decrypt
      ? 'P = (K⁻¹ · C) mod ' + info.m + ' (' + n + '×' + n + ')'
      : 'C = (K · P) mod ' + info.m + ' (' + n + '×' + n + ')';

    if (!res.blocks.length) return;
    if (state.hill.activeBlock >= res.blocks.length) state.hill.activeBlock = 0;

    res.blocks.forEach(function (blk, idx) {
      const card = document.createElement('div');
      card.className = 'hill-block-card' + (idx === state.hill.activeBlock ? ' active' : '');
      card.innerHTML =
        '<span class="hb-pair">' + blk.inChars.join('') + '</span>' +
        '<span class="hb-arrow">→</span>' +
        '<span class="hb-pair out">' + blk.outChars.join('') + '</span>';
      card.addEventListener('click', function () {
        cancelAnimations();
        state.hill.activeBlock = idx;
        renderHill('all');
        A.playClick();
      });
      blocksWrap.appendChild(card);
    });

    highlightDiffusionProof(res.blocks);

    const b = res.blocks[state.hill.activeBlock];
    $('hillActiveBlockTag').textContent =
      'BLOK #' + (b.blockIndex + 1) +
      (res.padded && b.blockIndex === res.blocks.length - 1 ? ' (+' + res.padCount + ' DOLGU ' + res.padChar + ')' : '');

    // Step 1: 2 or 3 Colored Letter Pills
    const pillsEl = $('hInPills');
    let pillsHTML = '';
    for (let j = 0; j < n; j++) {
      pillsHTML +=
        '<div class="letter-num-pill pill-p' + j + '">' +
          '<span class="ln-char">' + b.inChars[j] + '</span>' +
          '<span class="ln-eq">=</span>' +
          '<span class="ln-idx">' + b.inVec[j] + '</span>' +
        '</div>';
    }
    pillsEl.innerHTML = pillsHTML;

    function buildCalcHTML(row, mVal) {
      let html = '';
      const prods = [];
      row.terms.forEach(function (t, idx) {
        if (idx > 0) html += '<span class="cop">+</span>';
        html +=
          '<span class="cbox cbox-k">' + t.k + '</span>' +
          '<span class="cop">×</span>' +
          '<span class="cbox cbox-p' + idx + '">' + t.p + '</span>';
        prods.push(String(t.prod));
      });
      html +=
        '<span class="cop">=</span>' +
        '<span class="cbox cbox-sum">' + prods.join(' + ') + ' = ' + row.sum + '</span>' +
        '<span class="cop">→</span>' +
        '<span class="cbox cbox-mod">mod ' + mVal + ' = ' + row.modVal + '</span>' +
        '<span class="cop">→</span>' +
        '<span class="cbox cbox-out">' + row.outChar + '</span>';
      return html;
    }

    $('hCalcRow0').innerHTML = buildCalcHTML(b.rows[0], info.m);
    $('hCalcRow1').innerHTML = buildCalcHTML(b.rows[1], info.m);
    if (n === 3) {
      $('hCalcRow2').innerHTML = buildCalcHTML(b.rows[2], info.m);
    } else {
      $('hCalcRow2').innerHTML = '';
    }

    // Final Block Result progressive display
    let revealedCount = n;
    if (phase === 's1') revealedCount = 0;
    else if (phase === 's2') revealedCount = 1;
    else if (phase === 's3') revealedCount = 2;
    else if (phase === 's4' && n === 3) revealedCount = 3;

    let outDisp = '';
    for (let j = 0; j < n; j++) {
      outDisp += j < revealedCount ? b.outChars[j] : '·';
    }
    $('hBlockResultVisual').innerHTML =
      '<span class="br-pair in">' + b.inChars.join('') + '</span>' +
      '<span class="br-arrow">━━▶</span>' +
      '<span class="br-pair out">' + outDisp + '</span>';

    // Highlight active step row
    const s1 = $('hStep1'), s2 = $('hStep2'), s3 = $('hStep3'), sR2 = $('hStepRow2'), sFin = $('hStepFinal');
    [s1, s2, s3, sR2, sFin].forEach(function (el) {
      el.classList.remove('lit-step', 'lit-step-cyan', 'lit-step-purple', 'lit-step-green', 'dimmed');
    });
    if (phase === 's1') {
      s1.classList.add('lit-step');
      s2.classList.add('dimmed');
      s3.classList.add('dimmed');
      sR2.classList.add('dimmed');
      sFin.classList.add('dimmed');
    } else if (phase === 's2') {
      s2.classList.add('lit-step');
      s3.classList.add('dimmed');
      sR2.classList.add('dimmed');
      sFin.classList.add('dimmed');
    } else if (phase === 's3') {
      s3.classList.add('lit-step-cyan');
      sR2.classList.add('dimmed');
      sFin.classList.add('dimmed');
    } else if (phase === 's4') {
      sR2.classList.add('lit-step-purple');
      sFin.classList.add('dimmed');
    } else if (phase === 'sFinal') {
      sFin.classList.add('lit-step-green');
    }
  }

  async function playHillAnimation() {
    cancelAnimations();
    const token = state.animToken;
    state.isPlaying = true;

    const res = C.hillTransform($('hillInput').value, state.hill.matrix, state.alphaMode, state.hill.decrypt);
    if (state.hill.decrypt && !res.valid) {
      A.playError();
      setStatus(res.error, false);
      state.isPlaying = false;
      return;
    }

    const n = res.size;
    for (let i = 0; i < res.blocks.length; i++) {
      if (token !== state.animToken) return;
      const blk = res.blocks[i];
      state.hill.activeBlock = i;

      renderHill('s1');
      A.playClick();
      setStatus('Blok #' + (i + 1) + ' · Adım 1: ' + blk.inChars.map(function (c, idx) { return c + '=' + blk.inVec[idx]; }).join(', '), true);
      await sleep(720);
      if (token !== state.animToken) return;

      renderHill('s2');
      A.playBeam(i * 3);
      setStatus('Blok #' + (i + 1) + ' · 1. Satır: ' + blk.rows[0].sum + ' mod ' + res.info.m + ' = ' + blk.rows[0].modVal + ' → ' + blk.outChars[0], true);
      await sleep(980);
      if (token !== state.animToken) return;

      renderHill('s3');
      A.playBeam(i * 3 + 1);
      setStatus('Blok #' + (i + 1) + ' · 2. Satır: ' + blk.rows[1].sum + ' mod ' + res.info.m + ' = ' + blk.rows[1].modVal + ' → ' + blk.outChars[1], true);
      await sleep(980);
      if (token !== state.animToken) return;

      if (n === 3) {
        renderHill('s4');
        A.playBeam(i * 3 + 2);
        setStatus('Blok #' + (i + 1) + ' · 3. Satır: ' + blk.rows[2].sum + ' mod ' + res.info.m + ' = ' + blk.rows[2].modVal + ' → ' + blk.outChars[2], true);
        await sleep(980);
        if (token !== state.animToken) return;
      }

      renderHill('sFinal');
      A.playChime(660, 0.16);
      setStatus('Blok #' + (i + 1) + ' Tamamlandı: ' + blk.inChars.join('') + ' → ' + blk.outChars.join(''), true);
      await sleep(700);
    }

    if (token !== state.animToken) return;
    renderHill('all');
    state.isPlaying = false;
    A.playUnlockChord();
    setStatus('Hill (' + n + '×' + n + ') tamamlandı · Çıktı: ' + res.output, false);
  }

  function renderMiniMatrixCard(label, mat, extraClass) {
    const n = mat.length;
    let cells = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        cells += '<span>' + mat[r][c] + '</span>';
      }
    }
    return (
      '<div class="crack-mat-card ' + (extraClass || '') + '">' +
        '<span class="cmc-label">' + label + '</span>' +
        '<div class="cmc-grid' + (n === 3 ? ' mat-3x3' : '') + '">' + cells + '</div>' +
      '</div>'
    );
  }

  async function playHillBruteCrack() {
    cancelAnimations();
    const token = state.animToken;
    state.isPlaying = true;

    const info = C.analyzeHillMatrix(state.hill.matrix, state.alphaMode);
    const n = info.size;
    const m = info.m;
    const totalKeysLabel = n === 3
      ? (m === 29 ? '14.234.480.822.400 (~14,2 Trilyon)' : '1.634.038.189.056 (~1,6 Trilyon)')
      : (m === 29 ? '682.080' : '157.248');
    const totalKeysNum = n === 3
      ? (m === 29 ? 14234480822400 : 1634038189056)
      : (m === 29 ? 682080 : 157248);

    const encRes = C.hillTransform($('hillInput').value, state.hill.matrix, state.alphaMode, false);
    const cipherTarget = state.hill.decrypt ? C.onlyLetters($('hillInput').value, state.alphaMode) : encRes.output;

    const panel = $('hillCrackPanel');
    const title = $('hillCrackTitle');
    const badge = $('hillCrackBadge');
    const body = $('hillCrackBody');

    panel.classList.remove('hidden', 'crack-fail', 'crack-ok');
    title.textContent = 'KIRMA DENEMESİ · KABA KUVVET (' + n + '×' + n + ' MATRİS TARAMASI)';
    badge.className = 'crack-badge';
    badge.textContent = 'TARANIYOR...';
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const totalSteps = 28;
    for (let step = 1; step <= totalSteps; step++) {
      if (token !== state.animToken) return;
      // Pick a random invertible n x n candidate matrix
      let cand = n === 3 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[1, 0], [0, 1]];
      for (let tries = 0; tries < 25; tries++) {
        const rm = [];
        for (let r = 0; r < n; r++) {
          const row = [];
          for (let c = 0; c < n; c++) row.push(Math.floor(Math.random() * m));
          rm.push(row);
        }
        if (C.analyzeHillMatrix(rm, state.alphaMode).invertible) {
          cand = rm;
          break;
        }
      }
      const triedCount = step * (n === 3 ? 420 : 85);
      const pct = (triedCount / totalKeysNum) * 100;
      const pctStr = n === 3 ? pct.toFixed(9) : pct.toFixed(2);
      const decAttempt = C.hillTransform(cipherTarget, cand, state.alphaMode, true).output;

      body.innerHTML =
        '<div class="crack-kpa-grid">' +
          renderMiniMatrixCard('Denenen K (' + n + '×' + n + ')', cand, '') +
          '<div>' +
            '<div>Hedef Şifre: <strong style="color:#fcd34d">' + cipherTarget + '</strong></div>' +
            '<div>Çözüm Denemesi: <strong style="color:#fda4af">' + decAttempt + '</strong></div>' +
            '<div>Taranan: <strong>' + triedCount.toLocaleString('tr-TR') + ' / ' + totalKeysLabel + '</strong> (%' + pctStr + ')</div>' +
          '</div>' +
        '</div>' +
        '<div class="crack-progress-wrap"><div class="crack-progress-fill" style="width:' + Math.max(1.5, Math.min(100, pct * 12)) + '%"></div></div>';

      A.playScanTick(25 + (step % 5) * 6);
      setStatus('Hill ' + n + '×' + n + ' Kaba Kuvvet: ' + triedCount.toLocaleString('tr-TR') + ' matris denendi...', true);
      await sleep(90);
    }

    if (token !== state.animToken) return;
    panel.classList.add('crack-fail');
    badge.className = 'crack-badge fail';
    badge.textContent = 'BAŞARISIZ · ANAHTAR UZAYI ÇOK GENİŞ';
    body.innerHTML +=
      '<div class="crack-note"><strong>Sonuç:</strong> ' + m + ' harfli alfabede ' + n + '×' + n + ' Hill için <strong>' +
      totalKeysLabel + '</strong> geçerli anahtar matrisi vardır. Kaba kuvvetle ve tek harfli frekans analiziyle bu şifre pratikte kırılamaz.</div>';

    A.playError();
    state.isPlaying = false;
    setStatus('Kaba kuvvet sonlandırıldı: ' + n + '×' + n + ' anahtar uzayı (' + totalKeysLabel + ') çok geniş.', false);
  }

  // ==================== RENDER LOOP ====================
  function startRenderLoop() {
    function frame() {
      if (state.scene === 1 && caesarWheel) caesarWheel.draw();
      else if (state.scene === 2 && affineGraph) affineGraph.draw();
      else if (state.scene === 3 && freqChart) freqChart.draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    $('brandHomeBtn').addEventListener('click', function () { goToScene(0); });
    $('btnStartShow').addEventListener('click', function () { goToScene(1); });

    $('btnAlphaTR').addEventListener('click', function () { setAlphaMode('TR29'); });
    $('btnAlphaEN').addEventListener('click', function () { setAlphaMode('EN26'); });

    $('btnAudio').addEventListener('click', function () {
      const next = !A.isEnabled();
      A.setEnabled(next);
      $('btnAudio').setAttribute('aria-pressed', String(next));
      $('audioIcon').textContent = next ? '●' : '○';
      $('audioLabel').textContent = next ? 'Ses: Açık' : 'Ses: Kapalı';
    });

    $('btnFullscreen').addEventListener('click', toggleFullscreen);

    function openSummary() {
      $('summaryModal').classList.remove('hidden');
      A.playClick();
    }
    function closeSummary() {
      $('summaryModal').classList.add('hidden');
    }
    $('btnSummary').addEventListener('click', openSummary);
    $('btnIntroSummary').addEventListener('click', openSummary);
    $('btnCloseSummary').addEventListener('click', closeSummary);
    $('summaryModal').addEventListener('click', function (e) {
      if (e.target === $('summaryModal')) closeSummary();
    });

    document.querySelectorAll('[data-goto]').forEach(function (el) {
      el.addEventListener('click', function () {
        goToScene(Number(el.dataset.goto));
      });
    });
    $('btnPrevScene').addEventListener('click', function () {
      goToScene(state.scene > 0 ? state.scene - 1 : 4);
    });
    $('btnNextScene').addEventListener('click', function () {
      goToScene(state.scene < 4 ? state.scene + 1 : 0);
    });

    // ---- 01 · Caesar ----
    $('caesarModeEnc').addEventListener('click', function () {
      cancelAnimations();
      state.caesar.decrypt = false;
      $('caesarModeEnc').classList.add('active');
      $('caesarModeDec').classList.remove('active');
      renderCaesar();
    });
    $('caesarModeDec').addEventListener('click', function () {
      cancelAnimations();
      state.caesar.decrypt = true;
      $('caesarModeDec').classList.add('active');
      $('caesarModeEnc').classList.remove('active');
      renderCaesar();
    });
    $('caesarInput').addEventListener('input', function () {
      cancelAnimations();
      state.caesar.activeStep = -1;
      renderCaesar();
    });
    $('caesarShift').addEventListener('input', function (e) {
      cancelAnimations();
      state.caesar.shift = Number(e.target.value);
      A.playClick();
      renderCaesar();
    });
    $('caesarDecK').addEventListener('click', function () {
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.caesar.shift = C.mod(state.caesar.shift - 1, m);
      $('caesarShift').value = state.caesar.shift;
      A.playClick();
      renderCaesar();
    });
    $('caesarIncK').addEventListener('click', function () {
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.caesar.shift = C.mod(state.caesar.shift + 1, m);
      $('caesarShift').value = state.caesar.shift;
      A.playClick();
      renderCaesar();
    });
    $('caesarPlayBtn').addEventListener('click', playCaesarAnimation);
    $('caesarSwapBtn').addEventListener('click', function () {
      cancelAnimations();
      const res = C.caesarTransform($('caesarInput').value, state.caesar.shift, state.alphaMode, state.caesar.decrypt);
      if (!res.output) return;
      $('caesarInput').value = res.output;
      state.caesar.decrypt = !state.caesar.decrypt;
      state.caesar.activeStep = -1;
      $('caesarModeEnc').classList.toggle('active', !state.caesar.decrypt);
      $('caesarModeDec').classList.toggle('active', state.caesar.decrypt);
      A.playClick();
      renderCaesar();
      setStatus(state.caesar.decrypt ? 'Çıktı girişe aktarıldı · Çöz (−k) modu aktif.' : 'Çıktı girişe aktarıldı · Şifrele (+k) modu aktif.', false);
    });
    $('caesarBruteBtn').addEventListener('click', playCaesarBruteForce);

    // ---- 02 · Affine ----
    $('affineModeEnc').addEventListener('click', function () {
      cancelAnimations();
      state.affine.decrypt = false;
      $('affineModeEnc').classList.add('active');
      $('affineModeDec').classList.remove('active');
      renderAffine();
    });
    $('affineModeDec').addEventListener('click', function () {
      cancelAnimations();
      state.affine.decrypt = true;
      $('affineModeDec').classList.add('active');
      $('affineModeEnc').classList.remove('active');
      renderAffine();
    });
    $('affineInput').addEventListener('input', function () {
      cancelAnimations();
      state.affine.activeStep = -1;
      renderAffine();
    });
    $('affineA').addEventListener('input', function (e) {
      cancelAnimations();
      state.affine.a = Number(e.target.value);
      A.playClick();
      renderAffine();
    });
    $('affineB').addEventListener('input', function (e) {
      cancelAnimations();
      state.affine.b = Number(e.target.value);
      A.playClick();
      renderAffine();
    });
    $('affineDecA').addEventListener('click', function () {
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.affine.a = state.affine.a <= 1 ? m - 1 : state.affine.a - 1;
      $('affineA').value = state.affine.a;
      A.playClick();
      renderAffine();
    });
    $('affineIncA').addEventListener('click', function () {
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.affine.a = state.affine.a >= m - 1 ? 1 : state.affine.a + 1;
      $('affineA').value = state.affine.a;
      A.playClick();
      renderAffine();
    });
    $('affineDecB').addEventListener('click', function () {
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.affine.b = C.mod(state.affine.b - 1, m);
      $('affineB').value = state.affine.b;
      A.playClick();
      renderAffine();
    });
    $('affineIncB').addEventListener('click', function () {
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.affine.b = C.mod(state.affine.b + 1, m);
      $('affineB').value = state.affine.b;
      A.playClick();
      renderAffine();
    });
    $('affinePlayBtn').addEventListener('click', playAffineAnimation);
    $('affineSwapBtn').addEventListener('click', function () {
      cancelAnimations();
      const res = C.affineTransform($('affineInput').value, state.affine.a, state.affine.b, state.alphaMode, state.affine.decrypt);
      if (!res.valid) {
        A.playError();
        setStatus('ebob(a, m) ≠ 1 olduğu için ters dönüşüm uygulanamaz.', false);
        return;
      }
      if (!res.output) return;
      $('affineInput').value = res.output;
      state.affine.decrypt = !state.affine.decrypt;
      state.affine.activeStep = -1;
      $('affineModeEnc').classList.toggle('active', !state.affine.decrypt);
      $('affineModeDec').classList.toggle('active', state.affine.decrypt);
      A.playClick();
      renderAffine();
      setStatus(state.affine.decrypt ? 'Çıktı girişe aktarıldı · Çöz modu (a⁻¹ = ' + res.aInv + ').' : 'Çıktı girişe aktarıldı · Şifrele modu.', false);
    });
    $('affineCollideDemoBtn').addEventListener('click', triggerAffineCollisionDemo);

    // ---- 03 · Frequency Analysis ----
    document.querySelectorAll('#freqTextTabs .seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cancelAnimations();
        loadFreqPreset(btn.dataset.text, false);
      });
    });
    document.querySelectorAll('#freqAlgoTabs .seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cancelAnimations();
        setFreqAlgo(btn.dataset.algo, false);
      });
    });
    $('freqSourceInput').addEventListener('input', function () {
      cancelAnimations();
      encryptFreqSource(true);
    });
    $('freqReencryptBtn').addEventListener('click', function () {
      cancelAnimations();
      encryptFreqSource(false);
    });
    $('freqTestShift').addEventListener('input', function (e) {
      cancelAnimations();
      state.freq.solved = false;
      state.freq.failedHill = false;
      state.freq.testShift = Number(e.target.value);
      A.playClick();
      renderFrequency();
    });
    $('freqDecK').addEventListener('click', function () {
      cancelAnimations();
      state.freq.solved = false;
      state.freq.failedHill = false;
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.freq.testShift = C.mod(state.freq.testShift - 1, m);
      $('freqTestShift').value = state.freq.testShift;
      A.playClick();
      renderFrequency();
    });
    $('freqIncK').addEventListener('click', function () {
      cancelAnimations();
      state.freq.solved = false;
      state.freq.failedHill = false;
      const m = C.getAlphabet(state.alphaMode).chars.length;
      state.freq.testShift = C.mod(state.freq.testShift + 1, m);
      $('freqTestShift').value = state.freq.testShift;
      A.playClick();
      renderFrequency();
    });
    $('freqAutoCrackBtn').addEventListener('click', playFrequencyAutoCrack);
    $('freqResetScanBtn').addEventListener('click', function () {
      cancelAnimations();
      state.freq.testShift = 0;
      state.freq.solved = false;
      state.freq.failedHill = false;
      state.freq.solvedInfo = null;
      $('freqTestShift').value = 0;
      setActiveStepHighlight(0);
      renderFrequency();
      setStatus('Analiz başlangıç durumuna sıfırlandı.', false);
    });

    // ---- 04 · Hill ----
    $('hillSize2Btn').addEventListener('click', function () { setHillSize(2); });
    $('hillSize3Btn').addEventListener('click', function () { setHillSize(3); });
    $('hillModeEnc').addEventListener('click', function () {
      cancelAnimations();
      state.hill.decrypt = false;
      $('hillModeEnc').classList.add('active');
      $('hillModeDec').classList.remove('active');
      renderHill('all');
    });
    $('hillModeDec').addEventListener('click', function () {
      cancelAnimations();
      state.hill.decrypt = true;
      $('hillModeDec').classList.add('active');
      $('hillModeEnc').classList.remove('active');
      renderHill('all');
    });
    $('hillInput').addEventListener('input', function () {
      cancelAnimations();
      state.hill.activeBlock = 0;
      $('hillCrackPanel').classList.add('hidden');
      renderHill('all');
    });
    $('hillPlayBtn').addEventListener('click', playHillAnimation);
    $('hillBruteCrackBtn').addEventListener('click', playHillBruteCrack);
    $('hillSwapBtn').addEventListener('click', function () {
      cancelAnimations();
      const res = C.hillTransform($('hillInput').value, state.hill.matrix, state.alphaMode, state.hill.decrypt);
      if (!res.info.invertible) {
        A.playError();
        setStatus('Matrisin modüler tersi (K⁻¹) yok.', false);
        return;
      }
      if (!res.output) return;
      $('hillInput').value = res.output;
      state.hill.decrypt = !state.hill.decrypt;
      state.hill.activeBlock = 0;
      $('hillModeEnc').classList.toggle('active', !state.hill.decrypt);
      $('hillModeDec').classList.toggle('active', state.hill.decrypt);
      A.playClick();
      renderHill('all');
      setStatus(state.hill.decrypt ? 'Çıktı girişe aktarıldı · Çöz (K⁻¹) modu aktif.' : 'Çıktı girişe aktarıldı · Şifrele (K) modu aktif.', false);
    });

    // ---- Keyboard Shortcuts ----
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        $('summaryModal').classList.add('hidden');
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToScene(state.scene < 4 ? state.scene + 1 : 0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToScene(state.scene > 0 ? state.scene - 1 : 4);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (state.scene === 0) goToScene(1);
        else if (state.scene === 1) playCaesarAnimation();
        else if (state.scene === 2) playAffineAnimation();
        else if (state.scene === 3) playFrequencyAutoCrack();
        else if (state.scene === 4) playHillAnimation();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    });
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function () {});
    } else {
      document.exitFullscreen().catch(function () {});
    }
  }

  function init() {
    V.startBackdrop($('bgCanvas'));
    caesarWheel = V.createCaesarWheel($('caesarCanvas'));
    affineGraph = V.createAffineGraph($('affineCanvas'));
    freqChart = V.createFrequencyChart($('freqCanvas'));

    bindEvents();
    setAlphaMode('TR29', false);
    startRenderLoop();
    scrambleHeroTitle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
