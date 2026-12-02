// Original synthesized sound: no audio files, everything is WebAudio.
// A two-oscillator engine whose pitch follows the player's speed, filtered
// noise for skids and bumps, and small beeps for the countdown and finish.
// Sound starts on the first user gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 900;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'square';
    engineOsc.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
    engineOsc2.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1400;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    noise.connect(band);
    band.connect(skidGain);
    skidGain.connect(ctx.destination);
    noise.start();
    return true;
  }

  function beep(freq, seconds, gainValue, type) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() {
      ensure();
    },
    /** Called every frame with the player's speed and slip. */
    engine(speed, slip, racing) {
      if (!ctx || !engineOsc) return;
      const pitch = 55 + speed * 0.55;
      engineOsc.frequency.setTargetAtTime(pitch, ctx.currentTime, 0.05);
      engineOsc2.frequency.setTargetAtTime(pitch * 0.5 + 2, ctx.currentTime, 0.05);
      engineGain.gain.setTargetAtTime(racing ? 0.05 : 0.015, ctx.currentTime, 0.08);
      skidGain.gain.setTargetAtTime(Math.min(0.16, slip / 900), ctx.currentTime, 0.05);
    },
    countdownTick() {
      beep(440, 0.16, 0.12, 'square');
    },
    go() {
      beep(880, 0.4, 0.14, 'square');
    },
    lap() {
      beep(660, 0.12, 0.1, 'sine');
      setTimeout(() => beep(990, 0.18, 0.1, 'sine'), 110);
    },
    boost() {
      beep(300, 0.3, 0.1, 'sawtooth');
    },
    bump() {
      beep(120, 0.12, 0.16, 'triangle');
    },
    finish() {
      [523, 659, 784, 1046].forEach((freq, i) => setTimeout(() => beep(freq, 0.3, 0.12, 'triangle'), i * 140));
    },
  };
}
