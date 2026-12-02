// audio.js — tiny WebAudio synth for Syllable Stack. No audio files:
// every sound is a short oscillator blip made on the spot.

const AudioFX = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // One note: a sine/triangle blip that slides from `from` Hz to `to` Hz.
  function blip(from, to, seconds, type, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + seconds);
    amp.gain.setValueAtTime(gain || 0.12, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    // A correct catch: a bright two-note chirp, rising.
    good(combo) {
      const lift = Math.min(combo, 8) * 30;
      blip(520 + lift, 780 + lift, 0.12, "sine", 0.12);
      setTimeout(() => blip(780 + lift, 1040 + lift, 0.14, "sine", 0.10), 70);
    },
    // A wrong tile: a low dull buzz.
    bad() {
      blip(160, 90, 0.25, "sawtooth", 0.08);
    },
    // A word completed: a little arpeggio.
    win() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => blip(f, f, 0.16, "triangle", 0.11), i * 90);
      });
    },
    // Game over: three notes stepping down.
    over() {
      [392, 330, 262].forEach((f, i) => {
        setTimeout(() => blip(f, f * 0.9, 0.22, "triangle", 0.10), i * 140);
      });
    },
    // A tile click that does nothing (paused, or a dead tile).
    tick() {
      blip(300, 300, 0.05, "sine", 0.05);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
})();
