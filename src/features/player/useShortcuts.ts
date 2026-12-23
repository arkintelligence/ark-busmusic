import { useEffect, useEffectEvent, useState } from "react";
import type { Copy } from "../../catalog";
import type { Playback } from "./usePlayback";

type Keys = {
  enabled: boolean;
  playback: Playback;
  copy: Copy;
  openQueue: () => void;
  closePanel: () => void;
  ticket: () => void;
  honk: () => void;
};
export function useShortcuts({
  enabled,
  playback,
  copy,
  openQueue,
  closePanel,
  ticket,
  honk,
}: Keys) {
  const [showHints, setHints] = useState(true);
  const [echo, setEcho] = useState<{ message: string } | null>(null);
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target;
    if (
      !enabled ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    )
      return;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.matches("input:not([type=range]),select,textarea"))
    )
      return;
    const key = event.key.toLowerCase();
    let message = "";
    switch (key) {
      case " ":
      case "k":
      case "f8":
        playback.toggle();
        message = copy.echo.playPause;
        break;
      case "n":
      case "]":
      case "f9":
        playback.next();
        message = copy.echo.next;
        break;
      case "p":
      case "[":
      case "f7":
        playback.previous();
        message = copy.echo.previous;
        break;
      case "arrowright":
      case "arrowleft":
      case "j":
      case "l": {
        const delta = { arrowright: 5, arrowleft: -5, j: -10, l: 10 }[key];
        playback.seekBy(delta);
        message = (delta > 0 ? "+" : "−") + Math.abs(delta) + "s";
        break;
      }
      case "q":
        openQueue();
        message = copy.echo.queue;
        break;
      case "t":
        ticket();
        message = copy.echo.ticket;
        break;
      case "h":
        if (event.repeat) return;
        honk();
        message = copy.echo.horn;
        break;
      case "?":
        setHints((show) => !show);
        break;
      case "escape":
        closePanel();
        break;
      default:
        if (!/^\d$/.test(key)) return;
        playback.seekFraction(Number(key) / 10);
        message = String(Number(key) * 10) + "%";
    }
    event.preventDefault();
    if (message) setEcho({ message });
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => handle(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const timeout = window.setTimeout(() => setEcho(null), 950);
    return () => clearTimeout(timeout);
  }, [echo]);
  return { showHints, echo };
}
