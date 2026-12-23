import { useEffect, useRef, useState } from "react";
import { brand } from "../shared/brand";
import { Icon } from "../shared/Icon";
import type { StationControls } from "../features/queue/useStation";
import type { Playback } from "../features/player/usePlayback";
import type { usePanels } from "./usePanels";

type Props = {
  caption: string;
  ui: ReturnType<typeof usePanels>;
  controls: StationControls;
  playback: Playback;
  echo: { message: string } | null;
};

export function Feedback({ ui, controls, playback, echo, caption }: Props) {
  const { route, copy } = controls;
  const previous = useRef(route);
  const [boarding, setBoarding] = useState(false);
  useEffect(() => {
    const changed =
      previous.current.slug !== route.slug &&
      previous.current.locale === route.locale;
    previous.current = route;
    setBoarding(changed);
    const timer = window.setTimeout(() => setBoarding(false), 2600);
    return () => clearTimeout(timer);
  }, [route]);
  if (ui.panel) return null;

  function content() {
    if (controls.failed)
      return (
        <button onClick={controls.retry}>{copy.deck.playlistFailed}</button>
      );
    if (playback.status === "unavailable" || playback.status === "offline") {
      return (
        <a
          href={`https://www.youtube.com/watch?v=${playback.track?.id}`}
          target="_blank"
          rel="noopener"
        >
          {copy.deck.unavailable}
        </a>
      );
    }
    if (playback.status === "blocked")
      return (
        <button onClick={playback.toggle}>{copy.player.play} · YouTube</button>
      );
    if (echo)
      return (
        <div key={echo.message} className="echo" role="status">
          {echo.message}
        </div>
      );
    if (ui.invite)
      return (
        <button onClick={ui.ticket}>
          <Icon name="ticket" size={16} />
          {copy.deck.ticketInvite}
        </button>
      );
    if (boarding)
      return (
        <div key={route.slug} className="boarding" role="status">
          <img src={brand.logo} alt="" />
          <span>
            <small>{caption}</small>
            {route.playlistLabel}
          </span>
        </div>
      );
    return null;
  }
  return <div className="feedback">{content()}</div>;
}
