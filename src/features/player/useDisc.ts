import { useEffect, useRef } from "react";

export function useDisc(playing: boolean) {
  const image = useRef<HTMLImageElement>(null);
  const spin = useRef({ angle: 0, velocity: 0 });
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const state = spin.current;
    let frame = 0;
    let last = performance.now();
    function update(now: number) {
      if (!image.current || reduced.matches) return;
      const elapsed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const target = playing ? 26 : 0;
      state.velocity += (target - state.velocity) * Math.min(1, elapsed * 2.2);
      state.angle = (state.angle + state.velocity * elapsed) % 360;
      image.current.style.transform = "rotate(" + state.angle + "deg)";
      if (playing || state.velocity > 0.05)
        frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return image;
}
