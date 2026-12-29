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
      // Japanese station approach chime (ピンポーン)
      playTone(784, 0.14, 'sine', 0.07, 0);
      playTone(659.25, 0.24, 'sine', 0.07, 0.14);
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
