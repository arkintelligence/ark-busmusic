import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { storage } from "../../shared/storage";
import type { Journey } from "./journey";
import { chooseScene, restoreTrip, routeFrom } from "./trip";

export function useJourney() {
  const [trip, setTrip] = useState(() =>
    restoreTrip(
      storage.read("journey"),
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  );
  const elapsed = useRef(0);
  const progress = useRef<HTMLDivElement>(null);
  const leg = useMemo(() => routeFrom(trip.journey), [trip.journey]);
  useLayoutEffect(() => {
    elapsed.current = 0;
    if (progress.current) progress.current.style.transform = "scaleX(0)";
  }, [trip]);
  useEffect(() => {
    storage.write("journey", { ...trip.journey, automatic: trip.automatic });
  }, [trip]);

  const change = useCallback((patch: Partial<Journey>) => {
    setTrip((current) => chooseScene(current, patch));
  }, []);
  const setAutomatic = useCallback((automatic: boolean) => {
    setTrip((current) => ({ ...current, automatic }));
  }, []);

  // The road renderer supplies visible driving time. React only updates
  // at stops, never on individual frames or during a song's progress tick.
  const travel = useCallback(
    (dt: number) => {
      if (!trip.automatic) return;
      elapsed.current += dt;
      if (progress.current)
        progress.current.style.transform = `scaleX(${Math.min(1, elapsed.current / leg.seconds)})`;
      if (elapsed.current >= leg.seconds) {
        elapsed.current = 0;
        setTrip((current) =>
          current === trip ? { automatic: true, journey: leg.next } : current,
        );
      }
    },
    [trip, leg],
  );
  return { ...trip, change, setAutomatic, progress, travel };
}
