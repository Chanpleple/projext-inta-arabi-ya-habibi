"use strict";

function createGameAudio(volume) {
  let context;
  let master;
  let noise;
  let engine;
  let engineGain;
  let lastStep = -Infinity;

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      master = context.createGain();
      master.gain.value = volume();
      master.connect(context.destination);
      noise = context.createBuffer(1, Math.round(context.sampleRate * .19), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      engine = context.createOscillator();
      engine.type = "triangle";
      engine.frequency.value = 36;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engine.connect(engineGain).connect(master);
      engine.start();
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  function transient({ frequency, sweep, duration, level, noiseLevel }) {
    if (!context || context.state !== "running" || volume() === 0) return;
    const time = context.currentTime;
    const tone = context.createOscillator();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(frequency, time);
    tone.frequency.exponentialRampToValueAtTime(sweep, time + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(level, time);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    tone.connect(envelope).connect(master);
    tone.start(time);
    tone.stop(time + duration);
    if (!noiseLevel) return;
    const burst = context.createBufferSource();
    burst.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = frequency * 3;
    const decay = context.createGain();
    decay.gain.setValueAtTime(noiseLevel, time);
    decay.gain.exponentialRampToValueAtTime(.001, time + Math.min(.09, duration));
    burst.connect(filter).connect(decay).connect(master);
    burst.start(time);
    burst.stop(time + Math.min(.11, duration));
  }

  return {
    unlock,
    pulse(pitch, hit) {
      transient({ frequency: pitch, sweep: 48, duration: .16, level: .31, noiseLevel: .32 });
      if (hit) transient({ frequency: 660, sweep: 520, duration: .11, level: .10, noiseLevel: 0 });
    },
    step(now, moving, crouched) {
      if (!moving || now - lastStep < (crouched ? 440 : 300)) return;
      lastStep = now;
      transient({ frequency: 110, sweep: 44, duration: .085, level: .034, noiseLevel: .13 });
    },
    update(speed, driving, accelerating) {
      if (!context) return;
      const now = context.currentTime;
      master.gain.setTargetAtTime(volume(), now, .045);
      engineGain.gain.setTargetAtTime(driving ? .026 + Math.min(speed / 420, .065) : 0, now, .10);
      engine.frequency.setTargetAtTime(33 + speed * 2.05 + (accelerating ? 10 : 0), now, .10);
    },
  };
}
