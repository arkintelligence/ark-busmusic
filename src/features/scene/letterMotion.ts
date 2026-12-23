import type { Honk } from "./hornAudio";

function measurePeak(analyser: AnalyserNode) {
  const wave = new Float32Array(analyser.fftSize);
  return () => {
    analyser.getFloatTimeDomainData(wave);
    let peak = 0;
    for (const value of wave) peak = Math.max(peak, Math.abs(value));
    return Math.min(1, peak / 0.42);
  };
}

// The tune's brightness controls direction. Sudden attacks add an upward kick.
function measureTune(analyser: AnalyserNode) {
  const binWidth = analyser.context.sampleRate / analyser.fftSize;
  const low = Math.max(1, Math.round(200 / binWidth));
  const high = Math.min(
    analyser.frequencyBinCount - 1,
    Math.round(4000 / binWidth),
  );
  const spectrum = new Float32Array(analyser.frequencyBinCount);
  const current = new Uint8Array(96);
  const previous = new Uint8Array(current.length);
  let center: number | undefined;
  let average = 0;

  return () => {
    analyser.getFloatFrequencyData(spectrum);
    let weight = 0;
    let total = 0;
    for (let bin = low; bin <= high; bin++) {
      const energy = 10 ** (spectrum[bin]! / 20);
      weight += energy;
      total += energy * bin;
    }
    let direction = 0;
    if (weight > 1e-7) {
      const centroid = (total / weight) * binWidth;
      center ??= centroid;
      center += (centroid - center) * 0.006;
      direction = Math.max(-1, Math.min(1, (centroid - center) / 280));
    }

    analyser.getByteFrequencyData(current);
    let increase = 0;
    for (let bin = 0; bin < current.length; bin++) {
      increase += Math.max(0, current[bin]! - previous[bin]!);
    }
    previous.set(current);
    const flux = increase / (current.length * 28.05);
    average += (flux - average) * 0.06;
    const attack = Math.max(0, Math.min(1, (flux - 1.4 * average) * 2.2));
    return direction * 0.78 + attack * 0.5;
  };
}

export function animateLetters(
  title: HTMLElement,
  { analyser, kind, duration }: Honk,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;
  const letters = Array.from(
    title.querySelectorAll<HTMLElement>("[data-letter]"),
  );
  if (!letters.length) return;
  const blast = kind === "blast";
  const className = blast ? "dance-shove" : "dance-jig";
  const read = blast ? measurePeak(analyser) : measureTune(analyser);
  const stiffness = blast ? 180 : 420;
  const damping = blast ? 14 : 26;
  const midpoint = (letters.length - 1) / 2;
  const springs = letters.map((element, index) => {
    element.classList.add(className);
    element.style.willChange = "transform";
    const delay = blast ? 26 * Math.abs(index - midpoint) : 52 * index;
    return { element, delay, position: 0, velocity: 0 };
  });

  // Delay the same input per letter without allocating per-frame timelines.
  const history = new Float32Array(32);
  const start = performance.now();
  let last = start;
  let cursor = 0;
  let frame = 0;
  function reset() {
    cancelAnimationFrame(frame);
    reduced.removeEventListener("change", reset);
    for (const letter of letters) {
      letter.classList.remove(className);
      letter.style.removeProperty("--drive");
      letter.style.removeProperty("--glow");
      letter.style.removeProperty("will-change");
    }
  }

  function tick(now: number) {
    const dt = Math.max(0.001, Math.min((now - last) / 1000, 1 / 30));
    last = now;
    history[cursor] = read();
    let moving = false;
    for (const spring of springs) {
      const offset = Math.min(
        history.length - 1,
        Math.round(spring.delay / (1000 * dt)),
      );
      const target =
        history[(cursor + history.length - offset) % history.length]!;
      const force =
        stiffness * (target - spring.position) - damping * spring.velocity;
      spring.velocity += force * dt;
      spring.position += spring.velocity * dt;
      spring.element.style.setProperty("--drive", spring.position.toFixed(4));
      spring.element.style.setProperty(
        "--glow",
        Math.min(1, Math.max(0, spring.position)).toFixed(4),
      );
      if (Math.abs(spring.position) > 0.002 || Math.abs(spring.velocity) > 0.01)
        moving = true;
    }
    cursor = (cursor + 1) % history.length;
    if ((!moving && now - start > 120) || now - start > duration + 4000)
      reset();
    else frame = requestAnimationFrame(tick);
  }

  reduced.addEventListener("change", reset);
  frame = requestAnimationFrame(tick);
  return reset;
}
