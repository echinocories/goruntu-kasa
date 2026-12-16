(function (global) {
  'use strict';

  let ctx = null;
  let enabled = false;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function setEnabled(flag) {
    enabled = !!flag;
    if (enabled) {
      ensureContext();
      playChime(523.25, 0.12);
    }
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  function playTone(freq, duration, type, gainVal, slideTo) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal || 0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {
      // Ignore WebAudio restrictions safely
    }
  }

  function playClick() {
    playTone(320, 0.045, 'triangle', 0.05, 160);
  }

  function playChime(freq, dur) {
    playTone(freq || 660, dur || 0.18, 'sine', 0.055);
  }

  function playBeam(stepIndex) {
    const scale = [392, 440, 493.88, 587.33, 659.25, 783.99];
    const f = scale[stepIndex % scale.length];
    playTone(f, 0.22, 'sine', 0.05, f * 1.02);
  }

  function playError() {
    playTone(170, 0.25, 'sawtooth', 0.04, 110);
  }

  function playScanTick(similarity) {
    const freq = 240 + (similarity || 0) * 5.2;
    playTone(freq, 0.05, 'triangle', 0.035);
  }

  function playUnlockChord() {
    if (!enabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      setTimeout(function () {
        playTone(f, 0.45, 'sine', 0.055);
      }, i * 70);
    });
  }

  global.KriptoAudio = {
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    playClick: playClick,
    playChime: playChime,
    playBeam: playBeam,
    playError: playError,
    playScanTick: playScanTick,
    playUnlockChord: playUnlockChord
  };
})(window);
