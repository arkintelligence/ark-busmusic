import { useLayoutEffect, useRef, useState } from "react";
import { showArtworkFallback, trackArtwork } from "../../shared/artwork";
import type { Queue } from "./order";

const ROW = 60;
const BUFFER = 8;

function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden="true" className="equalizer" data-playing={playing}>
      <i />
      <i />
      <i />
    </span>
  );
}

export function TrackList({
  queue,
  playing,
  select,
}: {
  queue: Queue;
  playing: boolean;
  select: (index: number) => void;
}) {
  const { tracks, index } = queue;
  const list = useRef<HTMLUListElement>(null);
  const [offset, setOffset] = useState(0);
  const [visible, setVisible] = useState(6);
  const start = Math.max(0, offset - BUFFER);
  const end = Math.min(tracks.length, offset + visible + BUFFER);
  useLayoutEffect(() => {
    const element = list.current!;
    function center() {
      const height = element.clientHeight;
      setVisible(Math.ceil(height / ROW));
      element.scrollTop = Math.max(0, index * ROW - (height - ROW) / 2);
      setOffset(Math.floor(element.scrollTop / ROW));
    }
    center();
    const observer = new ResizeObserver(center);
    observer.observe(element);
    return () => observer.disconnect();
  }, [index, tracks]);
  return (
    <ul
      ref={list}
      className="track-list"
      onScroll={(event) =>
        setOffset(Math.floor(event.currentTarget.scrollTop / ROW))
      }
    >
      <li aria-hidden style={{ height: start * ROW }} />
      {tracks.slice(start, end).map((track, i) => {
        const pos = start + i;
        const current = pos === index;
        return (
          <li
            key={track.id}
            aria-setsize={tracks.length}
            aria-posinset={pos + 1}
          >
            <button
              className="track-row"
              aria-current={current || undefined}
              onClick={() => select(pos)}
            >
              <span className="track-number">
                {current ? <Equalizer playing={playing} /> : pos + 1}
              </span>
              <img
                alt=""
                width={40}
                height={40}
                loading="lazy"
                decoding="async"
                src={trackArtwork(track.id)}
                onError={showArtworkFallback}
              />
              <span className="track-info">
                <strong className="truncate">{track.title}</strong>
                <small className="truncate">{track.artist}</small>
              </span>
            </button>
          </li>
        );
      })}
      <li aria-hidden style={{ height: (tracks.length - end) * ROW }} />
    </ul>
  );
}
