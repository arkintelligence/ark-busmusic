const sounds = [
  "rajasthani",
  "air",
  "truck-1",
  "truck-2",
  "truck-3",
  "truck-4",
  "truck-5",
];
export type HornKind = "blast" | "tune";
export interface Honk {
  kind: HornKind;
  duration: number;
  analyser: AnalyserNode;
}

interface Sample {
  name: string;
  buffer: AudioBuffer;
}
type Source = AudioBufferSourceNode | OscillatorNode;

// Provide a playable horn even on the first tap, before the MP3s have decoded.
function synthesize(context: AudioContext, output: GainNode) {
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2600;
  filter.Q.value = 0.6;
  filter.connect(output);
  const sources: Source[] = [];
  const start = context.currentTime;
  const voices = [
    ["sawtooth", -7, 1],
    ["square", 8, 0.45],
  ] as const;
  for (const [pitch, level] of [
    [196, 0.5],
    [392, 0.85],
    [494, 0.62],
    [587, 0.5],
  ] as const) {
    for (const [wave, offset, volume] of voices) {
      const oscillator = context.createOscillator();
      oscillator.type = wave;
      oscillator.detune.value = offset;
      oscillator.frequency.setValueAtTime(pitch * 0.94, start);
      oscillator.frequency.exponentialRampToValueAtTime(pitch, start + 0.05);
      const gain = context.createGain();
      gain.gain.value = level * volume * 0.1;
      oscillator.connect(gain).connect(filter);
      oscillator.start(start);
      sources.push(oscillator);
    }
  }
  return sources;
}

function createOutput() {
  const context = new AudioContext();
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -3;
  compressor.knee.value = 3;
  compressor.ratio.value = 16;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.25;
  compressor.connect(context.destination);

  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.1;
  const mix = context.createGain();
  mix.connect(compressor);
  mix.connect(analyser);
  return { context, analyser, mix };
}

export function createHorn() {
  const requests = new AbortController();
  const samples: Sample[] = [];
  let previous: Sample | undefined;
  let audio: ReturnType<typeof createOutput> | undefined;
  let release: ((quick: boolean) => void) | undefined;
  let lastHonk = -Infinity;

  // Offline decoding keeps the real audio context locked until a user gesture.
  function preload() {
    if (!window.OfflineAudioContext) return;
    const decoder = new OfflineAudioContext(1, 1, 44100);
    for (const name of sounds) {
      void fetch(`/media/horn-${name}.mp3`, { signal: requests.signal })
        .then(async (response) => {
          if (!response.ok) return;
          const buffer = await decoder.decodeAudioData(
            await response.arrayBuffer(),
          );
          if (!requests.signal.aborted) samples.push({ name, buffer });
        })
        .catch(() => {
          /* A missing sample leaves the other tones available. */
        });
    }
  }

  function nextSample() {
    const pool =
      samples.length > 1 && Math.random() >= 0.35
        ? samples.filter((sample) => sample !== previous)
        : samples;
    previous = pool[Math.floor(Math.random() * pool.length)];
    return previous;
  }

  function stop(quick = false) {
    release?.(quick);
    release = undefined;
  }

  function play(): Honk | undefined {
    const now = performance.now();
    if (now - lastHonk < 90 || !window.AudioContext) return;
    lastHonk = now;
    stop(true);
    audio ??= createOutput();
    const { context, mix, analyser } = audio;
    if (context.state === "suspended") void context.resume().catch(() => {});
    const gain = context.createGain();
    gain.gain.value = 0.7;
    gain.connect(mix);
    const sample = nextSample();
    const kind = !sample || sample.name === "air" ? "blast" : "tune";
    const rate = 0.98 + Math.random() * 0.05;
    const duration =
      sample && kind === "tune" ? (sample.buffer.duration / rate) * 1000 : 820;
    const start = context.currentTime;
    let sources: Source[];
    if (sample) {
      const player = context.createBufferSource();
      player.buffer = sample.buffer;
      player.playbackRate.value = rate;
      player.connect(gain);
      player.start(start);
      sources = [player];
    } else {
      sources = synthesize(context, gain);
    }

    release = (quick) => {
      const from = quick
        ? context.currentTime
        : Math.max(context.currentTime, start + 0.3);
      const end = from + (quick ? 0.045 : 0.16);
      gain.gain.setValueAtTime(gain.gain.value, from);
      gain.gain.linearRampToValueAtTime(0, end);
      for (const source of sources) {
        // A small pitch drop as the pressure falls off at the end of a blast.
        source.detune.setValueAtTime(source.detune.value, from);
        source.detune.linearRampToValueAtTime(
          source.detune.value + 1200 * Math.log2(0.972),
          end,
        );
        source.stop(end + 0.02);
      }
    };
    return { analyser, kind, duration };
  }

  const idle = typeof window.requestIdleCallback === "function";
  const task = idle
    ? window.requestIdleCallback(preload, { timeout: 2500 })
    : window.setTimeout(preload, 0);

  return {
    play,
    stop,
    dispose() {
      if (idle) window.cancelIdleCallback(task);
      else window.clearTimeout(task);
      requests.abort();
      stop(true);
      if (audio) void audio.context.close().catch(() => {});
    },
  };
}
