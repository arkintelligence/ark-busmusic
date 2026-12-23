import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createHorn } from "./hornAudio";
import { animateLetters } from "./letterMotion";

export function useHorn(titleRef?: RefObject<HTMLElement | null>) {
  const horn = useRef<ReturnType<typeof createHorn> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const resetLetters = useRef<(() => void) | undefined>(undefined);
  const [active, setActive] = useState(false);
  const [pulse, setPulse] = useState(0);

  const release = useCallback(() => {
    window.clearTimeout(timer.current);
    horn.current?.stop();
    setActive(false);
  }, []);

  useEffect(() => {
    const instrument = createHorn();
    horn.current = instrument;
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      window.clearTimeout(timer.current);
      resetLetters.current?.();
      instrument.dispose();
      horn.current = null;
    };
  }, [release]);

  const honk = useCallback(() => {
    const sound = horn.current?.play();
    if (!sound) return;
    window.clearTimeout(timer.current);
    resetLetters.current?.();
    if (titleRef?.current)
      resetLetters.current = animateLetters(titleRef.current, sound);
    setActive(true);
    setPulse((value) => value + 1);
    timer.current = window.setTimeout(release, sound.duration);
  }, [release, titleRef]);

  return { honk, active, pulse };
}
