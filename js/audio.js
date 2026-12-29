// Web Audio Synthesizer for Japanese Electronic Interlocking Panel Sounds

window.SOUND = (function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Unlock Web Audio on first user gesture so approach buzzer rings reliably
  if (typeof window !== 'undefined' && window.addEventListener) {
    const unlock = () => {
      ensureCtx();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  function playBuzzerPulse(baseFreq, duration, gainVal, delay) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.setValueAtTime(gainVal, now + Math.max(0.02, duration - 0.02));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Dual slightly-detuned reed oscillators for authentic electromagnetic panel buzzer timbre
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc2.frequency.setValueAtTime(baseFreq * 1.015, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setEnabled(val) {
      enabled = !!val;
    },
    isEnabled() {
      return enabled;
    },
    click() {
      playTone(1100, 0.045, 'triangle', 0.07);
    },
    knobTurn() {
      // Tactile mechanical rotary switch click-clack (カチッ)
      playTone(320, 0.032, 'square', 0.055, 0);
      playTone(980, 0.04, 'triangle', 0.065, 0.028);
    },
    turnoutMove(durationSec = 0.72) {
      // Electric point machine motor whir + final mechanical lock clack (ウィーン…ガチャン)
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const dur = Math.max(0.25, durationSec);

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340, now);
      filter.Q.setValueAtTime(2.2, now);

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.06);
      gain.gain.setValueAtTime(0.05, now + dur - 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.02);

      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.linearRampToValueAtTime(155, now + dur * 0.65);
      osc.frequency.linearRampToValueAtTime(140, now + dur - 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur);

      // Final lock clack (鎖錠音: ガチャン)
      playTone(260, 0.045, 'square', 0.06, dur - 0.04);
      playTone(760, 0.055, 'triangle', 0.05, dur - 0.01);
    },
    routeSet() {
      // Crisp 2-tone confirmation chime
      playTone(880, 0.09, 'sine', 0.08, 0);
      playTone(1320, 0.14, 'sine', 0.08, 0.075);
    },
    routeCancel() {
      playTone(620, 0.08, 'sine', 0.07, 0);
      playTone(440, 0.12, 'sine', 0.07, 0.07);
    },
    lockedError() {
      // Classic electronic interlocking rejection buzzer
      playTone(220, 0.11, 'sawtooth', 0.07, 0);
      playTone(185, 0.16, 'sawtooth', 0.07, 0.11);
    },
    approach() {
      // Authentic Japanese interlocking panel approach buzzer (接近ブザー：ビーッ・ビーッ)
      playBuzzerPulse(395, 0.16, 0.065, 0);
      playBuzzerPulse(395, 0.19, 0.065, 0.23);
    },
    autoUnlock() {
      playTone(540, 0.05, 'sine', 0.035, 0);
    },
    shiftComplete() {
      playTone(523.25, 0.14, 'sine', 0.08, 0);
      playTone(659.25, 0.14, 'sine', 0.08, 0.13);
      playTone(783.99, 0.14, 'sine', 0.08, 0.26);
      playTone(1046.5, 0.35, 'sine', 0.09, 0.39);
    }
  };
})();
