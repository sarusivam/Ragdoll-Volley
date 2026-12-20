const sampleFiles = [
  ["point", new URL("./assets/point-scored.mp3", import.meta.url), .65],
  ["coin", new URL("./assets/coin-collected.mp3", import.meta.url), 1],
];

export function courtAudio() {
  let ctx, output, noise, breeze, windGain;
  const samples = new Map();
  let windStrength, windLevel;
  const voices = new Set();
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
      for (const [event, url, level] of sampleFiles) {
        const gain = ctx.createGain();
        gain.gain.value = level;
        gain.connect(output);
        fetch(url)
          .then(response => {
            if (!response.ok) throw new Error(event + " sound failed to load");
            return response.arrayBuffer();
          })
          .then(data => ctx.decodeAudioData(data))
          .then(buffer => { samples.set(event, { buffer, gain }); })
          .catch(() => {});
      }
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
    if (ctx.state === "suspended" || ctx.state === "interrupted") ctx.resume().catch(() => {});
  }
  function wind(speed, rain = false) {
    if (ctx?.state !== "running") return;
    const strength = Math.max(0, Math.min(1, (speed - 12) / 9));
    const level = strength * 0.24 + (rain ? .035 : 0);
    if (strength !== windStrength) {
      breeze.frequency.setTargetAtTime(580 + strength * 1650, ctx.currentTime, 0.055);
      windStrength = strength;
    }
    if (level !== windLevel) {
      windGain.gain.setTargetAtTime(level, ctx.currentTime, 0.065);
      windLevel = level;
    }
  }
  function trackVoice(source, disconnect) {
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      disconnect?.();
    };
  }
  function voice(source, filter, time, duration, attack, volume) {
    if (voices.size >= 64) return;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    if (filter) source.connect(filter).connect(envelope);
    else source.connect(envelope);
    envelope.connect(output);
    trackVoice(source, () => {
      filter?.disconnect();
      envelope.disconnect();
    });
    source.start(time);
    source.stop(time + duration);
  }
  function tone(time, start, end, duration, volume, type = "sine", attack = 0.006) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(start, time);
    osc.frequency.exponentialRampToValueAtTime(end, time + duration);
    voice(osc, null, time, duration, attack, volume);
  }
  const tunes = {
    select: [400,590], back: [470,310], hover: [350], expire: [520,340],
    save: [220,440,660], power: [145,85], perfect: [145,85,880,1320],
    rally: [660,880],
    victory: [392,494,587,784],
    champion: [392,494,587,784,988,1175,1568],
  };
  let hoverAt = -1;
  function play(event, count) {
    if (ctx?.state !== "running" || volume === 0) return;
    const t = ctx.currentTime;
    const sample = samples.get(event);
    if (sample) {
      if (voices.size >= 64) return;
      const source = ctx.createBufferSource();
      source.buffer = sample.buffer;
      source.connect(sample.gain);
      trackVoice(source);
      source.start(t);
    } else if (event === "point") {
      return;
    } else if (event === "countdown") {
      const pitch = 410 + (3 - count) * 48;
      tone(t, pitch, pitch * .72, .08, .21, "triangle", .004);
    } else if (event === "matchStart") {
      [392, 523, 659].forEach((pitch, i) =>
        tone(t + i * .045, pitch, pitch, .18, .15, "triangle", .004));
    } else if (tunes[event]) {
      if (event === "hover") {
        if (t-hoverAt < .12) return;
        hoverAt = t;
      }
      const win = event === "champion" || event === "victory";
      const hit = event === "power" || event === "perfect";
      tunes[event].forEach((hz,i) => tone(t+i*(win ? .12 : .04),hz,hit && i < 2 ? 50 : hz*1.05,
        win ? .38 : hit ? .17 : .085,event === "hover" ? .035 : hit && i < 2 ? .4 : .13,"triangle"));
    } else if (event === "tap") {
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
    } else if (event === "coin") {
      tone(t, 1290, 1110, .105, .11);
      tone(t + .036, 1770, 1630, .19, .095, "triangle");
      tone(t + .041, 2630, 2420, .12, .025);
    } else if (event === "pickup") {
      [659, 831, 988, 1319].forEach((hz, i) =>
        tone(t + i * 0.047, hz, hz * 1.012, 0.23, 0.14, "triangle"));
    }
  }
  function setVolume(value) {
    volume = value;
    if (!output) return;
    output.gain.setTargetAtTime(0.55 * volume, ctx.currentTime, 0.025);
  }
  function safe(fn) {
    return (...args) => { try { fn(...args); } catch {} };
  }
  return { unlock: safe(unlock), play: safe(play), wind: safe(wind), setVolume: safe(setVolume),
    stop: safe(() => {
      for (const source of voices) source.stop();
      voices.clear();
      if (windGain) {
        windGain.gain.cancelScheduledValues(ctx.currentTime);
        windGain.gain.value = 0;
        windLevel = 0;
      }
    }),
    pause: safe(() => ctx?.suspend().catch(() => {})) };
}
