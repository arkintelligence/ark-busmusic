import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { languages, routeFor, routesFor, withCount } from "../../catalog";
import { Icon } from "../../shared/Icon";
import { brand } from "../../shared/brand";
import { useShare } from "../sharing/useShare";
import { TrackList } from "./TrackList";
import type { StationControls } from "./useStation";
import "./queue.css";

type Props = {
  controls: StationControls;
  open: boolean;
  playing: boolean;
  close: () => void;
};
export function QueuePanel({ controls, open, playing, close }: Props) {
  const { station, route, copy, toggleShuffle, navigate } = controls;
  const rail = useRef<HTMLElement>(null);
  const [rowsMounted, setRowsMounted] = useState(false);
  const sharing = useShare();
  useLayoutEffect(() => {
    // Keep the current rows mounted until the closing transition finishes.
    if (open) setRowsMounted(true);
    const nav = rail.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current]");
    if (open && nav && active)
      nav.scrollLeft =
        active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [route, open]);

  function visit(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    close();
    navigate(routeFor(event.currentTarget.pathname));
  }
  if (!station) return null;
  const { queue } = copy;
  return (
    <section
      id="queue"
      aria-label={copy.player.queue}
      className="panel glass queue"
      inert={!open}
      onTransitionEnd={(event) => {
        if (
          !open &&
          event.target === event.currentTarget &&
          event.propertyName === "opacity"
        ) {
          setRowsMounted(false);
        }
      }}
    >
      <div className="queue-nav">
        <nav ref={rail} className="routes" aria-label={queue.routes}>
          {routesFor(route.locale).map((r) => (
            <a
              key={r.slug}
              aria-current={r === route ? "page" : undefined}
              href={r.href}
              onClick={visit}
            >
              {r.short}
            </a>
          ))}
        </nav>
        <div className="route-controls">
          <button
            aria-pressed={station.shuffled}
            aria-label={queue.shuffle}
            className="shuffle"
            onClick={toggleShuffle}
          >
            <Icon name="shuffle" size={14} />
          </button>
          <span>{withCount(queue.tracks.other, route.count)}</span>
          <nav className="languages" aria-label={copy.switcher.label}>
            {languages.map((l) => (
              <a
                href={l.href}
                hrefLang={l.lang + "-IN"}
                lang={l.lang}
                key={l.lang}
                aria-current={l.lang === route.locale || undefined}
                onClick={visit}
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
      {(open || rowsMounted) && (
        <TrackList
          playing={playing}
          queue={station}
          select={(i) => {
            controls.select(i);
            close();
          }}
        />
      )}
      <div className="queue-footer">
        {sharing.state === "manual" ? (
          <input
            className="copy-url"
            value={sharing.url}
            readOnly
            autoFocus
            onFocus={(e) => e.target.select()}
          />
        ) : (
          <button onClick={sharing.share}>
            <span className="share-symbol">
              <Icon name="share" size={16} />
            </span>
            <span className="track-info">
              <strong aria-live="polite">
                {sharing.state === "copied" ? queue.copied : queue.share}
              </strong>
              <small>{brand.domain}</small>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
