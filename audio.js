// All sounds are synthesized locally once the browser receives a user gesture.
export function courtAudio() {
  let ctx, output, noise, breeze, windGain;
  let volume = 1;
  let lastTing = -Infinity;
  function noiseSource() {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    return source;
  }
  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      output = ctx.createGain();
      output.gain.value = 0.55 * volume;
      output.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = noiseSource();
      breeze = ctx.createBiquadFilter();
      breeze.type = "bandpass";
      breeze.Q.value = 0.75;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      source.connect(breeze).connect(windGain).connect(output);
      source.start();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  function wind(speed) {
    if (ctx?.state !== "running") return;
    const strength = Math.max(0, Math.min(1, (speed - 12) / 9));
    breeze.frequency.setTargetAtTime(580 + strength * 1650, ctx.currentTime, 0.055);
    windGain.gain.setTargetAtTime(strength * 0.24, ctx.currentTime, 0.065);
  }
  function voice(source, filter, time, duration, attack, volume) {
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    if (filter) source.connect(filter).connect(envelope);
    else source.connect(envelope);
    envelope.connect(output);
    source.start(time);
    source.stop(time + duration);
    source.onended = () => {
      source.disconnect();
      filter?.disconnect();
      envelope.disconnect();
    };
  }
  function tone(time, start, end, duration, volume, type = "sine", attack = 0.006) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(start, time);
    osc.frequency.exponentialRampToValueAtTime(end, time + duration);
    voice(osc, null, time, duration, attack, volume);
  }
  function play(event) {
    if (ctx?.state !== "running") return;
    const t = ctx.currentTime;
    if (event === "tap") {
      tone(t, 310, 116, 0.085, 0.28);
      const slap = ctx.createBiquadFilter();
      slap.type = "bandpass";
      slap.frequency.value = 1450;
      voice(noiseSource(), slap, t, 0.038, 0.002, 0.14);
    } else if (event === "net") {
      if (t - lastTing < 0.09) return;
      lastTing = t;
      // Inharmonic partials give the net a struck-metal ring.
      tone(t, 1140, 1125, 0.26, 0.085);
      tone(t, 2640, 2610, 0.13, 0.032);
      tone(t, 3960, 3930, 0.055, 0.012);
    } else if (event === "pickup") {
      [659, 831, 988, 1319].forEach((hz, i) =>
        tone(t + i * 0.047, hz, hz * 1.012, 0.23, 0.14, "triangle"));
    } else if (event === "point") {
      // Layer a broad crowd swell, individual whoops and scattered handclaps.
      const roar = ctx.createBiquadFilter();
      roar.type = "bandpass";
      roar.frequency.value = 1050;
      roar.Q.value = 0.65;
      voice(noiseSource(), roar, t, 1.5, 0.23, 0.46);
      for (let i = 0; i < 8; i++) {
        const start = t + Math.random() * 0.32;
        const hz = 230 + Math.random() * 380;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(hz, start);
        osc.frequency.exponentialRampToValueAtTime(hz * 1.6, start + 0.24);
        osc.frequency.exponentialRampToValueAtTime(hz * 0.9, start + 0.65);
        voice(osc, null, start, 0.72, 0.15, 0.044);
      }
      for (let i = 0; i < 17; i++) {
        const clap = ctx.createBiquadFilter();
        clap.type = "highpass";
        clap.frequency.value = 1450;
        voice(noiseSource(), clap, t + 0.14 + i * 0.058 + Math.random() * 0.04,
          0.07, 0.003, 0.13);
      }
    }
  }
  function setVolume(value) {
    volume = value;
    if (output) output.gain.setTargetAtTime(0.55 * volume, ctx.currentTime, 0.025);
  }
  return { unlock, play, wind, setVolume };
}
