import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import type { StationControls } from "../queue/useStation";
import { storage } from "../../shared/storage";
import { limitTime } from "./time";
import { loadYouTube } from "./youtube";

type Status =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "blocked"
  | "unavailable"
  | "offline";

function savedVolume() {
  const value = storage.read("volume");
  return typeof value === "number" ? Math.max(0, Math.min(100, value)) : 80;
}

export function usePlayback({ station, next, previous }: StationControls) {
  const mount = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<YT.Player | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [volume, setVolume] = useState(savedVolume);
  const [muted, setMuted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [hasPlayed, setHasPlayed] = useState(false);
  const track = station?.tracks[station.index];
  const pending = useRef(false);
  const firstVideo = useRef<string | null>(null);

  const activeTrack = !!track;
  const initialVideo = useEffectEvent(() => track?.id);
  const requested = useRef(false);
  const cannotCue = useRef(false);
  const failures = useRef(0);
  const onFailure = useEffectEvent((code: number) => {
    if (!requested.current) {
      cannotCue.current = true;
      return;
    }
    if (
      [2, 5, 100, 101, 150].includes(code) &&
      ++failures.current <= 3 &&
      station &&
      failures.current < station.tracks.length
    ) {
      next();
    } else {
      pending.current = false;
      setStatus("unavailable");
    }
  });
  const onState = useEffectEvent((state: YT.PlayerState) => {
    switch (state) {
      case YT.PlayerState.ENDED:
        next();
        break;
      case YT.PlayerState.PLAYING:
        requested.current = true;
        failures.current = 0;
        pending.current = false;
        setHasPlayed(true);
        setStatus("playing");
        break;
      case YT.PlayerState.BUFFERING:
        setStatus("loading");
        break;
      case YT.PlayerState.CUED:
      case YT.PlayerState.PAUSED:
        setStatus("paused");
        break;
    }
  });
  useEffect(() => {
    if (!activeTrack) return;
    let alive = true;
    let instance: YT.Player | undefined;
    const timeout = setTimeout(() => {
      if (alive) setStatus("offline");
    }, 20000);
    loadYouTube()
      .then((api) => {
        if (!alive || !mount.current) return;
        const node = document.createElement("div");
        mount.current.replaceChildren(node);
        const videoId = initialVideo();
        firstVideo.current = videoId ?? null;
        instance = new api.Player(node, {
          videoId,
          width: 480,
          height: 270,
          playerVars: { playsinline: 1, origin: location.origin, rel: 0 },
          events: {
            onReady: ({ target }) => {
              if (alive) {
                clearTimeout(timeout);
                setPlayer(target);
              }
            },
            onStateChange: ({ data }) => {
              if (alive) onState(data);
            },
            onError: ({ data }) => {
              if (alive) onFailure(data);
            },
            onAutoplayBlocked: () => {
              if (alive) {
                pending.current = false;
                setStatus("blocked");
              }
            },
          },
        });
      })
      .catch(() => {
        if (alive) setStatus("offline");
      });
    return () => {
      alive = false;
      clearTimeout(timeout);
      instance?.destroy();
    };
  }, [attempt, activeTrack]);

  useEffect(() => {
    if (!player) return;
    player.setVolume(volume);
    if (muted || volume === 0) player.mute();
    else player.unMute();
    storage.write("volume", volume);
  }, [player, volume, muted]);

  const id = track?.id;
  const start = station?.start ?? 0;
  const revision = station?.revision;
  const autoplay = station?.autoplay;
  useEffect(() => {
    if (!player || !id) return;
    const playNow = pending.current || autoplay;
    requested.current = !!playNow;
    cannotCue.current = false;

    pending.current = false;
    setStatus(playNow ? "loading" : "idle");
    if (firstVideo.current === id && !start) {
      if (playNow) player.playVideo();
    } else if (playNow) player.loadVideoById(id, start);
    else player.cueVideoById(id, start);
    firstVideo.current = null;
  }, [player, id, revision, autoplay, start]);

  // Save the last position per route. The time display polls independently.
  const slug = station?.route.slug;
  const seed = station?.seed;
  const shuffled = station?.shuffled;
  useEffect(() => {
    if (!id || !player || !slug) return;
    const save = () => {
      if (typeof player.getCurrentTime !== "function") return;
      const at = player.getCurrentTime();
      const seconds = Math.floor(
        at || (player.getPlayerState() === YT.PlayerState.CUED ? start : 0),
      );
      storage.write(slug, { id, seconds, seed, shuffled });
    };
    const interval = setInterval(save, 2500);
    window.addEventListener("pagehide", save);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [id, slug, player, seed, shuffled, start]);

  // A blocked embed can occasionally fail without emitting an error.
  useEffect(() => {
    if (status !== "loading" || !player) return;
    const timeout = setTimeout(() => {
      if (player.getPlayerState() !== YT.PlayerState.PLAYING) {
        player.pauseVideo();
        setStatus("unavailable");
      }
    }, 12000);
    return () => clearTimeout(timeout);
  }, [player, status, id]);
  const playing = status === "playing";
  const toggle = () => {
    requested.current = true;
    if (status === "offline") {
      pending.current = true;
      setStatus("loading");
      setPlayer(null);
      setAttempt((n) => n + 1);
    } else if (!player) {
      pending.current = !pending.current;
      setStatus(pending.current ? "loading" : "idle");
    } else if (cannotCue.current) {
      cannotCue.current = false;
      next();
    } else if (status === "unavailable" && id) {
      failures.current = 0;
      setStatus("loading");
      player.loadVideoById(id);
    } else if (playing || status === "loading") {
      player.pauseVideo();
      setStatus("paused");
    } else {
      player.playVideo();
      setStatus("loading");
    }
  };
  const seek = useCallback(
    (seconds: number) => {
      if (!player?.getDuration()) return;
      player.seekTo(limitTime(seconds, player.getDuration()), true);
    },
    [player],
  );
  const skipBack = () =>
    (player?.getCurrentTime() ?? 0) > 3 ? seek(0) : previous();
  const soundOff = muted || !volume;
  return {
    mount,
    player,
    track,
    status,
    playing,
    hasPlayed,
    volume,
    muted: soundOff,
    toggle,
    next,
    previous: skipBack,
    seek,
    seekBy: (seconds: number) =>
      seek((player?.getCurrentTime() ?? 0) + seconds),
    seekFraction: (part: number) => seek(part * (player?.getDuration() ?? 0)),
    changeVolume: (value: number) => {
      setMuted(false);
      setVolume(value);
    },
    toggleMute: () => {
      if (!volume) setVolume(80);
      setMuted(!soundOff);
    },
  };
}
export type Playback = ReturnType<typeof usePlayback>;
