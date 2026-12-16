(function (global) {
  'use strict';

  function fitCanvas(canvas) {
    if (!canvas) return { w: 0, h: 0, ctx: null };
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, ctx: ctx };
  }

  // ==================== 0. AMBIENT BACKDROP ====================
  function startBackdrop(canvas) {
    if (!canvas) return;
    const particles = [];
    const glyphs = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ01∑πλ≡⊕';
    for (let i = 0; i < 42; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00018,
        vy: -0.00012 - Math.random() * 0.00025,
        size: 10 + Math.random() * 9,
        alpha: 0.04 + Math.random() * 0.1,
        char: glyphs[Math.floor(Math.random() * glyphs.length)],
        gold: Math.random() > 0.45
      });
    }

    let angle = 0;
    function tick() {
      const info = fitCanvas(canvas);
      const ctx = info.ctx;
      const w = info.w;
      const h = info.h;
      if (ctx && w > 10) {
        ctx.clearRect(0, 0, w, h);

        // Subtle astrolabe rings in background
        angle += 0.0008;
        ctx.save();
        ctx.translate(w * 0.5, h * 0.46);
        ctx.rotate(angle);
        ctx.strokeStyle = 'rgba(235, 179, 68, 0.035)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w, h) * 0.42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([4, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w, h) * 0.34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Floating cipher dust
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -0.05) {
            p.y = 1.05;
            p.x = Math.random();
          }
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
          ctx.font = '600 ' + p.size + 'px "JetBrains Mono", monospace';
          ctx.fillStyle = p.gold
            ? 'rgba(235, 179, 68, ' + p.alpha + ')'
            : 'rgba(56, 189, 248, ' + (p.alpha * 0.9) + ')';
          ctx.fillText(p.char, p.x * w, p.y * h);
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ==================== 1. CAESAR BRASS WHEEL ====================
  function createCaesarWheel(canvas) {
    let chars = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
    let targetShift = 3;
    let currentShift = 3;
    let decrypt = false;
    let activeInputIdx = -1;
    let activeOutputIdx = -1;
    let pulse = 0;

    function update(opts) {
      if (opts.chars !== undefined) chars = opts.chars;
      if (opts.shift !== undefined) targetShift = opts.shift;
      if (opts.decrypt !== undefined) decrypt = opts.decrypt;
      if (opts.activeInputIdx !== undefined) activeInputIdx = opts.activeInputIdx;
      if (opts.activeOutputIdx !== undefined) activeOutputIdx = opts.activeOutputIdx;
    }

    function draw() {
      const info = fitCanvas(canvas);
      const ctx = info.ctx;
      const w = info.w;
      const h = info.h;
      if (!ctx || w < 40 || h < 40) return;

      const m = chars.length;
      // Smooth spring interpolation toward targetShift
      const diff = targetShift - currentShift;
      currentShift += diff * 0.14;
      if (Math.abs(diff) < 0.002) currentShift = targetShift;
      pulse += 0.06;

      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.44;
      const outerR = maxR;
      const midR = maxR * 0.76;
      const innerR = maxR * 0.52;
      const stepAngle = (Math.PI * 2) / m;

      // Ambient glow under wheel
      const bgGrad = ctx.createRadialGradient(cx, cy, innerR * 0.4, cx, cy, outerR * 1.15);
      bgGrad.addColorStop(0, 'rgba(235, 179, 68, 0.14)');
      bgGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.1)');
      bgGrad.addColorStop(1, 'rgba(6, 9, 17, 0)');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Outer static ring (Plaintext)
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(17, 25, 42, 0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.stroke();

      // Inner rotating brass ring (Ciphertext)
      ctx.beginPath();
      ctx.arc(cx, cy, midR, 0, Math.PI * 2);
      const brassGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, midR);
      brassGrad.addColorStop(0, 'rgba(120, 82, 22, 0.32)');
      brassGrad.addColorStop(1, 'rgba(235, 179, 68, 0.18)');
      ctx.fillStyle = brassGrad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(235, 179, 68, 0.65)';
      ctx.stroke();

      // Center core
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.fillStyle = '#090d18';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(235, 179, 68, 0.45)';
      ctx.stroke();

      // Draw outer letters (fixed)
      const outerFont = Math.max(10, Math.min(14, Math.floor(maxR * 0.082)));
      const innerFont = Math.max(10, Math.min(13, Math.floor(maxR * 0.076)));

      for (let i = 0; i < m; i++) {
        const ang = -Math.PI / 2 + i * stepAngle;
        const rText = (outerR + midR) * 0.5;
        const x = cx + Math.cos(ang) * rText;
        const y = cy + Math.sin(ang) * rText;

        // Tick divider
        const tickAng = ang - stepAngle * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(tickAng) * midR, cy + Math.sin(tickAng) * midR);
        ctx.lineTo(cx + Math.cos(tickAng) * outerR, cy + Math.sin(tickAng) * outerR);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const isActive = i === activeInputIdx;
        if (isActive) {
          ctx.beginPath();
          ctx.arc(x, y, outerFont * 0.95, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang + Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = (isActive ? '700 ' : '600 ') + outerFont + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = isActive ? '#ffffff' : '#cbd5e1';
        ctx.fillText(chars[i], 0, 0);
        ctx.restore();
      }

      // Draw inner letters (rotated so that under outer index i stands cipher letter (i + shift) mod m in encrypt mode)
      // Specifically, inner letter j is placed at angle corresponding to index (j - shift) if encrypt, or (j + shift) if decrypt.
      const effectiveShift = decrypt ? -currentShift : currentShift;
      for (let j = 0; j < m; j++) {
        const posIdx = j - effectiveShift;
        const ang = -Math.PI / 2 + posIdx * stepAngle;
        const rText = (midR + innerR) * 0.5;
        const x = cx + Math.cos(ang) * rText;
        const y = cy + Math.sin(ang) * rText;

        const tickAng = ang - stepAngle * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(tickAng) * innerR, cy + Math.sin(tickAng) * innerR);
        ctx.lineTo(cx + Math.cos(tickAng) * midR, cy + Math.sin(tickAng) * midR);
        ctx.strokeStyle = 'rgba(235, 179, 68, 0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const isActive = j === activeOutputIdx;
        if (isActive) {
          ctx.beginPath();
          ctx.arc(x, y, innerFont * 0.95, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.34)';
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang + Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = (isActive ? '700 ' : '600 ') + innerFont + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = isActive ? '#ffffff' : '#fcd34d';
        ctx.fillText(chars[j], 0, 0);
        ctx.restore();
      }

      // Highlight laser beam between active outer and aligned inner slot
      if (activeInputIdx >= 0) {
        const ang = -Math.PI / 2 + activeInputIdx * stepAngle;
        const rOut = (outerR + midR) * 0.5;
        const rIn = (midR + innerR) * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * (rOut - 10), cy + Math.sin(ang) * (rOut - 10));
        ctx.lineTo(cx + Math.cos(ang) * (rIn + 10), cy + Math.sin(ang) * (rIn + 10));
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3 + Math.sin(pulse * 2) * 0.8;
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.restore();
      }

      // Center Hub Info
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(decrypt ? 'ÇÖZME ÇARKI' : 'ŞİFRE ÇARKI', cx, cy - 26);

      ctx.fillStyle = '#fcd34d';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText((decrypt ? '−' : '+') + Math.round(targetShift), cx, cy + 2);

      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText('mod ' + m, cx, cy + 28);
    }

    return { update: update, draw: draw };
  }

  // ==================== 2. AFFINE LIGHT-BEAM GRAPH ====================
  function createAffineGraph(canvas) {
    let mappingData = null;
    let activeX = -1;
    let decryptMode = false;
    let beamProgress = 1;

    function update(opts) {
      if (opts.mappingData !== undefined) mappingData = opts.mappingData;
      if (opts.decrypt !== undefined) decryptMode = !!opts.decrypt;
      if (opts.activeX !== undefined) {
        if (opts.activeX !== activeX) beamProgress = 0;
        activeX = opts.activeX;
      }
    }

    function draw() {
      const info = fitCanvas(canvas);
      const ctx = info.ctx;
      const w = info.w;
      const h = info.h;
      if (!ctx || !mappingData || w < 40) return;

      beamProgress = Math.min(1, beamProgress + 0.08);
      ctx.clearRect(0, 0, w, h);

      const m = mappingData.m;
      const list = mappingData.mapping;
      const padX = 26;
      const topY = 56;
      const botY = h - 56;
      const stepX = (w - padX * 2) / Math.max(1, m - 1);

      // Section labels
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      ctx.fillText('AÇIK METİN (x · 0..' + (m - 1) + ')', padX - 8, 16);
      const botLabel = decryptMode && mappingData.aInv !== null
        ? 'ŞİFRELİ METİN (y) · Çözme: D(y) = ' + mappingData.aInv + '(y − ' + mappingData.b + ') mod ' + m
        : 'ŞİFRELİ METİN · E(x) = (' + mappingData.a + '·x + ' + mappingData.b + ') mod ' + m;
      ctx.fillText(botLabel, padX - 8, h - 10);

      // Draw all background bezier threads first
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.x === activeX) continue;
        const x1 = padX + item.x * stepX;
        const x2 = padX + item.y * stepX;
        ctx.beginPath();
        ctx.moveTo(x1, topY + 14);
        ctx.bezierCurveTo(x1, topY + (botY - topY) * 0.45, x2, topY + (botY - topY) * 0.55, x2, botY - 14);
        if (item.collides) {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
          ctx.lineWidth = 1.6;
        } else {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.lineWidth = 1.1;
        }
        ctx.stroke();
      }

      // Draw active glowing beam on top
      if (activeX >= 0 && activeX < list.length) {
        const item = list[activeX];
        const x1 = padX + item.x * stepX;
        const x2 = padX + item.y * stepX;
        const cy1 = topY + (botY - topY) * 0.45;
        const cy2 = topY + (botY - topY) * 0.55;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, topY + 14);
        ctx.bezierCurveTo(x1, cy1, x2, cy2, x2, botY - 14);
        ctx.strokeStyle = item.collides ? '#fb7185' : (decryptMode ? '#38bdf8' : '#fcd34d');
        ctx.lineWidth = 3.2;
        ctx.shadowColor = item.collides ? '#fb7185' : (decryptMode ? '#38bdf8' : '#ebb344');
        ctx.shadowBlur = 14;
        ctx.stroke();

        // Traveling light orb along bezier (top->bottom for encrypt, bottom->top for decrypt)
        const t = decryptMode ? (1 - beamProgress) : beamProgress;
        const inv = 1 - t;
        const ox = inv * inv * inv * x1 + 3 * inv * inv * t * x1 + 3 * inv * t * t * x2 + t * t * t * x2;
        const oy = inv * inv * inv * (topY + 14) + 3 * inv * inv * t * cy1 + 3 * inv * t * t * cy2 + t * t * t * (botY - 14);
        ctx.beginPath();
        ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
      }

      // Draw top & bottom letter nodes + exact numeric indices
      const fontSize = m > 26 ? 11 : 12;
      const idxSize = 8;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const collidedTargets = {};
      mappingData.collisions.forEach(function (c) {
        collidedTargets[c.y] = true;
      });

      for (let i = 0; i < m; i++) {
        const item = list[i];
        const x = padX + i * stepX;
        const isTopActive = i === activeX;
        const isBotActive = activeX >= 0 && list[activeX] && list[activeX].y === i;
        const isBotCollided = !!collidedTargets[i];

        // Top numeric index (0..m-1)
        ctx.font = '600 ' + idxSize + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = isTopActive ? '#fcd34d' : 'rgba(148, 163, 184, 0.52)';
        ctx.fillText(String(i), x, topY - 18);

        // Top letter
        if (isTopActive) {
          ctx.beginPath();
          ctx.arc(x, topY, 10.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(235, 179, 68, 0.25)';
          ctx.fill();
          ctx.strokeStyle = '#ebb344';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.font = (isTopActive ? '700 ' : '600 ') + fontSize + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = isTopActive ? '#ffffff' : '#cbd5e1';
        ctx.fillText(item.inChar, x, topY);

        // Bottom letter
        if (isBotCollided) {
          ctx.beginPath();
          ctx.arc(x, botY, 10.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (isBotActive) {
          ctx.beginPath();
          ctx.arc(x, botY, 10.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.font = (isBotActive ? '700 ' : '600 ') + fontSize + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = isBotCollided ? '#fda4af' : (isBotActive ? '#ffffff' : '#fcd34d');
        ctx.fillText(item.inChar, x, botY);

        // Bottom numeric index (0..m-1)
        ctx.font = '600 ' + idxSize + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = isBotActive ? '#34d399' : 'rgba(148, 163, 184, 0.52)';
        ctx.fillText(String(i), x, botY + 18);
      }
    }

    return { update: update, draw: draw };
  }

  // ==================== 3. FREQUENCY SPECTROGRAM (SMOOTH HORIZONTAL SLIDE) ====================
  function createFrequencyChart(canvas) {
    let rawItems = []; // Fixed raw ciphertext frequencies [{char, index, percent, expected}]
    let smoothHeights = [];
    let modeType = 'shift'; // 'shift' | 'perm'
    let currentShift = 0;
    let targetShift = 0;
    let barCurSlot = [];
    let barTargetSlot = [];
    let isLocked = false;

    function modFloat(v, m) {
      return ((v % m) + m) % m;
    }

    function update(opts) {
      if (opts.rawItems) {
        const lenChanged = rawItems.length !== opts.rawItems.length;
        rawItems = opts.rawItems;
        if (lenChanged || smoothHeights.length !== rawItems.length) {
          smoothHeights = rawItems.map(function (it) { return it.percent; });
          barCurSlot = rawItems.map(function (_, i) { return i; });
          barTargetSlot = rawItems.map(function (_, i) { return i; });
        }
      }

      const n = rawItems.length || 29;

      if (opts.modeType) {
        if (opts.modeType === 'perm' && modeType === 'shift' && rawItems.length) {
          for (let j = 0; j < n; j++) {
            barCurSlot[j] = modFloat(j - currentShift, n);
          }
        }
        modeType = opts.modeType;
      }

      if (opts.shift !== undefined && modeType === 'shift') {
        if (opts.snapImmediate) {
          currentShift = opts.shift;
          targetShift = opts.shift;
        } else if (opts.continuousForward) {
          // Keep gliding smoothly leftward without snapping back
          let diff = modFloat(opts.shift - currentShift, n);
          if (diff === 0 && opts.shift !== Math.round(modFloat(currentShift, n))) diff = 1;
          targetShift = currentShift + diff;
        } else {
          // Shortest circular path left or right
          const curMod = modFloat(currentShift, n);
          let delta = opts.shift - curMod;
          if (delta > n / 2) delta -= n;
          if (delta < -n / 2) delta += n;
          targetShift = currentShift + delta;
        }
      }

      if (opts.permMap && modeType === 'perm') {
        // permMap[cipherIdx] = targetPlainIdx
        barTargetSlot = opts.permMap.slice();
        if (opts.snapImmediate) {
          barCurSlot = opts.permMap.slice();
        }
      }

      if (opts.isLocked !== undefined) isLocked = opts.isLocked;
    }

    function draw() {
      const info = fitCanvas(canvas);
      const ctx = info.ctx;
      const w = info.w;
      const h = info.h;
      if (!ctx || rawItems.length === 0 || w < 40) return;

      ctx.clearRect(0, 0, w, h);

      const padL = 36;
      const padR = 16;
      const padT = 22;
      const padB = 30;
      const chartW = w - padL - padR;
      const chartH = h - padT - padB;
      const maxPct = 16;
      const n = rawItems.length;
      const slotW = chartW / n;
      const barW = Math.max(5, slotW * 0.56);

      // Horizontal grid lines
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let g = 0; g <= 15; g += 5) {
        const gy = padT + chartH - (g / maxPct) * chartH;
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(w - padR, gy);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#64748b';
        ctx.fillText(g + '%', padL - 6, gy);
      }

      // Smoothly update heights only when source text changes
      for (let i = 0; i < n; i++) {
        smoothHeights[i] += (rawItems[i].percent - smoothHeights[i]) * 0.16;
      }

      // Smoothly glide horizontal offset
      if (modeType === 'shift') {
        const diff = targetShift - currentShift;
        currentShift += diff * 0.11;
        if (Math.abs(diff) < 0.002) currentShift = targetShift;
      } else {
        for (let i = 0; i < n; i++) {
          const d = barTargetSlot[i] - barCurSlot[i];
          barCurSlot[i] += d * 0.12;
          if (Math.abs(d) < 0.005) barCurSlot[i] = barTargetSlot[i];
        }
      }

      // 1) FIXED Expected Language Reference Silhouette (Gold) + X-axis Plaintext Alphabet
      for (let i = 0; i < n; i++) {
        const it = rawItems[i];
        const cx = padL + i * slotW + slotW * 0.5;
        const expH = Math.min(chartH, (it.expected / maxPct) * chartH);

        ctx.fillStyle = 'rgba(235, 179, 68, 0.16)';
        ctx.fillRect(cx - barW * 0.65, padT + chartH - expH, barW * 1.3, expH);
        ctx.strokeStyle = 'rgba(235, 179, 68, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - barW * 0.65, padT + chartH - expH, barW * 1.3, expH);

        // Fixed X-axis plaintext letter
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '600 ' + (n > 26 ? 10 : 11) + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = it.expected >= 6.5 ? '#fcd34d' : '#94a3b8';
        ctx.fillText(it.char, cx, padT + chartH + 8);
      }

      // Expected golden peak polyline
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const cx = padL + i * slotW + slotW * 0.5;
        const ey = padT + chartH - Math.min(chartH, (rawItems[i].expected / maxPct) * chartH);
        if (i === 0) ctx.moveTo(cx, ey);
        else ctx.lineTo(cx, ey);
      }
      ctx.strokeStyle = 'rgba(252, 211, 77, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 2) SLIDING Observed Ciphertext Bars (Clipped cleanly to chart bounds for smooth wrap-around)
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT - 16, chartW, chartH + 16);
      ctx.clip();

      function drawCipherBarAtSlot(slotPos, hPx, cipherChar, pctVal) {
        const cx = padL + slotPos * slotW + slotW * 0.5;
        if (cx + barW < padL || cx - barW > padL + chartW) return;

        const topY = padT + chartH - hPx;
        const grad = ctx.createLinearGradient(0, topY, 0, padT + chartH);
        if (isLocked) {
          grad.addColorStop(0, '#34d399');
          grad.addColorStop(1, 'rgba(52, 211, 153, 0.25)');
        } else {
          grad.addColorStop(0, '#38bdf8');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(cx - barW * 0.45, topY, barW * 0.9, hPx);

        // Top cap highlight so horizontal motion is unmistakable
        ctx.fillStyle = isLocked ? '#a7f3d0' : '#bae6fd';
        ctx.fillRect(cx - barW * 0.45, topY, barW * 0.9, 2);

        // Show sliding ciphertext letter above tall peaks so user tracks the actual letter moving
        if (pctVal >= 5.2) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.fillStyle = isLocked ? '#a7f3d0' : '#7dd3fc';
          ctx.fillText(cipherChar, cx, topY - 3);
        }
      }

      for (let j = 0; j < n; j++) {
        const hPx = Math.min(chartH, (smoothHeights[j] / maxPct) * chartH);
        const ch = rawItems[j].char;
        const pctVal = smoothHeights[j];

        if (modeType === 'shift') {
          const u = modFloat(j - currentShift, n);
          drawCipherBarAtSlot(u, hPx, ch, pctVal);
          // Wrap-around duplicate at edges for seamless continuous conveyor motion
          if (u < 1.2) drawCipherBarAtSlot(u + n, hPx, ch, pctVal);
          if (u > n - 1.2) drawCipherBarAtSlot(u - n, hPx, ch, pctVal);
        } else {
          drawCipherBarAtSlot(barCurSlot[j], hPx, ch, pctVal);
        }
      }

      ctx.restore();
    }

    return { update: update, draw: draw };
  }

  global.KriptoVisuals = {
    startBackdrop: startBackdrop,
    createCaesarWheel: createCaesarWheel,
    createAffineGraph: createAffineGraph,
    createFrequencyChart: createFrequencyChart
  };
})(window);
