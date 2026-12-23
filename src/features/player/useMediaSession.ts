import { useEffect, useEffectEvent } from "react";
import { trackArtwork } from "../../shared/artwork";
import type { Playback } from "./usePlayback";

// Route hardware and lock-screen actions to the same controls as the dock.
export function useMediaSession(playback: Playback, album: string) {
  const { player, track, playing } = playback;
  const respond = useEffectEvent((event: MediaSessionActionDetails) => {
    switch (event.action) {
      case "nexttrack":
        playback.next();
        break;
      case "previoustrack":
        playback.previous();
        break;
      case "pause":
      case "stop":
        player?.pauseVideo();
        break;
      case "play":
        if (!playing) player?.playVideo();
        break;
      case "seekbackward":
        playback.seekBy(-(event.seekOffset ?? 10));
        break;
      case "seekforward":
        playback.seekBy(event.seekOffset ?? 10);
        break;
      case "seekto":
        if (event.seekTime !== undefined) playback.seek(event.seekTime);
        break;
    }
  });
  useEffect(() => {
    if (
      !("mediaSession" in navigator) ||
      !track ||
      !("MediaMetadata" in window)
    )
      return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album,
      artwork: [{ src: trackArtwork(track.id), type: "image/jpeg" }],
    });
    return () => {
      navigator.mediaSession.metadata = null;
    };
  }, [track, album]);
  useEffect(() => {
    if (!("mediaSession" in navigator) || !player) return;
    const session = navigator.mediaSession;
    const actions: MediaSessionAction[] = [
      "nexttrack",
      "previoustrack",
      "play",
      "pause",
      "stop",
      "seekbackward",
      "seekforward",
      "seekto",
    ];
    const supported = actions.filter((action) => {
      try {
        session.setActionHandler(action, (e) => respond(e));
        return true;
      } catch {
        return false;
      }
    });
    return () => {
      for (const name of supported) session.setActionHandler(name, null);
    };
  }, [player]);
  useEffect(() => {
    if (!("mediaSession" in navigator) || !player) return;
    const session = navigator.mediaSession;
    session.playbackState = playing ? "playing" : "paused";
    function sync() {
      const duration = player?.getDuration?.();
      if (duration && Number.isFinite(duration)) {
        const position = Math.max(
          0,
          Math.min(player!.getCurrentTime() || 0, duration),
        );
        session.setPositionState?.({ duration, position, playbackRate: 1 });
      }
    }
    sync();
    if (!playing) return;
    const handle = setInterval(sync, 1000);
    return () => clearInterval(handle);
  }, [player, playing, track]);
}
