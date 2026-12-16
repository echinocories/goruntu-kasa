(function () {
  'use strict';

  const IC = window.ImgCrypto;

  const state = {
    mode: 'encrypt', // 'encrypt' | 'decrypt'
    level: 'high',   // 'basic' | 'medium' | 'high'
    histTarget: 'out', // 'in' | 'out'
    width: 0,
    height: 0,
    inData: null,   // Uint8ClampedArray
    outData: null   // Uint8ClampedArray
  };

  function $(id) {
    return document.getElementById(id);
  }

  const LEVEL_DESCRIPTIONS = {
    basic: 'Temel koruma piksel değerlerini sabit miktarda kaydırır. Görüntü hatları ve yazılar kısmen seçilebilir.',
    medium: 'Orta koruma doğrusal piksel dönüşümü uygular. Renkler karışır ancak tekrar eden bölgeler kontur sızdırabilir.',
    high: 'Yüksek koruma tüm RGB kanallarını 3×3 matris ve zincirleme ile karıştırır; şekil ve yazılar tamamen gizlenir.'
  };

  // ==================== BUILT-IN SAMPLE ARTWORKS ====================
  function drawSampleDocument() {
    const w = 540, h = 360;
    const canvas = $('inputCanvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // Clean deep slate document background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Inner document card
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(30, 28, w - 60, h - 56);

    // Top crimson header strip
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(30, 28, w - 60, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px "Inter", sans-serif';
    ctx.fillText('GİZLİ BELGE', 52, 65);

    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fecaca';
    ctx.fillText('SEVİYE 4 · YETKİLİ ERİŞİM', 300, 62);

    // Big high-contrast access code box (dramatic visual proof!)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(52, 108, 290, 84);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('ERİŞİM KODU', 68, 132);
    ctx.fillStyle = '#facc15';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('4829-TR', 68, 174);

    // Official circular seal on right
    ctx.beginPath();
    ctx.arc(424, 152, 50, 0, Math.PI * 2);
    ctx.fillStyle = '#1d4ed8';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#93c5fd';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ONAYLI', 424, 150);
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('2026', 424, 169);
    ctx.textAlign = 'left';

    // Secondary lines & barcode
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 16px "Inter", sans-serif';
    ctx.fillText('SAHİBİ: KRİPTOGRAFİ PROJE EKİBİ', 52, 228);
    ctx.fillStyle = '#475569';
    ctx.font = '500 13px "Inter", sans-serif';
    ctx.fillText('Bu görseldeki yazılar yüksek korumada tamamen kaybolur.', 52, 254);

    // Crisp barcode bars at bottom
    const barPattern = [4, 2, 6, 3, 2, 5, 2, 3, 6, 2, 4, 2, 3, 5, 2, 4, 6, 2, 3, 4, 2, 5, 3, 2, 4, 6, 2, 3, 4, 2];
    let bx = 52;
    ctx.fillStyle = '#0f172a';
    barPattern.forEach(function (bw, idx) {
      if (idx % 2 === 0) ctx.fillRect(bx, 274, bw * 2.2, 36);
      bx += bw * 2.6;
    });

    captureInputCanvas('Örnek: Gizli Belge yüklendi.');
  }

  function drawSampleLandscape() {
    const w = 540, h = 360;
    const canvas = $('inputCanvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // Sunset sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.42, '#4c1d95');
    sky.addColorStop(0.78, '#db2777');
    sky.addColorStop(1, '#f59e0b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.65);

    // Sun
    const sunGrad = ctx.createRadialGradient(270, 175, 10, 270, 175, 64);
    sunGrad.addColorStop(0, '#fef9c3');
    sunGrad.addColorStop(0.6, '#fbbf24');
    sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(270, 175, 64, 0, Math.PI * 2);
    ctx.fill();

    // Far mountains
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.moveTo(0, 235);
    ctx.lineTo(95, 125);
    ctx.lineTo(185, 195);
    ctx.lineTo(310, 105);
    ctx.lineTo(430, 190);
    ctx.lineTo(540, 130);
    ctx.lineTo(540, 235);
    ctx.closePath();
    ctx.fill();

    // Near mountains
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(0, 235);
    ctx.lineTo(75, 170);
    ctx.lineTo(165, 220);
    ctx.lineTo(255, 165);
    ctx.lineTo(370, 215);
    ctx.lineTo(475, 155);
    ctx.lineTo(540, 200);
    ctx.lineTo(540, 235);
    ctx.closePath();
    ctx.fill();

    // Lake reflection
    const lake = ctx.createLinearGradient(0, 235, 0, h);
    lake.addColorStop(0, '#7c2d12');
    lake.addColorStop(0.35, '#312e81');
    lake.addColorStop(1, '#020617');
    ctx.fillStyle = lake;
    ctx.fillRect(0, 235, w, h - 235);

    // Golden water ripples
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    for (let r = 0; r < 10; r++) {
      const rw = 90 - r * 7;
      ctx.fillRect(270 - rw / 2, 244 + r * 10, rw, 3);
    }

    // Stars
    ctx.fillStyle = '#ffffff';
    [[60, 42], [130, 68], [210, 34], [360, 48], [440, 32], [490, 74], [310, 58]].forEach(function (pt) {
      ctx.fillRect(pt[0], pt[1], 3, 3);
    });

    captureInputCanvas('Örnek: Manzara yüklendi.');
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        // Never resize in decrypt mode so encrypted pixels remain 100% intact!
        if (state.mode === 'encrypt') {
          const maxDim = 1280;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
        }
        const canvas = $('inputCanvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);

        $('btnSampleDoc').classList.remove('active');
        $('btnSampleScene').classList.remove('active');
        captureInputCanvas('Yüklendi: ' + file.name + ' (' + w + '×' + h + ')');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function captureInputCanvas(statusMsg) {
    const canvas = $('inputCanvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    state.width = canvas.width;
    state.height = canvas.height;
    const imgData = ctx.getImageData(0, 0, state.width, state.height);
    // Force opaque alpha on input buffer so encrypt/decrypt PNG round-trip is always bit-exact
    for (let i = 3; i < imgData.data.length; i += 4) {
      imgData.data[i] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    state.inData = new Uint8ClampedArray(imgData.data);

    $('inEmptyMsg').classList.add('hidden');
    $('outEmptyMsg').classList.add('hidden');
    $('inputCanvas').classList.remove('hidden');
    $('outputCanvas').classList.remove('hidden');
    $('btnRun').disabled = false;
    $('btnDownload').disabled = false;
    $('btnSwapTest').disabled = false;

    $('inDimBadge').textContent = state.width + ' × ' + state.height + ' px';
    if (statusMsg) $('statusLine').textContent = statusMsg;

    runCrypto();
  }

  // ==================== ENCRYPT / DECRYPT EXECUTION ====================
  function runCrypto() {
    if (!state.inData) {
      updateUIState();
      updateRgbPixelDemo();
      renderEmptyHistogram();
      return;
    }
    const pass = $('passInput').value || 'A';
    const decrypt = state.mode === 'decrypt';

    const t0 = performance.now();
    const outPixels = IC.processPixels(state.inData, state.level, pass, decrypt);
    const elapsed = Math.max(1, Math.round(performance.now() - t0));
    state.outData = outPixels;

    const outCanvas = $('outputCanvas');
    outCanvas.width = state.width;
    outCanvas.height = state.height;
    const outCtx = outCanvas.getContext('2d');
    const outImg = new ImageData(outPixels, state.width, state.height);
    outCtx.putImageData(outImg, 0, 0);

    updateUIState(elapsed);
    updateRgbPixelDemo();
    renderHistogramAndMetrics();
  }

  function updateRgbPixelDemo() {
    const r = Number($('rgbSliderR').value) || 0;
    const g = Number($('rgbSliderG').value) || 0;
    const b = Number($('rgbSliderB').value) || 0;

    $('rgbValR').textContent = r;
    $('rgbValG').textContent = g;
    $('rgbValB').textContent = b;

    $('lampDotR').style.backgroundColor = 'rgb(' + r + ', 0, 0)';
    $('lampDotR').style.boxShadow = '0 0 ' + Math.round(r / 20) + 'px rgb(' + r + ', 0, 0)';
    $('lampDotG').style.backgroundColor = 'rgb(0, ' + g + ', 0)';
    $('lampDotG').style.boxShadow = '0 0 ' + Math.round(g / 20) + 'px rgb(0, ' + g + ', 0)';
    $('lampDotB').style.backgroundColor = 'rgb(0, 0, ' + b + ')';
    $('lampDotB').style.boxShadow = '0 0 ' + Math.round(b / 20) + 'px rgb(0, 0, ' + b + ')';

    $('origPixelSwatch').style.backgroundColor = 'rgb(' + r + ',' + g + ',' + b + ')';
    $('origPixelNums').textContent = '[' + r + ', ' + g + ', ' + b + ']';

    // Encrypt this exact 1 pixel with the active level & password!
    const singlePixel = new Uint8ClampedArray([r, g, b, 255]);
    const enc = IC.processPixels(singlePixel, state.level, $('passInput').value || 'A', false);
    const er = enc[0], eg = enc[1], eb = enc[2];

    const names = { basic: 'Sezar (+k)', medium: 'Affine (ax+b)', high: 'Hill 3×3' };
    $('rgbEncMethodTag').textContent = names[state.level];
    $('encPixelSwatch').style.backgroundColor = 'rgb(' + er + ',' + eg + ',' + eb + ')';
    $('encPixelNums').textContent = '[' + er + ', ' + eg + ', ' + eb + ']';
  }

  function updateUIState(elapsedMs) {
    const isDec = state.mode === 'decrypt';
    const lvlInfo = IC.LEVELS[state.level];
    const keys = IC.derivePixelKeys($('passInput').value || 'A');

    $('tabEncrypt').classList.toggle('active', !isDec);
    $('tabDecrypt').classList.toggle('active', isDec);

    $('inCardTitle').textContent = isDec ? 'Şifreli Giriş Görüntüsü' : 'Orijinal Giriş Görüntüsü';
    $('outCardTitle').textContent = isDec ? 'Çözülmüş Görüntü' : 'Şifreli Görüntü';
    $('btnRun').textContent = isDec ? 'Görüntüyü Çöz' : 'Görüntüyü Şifrele';
    $('btnSwapTest').textContent = isDec
      ? '⇄ Çıktıyı Girişe Aktar ve Tekrar Şifrele'
      : '⇄ Çıktıyı Girişe Aktar ve Çöz';

    const outBadge = $('outStatusBadge');
    if (!state.inData) {
      outBadge.textContent = 'Bekleniyor';
      outBadge.className = 'dim-badge';
    } else {
      outBadge.textContent = isDec ? 'Çözüldü' : (lvlInfo.name + ' Koruma');
      outBadge.className = 'dim-badge badge-accent' +
        (isDec ? '' : (state.level === 'basic' ? ' warn' : (state.level === 'medium' ? ' mid' : '')));
    }

    $('levelDesc').textContent = LEVEL_DESCRIPTIONS[state.level];
    document.querySelectorAll('#levelGrid .lvl-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.level === state.level);
    });

    // Technical drawer info + 4-step live key derivation visualization
    $('techAlgoVal').textContent = lvlInfo.algo;

    const charChips = keys.charCodes.slice(0, 12).map(function (cc) {
      const safeCh = cc.ch === ' ' ? '␣' : cc.ch.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return '<span class="tg-chip">' + safeCh + '→' + cc.code + '</span>';
    }).join('') + (keys.charCodes.length > 12 ? '<span class="tg-chip">+' + (keys.charCodes.length - 12) + '</span>' : '');
    $('tgCharChips').innerHTML = charChips;

    const shownSteps = keys.hashSteps.slice(0, 4).map(function (st) {
      const safeCh = st.ch === ' ' ? '␣' : st.ch.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return safeCh + ': ' + st.prev + '×31 + ' + st.code + ' = ' + st.next;
    });
    if (keys.hashSteps.length > 4) {
      shownSteps.push('… (+' + (keys.hashSteps.length - 4) + ' harf daha)');
    }
    shownSteps.push('Sonuç S = ' + keys.hashValue);
    $('tgHashBox').innerHTML = shownSteps.join('<br>');

    $('tipZincirleme').classList.toggle('hidden', state.level !== 'high');
    $('tipBase256').classList.toggle('hidden', state.level !== 'high');
    const hillTable = $('tgHillTable');
    hillTable.classList.toggle('hidden', state.level !== 'high');

    if (state.level === 'basic') {
      $('techKeyVal').textContent = 'k = ' + keys.caesarK + ' (mod 256)';
      $('tgKeyStepDesc').innerHTML =
        'Renkler <code>0–255</code> arası olduğu için <code>S mod 256</code> alınır (sonuç 0 çıkarsa resim değişsin diye 1 yapılır):';
      $('tgKeyStepVal').textContent =
        'k = ' + keys.hashValue + ' mod 256 = ' + keys.caesarK +
        (keys.caesarRaw === 0 ? ' (0 → 1)' : '') + '  →  Her piksel +' + keys.caesarK + ' kayar';
      $('tgPixelHow').innerHTML =
        '<strong>Pikseller Nasıl İşleniyor? (Tek Tek / Bağımsız):</strong> ' +
        'Her pikselin <code>R</code>, <code>G</code> ve <code>B</code> renk değeri birbirinden ve komşu piksellerden bağımsız olarak tek tek <code>+k</code> kaydırılır. ' +
        'Aynı renkteki pikseller hep aynı renge gittiği için görüntüdeki şekiller ve yazılar seçilebilir.';
    } else if (state.level === 'medium') {
      $('techKeyVal').textContent = 'a = ' + keys.affineA + ', b = ' + keys.affineB + ' (a⁻¹ = ' + keys.affineAInv + ')';
      $('tgKeyStepDesc').innerHTML =
        '<strong>Neden a tek sayı?</strong> Çift sayıyla çarparsak iki farklı renk aynı renge çakışır (ör. <code>0×2=0</code> ve <code>128×2=256≡0</code>) ve geri çözülemez. ' +
        '0–255 arası (1 hariç) 127 tek sayı vardır → <code>a = 2·(S mod 127) + 3</code>. Kaydırma ise doğrudan <code>b = S mod 256</code>:';
      $('tgKeyStepVal').textContent =
        'a = 2·(' + keys.hashValue + ' mod 127) + 3 = ' + keys.affineA + ' (tek · tersi a⁻¹ = ' + keys.affineAInv + ')   |   b = ' + keys.hashValue + ' mod 256 = ' + keys.affineB;
      $('tgPixelHow').innerHTML =
        '<strong>Pikseller Nasıl İşleniyor? (Tek Tek / Bağımsız):</strong> ' +
        'Her pikselin <code>R</code>, <code>G</code> ve <code>B</code> değerleri yine tek tek <code>(a·renk + b) mod 256</code> ile hesaplanır. ' +
        'Kanallar ve komşu pikseller birbirine karışmadığı için aynı renkteki alanlar aynı yeni renge dönüşür ve konturlar sızar.';
    } else {
      const m = keys.hill;
      const ops = keys.hillRowOps;
      $('techKeyVal').textContent = 'K = [[' + m[0].join(',') + '], [' + m[1].join(',') + '], [' + m[2].join(',') + ']] · IV = [' + keys.iv.join(',') + ']';

      $('tgKeyStepDesc').innerHTML =
        'Tersi kesin olan başlangıç matrisi <code>[1,2,1; 0,1,2; 2,1,3]</code> ' +
        '(<code>det = 7</code>' +
        '<span class="info-tip tip-below" tabindex="0" aria-label="det=7 ne demek?">?' +
          '<span class="tip-box">' +
            '<strong>det = 7 neyi ifade ediyor?</strong><br>' +
            'Determinant (<code>det</code>), bir matrisin <strong>geri çözülebilir</strong> olup olmadığını gösteren test sayısıdır.<br>' +
            '<code>mod 256</code>’da geri çözülebilmek için determinantın <strong>tek sayı</strong> olması şarttır. ' +
            'Başlangıç matrisinin determinantı <strong>7</strong> (tek sayı!) olduğundan tersi %100 vardır (<code>7×183 ≡ 1 mod 256</code>). ' +
            'Satır ekleyerek karıştırmak determinantı hiç değiştirmediği için son matris de kesin geri açılır!' +
          '</span>' +
        '</span>) alınır. ' +
        '<strong>S = ' + keys.hashValue + '</strong> sayısı art arda <strong>3 kez 256’ya bölünerek</strong> 3 kalan (<code>c₁, c₂, c₃</code>) bulunur ve her satır bir kez karıştırılır <em>(det hep 7 kalır)</em>:';

      hillTable.innerHTML = ops.map(function (op, idx) {
        return (
          '<div class="tg-op-box">' +
            '<div class="tg-op-head">' + (idx + 1) + '. Bölme → c' + (idx + 1) + ' = ' + op.factor + (op.wasZero ? ' (0→1)' : '') + '</div>' +
            '<div class="tg-op-div">' + op.divLine + '</div>' +
            '<div class="tg-op-math">Satır ' + op.targetRow + ' ← [' + op.beforeTarget.join(', ') + '] + ' + op.factor + '×[' + op.sourceVals.join(', ') + '] mod 256<br>= <strong>[' + op.afterTarget.join(', ') + ']</strong></div>' +
          '</div>'
        );
      }).join('');

      $('tgKeyStepVal').textContent = 'Sonuç K = [[' + m[0].join(',') + '], [' + m[1].join(',') + '], [' + m[2].join(',') + ']]   |   Zincir Başlangıcı IV = [' + keys.iv.join(', ') + ']';
      $('tgPixelHow').innerHTML =
        '<strong>Pikseller Nasıl İşleniyor? (3 Renk Birlikte + Önceki Piksel!):</strong> ' +
        'Sezar ve Affine gibi renkleri tek tek işlemez. Her pikselin <code>[R, G, B]</code> üçlüsü <strong>bir blok olarak</strong> alınır: ' +
        'önce bir önceki şifreli pikselin <code>[R, G, B]</code> değerleriyle toplanır (zincirleme), sonra <code>3×3 K</code> matrisiyle çarpılır. ' +
        'Yani yeni Kırmızı değeri <strong>eski Kırmızı + Yeşil + Mavi + önceki piksel</strong> dördünden birden etkilenir — bu yüzden tek renkli bir alan bile tam karıncalanmaya dönüşür!';
    }

    if (elapsedMs !== undefined) {
      $('statusLine').textContent = (isDec ? 'Çözüldü' : 'Şifrelendi') + ' · ' + elapsedMs + ' ms · Kayıpsız PNG indirmeye hazır.';
    }
  }

  // ==================== HISTOGRAM & SECURITY METRICS ====================
  function renderEmptyHistogram() {
    const canvas = $('histCanvas');
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(100, Math.floor(rect.height));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = '500 12px "Inter", sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Görüntü seçildiğinde piksel frekans dağılımı burada çizilir', w * 0.5, h * 0.5);

    $('secRatingPill').textContent = 'BEKLENİYOR';
    $('secRatingPill').className = 'score-pill';
    $('secScoreFill').style.width = '0%';
    $('metricEntropy').textContent = '—';
    $('metricCorr').textContent = '—';
    $('secVerdictText').textContent = 'Görüntü yüklendiğinde rastgelelik ve şekil sızıntısı analizi otomatik hesaplanır.';
  }

  function renderHistogramAndMetrics() {
    if (!state.inData || !state.outData) {
      renderEmptyHistogram();
      return;
    }

    const targetData = state.histTarget === 'in' ? state.inData : state.outData;
    const stats = IC.analyzeImageSecurity(targetData, state.width, state.height);

    $('btnHistIn').classList.toggle('active', state.histTarget === 'in');
    $('btnHistOut').classList.toggle('active', state.histTarget === 'out');
    $('histSubLabel').textContent = state.histTarget === 'in'
      ? 'Giriş görüntüsü: Her renk tonundan (0 koyu → 255 parlak) kaç piksel olduğunu gösterir. Sivri tepeler resmin renk izidir.'
      : 'Sonuç görüntüsü: Sivri tepeler varsa renk izi duruyor (zayıf); çizgi dümdüzse tüm renkler eşit karışmış (güçlü şifre).';

    // Draw RGB histogram canvas
    const canvas = $('histCanvas');
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(100, Math.floor(rect.height));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Find sensible cap (98th percentile so one huge solid background bin doesn't squash everything)
    const allVals = [];
    for (let i = 0; i < 256; i++) {
      allVals.push(stats.histR[i], stats.histG[i], stats.histB[i]);
    }
    allVals.sort(function (a, b) { return a - b; });
    const cap = Math.max(10, allVals[Math.floor(allVals.length * 0.96)] * 1.15);

    const padX = 8, padT = 10, padB = 16;
    const chartW = w - padX * 2;
    const chartH = h - padT - padB;
    const stepX = chartW / 256;

    function drawChannel(hist, fillCol, strokeCol) {
      ctx.beginPath();
      ctx.moveTo(padX, padT + chartH);
      for (let i = 0; i < 256; i++) {
        const barH = Math.min(chartH, (hist[i] / cap) * chartH);
        ctx.lineTo(padX + i * stepX, padT + chartH - barH);
      }
      ctx.lineTo(padX + chartW, padT + chartH);
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    drawChannel(stats.histR, 'rgba(244, 63, 94, 0.24)', 'rgba(244, 63, 94, 0.85)');
    drawChannel(stats.histG, 'rgba(16, 185, 129, 0.22)', 'rgba(16, 185, 129, 0.85)');
    drawChannel(stats.histB, 'rgba(56, 189, 248, 0.22)', 'rgba(56, 189, 248, 0.85)');

    // Axis ticks 0, 128, 255
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText('0', padX, h - 4);
    ctx.textAlign = 'center';
    ctx.fillText('128', w * 0.5, h - 4);
    ctx.textAlign = 'right';
    ctx.fillText('255', w - padX, h - 4);

    // Always show security metrics for the Output image (when encrypting) or selected histogram target
    const metricStats = state.histTarget === 'out' ? stats : IC.analyzeImageSecurity(state.outData, state.width, state.height);

    const pill = $('secRatingPill');
    $('secScoreFill').style.width = metricStats.securityPct + '%';
    $('metricEntropy').textContent = metricStats.entropy.toFixed(2) + ' / 8.00 bit';
    $('metricCorr').textContent = metricStats.correlation.toFixed(2) +
      (metricStats.correlation < 0.08 ? ' (Yok)' : (metricStats.correlation < 0.45 ? ' (Orta)' : ' (Yüksek)'));

    if (state.mode === 'decrypt') {
      pill.textContent = metricStats.correlation > 0.35 ? 'ORİJİNAL GERİ GELDİ' : 'PAROLA / SEVİYE HATALI';
      pill.className = 'score-pill ' + (metricStats.correlation > 0.35 ? 'strong' : 'weak');
      $('secVerdictText').textContent = metricStats.correlation > 0.35
        ? 'Doğru parola ve koruma seviyesiyle görüntü kayıpsız olarak orijinal haline döndü.'
        : 'Görüntü hâlâ gürültü halinde — girdiğiniz parola veya seçili koruma seviyesi şifrelemedekiyle eşleşmiyor.';
    } else {
      pill.textContent = metricStats.rating.toUpperCase() + ' · %' + metricStats.securityPct;
      pill.className = 'score-pill ' +
        (metricStats.securityPct >= 88 ? 'strong' : (metricStats.securityPct >= 55 ? 'mid' : 'weak'));
      $('secVerdictText').textContent = metricStats.verdict;
    }
  }

  // ==================== ACTIONS ====================
  function downloadOutputPNG() {
    if (!state.outData) return;
    const link = document.createElement('a');
    link.download = state.mode === 'encrypt'
      ? 'sifreli-' + state.level + '.png'
      : 'cozulmus-goruntu.png';
    link.href = $('outputCanvas').toDataURL('image/png');
    link.click();
    $('statusLine').textContent = 'Kayıpsız PNG indirildi: ' + link.download;
  }

  function swapOutputToInput() {
    if (!state.outData) return;
    const inCanvas = $('inputCanvas');
    inCanvas.width = state.width;
    inCanvas.height = state.height;
    const inCtx = inCanvas.getContext('2d', { willReadFrequently: true });
    const copy = new Uint8ClampedArray(state.outData);
    inCtx.putImageData(new ImageData(copy, state.width, state.height), 0, 0);
    state.inData = copy;

    state.mode = state.mode === 'encrypt' ? 'decrypt' : 'encrypt';
    $('btnSampleDoc').classList.remove('active');
    $('btnSampleScene').classList.remove('active');
    runCrypto();
  }

  function resetImage() {
    state.inData = null;
    state.outData = null;
    state.width = 0;
    state.height = 0;
    state.mode = 'encrypt';

    const inCanvas = $('inputCanvas');
    const outCanvas = $('outputCanvas');
    inCanvas.classList.add('hidden');
    outCanvas.classList.add('hidden');
    $('inEmptyMsg').classList.remove('hidden');
    $('outEmptyMsg').classList.remove('hidden');
    $('inDimBadge').textContent = 'Seçilmedi';

    $('btnRun').disabled = true;
    $('btnDownload').disabled = true;
    $('btnSwapTest').disabled = true;
    $('btnSampleDoc').classList.remove('active');
    $('btnSampleScene').classList.remove('active');
    $('fileInput').value = '';
    $('statusLine').textContent = 'Görüntü temizlendi · Yeni görüntü yükleyin veya örnek seçin.';

    runCrypto();
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    $('tabEncrypt').addEventListener('click', function () {
      state.mode = 'encrypt';
      runCrypto();
    });
    $('tabDecrypt').addEventListener('click', function () {
      state.mode = 'decrypt';
      runCrypto();
    });

    $('btnTechToggle').addEventListener('click', function () {
      const hidden = $('techDrawer').classList.toggle('hidden');
      $('btnTechToggle').setAttribute('aria-expanded', String(!hidden));
    });

    // Dropzone & file input
    const dz = $('dropzone');
    const fi = $('fileInput');
    dz.addEventListener('click', function () { fi.click(); });
    dz.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); }
    });
    fi.addEventListener('change', function () {
      if (fi.files && fi.files[0]) loadImageFile(fi.files[0]);
      fi.value = '';
    });
    dz.addEventListener('dragover', function (e) {
      e.preventDefault();
      dz.classList.add('dragover');
    });
    dz.addEventListener('dragleave', function () {
      dz.classList.remove('dragover');
    });
    dz.addEventListener('drop', function (e) {
      e.preventDefault();
      dz.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadImageFile(e.dataTransfer.files[0]);
      }
    });

    $('btnSampleDoc').addEventListener('click', function () {
      state.mode = 'encrypt';
      $('btnSampleDoc').classList.add('active');
      $('btnSampleScene').classList.remove('active');
      drawSampleDocument();
    });
    $('btnSampleScene').addEventListener('click', function () {
      state.mode = 'encrypt';
      $('btnSampleScene').classList.add('active');
      $('btnSampleDoc').classList.remove('active');
      drawSampleLandscape();
    });
    $('btnResetImage').addEventListener('click', resetImage);

    $('passInput').addEventListener('input', runCrypto);
    $('btnTogglePass').addEventListener('click', function () {
      const inp = $('passInput');
      const isPass = inp.type === 'password';
      inp.type = isPass ? 'text' : 'password';
      $('btnTogglePass').textContent = isPass ? 'Gizle' : 'Göster';
    });

    document.querySelectorAll('#levelGrid .lvl-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.level = btn.dataset.level;
        runCrypto();
      });
    });

    $('btnRun').addEventListener('click', runCrypto);
    $('btnDownload').addEventListener('click', downloadOutputPNG);
    $('btnSwapTest').addEventListener('click', swapOutputToInput);

    $('btnHistIn').addEventListener('click', function () {
      state.histTarget = 'in';
      renderHistogramAndMetrics();
    });
    $('btnHistOut').addEventListener('click', function () {
      state.histTarget = 'out';
      renderHistogramAndMetrics();
    });

    // Interactive RGB Pixel Visualizer sliders & preset colors
    ['rgbSliderR', 'rgbSliderG', 'rgbSliderB'].forEach(function (id) {
      $(id).addEventListener('input', updateRgbPixelDemo);
    });
    document.querySelectorAll('.rgb-pbtn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const parts = btn.dataset.rgb.split(',');
        $('rgbSliderR').value = parts[0];
        $('rgbSliderG').value = parts[1];
        $('rgbSliderB').value = parts[2];
        updateRgbPixelDemo();
      });
    });

    window.addEventListener('resize', renderHistogramAndMetrics);
  }

  function init() {
    bindEvents();
    runCrypto();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
