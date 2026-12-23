import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  copyFor,
  loadPlaylist,
  routeFor,
  type Route,
  type Track,
} from "../../catalog";
import { storage } from "../../shared/storage";
import { brand } from "../../shared/brand";
import { flipShuffle, moveIndex, restoreQueue } from "./order";

type Station = ReturnType<typeof restoreQueue> & {
  route: Route;
  original: Track[];
  autoplay: boolean;
  revision: number;
};
type Action =
  | { type: "board"; station: Station }
  | { type: "select"; index: number }
  | { type: "step"; by: number }
  | { type: "shuffle"; seed: number };

function reducer(state: Station | null, action: Action): Station | null {
  if (action.type === "board") return action.station;
  if (!state) return state;
  if (action.type === "shuffle")
    return { ...state, ...flipShuffle(state, state.original, action.seed) };
  const index =
    action.type === "step"
      ? moveIndex(state.index, action.by, state.tracks.length)
      : action.index;
  if (!state.tracks[index]) return state;
  return {
    ...state,
    index,
    start: 0,
    autoplay: true,
    revision: state.revision + 1,
  };
}

const seed = () => Math.floor(Math.random() * 2 ** 32);

export function useStation() {
  const [station, dispatch] = useReducer(reducer, null);
  const [failed, setFailed] = useState<Route | null>(null);
  const request = useRef(0);
  const board = useCallback(
    async (route: Route, push: boolean, autoplay: boolean) => {
      const revision = ++request.current;
      setFailed(null);
      try {
        const original = await loadPlaylist(route);
        if (revision !== request.current) return;
        if (!original.length) throw new Error("Empty playlist");
        const saved = storage.read(route.slug);
        const order = restoreQueue(
          original,
          saved ?? { shuffled: storage.read("shuffle") !== false },
          seed(),
        );
        if (push) history.pushState(null, "", route.href);
        dispatch({
          type: "board",
          station: { ...order, route, original, autoplay, revision },
        });
        document.documentElement.lang = route.locale;
        document.title = route.playlistLabel + " — " + brand.name;
        window.scrollTo(0, 0);
      } catch {
        if (revision === request.current) setFailed(route);
      }
    },
    [],
  );
  useEffect(() => {
    const readPath = () =>
      void board(routeFor(location.pathname), false, false);
    readPath();
    window.addEventListener("popstate", readPath);
    return () => {
      request.current++;
      window.removeEventListener("popstate", readPath);
    };
  }, [board]);

  const route = station?.route ?? routeFor(location.pathname);
  const navigate = (target: Route) => {
    if (target.href !== route.href)
      void board(target, true, target.locale === route.locale);
  };
  const toggleShuffle = () => {
    if (!station) return;
    storage.write("shuffle", !station.shuffled);
    dispatch({ type: "shuffle", seed: seed() });
  };
  const next = useCallback(() => dispatch({ type: "step", by: 1 }), []);
  return {
    station,
    route,
    copy: copyFor(route),
    failed,
    navigate,
    toggleShuffle,
    next,
    retry: () =>
      board(
        failed ?? route,
        !!failed && failed.href !== location.pathname,
        false,
      ),
    previous: () => dispatch({ type: "step", by: -1 }),
    select: (index: number) => dispatch({ type: "select", index }),
  };
}
export type StationControls = ReturnType<typeof useStation>;
