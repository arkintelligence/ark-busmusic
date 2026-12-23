import { memo, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { places, photoLight } from "../journey/journey";
import { startDrive, type DriveSettings } from "./drive";
import { plates } from "./exposure";
import { trees } from "./trees";
import "./scene.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
function observeMotion(update: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
const reduced = () => matchMedia(motionQuery).matches;

export const RoadScene = memo(function RoadScene(props: DriveSettings) {
  const still = useSyncExternalStore(observeMotion, reduced, () => true);
  const settings = useRef(props);
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(props.journey).current;
  const drive = useRef<ReturnType<typeof startDrive>>(undefined);

  useLayoutEffect(() => {
    settings.current = props;
    if (still) drive.current?.refresh();
  }, [props, still]);

  useLayoutEffect(() => {
    const stage = root.current!;
    let live = true;
    // Decode each local texture once so transitions never wait for the network.
    const sources = Array.from(stage.querySelectorAll("img"));
    Promise.all([
      Promise.allSettled(sources.map((source) => source.decode())),
      import("./coach3d/renderer").catch((error) => {
        console.warn("3D coach could not load", error);
        return undefined;
      }),
    ]).then(([, model]) => {
      if (!live) return;
      drive.current = startDrive(
        stage,
        () => settings.current,
        still,
        model?.makeCoachRenderer,
      );
    });
    return () => {
      live = false;
      drive.current?.stop();
      drive.current = undefined;
    };
  }, [still]);

  return (
    <div className="road-scene" aria-hidden="true" ref={root}>
      <div className="landscape">
        <div className="scenery-plates">
          {plates.map((plate) => {
            const initial =
              first.place === plate.place &&
              photoLight(first.light) === plate.light;
            return (
              <img
                key={plate.url}
                src={plate.url}
                alt=""
                fetchPriority={initial ? "high" : "low"}
                style={{ opacity: initial ? 1 : 0 }}
              />
            );
          })}
        </div>
        <img
          className="cloud-source"
          hidden
          src="/journey/clouds.webp"
          alt=""
        />
        <canvas className="horizon" />
        <div className="passing-haze" />
      </div>
      <div className="tarmac" />
      <canvas className="world" />
      <canvas className="driving" />
      <img
        className="coach-anchor"
        alt=""
        src="/journey/coach.webp"
        fetchPriority="high"
      />
      {places.map((place) => (
        <img
          key={place}
          hidden
          alt=""
          fetchPriority="low"
          className="tree-source"
          src={`/journey/${trees[place]}.webp`}
        />
      ))}
      <div className="film-shade" />
      <canvas className="atmosphere" />
    </div>
  );
});
