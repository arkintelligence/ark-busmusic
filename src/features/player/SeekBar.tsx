import { useState, useEffect, type CSSProperties } from "react";
import { formatTime } from "./time";

type SliderProps = {
  label: string;
  value: number;
  max: number;
  onChange: (v: number) => void;
  time?: boolean;
};
export function Slider({ label, value, max, onChange, time }: SliderProps) {
  const current = Math.min(value, max);
  return (
    <input
      className="slider"
      type="range"
      aria-label={label}
      aria-valuetext={time ? formatTime(current) : current + "%"}
      min={0}
      max={max}
      step={time ? 0.1 : 1}
      value={current}
      disabled={!max}
      style={
        { "--fill": (max ? (100 * current) / max : 0) + "%" } as CSSProperties
      }
      onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          const step = e.shiftKey ? 30 : 5;
          onChange(
            Math.max(
              0,
              Math.min(current + (e.key === "ArrowLeft" ? -step : step), max),
            ),
          );
        }
      }}
    />
  );
}

export function SeekBar({
  player,
  seek,
  label,
  start,
}: {
  player: YT.Player | null;
  seek: (seconds: number) => void;
  label: string;
  start: number;
}) {
  const [clock, setClock] = useState({ position: start, duration: 0 });
  useEffect(() => {
    if (!player) return;
    function update() {
      if (!player?.getDuration) return;
      const position =
        player.getPlayerState() === YT.PlayerState.CUED
          ? start
          : player.getCurrentTime() || 0;
      const duration = player.getDuration() || 0;
      setClock((prev) =>
        prev.position === position && prev.duration === duration
          ? prev
          : { position, duration },
      );
    }
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [player, start]);
  return (
    <div className="progress">
      <span>{formatTime(clock.position)}</span>
      <Slider
        label={label}
        value={clock.position}
        max={clock.duration}
        onChange={(seconds) => {
          setClock({ ...clock, position: seconds });
          seek(seconds);
        }}
        time
      />
      <span>{formatTime(clock.duration)}</span>
    </div>
  );
}
